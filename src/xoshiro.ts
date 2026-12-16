import { sha256Hash } from "./utils";
import BigNumber from 'bignumber.js'

const TWO_32 = 0x100000000;

// xoshiro256** on 32-bit halves. A mixed part takes one draw for every fragment mixed into it,
// and with big integers that is too slow on an engine without a JIT.
export default class Xoshiro {
  // The four 64-bit words of the state, the high half of each first
  private s: Uint32Array;
  // The 64-bit word rolled last
  private high = 0;
  private low = 0;

  constructor(seed: Buffer) {
    const digest = sha256Hash(seed);

    this.s = new Uint32Array(8).map((_, index) => digest.readUInt32BE(index * 4));
  }

  private roll(): void {
    const s = this.s;

    // result = rotl(s[1] * 5, 7) * 9
    const low5 = s[3] * 5;
    const high5 = s[2] * 5 + Math.floor(low5 / TWO_32);
    const low9 = ((low5 << 7 | (high5 >>> 0) >>> 25) >>> 0) * 9;
    const high9 = ((high5 << 7 | (low5 >>> 0) >>> 25) >>> 0) * 9 + Math.floor(low9 / TWO_32);
    this.high = high9 >>> 0;
    this.low = low9 >>> 0;

    // t = s[1] << 17
    const highT = s[2] << 17 | s[3] >>> 15;
    const lowT = s[3] << 17;

    // s[2] ^= s[0]
    s[4] ^= s[0];
    s[5] ^= s[1];
    // s[3] ^= s[1]
    s[6] ^= s[2];
    s[7] ^= s[3];
    // s[1] ^= s[2]
    s[2] ^= s[4];
    s[3] ^= s[5];
    // s[0] ^= s[3]
    s[0] ^= s[6];
    s[1] ^= s[7];

    // s[2] ^= t
    s[4] ^= highT;
    s[5] ^= lowT;

    // s[3] = rotl(s[3], 45)
    const high3 = s[6];
    const low3 = s[7];
    s[6] = low3 << 13 | high3 >>> 19;
    s[7] = high3 << 13 | low3 >>> 19;
  }

  next = (): BigNumber => {
    this.roll();

    return new BigNumber(this.high).times(TWO_32).plus(this.low);
  }

  nextDouble = (): number => {
    this.roll();

    return (this.high * TWO_32 + this.low) / (TWO_32 * TWO_32);
  }

  nextInt = (low: number, high: number): number => {
    return Math.floor((this.nextDouble() * (high - low + 1)) + low);
  }

  nextByte = () => this.nextInt(0, 255);

  nextData = (count: number) => (
    [...new Array(count)].map(() => this.nextByte())
  )
}
