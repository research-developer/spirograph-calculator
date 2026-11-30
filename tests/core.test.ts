import { test, expect } from "vitest";
import { counts, gcd, insideRates, rateStats, fraction } from "../src/math";
import { pose, sample, segmentCount, TAU } from "../src/geometry";
import {
  defaults,
  gears,
  plates,
  inks,
  holes,
  speeds,
  chainFor,
} from "../src/model";
import { decode, encode, formatCount, move, newLayer } from "../src/state";
const fixtures = [
  [96, 24, 24, 4, 1, 96],
  [96, 36, 12, 8, 3, 288],
  [105, 30, 15, 7, 2, 210],
  [105, 63, 21, 5, 3, 315],
  [100, 37, 1, 100, 37, 3700],
];
test.each(fixtures)(
  "plate %i and gear %i",
  (R, r, factor, lobes, trips, total) => {
    expect(counts(R, r)).toEqual({ factor, lobes, trips, total });
  },
);
test("every pair through 150 and every catalog pair agree with independent divisibility and rate rules", () => {
  function check(R: number, r: number) {
    let g = r;
    while (R % g || r % g) g--;
    const s = { ...defaults, plate: R, gear: r };
    const c = counts(R, r);
    if (
      c.factor !== g ||
      c.lobes !== R / g ||
      c.trips !== r / g ||
      c.total !== R * (r / g)
    )
      throw Error([R, r].join("/"));
    const { period, order } = rateStats(insideRates(R, r));
    if (Number(period) !== c.total || Number(order) !== c.lobes)
      throw Error("Incorrect harmonics");
    const a = pose(s, 0),
      b = pose(s, c.total);
    if (!Object.is(a.x, b.x) || !Object.is(a.y, b.y))
      throw Error("Unequal closing coordinates at " + R + "/" + r);
    // A matching center can only occur at integral multiples of R.
    for (let k = R; k < c.total; k += R)
      if ((k * (R - r)) % (R * r) === 0) throw Error("Early closure");
  }
  for (let R = 13; R <= 150; R++) for (let r = 12; r < R; r++) check(R, r);
  for (const R of plates) for (const r of gears) if (r < R) check(R, r);
});
test.each(fixtures)(
  "rolling r teeth generates the rotations, with no early pose closure, for %i/%i",
  (plate, gear, _g, _n, _t, period) => {
    const s = { ...defaults, plate, gear };
    const first = pose(s, 0);
    const generator = (TAU * gear) / plate;
    const cos = Math.cos(generator),
      sin = Math.sin(generator);
    for (let k = 0; k < period; k++) {
      const p = pose(s, k);
      if (
        k > 0 &&
        Math.hypot(first.cx - p.cx, first.cy - p.cy) < 1e-10 &&
        Math.abs(Math.sin(p.turn / 2)) < 1e-10
      )
        throw Error("Early closure");
      const next = pose(s, k + gear);
      const error = Math.hypot(
        next.x - (p.x * cos - p.y * sin),
        next.y - (p.x * sin + p.y * cos),
      );
      if (error > 1e-12) throw Error("Incorrect generator at tooth " + k);
    }
  },
);
test("whole and fractional teeth have the same pose on distant trips", () => {
  const s = { ...defaults, plate: 100, gear: 37 };
  const period = counts(s.plate, s.gear).total;
  for (const k of [
    Number.MAX_SAFE_INTEGER,
    -Number.MAX_SAFE_INTEGER,
    2 ** 42 + 0.25,
  ]) {
    expect(pose(s, k)).toEqual(pose(s, k % period));
  }
});
test("reduced rates and adaptive sampling", () => {
  expect(fraction(6n, -9n)).toEqual({ num: -2n, den: 3n });
  expect(gcd(0n, 0n)).toBe(0n);
  expect(() => fraction(0n, 0n)).toThrow();
  expect(chainFor(defaults).pen.d).toEqual({ num: 7n, den: 10n });
  const s = { ...defaults, plate: 300, gear: 299 };
  const period = counts(300, 299).total;
  expect(segmentCount(s, period)).toBe(20000);
  expect(sample(s, period).length).toBe(40002);
});
test("URL preserves settings, layers, reversals and cursor", () => {
  const d = decode("#future-token");
  expect(encode(d)).toBe("");
  for (const plate of plates)
    for (const gear of gears)
      for (const hole of holes) {
        Object.assign(d.settings, { plate, gear, hole });
        expect(decode("#" + encode(d))).toEqual(d);
      }
  for (const mode of ["auto", "drag"] as const)
    for (const speed of speeds)
      for (let ink = 0; ink < inks.length; ink++)
        for (const keep of [true, false])
          for (const light of [true, false])
            for (const dozenal of [true, false]) {
              const x = decode("");
              Object.assign(x.settings, {
                mode,
                speed,
                ink,
                keep,
                light,
                dozenal,
              });
              newLayer(x);
              move(x, -9);
              move(x, 6);
              expect(decode("#" + encode(x))).toEqual(x);
            }
  expect(decode("#plate24-gear96-atfoo-nope").settings.gear).toBe(12);
  expect(formatCount(288, true)).toBe("200 [288]");
  expect(formatCount(8, true)).toBe("8");
  expect(formatCount(288)).toBe("288");
});
