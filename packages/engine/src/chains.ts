export const HEX_ALPHABET = '0123456789abcdef';
export const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export type AlphabetType = 'HEX' | 'BASE58';

export interface ChainSpec {
  id: ChainId;
  name: string;
  alphabet: AlphabetType;
  alphabetChars: string;
  length: number;
  prefix: string;
}

export type ChainId =
  | 'BTC' | 'ETH' | 'TRX' | 'SOL'
  | 'LTC' | 'DOGE' | 'BCH' | 'XRP'
  | 'ADA' | 'DOT' | 'AVAX' | 'MATIC'
  | 'LINK' | 'UNI' | 'ATOM' | 'NEAR'
  | 'FTM' | 'ALGO' | 'XLM' | 'VET'
  | 'HBAR' | 'EOS' | 'XTZ' | 'USDT';

export const CHAINS: Record<ChainId, ChainSpec> = {
  BTC:  { id: 'BTC',  name: 'Bitcoin',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  ETH:  { id: 'ETH',  name: 'Ethereum',     alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  TRX:  { id: 'TRX',  name: 'TRON',         alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  SOL:  { id: 'SOL',  name: 'Solana',       alphabet: 'BASE58', alphabetChars: BASE58_ALPHABET, length: 88, prefix: '' },
  LTC:  { id: 'LTC',  name: 'Litecoin',     alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  DOGE: { id: 'DOGE', name: 'Dogecoin',     alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  BCH:  { id: 'BCH',  name: 'Bitcoin Cash',  alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  XRP:  { id: 'XRP',  name: 'Ripple',       alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  ADA:  { id: 'ADA',  name: 'Cardano',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  DOT:  { id: 'DOT',  name: 'Polkadot',     alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  AVAX: { id: 'AVAX', name: 'Avalanche',    alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  MATIC:{ id: 'MATIC',name: 'Polygon',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  LINK: { id: 'LINK', name: 'Chainlink',    alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  UNI:  { id: 'UNI',  name: 'Uniswap',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  ATOM: { id: 'ATOM', name: 'Cosmos',       alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  NEAR: { id: 'NEAR', name: 'Near',         alphabet: 'BASE58', alphabetChars: BASE58_ALPHABET, length: 44, prefix: '' },
  FTM:  { id: 'FTM',  name: 'Fantom',       alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  ALGO: { id: 'ALGO', name: 'Algorand',     alphabet: 'BASE58', alphabetChars: BASE58_ALPHABET, length: 52, prefix: '' },
  XLM:  { id: 'XLM',  name: 'Stellar',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  VET:  { id: 'VET',  name: 'VeChain',      alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '0x' },
  HBAR: { id: 'HBAR', name: 'Hedera',       alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  EOS:  { id: 'EOS',  name: 'EOS',          alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
  XTZ:  { id: 'XTZ',  name: 'Tezos',        alphabet: 'BASE58', alphabetChars: BASE58_ALPHABET, length: 51, prefix: '' },
  USDT: { id: 'USDT', name: 'Tether',       alphabet: 'HEX',    alphabetChars: HEX_ALPHABET,    length: 64, prefix: '' },
};

export const CHAIN_IDS = Object.keys(CHAINS) as ChainId[];
export const BEACON_CHAINS: ChainId[] = ['BTC', 'ETH', 'TRX', 'SOL'];
export const COIN_IDS: ChainId[] = CHAIN_IDS;
