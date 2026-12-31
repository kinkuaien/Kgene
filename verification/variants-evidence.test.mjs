import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { grade } from "../app/grading.ts";
import { evidence } from "../app/variants-evidence.ts";
import { seeded } from "../labs/math.ts";

// 只读题面中的原始量。参考解不从图示、提示或解析取数，也不调用生成器的数学函数。
const checks = {
  "C07-U01/q1": ["%", "parts", ([a, b, c]) => 100 - (100 * b) / (a + b + c)],
  "C07-U02/q2": [
    "%",
    "bars",
    ([all, a, only]) => {
      assert.ok(only <= a && a <= all);
      return 100 - (100 * only) / a;
    },
  ],
  "C07-U03/q2": ["%", "parts", ([a, x, b, y]) => 100 - (100 * (x + y)) / (a + b + x + y)],
  "C07-U04/q1": [
    "份",
    "pairs",
    ([n, k, w]) => {
      assert.ok(w < n);
      return n - w + (k + 1) * w;
    },
  ],
  "C07-U05/q1": ["%", "parts", ([, b, both]) => 100 / (1 + b / both)],
  "C07-U06/q2": [
    "行",
    "bars",
    ([n, left, right, both]) => {
      const neither = n - left - right + both;
      assert.ok(neither >= 0 && both <= Math.min(left, right));
      return n - neither - both;
    },
  ],

  "C08-U01/q1": ["%", "bars", ([inside, outside]) => 100 / (1 + outside / inside)],
  "C08-U02/q2": ["%", "bars", ([n, same, missing]) => 100 - (100 * (same + missing)) / n],
  "C08-U03/q1": [
    "nm",
    "pairs",
    ([a, b, step]) => {
      assert.equal(step, 0.34);
      return a * step + b * step;
    },
  ],
  "C08-U03/q2": [
    "%",
    "pairs",
    ([bp, a, t]) => {
      assert.ok(a + t <= bp);
      return 50 * (1 - (a + t) / bp);
    },
  ],
  "C08-U04/q0": ["个", "pairs", ([n, a, b, c]) => n - 2 * a - 2 * b - 2 * c],
  "C08-U05/q1": ["个", "parts", ([a, b]) => 2 * a + 2 * b],
  "C08-U05/q2": [
    "bp",
    "pairs",
    ([bp, n, core]) => {
      assert.equal(core, 147);
      assert.ok(n > 1);
      // 首个核心之外，每组由一个间隔和一个核心组成。
      return (bp - core) / (n - 1) - core;
    },
  ],
  "C08-U06/q1": ["个", "bars", ([a, b]) => 2 * a + 4 * b],

  "C09-U01/q1": [
    "个",
    "pairs",
    ([n, rounds]) => {
      // 逐轮追踪全重、混合与全轻三类双链。
      let heavy = n,
        mixed = 0,
        light = 0;
      for (let i = 0; i < rounds; i++) [heavy, mixed, light] = [0, 2 * heavy + mixed, 2 * light + mixed];
      return light;
    },
  ],
  "C09-U01/q2": [
    "轮",
    "parts",
    ([mixed, light]) => {
      assert.equal(mixed % 2, 0);
      const halvings = Math.log2(1 + light / mixed);
      assert.ok(Number.isInteger(halvings));
      return 1 + halvings;
    },
  ],
  "C09-U02/q1": [
    "拍",
    "pairs",
    ([left, right, speed]) => {
      assert.ok(speed > 0);
      let time = 0;
      while (left > 0 || right > 0) {
        left -= speed;
        right -= speed;
        time++;
      }
      return time;
    },
  ],
  "C09-U02/q2": [
    "只",
    "pairs",
    ([starts, meetings, ends]) => {
      assert.ok(meetings < starts && ends <= 2);
      return 2 * (starts - meetings) - ends;
    },
  ],
  "C09-U03/q1": ["个", "parts", ([a, , c, d]) => a + c + d],
  "C09-U04/q1": [
    "张",
    "bars",
    ([n, stop, types, first, second]) => {
      assert.deepEqual([n, stop, types], [64, 3, 20]);
      return 41 - first - second;
    },
  ],
  "C09-U05/q1": [
    "个",
    "bars",
    ([a, b]) => {
      assert.equal(a % 3, 0);
      assert.equal(b % 3, 0);
      return a / 3 - 2 + (b / 3 - 2);
    },
  ],
  "C09-U05/q2": ["个", "bars", ([a, b]) => a + b + 2],
  "C09-U06/q2": [
    "%",
    "bars",
    ([n, a, b, both]) => {
      const onlyB = b - both,
        neither = n - a - onlyB;
      assert.ok(onlyB >= 0 && a >= both && neither >= 0);
      return 100 * (1 - neither / n);
    },
  ],

  "C10-U01/q1": ["%", "parts", ([none, one, two]) => (100 * (one / 2 + two)) / (none + one + two)],
  "C10-U02/q1": ["个", "bars", ([before, after]) => 3 * after - 3 * before],
  "C10-U03/q1": ["bp", "pairs", ([n, width, lost]) => n * width - lost * width],
  "C10-U04/q1": ["处", "bars", ([n, unpassed, cleared]) => n - (unpassed + cleared)],
  "C10-U05/q1": ["%", "pairs", ([marked, plain, f, g]) => 100 / (1 + (plain / marked) * (g / f))],
  "C10-U06/q1": ["%", "parts", ([local, both, swap]) => 100 - (100 * local) / (local + both + swap)],
  "C10-U07/q1": [
    "群",
    "pairs",
    ([n, triple, pairs]) => {
      assert.equal(triple, 3);
      assert.ok(n >= triple + 2 * pairs);
      // 从每张卡单独成群出发，三卡合并减少两群，每对合并减少一群。
      return n - 2 - pairs;
    },
  ],
};

