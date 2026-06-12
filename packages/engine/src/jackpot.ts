import { ChainSpec } from './chains';
import { stripPrefix } from './txid';

export interface JackpotConfig {
  contributionRate: number;
  majorShare: number;
  grandSeed: number;
  majorSeed: number;
  miniMultiplier: number;
  minorMultiplier: number;
  grandStreak: number;
  grandTailLength: number;
}

export const DEFAULT_JACKPOT_CONFIG: JackpotConfig = {
  contributionRate: 0.04,
  majorShare: 0.4,
  grandSeed: 0,
  majorSeed: 0,
  miniMultiplier: 10,
  minorMultiplier: 20,
  grandStreak: 7,
  grandTailLength: 5,
};

export interface JackpotPools {
  major: number;
  grand: number;
}

export type JackpotTier = 'MINI' | 'MINOR' | 'MAJOR' | 'GRAND';

export function initJackpot(cfg: JackpotConfig = DEFAULT_JACKPOT_CONFIG): JackpotPools {
  return { major: cfg.majorSeed, grand: cfg.grandSeed };
}

export function contribute(pools: JackpotPools, betUsd: number, cfg: JackpotConfig = DEFAULT_JACKPOT_CONFIG): void {
  const contribution = betUsd * cfg.contributionRate;
  pools.major += contribution * cfg.majorShare;
  pools.grand += contribution * (1 - cfg.majorShare);
}

export function drawFromPool(available: number, requested: number): { paid: number; capped: boolean } {
  if (requested <= available) return { paid: requested, capped: false };
  return { paid: available, capped: true };
}

export function hasIdenticalTail(chain: ChainSpec, txid: string, n: number): boolean {
  const stripped = stripPrefix(chain, txid);
  if (stripped.length < n) return false;
  const tail = stripped.slice(-n);
  return tail.split('').every(c => c === tail[0]);
}

export function tierForStreak(streak: number, cfg: JackpotConfig = DEFAULT_JACKPOT_CONFIG): JackpotTier | null {
  if (streak >= cfg.grandStreak) return 'GRAND';
  if (streak >= 6) return 'MAJOR';
  if (streak >= 5) return 'MINOR';
  if (streak >= 3) return 'MINI';
  return null;
}

export interface JackpotAward {
  tier: JackpotTier;
  amountUsd: number;
  capped: boolean;
}

export interface PlayerStreaks {
  [playerId: string]: number;
}

export function resolveJackpots(
  pools: JackpotPools,
  streaks: PlayerStreaks,
  outcomes: Array<{ playerId: string; won: boolean; betUsd: number }>,
  hasTail: boolean,
  cfg: JackpotConfig = DEFAULT_JACKPOT_CONFIG,
): JackpotAward[] {
  const awards: JackpotAward[] = [];

  for (const outcome of outcomes) {
    if (outcome.won) {
      streaks[outcome.playerId] = (streaks[outcome.playerId] || 0) + 1;
    } else {
      streaks[outcome.playerId] = 0;
    }

    const streak = streaks[outcome.playerId] || 0;
    const tier = tierForStreak(streak, cfg);
    if (!tier) continue;

    let requested = 0;
    switch (tier) {
      case 'MINI':
        requested = outcome.betUsd * cfg.miniMultiplier;
        break;
      case 'MINOR':
        requested = outcome.betUsd * cfg.minorMultiplier;
        break;
      case 'MAJOR': {
        const result = drawFromPool(pools.major, pools.major * 0.5);
        pools.major -= result.paid;
        awards.push({ tier: 'MAJOR', amountUsd: result.paid, capped: result.capped });
        continue;
      }
      case 'GRAND': {
        const result = drawFromPool(pools.grand, pools.grand);
        pools.grand -= result.paid;
        awards.push({ tier: 'GRAND', amountUsd: result.paid, capped: result.capped });
        streaks[outcome.playerId] = 0;
        continue;
      }
    }

    const result = drawFromPool(pools.major, requested);
    pools.major -= result.paid;
    awards.push({ tier, amountUsd: result.paid, capped: result.capped });
  }

  if (hasTail) {
    const tailBonus = drawFromPool(pools.grand, pools.grand * 0.1);
    if (tailBonus.paid > 0) {
      pools.grand -= tailBonus.paid;
      awards.push({ tier: 'GRAND', amountUsd: tailBonus.paid, capped: tailBonus.capped });
    }
  }

  return awards;
}
