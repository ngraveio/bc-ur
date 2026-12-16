import FountainEncoder from "../src/fountainEncoder";
import { chooseDegree, chooseFragments, shuffle } from "../src/fountainUtils";
import { bufferXOR, getCRC, intToBytes, sha256Hash } from "../src/utils";
import Xoshiro from "../src/xoshiro";
import { makeMessage } from "./utils";
import randomSampler from "@keystonehq/alias-sampling";

describe('Xoshiro rng', () => {
  test('1', () => {
    const rng = new Xoshiro(Buffer.from('Wolf'));
    const numbers = [...new Array(100)].map(() => rng.next().mod(100).toNumber())
    const expectedNumbers = [42, 81, 85, 8, 82, 84, 76, 73, 70, 88, 2, 74, 40, 48, 77, 54, 88, 7, 5, 88, 37, 25, 82, 13, 69, 59, 30, 39, 11, 82, 19, 99, 45, 87, 30, 15, 32, 22, 89, 44, 92, 77, 29, 78, 4, 92, 44, 68, 92, 69, 1, 42, 89, 50, 37, 84, 63, 34, 32, 3, 17, 62, 40, 98, 82, 89, 24, 43, 85, 39, 15, 3, 99, 29, 20, 42, 27, 10, 85, 66, 50, 35, 69, 70, 70, 74, 30, 13, 72, 54, 11, 5, 70, 55, 91, 52, 10, 43, 43, 52]

    expect(numbers).toEqual(expectedNumbers);
  });

  test('2', () => {
    const checksum = intToBytes(getCRC(Buffer.from('Wolf')));
    const rng = new Xoshiro(checksum);
    const numbers = [...new Array(100)].map(() => rng.next().mod(100).toNumber())
    const expectedNumbers = [88, 44, 94, 74, 0, 99, 7, 77, 68, 35, 47, 78, 19, 21, 50, 15, 42, 36, 91, 11, 85, 39, 64, 22, 57, 11, 25, 12, 1, 91, 17, 75, 29, 47, 88, 11, 68, 58, 27, 65, 21, 54, 47, 54, 73, 83, 23, 58, 75, 27, 26, 15, 60, 36, 30, 21, 55, 57, 77, 76, 75, 47, 53, 76, 9, 91, 14, 69, 3, 95, 11, 73, 20, 99, 68, 61, 3, 98, 36, 98, 56, 65, 14, 80, 74, 57, 63, 68, 51, 56, 24, 39, 53, 80, 57, 51, 81, 3, 1, 30]

    expect(numbers).toEqual(expectedNumbers);
  });

  test('3', () => {
    const rng = new Xoshiro(Buffer.from('Wolf'));
    const numbers = [...new Array(100)].map(() => rng.nextInt(1, 10))
    const expectedNumbers = [6, 5, 8, 4, 10, 5, 7, 10, 4, 9, 10, 9, 7, 7, 1, 1, 2, 9, 9, 2, 6, 4, 5, 7, 8, 5, 4, 2, 3, 8, 7, 4, 5, 1, 10, 9, 3, 10, 2, 6, 8, 5, 7, 9, 3, 1, 5, 2, 7, 1, 4, 4, 4, 4, 9, 4, 5, 5, 6, 9, 5, 1, 2, 8, 3, 3, 2, 8, 4, 3, 2, 1, 10, 8, 9, 3, 10, 8, 5, 5, 6, 7, 10, 5, 8, 9, 4, 6, 4, 2, 10, 2, 1, 7, 9, 6, 7, 4, 2, 5]

    expect(numbers).toEqual(expectedNumbers);
  });
});

describe('Shuffle', () => {
  test('random shuffle', () => {
    const rng = new Xoshiro(Buffer.from('Wolf'));
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    const result = [...new Array(10)].map(() => shuffle(values, rng))
    const expectedResult = [
      [6, 4, 9, 3, 10, 5, 7, 8, 1, 2],
      [10, 8, 6, 5, 1, 2, 3, 9, 7, 4],
      [6, 4, 5, 8, 9, 3, 2, 1, 7, 10],
      [7, 3, 5, 1, 10, 9, 4, 8, 2, 6],
      [8, 5, 7, 10, 2, 1, 4, 3, 9, 6],
      [4, 3, 5, 6, 10, 2, 7, 8, 9, 1],
      [5, 1, 3, 9, 4, 6, 2, 10, 7, 8],
      [2, 1, 10, 8, 9, 4, 7, 6, 3, 5],
      [6, 7, 10, 4, 8, 9, 2, 3, 1, 5],
      [10, 2, 1, 7, 9, 5, 6, 3, 4, 8]
    ]

    expect(result).toEqual(expectedResult);
  });

  test('a shorter shuffle is the start of the full one', () => {
    const values = [...new Array(50)].map((_, index) => index);
    const full = shuffle(values, new Xoshiro(Buffer.from('Wolf')));

    [0, 1, 7, 50].forEach(count => {
      expect(shuffle(values, new Xoshiro(Buffer.from('Wolf')), count)).toEqual(full.slice(0, count));
    });
  });
});

