import { SeededRng } from './rng';
import { ChainId, COIN_IDS } from './chains';

export const COIN_POOL_SIZE = 20;

export function selectCoinPool(commitHash: string, roundId: string): ChainId[] {
  const seed = `${commitHash}|${roundId}|coin-pool`;
  const rng = new SeededRng(seed);
  const pool = [...COIN_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, COIN_POOL_SIZE);
}

export function selectWinningCoin(resultHash: string, pool: ChainId[]): ChainId {
  const seed = `${resultHash}|winning-coin`;
  const rng = new SeededRng(seed);
  return pool[rng.nextInt(pool.length)];
}
