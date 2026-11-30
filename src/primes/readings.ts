import sample from "./sample.json";
import { counts } from "../math";

export const { gears, primes } = sample;
export type PrimeRecord = (typeof primes)[number];
export type PrimeGear = (typeof gears)[number];

// Mirror teeth are listed in the same order as the six lines, with the first
// three in family b and the last three in family a.
export const lineNames = ["v", "u", "u − v", "2u − v", "u + v", "u − 2v"];
export function lines({ u, v }: PrimeRecord) {
  return [v, u, u - v, 2 * u - v, u + v, u - 2 * v];
}

export function reading(prime: PrimeRecord, gearIndex: number) {
  const gear = gears[gearIndex];
  const j = prime.ticks[gearIndex];
  if (j === null) return null;
  const ring = gear.teeth / 3;
  const k = j % ring;
  const mirrorLine = gear.mirrors.indexOf(j);
  // The additive orbit of zero contains one tooth. No physical gear rolls.
  const figure = k === 0
    ? { lobes: 1, trips: 0, total: 0 }
    : counts(ring, k);
  return { j, k, ring, mirrorLine, ...figure };
}
export type Reading = NonNullable<ReturnType<typeof reading>>;
export function orbitTooth(step: number, direction: number, teeth: number) {
  return (step * direction) % teeth;
}