describe('Random Sampler', () => {
  test('random sampler', () => {
    const rng = new Xoshiro(Buffer.from('Wolf'));
    const sampler = randomSampler([1, 2, 4, 8], undefined, rng.nextDouble as any);

    const samples = [...new Array(500)].map(() => sampler.next())
    const expectedSamples = [3, 3, 3, 3, 3, 3, 3, 0, 2, 3, 3, 3, 3, 1, 2, 2, 1, 3, 3, 2, 3, 3, 1, 1, 2, 1, 1, 3, 1, 3, 1, 2, 0, 2, 1, 0, 3, 3, 3, 1, 3, 3, 3, 3, 1, 3, 2, 3, 2, 2, 3, 3, 3, 3, 2, 3, 3, 0, 3, 3, 3, 3, 1, 2, 3, 3, 2, 2, 2, 1, 2, 2, 1, 2, 3, 1, 3, 0, 3, 2, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 1, 3, 3, 2, 0, 2, 2, 3, 1, 1, 2, 3, 2, 3, 3, 3, 3, 2, 3, 3, 3, 3, 3, 2, 3, 1, 2, 1, 1, 3, 1, 3, 2, 2, 3, 3, 3, 1, 3, 3, 3, 3, 3, 3, 3, 3, 2, 3, 2, 3, 3, 1, 2, 3, 3, 1, 3, 2, 3, 3, 3, 2, 3, 1, 3, 0, 3, 2, 1, 1, 3, 1, 3, 2, 3, 3, 3, 3, 2, 0, 3, 3, 1, 3, 0, 2, 1, 3, 3, 1, 1, 3, 1, 2, 3, 3, 3, 0, 2, 3, 2, 0, 1, 3, 3, 3, 2, 2, 2, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3, 2, 3, 3, 2, 0, 2, 3, 3, 3, 3, 2, 1, 1, 1, 2, 1, 3, 3, 3, 2, 2, 3, 3, 1, 2, 3, 0, 3, 2, 3, 3, 3, 3, 0, 2, 2, 3, 2, 2, 3, 3, 3, 3, 1, 3, 2, 3, 3, 3, 3, 3, 2, 2, 3, 1, 3, 0, 2, 1, 3, 3, 3, 3, 3, 3, 3, 3, 1, 3, 3, 3, 3, 2, 2, 2, 3, 1, 1, 3, 2, 2, 0, 3, 2, 1, 2, 1, 0, 3, 3, 3, 2, 2, 3, 2, 1, 2, 0, 0, 3, 3, 2, 3, 3, 2, 3, 3, 3, 3, 3, 2, 2, 2, 3, 3, 3, 3, 3, 1, 1, 3, 2, 2, 3, 1, 1, 0, 1, 3, 2, 3, 3, 2, 3, 3, 2, 3, 3, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2, 1, 2, 3, 3, 2, 2, 2, 2, 3, 3, 2, 0, 2, 1, 3, 3, 3, 3, 0, 3, 3, 3, 3, 2, 2, 3, 1, 3, 3, 3, 2, 3, 3, 3, 2, 3, 3, 3, 3, 2, 3, 2, 1, 3, 3, 3, 3, 2, 2, 0, 1, 2, 3, 2, 0, 3, 3, 3, 3, 3, 3, 1, 3, 3, 2, 3, 2, 2, 3, 3, 3, 3, 3, 2, 2, 3, 3, 2, 2, 2, 1, 3, 3, 3, 3, 1, 2, 3, 2, 3, 3, 2, 3, 2, 3, 3, 3, 2, 3, 1, 2, 3, 2, 1, 1, 3, 3, 2, 3, 3, 2, 3, 3, 0, 0, 1, 3, 3, 2, 3, 3, 3, 3, 1, 3, 3, 0, 3, 2, 3, 3, 1, 3, 3, 3, 3, 3, 3, 3, 0, 3, 3, 2]

    expect(samples).toEqual(expectedSamples);
  });
});

