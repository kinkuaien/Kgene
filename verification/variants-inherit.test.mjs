import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { grade } from "../app/grading.ts";
import { inherit, extensions } from "../app/variants-inherit.ts";
import { seeded } from "../labs/math.ts";

// Read the quantities in prompt order. Each oracle returns an integer fraction
// in the requested unit. No generator, chart or course math helper supplies it.
const integer = (n) => [n, 1];
const percent = (a, b) => [100 * a, b];
function ways(n, k) {
  const row = [1, ...Array(k).fill(0)];
  for (let i = 0; i < n; i++) for (let j = k; j > 0; j--) row[j] += row[j - 1];
  return row[k];
}
const oracles = {
  "C01-U01/q1": ["%", (mixed, pure) => percent(mixed, mixed + pure)],
  "C01-U02/q1": ["株", (east, west) => integer(east / 2 + west / 2)],
  "C01-U03/q2": ["%", (p, a, b) => percent(a + b, p + a + b)],
  "C01-U04/q0": ["个", (total, a) => integer(total / 2 - a)],
  "C01-U05/q1": ["无量纲", (a, h, b) => [2 * a + h, 2 * (a + b + h)]],
  "C02-U01/q1": ["份", (_, h, b) => integer(2 * b + h)],
  "C02-U02/q1": ["%", (_, purple, white) => percent(white, purple + white)],
  "C02-U03/q0": ["%", (n) => percent(2 ** n, 3 ** n)],
  "C02-U03/q2": ["个", (n) => integer(n / 3)],
  "C02-U04/q0": ["张", (a, b) => integer(2 * (a / 4 + b / 4))],
  "C02-U04/q2": ["株", (p, n) => integer(ways(3, 2) * 9 * ((p * n) / 64))],
  "C02-U05/q0": ["%", (n, k) => percent(ways(n, k), 2 ** n)],
  "C02-U05/q1": [
    "%",
    (sectors, white, n) => {
      let hits = 0;
      for (let k = 1; k <= n; k++) hits += ways(n, k) * white ** k * (sectors - white) ** (n - k);
      return percent(hits, sectors ** n);
    },
  ],
  "C02-U06/q0": [
    "无量纲",
    (...obs) => {
      const n = obs.reduce((s, v) => s + v, 0);
      return [4 * obs.reduce((s, v) => s + v * v, 0) - n * n, n];
    },
  ],
  "C02-U06/q2": [
    "张",
    (current, a, b, c, d, min) => {
      const weights = [a, b, c, d];
      let n = current;
      while (!weights.every((w) => w * n >= min * (a + b + c + d))) n++;
      return integer(n - current);
    },
  ],
  "C02-U07/q1": ["%", (carrier, other) => percent(carrier, 4 * (carrier + other))],
  "C02-U07/q2": [
    "%",
    (n) => {
      // Of nine equally weighted parental combinations, five preclude stripes.
      const total = 9 * 4 ** n;
      return percent(total - 5 * 4 ** n - 4 * 3 ** n, total);
    },
  ],
  "C02-U08/q1": ["个", (a, b, n) => integer((a * b * n) / 10000)],
  "C02-U08/q2": ["个百分点", (a, b, c) => percent(b + c - b, a + b + c)],
  "C03-U01/q1": ["株", (a, b) => integer(a + b - a / 2)],
  "C03-U01/q2": [
    "%",
    (a, b) => {
      const aa = a + 2 * b,
        bb = a,
        total = 4 * (a + b);
      return percent(total - aa - bb, total - bb);
    },
  ],
  "C03-U02/q0": ["只", (n) => integer(n - 2 * (n / 3))],
  "C03-U02/q1": ["种", (old, extra) => integer(old * extra + ways(extra, 2))],
  "C03-U03/q0": ["%", (a, b) => percent(2 * (a + b) - a, 2 * (a + b))],
  "C03-U03/q2": ["株", (rows, size) => integer(rows * size * (1 - 1 / 2 - 1 / 8))],
  "C03-U04/q0": ["个", (a, b) => integer((a + b) * (1 / 2 + 1 / 4 - 1 / 8))],
  "C03-U04/q2": ["组", (a, b, c) => integer(ways(a + b + c, 2) - ways(a, 2) - ways(b, 2) - ways(c, 2))],
  "C03-U05/q0": ["%", (p, q) => [p + q, 2]],
  "C03-U05/q2": ["%", (g, p, q) => percent(g * (100 - p), 10000 - g * p - (100 - g) * q)],
  "C03-U06/q0": ["株", (n, k) => integer((n * [1, 6, 15, 20, 15, 6, 1][k]) / 64)],
  "C03-U06/q2": ["株", (a, b) => integer((a + b) / 2 - b / 2)],
};

