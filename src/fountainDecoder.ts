import { bufferXOR, getCRC } from "./utils";
import { chooseFragments } from "./fountainUtils";
import { FountainEncoderPart } from "./fountainEncoder";
import { InvalidChecksumError } from "./errors";
import IndexSet from "./indexSet";

export class FountainDecoderPart {
  // Fragments of the parts taken out of `_indexes`, still mixed into `_fragment`
  private takenOut: Buffer[] = [];

  constructor(
    private _indexes: IndexSet,
    private _fragment: Buffer
  ) { }

  get indexes() { return this._indexes; }

  // Worked out on demand: a part that is dropped in the end never needs its bytes
  get fragment() {
    this._fragment = this.takenOut.reduce((fragment, other) => bufferXOR(fragment, other), this._fragment);
    this.takenOut = [];

    return this._fragment;
  }

  public static fromEncoderPart(encoderPart: FountainEncoderPart) {
    const indexes = chooseFragments(encoderPart.seqNum, encoderPart.seqLength, encoderPart.checksum);
    const fragment = encoderPart.fragment;

    return new FountainDecoderPart(IndexSet.from(indexes, encoderPart.seqLength), fragment);
  }

  public isSimple() {
    return this.indexes.size === 1;
  }

  /**
   * Whether the other parts already hold everything this one was mixed from
   */
  public isEmpty() {
    return this.indexes.size === 0;
  }

  /**
   * Takes `part` out of this one, if all the fragments mixed into it are mixed into this one too
   */
  public reduceBy(part: FountainDecoderPart): void {
    if (part.indexes.isSubsetOf(this.indexes)) {
      this.indexes.remove(part.indexes);
      this.takenOut.push(part.fragment);
    }
  }
}

type PartIndexes = number[];

export default class FountainDecoder {
  private error: Error | undefined;
  private result: Buffer | undefined = undefined;
  private expectedMessageLength: number = 0;
  private expectedChecksum: number = 0;
  private expectedFragmentLength: number = 0;
  private processedPartsCount: number = 0;
  private expectedFragmentCount: number = 0;
  private lastPart: FountainEncoderPart | undefined = undefined;
  private queuedParts: FountainDecoderPart[] = [];
  private mixedParts: FountainDecoderPart[] = [];
  // By the index of their fragment, in the order they came in
  private simpleParts: Map<number, FountainDecoderPart> = new Map();

  private validatePart(part: FountainEncoderPart) {
    // If this is the first part we've seen
    if (this.expectedFragmentCount === 0) {
      // Record the things that all the other parts we see will have to match to be valid.
      this.expectedFragmentCount = part.seqLength;
      this.expectedMessageLength = part.messageLength;
      this.expectedChecksum = part.checksum;
      this.expectedFragmentLength = part.fragment.length;
    }
    else {
      // If this part's values don't match the first part's values, throw away the part
      if (this.expectedFragmentCount !== part.seqLength) {
        return false;
      }
      if (this.expectedMessageLength !== part.messageLength) {
        return false;
      }
      if (this.expectedChecksum !== part.checksum) {
        return false;
      }
      if (this.expectedFragmentLength !== part.fragment.length) {
        return false;
      }
    }

    // This part should be processed
    return true;
  }

  private reduceMixedBy(part: FountainDecoderPart): void {
    const newMixed: FountainDecoderPart[] = [];

    this.mixedParts.forEach(mixedPart => {
      mixedPart.reduceBy(part);

      if (mixedPart.isSimple()) {
        this.queuedParts.push(mixedPart)
      } else if (!mixedPart.isEmpty()) {
        newMixed.push(mixedPart)
      }
    })

    this.mixedParts = newMixed;
  }

