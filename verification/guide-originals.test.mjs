// Independent checks for the original 26 generators, using the data
// actually displayed in each draw. Never consult the guide to derive values.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDrill } from "../app/drills.ts";
import { checkPoint } from "../app/guide.ts";
const number = (s) => parseFloat(s);
function combinations(n, k) {
  const row = Array(k + 1).fill(0);
  row[0] = 1;
  for (let i = 0; i < n; i++) for (let j = k; j > 0; j--) row[j] += row[j - 1];
  return row[k];
}
const figures = {
  "C01-U01": ([, , cross, , color]) => [1, cross.includes("白") ? 2 : color === "白花" ? 1 : 3],
  "C02-U03": ([, , , n]) => [2 / 3, 3 ** number(n) / 4 ** number(n)],
  "C02-U04": ([, mate, , target]) => {
    let color = mate.startsWith("Yy") ? 1 / 4 : 1 / 2,
      shape = mate.endsWith("Rr") ? 1 / 4 : 1 / 2;
    return [target.startsWith("绿") ? color : 1 - color, target.endsWith("皱") ? shape : 1 - shape];
  },
  "C02-U05": ([n, k]) => [combinations(number(n), number(k))],
  "C02-U06": ([a, b]) => [(a + b) / 4, (3 * b - a) ** 2 / 16],
  "C02-U07": ([, , , n]) => [2 / 3, 3 ** number(n) / 4 ** number(n)],
  "C03-U01": ([total, wrinkled]) => [total - wrinkled],
  "C03-U02": ([all, excluded]) => [combinations(all, 2), all - excluded],
  "C03-U03": ([, type]) => [type === "自交" ? 9 / 16 : 1 / 4],
  "C04-U02": ([genome, count, when]) => [number(count) * (when === "减Ⅰ结束" ? 2 : 4), number(genome) / 2],
  "C04-U05": (_, q) => [q.prompt.includes("已知有") ? 2 : 4],
  "C06-U06": ([genome]) => [new Set(genome).size],
  "C06-U07": ([genome, error, , , change]) => [
    number(genome) / 2 + (change === "多一条" ? 1 : -1),
    error === "减Ⅰ" ? 2 : 1,
  ],
  "C05-U01": ([parents, r], q) => {
    const target = q.prompt.match(/F₂ 中 ([AaBb]{4}) 的/)[1],
      gamete = target[0] + target[2];
    const parental = parents.split(" 和 ").some((p) => p[0] + p[2] === gamete);
    return [parental ? 0 : 1, (parental ? 100 - number(r) : number(r)) / 2];
  },
  "C05-U03": ([a, b, c, d], q) => [q.prompt.includes("Ab/aB") ? a + d : b + c, a + b + c + d],
  "C05-U04": ([, l, r, x, y]) => [x + y, l + x + y + r + x + y],
  "C05-U05": ([l, r, x]) => [l + x, ((l + x) / 1000) * (r + x)],
  "C05-U07": ([l, r], q) => {
    const n = number(q.prompt.match(/(\d+) 个三点测交/)[1]),
      I = number(q.prompt.match(/干涉 I 为 ([\d.]+)/)[1]);
    const expected = n * (l / 100) * (r / 100);
    return [expected, expected - expected * I];
  },
  "C14-U01": ([base, step, goal], q) => {
    const k = (goal - base) / step;
    return [k, combinations(2 * number(q.prompt.match(/(\d+) 个独立位点/)[1]), k)];
  },
  "C14-U02": ([n, c], q) => (q.prompt.includes("轻果或重果") ? [1, c / n / 2] : [0, c / n]),
  "C14-U03": ([a, d, e]) => [a + d + e, a / (a + d + e)],
  "C17-U01": ([a, b, c]) => [2 * a + b, (100 * (a + b / 2)) / (a + b + c)],
  "C17-U02": ([aa]) => [Math.sqrt(number(aa) * 100), 100 - number(aa)],
  "C17-U03": ([f, m]) => [f / 2 + m / 2, 0],
  "C17-U04": ([freq, size]) => {
    const none = (100 - number(freq.match(/(\d+)%/)[1])) / 100;
    return [2 * number(size), (none * none) ** number(size)];
  },
  "C17-U05": ([w1, w2, w3], q) => {
    const x = number(q.prompt.match(/a 频率为 ([\d.]+)%/)[1]) / 100;
    return [2 * (1 - x) * x, w1 * (1 - x) ** 2 + w2 * 2 * x * (1 - x) + w3 * x * x];
  },
};
assert.equal(Object.keys(figures).length, 26);
for (const [id, solve] of Object.entries(figures)) {
  test(id + " 按原题图独立复算中间步骤", () => {
    for (let i = 0; i < 160; i++) {
      const seed = i === 1 ? 0xffffffff : Math.imul(i, 0x9e3779b9) >>> 0;
      const q = buildDrill(id, seed);
      const expected = solve(
        q.figure.items.map((r) => r[1]),
        q,
      );
      assert.equal(q.guide.length, expected.length, id);
      expected.forEach((v, index) => {
        const p = q.guide[index];
        assert(Math.abs(p.answer - v) < 1e-10, [id, seed, q.prompt, p.ask, p.answer, v].join(" "));
        assert(checkPoint(p, p.kind === "choice" ? String(v) : v.toFixed(p.digits)));
      });
    }
  });
}
