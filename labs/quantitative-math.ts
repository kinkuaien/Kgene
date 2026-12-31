import { binomial, seq, sum, seeded } from "./math.ts";

export const normalDensity = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

// Integrate the standard normal density between 0 and z by Simpson's rule.
export function normalTail(z: number) {
  const n = 128,
    h = z / n;
  let v = normalDensity(0) + normalDensity(z);
  for (let i = 1; i < n; i++) v += (i % 2 ? 4 : 2) * normalDensity(i * h);
  return 0.5 - (h * v) / 3;
}
export function liability(x: number, shift: number, r: number) {
  const q = normalTail(x),
    qRel = normalTail(x - shift),
    mean = normalDensity(x) / q;
  return { q, qRel, mean, b: shift / mean, h2: shift / (mean * r) };
}
export function phenotypeDistribution(k: number, sd: number) {
  const ps = binomial(2 * k);
  const values = seq(ps.length).map((i) => 30 + 2 * i);
  const mixture = (x: number) => sum(ps.map((p, i) => (p * normalDensity((x - values[i]) / sd)) / sd));
  return { ps, values, mixture };
}
export function effectiveLoci(n: number, count: number, ends: number) {
  return count === 0 ? null : Math.log((ends * n) / count) / Math.log(4);
}
export function components(a: number, d: number, e: number, s: number) {
  const total = a + d + e;
  const H2 = (a + d) / total,
    h2 = a / total;
  return { total, H2, h2, response: s * h2, shares: [a / total, d / total, e / total] };
}
export function twinIndex(m: number, d: number) {
  return d >= 1 ? null : (m - d) / (1 - d);
}
export const segments = [
  [0, 1],
  [1, 2],
  [2, 3],
];
export const effect = [12, 11, 0];
export const candidates = (seen: boolean[]) =>
  seq(4).filter((i) => segments.every((seg, k) => !seen[k] || seg.includes(i) === effect[k] > 0));
export const threshold = (n: number) => -Math.log10(0.05 / n);
export function signals() {
  const rng = seeded(19244);
  const peaks: Record<number, number> = {
    8: 3.2,
    9: 4.4,
    10: 3.9,
    53: 4.8,
    54: 7.6,
    55: 7.8,
    56: 6.4,
    57: 4.7,
    58: 2.8,
    105: 5.9,
    106: 6.9,
    107: 6.3,
  };
  return seq(144).map((i) => peaks[i] ?? Math.min(2.7, -Math.log10(1 - rng())));
}
export const risks = (n: number, x: number, y: number) => ({
  high: x / n,
  base: y / n,
  ratio: y ? x / y : null,
  delta: (x - y) / n,
});

// Chapter 14, slide 12. Each observation is a plant classified by fruit weight in ounces.
export const tomatoCounts = {
  F1: [0, 0, 0, 0, 4, 14, 16, 12, 6, 0, 0, 0, 0],
  F2: [1, 1, 2, 0, 9, 13, 17, 14, 7, 4, 3, 0, 1],
};
export function tomatoStats(generation: keyof typeof tomatoCounts, sample: boolean) {
  const counts = tomatoCounts[generation];
  const weights = counts.map((_, i) => i + 6);
  const n = sum(counts);
  const total = sum(weights.map((x, i) => x * counts[i]));
  const mean = total / n;
  const deviations = weights.map((x, i) => counts[i] * (x - mean) ** 2);
  const ss = sum(deviations);
  const divisor = sample ? n - 1 : n;
  const variance = ss / divisor;
  return { counts, weights, n, total, mean, deviations, ss, divisor, variance, sd: Math.sqrt(variance) };
}
