import assert from "node:assert/strict";
import test from "node:test";
import { traitsExtras } from "../app/extension-traits.ts";
import { grade } from "../app/grading.ts";
import { seeded } from "../labs/math.ts";

// Read numbers from the learner's prompt, including direction and parity in words.
const nums = (s) => s.match(/\d+/g)?.map(Number) ?? [];
const pct = (a, b) => (100 * a) / b;
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const cases = {
  "C14-U02": ["平方克", (_, e, v) => v - e],
  "C14-U03": [
    "毫米",
    (s, x, h, d) => range(200).find((y) => (y - x) * h === (s.includes("小 ") ? -100 : 100) * d),
  ],
  "C14-U06": [
    "个",
    (_, a, b, c, d, e, f) =>
      range(Math.max(b, d)).filter((i) => i >= a && i <= b && i >= c && i <= d && (i < e || i > f)).length,
  ],
  "C14-U07": ["倍", (_, a, b, c, d) => a / b / (c / d)],
  "C15-U01": ["%", (_, n, f, m) => pct(f - (n - m), m)],
  "C15-U02": [
    "%",
    (_, g, m, w, lost) => {
      const original = range(100).find((i) => i * (100 - lost) === w * 100);
      return pct(m, g + m + original);
    },
  ],
  "C15-U07": [
    "%",
    (_, a, b, c) => {
      const offspring = [
        ["DD", "DD", "DD", "DD"],
        ["DD", "Dd", "Dd", "dd"],
        ["dd", "dd", "dd", "dd"],
      ];
      const mothers = [a, b, c].flatMap((n, i) => Array(n).fill(offspring[i]).flat());
      return pct(mothers.filter((x) => x === "dd").length, mothers.length);
    },
  ],
  "C16-U02": ["%", (_, a, b, c) => pct(a, a + b + c - c)],
  "C16-U04": [
    "个",
    (s, one, n, start, end) =>
      range(n).filter((i) => (i < start || i > end) && i % 2 !== Number(s.includes("奇数"))).length,
  ],
  "C17-U01": ["%", (_, a, b, y) => range(100).find((x) => (100 - x) * a + x * b === 100 * y)],
  "C17-U04": [
    "组",
    (_, p, limit) =>
      range(30).find((n) => 100n * BigInt(100 - p) ** BigInt(2 * n) <= BigInt(limit) * 100n ** BigInt(2 * n)),
  ],
  "C17-U07": ["次", (_, p, q, k) => range(600).find((n) => n * p * q >= k * 10000)],
};
const high = 1 - Number.EPSILON;
function verify(id, q) {
  const [unit, oracle] = cases[id];
  const values = nums(q.prompt);
  const raw = oracle(q.prompt, ...values);
  const decimal = q.prompt.includes("保留两位小数");
  const expected = decimal ? Math.round(raw * 100 + 1e-9) / 100 : raw;
  assert.ok(Number.isFinite(expected) && expected > 0, q.prompt);
  assert.equal(q.answer, expected, q.prompt);
  assert.equal(q.unit, unit);
  assert.ok(q.steps.length >= 2 && q.hint.length && q.figure.title.length);
  assert.ok(q.steps.at(-1).includes(decimal ? expected.toFixed(2) : String(expected)));
  assert.doesNotMatch(
    JSON.stringify([q.prompt, q.figure, q.hint, q.steps]),
    /NaN|Infinity|undefined|[：；]|\.\d{7,}/,
  );
  const data = q.figure.items.map(([, v]) => String(v));
  assert.ok(data.length >= 2 && data.length <= 4);
  assert.deepEqual(data.flatMap(nums), values);
  if (id === "C16-U04") assert.ok(q.prompt.includes(data.at(-1).slice(0, 2)));
  if (id === "C14-U03") assert.equal(data.at(-1).startsWith("-"), q.prompt.includes("小 "));
  const question = { ...q, kind: "number" };
  assert.equal(grade(question, String(expected)), true);
  assert.equal(grade(question, String(raw)), true);
  assert.equal(grade(question, String(expected + (decimal ? 0.01 : 1))), false);
  assert.equal(grade(question, ""), false);
  if (!decimal) assert.ok(Number.isInteger(expected) && q.tolerance === 0);
}
test("进阶题单元与独立复算表一致", () =>
  assert.deepEqual(Object.keys(traitsExtras).sort(), Object.keys(cases).sort()));
for (const id of Object.keys(cases)) {
  test(id + " 题面复算、图示、判分、复现和随机端点", () => {
    const { make, title } = traitsExtras[id];
    assert.ok(title.length > 0);
    const prompts = new Set(),
      answers = new Set();
    function check(q) {
      verify(id, q);
      prompts.add(q.prompt);
      answers.add(q.answer);
    }
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i, 0x9e3779b9) >>> 0;
      const q = make(seeded(seed));
      assert.deepEqual(q, make(seeded(seed)));
      check(q);
    }
    for (let mask = 0; mask < 32; mask++) {
      let j = 0;
      check(make(() => (mask & (1 << j++) ? high : 0)));
    }
    assert.ok(prompts.size >= 10 && answers.size >= 10);
  });
}
test("落空上限的全部组合，包括一组恰好达标", () => {
  const make = traitsExtras["C17-U04"].make;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 8; j++) {
      const draws = [(i + 0.5) / 5, (j + 0.5) / 8];
      const q = make(() => draws.shift());
      verify("C17-U04", q);
      if (i === 4 && j === 4) assert.equal(q.answer, 1);
    }
});
test("相遇次数恰好整除及必须向上取整", () => {
  const make = traitsExtras["C17-U07"].make;
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 20; k++) {
        const draws = [(i + 0.5) / 7, (j + 0.5) / 3, (k + 0.5) / 20];
        verify(
          "C17-U07",
          make(() => draws.shift()),
        );
      }
});
test("优势比恰落在舍入中点，按四舍五入判分", () => {
  const draws = [0, 2.5 / 19, 2.5 / 19, 1.5 / 23];
  const q = traitsExtras["C14-U07"].make(() => draws.shift());
  assert.equal(q.answer, 1.13);
  verify("C14-U07", q);
});
