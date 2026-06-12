import { ChainId, CHAINS } from './chains';
import { BetType, evaluateBet, payoutMultiplier, betProbability } from './bets';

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
    const prob = betProbability(bet.type, chain, bet.selection);
    const mult = payoutMultiplier(prob, houseEdge);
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
    const prob = betProbability(bet.type, chainSpec, bet.selection);
    const mult = payoutMultiplier(prob, houseEdge);
    maxPay += bet.amount * mult;
  }
  return maxPay;
}
