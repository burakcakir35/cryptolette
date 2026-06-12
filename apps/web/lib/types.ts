export type Currency = 'USD' | 'EUR' | 'TRY' | 'GBP';
export type RoundPhase = 'betting' | 'locking' | 'result' | 'idle';
export type BetType =
  | 'LAST_CHAR_DIGIT'
  | 'LAST_CHAR_LETTER'
  | 'LAST_CHAR_PARITY'
  | 'FIRST_CHAR_RANGE'
  | 'SUM_PARITY'
  | 'SUM_MOD'
  | 'EXACT_LAST_CHAR'
  | 'EXACT_MULTI_CHAR';

export interface JackpotPools {
  major: number;
  grand: number;
}

export interface PublicRoundState {
  roundId: string;
  roundNumber: number;
  phase: RoundPhase;
  commitHash: string;
  coinPool: string[];
  phaseEndAt: number;
  totalBets: number;
  totalPlayers: number;
  jackpotPools: JackpotPools;
  winningChain?: string;
  winningTxid?: string;
  serverSeed?: string;
  beacon?: Array<{ chain: string; hash: string }>;
  resultHash?: string;
}

export interface PlayerInfo {
  id: string;
  name: string;
  currency: Currency;
  balance: number;
  streak: number;
  totalBets: number;
  totalWon: number;
}

export interface SettledRound {
  id: string;
  number: number;
  commitHash: string;
  serverSeed: string;
  beacon: Array<{ chain: string; hash: string }>;
  resultHash: string;
  coinPool: string[];
  winningChain: string;
  winningTxid: string;
  totalStaked: number;
  totalPaidOut: number;
  housePnl: number;
  bets: Array<{
    id: string;
    playerId: string;
    type: string;
    selection: string;
    amount: number;
    won: boolean;
    payout: number;
    multiplier: number;
  }>;
  settledAt: number;
}

export interface MyResult {
  roundId: string;
  bet: {
    type: string;
    selection: string;
    amount: number;
    won: boolean;
    payout: number;
    multiplier: number;
  };
}

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  USD: '$',
  EUR: '€',
  TRY: '₺',
  GBP: '£',
};

export const SERVER_URL = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:4000';

export const HEX_CHARS = ['0','1','2','3','4','5','6','7','8','9','a','b','c','d','e','f'];
