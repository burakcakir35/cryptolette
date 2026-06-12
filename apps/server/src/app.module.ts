import { Module } from '@nestjs/common';
import { GameService } from './game/game.service';
import { GameGateway } from './game/game.gateway';
import { ApiController } from './api/api.controller';
import { AdminController } from './admin/admin.controller';
import { AdminAuthService } from './admin/admin-auth.service';
import { AdminGuard } from './admin/admin.guard';

@Module({
  controllers: [ApiController, AdminController],
  providers: [GameService, GameGateway, AdminAuthService, AdminGuard],
})
export class AppModule {}
