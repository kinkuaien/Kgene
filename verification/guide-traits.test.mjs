import assert from "node:assert/strict";
import test from "node:test";
import { seeded } from "../labs/math.ts";
import { checkPoint, validPoint } from "../app/guide.ts";
import { traits } from "../app/variants-traits.ts";
import { traitsBridges } from "../app/bridge-traits.ts";
import { traitsExtras } from "../app/extension-traits.ts";

const cases = { ...traits };
for (const [id, bridge] of Object.entries(traitsBridges))
  if (typeof bridge.practice === "object") cases[id + "/example"] = bridge.practice;
for (const [id, extra] of Object.entries(traitsExtras)) cases[id + "/extension"] = extra;

const numbers = (value) => (String(value).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const sum = (values) => values.reduce((x, y) => x + y, 0);
const numeric = (answer, unit, rows, digits = 0) => ({
  kind: "number",
  answer,
  unit,
  rows,
  digits: Number.isInteger(answer) ? 0 : digits,
});
const choice = (answer, rows, right, wrong) => ({ kind: "choice", answer, rows, right, wrong });

// 只从题设图恢复输入。逐个加入可增色的位置，按增色份数归并排法。
function colorCounts(n) {
  let counts = [1];
  for (let i = 0; i < 2 * n; i++)
    counts = Array.from({ length: counts.length + 1 }, (_, k) => (counts[k - 1] ?? 0) + (counts[k] ?? 0));
  return counts;
}

const expected = {
  "C14-U01/q0": ([a, b]) => [numeric(2 * a + 2 * b, "份", [0, 1])],
  "C14-U01/q2": ([n, k]) => {
    const counts = colorCounts(n);
    return [numeric(sum(counts), "种", [0]), numeric(counts[k], "种", [0, 1])];
  },
  "C14-U02/q0": (values) => {
    const total = sum(values);
    const ss = sum(values.map((x) => x * x)) - total ** 2 / values.length;
    return [numeric(total / values.length, "克", [0, 1, 2, 3]), numeric(ss, "平方克", [0, 1, 2, 3])];
  },
  "C14-U02/q1": ([n, s]) => [numeric(s ** 2 / n, "平方毫米", [0, 1], 4)],
  "C14-U03/q0": (values) => [numeric(sum(values) - values[3] - values[4], "平方毫米", [0, 1, 2])],
  "C14-U03/q2": ([base, parent, child]) => [
    numeric(parent - base, "厘米", [0, 1]),
    numeric(child - base, "厘米", [0, 2]),
  ],
  "C14-U04/q0": ([ordinary, relative, mean]) => {
    const shift = ordinary - relative;
    return [numeric(shift, "个标准差", [0, 1], 2), numeric(shift / mean, "", [0, 1, 2], 5)];
  },
  "C14-U04/q2": () => [choice(0, [0, 1], /都在零点左侧/, /分别在零点两侧/)],
  "C14-U05/q0": ([n, k]) => [numeric(k / n, "", [0, 1], 6)],
  "C14-U05/q2": ([n, , pairs]) => [numeric(n - pairs, "对", [0, 2])],
  "C14-U06/q1": ([high, , low]) => [numeric(high - low, "毫米", [0, 2])],
  "C14-U07/q0": ([n, , col]) => [numeric(col / n, "", [0, 2], 5)],
  "C14-U07/q1": ([c]) => [numeric(Math.log(c) / Math.LN10, "", [0], 5)],
  "C14-U08/q1": ([, a, b]) => [numeric(a - b, "株", [1, 2])],

  "C15-U01/q1": () => [choice(1, [2], /不要.*配偶/, /^要.*儿子/)],
  "C15-U02/q2": ([green, white]) => {
    // 枚举无序对，分别核对全部组合与异色组合。
    const cards = [..."绿".repeat(green), ..."白".repeat(white)];
    const pairs = cards.flatMap((color, i) => cards.slice(i + 1).map((other) => color !== other));
    return [numeric(pairs.length, "种", [0, 1]), numeric(pairs.filter(Boolean).length, "种", [0, 1])];
  },
  "C15-U03/q0": ([upper]) => [numeric((4 * upper) / 2, "格", [0])],
  "C15-U04/q1": ([kb]) => [numeric(kb * 1000, "碱基对", [0])],
  "C15-U05/q0": () => [choice(0, [0, 2], /计入功能 RNA/, /归入蛋白质/)],
  "C15-U05/q2": ([s]) => [numeric(s - s / 4, "株", [0])],
  "C15-U06/q0": (values) => [numeric(sum(values), "份", [0, 1, 2])],
  "C15-U06/q2": ([n, p]) => [numeric((n * p) / 100, "份", [0, 1], 2)],
  "C15-U07/q0": ([a]) => [numeric(a / 2, "只", [0])],
  "C15-U07/q2": ([, , c, d]) => [numeric(c + d, "只", [2, 3])],
  "C15-U08/q1": ([initial, lost]) => [numeric(initial - lost, "份", [0, 1])],

  "C14-U07/example": ([n, a, m, b]) => {
    const e = (n * (a + b)) / (n + m);
    return [numeric(e, "条", [0, 1, 2, 3]), numeric((a - e) ** 2 / e, "", [0, 1, 2, 3], 4)];
  },
  "C14-U08/example": ([, , n, b]) => [numeric((100 * b) / n, "%", [2, 3], 2)],
  "C15-U02/example": (values) => [numeric(sum(values) - values[2], "株", [0, 1])],
  "C15-U04/example": ([, k, p, t]) => [numeric(k * p * t, "份", [1, 2, 3])],
  "C15-U05/example": (values) => [numeric(sum(values) - values[2], "株", [0, 1, 3])],
  "C15-U06/example": ([a, n, x, b, m, y]) => [
    numeric((100 * a) / n - x, "个百分点", [0, 1]),
    numeric((100 * b) / m - y, "个百分点", [2, 3]),
  ],
  "C15-U08/example": ([a], figure) => {
    const [n] = numbers(figure.title);
    return [numeric(n - (n * a) / 100, "单位", [0])];
  },

  "C14-U02/extension": () => [choice(1, [0, 1], /环境方差/, /遗传方差/)],
  "C14-U03/extension": ([, h, delta]) => [numeric((100 * delta) / h, "毫米", [1, 2])],
  "C14-U06/extension": ([a, b, c, d]) => {
    const overlap = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((i) => i >= c && i <= d);
    return [numeric(overlap.length, "个", [0, 1])];
  },
  "C14-U07/extension": ([purple, white]) => [numeric(purple / white, "", [0, 1], 4)],
  "C15-U01/extension": ([n, f, m]) => [numeric(f - (n - m), "家", [0, 1, 2])],
  "C15-U02/extension": ([, , left, lost]) => [numeric((100 * left) / (100 - lost), "株", [2, 3])],
  "C15-U07/extension": ([a, b, c]) => {
    // 每只亲代用四个等权遗传组合计数，最后换回每只亲代一份。
    const countRecessive = (alleles) =>
      [...alleles].flatMap((x) => [...alleles].map((y) => x + y)).filter((g) => g === "dd").length;
    const hetero = b * countRecessive("Dd");
    const all = a * countRecessive("DD") + hetero + c * countRecessive("dd");
    return [numeric(hetero / 4, "份", [1]), numeric(all / 4, "份", [0, 1, 2])];
  },
  "C16-U02/extension": ([a, b]) => [numeric(a + b, "张", [0, 1])],
  "C16-U04/extension": ([, n, start, end], figure) => {
    const odd = figure.items[2][1] === "奇数位";
    const missing = Array.from({ length: n }, (_, i) => i + 1).filter(
      (i) => i >= start && i <= end && (i % 2 === 1) === odd,
    );
    return [numeric(missing.length, "个", [1, 2])];
  },
  "C17-U01/extension": ([local, other, mix]) => [
    numeric(mix - local, "个百分点", [0, 2]),
    numeric(other - local, "个百分点", [0, 1]),
  ],
  "C17-U04/extension": ([p]) => [numeric((10000 - 200 * p + p * p) / 100, "%", [0, 1], 2)],
  "C17-U07/extension": ([p, q]) => [numeric((p * 100 - p * (100 - q)) / 100, "%", [0, 1], 1)],
};

function verifyPoint(point, reference, figure) {
  assert.equal(point.kind, reference.kind);
  assert.ok(point.rows.length > 0);
  assert.equal(new Set(point.rows).size, point.rows.length);
  for (const row of point.rows) assert.ok(Number.isInteger(row) && row >= 0 && row < figure.items.length);
  assert.deepEqual(point.rows, reference.rows);
  for (const text of [point.ask, point.hint, point.why, ...(point.options ?? [])]) {
    assert.ok(text.trim().length > 0);
    assert.doesNotMatch(text, /[:：;；]|undefined|NaN|Infinity|\.\d{8,}/);
  }
  assert.match(point.ask, /？/);
  assert.notEqual(point.hint, point.why);
  for (const invalid of ["", "1/0", "NaN"]) {
    assert.equal(validPoint(point, invalid), false);
    assert.equal(checkPoint(point, invalid), false);
  }

  if (point.kind === "choice") {
    assert.equal(point.options.length, 2);
    assert.notEqual(point.options[0], point.options[1]);
    assert.equal(point.answer, reference.answer);
    assert.match(point.options[point.answer], reference.right);
    assert.match(point.options[1 - point.answer], reference.wrong);
    assert.equal(checkPoint(point, String(reference.answer)), true);
    assert.equal(checkPoint(point, String(1 - reference.answer)), false);
    assert.equal(validPoint(point, "2"), false);
    return;
  }

  const { answer, unit, digits } = reference;
  assert.ok(Number.isFinite(point.answer));
  assert.ok(Math.abs(point.answer - answer) < 1e-10, point.ask);
  assert.equal(point.unit, unit);
  assert.equal(point.digits, digits);
  assert.ok(Number.isInteger(digits) && digits >= 0 && digits <= 6);
  assert.equal(digits === 0, Number.isInteger(point.answer));
  assert.equal(checkPoint(point, String(point.answer)), true);
  assert.equal(checkPoint(point, point.answer.toFixed(digits)), true);
  assert.equal(checkPoint(point, String(point.answer + 10 ** -digits)), false);
  assert.ok(
    numbers(point.why).some((n) => checkPoint(point, String(n))),
    point.why,
  );
}

test("变式、独立原例和进阶题的试算逐一登记", () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(expected).sort());
  const points = Object.values(cases).flatMap((v) => v.make(seeded(42)).guide);
  assert.equal(points.filter((p) => p.kind === "number").length, 49);
  const choices = points.filter((p) => p.kind === "choice");
  assert.deepEqual(choices.map((p) => p.answer).sort(), [0, 0, 1, 1]);
});

