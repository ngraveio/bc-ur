import shajs from 'sha.js';
import { crc32 } from 'crc';

export const sha256Hash = (data: Buffer | string) => shajs('sha256').update(data).digest();

export const partition = (s: string, n: number): string[] => s.match(new RegExp('.{1,' + n + '}', 'g')) || [s];

export const split = (s: Buffer, length: number): [Buffer, Buffer] => [s.slice(0, -length), s.slice(-length)]

export const getCRC = (message: Buffer): number => crc32(message);

export const getCRCHex = (message: Buffer): string => crc32(message).toString(16).padStart(8, '0');

export const toUint32 = (number: number): number => number >>> 0;

export const intToBytes = (num: number): Buffer => {
  const arr = new ArrayBuffer(4); // an Int32 takes 4 bytes
  const view = new DataView(arr);

  view.setUint32(0, num, false); // byteOffset = 0; litteEndian = false

  return Buffer.from(arr);
}

export const isURType = (type: string): boolean => {
  return type.split('').every((_, index) => {
    let c = type.charCodeAt(index);

    if ('a'.charCodeAt(0) <= c && c <= 'z'.charCodeAt(0)) return true;
    if ('0'.charCodeAt(0) <= c && c <= '9'.charCodeAt(0)) return true;
    if (c === '-'.charCodeAt(0)) return true;
    return false;
  })
}

export const hasPrefix = (s: string, prefix: string): boolean => s.indexOf(prefix) === 0;

// On 32-bit words: a loop over the bytes takes three times as long on an engine without a JIT
export const bufferXOR = (a: Buffer, b: Buffer): Buffer => {
  const length = Math.max(a.length, b.length);
  const result = new Int32Array(Math.ceil(length / 4));
  const other = new Int32Array(result.length);

  new Uint8Array(result.buffer).set(a);
  new Uint8Array(other.buffer).set(b);

  for (let i = 0; i < result.length; ++i) {
    result[i] ^= other[i];
  }

  return Buffer.from(result.buffer, 0, length);
}