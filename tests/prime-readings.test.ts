import { expect, test } from "vitest";
import { gears, primes, reading, lines, orbitTooth } from "../src/primes/readings";

test("the sample contains every split prime through 1,000 and all 13 gears", () => {
  const splitPrimes = Array.from({ length: 1001 }, (_, i) => i).filter(p => {
    if (p <= 1 || p % 3 !== 1) return false;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) return false;
    return true;
  });
  expect(primes.map(({ p }) => p)).toEqual(splitPrimes);
  expect(gears.map(({ q }) => q)).toEqual([5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]);
});

test("all 1,040 sample slots match integer orbit, mirror and quadratic identities", () => {
  for (const p of primes) {
    const v = BigInt(p.V), t = BigInt(p.T);
    expect(p.u ** 2 - p.u * p.v + p.v ** 2).toBe(p.p);
    const values = lines(p);
    expect(3 * values.reduce((a, b) => a * b, 1)).toBe(p.V);
    expect(t * t + 3n * v * v).toBe(4n * BigInt(p.p) ** 6n);
    for (const [index, gear] of gears.entries()) {
      const r = reading(p, index);
      expect(r === null).toBe(p.p === gear.q);
      if (!r) continue;
      expect(r.k).toBe(r.j % r.ring);
      expect(r.mirrorLine).toBe(values.findIndex(l => l % gear.q === 0));
      const squares = new Set(Array.from({ length: gear.q }, (_, n) => n * n % gear.q));
      expect(squares.has(p.p % gear.q)).toBe(r.k % 2 === 0);
      const orbit = new Set<number>();
      let tooth = 0;
      do { orbit.add(tooth); tooth = (tooth + r.k) % r.ring; } while (tooth !== 0);
      expect(orbit.size).toBe(r.lobes);
      expect(orbitTooth(orbit.size, r.k, r.ring)).toBe(0);
      expect(r.total).toBe(r.lobes * r.k);
      expect(r.trips * r.ring).toBe(r.total);
    }
  }
});
