import { createHash, randomBytes } from 'crypto';
import { ChainId, CHAINS, BEACON_CHAINS } from './chains';
import { generateTxid } from './txid';
import { selectCoinPool, selectWinningCoin } from './pool';

export interface BeaconHash {
  chain: ChainId;
  hash: string;
}

export interface RoundData {
  roundId: string;
  serverSeed: string;
  commitHash: string;
  beacon: BeaconHash[];
  resultHash: string;
  coinPool: ChainId[];
  winningChain: ChainId;
  winningTxid: string;
}

export function generateServerSeed(): string {
  return randomBytes(32).toString('hex');
}

export function commit(serverSeed: string): string {
  return createHash('sha256').update(serverSeed).digest('hex');
}

export function captureBeacon(): BeaconHash[] {
  return BEACON_CHAINS.map(chain => ({
    chain,
    hash: randomBytes(32).toString('hex'),
  }));
}

export function computeResultHash(
  serverSeed: string,
  beacon: BeaconHash[],
  roundId: string,
): string {
  const beaconStr = beacon.map(b => `${b.chain}:${b.hash}`).join('|');
  return createHash('sha256')
    .update(`${serverSeed}|${beaconStr}|${roundId}`)
    .digest('hex');
}

export function deriveWinningTxid(resultHash: string, winningChain: ChainId): string {
  const chain = CHAINS[winningChain];
  return generateTxid(chain, resultHash);
}

export function verifyRound(round: RoundData): boolean {
  if (commit(round.serverSeed) !== round.commitHash) return false;

  const resultHash = computeResultHash(round.serverSeed, round.beacon, round.roundId);
  if (resultHash !== round.resultHash) return false;

  if (round.coinPool) {
    const pool = selectCoinPool(round.commitHash, round.roundId);
    if (pool.length !== round.coinPool.length) return false;
    for (let i = 0; i < pool.length; i++) {
      if (pool[i] !== round.coinPool[i]) return false;
    }
    const winner = selectWinningCoin(resultHash, pool);
    if (winner !== round.winningChain) return false;
  }

  const txid = deriveWinningTxid(resultHash, round.winningChain);
  if (txid !== round.winningTxid) return false;

  return true;
}
