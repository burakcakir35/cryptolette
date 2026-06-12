import { Currency, RoundPhase } from '../config';
import { ChainId, BetType, JackpotPools } from '@cryptolette/engine';

export interface WalletTx {
  id: string;
  type: 'deposit' | 'withdraw' | 'bet' | 'win' | 'jackpot';
  coin?: string;
  amount: number;
  balance: number;
  timestamp: number;
}

export interface Player {
  id: string;
  name: string;
  currency: Currency;
  balance: number;
  streak: number;
  totalBets: number;
  totalWon: number;
  transactions: WalletTx[];
  createdAt: number;
}

export interface RoundBet {
  id: string;
  playerId: string;
  type: BetType;
  selection: string;
  amount: number;
  amountUsd: number;
  currency: Currency;
  timestamp: number;
}

export interface Round {
  id: string;
  number: number;
  phase: RoundPhase;
  serverSeed: string;
  commitHash: string;
  beacon: Array<{ chain: ChainId; hash: string }>;
  resultHash: string;
  coinPool: ChainId[];
  winningChain: ChainId;
  winningTxid: string;
  bets: RoundBet[];
  phaseEndAt: number;
}

export interface SettledRound {
  id: string;
  number: number;
  commitHash: string;
  serverSeed: string;
  beacon: Array<{ chain: ChainId; hash: string }>;
  resultHash: string;
  coinPool: ChainId[];
  winningChain: ChainId;
  winningTxid: string;
  totalStaked: number;
  totalPaidOut: number;
  housePnl: number;
  bets: Array<{
    id: string;
    playerId: string;
    type: BetType;
    selection: string;
    amount: number;
    won: boolean;
    payout: number;
    multiplier: number;
  }>;
  settledAt: number;
}

export interface PublicRoundState {
  roundId: string;
  roundNumber: number;
  phase: RoundPhase;
  commitHash: string;
  coinPool: ChainId[];
  phaseEndAt: number;
  totalBets: number;
  totalPlayers: number;
  jackpotPools: JackpotPools;
  winningChain?: ChainId;
  winningTxid?: string;
  serverSeed?: string;
  beacon?: Array<{ chain: ChainId; hash: string }>;
  resultHash?: string;
}
