// A tiny seeded random number generator (mulberry32), so a fixed ?seed=N always plays the
// same river: the same letters, in the same lanes, at the same speeds.

/** Returns a function that yields a float in [0, 1) from the given 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
