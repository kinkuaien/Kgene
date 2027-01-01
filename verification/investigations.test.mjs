import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { getContent, readJSON } from "../bin/content.mjs";
import { checkText, verifyFrame } from "./frame.mjs";
import { checkPoint, displayPoint } from "../app/guide.ts";
import {
  answerLabel,
  buildDrill,
  checkDrill,
  choicesFor,
  hasDrill,
  newDrill,
  drillTip,
} from "../app/drills.ts";
import {
  axisCount,
  axisIndex,
  axisLabel,
  axisValue,
  defaults,
  draw,
  replaceValue,
  trace,
  validSettings,
} from "../app/explore-kit.ts";
import {
  readingCases,
  freshStudy,
  investigations,
  readStudy,
  studyByKey,
  topicsIn,
} from "../app/explorations.ts";
import { seeded } from "../labs/math.ts";
const material = readJSON("planning/sources.json");
const { books } = readJSON("course/readings.json");
const lessons = getContent();
const text = (s, id) => {
  checkText(s, id);
  assert.doesNotMatch(s, /�|\$\{|\d+\.\d{10,}/, id + " 出现浮点尾数或插值错误 " + s);
};
const states = (t) =>
  t.axes.reduce(
    (options, a) =>
      options.flatMap((x) => Array.from({ length: axisCount(a) }, (_, j) => [...x, axisValue(a, j)])),
    [[]],
  );
const unique = (list, id) => assert.equal(new Set(list).size, list.length, id);
function choose(q, id) {
  assert.equal(q.options.length, 2, id);
  unique(q.options, id);
  q.options.forEach((v) => text(v, id));
  assert.ok(q.answer === 0 || q.answer === 1, id);
}
function checkCase(s, x) {
  const q = s.solve(x);
  const id = s.key + " " + x;
  assert.ok(validSettings(s, x), id);
  assert.ok(q.steps.length >= 3, id);
  [q.prompt, ...q.steps].forEach((v) => text(v, id));
  assert.equal(q.stepFigures?.length, q.steps.length, id);
  for (const f of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(f, id);
  assert.notDeepEqual(q.figure, q.proof, id);
  if (q.sketch) {
    const g = q.sketch;
    text(g.caption, id);
    text(g.title, id);
    if (g.kind === "ring") {
      assert.ok(g.nodes.length > 2 && g.nodes.length <= 10, id);
      assert.ok(
        g.marked.every((j) => Number.isInteger(j) && j >= 0 && j < g.nodes.length),
        id,
      );
      unique(g.marked, id);
    } else if (g.kind === "karyotype") {
      assert.equal(g.labels.length, 6);
      assert.ok(g.labels.every((v) => v.length === x[1] + 1 && /^[长短][中偏]?[一二]?$/.test(v)));
    } else if (g.kind === "family") {
      assert.deepEqual(g.parents, x.slice(0, 2), id);
      assert.deepEqual(g.children, x.slice(2), id);
      assert.deepEqual(
        g.weights,
        g.children.map((v, i) => (v === 0 ? 0.5 : 1 - g.parents[i])),
        id,
      );
    } else {
      assert.equal(g.kind, "windows");
      assert.equal(g.windows.length, 2);
      assert.ok(
        g.windows.every(([l, r]) => Number.isInteger(l) && Number.isInteger(r) && l < r),
        id,
      );
    }
  }
  if (s.kind === "reason") {
    [q.check.ask, q.check.why, q.result].forEach((v) => text(v, id));
    choose(q.check, id);
    if (q.contrast) {
      assert.equal(q.contrast.series.length, 2);
      assert.ok(
        q.contrast.series.every(([, a, b]) => Number.isFinite(a) && Number.isFinite(b)),
        id,
      );
    }
    return q;
  }
  text(q.hint, id);
  assert.ok(Number.isFinite(q.answer) && Number.isFinite(q.tolerance) && q.tolerance >= 0, id);
  assert.ok(q.tolerance > 0 || Number.isSafeInteger(q.answer), id);
  const label = answerLabel(q);
  assert.ok(checkDrill(q, label), id + " " + label);
  // A correct rounded answer must not admit its neighbour at the same precision.
  const digits = (label.split(".")[1] ?? "").length;
  for (const dir of [-1, 1]) {
    const adjacent = (+label + dir * 10 ** -digits).toFixed(digits);
    assert.ok(!checkDrill(q, adjacent), id + " 同时接受 " + label + "、" + adjacent);
  }
  assert.ok(
    !checkDrill(q, "") && !checkDrill(q, "1/0") && !checkDrill(q, String(q.answer + 2 * q.tolerance + 1)),
    id,
  );
  assert.ok(q.guide?.length === 1 || q.guide?.length === 2, id);
  for (const g of q.guide) {
    [g.ask, g.hint, g.why, displayPoint(g)].forEach((v) => text(v, id));
    unique(g.rows, id);
    assert.ok(
      g.rows.length > 0 &&
        g.rows.every((row) => Number.isInteger(row) && row >= 0 && row < q.figure.items.length),
      id,
    );
    if (g.kind === "number") {
      assert.ok(Number.isFinite(g.answer) && Number.isInteger(g.digits) && g.digits >= 0, id);
      assert.ok(checkPoint(g, g.answer.toFixed(g.digits)), id + " " + g.ask + " " + g.answer);
      assert.ok(g.digits || Number.isInteger(g.answer), id);
      const expected = +g.answer.toFixed(g.digits);
      for (const dir of [-1, 1])
        assert.ok(!checkPoint(g, (expected + dir * 10 ** -g.digits).toFixed(g.digits)), id + " 中间量舍入边界");
    } else choose(g, id);
    assert.ok(!checkPoint(g, ""), id);
  }
  assert.ok(q.pitfalls?.length, id);
  for (const [v, hint] of q.pitfalls) {
    assert.ok(Number.isFinite(v), id);
    text(hint, id);
    if (checkDrill(q, String(v))) assert.equal(drillTip(q, String(v)), "", id);
  }
  return q;
}
test("专题按稳定标识归入指定小节，课程、来源和换数入口一致", () => {
  unique(
    investigations.map((t) => t.key),
    "专题编号",
  );
  unique(
    investigations.map((t) => t.title),
    "专题标题",
  );
  for (const s of investigations) {
    const id = s.key,
      [unit] = id.split("/"),
      [ch, index] = unit.split("-U");
    assert.match(id, /^C\d\d-U\d\d\/x-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(lessons[ch]?.[Number(index) - 1], id);
    assert.equal(studyByKey.get(id), s);
    assert.ok(topicsIn(unit).includes(s), id);
    assert.equal(hasDrill(id), s.kind === "numeric", id);
    if (s.kind === "numeric") {
      text(s.metric, id);
      text(s.formula, id + " 缺少速查公式");
      assert.ok(
        choicesFor(unit).some((o) => o.key === id && o.topic && o.title === s.title),
        id,
      );
    }
    [s.title, s.intro, s.boundary, s.task].forEach((v) => text(v, id));
    assert.ok(
      Object.keys(s.refs).some((k) => Object.hasOwn(books, k)),
      id,
    );
    for (const [k, list] of Object.entries(s.refs)) {
      unique(list, id);
      const count = k === "slides" ? material.find((m) => m.id === ch).count : books[k].count;
      assert.ok(list.length && list.every((n) => Number.isInteger(n) && n > 0 && n <= count), id + " " + k);
    }
    if (s.formula) katex.renderToString(s.formula, { throwOnError: true, strict: "error", trust: false });
  }
});
for (const s of investigations) {
  test(s.key + "　" + s.title + " · 穷举条件、图示、解答和判分", () => {
    const id = s.key;
    assert.ok(s.axes.length > 0 && s.axes.length <= 4, id);
    assert.deepEqual(readStudy(id, freshStudy(s)), freshStudy(s));
    const d = defaults(s);
    assert.ok(validSettings(s, d), id);
    for (const [i, a] of s.axes.entries()) {
      text(a.label, id);
      if ("labels" in a) unique(a.labels, id);
      else {
        assert.ok([a.min, a.max, a.step].every(Number.isSafeInteger) && a.step > 0 && a.max > a.min, id);
        assert.equal((a.max - a.min) % a.step, 0, id);
      }
      const n = axisCount(a);
      assert.ok(n >= 2 && n <= 31, id);
      for (let j = 0; j < n; j++) {
        const value = axisValue(a, j);
        assert.equal(axisIndex(a, value), j);
        text(axisLabel(a, value), id);
      }
      for (const bad of [-1, n, 0.5]) assert.ok(!validSettings(s, replaceValue(d, i, axisValue(a, bad))), id);
      if (s.kind === "numeric") {
        const line = trace(s, d, i);
        assert.equal(line.length, n);
        for (const p of line) assert.equal(p.result, s.solve(replaceValue(d, i, p.value)).answer, id);
      }
    }
    const prompts = new Set(),
      results = new Set(),
      values = states(s);
    for (const x of values) {
      const q = checkCase(s, x);
      prompts.add(q.prompt);
      results.add(s.kind === "numeric" ? answerLabel(q) : JSON.stringify([q.check, q.result, q.proof]));
    }
    assert.ok(
      prompts.size >= (s.kind === "numeric" ? 6 : 2) && results.size >= 2,
      id + " " + prompts.size + " 个题面、" + results.size + " 种结果",
    );
    if (s.kind === "numeric") {
      for (let seed = 0; seed < 16; seed++) {
        const prev = { seed };
        const q = buildDrill(id, seed);
        assert.deepEqual(q, s.solve(draw(s, seeded(seed))), id);
        const next = newDrill(id, 1, prev, () => seed / 2 ** 32);
        assert.notEqual(q.prompt, buildDrill(id, next.seed).prompt, id);
      }
    }
  });
}
test("损坏的专题步骤、控件和草稿不能写入学习记录", () => {
  const t = investigations.find((s) => s.kind === "numeric");
  const first = freshStudy(t);
  for (const patch of [
    { level: 1e6 },
    { level: -1 },
    { settings: [] },
    { example: null },
    { guess: 1 },
    { when: -1 },
    { draft: "x".repeat(1601) },
  ])
    assert.throws(() => readStudy(t.key, { ...first, ...patch }), /专题/);
  assert.throws(() => readStudy("C01-U01/x-unknown", first), /专题/);
  assert.deepEqual(readStudy(t.key, { ...first, answer: 99, steps: ["额外字段"] }), first);
});

test("图解应用题的正反例和中间步骤可由条件独立检验", () => {
  for (const item of readingCases) {
    const values = states(item);
    const key = item.key;
    const options = new Set();
    const answers = new Map();
    for (const x of values) {
      const q = item.solve(x);
      assert.equal(q.steps.length, q.stepFigures?.length, key);
      const result = item.kind === "reason" ? q.check.options[q.check.answer] : answerLabel(q);
      const asked = item.kind === "reason" ? q.prompt + "\n" + q.check.ask : q.prompt;
      if (answers.has(asked)) assert.equal(result, answers.get(asked), key + " 同一题面给出不同答案");
      answers.set(asked, result);
      if (item.kind === "reason") options.add(q.check.answer);
    }
    if (item.kind === "reason") assert.equal(options.size, 2, key + " 需要能改变判断的条件");
  }
});
