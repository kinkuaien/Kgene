import { seq, sum, sample, seeded } from "./math.ts";

export function alleleFrequency(AA: number, Aa: number, aa: number) {
  const total = AA + Aa + aa;
  if (total === 0) return null;
  return (2 * AA + Aa) / (2 * total);
}
export const mixFrequency = (p: number, migrant: number, m: number) => (1 - m) * p + m * migrant;
export const proportions = (p: number) => [p * p, 2 * p * (1 - p), (1 - p) ** 2];
export function xPath(f: number, m: number, generations: number) {
  const female = [f],
    male = [m],
    target = (2 * f + m) / 3;
  for (let t = 0; t < generations; t++) {
    female.push((female[t] + male[t]) / 2);
    male.push(female[t]);
  }
  return { female, male, target };
}
export function drift(n: number, p: number, t: number, reps: number, seed: number) {
  const random = seeded(seed);
  return seq(reps).map(() => {
    const traj = [p];
    for (let i = 1; i <= t; i++) traj.push(sample(2 * n, traj[i - 1], random) / (2 * n));
    return traj;
  });
}
export function nextFrequency(q: number, fitness: number[]) {
  const weighted = proportions(1 - q).map((v, i) => v * fitness[i]),
    avg = sum(weighted);
  if (avg === 0) return null;
  return { avg, q: (weighted[1] / 2 + weighted[2]) / avg };
}
export function selectOverTime(q: number, fitness: number[], times: number) {
  const values = [q];
  for (let t = 0; t < times; t++) {
    const next = nextFrequency(values[t], fitness);
    if (!next) break;
    values.push(next.q);
  }
  return values;
}
export function isolation(n: number, pair: number, survive: number, fertile: number) {
  const counts = [n, n * pair, n * pair * survive, n * pair * survive * fertile];
  return { counts, all: pair * survive * fertile };
}
