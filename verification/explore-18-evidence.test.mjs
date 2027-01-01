import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { evidence18 } from "../app/explore-18-evidence.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { verifyFrame } from "./frame.mjs";

const [questions, pairs, traits, marks] = evidence18;
const settings = (topic) =>
  topic.axes.reduce(
    (rows, axis) =>
      rows.flatMap((row) => Array.from({ length: axisCount(axis) }, (_, i) => [...row, axisValue(axis, i)])),
    [[]],
  );

function checkGrade(q, digits) {
  const accepts = (value) => grade({ kind: "number", ...q }, String(value));
  const label = q.answer.toFixed(digits);
  assert.ok(accepts(label));
  for (const side of [-1, 1]) assert.ok(!accepts((Number(label) + side * 10 ** -digits).toFixed(digits)));
  for (const invalid of ["", "1/0", "NaN"]) assert.ok(!accepts(invalid));
  assert.ok(q.pitfalls.length);
  for (const [value] of q.pitfalls) assert.ok(!accepts(value.toFixed(digits)));
  for (const point of q.guide) {
    assert.ok(point.rows.every((i) => i >= 0 && i < q.figure.items.length));
    assert.ok(checkPoint(point, String(point.answer)));
    assert.ok(!checkPoint(point, ""));
  }
}

test("四个专题独立加载，逐组核对页码、题图、步骤图和结论图", () => {
  assert.deepEqual(
    evidence18.map((t) => t.key),
    [
      "C18-U01/x-question-pair",
      "C18-U01/x-group-pairs",
      "C18-U02/x-trait-evidence",
      "C18-U02/x-exclusive-marks",
    ],
  );
  assert.deepEqual(
    evidence18.map((t) => t.refs),
    [
      { slides: [3, 9, 10, 11, 12], zh: [417, 420], en: [464, 465] },
      { slides: [7, 8], zh: [419], en: [88, 351] },
      { slides: [13, 18], zh: [420], en: [464, 465] },
      { slides: [18], zh: [420], en: [464, 465] },
    ],
  );
  assert.deepEqual(
    evidence18.map((t) => settings(t).length),
    [4, 81, 12, 112],
  );
  for (const topic of evidence18) {
    assert.ok(validSettings(topic, defaults(topic)));
    if (topic.formula)
      katex.renderToString(topic.formula, { throwOnError: true, strict: "error", trust: false });
    const prompts = new Set();
    for (const x of settings(topic)) {
      const q = topic.solve(x);
      const id = topic.key + " " + x;
      assert.ok(validSettings(topic, x), id);
      assert.ok(q.steps.length >= 3, id);
      assert.equal(q.stepFigures.length, q.steps.length, id);
      for (const f of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(f, id);
      assert.notDeepEqual(q.figure, q.proof, id);
      assert.ok(
        q.stepFigures.every((f) => f.title !== q.proof.title),
        id,
      );
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\uFFFD|\$\{/u, id);
      prompts.add(q.prompt);
    }
    assert.equal(prompts.size, settings(topic).length);
  }
});

test("同为化学遗传学问题，按表型或已知靶标核对与第一页的关系", () => {
  for (const [i, j] of settings(questions)) {
    const q = questions.solve([i, j]);
    const [[, [first, firstAsk]], [, [second, secondAsk]]] = q.figure.rows;
    assert.match(first, i ? /基因/ : /锯齿/);
    assert.match(firstAsk, i ? /形态/ : /基因/);
    assert.match(second, j ? /靶标/ : /色环/);
    assert.match(secondAsk, j ? /表型/ : /靶标/);
    assert.doesNotMatch(JSON.stringify(q.figure), /正向|反向/);
    const directions = [firstAsk.includes("基因"), secondAsk.includes("靶标")].map((forward) =>
      forward ? "正向" : "反向",
    );
    assert.deepEqual(
      q.proof.rows.map(([, row]) => row[2]),
      directions.map((d) => d + "*"),
    );
    assert.equal(q.check.options[q.check.answer], directions[0] === directions[1] ? "相同" : "相反");
  }
});

test("给四个互补组的每条记录编号，逐对枚举且不允许自配", () => {
  for (const [a, c] of settings(pairs)) {
    const q = pairs.solve([a, c]);
    const sizes = q.figure.items.map(([, count]) => count);
    assert.deepEqual(sizes, [a, 10 - a, c, 10 - c]);
    const entries = sizes.flatMap((n, group) => Array(n).fill(group));
    const within = [0, 0, 0, 0];
    let all = 0;
    for (let i = 0; i < entries.length; i++)
      for (let j = 0; j < i; j++) {
        all++;
        if (entries[i] === entries[j]) within[entries[i]]++;
      }
    const same = within.reduce((sum, n) => sum + n, 0);
    assert.equal(all, 190);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [all, same],
    );
    assert.deepEqual(
      q.stepFigures[1].rows.map(([, row]) => parseInt(row[1], 10)),
      within,
    );
    assert.deepEqual(
      q.stepFigures[2].items.map(([, n]) => n),
      [within[0] + within[1], 20],
    );
    assert.equal(q.answer, (100 * same) / all);
    assert.notEqual(q.answer, 25);
    assert.equal(q.unit, "%");
    assert.match(q.prompt, /不放回/);
    assert.equal(q.proof.rows[0][1][1], q.answer.toFixed(2) + "%*");
    checkGrade(q, 2);
  }
  assert.equal(pairs.solve([5, 5]).answer.toFixed(2), "21.05");
  assert.equal(pairs.solve([1, 9]).answer.toFixed(2), "37.89");
});

