import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import { Currency } from '../config';

@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway implements OnGatewayInit {
  @WebSocketServer() server!: Server;

  constructor(private readonly game: GameService) {}

  afterInit(): void {
    this.game.events.on('state', (state: unknown) => {
      this.server.emit('round:state', state);
    });

    this.game.events.on('wallet', (playerId: string, player: unknown) => {
      this.server.to(`player:${playerId}`).emit('wallet', player);
    });

    this.game.events.on('result', (settled: unknown) => {
      this.server.emit('round:result', settled);
    });

    this.game.events.on('myResult', (playerId: string, data: unknown) => {
      this.server.to(`player:${playerId}`).emit('round:myResult', data);
    });

    this.game.start();
  }

  @SubscribeMessage('player:hello')
  handleHello(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { playerId?: string; name: string; currency: Currency },
  ) {
    const player = this.game.registerPlayer(data);
    client.join(`player:${player.id}`);
    const state = this.game.getPublicState();
    const limits = this.game.betLimitsFor(player.currency);
    return { player, state, limits };
  }

  @SubscribeMessage('bet:place')
  handleBet(
    @MessageBody() data: { playerId: string; type: string; selection: string; amount: number },
  ) {
    return this.game.placeBet({
      playerId: data.playerId,
      type: data.type as any,
      selection: data.selection,
      amount: data.amount,
    });
  }
}
