import { Injectable } from '@nestjs/common';
import { EventEmitter } from 'events';
import { v4 as uuid } from 'uuid';
import {
  generateServerSeed,
  commit,
  captureBeacon,
  computeResultHash,
  selectCoinPool,
  selectWinningCoin,
  deriveWinningTxid,
  verifyRound,
  settleRound as engineSettle,
  contribute,
  initJackpot,
  resolveJackpots,
  hasIdenticalTail,
  isCounterBet,
  maxExposure,
  ChainId,
  CHAINS,
  BetType,
  JackpotPools,
  PlacedBet,
  DEFAULT_JACKPOT_CONFIG,
} from '@cryptolette/engine';
import { GAME_CONFIG, Currency, RoundPhase } from '../config';
import { convert, getRate, getAllRates } from '../fx';
import {
  Player,
  Round,
  RoundBet,
  SettledRound,
  PublicRoundState,
  WalletTx,
} from './game.types';

@Injectable()
export class GameService {
  readonly events = new EventEmitter();
  private players = new Map<string, Player>();
  private round!: Round;
  private roundCounter = 568970;
  private jackpot: JackpotPools = initJackpot();
  private playerStreaks: Record<string, number> = {};
  private history: SettledRound[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private totalBetsUsd = 0;
  private totalPayoutsUsd = 0;

  start(): void {
    this.beginBetting();
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  registerPlayer(input: { playerId?: string; name: string; currency: Currency }): Player {
    const id = input.playerId || uuid();
    if (this.players.has(id)) {
      const p = this.players.get(id)!;
      p.name = input.name;
      p.currency = input.currency;
      return p;
    }
    const player: Player = {
      id,
      name: input.name,
      currency: input.currency,
      balance: GAME_CONFIG.startingBalance,
      streak: 0,
      totalBets: 0,
      totalWon: 0,
      transactions: [],
      createdAt: Date.now(),
    };
    this.players.set(id, player);
    return player;
  }

  getPlayer(id: string): Player | undefined {
    return this.players.get(id);
  }

  betLimitsFor(currency: Currency): { min: number; max: number } {
    const rate = getRate('USD', currency);
    return {
      min: Math.ceil(GAME_CONFIG.minBet * rate * 100) / 100,
      max: Math.floor(GAME_CONFIG.maxBet * rate * 100) / 100,
    };
  }

  placeBet(input: {
    playerId: string;
    type: BetType;
    selection: string;
    amount: number;
  }): { ok: boolean; error?: string } {
    if (!this.round || this.round.phase !== 'betting') {
      return { ok: false, error: 'Betting is not open' };
    }

    const player = this.players.get(input.playerId);
    if (!player) return { ok: false, error: 'Player not found' };

    const limits = this.betLimitsFor(player.currency);
    if (input.amount < limits.min) return { ok: false, error: `Minimum bet is ${limits.min}` };
    if (input.amount > limits.max) return { ok: false, error: `Maximum bet is ${limits.max}` };
    if (player.balance < input.amount) return { ok: false, error: 'Insufficient balance' };

    const existing = this.round.bets
      .filter(b => b.playerId === input.playerId)
      .map(b => ({ type: b.type, selection: b.selection }));

    if (isCounterBet(existing, { type: input.type, selection: input.selection })) {
      return { ok: false, error: 'Counter bet not allowed (arbitrage protection)' };
    }

    const amountUsd = convert(input.amount, player.currency, 'USD');

    const testBets: PlacedBet[] = [
      ...this.round.bets.map(b => ({
        id: b.id,
        playerId: b.playerId,
        type: b.type,
        selection: b.selection,
        amount: b.amount,
        amountUsd: b.amountUsd,
        currency: b.currency,
      })),
      {
        id: 'test',
        playerId: input.playerId,
        type: input.type,
        selection: input.selection,
        amount: input.amount,
        amountUsd,
        currency: player.currency,
      },
    ];

    const worstCase = maxExposure(testBets, this.round.coinPool[0], GAME_CONFIG.houseEdge);
    if (worstCase > GAME_CONFIG.maxRoundExposure) {
      return { ok: false, error: 'Round exposure limit reached' };
    }

    player.balance -= input.amount;
    player.totalBets++;

    const bet: RoundBet = {
      id: uuid(),
      playerId: input.playerId,
      type: input.type,
      selection: input.selection,
      amount: input.amount,
      amountUsd,
      currency: player.currency,
      timestamp: Date.now(),
    };

    this.round.bets.push(bet);

    const tx: WalletTx = {
      id: uuid(),
      type: 'bet',
      amount: -input.amount,
      balance: player.balance,
      timestamp: Date.now(),
    };
    player.transactions.push(tx);

    this.events.emit('wallet', input.playerId, player);
    this.events.emit('state', this.getPublicState());

    return { ok: true };
  }

  deposit(playerId: string, coin: string, amount: number): { ok: boolean; error?: string } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, error: 'Player not found' };
    if (amount <= 0) return { ok: false, error: 'Invalid amount' };

    const fiatAmount = convert(amount, coin, player.currency);
    player.balance += fiatAmount;

    const tx: WalletTx = {
      id: uuid(),
      type: 'deposit',
      coin,
      amount: fiatAmount,
      balance: player.balance,
      timestamp: Date.now(),
    };
    player.transactions.push(tx);
    this.events.emit('wallet', playerId, player);
    return { ok: true };
  }

