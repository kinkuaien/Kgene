import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { traitsCases } from "../app/explore-reading-traits.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";
import { grade } from "../app/grading.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const [dna, strip, cards] = traitsCases;
const settings = (topic) =>
  topic.axes.reduce(
    (rows, axis) =>
      rows.flatMap((row) => Array.from({ length: axisCount(axis) }, (_, i) => [...row, axisValue(axis, i)])),
    [[]],
  );
const clean = (v) => String(v).replace(/\*$/, "");
const cells = (f) => f.rows.map(([, row]) => row.map((v) => Number(clean(v))));
const values = (f) => f.items.map(([, value]) => value);

test("三幅图各有一个专题，题面和给定图随每组条件变化", () => {
  assert.deepEqual(
    traitsCases.map((t) => [t.key, t.kind]),
    [
      ["C08-U01/x-dna-states", "numeric"],
      ["C08-U05/x-folded-distance", "numeric"],
      ["C09-U03/x-unit-count", "reason"],
    ],
  );
  for (const topic of traitsCases) {
    assert.ok(validSettings(topic, defaults(topic)));
    assert.ok(topic.axes.length >= 2 && topic.axes.length <= 3);
    for (const field of ["title", "intro", "boundary", "task"]) checkText(topic[field], topic.key);
    if (topic.kind === "numeric") {
      checkText(topic.metric, topic.key);
      katex.renderToString(topic.formula, { throwOnError: true, strict: "error", trust: false });
    }
    const prompts = new Set(),
      figures = new Set();
    const rows = settings(topic);
    for (const x of rows) {
      const id = topic.key + " " + x;
      const q = topic.solve(Object.freeze(x));
      assert.ok(validSettings(topic, x), id);
      prompts.add(q.prompt);
      figures.add(JSON.stringify(q.figure));
      assert.equal(q.steps.length, 4, id);
      assert.equal(q.steps.length, q.stepFigures.length, id);
      assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
      assert.notDeepEqual(q.figure, q.proof, id);
      for (const f of [q.figure, ...q.stepFigures]) verifyFrame(f, id);
      for (const text of [q.prompt, ...q.steps]) checkText(text, id);
      assert.doesNotMatch(JSON.stringify(q), /NaN|Infinity|undefined|\$\{|�/, id);
      if (topic.kind === "reason") {
        for (const text of [q.check.ask, ...q.check.options, q.check.why, q.result]) checkText(text, id);
        assert.equal(new Set(q.check.options).size, 2);
        continue;
      }
      checkText(q.hint, id);
      assert.equal(q.tolerance, 0, id);
      assert.ok(Number.isSafeInteger(q.answer), id);
      assert.ok(grade(q, String(q.answer)), id);
      for (const bad of ["", "1/0", q.answer + 1, q.answer - 1]) assert.ok(!grade(q, String(bad)), id);
      assert.ok(q.pitfalls.length >= 2, id);
      assert.equal(new Set(q.pitfalls.map(([v]) => v)).size, q.pitfalls.length, id);
      for (const [bad, hint] of q.pitfalls) {
        checkText(hint, id);
        assert.ok(Number.isFinite(bad) && !grade(q, String(bad)), id);
      }
      assert.equal(q.guide.length, 2, id);
      for (const g of q.guide) {
        for (const text of [g.ask, g.hint, g.why]) checkText(text, id);
        assert.ok(
          g.rows.length > 0 && g.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
          id,
        );
        assert.equal(g.unit, q.unit, id);
        assert.equal(g.digits, 0, id);
        assert.ok(checkPoint(g, String(g.answer)), id);
        for (const v of ["", g.answer + 1, g.answer - 1]) assert.ok(!checkPoint(g, String(v)), id);
      }
    }
    assert.equal(prompts.size, rows.length, topic.key);
    assert.equal(figures.size, rows.length, topic.key);
  }
});

test("2C 的每种拆分都与整批倍性总数比对，216 组各有唯一解", () => {
  const rows = settings(dna);
  assert.equal(rows.length, 216);
  let onlyHaploid = 0,
    onlyDiploid = 0;
  for (const x of rows) {
    const [one, two, four] = x;
    const q = dna.solve(x);
    assert.equal(q.unit, "个");
    assert.deepEqual(values(q.figure), x);
    assert.deepEqual(
      q.figure.items.map(([name]) => name),
      ["1C", "2C", "4C"],
    );
    // 把 2C 的细胞逐个从二倍体移到单倍体一侧，保留两侧一样大的分法。
    const splits = [];
    for (let h = 0; h <= two; h++) {
      const d = two - h;
      if (one + h === four + d) splits.push([h, d]);
    }
    assert.equal(splits.length, 1);
    const [[h, d]] = splits;
    if (h === 0) onlyDiploid++;
    if (d === 0) onlyHaploid++;
    const each = one + h;
    assert.equal(q.answer, d);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [each, h],
    );
    assert.deepEqual(
      q.stepFigures[0].rows.map(([, r]) => r.map(clean)),
      [
        ["1C", "2C"],
        ["2C", "4C"],
      ],
    );
    assert.deepEqual(values(q.stepFigures[1]), [one + h, four + d]);
    assert.deepEqual(values(q.stepFigures[2]), [one, h]);
    assert.deepEqual(cells(q.proof), [
      [one, 0, one],
      [h, d, two],
      [0, four, four],
      [each, each, 2 * each],
    ]);
    assert.equal(q.proof.rows[1][1][1], d + "*");
    assert.ok(q.steps[3].includes(`${two} − ${h} = ${d}`));
    assert.equal(dna.solve([four, two, one]).answer, h);
    assert.equal(
      q.pitfalls.some(([v]) => v === two / 2),
      h !== d,
    );
  }
  assert.deepEqual([onlyHaploid, onlyDiploid], [1, 1]);
});

