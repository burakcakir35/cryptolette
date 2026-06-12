import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { GameService } from '../game/game.service';
import { getAllRates } from '../fx';
import { CHAINS, COIN_IDS, verifyRound } from '@cryptolette/engine';
import { GAME_CONFIG } from '../config';

@Controller('api')
export class ApiController {
  constructor(private readonly game: GameService) {}

  @Get('health')
  health() {
    return { status: 'ok', timestamp: Date.now() };
  }

  @Get('config')
  config() {
    return {
      bettingMs: GAME_CONFIG.bettingMs,
      lockingMs: GAME_CONFIG.lockingMs,
      resultMs: GAME_CONFIG.resultMs,
      houseEdge: GAME_CONFIG.houseEdge,
      currencies: GAME_CONFIG.currencies,
    };
  }

  @Get('coins')
  coins() {
    return COIN_IDS.map(id => ({
      id,
      name: CHAINS[id].name,
      alphabet: CHAINS[id].alphabet,
      prefix: CHAINS[id].prefix,
    }));
  }

  @Get('fx/rates')
  fxRates() {
    return getAllRates();
  }

  @Post('wallet/:id/deposit')
  deposit(@Param('id') id: string, @Body() body: { coin: string; amount: number }) {
    return this.game.deposit(id, body.coin, body.amount);
  }

  @Post('wallet/:id/withdraw')
  withdraw(@Param('id') id: string, @Body() body: { coin: string; amount: number }) {
    return this.game.withdraw(id, body.coin, body.amount);
  }

  @Get('wallet/:id/transactions')
  transactions(@Param('id') id: string) {
    return this.game.getTransactions(id);
  }

  @Get('rounds/recent')
  recentRounds() {
    return this.game.getHistory();
  }

  @Get('verify/:roundId')
  verify(@Param('roundId') roundId: string) {
    const settled = this.game.findSettled(roundId);
    if (!settled) return { found: false };

    const isValid = verifyRound({
      roundId: settled.id,
      serverSeed: settled.serverSeed,
      commitHash: settled.commitHash,
      beacon: settled.beacon,
      resultHash: settled.resultHash,
      coinPool: settled.coinPool,
      winningChain: settled.winningChain,
      winningTxid: settled.winningTxid,
    });

    return {
      found: true,
      verified: isValid,
      round: settled,
    };
  }
}
