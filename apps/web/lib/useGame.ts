'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  PublicRoundState,
  PlayerInfo,
  SettledRound,
  MyResult,
  Currency,
  SERVER_URL,
} from './types';

export function useGame() {
  const [connected, setConnected] = useState(false);
  const [player, setPlayer] = useState<PlayerInfo | null>(null);
  const [state, setState] = useState<PublicRoundState | null>(null);
  const [lastResult, setLastResult] = useState<SettledRound | null>(null);
  const [myResult, setMyResult] = useState<MyResult | null>(null);
  const [limits, setLimits] = useState<{ min: number; max: number }>({ min: 1, max: 500 });
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      const savedId = typeof window !== 'undefined' ? localStorage.getItem('cryptolette:playerId') : null;
      const savedName = typeof window !== 'undefined' ? localStorage.getItem('cryptolette:playerName') : null;
      const savedCurrency = (typeof window !== 'undefined' ? localStorage.getItem('cryptolette:currency') : null) as Currency || 'TRY';

      socket.emit(
        'player:hello',
        { playerId: savedId || undefined, name: savedName || 'Player', currency: savedCurrency },
        (res: { player: PlayerInfo; state: PublicRoundState; limits: { min: number; max: number } }) => {
          setPlayer(res.player);
          setState(res.state);
          setLimits(res.limits);
          if (typeof window !== 'undefined') {
            localStorage.setItem('cryptolette:playerId', res.player.id);
          }
        },
      );
    });

    socket.on('disconnect', () => setConnected(false));
    socket.on('round:state', (s: PublicRoundState) => setState(s));
    socket.on('wallet', (p: PlayerInfo) => setPlayer(p));
    socket.on('round:result', (r: SettledRound) => setLastResult(r));
    socket.on('round:myResult', (r: MyResult) => setMyResult(r));

    return () => {
      socket.disconnect();
    };
  }, []);

  const placeBet = useCallback(
    (type: string, selection: string, amount: number): Promise<{ ok: boolean; error?: string }> => {
      return new Promise((resolve) => {
        if (!socketRef.current || !player) {
          resolve({ ok: false, error: 'Not connected' });
          return;
        }
        socketRef.current.emit(
          'bet:place',
          { playerId: player.id, type, selection, amount },
          (res: { ok: boolean; error?: string }) => resolve(res),
        );
      });
    },
    [player],
  );

  return { connected, player, state, lastResult, myResult, limits, placeBet };
}
