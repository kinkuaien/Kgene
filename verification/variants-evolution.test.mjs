import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { grade } from "../app/grading.ts";
import { evolution } from "../app/variants-evolution.ts";
import { seeded } from "../labs/math.ts";

// 从题面提取整数。分数在最后一步用整数余数判定四舍五入，避免浮点数影响半分界。
function quotient(numerator, denominator) {
  const a = BigInt(numerator) * 100n;
  const b = BigInt(denominator);
  assert.ok(a >= 0n && b > 0n);
  return Number((2n * a + b) / (2n * b)) / 100;
}

const checks = {
  "C16-U01/q0": [
    "个",
    "pairs",
    ([start, n]) => {
      let cells = start;
      for (let i = 0; i < n; i++) cells += cells;
      return cells;
    },
  ],
  "C16-U02/q2": ["个", "bars", ([start, dividing, lost]) => start - dividing + 2 * dividing - lost],
  "C16-U03/q0": [
    "%",
    "bars",
    ([front, back, threshold]) => {
      assert.ok(front > threshold && threshold > back && back > 0);
      return quotient(100 * (front - threshold), front - back);
    },
  ],
  "C16-U03/q2": [
    "个",
    "bars",
    (values) => {
      const signals = values.slice(0, 6);
      const [lower, upper] = values.slice(6);
      assert.ok(signals.every((x, i) => !i || x < signals[i - 1]));
      assert.ok(signals.includes(upper) && signals.includes(lower) && upper > lower);
      return signals.indexOf(lower) - signals.indexOf(upper);
    },
  ],
  "C16-U04/q1": [
    "条",
    "pairs",
    ([n, first, spacing]) => {
      assert.equal(spacing, 2);
      let count = 0;
      for (let i = first; i <= n; i += spacing) count++;
      return count;
    },
  ],
  "C16-U05/q0": [
    "个",
    "parts",
    ([left, right]) => {
      assert.equal((left + right) % 3, 0);
      return (left + right) / 3;
    },
  ],
  "C16-U06/q1": ["轮", "parts", ([normal, missing]) => normal + missing + missing],
  "C16-U07/q1": ["个", "parts", ([a, b]) => (6 - 3) * (a + b)],
  "C16-U08/q1": [
    "个百分点",
    "bars",
    ([n, x, m, y]) => {
      assert.ok(n !== m && x <= n && y <= m && x * m > y * n);
      return quotient(100 * (x * m - y * n), n * m);
    },
  ],
  "C17-U01/q0": ["%", "parts", ([AA, Aa, aa]) => quotient(50 * (Aa + 2 * aa), AA + Aa + aa)],
  "C17-U01/q2": ["个百分点", "bars", ([home, away, share]) => quotient((home - away) * share, 100)],
  "C17-U02/q0": [
    "对",
    "pairs",
    ([p, total]) => {
      // 从全部等权配对中扣除两类纯合配对。
      return (total * (10000 - p * p - (100 - p) ** 2)) / 10000;
    },
  ],
  "C17-U02/q1": [
    "%",
    "parts",
    ([purple, white]) => {
      // 令 q = k/20。从白花占比反推出整数 k，再代入 P(Aa | 紫花) = 2q/(1+q)。
      const k = Math.sqrt((400 * white) / (purple + white));
      assert.ok(Number.isInteger(k) && k > 0 && k < 20);
      return quotient(200 * k, 20 + k);
    },
  ],
  "C17-U03/q0": [
    "%",
    "bars",
    ([f, m]) => {
      assert.notEqual(f, m);
      return quotient(100 * f * m, 10000);
    },
  ],
  "C17-U03/q1": ["个百分点", "pairs", ([f, m, n]) => quotient(Math.abs(f - m), 2 ** n)],
  "C17-U04/q0": [
    "%",
    "pairs",
    ([a, b, p]) => {
      const copies = 2n * BigInt(a + b);
      return quotient(100n * BigInt(100 - p) ** copies, 100n ** copies);
    },
  ],
  "C17-U04/q2": [
    "倍",
    "bars",
    ([small, large]) => {
      assert.ok(small > 0 && large > small);
      return quotient(2 * large, 2 * small);
    },
  ],
  "C17-U05/q0": [
    "个百分点",
    "pairs",
    ([q, ...weights]) => {
      assert.deepEqual(weights, [1, 1, 0]);
      return quotient(q * q, 100 + q);
    },
  ],
  "C17-U05/q1": [
    "%",
    "bars",
    ([AA, Aa, aa]) => {
      assert.ok(Aa > AA && Aa > aa);
      return quotient(100 * (Aa - AA), 2 * Aa - AA - aa);
    },
  ],
  "C17-U06/q0": ["个", "pairs", ([charts, n]) => charts * 2 ** n],
  "C17-U06/q2": [
    "个",
    "pairs",
    ([copies, n]) => {
      assert.equal(copies, 2);
      return 2 * (2 ** (n - 1) - 1);
    },
  ],
  "C17-U07/q1": ["%", "path", ([p, s, f]) => quotient(p * s * f, 10000)],
  "C17-U08/q0": ["%", "parts", ([home, a, b]) => quotient(100 * (a + b), home + a + b)],
};

