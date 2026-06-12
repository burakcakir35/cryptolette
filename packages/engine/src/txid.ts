import { SeededRng } from './rng';
import { ChainSpec, CHAINS, ChainId } from './chains';

export function generateTxid(chain: ChainSpec, seed: string): string {
  const rng = new SeededRng(seed);
  const chars = chain.alphabetChars;
  let txid = '';
  for (let i = 0; i < chain.length; i++) {
    txid += chars[rng.nextInt(chars.length)];
  }
  return chain.prefix + txid;
}

export function stripPrefix(chain: ChainSpec, txid: string): string {
  if (chain.prefix && txid.startsWith(chain.prefix)) {
    return txid.slice(chain.prefix.length);
  }
  return txid;
}

export function charValue(ch: string, alphabet: string): number {
  return alphabet.indexOf(ch.toLowerCase());
}

export function digitSum(txid: string, alphabet: string): number {
  let sum = 0;
  for (const ch of txid) {
    const v = charValue(ch, alphabet);
    if (v >= 0) sum += v;
  }
  return sum;
}

export function lastChar(chain: ChainSpec, txid: string): string {
  const stripped = stripPrefix(chain, txid);
  return stripped[stripped.length - 1];
}

export function getCharAtPosition(chain: ChainSpec, txid: string, posFromEnd: number): string {
  const stripped = stripPrefix(chain, txid);
  return stripped[stripped.length - 1 - posFromEnd];
}
