import { Currency } from './config';

const COIN_USD: Record<string, number> = {
  BTC: 100000,
  ETH: 4000,
  SOL: 200,
  TRX: 0.3,
  USDT: 1,
  LTC: 120,
  DOGE: 0.4,
  XRP: 2.5,
};

const USD_FIAT: Record<Currency, number> = {
  USD: 1,
  EUR: 0.92,
  TRY: 41,
  GBP: 0.78,
};

export function isCoin(symbol: string): boolean {
  return symbol in COIN_USD;
}

export function getRate(from: string, to: string): number {
  if (isCoin(from)) {
    const usd = COIN_USD[from];
    if (to === 'USD') return usd;
    return usd * (USD_FIAT[to as Currency] || 1);
  }
  if (from === 'USD') return USD_FIAT[to as Currency] || 1;
  return 1;
}

export function convert(amount: number, from: string, to: string): number {
  return amount * getRate(from, to);
}

export function getAllRates(): { coinUsd: Record<string, number>; usdFiat: Record<string, number> } {
  return { coinUsd: { ...COIN_USD }, usdFiat: { ...USD_FIAT } };
}
