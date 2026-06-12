import { createHash } from 'crypto';

export class SeededRng {
  private seed: string;
  private counter = 0;
  private buffer: Buffer = Buffer.alloc(0);
  private pos = 0;

  constructor(seed: string) {
    this.seed = seed;
    this.fill();
  }

  private fill(): void {
    this.buffer = createHash('sha256')
      .update(`${this.seed}:${this.counter}`)
      .digest();
    this.pos = 0;
    this.counter++;
  }

  nextByte(): number {
    if (this.pos >= this.buffer.length) this.fill();
    return this.buffer[this.pos++];
  }

  nextInt(max: number): number {
    if (max <= 0 || max > 256) throw new Error('max must be 1..256');
    const limit = 256 - (256 % max);
    let v: number;
    do {
      v = this.nextByte();
    } while (v >= limit);
    return v % max;
  }

  nextFloat(): number {
    return this.nextByte() / 256;
  }
}