for (const [id, variant] of Object.entries(cases)) {
  test(id + " 依据题设图复算每一步并核对判分", () => {
    const seen = new Set();
    function verify(q) {
      const data = q.figure.items.flatMap(([, entry]) => numbers(entry));
      const refs = expected[id](data, q.figure);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2);
      assert.equal(q.guide.length, refs.length);
      q.guide.forEach((point, i) => verifyPoint(point, refs[i], q.figure));
      seen.add(JSON.stringify(q.guide));
    }
    for (let i = 0; i < 128; i++) verify(variant.make(seeded(Math.imul(i, 0x9e3779b9))));
    for (const value of [0, 0.5, 1 - Number.EPSILON]) verify(variant.make(() => value));
    assert.ok(seen.size >= 3);
  });
}

test("位移与回归系数可直接按未舍入的分数判分", () => {
  const [shift, regression] = traits["C14-U04/q0"].make(() => 0).guide;
  assert.ok(checkPoint(shift, "10/100"));
  assert.ok(checkPoint(regression, "10/194"));
  assert.equal(checkPoint(regression, "10/150"), false);
  assert.equal(checkPoint(regression, "0.05"), false);
});

test("严格越过阈值前，先保留恰好取等和带小数的界值", () => {
  const variant = traits["C15-U06/q2"];
  for (let n = 105; n <= 200; n++)
    for (let p = 25; p <= 80; p += 5) {
      const draw = [(n - 105 + 0.5) / 96, (p / 5 - 5 + 0.5) / 12];
      const q = variant.make(() => draw.shift());
      const [point] = q.guide;
      assert.ok(checkPoint(point, String(n * p) + "/100"));
      assert.equal(checkPoint(point, String(q.answer)), false);
      assert.ok(100 * (q.answer - 1) <= n * p && n * p < 100 * q.answer);
    }
});

test("两组分别等于、低于或超过阈值时保留各自的正负号", () => {
  const variant = traitsBridges["C15-U06"].practice;
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++) {
      const draw = [0, 1 - Number.EPSILON, 0.75, 0.25, (a + 3.5) / 7, (b + 3.5) / 7];
      const q = variant.make(() => draw.shift());
      assert.deepEqual(
        q.guide.map((p) => p.answer),
        [a, b],
      );
      assert.equal(q.answer, Number(a > 0) + Number(b > 0));
    }
});
