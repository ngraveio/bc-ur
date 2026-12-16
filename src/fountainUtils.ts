import { intToBytes } from "./utils";
import Xoshiro from "./xoshiro";
import randomSampler from "@keystonehq/alias-sampling";

const createDegreeChooser = (seqLength: number) => {
  const degreeProbabilities = [...new Array(seqLength)].map((_, index) => 1 / (index + 1));
  let source: Xoshiro;
  const sampler = randomSampler(degreeProbabilities, undefined, () => source.nextDouble());

  return (rng: Xoshiro): number => {
    source = rng;

    return sampler.next() + 1;
  }
}

// The sampler's table has an entry per fragment and is the same for every part of a message.
let degreeChooser = { seqLength: 1, choose: createDegreeChooser(1) };

export const chooseDegree = (seqLength: number, rng: Xoshiro): number => {
  if (degreeChooser.seqLength !== seqLength) {
    degreeChooser = { seqLength, choose: createDegreeChooser(seqLength) };
  }

  return degreeChooser.choose(rng);
}

/**
 * Returns the first `count` items of the shuffled `items`
 */
export const shuffle = (items: number[], rng: Xoshiro, count: number = items.length): number[] => {
  const remaining = Uint32Array.from(items);
  const result: number[] = [];

  for (let left = items.length; result.length < count; left--) {
    const index = rng.nextInt(0, left - 1);

    result.push(remaining[index]);
    remaining.copyWithin(index, index + 1, left);
  }

  return result;
}


export const chooseFragments = (seqNum: number, seqLength: number, checksum: number): number[] => {
  // The first `seqLenth` parts are the "pure" fragments, not mixed with any
  // others. This means that if you only generate the first `seqLenth` parts,
  // then you have all the parts you need to decode the message.
  if (seqNum <= seqLength) {
    return [seqNum - 1];
  } else {
    const seed = Buffer.concat([intToBytes(seqNum), intToBytes(checksum)]);
    const rng = new Xoshiro(seed);
    const degree = chooseDegree(seqLength, rng);
    const indexes = [...new Array(seqLength)].map((_, index) => index);

    return shuffle(indexes, rng, degree);
  }
}
