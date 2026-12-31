import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chrom } from "../app/variants-chrom.ts";
import { seeded } from "../labs/math.ts";
import { grade } from "../app/grading.ts";

// 独立从题面读数。对不能整除的分数，用整数商和余数判断半个末位。
function fraction(top, bottom, digits) {
  assert.ok(Number.isSafeInteger(top) && Number.isSafeInteger(bottom) && bottom > 0);
  const scale = 10 ** digits,
    num = Math.abs(top) * scale;
  return (Math.sign(top) * (Math.floor(num / bottom) + Number(2 * (num % bottom) >= bottom))) / scale;
}
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const tenths = (x) => Math.round(10 * x);
const numbers = (text) => Array.from(text.matchAll(/\d+(?:\.\d+)?/g), (m) => Number(m[0]));

// 单位、精度、图形、独立参考解、题面开头未画入图中的数值个数
const checks = {
  "C04-U01/q0": ["个", 0, "pairs", ([cells, pairs]) => cells * pairs * 4],
  "C04-U01/q2": ["株", 0, "parts", ([x, y]) => (x + y) * (1 - 1 / 4) ** 3],
  "C04-U02/q1": ["pg", 0, "pairs", ([cells, total]) => total / cells],
  "C04-U02/q2": ["条", 0, "pairs", ([k, n]) => 2 * n * k],
  "C04-U03/q0": ["只", 0, "pairs", ([n]) => n / 4],
  "C04-U03/q2": ["只", 0, "pairs", ([x, y, n]) => n - (n * x) / (x + y)],
  "C04-U04/q0": ["只", 0, "parts", ([x, y]) => x / 2 + y / 2],
  "C04-U04/q2": ["只", 0, "parts", ([x, y]) => x / 2 + y],
  "C04-U05/q1": ["%", 1, "parts", ([a, b]) => (50 * a) / (a + b)],
  "C04-U05/q2": ["%", 1, "bars", ([het, male]) => (het * male) / 200],
  "C04-U06/q0": ["个", 0, "pairs", ([n, x]) => n * x - n],
  "C04-U06/q2": ["个单位", 0, "pairs", ([x, y, u, p]) => (u * (x - y) * p) / 100],

  "C05-U01/q1": ["%", 1, "pairs", ([p]) => 50 - p / 2],
  "C05-U01/q2": ["个", 0, "pairs", ([n, p]) => (n * p) / 200],
  "C05-U02/q0": ["%", 1, "parts", ([x, y]) => (50 * x) / (x + y)],
  "C05-U02/q2": ["个", 0, "pairs", ([n, m]) => (4 * n - 2 * m) / 4],
  "C05-U03/q0": ["%", 1, "parts", (xs) => (100 * (sum(xs) - xs[1] - xs[2])) / sum(xs)],
  "C05-U03/q2": [
    "cM",
    1,
    "bars",
    (xs) => {
      const [l, r, o] = xs.map(tenths);
      return (l + r - o) / 10;
    },
  ],
  "C05-U04/q1": ["cM", 1, "parts", (xs) => (100 * (sum(xs) - xs[0] - xs[1])) / sum(xs)],
  "C05-U04/q2": ["个", 0, "pairs", ([n, l, r, o]) => (n * (10 * (l + r) - tenths(o))) / 2000],
  "C05-U05/q0": ["无量纲", 3, "parts", ([p, x, y, d]) => fraction(x * y - p * d, (x + d) * (y + d), 3)],
  "C05-U05/q1": ["个", 1, "pairs", ([n, l, r, i]) => (n * l * (1000 - r * (10 - tenths(i)))) / 100000],
  "C05-U06/q0": [
    "cM/Mb",
    2,
    "pairs",
    (xs) => {
      const [lo, hi, start, end] = xs.map(tenths);
      return fraction(end - start, hi - lo, 2);
    },
  ],
  "C05-U06/q2": ["%", 2, "bars", ([n, k, m]) => fraction(100 * m, n - k, 2)],
  "C05-U07/q1": [
    "无量纲",
    3,
    "parts",
    ([, p, q, x, y, u, v, d, e]) => {
      const double = d + e,
        left = x + y + double,
        right = u + v + double;
      assert.ok(p + q > Math.max(x + y, u + v) && double < Math.min(x + y, u + v));
      return fraction(double * (p + q + x + y + u + v + d + e), left * right, 3);
    },
    1,
  ],
  "C05-U07/q2": ["个", 2, "pairs", ([n, l, r, i]) => (n * r * (100 - l + l * i)) / 20000],

  "C06-U01/q1": ["条", 0, "pairs", ([pairs, sex, k]) => pairs * 2 + sex + k],
  "C06-U02/q0": ["个单位", 0, "pairs", ([x, y, u]) => x * u + y * u],
  "C06-U02/q2": ["bp", 0, "bars", ([w, x, y]) => y * w - x * w, 1],
  "C06-U03/q0": ["个", 0, "bars", ([n, l, r]) => n - r - l],
  "C06-U04/q1": ["个", 0, "parts", ([x, y]) => (x + y) * (1 - 1 / 4 - 1 / 4)],
  "C06-U04/q2": ["个", 0, "parts", ([x, y]) => 4 * (x + y) - 2 * x],
  "C06-U05/q0": ["条", 0, "pairs", ([n, k]) => n - k],
  "C06-U05/q2": ["份", 0, "parts", ([x, y]) => 2 * (x + y) + y],
  "C06-U06/q0": ["条", 0, "pairs", ([, ploidy, n]) => (n / ploidy) * 2, 1],
  "C06-U06/q2": ["%", 2, "pairs", ([n, k]) => fraction(100, 2 ** (n / k - 1), 2)],
  "C06-U07/q0": ["条", 0, "pairs", ([x, y]) => 2 * (x + y) + 1],
  "C06-U07/q2": ["种", 0, "bars", ([n, sex]) => (n - sex) / 2],
};

