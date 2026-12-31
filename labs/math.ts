export const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
export const fmt = (x: number, digits = 2) => (Number.isFinite(x) ? String(Number(x.toFixed(digits))) : "—");
export const percent = (x: number, dp = 1) => fmt(100 * x, dp) + "%";
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const sum = (a: number[]) => a.reduce((acc, x) => acc + x, 0);
export const genotype = (a: string, b: string) => [a, b].sort().join("");
export function cross(mother: string, father: string) {
  return mother.split("").flatMap((m) => father.split("").map((f) => ({ m, f, g: genotype(m, f) })));
}
export function dihybrid(a: string, b: string) {
  const gametes = (p: string) =>
    p
      .slice(0, 2)
      .split("")
      .flatMap((i) =>
        p
          .slice(2)
          .split("")
          .map((j) => i + j),
      );
  const x = gametes(a),
    y = gametes(b);
  return { x, y, cells: x.map((m) => y.map((f) => genotype(m[0], f[0]) + genotype(m[1], f[1]))) };
}
export const counts = (values: string[], labels: string[]) =>
  labels.map((t) => values.reduce((a, v) => a + Number(t === v), 0));
export const choose = (n: number, k: number) => {
  if (k < 0 || k > n) return 0;
  let v = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) v = (v * (n + 1 - i)) / i;
  return v;
};
export const binomial = (n: number, p = 0.5) =>
  seq(n + 1).map((k) => choose(n, k) * p ** k * (1 - p) ** (n - k));
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function sample(n: number, p: number, random: () => number) {
  let k = 0;
  for (let i = 0; i < n; i++) if (random() < p) k++;
  return k;
}