  withdraw(playerId: string, coin: string, fiatAmount: number): { ok: boolean; error?: string } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, error: 'Player not found' };
    if (fiatAmount <= 0 || fiatAmount > player.balance) return { ok: false, error: 'Invalid amount' };

    player.balance -= fiatAmount;

    const tx: WalletTx = {
      id: uuid(),
      type: 'withdraw',
      coin,
      amount: -fiatAmount,
      balance: player.balance,
      timestamp: Date.now(),
    };
    player.transactions.push(tx);
    this.events.emit('wallet', playerId, player);
    return { ok: true };
  }

  getTransactions(playerId: string): WalletTx[] {
    return this.players.get(playerId)?.transactions || [];
  }

  getPublicState(): PublicRoundState {
    if (!this.round) {
      return {
        roundId: '',
        roundNumber: 0,
        phase: 'idle',
        commitHash: '',
        coinPool: [],
        phaseEndAt: 0,
        totalBets: 0,
        totalPlayers: this.players.size,
        jackpotPools: { ...this.jackpot },
      };
    }

    const uniquePlayers = new Set(this.round.bets.map(b => b.playerId));
    const base: PublicRoundState = {
      roundId: this.round.id,
      roundNumber: this.round.number,
      phase: this.round.phase,
      commitHash: this.round.commitHash,
      coinPool: this.round.coinPool,
      phaseEndAt: this.round.phaseEndAt,
      totalBets: this.round.bets.length,
      totalPlayers: uniquePlayers.size,
      jackpotPools: { ...this.jackpot },
    };

    if (this.round.phase === 'result') {
      base.winningChain = this.round.winningChain;
      base.winningTxid = this.round.winningTxid;
      base.serverSeed = this.round.serverSeed;
      base.beacon = this.round.beacon;
      base.resultHash = this.round.resultHash;
    }

    return base;
  }

  getStats() {
    return {
      totalPlayers: this.players.size,
      totalRounds: this.roundCounter - 568970,
      totalBetsUsd: this.totalBetsUsd,
      totalPayoutsUsd: this.totalPayoutsUsd,
      housePnl: this.totalBetsUsd - this.totalPayoutsUsd,
      jackpotPools: { ...this.jackpot },
      activePlayers: Array.from(this.players.values()).filter(p => p.totalBets > 0).length,
    };
  }

  listPlayers(): Player[] {
    return Array.from(this.players.values());
  }

  adjustBalance(playerId: string, amount: number): { ok: boolean; error?: string } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, error: 'Player not found' };
    player.balance += amount;
    const tx: WalletTx = {
      id: uuid(),
      type: amount > 0 ? 'deposit' : 'withdraw',
      amount,
      balance: player.balance,
      timestamp: Date.now(),
    };
    player.transactions.push(tx);
    this.events.emit('wallet', playerId, player);
    return { ok: true };
  }

  getHistory(): SettledRound[] {
    return this.history;
  }

  findSettled(roundId: string): SettledRound | undefined {
    return this.history.find(r => r.id === roundId);
  }

  private beginBetting(): void {
    const serverSeed = generateServerSeed();
    const commitHash = commit(serverSeed);
    const roundId = uuid();
    this.roundCounter++;
    const coinPool = selectCoinPool(commitHash, roundId);

    this.round = {
      id: roundId,
      number: this.roundCounter,
      phase: 'betting',
      serverSeed,
      commitHash,
      beacon: [],
      resultHash: '',
      coinPool,
      winningChain: '' as ChainId,
      winningTxid: '',
      bets: [],
      phaseEndAt: Date.now() + GAME_CONFIG.bettingMs,
    };

    this.events.emit('state', this.getPublicState());
    this.timer = setTimeout(() => this.lockRound(), GAME_CONFIG.bettingMs);
  }

  private lockRound(): void {
    this.round.phase = 'locking';
    const beacon = captureBeacon();
    this.round.beacon = beacon;
    const resultHash = computeResultHash(this.round.serverSeed, beacon, this.round.id);
    this.round.resultHash = resultHash;
    const winningChain = selectWinningCoin(resultHash, this.round.coinPool);
    this.round.winningChain = winningChain;
    this.round.winningTxid = deriveWinningTxid(resultHash, winningChain);
    this.round.phaseEndAt = Date.now() + GAME_CONFIG.lockingMs;

    this.events.emit('state', this.getPublicState());
    this.timer = setTimeout(() => this.revealRound(), GAME_CONFIG.lockingMs);
  }

  private revealRound(): void {
    this.round.phase = 'result';
    this.round.phaseEndAt = Date.now() + GAME_CONFIG.resultMs;

    const placedBets: PlacedBet[] = this.round.bets.map(b => ({
      id: b.id,
      playerId: b.playerId,
      type: b.type,
      selection: b.selection,
      amount: b.amount,
      amountUsd: b.amountUsd,
      currency: b.currency,
    }));

    const result = engineSettle(
      placedBets,
      this.round.winningChain,
      this.round.winningTxid,
      GAME_CONFIG.houseEdge,
    );

    this.totalBetsUsd += result.totalStaked;
    this.totalPayoutsUsd += result.totalPaidOut;

    for (const bet of result.bets) {
      const player = this.players.get(bet.playerId);
      if (!player) continue;
      if (bet.won) {
        player.balance += bet.payout;
        player.totalWon++;
        player.streak++;
        const tx: WalletTx = {
          id: uuid(),
          type: 'win',
          amount: bet.payout,
          balance: player.balance,
          timestamp: Date.now(),
        };
        player.transactions.push(tx);
      } else {
        player.streak = 0;
      }
    }

    for (const bet of this.round.bets) {
      contribute(this.jackpot, bet.amountUsd);
    }

    const settled: SettledRound = {
      id: this.round.id,
      number: this.round.number,
      commitHash: this.round.commitHash,
      serverSeed: this.round.serverSeed,
      beacon: this.round.beacon,
      resultHash: this.round.resultHash,
      coinPool: this.round.coinPool,
      winningChain: this.round.winningChain,
      winningTxid: this.round.winningTxid,
      totalStaked: result.totalStaked,
      totalPaidOut: result.totalPaidOut,
      housePnl: result.housePnl,
      bets: result.bets.map(b => ({
        id: b.id,
        playerId: b.playerId,
        type: b.type,
        selection: b.selection,
        amount: b.amount,
        won: b.won,
        payout: b.payout,
        multiplier: b.multiplier,
      })),
      settledAt: Date.now(),
    };

    this.history.unshift(settled);
    if (this.history.length > GAME_CONFIG.historySize) {
      this.history = this.history.slice(0, GAME_CONFIG.historySize);
    }

    this.events.emit('result', settled);
    for (const bet of result.bets) {
      const player = this.players.get(bet.playerId);
      if (player) {
        this.events.emit('wallet', bet.playerId, player);
        this.events.emit('myResult', bet.playerId, {
          roundId: this.round.id,
          bet: {
            type: bet.type,
            selection: bet.selection,
            amount: bet.amount,
            won: bet.won,
            payout: bet.payout,
            multiplier: bet.multiplier,
          },
        });
      }
    }

    this.events.emit('state', this.getPublicState());
    this.timer = setTimeout(() => this.beginBetting(), GAME_CONFIG.resultMs);
  }
}
