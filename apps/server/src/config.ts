export type Currency = 'USD' | 'EUR' | 'TRY' | 'GBP';
export type RoundPhase = 'betting' | 'locking' | 'result' | 'idle';

export const GAME_CONFIG = {
  bettingMs: 15000,
  lockingMs: 3000,
  resultMs: 6000,
  houseEdge: 0.06,
  startingBalance: 1000,
  minBet: 0.5,
  maxBet: 500,
  maxRoundExposure: 50000,
  currencies: ['USD', 'EUR', 'TRY', 'GBP'] as Currency[],
  historySize: 50,
};