test("枚举两处转弯，按端点筛选唯一路径，并逐格复走 18 幅纸带", () => {
  const rows = settings(strip);
  assert.equal(rows.length, 18);
  const widths = new Set();
  for (const x of rows) {
    const [start, end, dist] = x;
    const q = strip.solve(x);
    assert.equal(q.unit, "步");
    assert.deepEqual(values(q.figure), [start + " 号", end + " 号", dist + " 格"]);
    const solutions = [];
    for (let turn1 = start + 1; turn1 < end; turn1++) {
      for (let turn2 = turn1 + 1; turn2 < end; turn2++) {
        let col = 0,
          row = 0;
        const route = [[col, row]];
        for (let n = start; n < end; n++) {
          if (n < turn1) col++;
          else if (n < turn2) row++;
          else col--;
          route.push([col, row]);
        }
        if (col === 0 && Math.hypot(col, row) === dist) solutions.push(route);
      }
    }
    assert.equal(solutions.length, 1);
    const [route] = solutions;
    const right = route.filter(([x, y]) => y === 0 && x > 0).length;
    const left = route.filter(([x, y]) => y === dist && x > 0).length;
    widths.add(right);
    assert.equal(q.answer, right);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [route.length - 1, right + left],
    );
    assert.deepEqual(values(q.stepFigures[0]), [start + " 号", end + " 号", route.length - 1 + " 步"]);
    assert.deepEqual(values(q.stepFigures[1]), [dist, right + left]);
    assert.deepEqual(values(q.stepFigures[2]), [right + " 步", dist + " 步", left + " 步"]);
    const drawn = Array.from({ length: dist + 1 }, () => Array(right + 1).fill("·"));
    route.forEach(([col, row], i) => {
      drawn[row][col] = String(start + i) + (col === 0 ? "*" : "");
    });
    assert.deepEqual(
      q.proof.rows.map(([, r]) => r),
      drawn,
    );
    assert.ok(q.steps[3].includes(start + right + " 号向下"));
    assert.ok(q.steps[3].includes(end - left + " 号向左"));
    assert.ok(q.pitfalls.some(([v]) => v === right + left));
  }
  assert.deepEqual([...widths].sort(), [1, 2, 3, 4, 5, 6]);
  assert.equal(strip.solve([1, 10, 1]).answer, 4);
  assert.equal(strip.solve([1, 10, 3]).answer, 3);
});

test("逐一补全问号处的有无，12 组均按实际可能的单位数和肽链种数判定", () => {
  const rows = settings(cards);
  assert.equal(rows.length, 12);
  const answers = [0, 0];
  let uncertainUnitsOnly = 0;
  for (const x of rows) {
    const [mode, pattern] = x;
    const q = cards.solve(x);
    const records = q.figure.rows.map(([, r]) => r);
    const ids = new Set(records.map((r) => r[0]));
    assert.equal(ids.size, 2);
    assert.equal(records[0][0], records[1][0]);
    assert.deepEqual(
      records.map((r) => r[3]),
      [...cards.axes[1].labels[pattern]],
    );
    assert.deepEqual(
      records.map((r) => r.slice(1, 3)),
      [
        ["有", "有"],
        [mode & 1 ? "?" : "有", "有"],
        ["有", mode & 2 ? "?" : "有"],
      ],
    );
    const gaps = records.flat().filter((v) => v === "?").length;
    const cases = [];
    for (let i = 0; i < 2 ** gaps; i++) {
      let bit = 0;
      const complete = records.filter(([, start, stop]) => {
        const present = [start, stop].map((v) => (v === "?" ? Boolean(i & (1 << bit++)) : v === "有"));
        return present.every(Boolean);
      });
      const tags = complete.map((r) => r[3]);
      cases.push([complete.length, tags.join(""), new Set(tags).size]);
    }
    const units = new Set(cases.map((c) => c[0]));
    const products = new Set(cases.map((c) => c[2]));
    const exact = cases.every((c) => c[2] === 2);
    if (units.size > 1 && products.size === 1) uncertainUnitsOnly++;
    assert.equal(q.check.answer, exact ? 0 : 1);
    answers[q.check.answer]++;
    assert.deepEqual([...products].sort(), exact ? [2] : [1, 2]);
    assert.deepEqual(
      q.stepFigures[0].rows.map(([, r]) => r.filter((v) => v !== "—").length),
      [2, 1],
    );
    const confirmed = q.stepFigures[1].rows.filter(([, r]) => r[2].endsWith("*"));
    assert.deepEqual(
      confirmed.map(([name]) => name),
      q.figure.rows.filter(([, r]) => !r.includes("?")).map(([name]) => name),
    );
    const extremes = q.stepFigures[2].rows.map(([, r]) => [r[0], r[1], Number(clean(r[2]))]);
    assert.deepEqual(extremes, gaps ? [cases[0], cases.at(-1)] : cases);
    const bounds = (values) => [Math.min(...values), Math.max(...values)];
    assert.deepEqual(cells(q.proof), [[ids.size, ids.size], bounds(units), bounds(products)]);
    if (!exact) assert.match(q.result, /无法确定/);
  }
  assert.deepEqual(answers, [7, 5]);
  assert.equal(uncertainUnitsOnly, 4);
});
