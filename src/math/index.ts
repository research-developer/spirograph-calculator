export interface Fraction {
  num: bigint;
  den: bigint;
}
export function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}
export function lcm(a: bigint, b: bigint): bigint {
  if (!a || !b) return 0n;
  const product = (a / gcd(a, b)) * b;
  return product < 0n ? -product : product;
}
export function fraction(num: bigint, den: bigint): Fraction {
  if (!den) throw new RangeError("Zero denominator");
  const factor = gcd(num, den) * (den < 0n ? -1n : 1n);
  return { num: num / factor, den: den / factor };
}
export function rateStats(rates: Fraction[]) {
  if (!rates.length) throw new RangeError("At least one rate is required");
  const reduced = rates.map(({ num, den }) => fraction(num, den));
  const period = reduced.reduce((p, r) => lcm(p, r.den), 1n);
  const harmonics = reduced.map((r) => r.num * (period / r.den));
  const order = harmonics.reduce((g, n) => gcd(g, n - harmonics[0]), 0n);
  return { period, order };
}
export function counts(plate: number, gear: number) {
  if (
    !Number.isSafeInteger(plate) ||
    !Number.isSafeInteger(gear) ||
    gear <= 0 ||
    gear >= plate
  ) {
    throw new RangeError("An inside gear must be smaller than its plate");
  }
  const R = BigInt(plate),
    r = BigInt(gear),
    g = gcd(R, r);
  return {
    lobes: Number(R / g),
    trips: Number(r / g),
    total: Number(lcm(R, r)),
    factor: Number(g),
  };
}
export function insideRates(plate: number, gear: number) {
  const R = BigInt(plate),
    r = BigInt(gear);
  return [fraction(1n, R), fraction(r - R, R * r)];
}
