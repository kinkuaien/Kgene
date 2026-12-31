import { sum } from "./math.ts";
export type CrossData = {
  name: string;
  markers: [string, string, string];
  pairs: [string, number, number][];
  ref: string;
  note: string;
};
export const crosses: CrossData[] = [
  {
    name: "果蝇 ec / ct / cv",
    markers: ["ec", "ct", "cv"],
    pairs: [
      ["110", 2125, 2207],
      ["101", 273, 265],
      ["100", 217, 223],
      ["000", 5, 3],
    ],
    ref: "第 42–46 页",
    note: "第 42、46 页的合计栏印为 5138。八项相加是 5318。第 45 页的外侧率 14.8% 与计数不符，复算约 18.39%，与第 46 页的 18.4% 一致。",
  },
  {
    name: "果蝇 sn³ / w / m",
    markers: ["sn³", "w", "m"],
    pairs: [
      ["111", 372, 285],
      ["010", 95, 97],
      ["100", 4, 4],
      ["001", 91, 52],
    ],
    ref: "第 53–54 页",
    note: "一组互惠类计数为 91 与 52，差异较大。这里按原表计算，同时保留存活率或记录偏倚的可能。",
  },
  {
    name: "玉米 b / v / y",
    markers: ["b", "v", "y"],
    pairs: [
      ["011", 305, 275],
      ["101", 128, 112],
      ["001", 74, 66],
      ["000", 22, 18],
    ],
    ref: "第 87 页",
    note: "图上两区相加应为 18 + 28 = 46 cM。只看两端会漏掉双交换，外侧读数为 38%。",
  },
];
export function linkedGametes(trans: boolean, r: number) {
  const p = (1 - r) / 2,
    q = r / 2;
  return trans ? [q, q, p, p] : [p, p, q, q];
}
export function fromClasses(parent: number, leftOnly: number, rightOnly: number, dco: number) {
  const n = parent + leftOnly + rightOnly + dco;
  const left = (leftOnly + dco) / n,
    right = (rightOnly + dco) / n,
    outer = (leftOnly + rightOnly) / n;
  const expected = left * right * n,
    C = expected ? dco / expected : NaN;
  return { parent, leftOnly, rightOnly, dco, n, left, right, outer, expected, C, I: 1 - C };
}
export function mapThree(data: CrossData) {
  const vals = data.pairs.map(([code, a, b]) => ({ code, a, b, n: a + b })).sort((a, b) => b.n - a.n);
  const primary = vals[0].code;
  const changed = (v: string) => {
    if (v === primary) return -1;
    const flips = v.split("").map((bit, i) => bit !== primary[i]);
    return flips.indexOf(flips.filter(Boolean).length === 1);
  };
  const middle = changed(vals[3].code);
  const sides = [0, 1, 2].filter((i) => i !== middle);
  const leftIndex = vals.findIndex((t) => changed(t.code) === sides[0]);
  const rightIndex = vals.findIndex((t) => changed(t.code) === sides[1]);
  const rows = [vals[0], vals[leftIndex], vals[rightIndex], vals[3]];
  const order = [sides[0], middle, sides[1]];
  const render = (v: string, other = false, original = false) =>
    (original ? [0, 1, 2] : order).map((i) => ((v[i] === "1") !== other ? data.markers[i] : "+")).join(" ");
  const names = order.map((i) => data.markers[i]);
  return { order, rows, names, middle, render, ...fromClasses(rows[0].n, rows[1].n, rows[2].n, rows[3].n) };
}
export function predictThree(n: number, l: number, r: number, c: number) {
  const double = l * r * c,
    left = l - double,
    right = r - double,
    none = 1 - l - r + double;
  return [none, left, right, double].map((v) => v * n);
}
export function twoPoint(v: number[], repulsion: boolean) {
  const n = sum(v),
    rec = repulsion ? v[0] + v[3] : v[1] + v[2];
  return { n, rec, r: n ? rec / n : NaN, A: v[0] + v[1], B: v[0] + v[2] };
}
export function intervalCandidates(segments: [number, number, boolean][], count: number) {
  return Array.from({ length: count }, (_, i) => i + 1).filter((i) =>
    segments.every(([a, b, incl]) => (i >= a && i <= b) === incl),
  );
}
