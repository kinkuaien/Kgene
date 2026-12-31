import assert from "node:assert/strict";
import test from "node:test";
import { evidenceBridges } from "../app/bridge-evidence.ts";
import { evidenceExtras } from "../app/extension-evidence.ts";
import { checkPoint, validPoint } from "../app/guide.ts";
import { evidence } from "../app/variants-evidence.ts";
import { seeded } from "../labs/math.ts";

const generators = { ...evidence };
for (const [id, { practice }] of Object.entries(evidenceBridges)) {
  if (typeof practice === "object") generators[id + "/example"] = practice;
}
for (const [id, extra] of Object.entries(evidenceExtras)) generators[id + "/extension"] = extra;

// 只用题设图的原始读数复算，行号还要对应各步真正用到的量。
const num = (answer, unit, ...rows) => ({ kind: "number", answer, unit, rows });
const method = (answer, correct, distractor, ...rows) => ({
  kind: "choice",
  answer,
  correct,
  distractor,
  rows,
});

// 逐轮按双链类型分开计数，与生成器的幂运算交叉核对。
function descend(full, mixed, light, rounds) {
  for (let i = 0; i < rounds; i++) {
    light = light * 2 + mixed;
    mixed += full * 2;
    full = 0;
  }
  return { mixed, total: full + mixed + light };
}