test("逐章按 questions 原始下标核对全部数值题", () => {
  const expected = [];
  for (const chapter of ["C16", "C17"]) {
    const course = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    course.forEach((unit, i) => {
      unit.questions.forEach((question, j) => {
        if (question.kind === "number") expected.push(`${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      });
    });
  }
  assert.equal(expected.length, 23);
  assert.deepEqual(Object.keys(evolution).sort(), expected.sort());
  assert.deepEqual(Object.keys(checks).sort(), expected);
});

const high = 1 - 2 ** -53;
const numbers = (text) => text.match(/\d+(?:\.\d+)?/g).map(Number);
function verify(id, drill) {
  const [unit, kind, solve] = checks[id];
  const { prompt, answer, tolerance, hint, steps, figure } = drill;
  const args = numbers(prompt);
  const expected = solve(args);
  assert.equal(answer, expected, prompt);
  assert.equal(drill.unit, unit);
  const exact = ["个", "条", "轮", "对"].includes(unit);
  assert.match(prompt, exact ? /填整数/ : /保留两位小数/);
  if (unit === "%") assert.match(prompt, /百分号前/);
  if (exact) {
    assert.ok(Number.isInteger(answer));
    assert.equal(tolerance, 0);
  } else {
    assert.ok(tolerance >= 0.005 && tolerance < 0.005001);
  }
  const question = { kind: "number", answer, tolerance };
  assert.ok(grade(question, expected.toFixed(exact ? 0 : 2)));
  for (const sign of [-1, 1]) {
    assert.equal(grade(question, String(expected + sign * 0.01)), false);
  }
  assert.ok(hint.length > 0 && steps.length >= 3 && steps.length <= 5);
  for (const step of steps) assert.match(step, /\d/);
  assert.ok(numbers(steps.at(-1)).includes(expected), steps.at(-1));
  assert.doesNotMatch(
    JSON.stringify({ prompt, answer, unit, hint, steps, figure }),
    /[；：]|NaN|Infinity|undefined|\.\d{6,}/,
  );
  assert.equal(figure.kind, kind);
  assert.ok(figure.title && figure.items.length >= 2 && figure.items.length <= 8);
  const labels = figure.items.map(([label]) => label);
  assert.equal(new Set(labels).size, labels.length);
  assert.ok(labels.every((label) => label.length > 0 && label.length <= 8));
  const values = figure.items.map(([, value]) => value);
  if (kind === "bars" || kind === "parts") {
    assert.ok(figure.unit);
    assert.ok(values.every((v) => Number.isFinite(v) && v >= 0));
    assert.ok(values.some((v) => v > 0));
  }
  const inputs = id === "C16-U03/q2" ? args.slice(0, 6) : id === "C17-U06/q2" ? [args[1], args[0]] : args;
  assert.deepEqual(
    values.flatMap((value) => numbers(String(value))),
    inputs,
    prompt,
  );
}

for (const id of Object.keys(checks)) {
  test(`${id} 由题面独立复算并核对图示、判分与复现性`, () => {
    const { title, make } = evolution[id];
    assert.ok(title.trim());
    assert.doesNotMatch(title, /\d|[：；]/);
    const prompts = new Set();
    const answers = new Set();
    function check(randomFactory) {
      const drill = make(randomFactory());
      assert.deepEqual(make(randomFactory()), drill);
      verify(id, drill);
      prompts.add(drill.prompt);
      answers.add(drill.answer);
    }
    for (const edge of [0, high]) check(() => () => edge);
    for (let i = 0; i < 256; i++) check(() => seeded(Math.imul(i, 0x9e3779b1)));
    assert.ok(prompts.size >= 10 && answers.size >= 5, `${id} 题面 ${prompts.size} 答案 ${answers.size}`);
  });
}

function draw(id, ...stream) {
  let i = 0;
  const drill = evolution[id].make(() => {
    assert.ok(i < stream.length);
    return stream[i++];
  });
  verify(id, drill);
  return drill.answer;
}

test("表达窗口包含下限而排除上限，交替条纹检查奇偶末端", () => {
  assert.equal(draw("C16-U03/q2", 0, 0, high, 0), 1);
  assert.equal(draw("C16-U03/q2", 0, 0, 0, high), 5);
  assert.equal(draw("C16-U04/q1", 0, 0), 6);
  assert.equal(draw("C16-U04/q1", 0, high), 5);
  assert.equal(draw("C16-U04/q1", high, 0), 18);
  assert.equal(draw("C16-U04/q1", high, high), 18);
});

test("卡片频率 87/160 恰为 54.375%，按两位小数进位", () => {
  assert.equal(draw("C17-U01/q0", 0.8, 0.05, 0), 54.38);
});

test("交换起始两性频率只改变差的方向，两份拷贝的来源上限不随代数增加", () => {
  for (const n of [0, 0.5, high]) {
    assert.equal(draw("C17-U03/q1", 0, high, 0, n), draw("C17-U03/q1", 0, high, high, n));
  }
  assert.equal(draw("C17-U06/q2", 0), 6);
  assert.equal(draw("C17-U06/q2", high), 4094);
});
