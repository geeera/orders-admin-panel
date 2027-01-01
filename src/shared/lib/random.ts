export type Random = () => number;

/** Mulberry32: small, fast and repeatable, so the demo shows the same data on every visit. */
export function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function pick<const Items extends readonly [unknown, ...unknown[]]>(random: Random, items: Items): Items[number] {
  return items[Math.floor(random() * items.length)];
}
