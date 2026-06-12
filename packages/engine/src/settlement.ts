import { ChainId, CHAINS } from './chains';
import { BetType, evaluateBet, payoutMultiplier, betProbability, getRouletteMultipliers } from './bets';

function fixedMultiplier(type: BetType, selection: string): number | null {
  const mults = getRouletteMultipliers(0);
  if (type === 'EXACT_LAST_CHAR') return mults.match1;
  if (type === 'EXACT_MULTI_CHAR') {
    const chars = selection.split(',').length;
    if (chars === 2) return mults.match2;
    if (chars === 3) return mults.match3;
    if (chars === 4) return mults.match4;
    if (chars === 5) return mults.match5;
  }
  return null;
}

export interface PlacedBet {
  id: string;
  playerId: string;
  type: BetType;
  selection: string;
  amount: number;
  amountUsd: number;
  currency: string;
}

export interface SettledBet extends PlacedBet {
  won: boolean;
  payout: number;
  multiplier: number;
}

export interface SettlementResult {
  bets: SettledBet[];
  totalStaked: number;
  totalPaidOut: number;
  housePnl: number;
}

export function settleRound(
  bets: PlacedBet[],
  winningChain: ChainId,
  winningTxid: string,
  houseEdge: number,
): SettlementResult {
  const chain = CHAINS[winningChain];
  let totalStaked = 0;
  let totalPaidOut = 0;
  const settledBets: SettledBet[] = [];

  for (const bet of bets) {
    const won = evaluateBet(bet.type, bet.selection, chain, winningTxid);
    const fixed = fixedMultiplier(bet.type, bet.selection);
    const mult = fixed !== null
      ? fixed
      : payoutMultiplier(betProbability(bet.type, chain, bet.selection), houseEdge);
    const payout = won ? bet.amount * mult : 0;

    totalStaked += bet.amount;
    totalPaidOut += payout;

    settledBets.push({
      ...bet,
      won,
      payout,
      multiplier: mult,
    });
  }

  return {
    bets: settledBets,
    totalStaked,
    totalPaidOut,
    housePnl: totalStaked - totalPaidOut,
  };
}

export function maxExposure(
  bets: PlacedBet[],
  chain: ChainId,
  houseEdge: number,
): number {
  const chainSpec = CHAINS[chain];
  let maxPay = 0;
  for (const bet of bets) {
    const fixed = fixedMultiplier(bet.type, bet.selection);
    const mult = fixed !== null
      ? fixed
      : payoutMultiplier(betProbability(bet.type, chainSpec, bet.selection), houseEdge);
    maxPay += bet.amount * mult;
  }
  return maxPay;
}