const expected = {
  "C07-U01/q1": ([a, , c]) => [num(a + c, "张", 0, 2)],
  "C07-U02/q2": ([, a, only]) => [num(a - only, "张", 1, 2)],
  "C07-U03/q2": ([a, , b]) => [num(a + b, "栏", 0, 2)],
  "C07-U04/q1": ([, k, m]) => [num(k * m, "份", 1, 2)],
  "C07-U05/q1": ([, b, both]) => [num(b + both, "条", 1, 2)],
  "C07-U06/q2": ([, left, , both]) => [num(left - both, "行", 1, 3)],
  "C08-U01/q1": ([a, b]) => [num(a + b, "格", 0, 1)],
  "C08-U02/q2": ([all, same, missing]) => [num(all - (same + missing), "张", 0, 1, 2)],
  "C08-U03/q1": ([a, , step]) => [num(Number((a * step).toFixed(2)), "nm", 0, 2)],
  "C08-U03/q2": ([bp, a, t]) => [num(bp - a - t, "对", 0, 1, 2)],
  "C08-U04/q0": ([, a, b, c]) => [num(2 * a + 2 * b + 2 * c, "个", 1, 2, 3)],
  "C08-U05/q1": ([a, b]) => [num(a * 8 + b * 8, "个", 0, 1)],
  "C08-U05/q2": ([bp, n, width]) => [num(bp - n * width, "bp", 0, 1, 2), num(n - 1, "段", 1)],
  "C08-U06/q1": ([, b]) => [num(2 * b, "条", 1)],
  "C09-U01/q1": ([n, k]) => {
    const { mixed, total } = descend(n, 0, 0, k);
    return [num(total, "个", 0, 1), num(mixed, "个", 0, 1)];
  },
  "C09-U01/q2": ([m, l]) => [num(m / 2, "个", 0), num(2 + (2 * l) / m, "倍", 0, 1)],
  "C09-U02/q1": () => [method(1, /最大值/, /相加/, 0, 1, 2)],
  "C09-U02/q2": ([, m, e]) => [num(m + m + e, "只", 1, 2)],
  "C09-U03/q1": ([a, b, c, d]) => [num(a + b + c + d, "个", 0, 1, 2, 3)],
  "C09-U04/q1": ([n, s, t, x]) => [num(n - (s + t + x), "张", 0, 1, 2, 3)],
  "C09-U05/q1": ([a, b]) => [num((a - 3) / 3 + (b - 3) / 3, "个", 0, 1)],
  "C09-U05/q2": ([a]) => [num(1 + a, "个", 0)],
  "C09-U06/q2": ([, a, b, x]) => [num(a - x + b, "个", 1, 2, 3)],
  "C10-U01/q1": ([none, one, two]) => [
    num(one + two + two, "份", 1, 2),
    num(2 * none + 2 * one + 2 * two, "份", 0, 1, 2),
  ],
  "C10-U02/q1": ([, n]) => [num(n * 3, "个", 1)],
  "C10-U03/q1": ([, size, k]) => [num(size * k, "bp", 1, 2)],
  "C10-U04/q1": ([n, m]) => [num(n - m, "处", 0, 1)],
  "C10-U05/q1": ([a, b, x, y]) => [num(a * x + b * y, "个", 0, 1, 2, 3)],
  "C10-U06/q1": ([, a, b]) => [num(a + b, "张", 1, 2)],
  "C10-U07/q1": ([n, t, p]) => [num(n - t - p - p, "张", 0, 1, 2)],

  "C08-U03/example": ([bp, p]) => [num((bp * p) / 50, "对", 0, 1)],
  "C08-U05/example": ([n, , gap]) => [num(n * gap - gap, "bp", 0, 2, 3)],
  "C09-U06/example": ([a, b, c]) => [c === 1 ? method(0, /相乘/, /相加/, 0, 1, 2) : num(a * b, "种", 0, 1)],
  "C10-U01/example": () => [method(0, /全部主枝/, /无星主枝/, 0, 1)],
  "C10-U03/example": ([n, , , , k]) => {
    let ordinary = n;
    for (let i = 1; i < k; i++) ordinary += ordinary;
    return [num(ordinary, "个", 0, 1, 3, 4)];
  },
  "C10-U05/example": (_, raw) => {
    const [base, a, b] = raw.map((row) => row.split("、"));
    const onlyB = base.filter((value, i) => a[i] === value && b[i] !== value);
    return [num(onlyB.length, "列", 0, 1, 2)];
  },

  "C07-U01/extension": ([n, a, , width]) => [num((n - a) / width, "条", 0, 1, 3)],
  "C07-U02/extension": ([n, , , none]) => [num(n - none, "张", 0, 3)],
  "C07-U04/extension": () => [method(1, /全周格数/, /末号/, 0, 1, 2)],
  "C07-U05/extension": ([a, p]) => [num((a * p) / 100, "张", 0, 1)],
  "C07-U06/extension": ([n, outer, same]) => [
    num(n - outer, "张", 0, 1),
    num(n - (outer + same), "张", 0, 1, 2),
  ],
  "C08-U03/extension": ([bp, , at]) => [num(bp * at, "条", 0, 2)],
  "C08-U05/extension": ([length, , gap]) => [num(length + gap, "bp", 0, 2, 3)],
  "C09-U01/extension": ([full, mixed, light, k]) => {
    const end = descend(full, mixed, light, k);
    return [num(end.mixed, "条", 0, 1, 2), num(2 * end.total, "条", 0, 1, 2, 3)];
  },
  "C09-U04/extension": ([, plus, minus]) => [num(plus - minus, "格", 1, 2)],
  "C10-U01/extension": ([a, x, b, y]) => [num(a * x + b * y, "份", 0, 1, 2, 3)],
  "C10-U05/extension": (_, raw) => {
    const [a, b] = raw.map((row) => row.split("、").map(Number));
    const common = a.length + b.length - new Set([...a, ...b]).size;
    return [num(common, "列", 0, 1)];
  },
};

test("第 7–10 章的 47 种独立换数题均有复算规则", () => {
  assert.deepEqual(Object.keys(generators).sort(), Object.keys(expected).sort());
  assert.equal(Object.keys(generators).length, 47);
});

