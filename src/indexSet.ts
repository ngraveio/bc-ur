/**
 * A set of fragment indexes, one bit for each fragment of the message
 */
export default class IndexSet {
  // No word before `start` or after `end` holds an index
  private start = 0;
  private end: number;

  private constructor(
    private words: Uint32Array,
    private _size: number
  ) {
    this.end = words.length - 1;
    this.narrow();
  }

  public static from(indexes: number[], fragmentCount: number): IndexSet {
    const words = new Uint32Array(Math.ceil(fragmentCount / 32));

    indexes.forEach(index => {
      words[index >>> 5] |= 1 << (index & 31);
    });

    return new IndexSet(words, indexes.length);
  }

  get size() { return this._size; }

  /**
   * The lowest index in the set
   */
  get first(): number {
    const word = this.words[this.start];

    return this.start * 32 + 31 - Math.clz32(word & -word);
  }

  public equals(other: IndexSet): boolean {
    return this._size === other._size && this.isSubsetOf(other);
  }

  public isSubsetOf(other: IndexSet): boolean {
    if (this._size > other._size) {
      return false;
    }

    for (let i = this.start; i <= this.end; i++) {
      if (this.words[i] & ~other.words[i]) {
        return false;
      }
    }

    return true;
  }

  /**
   * Takes the indexes of `subset` out of this set
   */
  public remove(subset: IndexSet): void {
    for (let i = subset.start; i <= subset.end; i++) {
      this.words[i] ^= subset.words[i];
    }

    this._size -= subset._size;
    this.narrow();
  }

  private narrow(): void {
    while (this.start < this.end && this.words[this.start] === 0) {
      this.start++;
    }

    while (this.start < this.end && this.words[this.end] === 0) {
      this.end--;
    }
  }
}
