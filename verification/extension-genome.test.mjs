import assert from "node:assert/strict";
import { test } from "node:test";
import { grade } from "../app/grading.ts";
import { seeded } from "../labs/math.ts";
import { genomeExtras } from "../app/extension-genome.ts";

const numbers = (text) => (String(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

// 参考解仅用题面给出的数。每行列出单位、最小值、最大值及独立算法。
const checks = {
  "C11-U03": [
    "%",
    10,
    40,
    ([a, x, b, y]) => {
      assert.ok(y > x && y * a < x * b);
      return (100 * (b * x - a * y)) / (b * x);
    },
  ],
  "C11-U04": [
    "个",
    20,
    880,
    ([a, b, x, y]) => {
      assert.ok(a > b && x > y);
      const lostTemplates = ((a - b) * x) / a;
      return x - y - lostTemplates;
    },
  ],
  "C11-U05": [
    "%",
    10,
    90,
    ([h, l, m]) => {
      for (let n = 0; n <= 100; n++) if (n * h + (100 - n) * l === 100 * m) return n;
      assert.fail("均值不能由整数百分比得到");
    },
  ],
  "C11-U06": [
    "%",
    5,
    50,
    ([n, f, h, k]) => {
      assert.ok(n >= f + h);
      let cards = Array.from({ length: n }, (_, i) => [i < f + h, i < f]);
      for (let round = 0; round < k; round++)
        cards = cards.flatMap(([a, b]) => [
          [a, false],
          [b, false],
        ]);
      return (100 * cards.filter((card) => card.some(Boolean)).length) / cards.length;
    },
  ],
  "C11-U08": [
    "个",
    2,
    40,
    ([n, s, p]) => {
      for (let rings = 1; rings <= n; rings++) if (100 * rings * s >= n * p) return rings;
      assert.fail("无可行环数");
    },
  ],
  "C12-U01": [
    "Mb",
    300,
    1800,
    ([p, b, d]) => {
      assert.ok(d > 0);
      for (let size = 1; size <= 1800; size++) if (100 * (size - b - d) === size * p) return size;
      assert.fail("全长无整数解");
    },
  ],
  "C12-U04": [
    "%",
    25,
    500,
    ([n, a, b]) => {
      assert.ok(b > a);
      return (100 * n) / 2 ** (b - a);
    },
  ],
  "C13-U01": [
    "bp",
    2,
    88,
    ([a, b, c, d, e, f]) => {
      assert.ok(a <= b && b < c && c <= d && d < e && e <= f);
      return f - a + 1 - (b - a + 1 + (d - c + 1) + (f - e + 1));
    },
  ],
  "C13-U02": [
    "对",
    2,
    81,
    ([n, m]) => {
      assert.ok(n > m);
      let count = 0;
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          if (i < m) count++;
          if (j < m) count++;
        }
      return count;
    },
  ],
  "C13-U05": [
    "个",
    0,
    4,
    ([a, b, c, d, e, f, ...points]) => {
      assert.equal(points.length, 5);
      return points.filter((x) => a <= x && x <= b && c <= x && x <= d && e <= x && x <= f).length;
    },
  ],
  "C13-U06": [
    "单位",
    6,
    59,
    ([v, g, x]) => {
      for (let y = 1; y <= 60; y++) if ((x + y) * g === 2 * v) return y;
      assert.fail("背景无整数解");
    },
  ],
};

for (const [id, [unit, min, max, solve]] of Object.entries(checks)) {
  test(id + " 从题面复算并核对图示与极值", () => {
    const variant = genomeExtras[id],
      results = new Set();
    assert.ok(variant.title.trim());
    function verify(q, tag) {
      const { prompt, figure, hint, steps, answer } = q;
      const data = numbers(prompt),
        expected = solve(data),
        info = tag + " " + prompt;
      assert.equal(q.unit, unit, info);
      assert.equal(q.tolerance, 0, info);
      assert.equal(answer, expected, info);
      const question = { kind: "number", ...q };
      assert.equal(grade(question, String(expected)), true, info);
      assert.equal(grade(question, String(expected + 0.1)), false, info);
      assert.equal(grade(question, ""), false, info);
      assert.ok(answer >= min && answer <= max && Number.isInteger(answer * 2), info);
      if (!Number.isInteger(answer)) assert.match(prompt, /一位小数/);
      if (unit === "%") assert.match(prompt, /百分号前/);
      assert.ok(hint.trim() && steps.length >= 2 && steps.every((x) => x.trim()), info);
      assert.ok(numbers(steps.at(-1)).includes(expected), info);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\.\d{7,}|[：；]/);
      assert.ok(figure.title.trim() && figure.items.length >= 2 && figure.items.length <= 4);
      const shown = figure.items.flatMap(([, value]) => numbers(value));
      // 题面用汉字“一”表示乙图斑数。树图中甲支覆盖全部物种。
      const inputs =
        id === "C12-U04" ? [data[0], data[1], 1, data[2]] : id === "C13-U02" ? [data[0], ...data] : data;
      assert.deepEqual(shown, inputs, info);
      results.add(answer);
    }
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i + 1, 0x9e3779b1) >>> 0;
      const q = variant.make(seeded(seed));
      assert.deepEqual(q, variant.make(seeded(seed)));
      verify(q, "seed=" + seed);
    }
    // 逐一组合最多六次抽取的上下界，包含总量最大而分母最小等情况。
    for (let mask = 0; mask < 64; mask++) {
      let i = 0;
      verify(
        variant.make(() => (mask & (1 << i++) ? 1 - Number.EPSILON : 0)),
        "mask=" + mask,
      );
    }
    assert.equal(Math.min(...results), min);
    assert.equal(Math.max(...results), max);
    if (id === "C12-U04") assert.ok(results.has(100) && results.has(37.5));
  });
}

test("交集为空、仅一点、非空但无候选点以及端点命中", () => {
  const pairs = [
    [[8, 11, 13, 10], 0],
    [[2, 12, 12, 15], 1],
    [[2, 11, 10, 15], 0],
    [[2, 17, 6, 15], 4],
  ];
  for (const [[a, b, c, d], count] of pairs) {
    const draws = [(a - 2) / 7, (b - 11) / 7, (c - 5) / 9, (d - 10) / 6];
    const q = genomeExtras["C13-U05"].make(() => draws.shift());
    assert.deepEqual(numbers(q.prompt).slice(0, 6), [a, b, c, 18, 4, d]);
    assert.equal(q.answer, count);
  }
});

test("环数只在余数非零时向上取整", () => {
  for (const [seed, exact] of [
    [757, true],
    [1, false],
  ]) {
    const q = genomeExtras["C11-U08"].make(seeded(seed));
    const [n, s, p] = numbers(q.prompt);
    const need = (n * p) / 100;
    assert.equal(need % s === 0, exact);
    assert.ok(q.answer * s >= need && (q.answer - 1) * s < need);
  }
});