describe('Degree', () => {
  test('choose degree', () => {
    const message = makeMessage(1024);
    const fragmentLength = FountainEncoder.findNominalFragmentLength(message.length, 10, 100);
    const fragments = FountainEncoder.partitionMessage(message, fragmentLength);

    const degrees = [...new Array(200)].map((_, index) => {
      const rng = new Xoshiro(Buffer.from(`Wolf-${index + 1}`))
      return chooseDegree(fragments.length, rng);
    })
    const expectedDegrees = [11, 3, 6, 5, 2, 1, 2, 11, 1, 3, 9, 10, 10, 4, 2, 1, 1, 2, 1, 1, 5, 2, 4, 10, 3, 2, 1, 1, 3, 11, 2, 6, 2, 9, 9, 2, 6, 7, 2, 5, 2, 4, 3, 1, 6, 11, 2, 11, 3, 1, 6, 3, 1, 4, 5, 3, 6, 1, 1, 3, 1, 2, 2, 1, 4, 5, 1, 1, 9, 1, 1, 6, 4, 1, 5, 1, 2, 2, 3, 1, 1, 5, 2, 6, 1, 7, 11, 1, 8, 1, 5, 1, 1, 2, 2, 6, 4, 10, 1, 2, 5, 5, 5, 1, 1, 4, 1, 1, 1, 3, 5, 5, 5, 1, 4, 3, 3, 5, 1, 11, 3, 2, 8, 1, 2, 1, 1, 4, 5, 2, 1, 1, 1, 5, 6, 11, 10, 7, 4, 7, 1, 5, 3, 1, 1, 9, 1, 2, 5, 5, 2, 2, 3, 10, 1, 3, 2, 3, 3, 1, 1, 2, 1, 3, 2, 2, 1, 3, 8, 4, 1, 11, 6, 3, 1, 1, 1, 1, 1, 3, 1, 2, 1, 10, 1, 1, 8, 2, 7, 1, 2, 1, 9, 2, 10, 2, 1, 3, 4, 10]

    expect(degrees).toEqual(expectedDegrees);
  });
});

describe('Fragments', () => {
  test('choose fragments', () => {
    const message = makeMessage(1024);
    const checksum = getCRC(message);
    const fragmentLength = FountainEncoder.findNominalFragmentLength(message.length, 10, 100);
    const fragments = FountainEncoder.partitionMessage(message, fragmentLength);

    const fragmentIndexes = [...new Array(30)].map((_, index) => {
      return chooseFragments(index + 1, fragments.length, checksum)
        .sort((a, b) => a - b);
    })
    const expectedDegrees = [
      [0],
      [1],
      [2],
      [3],
      [4],
      [5],
      [6],
      [7],
      [8],
      [9],
      [10],
      [9],
      [2, 5, 6, 8, 9, 10],
      [8],
      [1, 5],
      [1],
      [0, 2, 4, 5, 8, 10],
      [5],
      [2],
      [2],
      [0, 1, 3, 4, 5, 7, 9, 10],
      [0, 1, 2, 3, 5, 6, 8, 9, 10],
      [0, 2, 4, 5, 7, 8, 9, 10],
      [3, 5],
      [4],
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [0, 1, 3, 4, 5, 6, 7, 9, 10],
      [6],
      [5, 6],
      [7]
    ]

    expect(fragmentIndexes).toEqual(expectedDegrees);
  });

  // The indexes as 1.1.13 gives them, hashed
  test.each([
    [50, 263, '3cbd0321a9c7267e33de9a874f5a34991a8dacf7eb5114660dfce782be97375c'],
    [333, 1428, '58d66b4c2147b0540e113e3e68a0b08164f70dbe349b32af40426ef033b2f0b0'],
    [1000, 2907, 'a74e6d7915f9033802706853925088fb14a82857ae437c069e1ae4220cddab1a'],
    [2500, 7679, '01991bde0d80fc4c6b5d80b77057568330e9f3c6cb6e0e6c4bbac2b1d60db867']
  ])('choose fragments of a message of %d', (seqLength, count, hash) => {
    const chosen = [...new Array(25)].map((_, index) => chooseFragments(seqLength + 1 + index, seqLength, 0x167aa07));

    expect(chosen.reduce((total, indexes) => total + indexes.length, 0)).toBe(count);
    expect(sha256Hash(JSON.stringify(chosen)).toString('hex')).toBe(hash);
  });
});

describe('XOR', () => {
  test('test xor', () => {
    const rng = new Xoshiro(Buffer.from('Wolf'))
    const data1 = Buffer.from(rng.nextData(10));

    expect(data1.toString('hex')).toEqual('916ec65cf77cadf55cd7')

    const data2 = Buffer.from(rng.nextData(10));

    expect(data2.toString('hex')).toEqual('f9cda1a1030026ddd42e')
    let data3 = Buffer.alloc(data1.length);

    data1.copy(data3);
    data3 = bufferXOR(data3, data2)

    expect(data3.toString('hex')).toEqual('68a367fdf47c8b2888f9')

    data3 = bufferXOR(data3, data1);

    expect(data3.equals(data2)).toBe(true)
  });

  test('covers every byte, whatever the length and the place in memory', () => {
    const bytes = new Xoshiro(Buffer.from('Wolf')).nextData(80);
    const memory = Buffer.from(bytes);

    [0, 1, 2, 3, 4, 5, 7, 8, 13, 33].forEach(length => {
      [0, 1, 2, 3].forEach(offset => {
        const first = memory.slice(offset, offset + length);
        const second = memory.slice(40 + offset, 40 + offset + length);
        const expected = [...first].map((byte, index) => byte ^ second[index]);

        expect([...bufferXOR(first, second)]).toEqual(expected);
      });
    });

    expect([...memory]).toEqual(bytes);
    expect([...bufferXOR(memory.slice(0, 6), memory.slice(6, 9))]).toEqual(
      [...bytes.slice(0, 3).map((byte, index) => byte ^ bytes[6 + index]), ...bytes.slice(3, 6)]
    );
  });
});