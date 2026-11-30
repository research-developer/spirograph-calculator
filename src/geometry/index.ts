import type { Setup } from "../model";
export const TAU = Math.PI * 2;
export const maxSegments = 20_000;
// All coordinates are normalized by the plate radius. Reduce phases before trig
// so closure and repeated trips have exactly the same floating-point inputs.
export function pose(s: Pick<Setup, "plate" | "gear" | "hole">, k: number) {
  const { plate, gear, hole } = s;
  const whole = Math.trunc(k),
    partial = k - whole,
    product = plate * gear,
    difference = plate - gear;
  const orbit = TAU * (((whole % plate) + partial) / plate);
  const phase = ((whole % product) * difference) % product;
  const turn = -TAU * (((phase + partial * difference) % product) / product);
  const radius = gear / plate,
    arm = 1 - radius;
  const cx = arm * Math.cos(orbit),
    cy = arm * Math.sin(orbit);
  const d = (radius * hole) / 100;
  return {
    cx,
    cy,
    turn,
    x: cx + d * Math.cos(turn),
    y: cy + d * Math.sin(turn),
  };
}
export function segmentCount(s: Setup, period: number) {
  // At least 48 vertices per revolution of the faster arm, usually four per tooth.
  return Math.min(
    maxSegments,
    Math.ceil(Math.max(period * 4, (48 * period) / Math.min(s.plate, s.gear))),
  );
}
export function sample(s: Setup, period: number) {
  const n = segmentCount(s, period),
    data = new Float64Array((n + 1) * 2);
  for (let j = 0; j <= n; j++) {
    const p = pose(s, (period * j) / n);
    data[2 * j] = p.x;
    data[2 * j + 1] = p.y;
  }
  return data;
}
