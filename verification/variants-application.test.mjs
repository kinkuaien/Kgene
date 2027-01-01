import assert from "node:assert/strict";
import test from "node:test";
import { grade } from "../app/grading.ts";
import { checkPoint, displayPoint } from "../app/guide.ts";
import { application } from "../app/variants-application.ts";
import { seeded } from "../labs/math.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const high = 1 - 2 ** -53;
const numbers = (s) => (String(s).match(/\d+/g) ?? []).map(Number);
const names = ["图谱", "调查", "教学", "其他"];
const sum = (values) => values.reduce((s, v) => s + v, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} 与 ${b} 不符`);

// 只读题干中的条件，另外核对题图、复算图、中间步骤和容易混淆的结果。
// 各题返回整数分子和分母，独立检查显示精度和判分。
const checks = {
  "C18-U01/q1": [
    "份",
    0,
    "pairs",
    (q, [total]) => {
      const pairs = ["常", "甲"].flatMap((x) => ["常", "乙"].map((y) => [x, y]));
      const marked = pairs.filter((pair) => !pair.includes("常")).length;
      assert.equal(total % pairs.length, 0);
      assert.deepEqual(
        q.figure.items.map(([, value]) => value),
        ["常或甲", "常或乙", `${total} 份`],
      );
      assert.match(q.prompt, /同一常染色体座位.*两种不同的隐性失功能版本/);
      const cells = q.proof.rows.flatMap(([, row]) => row);
      assert.equal(sum(cells.flatMap(numbers)), total);
      assert.deepEqual(
        cells.filter((v) => v.endsWith("*")),
        [`斑纹 ${total / 4}*`],
      );
      return [total * marked, pairs.length, [marked / pairs.length], [total / 2, total - total / 4]];
    },
  ],
  "C18-U02/q1": [
    "分",
    2,
    "pairs",
    (q, [a, x, b, y]) => {
      assert.ok(x > 0 && y > 0 && x !== y && a !== b);
      const scores = [...Array(x).fill(a), ...Array(y).fill(b)];
      assert.ok(q.answer > Math.min(a, b) && q.answer < Math.max(a, b));
      assert.deepEqual(
        q.proof.rows.map(([, row]) => row.slice(0, 2)),
        [
          [x, x * a],
          [y, y * b],
          [scores.length, sum(scores)],
        ],
      );
      return [
        sum(scores),
        scores.length,
        [scores.length, sum(scores)],
        [(a + b) / 2, (a * y + b * x) / (x + y)],
      ];
    },
  ],
  "C18-U03/q1": [
    "%",
    2,
    "bars",
    (q, [non, re, unknown]) => {
      const all = sum([non, re, unknown]);
      const known = all - unknown;
      assert.ok(non > 0 && re >= 0 && re <= non && unknown > 0);
      assert.deepEqual(q.figure.items, [
        ["非重组", non],
        ["重组", re],
        ["无法分型", unknown],
      ]);
      assert.equal(q.proof.items[1][1], `${re}/${known}`);
      return [100 * (known - non), known, [known], [100 * (1 - non / all), re ? (100 * re) / all : 100]];
    },
  ],
  "C18-U03/q2": [
    "",
    6,
    "pairs",
    (q, [one, two, n, low, high]) => {
      assert.deepEqual([one, two, low, high], [1, 2, 0, 1]);
      const direction = q.prompt.match(/已指定“(向左|向右)”/)[1];
      assert.ok(q.prompt.includes(`全部${direction}`));
      assert.deepEqual(
        q.figure.items.map(([, v]) => v),
        [direction, "1/2", `${n} 次`],
      );
      assert.match(q.steps.at(-1), /事后.*2 种.*事先.*1 种/);
      let arrangements = 1;
      for (let i = 0; i < n; i++) arrangements *= 2;
      assert.ok(q.proof.items.at(-1)[1].startsWith(`1/${arrangements} `));
      return [1, arrangements, [`必须${direction}`, arrangements], [2 / arrangements, 0.5]];
    },
  ],
  "C18-U04/q1": [
    "",
    2,
    "bars",
    (q, [a, b, c, d]) => {
      assert.ok([a, b, c, d].every((n) => n > 0));
      assert.match(q.prompt, /每人只占一格.*病例组相对对照组.*比值比/);
      assert.match(q.steps.at(-1), /不能.*风险比/);
      assert.deepEqual(
        q.proof.rows.map(([, row]) => row),
        [
          [a, c],
          [b, d],
          [`${a}/${b}*`, `${c}/${d}*`],
        ],
      );
      const cases = a / b,
        controls = c / d;
      near(q.answer, cases / controls);
      const [x, y] = q.guide.map((g) => Number(g.answer.toFixed(g.digits)));
      assert.equal((x / y).toFixed(2), q.answer.toFixed(2));
      return [a * d, b * c, [cases, controls], [controls / cases, a / (a + b) / (c / (c + d))]];
    },
  ],
  "C18-U04/q2": [
    "个百分点",
    2,
    "bars",
    (q, [m, a, n, b]) => {
      assert.ok(m !== n && a >= 0 && a <= m && b >= 0 && b <= n);
      assert.match(q.prompt, /无失访.*带标记组风险减去未带组风险.*可为负数/);
      const first = (100 * a) / m,
        second = (100 * b) / n;
      const diff = first - second;
      near(q.answer, diff);
      assert.deepEqual(
        q.proof.items.slice(0, 2).map(([, v]) => v),
        [`${a}/${m} ＝ ${first.toFixed(2)}%`, `${b}/${n} ＝ ${second.toFixed(2)}%`],
      );
      return [
        Math.round(100 * first) - Math.round(100 * second),
        100,
        [first, "未带组"],
        diff === 0 ? [first] : [-diff, diff / 100],
      ];
    },
  ],
  "C18-U05/q1": [
    "%",
    2,
    "parts",
    (q, counts) => {
      assert.equal(counts.length, 4);
      assert.ok(counts.every((n) => n > 0));
      const category = q.prompt.match(/。(.{2})类占全部项目/)[1];
      const i = names.indexOf(category);
      assert.ok(i >= 0);
      assert.deepEqual(
        q.figure.items.map(([name]) => name),
        names.map((name) => name + "类"),
      );
      const selected = counts[i],
        rest = sum(counts.filter((_, j) => j !== i));
      assert.deepEqual(
        q.proof.items.slice(0, 3).map(([, v]) => parseInt(v)),
        [selected, rest, sum(counts)],
      );
      assert.match(q.steps.at(-1), /不能.*疗效/);
      return [
        100 * selected,
        selected + rest,
        [sum(counts)],
        [(100 * selected) / rest, (100 * rest) / sum(counts)],
      ];
    },
  ],
  "C18-U05/q2": [
    "项",
    0,
    "pairs",
    (q, [before, p, after, s]) => {
      assert.notEqual(before, after);
      assert.ok(p > 0 && p < 100 && s > 0 && s < 100);
      assert.equal((before * p) % 100, 0);
      assert.equal((after * s) % 100, 0);
      const category = q.prompt.match(/项，(.{2})类占/)[1];
      assert.ok(names.includes(category));
      assert.equal(q.prompt.split(category + "类").length, 4);
      assert.ok(q.figure.title.includes(category));
      const old = (before * p) / 100,
        now = (after * s) / 100;
      assert.deepEqual(
        q.proof.rows.map(([, row]) => row),
        [
          [before, `${p}%`, `${old}*`],
          [after, `${s}%`, `${now}*`],
        ],
      );
      const change = now - old;
      const wrongUnit = s - p;
      const other = [change, -change].includes(wrongUnit) ? old + now : wrongUnit;
      return [after * s - before * p, 100, [now], [old === now ? now : -change, other]];
    },
  ],
};

function verifyPoint(point, expected, q) {
  assert.equal(new Set(point.rows).size, point.rows.length);
  assert.ok(point.rows.length && point.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
  for (const text of [point.ask, point.hint, point.why, displayPoint(point)]) checkText(text, q.prompt);
  assert.ok(!checkPoint(point, ""));
  if (typeof expected === "string") {
    assert.equal(point.kind, "choice");
    assert.equal(new Set(point.options).size, 2);
    assert.equal(point.options[point.answer], expected);
    assert.ok(checkPoint(point, String(point.answer)));
    assert.ok(!checkPoint(point, String(1 - point.answer)));
    return;
  }
  assert.equal(point.kind, "number");
  near(point.answer, expected);
  assert.notEqual(point.answer, q.answer);
  assert.ok(Number.isInteger(point.digits) && point.digits >= 0 && point.digits <= 6);
  const label = expected.toFixed(point.digits);
  assert.ok(checkPoint(point, label));
  for (const sign of [-1, 1])
    assert.ok(!checkPoint(point, (+label + sign * 10 ** -point.digits).toFixed(point.digits)));
}

function verify(id, q) {
  const [unit, digits, kind, solve] = checks[id];
  const { prompt, figure, proof, guide, pitfalls, steps } = q;
  verifyFrame(figure, id);
  verifyFrame(proof, id);
  assert.notDeepEqual(figure, proof);
  assert.equal(figure.kind, kind);
  assert.equal(q.unit, unit);
  assert.equal(new Set(figure.items.map(([name]) => name)).size, figure.items.length);
  assert.ok(figure.items.every(([name]) => name.length <= 8));
  if (kind === "bars" || kind === "parts")
    assert.equal(figure.unit, unit === "%" ? (kind === "parts" ? "项" : "次") : "人");
  const args = numbers(prompt);
  if (id !== "C18-U03/q2")
    assert.deepEqual(
      figure.items.flatMap(([, value]) => numbers(value)),
      args,
    );
  assert.match(prompt, digits === 0 ? /填整数/ : digits === 2 ? /保留两位小数/ : /保留六位小数/);
  if (unit === "%") assert.match(prompt, /填百分号前/);
  assert.ok(steps.length >= 3);
  for (const s of [prompt, q.hint, ...steps]) checkText(s, id);
  assert.doesNotMatch(
    JSON.stringify(q, (_, value) => (typeof value === "number" ? null : value)),
    /[：；�]|\$\{|\d+\.\d{10,}/,
  );

  const [num, den, points, errors] = solve(q, args);
  assert.ok(Number.isSafeInteger(num) && Number.isSafeInteger(den) && den > 0);
  near(q.answer, num / den);
  const scale = 10 ** digits;
  const scaled = Math.abs(num) * scale;
  const remainder = scaled % den;
  assert.notEqual(2 * remainder, den, prompt);
  const rounded = Math.sign(num) * (Math.floor(scaled / den) + Number(2 * remainder > den));
  const label = (rounded / scale).toFixed(digits);
  assert.equal(q.answer.toFixed(digits), label);
  assert.ok(steps.at(-1).includes(label) && JSON.stringify(proof).includes(label), prompt);
  if (digits) assert.ok(q.tolerance >= 0.5 / scale && q.tolerance < 0.5 / scale + 1e-9);
  else {
    assert.equal(remainder, 0);
    assert.equal(q.tolerance, 0);
  }
  const accepts = (input) => grade({ ...q, kind: "number" }, input);
  for (const good of [label, String(q.answer), `${num}/${den}`]) assert.ok(accepts(good), prompt);
  for (const bad of [
    "",
    "1/0",
    "0/0",
    "NaN",
    label + "%",
    ((rounded - 1) / scale).toFixed(digits),
    ((rounded + 1) / scale).toFixed(digits),
  ])
    assert.ok(!accepts(bad), prompt + " " + bad);

  assert.ok(guide.length === 1 || guide.length === 2);
  assert.equal(guide.length, points.length);
  guide.forEach((point, i) => verifyPoint(point, points[i], q));
  assert.equal(pitfalls.length, errors.length);
  assert.equal(new Set(pitfalls.map(([v]) => v.toFixed(digits))).size, pitfalls.length);
  for (const [i, [value, tip]] of pitfalls.entries()) {
    checkText(tip, id);
    near(value, errors[i]);
    assert.ok(!accepts(String(value)) && !accepts(value.toFixed(digits)), prompt);
  }
}

test("第十八章八个随堂键独立可用，标题简明且不重复", () => {
  assert.deepEqual(Object.keys(application).sort(), Object.keys(checks).sort());
  const titles = Object.values(application).map((entry) => entry.title);
  assert.equal(new Set(titles).size, 8);
  assert.ok(titles.every((title) => title.trim() && title.length <= 10));
});

for (const id of Object.keys(checks)) {
  test(`${id} 固定种子复算题面、分步、图示、错值及舍入边界`, () => {
    const { make } = application[id];
    const prompts = new Set(),
      answers = new Set();
    for (let i = 0; i < 256; i++) {
      const seed = i === 1 ? 0xffffffff : Math.imul(i, 0x9e3779b9) >>> 0;
      const q = make(seeded(seed));
      assert.deepEqual(make(seeded(seed)), q);
      verify(id, q);
      prompts.add(q.prompt);
      answers.add(q.answer);
    }
    for (const edge of [0, high])
      verify(
        id,
        make(() => edge),
      );
    assert.ok(prompts.size >= 10 && answers.size >= 5);
  });
}

function draw(id, ...stream) {
  let at = 0;
  const q = application[id].make(() => {
    assert.ok(at < stream.length);
    return stream[at++];
  });
  assert.equal(at, stream.length);
  verify(id, q);
  return q;
}

test("斑纹期望取整数，权重方向改变时均分移向相应一侧", () => {
  assert.equal(draw("C18-U01/q1", 0).answer, 12);
  assert.equal(draw("C18-U01/q1", high).answer, 90);
  assert.equal(draw("C18-U02/q1", 0, 0, high, 0).answer.toFixed(2), "28.77");
  assert.equal(draw("C18-U02/q1", 0, 0, 0, high).answer.toFixed(2), "51.09");
});

test("可判计数不变时，无法分型的传递不改变估计值，零重组仍可作答", () => {
  const id = "C18-U03/q1";
  assert.equal(draw(id, 0, 0, high).answer, 0);
  assert.equal(draw(id, 0, high, 0).answer, 2400 / 49);
  assert.equal(draw(id, 0, high, high).answer, 2400 / 49);
});

test("逐一核对两个预定方向和所有次数，分数与小数等价，事后挑选方向不通过", () => {
  for (let n = 8; n <= 14; n++) {
    for (const side of [0, high]) {
      const q = draw("C18-U03/q2", side, (n - 8 + 0.5) / 7);
      const accepts = (value) => grade({ ...q, kind: "number" }, value);
      assert.ok(accepts(`1/${2 ** n}`));
      assert.ok(accepts((0.5 ** n).toFixed(6)));
      assert.ok(!accepts(`2/${2 ** n}`));
      assert.ok(!accepts(String(100 * 0.5 ** n)));
    }
  }
});

test("比值比既可大于 1 也可小于 1，须区分组内比值和占比", () => {
  const below = draw("C18-U04/q1", 0, 0, high, high, 0);
  const above = draw("C18-U04/q1", high, high, 0, 0, high);
  assert.equal(below.answer, 110 / 729);
  assert.equal(above.answer, 1482 / 441);
});

test("风险差保留负号，也能判定两组风险相同和事件数较少但风险较高的情形", () => {
  const id = "C18-U04/q2";
  assert.equal(draw(id, 0, 0, 0, high).answer, -98);
  assert.equal(draw(id, 0, 0, high, 0).answer, 98);
  assert.equal(draw(id, 0, 0, 0.5, 0.5).answer, 0);
  assert.equal(draw(id, 0, high, 0.5, 0.25).answer, 25);
});

test("对同一张历史统计图轮流提问四类，未舍入的构成比合计为百分之百", () => {
  const answers = names.map((_, i) => draw("C18-U05/q1", 0, high, 0, high, (i + 0.5) / 4).answer);
  near(sum(answers), 100);
  assert.equal(new Set(answers).size, 4);
});

test("两期占比与项数可以反向变化，也可以占比变化而项数持平", () => {
  const id = "C18-U05/q2";
  const rising = draw(id, 0, high, 0, 1.5 / 18, 2.5 / 18);
  assert.equal(rising.answer, -17);
  assert.equal(rising.pitfalls[1][0], 5);
  assert.match(rising.pitfalls[1][1], /百分点/);
  assert.equal(draw(id, 0, 0, high, 3.5 / 18, 1.5 / 18).answer, 18);
  assert.equal(draw(id, 0, 0, 0, 4.5 / 18, 3.5 / 18).answer, 0);
  assert.equal(draw(id, high, high, 0, high, 0).answer, -283);
  assert.equal(draw(id, high, 0, high, 0, high).answer, 302);
});
