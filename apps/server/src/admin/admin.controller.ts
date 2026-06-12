import { Controller, Post, Get, Body, Param, Req, Res, UseGuards, HttpCode } from '@nestjs/common';
import { Request, Response } from 'express';
import { AdminAuthService } from './admin-auth.service';
import { AdminGuard, RequirePermission } from './admin.guard';
import { GameService } from '../game/game.service';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly auth: AdminAuthService,
    private readonly game: GameService,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() body: { username: string; password: string }) {
    return this.auth.login(body.username, body.password);
  }

  @Post('logout')
  @UseGuards(AdminGuard)
  logout(@Req() req: Request) {
    const token = (req.headers.authorization || '').slice(7);
    this.auth.logout(token);
    return { ok: true };
  }

  @Get('session')
  @UseGuards(AdminGuard)
  session(@Req() req: Request) {
    const token = (req.headers.authorization || '').slice(7);
    const s = this.auth.verify(token);
    return { username: s?.username, role: s?.role };
  }

  @Get('stats')
  @UseGuards(AdminGuard)
  @RequirePermission('stats:read')
  stats() {
    return this.game.getStats();
  }

  @Get('players')
  @UseGuards(AdminGuard)
  @RequirePermission('players:read')
  players() {
    return this.game.listPlayers().map(p => ({
      id: p.id,
      name: p.name,
      currency: p.currency,
      balance: p.balance,
      totalBets: p.totalBets,
      totalWon: p.totalWon,
      streak: p.streak,
      createdAt: p.createdAt,
    }));
  }

  @Post('players/:id/adjust')
  @UseGuards(AdminGuard)
  @RequirePermission('balance:write')
  adjustBalance(@Param('id') id: string, @Body() body: { amount: number }) {
    return this.game.adjustBalance(id, body.amount);
  }
}
