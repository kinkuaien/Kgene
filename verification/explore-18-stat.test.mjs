import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { stats18 } from "../app/explore-18-stat.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const [lod, tags, cohort, tests, design] = stats18;
const settings = (topic) =>
  topic.axes.reduce(
    (rows, axis) =>
      rows.flatMap((row) => Array.from({ length: axisCount(axis) }, (_, i) => [...row, axisValue(axis, i)])),
    [[]],
  );
const values = (figure) => figure.items.map(([, v]) => v);
const near = (a, b, epsilon = 1e-12) => assert.ok(Math.abs(a - b) <= epsilon, a + " ≠ " + b);

function uniqueRounding(value, digits, accepts, id) {
  const shown = value.toFixed(digits);
  assert.ok(accepts(shown), id + " " + shown);
  for (const side of [-1, 1]) {
    const other = (Number(shown) + side * 10 ** -digits).toFixed(digits);
    assert.ok(!accepts(other), id + " 也接受了 " + other);
  }
  assert.ok(!accepts("") && !accepts("1/0"), id);
}

test("第 18 章五项统计探究可独立加载，逐题核对来源、公式和每一步配图", () => {
  assert.deepEqual(
    stats18.map(({ key, kind, refs }) => [key, kind, refs.slides, refs.zh, refs.en]),
    [
      ["C18-U03/x-family-lod", "numeric", [22, 23], [423, 424, 425], [170, 171]],
      ["C18-U04/x-tag-r2", "numeric", [25, 27], [431], [549, 550]],
      ["C18-U04/x-cohort-ratio", "numeric", [26], [431], [549, 550]],
      ["C18-U04/x-many-tests", "numeric", [27], [431], [549, 550]],
      ["C18-U04/x-study-design", "reason", [26], [431], [549, 550]],
    ],
  );
  for (const topic of stats18) {
    assert.ok(validSettings(topic, defaults(topic)));
    assert.match(topic.intro, /拓展/);
    if (topic.kind === "numeric")
      katex.renderToString(topic.formula, { throwOnError: true, strict: "error", trust: false });
    const prompts = new Set();
    for (const x of settings(topic)) {
      const q = topic.solve(x),
        id = topic.key + " " + x;
      assert.ok(validSettings(topic, x), id);
      assert.ok(q.steps.length >= 3, id);
      assert.equal(q.steps.length, q.stepFigures.length, id);
      for (const f of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(f, id);
      assert.notDeepEqual(q.figure, q.proof, id);
      for (const s of [q.prompt, ...q.steps]) {
        checkText(s, id);
        assert.doesNotMatch(s, /�|\$\{|\d+\.\d{10,}/, id);
      }
      assert.ok(!prompts.has(q.prompt), id);
      prompts.add(q.prompt);
    }
  }
});

test("终答和试算都拒绝相邻舍入值，错因不覆盖正确答案", () => {
  for (const topic of [lod, tags, cohort, tests]) {
    const digits = topic === lod ? 3 : 4;
    for (const x of settings(topic)) {
      const q = topic.solve(x),
        id = topic.key + " " + x;
      const accepts = (s) => grade({ kind: "number", ...q }, s);
      assert.equal(Math.round(-Math.log10(2 * q.tolerance)), digits, id);
      assert.match(q.prompt, digits === 3 ? /保留三位小数/ : /保留四位小数/, id);
      uniqueRounding(q.answer, digits, accepts, id);
      assert.ok(q.pitfalls.length > 0, id);
      for (const [bad, tip] of q.pitfalls) {
        checkText(tip, id);
        assert.ok(Number.isFinite(bad) && !accepts(String(bad)) && !accepts(bad.toFixed(digits)), id);
      }
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2, id);
      for (const point of q.guide) {
        assert.ok(point.rows.length && point.rows.every((i) => q.figure.items[i]), id);
        if (point.kind === "number")
          uniqueRounding(point.answer, point.digits, (s) => checkPoint(point, s), id);
        else {
          assert.ok(checkPoint(point, String(point.answer)), id);
          assert.ok(!checkPoint(point, String(1 - point.answer)), id);
        }
      }
    }
  }
});

test("逐次相乘复核 LOD，给定重组率和参照值都可能得到较多支持", () => {
  const signs = new Set();
  for (const [u, r, percent] of settings(lod)) {
    const q = lod.solve([u, r, percent]),
      theta = percent / 100;
    assert.deepEqual(values(q.figure), [u + " 次", r + " 次", theta, 0.5]);
    assert.match(q.prompt, /相位已知.*独立.*可判读/);
    assert.match(q.steps.at(-1), /不能解释为患病概率/);
    assert.ok(theta > 0 && theta < 0.5);
    const reference = 0.5 ** (u + r),
      likelihood = (1 - theta) ** u * theta ** r;
    assert.ok(reference > 0 && likelihood > 0);
    const expected = Math.log10(likelihood / reference);
    near(q.answer, expected);
    assert.equal(q.unit, "");
    near(q.guide[0].answer, 1 - theta);
    near(q.guide[1].answer, 2 * theta);
    const [partA, partB, total] = q.proof.rows.map(([, [value]]) => value);
    const fromFigure = Number(partA) + Number(partB);
    assert.equal(fromFigure.toFixed(3), expected.toFixed(3));
    assert.ok(Math.abs(fromFigure - expected.toFixed(3)) < 0.0005 - 1e-12);
    assert.equal(total, expected.toFixed(3) + "*");
    assert.equal(q.steps.at(-1).includes("更支持给定"), likelihood > reference);
    signs.add(Math.sign(q.answer));
  }
  assert.deepEqual(signs, new Set([-1, 1]));
  near(lod.solve([8, 0, 20]).answer, Math.log10(1.6 ** 8));
});

test("按四格展开 0 和 1 的离差复核 r²，交换 Y 与 y 只让 D 反号", () => {
  for (const [xy, y] of settings(tags)) {
    const q = tags.solve([xy, y]),
      counts = values(q.figure);
    assert.deepEqual(counts, [xy, 40 - xy, y - xy, 60 - y + xy]);
    assert.ok(counts.every((n) => Number.isInteger(n) && n >= 0));
    const rows = counts.flatMap((n, i) => Array(n).fill([+(i < 2), +(i % 2 === 0)]));
    assert.equal(rows.length, 100);
    const mean = (column) => rows.reduce((sum, row) => sum + row[column], 0) / rows.length;
    const mx = mean(0),
      my = mean(1);
    let xx = 0,
      yy = 0,
      cross = 0;
    for (const [a, b] of rows) {
      xx += (a - mx) ** 2;
      yy += (b - my) ** 2;
      cross += (a - mx) * (b - my);
    }
    assert.ok(xx > 0 && yy > 0 && q.answer >= 0 && q.answer <= 1);
    near(q.answer, (cross / Math.sqrt(xx * yy)) ** 2);
    near(q.guide[0].answer, mx * my);
    near(q.guide[1].answer, cross / rows.length);
    assert.equal(q.unit, "");
    assert.equal(q.proof.rows[3][1][0], q.answer.toFixed(4) + "*");
    const flipped = tags.solve([40 - xy, 100 - y]);
    assert.equal(flipped.answer, q.answer);
    near(flipped.guide[1].answer, -q.guide[1].answer);
  }
  assert.equal(tags.solve([40, 40]).answer, 1);
  assert.equal(tags.solve([0, 60]).answer, 1);
  assert.equal(tags.solve([20, 50]).answer, 0);
  assert.equal(tags.solve([26, 50]).answer, 0.06);
});

test("两组各自用期初总数计算风险，另用未发生数复算比值比", () => {
  for (const [a, i, b, j] of settings(cohort)) {
    const q = cohort.solve([a, i, b, j]),
      n = parseInt(cohort.axes[1].labels[i]),
      m = parseInt(cohort.axes[3].labels[j]);
    assert.deepEqual(values(q.figure), [a, n, b, m]);
    assert.ok(a >= 0 && b > 0 && a < n && b < m);
    const risk = a / n / (b / m),
      odds = a / (n - a) / (b / (m - b));
    near(q.answer, risk);
    assert.equal(q.unit, "倍");
    near(q.guide[1].answer, b / m);
    assert.deepEqual(q.proof.rows[0][1], [a + "/" + n, b + "/" + m, risk.toFixed(4) + "*"]);
    assert.deepEqual(q.proof.rows[1][1], [a + "/" + (n - a), b + "/" + (m - b), odds.toFixed(4)]);
    assert.equal(odds === risk, a === 0 || risk === 1);
    if (risk !== 1 && a !== 0) assert.equal(odds > risk, risk > 1);
  }
  assert.equal(cohort.solve([5, 2, 20, 0]).answer, 0.0625);
});

test("各项阈值相加还原整组上界，改变分栏次序不影响阈值", () => {
  for (const [a, b, alpha] of settings(tests)) {
    const q = tests.solve([a, b, alpha]);
    assert.deepEqual(values(q.figure), [a + " 项", b + " 项", alpha + "%"]);
    assert.match(q.prompt, /零假设都成立.*可以相关.*百分号前/);
    assert.equal(q.unit, "%");
    assert.equal(q.guide[0].answer, a + b);
    const p = q.answer / 100;
    near(a * p + b * p, alpha / 100);
    assert.ok(1 - (1 - p) ** (a + b) < alpha / 100);
    assert.equal(q.answer, tests.solve([b, a, alpha]).answer);
    assert.equal(q.proof.rows[0][1][1], q.answer.toFixed(4) + "%*");
    assert.doesNotMatch(q.prompt + q.steps.join(""), /\d[eE][+-]\d|曼哈顿/);
  }
  assert.equal(tests.solve([4, 4, 5]).answer, tests.solve([2, 6, 5]).answer);
  assert.equal(tests.solve([8, 8, 5]).answer, tests.solve([4, 4, 5]).answer / 2);
});

test("同一张表可对应三种抽取记录，回顾旧档仍须看入组依据", () => {
  for (const [source, n] of settings(design)) {
    const q = design.solve([source, n]);
    assert.deepEqual(q.figure.rows, [
      ["甲标", [n, 40 - n]],
      ["乙标", [40 - n, n]],
    ]);
    assert.doesNotMatch(q.figure.title + q.prompt, /病例对照|队列/);
    assert.equal(q.prompt.includes("回顾"), source !== 2);
    assert.equal(q.check.options[q.check.answer], source === 1 ? "病例对照研究" : "队列研究");
    const expected = ["回顾性队列研究", "病例对照研究", "前瞻性队列研究"][source];
    assert.ok(q.result.includes(expected) && q.check.why.includes(expected));
    assert.equal(q.proof.rows[2][1][0], expected + "*");
    assert.equal(q.proof.rows[3][1][0], source === 1 ? "不能直接估计" : "可按组估计");
  }
});
