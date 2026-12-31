import test from "node:test";
import assert from "node:assert/strict";
import { chromExtras } from "../app/extension-chrom.ts";
import { seeded } from "../labs/math.ts";
import { grade } from "../app/grading.ts";

// Reconstruct the answer from what the student sees. Treat each record as one observation.
const pct = (num, den) => Math.floor((20000 * num + den) / (2 * den)) / 100;
const cases = {
  "C04-U02": [
    "个",
    4,
    18,
    ([cells, total, g1]) => {
      const possible = [];
      for (let i = 0; i <= cells; i++) if (i * g1 + ((cells - i) * g1) / 2 === total) possible.push(i);
      assert.equal(possible.length, 1);
      return possible[0];
    },
  ],
  "C04-U03": [
    "%",
    0.51,
    5.56,
    ([single, double, empty]) => {
      assert.equal(single + double + empty, 100);
      const viable = [single, single, double, empty];
      return pct(
        empty,
        viable.reduce((a, b) => a + b),
      );
    },
  ],
  "C04-U05": [
    "%",
    0.69,
    53.85,
    ([carrier, other, n]) => {
      // Only one of the equally likely transmission patterns in a carrier has no marked sons.
      let possible = 0;
      for (let pattern = 0; pattern < 2 ** n; pattern++) possible += other + (pattern === 0 ? carrier : 0);
      return pct(carrier, possible);
    },
  ],
  "C05-U03": [
    "个",
    12,
    846,
    ([, rate, n], q) => {
      const phase = q.figure.items[0][1];
      assert.ok(["AB/ab", "Ab/aB"].includes(phase));
      const weights = ["AB", "Ab", "aB", "ab"].map((g) =>
        phase.split("/").includes(g) ? (100 - rate) / 2 : rate / 2,
      );
      return (n * weights[0]) / (weights[0] + weights[1]);
    },
  ],
  "C05-U04": [
    "%",
    14,
    36.4,
    ([ab, bc, n, both]) => {
      const onlyAB = (n * ab) / 100 - both,
        onlyBC = (n * bc) / 100 - both;
      assert.ok(onlyAB >= 0 && onlyBC >= 0 && n >= onlyAB + onlyBC + both);
      return pct(onlyAB + onlyBC, n);
    },
  ],
  "C05-U05": [
    "个",
    0,
    240,
    ([left, right, c, n]) => {
      const joint = (n * left * right * Math.round(c * 10)) / 100000;
      assert.ok(Number.isInteger(joint) && joint <= (n * Math.min(left, right)) / 100);
      return joint;
    },
  ],
  "C05-U07": [
    "%",
    12.43,
    28,
    ([a, parent, b, recombinant]) => {
      assert.notEqual(a, b);
      const parents = (a * parent) / 100 + (b * (100 - recombinant)) / 100;
      return pct(a + b - parents, a + b);
    },
  ],
  "C06-U01": [
    "个",
    3,
    54,
    ([n, , first, last]) => {
      const retained = Array.from({ length: 12 }, (_, i) => i + 1).filter((i) => i < first || i > last);
      return n * 24 - n * (12 + retained.length);
    },
  ],
  "C06-U06": [
    "条",
    4,
    12,
    ([first, second, delta]) => {
      const possible = Array.from({ length: delta }, (_, i) => i + 1).filter(
        (x) => second * x - (first * x) / 2 === delta,
      );
      assert.equal(possible.length, 1);
      return possible[0];
    },
  ],
  "C06-U07": [
    "份",
    3,
    12,
    ([n, t, b]) => {
      const plain = n - t;
      for (let only = 0; only <= t; only++) if (plain + only + 2 * (t - only) === b) return only;
      assert.fail("标记总量与三类记录不相容");
    },
  ],
};
test("第 4–6 章进阶题使用单元 id", () =>
  assert.deepEqual(Object.keys(chromExtras).sort(), Object.keys(cases).sort()));
for (const [id, [unit, min, max, solve]] of Object.entries(cases)) {
  test(id + " " + chromExtras[id].title, () => {
    const { make } = chromExtras[id];
    const answers = new Set();
    function check(q) {
      const { prompt, figure, hint, steps, answer, tolerance } = q;
      assert.ok(hint.length > 0 && steps.length >= 2 && steps.every((s) => s.length > 0));
      assert.ok(figure.title && figure.items.length >= 2 && figure.items.length <= 4);
      const inputs = figure.items.map(([, value]) => {
        const number = parseFloat(value);
        if (Number.isFinite(number)) assert.ok(prompt.includes(String(number)), String(value) + " / " + prompt);
        return number;
      });
      const expected = solve(inputs, q);
      assert.equal(q.unit, unit);
      assert.equal(answer, expected, prompt);
      const percent = unit === "%";
      assert.ok(percent ? prompt.endsWith("保留两位小数。") : prompt.endsWith("填整数。"));
      assert.ok(percent ? tolerance >= 0.005 && tolerance < 0.01 : tolerance === 0);
      const formatted = expected.toFixed(percent ? 2 : 0);
      assert.ok(steps.at(-1).includes(formatted));
      const question = { ...q, kind: "number" };
      assert.ok(grade(question, formatted));
      for (const sign of [-1, 1])
        assert.equal(grade(question, String(expected + sign * (percent ? 0.01 : 1))), false);
      answers.add(answer);
    }
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      const q = make(seeded(seed));
      assert.deepEqual(q, make(seeded(seed)));
      check(q);
    }
    // Exercise all low/high input combinations, including opposite extremes.
    for (let mask = 0; mask < 16; mask++) {
      let index = 0;
      check(make(() => (mask & (1 << index++) ? 1 - Number.EPSILON : 0)));
    }
    assert.equal(Math.min(...answers), min);
    assert.equal(Math.max(...answers), max);
  });
}

test("C05-U05 全部并发系数与两段重组率组合均有整数期望", () => {
  const seen = new Set();
  for (const n of [2000, 4000])
    for (const left of [5, 10, 15])
      for (const right of [15, 20, 25])
        for (const [i, c] of [0, 0.4, 0.8, 1, 1.2, 1.6].entries()) {
          const draws = [(n / 2000 - 0.5) / 2, (left / 5 - 0.5) / 3, (right / 5 - 2.5) / 3, (i + 0.5) / 6];
          const q = chromExtras["C05-U05"].make(() => draws.shift());
          assert.deepEqual(
            q.figure.items.map(([, v]) => parseFloat(v)),
            [left, right, c, n],
          );
          assert.ok(Number.isInteger(q.answer));
          assert.equal(q.answer * 100000, n * left * right * Math.round(c * 10));
          seen.add(q.prompt);
        }
  assert.equal(seen.size, 108);
});
