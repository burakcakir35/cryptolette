import { BetType } from './bets';

export interface BetRecord {
  type: BetType;
  selection: string;
}

type GroupId = string;

export function complementaryGroup(type: BetType, selection: string): GroupId | null {
  switch (type) {
    case 'LAST_CHAR_DIGIT':
    case 'LAST_CHAR_LETTER':
      return 'last-char-class';
    case 'LAST_CHAR_PARITY':
      return `last-char-parity`;
    case 'FIRST_CHAR_RANGE':
      return `first-char-range`;
    case 'SUM_PARITY':
      return `sum-parity`;
    default:
      return null;
  }
}

export function isCounterBet(existing: BetRecord[], candidate: BetRecord): boolean {
  const candidateGroup = complementaryGroup(candidate.type, candidate.selection);
  if (!candidateGroup) return false;

  for (const bet of existing) {
    const betGroup = complementaryGroup(bet.type, bet.selection);
    if (betGroup === candidateGroup && bet.selection !== candidate.selection) {
      return true;
    }
    if (betGroup === candidateGroup && bet.type !== candidate.type) {
      return true;
    }
  }
  return false;
}
