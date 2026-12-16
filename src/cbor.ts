import assert from 'assert';

const cbor = require('cbor-sync');

export const cborEncode = (data: any): Buffer => {
  return cbor.encode(data);
}

export const cborDecode = (data: string | Buffer): any => {
  return cbor.decode(Buffer.isBuffer(data) ? data : Buffer.from(data as string, 'hex'));
}

enum MAJOR_TYPES {
  UNSIGNED = 0,
  BYTES = 2,
  ARRAY = 4
}

// cbor-sync runs the length a container declares before it looks at the data, so an item of a
// known type is read here, where no length is trusted.
export class CborReader {
  private offset = 0;

  constructor(private data: Buffer) { }

  public readArrayLength(): number {
    return this.readHead(MAJOR_TYPES.ARRAY);
  }

  public readUint32(): number {
    const value = this.readHead(MAJOR_TYPES.UNSIGNED);

    assert(value <= 0xFFFFFFFF, 'Invalid CBOR: number over 32 bits');

    return value;
  }

  public readBytes(): Buffer {
    const end = this.readHead(MAJOR_TYPES.BYTES) + this.offset;

    assert(end <= this.data.length, 'Invalid CBOR: data too short');

    const bytes = Buffer.from(this.data.slice(this.offset, end));
    this.offset = end;

    return bytes;
  }

  private readHead(majorType: MAJOR_TYPES): number {
    const initial = this.readByte();
    const info = initial & 0x1F;

    assert(initial >>> 5 === majorType, 'Invalid CBOR: unexpected type');
    // 28 to 30 are reserved and 31 is an indefinite length
    assert(info < 28, 'Invalid CBOR: unsupported length');

    if (info < 24) {
      return info;
    }

    let value = 0;

    for (let left = 2 ** (info - 24); left > 0; left--) {
      value = value * 256 + this.readByte();
    }

    return value;
  }

  private readByte(): number {
    assert(this.offset < this.data.length, 'Invalid CBOR: data too short');

    return this.data[this.offset++];
  }
}
