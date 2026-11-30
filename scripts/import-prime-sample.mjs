// Project the published sample onto the fields the browser needs. Pin the input
// bytes so a future schema or convention change must be reviewed explicitly.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const source = readFileSync(process.argv[2]);
const expected = "b37546dca221ed2980b890c195cbce0c4a2a075b95cd33f32b751d3cef2e2c9b";
if (createHash("sha256").update(source).digest("hex") !== expected) {
  throw new Error("This importer requires the 2026-11-27 handoff sample.");
}
const raw = JSON.parse(source);
const gears = raw.gears.map(({ q, n_teeth, mirror_teeth }) => ({
  q,
  teeth: n_teeth,
  mirrors: mirror_teeth.map(({ tooth_j }) => tooth_j),
}));
const primes = raw.primes.map(({ p, generator, V, T, gears: readings }) => ({
  p, u: generator.u, v: generator.v, V, T,
  ticks: gears.map(({ q }) => readings[q].defined ? readings[q].tooth_j : null),
}));
const output = { gears, primes };
writeFileSync(new URL("../src/primes/sample.json", import.meta.url), JSON.stringify(output) + "\n");
