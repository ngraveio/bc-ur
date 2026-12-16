import IndexSet from "../src/indexSet";

const setOf = (...indexes: number[]) => IndexSet.from(indexes, 100);

describe('Index set', () => {
  test('keeps the indexes on both sides of a word', () => {
    const indexes = [99, 0, 31, 64, 32, 63];
    const set = setOf(...indexes);

    expect(set.size).toBe(6);

    for (let index = 0; index < 100; index++) {
      expect(setOf(index).isSubsetOf(set)).toBe(indexes.includes(index));
    }
  });

  test.each([0, 1, 31, 32, 63, 99])('finds %d as the lowest index', index => {
    expect(setOf(index).first).toBe(index);
    expect(setOf(99, index).first).toBe(index);
  });

  test('compares sets', () => {
    expect(setOf(3, 40).equals(setOf(40, 3))).toBe(true);
    expect(setOf(3, 40).equals(setOf(3, 41))).toBe(false);
    expect(setOf(3, 40).equals(setOf(3, 40, 41))).toBe(false);

    expect(setOf(3, 40).isSubsetOf(setOf(1, 3, 40))).toBe(true);
    expect(setOf(3, 40).isSubsetOf(setOf(3, 40))).toBe(true);
    expect(setOf(3, 40).isSubsetOf(setOf(3, 41, 42))).toBe(false);
    expect(setOf(1, 3, 40).isSubsetOf(setOf(3, 40))).toBe(false);
    expect(setOf(31).isSubsetOf(setOf(31, 63))).toBe(true);
  });

  test('takes a subset out', () => {
    const set = setOf(3, 31, 40, 70, 99);

    set.remove(setOf(31, 40));
    expect(set.equals(setOf(3, 70, 99))).toBe(true);

    set.remove(setOf(3, 99));
    expect(set.equals(setOf(70))).toBe(true);
    expect(set.first).toBe(70);

    set.remove(setOf(70));
    expect(set.size).toBe(0);
  });
});
