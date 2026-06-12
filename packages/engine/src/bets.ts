import { ChainSpec, HEX_ALPHABET } from './chains';
import { stripPrefix, charValue, digitSum } from './txid';

export type BetType =
  | 'LAST_CHAR_DIGIT'
  | 'LAST_CHAR_LETTER'
  | 'LAST_CHAR_PARITY'
  | 'FIRST_CHAR_RANGE'
  | 'SUM_PARITY'
  | 'SUM_MOD'
  | 'EXACT_LAST_CHAR'
  | 'EXACT_MULTI_CHAR';

export interface BetInput {
  type: BetType;
  selection: string;
}

export function betProbability(type: BetType, chain: ChainSpec, selection?: string): number {
  const alpha = chain.alphabetChars;
  const digits = alpha.split('').filter(c => c >= '0' && c <= '9').length;
  switch (type) {
    case 'LAST_CHAR_DIGIT':
      return digits / alpha.length;
    case 'LAST_CHAR_LETTER':
      return (alpha.length - digits) / alpha.length;
    case 'LAST_CHAR_PARITY':
      return 0.5;
    case 'FIRST_CHAR_RANGE':
      return 0.5;
    case 'SUM_PARITY':
      return 0.5;
    case 'SUM_MOD': {
      const n = parseInt(selection || '10');
      return 1 / n;
    }
    case 'EXACT_LAST_CHAR':
      return 1 / alpha.length;
    case 'EXACT_MULTI_CHAR': {
      const chars = (selection || '').split(',').length;
      return Math.pow(1 / alpha.length, chars);
    }
    default:
      return 0;
  }
}

export function payoutMultiplier(probability: number, houseEdge: number): number {
  return (1 / probability) * (1 - houseEdge);
}

export function evaluateBet(
  type: BetType,
  selection: string,
  chain: ChainSpec,
  txid: string,
): boolean {
  const stripped = stripPrefix(chain, txid);
  const lastCh = stripped[stripped.length - 1];
  const firstCh = stripped[0];
  const alpha = chain.alphabetChars;

  switch (type) {
    case 'LAST_CHAR_DIGIT':
      return lastCh >= '0' && lastCh <= '9';
    case 'LAST_CHAR_LETTER':
      return !(lastCh >= '0' && lastCh <= '9');
    case 'LAST_CHAR_PARITY': {
      const v = charValue(lastCh, alpha);
      return selection === 'even' ? v % 2 === 0 : v % 2 === 1;
    }
    case 'FIRST_CHAR_RANGE': {
      const idx = charValue(firstCh, alpha);
      const half = Math.floor(alpha.length / 2);
      return selection === 'lower' ? idx < half : idx >= half;
    }
    case 'SUM_PARITY': {
      const sum = digitSum(stripped, alpha);
      return selection === 'even' ? sum % 2 === 0 : sum % 2 === 1;
    }
    case 'SUM_MOD': {
      const [nStr, remainderStr] = selection.split(':');
      const n = parseInt(nStr);
      const remainder = parseInt(remainderStr);
      const sum = digitSum(stripped, alpha);
      return sum % n === remainder;
    }
    case 'EXACT_LAST_CHAR':
      return lastCh === selection.toLowerCase();
    case 'EXACT_MULTI_CHAR': {
      const chars = selection.split(',');
      for (let i = 0; i < chars.length; i++) {
        const pos = stripped.length - 1 - i;
        if (pos < 0) return false;
        if (stripped[pos] !== chars[i].toLowerCase()) return false;
      }
      return true;
    }
    default:
      return false;
  }
}

export function getRouletteMultipliers(houseEdge: number): {
  match1: number;
  match2: number;
  match3: number;
  match4: number;
} {
  return {
    match1: Math.floor(payoutMultiplier(1 / 16, houseEdge)),
    match2: Math.floor(payoutMultiplier(1 / (16 * 16), houseEdge)),
    match3: Math.floor(payoutMultiplier(1 / (16 * 16 * 16), houseEdge)),
    match4: Math.floor(payoutMultiplier(1 / (16 * 16 * 16 * 16), houseEdge)),
  };
}