test("继承与变异三章的原题下标与变式、验算表逐项一致", () => {
  const ids = [];
  for (const chapter of ["C01", "C02", "C03"]) {
    const units = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    units.forEach(({ questions }, i) =>
      questions.forEach((q, j) => {
        if (q.kind === "number") ids.push(`${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      }),
    );
  }
  assert.equal(ids.length, 31);
  assert.deepEqual(Object.keys(inherit).sort(), ids);
  assert.deepEqual(Object.keys(oracles).sort(), ids);
});

function verify(id, q) {
  const [unit, calc] = oracles[id];
  const { figure, answer, steps, prompt, hint, tolerance } = q;
  const data = prompt.split("？")[0].replace("1∶1∶1∶1", "");
  const inputs = data.match(/\d+/g).map(Number);
  const { items, kind } = figure;
  assert.ok(figure.title && items.length >= 2 && items.length <= 8);
  assert.ok(["bars", "parts", "pairs"].includes(kind));
  assert.equal(new Set(items.map(([name]) => name)).size, items.length);
  const plotted = [];
  let total = 0;
  for (const [label, value] of items) {
    assert.ok(label.length > 0 && label.length <= 8);
    if (kind !== "pairs") {
      assert.ok(figure.unit && Number.isFinite(value) && value >= 0);
      total += value;
    } else if (!/\d/.test(value)) assert.ok(prompt.includes(value));
    plotted.push(...(String(value).match(/\d+/g) ?? []).map(Number));
  }
  if (kind !== "pairs") assert.ok(total > 0);
  assert.deepEqual(plotted, inputs, prompt);
  assert.ok(!plotted.includes(answer), prompt);

  const [num, den] = calc(...inputs).map(BigInt);
  const digits = prompt.includes("填整数") ? 0 : prompt.includes("三位小数") ? 3 : 2;
  const scale = 10n ** BigInt(digits);
  const rounded = (2n * num * scale + den) / (2n * den);
  assert.equal(answer, Number(rounded) / Number(scale), prompt);
  assert.equal(q.unit, unit);
  if (digits) assert.match(prompt, /保留[两三]位小数/);
  assert.ok(digits ? tolerance >= 0.5 / Number(scale) && tolerance < 0.51 / Number(scale) : tolerance === 0);
  const question = { kind: "number", ...q };
  assert.ok(grade(question, `${num}/${den}`));
  assert.ok(grade(question, answer.toFixed(digits)));
  assert.ok(!grade(question, (answer + 1 / Number(scale)).toFixed(digits)));
  assert.ok(!grade(question, ""));
  assert.ok(hint.length >= 8 && steps.length >= 3 && steps.length <= 5);
  assert.ok(steps.at(-1).includes(answer.toFixed(digits)));
  assert.doesNotMatch(JSON.stringify([prompt, hint, steps, figure]), /[：；]|\.\d{7,}|NaN|Infinity|undefined/);
}

const high = 1 - Number.EPSILON / 2;
for (const id of Object.keys(oracles)) {
  test(`${id} 独立精算、随机端点、图示与复现`, () => {
    const { title, make } = inherit[id];
    assert.ok(title && !/[：；]|^\d|C\d+-U/.test(title));
    const prompts = new Set(),
      answers = new Set();
    function check(q) {
      verify(id, q);
      prompts.add(q.prompt);
      answers.add(q.answer);
    }
    for (const a of [0, high])
      for (const b of [0, high])
        for (const c of [0, high]) {
          const draws = [a, b, c];
          check(make(() => draws.shift()));
        }
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i, 0x9e3779b9) >>> 0;
      const q = make(seeded(seed));
      assert.deepEqual(q, make(seeded(seed)));
      check(q);
    }
    assert.ok(prompts.size >= 10 && answers.size >= 10);
  });
}

test("四类卡方包含完全吻合与恰好落在舍入中点的情形", () => {
  const id = "C02-U06/q0";
  for (let e = 32; e <= 72; e++)
    for (let a = 0; a <= 10; a++)
      for (let b = 0; b <= 9; b++) {
        const draws = [(e - 32 + 0.5) / 41, (a + 0.5) / 11, (b + 0.5) / 10];
        const q = inherit[id].make(() => draws.shift());
        assert.deepEqual(
          q.figure.items.map(([, v]) => v),
          [e + a, e - a, e + b, e - b],
        );
        verify(id, q);
      }
});
test("已知全显性记录的反向推断只出现在进阶练习", () => {
  const make = extensions["C02-U03"].make;
  for (let n = 1; n <= 11; n++) {
    const q = make(() => (n - 0.5) / 11);
    const observation = (2 / 3) * Math.pow(0.5, n);
    assert.equal(q.answer, Number(((100 * observation) / (observation + 1 / 3)).toFixed(2)));
    assert(q.prompt.includes(n + " 株，全部显性"));
    assert(q.steps.at(-1).includes(q.answer.toFixed(2)));
  }
});