test("区分冗余线索、多效线索、未见差异和两种性状各随一个基因不同", () => {
  for (const [site, claim] of settings(traits)) {
    const q = traits.solve([site, claim]);
    const [ref, ...observed] = q.figure.rows.map(([, cells]) => cells);
    const differences = observed.map((cells) => cells.filter((v, j) => v !== ref[j]).length);
    assert.deepEqual(
      differences,
      [
        [0, 0, 1],
        [2, 0, 2],
        [0, 0, 0],
        [1, 1, 2],
      ][site],
    );
    assert.deepEqual(
      q.stepFigures[2].items.map(([, n]) => n),
      differences,
    );
    const expected = [
      ["是", "否", "否"],
      ["否", "是", "否"],
      ["否", "否", "是"],
      ["否", "否", "否"],
    ][site];
    assert.deepEqual(
      q.proof.rows[0][1].map((v) => v.replace("*", "")),
      expected,
    );
    assert.equal(q.check.options[q.check.answer], expected[claim] === "是" ? "符合" : "不符合");
    assert.doesNotMatch(JSON.stringify(q.figure), /冗余|多效|未见差异/);
  }
  assert.match(traits.boundary, /不能.*没有功能/);
});

test("重建两份等长名单，逐号核对四类计数和恰好一表标记的数量", () => {
  const ids = Array.from({ length: 24 }, (_, i) => i + 1);
  for (const [a, b, common] of settings(marks)) {
    const q = marks.solve([a, b, common]);
    assert.deepEqual(
      q.figure.items.map(([, n]) => n),
      [ids.length, a, b, common],
    );
    const left = new Set(ids.slice(0, a));
    const right = new Set(ids.slice(a - common, a - common + b));
    assert.equal(right.size, b);
    const count = (x, y) => ids.filter((id) => left.has(id) === x && right.has(id) === y).length;
    const groups = [count(true, false), count(false, true), count(true, true), count(false, false)];
    assert.equal(groups[2], common);
    assert.deepEqual(
      q.stepFigures.at(-1).items.map(([, n]) => n),
      groups,
    );
    assert.deepEqual(
      q.proof.rows.map(([, row]) => row.map((n) => parseInt(n, 10))),
      [
        [groups[2], groups[0], a],
        [groups[1], groups[3], ids.length - a],
        [b, ids.length - b, ids.length],
      ],
    );
    assert.equal(q.guide[0].options[q.guide[0].answer], "两次");
    if (common === 0) {
      assert.equal(q.guide[1].kind, "choice");
      assert.equal(q.guide[1].options[q.guide[1].answer], "两表所有标过的编号");
    } else {
      assert.equal(q.guide[1].answer, new Set([...left, ...right]).size);
      assert.notEqual(q.guide[1].answer, q.answer);
    }
    assert.equal(q.answer, ids.filter((id) => left.has(id) !== right.has(id)).length);
    assert.equal(q.unit, "个");
    assert.equal(q.tolerance, 0);
    checkGrade(q, 0);
  }
  assert.equal(marks.solve([6, 6, 6]).answer, 0);
  assert.equal(marks.solve([12, 12, 0]).answer, 24);
  assert.equal(marks.solve([6, 12, 6]).answer, 6);
});
