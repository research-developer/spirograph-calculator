import { counts } from "../math";
import {
  defaults,
  speeds,
  type Drawing,
  type Settings,
  type Trace,
} from "../model";

export function formatCount(n: number, dozenal = false) {
  const d = n.toString(12).toUpperCase();
  return dozenal && d !== String(n) ? d + " [" + n + "]" : String(n);
}
const inRange = (n: number, low: number, high: number) =>
  Number.isSafeInteger(n) && n >= low && n <= high;
const signed = (n: number) => (n < 0 ? "n" + Math.abs(n) : String(n));
const parseSigned = (s: string) => Number(s.replace(/^n/, "-"));
function readTrace(token: string): Trace | undefined {
  const match = /^layer(\d+)x(\d+)x(\d+)x(\d+)x(n?\d+)x(n?\d+)$/.exec(token);
  if (!match) return;
  const [plate, gear, hole, ink, lo, hi] = match.slice(1).map(parseSigned);
  if (
    inRange(plate, 24, 300) &&
    inRange(gear, 12, plate - 1) &&
    inRange(hole, 10, 95) &&
    inRange(ink, 0, 7) &&
    Number.isSafeInteger(lo) &&
    Number.isSafeInteger(hi) &&
    hi >= lo
  )
    return { plate, gear, hole, ink, lo, hi };
}
export function decode(hash: string): Drawing {
  const settings: Settings = { ...defaults };
  const layers: Trace[] = [];
  let at: number | undefined, low: number | undefined, high: number | undefined;
  for (const t of hash.replace(/^#/, "").split("-")) {
    const numeric = /^(plate|gear|hole|ink)(\d+)$/.exec(t);
    if (numeric) {
      const key = numeric[1] as "plate" | "gear" | "hole" | "ink",
        n = Number(numeric[2]);
      const [min, max] = {
        plate: [24, 300],
        gear: [12, 299],
        hole: [10, 95],
        ink: [0, 7],
      }[key];
      if (inRange(n, min, max)) settings[key] = n;
    } else if (t === "drag" || t === "auto") settings.mode = t;
    else if (t === "base12") settings.dozenal = true;
    else if (t === "light") settings.light = true;
    else if (t === "keep") settings.keep = true;
    else if (t.startsWith("speed")) {
      const speed = speeds.find((v) => v === t.slice(5));
      if (speed) settings.speed = speed;
    } else if (/^(at|lo|hi)n?\d+$/.test(t)) {
      const n = parseSigned(t.slice(2));
      if (!Number.isSafeInteger(n)) continue;
      if (t.startsWith("at")) at = n;
      else if (t.startsWith("lo")) low = n;
      else high = n;
    } else if (t.startsWith("layer")) {
      const layer = readTrace(t);
      if (layer) layers.push(layer);
    }
  }
  if (settings.gear >= settings.plate) settings.gear = 12;
  const total = counts(settings.plate, settings.gear).total;
  const k = at ?? (settings.mode === "drag" ? 0 : total);
  return {
    settings,
    k,
    lo: Math.min(low ?? 0, k, 0),
    hi: Math.max(high ?? 0, k, 0),
    layers,
  };
}
export function encode(d: Drawing) {
  const s = d.settings,
    out: string[] = [];
  for (const key of ["plate", "gear", "hole", "ink"] as const)
    if (s[key] !== defaults[key]) out.push(key + s[key]);
  if (s.mode === "drag") out.push("drag");
  if (s.speed !== "1") out.push("speed" + s.speed);
  if (s.light) out.push("light");
  if (s.dozenal) out.push("base12");
  if (s.keep) out.push("keep");
  const start = s.mode === "drag" ? 0 : counts(s.plate, s.gear).total;
  if (d.k !== start) out.push("at" + signed(d.k));
  if (d.lo !== Math.min(0, d.k)) out.push("lo" + signed(d.lo));
  if (d.hi !== Math.max(0, d.k)) out.push("hi" + signed(d.hi));
  for (const t of d.layers)
    out.push(
      "layer" +
        [t.plate, t.gear, t.hole, t.ink, t.lo, t.hi].map(signed).join("x"),
    );
  return out.join("-");
}
export function move(d: Drawing, next: number) {
  d.k = next;
  if (d.settings.keep) {
    d.lo = Math.min(d.lo, next);
    d.hi = Math.max(d.hi, next);
  } else {
    d.lo = Math.min(0, next);
    d.hi = Math.max(0, next);
  }
}
export function resetTrace(d: Drawing) {
  d.k = d.lo = d.hi = 0;
}
export function newLayer(d: Drawing) {
  const { plate, gear, hole, ink } = d.settings;
  if (d.hi > d.lo)
    d.layers.push({ plate, gear, hole, ink, lo: d.lo, hi: d.hi });
  d.settings.ink = (ink + 1) % 8;
  resetTrace(d);
}