  private processSimplePart(part: FountainDecoderPart): void {
    // Don't process duplicate parts
    const fragmentIndex = part.indexes.first;

    if (this.simpleParts.has(fragmentIndex)) {
      return;
    }

    this.simpleParts.set(fragmentIndex, part);

    // If we've received all the parts
    if (this.simpleParts.size === this.expectedFragmentCount) {
      // Reassemble the message from its fragments
      const fragments = this.getExpectedPartIndexes().map(index => this.simpleParts.get(index)!.fragment);
      const message = FountainDecoder.joinFragments(fragments, this.expectedMessageLength)
      const checksum = getCRC(message);

      if (checksum === this.expectedChecksum) {
        this.result = message;
      } else {
        this.error = new InvalidChecksumError();
      }
    }
    else {
      this.reduceMixedBy(part);
    }
  }

  private processMixedPart(part: FountainDecoderPart): void {
    // Don't process duplicate parts
    if (this.mixedParts.some(({ indexes }) => indexes.equals(part.indexes))) {
      return;
    }

    // Reduce this part by all the others
    this.simpleParts.forEach(simplePart => part.reduceBy(simplePart));
    this.mixedParts.forEach(mixedPart => part.reduceBy(mixedPart));

    // If the part is now simple
    if (part.isSimple()) {
      // Add it to the queue
      this.queuedParts.push(part);
    } else if (!part.isEmpty()) {
      this.reduceMixedBy(part);

      this.mixedParts.push(part);
    }
  }

  private processQueuedItem(): void {
    if (this.queuedParts.length === 0) {
      return;
    }

    const part = this.queuedParts.shift()!;

    if (part.isSimple()) {
      this.processSimplePart(part);
    } else {
      this.processMixedPart(part);
    }
  }

  public static joinFragments = (fragments: Buffer[], messageLength: number) => {
    return Buffer.concat(fragments).slice(0, messageLength)
  }

  public receivePart(encoderPart: FountainEncoderPart): boolean {
    if (this.isComplete()) {
      return false;
    }

    if (!this.validatePart(encoderPart)) {
      return false;
    }

    this.lastPart = encoderPart;
    this.queuedParts.push(FountainDecoderPart.fromEncoderPart(encoderPart));

    while (!this.isComplete() && this.queuedParts.length > 0) {
      this.processQueuedItem();
    };

    this.processedPartsCount += 1;

    return true;
  }

  public isComplete() {
    return Boolean(this.result !== undefined && this.result.length > 0);
  }

  public isSuccess() {
    return Boolean(this.error === undefined && this.isComplete());
  }

  public resultMessage(): Buffer {
    return this.isSuccess() ? this.result! : Buffer.from([]);
  }

  public isFailure() {
    return this.error !== undefined;
  }

  public resultError() {
    return this.error ? this.error.message : '';
  }

  public expectedPartCount(): number {
    return this.expectedFragmentCount;
  }

  public getExpectedPartIndexes(): PartIndexes {
    return [...new Array(this.expectedFragmentCount)].map((_, index) => index);
  }

  public getReceivedPartIndexes(): PartIndexes {
    return [...this.simpleParts.keys()];
  }

  public getLastPartIndexes(): PartIndexes {
    return this.lastPart
      ? chooseFragments(this.lastPart.seqNum, this.lastPart.seqLength, this.lastPart.checksum)
      : [];
  }

  public estimatedPercentComplete(): number {
    if (this.isComplete()) {
      return 1;
    }

    const expectedPartCount = this.expectedPartCount();

    if (expectedPartCount === 0) {
      return 0;
    }

    // We multiply the expectedPartCount by `1.75` as a way to compensate for the facet
    // that `this.processedPartsCount` also tracks the duplicate parts that have been
    // processeed.
    return Math.min(0.99, this.processedPartsCount / (expectedPartCount * 1.75));
  }

  public getProgress(): number {
    if (this.isComplete()) {
      return 1;
    }

    const expectedPartCount = this.expectedPartCount();

    if (expectedPartCount === 0) {
      return 0;
    }

    return this.simpleParts.size / expectedPartCount;
  }
}

