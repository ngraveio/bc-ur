import { CborReader } from "../src/cbor";
import { FountainEncoderPart } from "../src/fountainEncoder";

const fromHex = (hex: string) => FountainEncoderPart.fromCBOR(Buffer.from(hex, 'hex'));

describe('CBOR reader', () => {
  test('reads every width of a number', () => {
    const reader = new CborReader(Buffer.from('17' + '1818' + '190100' + '1a00010000' + '1b00000000ffffffff', 'hex'));

    expect([...new Array(5)].map(() => reader.readUint32())).toEqual([23, 24, 256, 65536, 4294967295]);
  });

  test('refuses a number over 32 bits', () => {
    expect(() => new CborReader(Buffer.from('1b0000000100000000', 'hex')).readUint32()).toThrow('over 32 bits');
  });

  test('refuses data that ends inside an item', () => {
    expect(() => new CborReader(Buffer.from([])).readUint32()).toThrow('too short');
    expect(() => new CborReader(Buffer.from('1a0000', 'hex')).readUint32()).toThrow('too short');
    expect(() => new CborReader(Buffer.from('43ffff', 'hex')).readBytes()).toThrow('too short');
    expect(() => new CborReader(Buffer.from('5affffffff00', 'hex')).readBytes()).toThrow('too short');
  });

  test('refuses an indefinite length', () => {
    expect(() => new CborReader(Buffer.from('9f01ff', 'hex')).readArrayLength()).toThrow('unsupported length');
    expect(() => new CborReader(Buffer.from('5f4101ff', 'hex')).readBytes()).toThrow('unsupported length');
  });
});

describe('Part from CBOR', () => {
  test('reads the five items of a part', () => {
    const part = fromHex('850a091901001a0167aa0743330f0f');

    expect(part.description()).toBe('seqNum:10, seqLen:9, messageLen:256, checksum:23570951, data:330f0f');
  });

  test('reads a part given as hex', () => {
    expect(FountainEncoderPart.fromCBOR('850a091901001a0167aa0743330f0f').seqNum).toBe(10);
  });

  // cbor-sync reads each of these for seconds, or until the memory is gone
  test.each([
    ['an array', '9affffffff'],
    ['an array with a 64-bit length', '9b00000001ffffffff'],
    ['a map', 'bbffffffffffffffff'],
    ['an array behind a tag', 'c19affffffff'],
    ['an array in place of the sequence number', '859affffffff0a0a0a4101'],
    ['a map in place of the fragment', '8501020304baffffffff'],
  ])('refuses %s of billions of items without reading it', (_, hex) => {
    const start = Date.now();

    expect(() => fromHex(hex)).toThrow();
    expect(Date.now() - start).toBeLessThan(500);
  });

  test.each([
    ['four items', '84010203040506'],
    ['a negative number', '8520020304' + '4101'],
    ['a float', '85fb3ff0000000000000020304' + '4101'],
    ['text in place of the fragment', '85010203046161'],
    ['an empty fragment', '850102030440'],
    ['a fragment longer than the data', '850102030442ff'],
  ])('refuses %s', (_, hex) => {
    expect(() => fromHex(hex)).toThrow();
  });
});
