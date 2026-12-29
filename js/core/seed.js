/**
 * Anchor Seed Library
 * Deterministic PRNG (Mulberry32) and string hashing utilities so levels,
 * spawns, and procedural content are reproducible from a single anchor seed.
 */

/**
 * Hash a string seed into an unsigned 32-bit integer (FNV-1a).
 * @param {string | number} seed
 * @returns {number}
 */
export function hashSeed(seed) {
  const str = String(seed);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Create a seeded pseudo-random number generator.
 * @param {string | number} seed
 */
export function createSeededRNG(seed) {
  let state = hashSeed(seed);

  return {
    /** Original seed value */
    seed: String(seed),

    /** Returns a float in [0, 1) */
    next() {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },

    /** Returns a float in [min, max) */
    range(min, max) {
      return min + this.next() * (max - min);
    },

    /** Returns an integer in [min, max] inclusive */
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },

    /** Picks a random element from an array */
    pick(items) {
      if (!items.length) return undefined;
      return items[this.int(0, items.length - 1)];
    },
  };
}
