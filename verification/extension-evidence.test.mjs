import test from "node:test";
import assert from "node:assert/strict";
import { evidenceExtras } from "../app/extension-evidence.ts";
import { seeded } from "../labs/math.ts";
import { grade } from "../app/grading.ts";

// Reconstruct each answer from the displayed inputs only.
const percent = (a, b) => Math.floor((20000 * a + b) / (2 * b)) / 100;
const checks = {
  "C07-U01": [
    "条",
    4,
    13,
    ([total, star, m, n]) => {
      assert.equal(star % m, 0);
      assert.equal((total - star) % n, 0);
      return star / m + (total - star) / n;
    },
  ],
  "C07-U02": [
    "张",
    1,
    16,
    ([total, a, b, none]) => {
      const onlyB = total - none - a;
      assert.ok(onlyB > 0 && onlyB < b);
      return b - onlyB;
    },
  ],
  "C07-U04": [
    "格",
    1,
    15,
    ([size, a, b]) => {
      assert.ok(a >= 0 && a < b && b < size);
      for (let i = 1; i < size; i++) if ((a + i) % size === b || (size + a - i) % size === b) return i;
    },
  ],
  "C07-U05": [
    "张",
    16,
    180,
    ([a, p, q]) => {
      assert.notEqual(p, q);
      assert.equal((a * p) % 100, 0);
      for (let b = 1; b <= 180; b++) if (b * q === a * p) return b;
    },
  ],
  "C07-U06": ["%", 7.69, 55.56, ([total, outer, same]) => percent(total - outer - same, total - outer)],
  "C08-U03": [
    "对",
    10,
    230,
    ([size, total, low, high]) => {
      assert.equal(low, 2);
      assert.equal(high, 3);
      for (let n = 0; n <= size; n++) if ((size - n) * low + n * high === total) return n;
    },
  ],
  "C08-U05": [
    "个",
    3,
    12,
    ([total, core, gap]) => {
      let length = core,
        n = 1;
      assert.ok(core > 0 && gap > 0);
      while (length < total) {
        length += core + gap;
        n++;
      }
      assert.equal(length, total);
      return n;
    },
  ],
  "C09-U01": [
    "%",
    1.95,
    40.63, // 13 heavy strands out of 32, rounded half up.
    ([heavy, mixed, light, rounds]) => {
      let old = 2 * heavy + mixed,
        other = 2 * light + mixed;
      for (let i = 0; i < rounds; i++) other += old + other;
      return percent(old, old + other);
    },
  ],
  "C09-U04": [
    "格",
    0,
    2,
    ([size, plus, minus]) => {
      assert.equal(size, 3);
      return [0, 1, 2].find((n) => (plus + n - minus) % size === 0);
    },
  ],
  "C10-U01": [
    "%",
    3.23,
    92.59,
    ([a, x, b, y]) => {
      assert.notEqual(x, y);
      const groups = [...Array(a).fill(x), ...Array(b).fill(y)];
      return percent(
        groups.slice(0, a).reduce((s, n) => s + n),
        groups.reduce((s, n) => s + n),
      );
    },
  ],
  "C10-U05": [
    "列",
    0,
    3,
    (_, raw) => {
      const counts = Array(6).fill(0);
      for (const row of raw) {
        const labels = row.split("、").map(Number);
        assert.equal(new Set(labels).size, labels.length);
        for (const label of labels) {
          assert.ok(label >= 1 && label <= 6);
          counts[label - 1]++;
        }
      }
      return counts.filter((x) => x === 3).length;
    },
  ],
};
test("第 7–10 章进阶题按单元注册", () =>
  assert.deepEqual(Object.keys(evidenceExtras).sort(), Object.keys(checks).sort()));
for (const [id, [unit, min, max, solve]] of Object.entries(checks)) {
  test(id + " " + evidenceExtras[id].title, () => {
    const answers = new Set(),
      cases = new Set();
    const make = evidenceExtras[id].make;
    function check(q, source) {
      const raw = q.figure.items.map(([, value]) => value);
      assert.ok(raw.length <= 4);
      const values = raw.map((v) => Number.parseInt(v, 10));
      const expected = solve(values, raw);
      assert.ok(Number.isFinite(expected), source);
      assert.equal(q.answer, expected, source);
      assert.equal(q.unit, unit);
      assert.ok(q.steps.length >= 2 && q.hint.length > 0);
      assert.doesNotMatch(JSON.stringify(q), /NaN|undefined|Infinity/);
      assert.match(q.prompt, unit === "%" ? /保留两位小数/ : /填整数/);
      assert.ok(q.steps.at(-1).includes(unit === "%" ? expected.toFixed(2) + "%" : String(expected)));
      assert.ok(grade({ ...q, kind: "number" }, String(expected)));
      assert.ok(!grade({ ...q, kind: "number" }, String(expected + 0.01)));
      if (unit !== "%") assert.equal(q.tolerance, 0);
      answers.add(expected);
      if (id === "C07-U04") cases.add(Math.sign(2 * (values[2] - values[1]) - values[0]));
      if (id === "C09-U04") cases.add(Math.sign(values[1] - values[2]));
      if (id === "C10-U01") cases.add(Math.sign(values[1] - values[3]));
    }
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      const q = make(seeded(seed));
      assert.deepEqual(q, make(seeded(seed)));
      check(q, "seed " + seed);
    }
    // Exhaust low/high choices of the first four independent draws.
    for (let mask = 0; mask < 16; mask++) {
      let i = 0;
      check(
        make(() => (mask & (1 << i++) ? 1 - Number.EPSILON : 0)),
        "mask " + mask,
      );
    }
    if (id === "C07-U04") {
      const draws = [0.999, 0, 0.5];
      check(
        make(() => draws.shift()),
        "30 格环的两端相隔半周",
      );
    }
    assert.equal(Math.min(...answers), min);
    assert.equal(Math.max(...answers), max);
    if (id === "C07-U04" || id === "C09-U04") assert.deepEqual(cases, new Set([-1, 0, 1]));
    if (id === "C10-U01") assert.deepEqual(cases, new Set([-1, 1]));
  });
}