test("逐节使用 questions 原始下标，覆盖全部 38 道数值题", () => {
  const ids = [];
  for (const chapter of ["C04", "C05", "C06"]) {
    const units = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    units.forEach(({ questions }, i) =>
      questions.forEach(({ kind }, j) => {
        if (kind === "number") ids.push(`${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      }),
    );
  }
  assert.equal(ids.length, 38);
  assert.deepEqual(Object.keys(chrom).sort(), ids);
  assert.deepEqual(Object.keys(checks).sort(), ids);
  assert.equal(new Set(Object.values(chrom).map((v) => v.title)).size, 38);
});

const high = 1 - Number.EPSILON;
for (const [id, [unit, digits, kind, solve, skip = 0]] of Object.entries(checks)) {
  test(`${id} 题面精算、图示输入和判分边界`, () => {
    const { title, make } = chrom[id];
    const prompts = new Set(),
      answers = new Set();
    assert.ok(title.length > 1 && !/\d/.test(title));
    for (let i = -2; i < 256; i++) {
      const random = () => (i < 0 ? () => (i === -2 ? 0 : high) : seeded(Math.imul(i, 0x9e3779b9) >>> 0));
      const q = make(random());
      assert.deepEqual(make(random()), q);
      const { prompt, figure, hint, steps, answer, tolerance } = q;
      const inputs = numbers(prompt),
        reference = solve(inputs);
      assert.equal(answer, reference, prompt);
      assert.equal(q.unit, unit);
      assert.ok(Number.isFinite(answer));
      assert.ok(!inputs.includes(answer), prompt);
      assert.match(prompt, new RegExp(digits ? `保留${["", "一", "两", "三"][digits]}位小数。$` : "填整数。$"));
      assert.ok(digits ? Math.abs(tolerance - 0.5 / 10 ** digits) < 1e-8 : tolerance === 0);
      assert.ok(grade({ kind: "number", ...q }, reference.toFixed(digits)));
      for (const sign of [-1, 1])
        assert.ok(!grade({ kind: "number", ...q }, (reference + sign / 10 ** digits).toFixed(digits)));
      assert.ok(steps.length >= 3 && steps.length <= 5 && steps.every((s) => s.trim()));
      assert.ok(steps.at(-1).includes(answer.toFixed(digits)));
      assert.ok(hint.length > 5);
      assert.doesNotMatch(
        [title, prompt, hint, ...steps, JSON.stringify(figure.items), figure.title].join(" "),
        /[：；]|NaN|Infinity|undefined|\.\d{6}/,
      );
      assert.equal(figure.kind, kind);
      const { items } = figure;
      assert.ok(items.length >= 2 && items.length <= 8);
      assert.equal(new Set(items.map(([name]) => name)).size, items.length);
      const values = items.map(([, value]) => value);
      assert.deepEqual(
        values.flatMap((v) => numbers(String(v))),
        inputs.slice(skip),
        prompt,
      );
      if (kind !== "pairs") {
        assert.ok(figure.unit && values.every((v) => Number.isFinite(v) && v >= 0) && sum(values) > 0);
      }
      prompts.add(prompt);
      answers.add(answer);
    }
    assert.ok(prompts.size >= 3 && answers.size >= 3);
  });
}

function fixed(id, ...stream) {
  return chrom[id].make(() => {
    assert.ok(stream.length);
    return stream.shift();
  });
}
test("独立预期上下的干涉允许正、零、负，负半位按绝对值四舍五入", () => {
  const id = "C05-U05/q0";
  // 左右分别为 100、200，独立期望双交为 20
  assert.equal(fixed(id, 0.2, 0.51, 0).answer, 0.6);
  assert.equal(fixed(id, 0.2, 0.51, 0.38).answer, 0);
  assert.equal(fixed(id, 0.2, 0.51, 0.5).answer, -0.2);
  // 左右分别为 100、160，实际 17，I = -0.0625
  assert.equal(fixed(id, 0.2, 0, 0.29).answer, -0.063);
});
test("非整子代期望数、恰好半位和三倍体的两种完整分配", () => {
  assert.equal(fixed("C05-U05/q1", high, high, high, high).answer, 2575.8);
  assert.equal(fixed("C05-U07/q2", 0, 0, 0, 0.25).answer, 96.25);
  assert.equal(fixed("C05-U06/q2", 45 / 81, 0, 2 / 23).answer, 5.63);
  assert.equal(fixed("C06-U06/q2", 0).answer, 25);
  assert.equal(fixed("C06-U06/q2", high).answer, 0.78);
});
test("伴 X 八类记录中允许一格为零，女儿数不进分母", () => {
  const a = fixed("C05-U07/q1", 0, 0, 0, 0, 0, 0, 0);
  const b = fixed("C05-U07/q1", high, 0, 0, 0, 0, 0, 0);
  assert.equal(a.figure.items[6][1], 0);
  assert.notEqual(a.prompt, b.prompt);
  assert.equal(a.answer, 0.152);
  assert.equal(a.answer, b.answer);
});