function verifyPoint(point, spec, itemCount) {
  assert.equal(point.kind, spec.kind);
  assert.ok(point.rows.length > 0);
  assert.equal(new Set(point.rows).size, point.rows.length);
  for (const row of point.rows) assert.ok(Number.isInteger(row) && row >= 0 && row < itemCount);
  assert.deepEqual(point.rows, spec.rows);
  assert.match(point.ask, /？/);
  for (const text of [point.ask, point.hint, point.why, ...(point.options ?? [])]) {
    assert.ok(text.trim());
    assert.doesNotMatch(text, /[：:；;]|undefined|NaN|Infinity/);
  }
  assert.notEqual(point.hint, point.why);
  assert.equal(point.answer, spec.answer);
  assert.ok(checkPoint(point, String(spec.answer)));
  for (const bad of ["", "1/0", "NaN"]) {
    assert.equal(validPoint(point, bad), false);
    assert.equal(checkPoint(point, bad), false);
  }
  if (spec.kind === "choice") {
    assert.equal(point.options.length, 2);
    assert.notEqual(point.options[0], point.options[1]);
    assert.match(point.options[spec.answer], spec.correct);
    assert.match(point.options[1 - spec.answer], spec.distractor);
    assert.equal(checkPoint(point, String(1 - spec.answer)), false);
    assert.equal(validPoint(point, "2"), false);
    return;
  }
  const { answer } = spec;
  assert.ok(Number.isFinite(answer));
  assert.equal(point.unit, spec.unit);
  assert.equal(point.digits, Number.isInteger(answer) ? 0 : 2);
  const values = point.why.match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.ok(values.includes(answer), point.why);
  const factor = 10 ** point.digits;
  assert.ok(checkPoint(point, Math.round(answer * factor * 2) + "/" + factor * 2));
  assert.ok(checkPoint(point, answer.toFixed(point.digits)));
  assert.equal(checkPoint(point, String(answer + 1 / factor)), false);
}

for (const [id, g] of Object.entries(generators)) {
  test(id + " 分步练习按题设复算并独立判分", () => {
    function verify(q) {
      const raw = q.figure.items.map(([, v]) => v);
      const specs = expected[id](raw.map(parseFloat), raw);
      assert.equal(q.guide.length, specs.length);
      for (const [i, spec] of specs.entries()) verifyPoint(q.guide[i], spec, raw.length);
    }
    for (let i = 0; i < 128; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      const q = g.make(seeded(seed));
      verify(q);
      assert.deepEqual(q.guide, g.make(seeded(seed)).guide);
    }
    for (let mask = 0; mask < 16; mask++) {
      let i = 0;
      verify(g.make(() => (mask & (1 << i++) ? 1 - Number.EPSILON : 0)));
    }
  });
}

function draw(id, ...values) {
  let i = 0;
  return generators[id].make(() => values[i++]);
}

test("两枚棋子等时或先后到达，解释都对应本次方向", () => {
  for (const [left, right, reason] of [
    [0, 0, /同时到达/],
    [0, 0.8, /向左的棋子先到/],
    [0.8, 0, /向右的棋子先到/],
  ]) {
    const q = draw("C09-U02/q1", 0, left, right);
    assert.match(q.guide[0].why, reason);
    const [a, b, speed] = q.figure.items.map(([, v]) => parseFloat(v));
    assert.equal(q.answer, Math.max(a / speed, b / speed));
  }
});

test("右格只剩一种选法时辨析方法，避免直接填写三格总数", () => {
  const fixed = draw("C09-U06/example", 0, 0, 0);
  assert.equal(fixed.guide[0].kind, "choice");
  assert.match(fixed.guide[0].options[fixed.guide[0].answer], /相乘/);
  const several = draw("C09-U06/example", 0, 0, 0.5);
  assert.equal(several.guide[0].kind, "number");
  assert.equal(several.guide[0].answer, 4);
  assert.equal(several.answer, 12);
});

test("轴长保留精确的前段数据，整数和小数分别判分", () => {
  const [whole] = draw("C08-U03/q1", 20.5 / 71, 0).guide;
  assert.equal(whole.digits, 0);
  assert.equal(whole.answer, 68);
  const [decimal] = draw("C08-U03/q1", 1.5 / 71, 0).guide;
  assert.equal(decimal.digits, 2);
  assert.ok(checkPoint(decimal, "3077/50"));
  assert.ok(checkPoint(decimal, "61.544"));
  assert.equal(checkPoint(decimal, "61.546"), false);
});

test("首轮没有全轻双链，末轮总数和混合数应分别可算", () => {
  const q = draw("C09-U01/q1", 0, 0);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [14, 14],
  );
  assert.notEqual(q.guide[0].ask, q.guide[1].ask);
  assert.equal(q.answer, 0);
});

test("三格分组的中间量保留负号，也接受零变化", () => {
  const [negative] = draw("C09-U04/extension", 0.1, 0.6).guide;
  assert.ok(checkPoint(negative, "−5"));
  assert.equal(checkPoint(negative, "5"), false);
  const [zero] = draw("C09-U04/extension", 0.3, 0.3).guide;
  assert.ok(checkPoint(zero, "0"));
});