test("逐章使用 questions 的原下标，数值题与参考解均无遗漏或多余", () => {
  const ids = [];
  for (const chapter of ["C07", "C08", "C09", "C10"]) {
    const units = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    units.forEach((u, i) =>
      u.questions.forEach((q, j) => {
        if (q.kind === "number") ids.push(`${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      }),
    );
  }
  assert.equal(ids.length, 30);
  assert.deepEqual(Object.keys(evidence).sort(), ids.sort());
  assert.deepEqual(Object.keys(checks).sort(), ids);
  assert.equal(new Set(Object.values(evidence).map((v) => v.title)).size, ids.length);
});

const high = 1 - Number.EPSILON;
function validate(id, q) {
  const [unit, kind, solve] = checks[id];
  const { prompt, figure, steps, hint, answer, tolerance } = q;
  // H3 是蛋白名称里的数字，不是输入的数量。
  const inputs = prompt
    .replaceAll("H3", "")
    .match(/\d+(?:\.\d+)?/g)
    .map(Number);
  const exact = solve(inputs);
  const digits = unit === "%" || unit === "nm" ? 2 : id === "C08-U05/q2" ? 1 : 0;
  const scale = 10 ** digits;
  // 题面的分母有限，1e-9 只校正参考解在十进制中点的浮点噪声。
  const expected = Math.round(exact * scale + 1e-9) / scale;
  assert.equal(q.unit, unit);
  assert.equal(answer, expected, prompt);
  assert.ok(Number.isFinite(answer) && answer >= 0);
  if (unit === "%") assert.ok(answer <= 100);
  if (!digits) assert.ok(Number.isInteger(exact));
  assert.equal(tolerance, digits ? 0.5 * 10 ** -digits + 1e-10 : 0);
  assert.match(prompt, digits === 2 ? /保留两位小数/ : digits === 1 ? /保留一位小数/ : /填整数/);
  const question = { ...q, kind: "number" };
  assert.ok(grade(question, String(exact)), prompt);
  assert.ok(grade(question, expected.toFixed(digits)), prompt);
  for (const delta of [-1, 1]) assert.ok(!grade(question, (expected + delta / scale).toFixed(digits)));
  assert.equal(figure.kind, kind);
  assert.ok(figure.title && figure.items.length >= 2 && figure.items.length <= 8);
  assert.equal(new Set(figure.items.map(([label]) => label)).size, figure.items.length);
  const numbers = figure.items.map(([label, value]) => {
    assert.ok(label && label.length <= 8);
    if (kind === "pairs") assert.match(value, /^\d+(?:\.\d+)? \S+$/);
    else assert.ok(figure.unit && Number.isFinite(value) && value >= 0);
    return parseFloat(value);
  });
  assert.deepEqual(numbers, inputs, prompt);
  assert.ok(numbers.some((n) => n > 0));
  assert.ok(!numbers.includes(answer), prompt);
  assert.ok(hint.length >= 8 && steps.length >= 3 && steps.length <= 5);
  for (const step of steps) assert.match(step, /\d/);
  assert.ok(steps.at(-1).includes(expected.toFixed(digits) + (unit === "%" ? "%" : ` ${unit}`)), steps.at(-1));
  assert.doesNotMatch(
    JSON.stringify(q, (key, value) => (key === "tolerance" ? undefined : value)),
    /[：；]|NaN|undefined|Infinity|\.\d{7}/,
  );
}

for (const [id, variant] of Object.entries(evidence)) {
  test(`${id} ${variant.title} 题面精算、图示、判分与复现`, () => {
    assert.ok(variant.title.length > 0 && variant.title.length <= 20);
    assert.doesNotMatch(variant.title, /^(\d|C\d)|[：；]/);
    const answers = new Set(),
      prompts = new Set();
    for (const value of [0, high]) {
      validate(
        id,
        variant.make(() => value),
      );
    }
    for (let i = 0; i < 240; i++) {
      const seed = i < 80 ? i : Math.imul(i - 79, 0x9e3779b9) >>> 0;
      const q = variant.make(seeded(seed));
      assert.deepEqual(q, variant.make(seeded(seed)));
      validate(id, q);
      prompts.add(q.prompt);
      answers.add(q.answer);
      if (i === 79) assert.ok(answers.size >= 5 && prompts.size >= 5);
    }
    assert.ok(answers.size >= 5 && prompts.size >= 5);
  });
}

// 固定每次抽取，覆盖各输入同时取同一端点时无法构成的组合。
function example(id, ...draws) {
  let index = 0;
  const q = evidence[id].make(() => {
    assert.ok(index < draws.length);
    return draws[index++];
  });
  assert.equal(index, draws.length);
  validate(id, q);
  return q.answer;
}

test("带甲的 128 张中有 116 张双标，90.625% 按两位小数进位", () => {
  assert.equal(example("C07-U02/q2", 0, 23 / 32, 0), 90.63);
});

test("左右记录无交集和有交集时，恰好一区改变的计数不同", () => {
  assert.equal(example("C07-U06/q2", high, 0, 0, 0), 52);
  assert.equal(example("C07-U06/q2", high, 0, 0, high), 32);
});

test("11 个核心只有 10 个间隔，允许连接长度平均为半整数", () => {
  assert.equal(example("C08-U05/q2", 0, 0, high), 32.5);
});

test("全重起点的首轮全轻数为零，第二轮每个起始双链有两个全轻后代", () => {
  assert.equal(example("C09-U01/q1", high, 0), 0);
  assert.equal(example("C09-U01/q1", high, 0.2), 32);
});

test("双向移动可同时到达，也可由任一侧决定结束时刻", () => {
  assert.equal(example("C09-U02/q1", high, 0, 0), 16);
  assert.equal(example("C09-U02/q1", 0, high, 0), 36);
  assert.equal(example("C09-U02/q1", 0, 0, high), 36);
});

test("三张彼此不能互补的卡合为一群，其余配对和单卡分别计数", () => {
  assert.equal(example("C10-U07/q1", high, 0), 9);
  assert.equal(example("C10-U07/q1", 0, high), 21);
});
