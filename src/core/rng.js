// Small seeded RNG so battles and encounters are reproducible in tests.
export function makeRng(seed = Date.now()) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    weighted(list, key = "weight") {
      const total = list.reduce((s, e) => s + e[key], 0);
      let r = next() * total;
      for (const e of list) { r -= e[key]; if (r <= 0) return e; }
      return list[list.length - 1];
    },
  };
}
