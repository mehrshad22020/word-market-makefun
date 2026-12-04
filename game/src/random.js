// random.js — one tiny seeded random generator (mulberry32) plus the small
// helpers the game needs: shuffle a deck in place and pick a random item.
// Seeded so the screenshot scenes are the same every run; live play seeds
// from the clock.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shuffle `items` in place with `rand`, Fisher-Yates. Returns the array. */
export function shuffle(items, rand) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

/** One random item from `items` with `rand`. */
export function pick(items, rand) {
  return items[Math.floor(rand() * items.length)];
}
