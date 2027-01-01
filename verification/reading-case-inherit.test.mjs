import test from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { inheritCases } from "../app/explore-reading-inherit.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { verifyFrame } from "./frame.mjs";

const values = (axis) => Array.from({ length: axisCount(axis) }, (_, i) => axisValue(axis, i));
const states = (t) => t.axes.reduce((all, a) => all.flatMap((row) => values(a).map((x) => [...row, x])), [[]]);
const find = (key) => {
  const item = inheritCases.find((t) => t.key === key);
  assert.ok(item, key);
  return item;
};
const items = (f) => f.items.map(([, v]) => v);
const rows = (f) => f.rows.map(([, v]) => v);
const unmark = (v) => String(v).replace(/\*$/, "");
const sum = (xs) => xs.reduce((total, x) => total + x, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} 应为 ${b}`);
const numbers = (s) => (s.match(/\d+/g) ?? []).map(Number);

test("三幅图各有独立专题，引用段落页码，控件改变题图", () => {
  const pages = new Map([
    ["C01-U04/x-product-count", [61, 62, 63, 64, 65]],
    ["C01-U05/x-sampling-window", [67, 68, 69, 70, 71, 72, 73, 74]],
    ["C03-U01/x-petal-variance", [8, 9, 10, 12]],
  ]);
  assert.deepEqual(
    inheritCases.map((t) => t.key),
    [...pages.keys()],
  );
  assert.equal(new Set(inheritCases.map((t) => t.title)).size, 3);
  for (const t of inheritCases) {
    assert.deepEqual(t.refs.slides, pages.get(t.key));
    for (const [book, bound] of [
      ["zh", 526],
      ["en", 650],
    ]) {
      const refs = t.refs[book];
      assert.ok(refs.length && refs.every((n) => Number.isInteger(n) && n >= 1 && n <= bound));
      assert.equal(new Set(refs).size, refs.length);
    }
    assert.ok(t.title && t.task && t.intro && t.boundary);
    assert.ok(t.axes.length >= 2 && t.axes.length <= 3);
    assert.ok(validSettings(t, defaults(t)));
    if (t.kind === "numeric") {
      assert.ok(t.metric && t.formula);
      katex.renderToString(t.formula, { throwOnError: true, strict: "error", trust: false });
    }
    for (const [i, a] of t.axes.entries()) {
      const xs = values(a);
      assert.ok(xs.length >= 2 && xs.length <= 31);
      const variants = xs.map((v) => t.solve(defaults(t).map((d, j) => (i === j ? v : d))));
      assert.equal(
        new Set(variants.map((q) => JSON.stringify(q.figure.items ?? q.figure.rows))).size,
        xs.length,
      );
      if (t.kind === "numeric") assert.equal(new Set(variants.map((q) => q.answer)).size, xs.length);
    }
  }
});

for (const t of inheritCases) {
  test(t.key + " 逐组核对题面、步骤图、试算、判分与错值", () => {
    const all = states(t),
      prompts = new Set(),
      figures = new Set(),
      answers = new Set();
    assert.ok(t.kind === "reason" ? all.length >= 4 && all.length <= 12 : all.length >= 12);
    for (const x of all) {
      const id = t.key + " " + x.join(",");
      assert.ok(validSettings(t, x));
      const q = t.solve(Object.freeze([...x]));
      assert.deepEqual(t.solve(x), q, id);
      prompts.add(q.prompt);
      figures.add(JSON.stringify(q.figure.items ?? q.figure.rows));
      assert.ok(q.prompt && q.steps.length >= 3 && q.steps.length <= 4, id);
      assert.equal(new Set(q.steps).size, q.steps.length);
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.deepEqual(q.stepFigures.at(-1), q.proof);
      const frames = [q.figure, ...q.stepFigures];
      assert.equal(new Set(frames.map((f) => JSON.stringify(f))).size, frames.length);
      for (const f of frames) verifyFrame(f, id);
      JSON.stringify(q, (_, v) => {
        if (typeof v === "string")
          assert.doesNotMatch(v, /[;；:：]|NaN|Infinity|undefined|\$\{|\d+\.\d{9,}/, id);
        if (typeof v === "number") assert.ok(Number.isFinite(v), id);
        return v;
      });
      if (t.kind === "reason") {
        const c = q.check;
        assert.ok(c.ask && c.why && q.result);
        assert.equal(c.options.length, 2);
        assert.equal(new Set(c.options).size, 2);
        assert.ok(c.options.every((o) => o && !q.prompt.includes(o)));
        answers.add(c.answer);
        continue;
      }
      answers.add(q.answer);
      const digits = q.unit === "%" ? 2 : 1;
      const rounded = q.answer.toFixed(digits);
      const accepts = (v) => grade({ kind: "number", ...q }, String(v));
      near(q.tolerance, 0.5 * 10 ** -digits);
      assert.ok(accepts(rounded) && !accepts("") && !accepts("1/0"), id);
      assert.ok(q.steps.at(-1).includes(rounded), id);
      for (const sign of [-1, 1])
        assert.ok(!accepts((Number(rounded) + sign * 10 ** -digits).toFixed(digits)), id);
      assert.ok(q.hint && q.guide.length >= 1 && q.guide.length <= 2, id);
      for (const g of q.guide) {
        assert.ok(g.ask && g.hint && g.why && g.ask !== q.prompt && !g.hint.includes("＝"));
        assert.ok(g.rows.length && g.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
        assert.equal(new Set(g.rows).size, g.rows.length);
        assert.equal(g.kind, "number");
        assert.equal(g.digits, 0);
        assert.ok(checkPoint(g, String(g.answer)) && !checkPoint(g, ""));
        for (const n of [-1, 1]) assert.ok(!checkPoint(g, String(g.answer + n)));
      }
      assert.ok(q.pitfalls.length >= 2, id);
      assert.equal(new Set(q.pitfalls.map(([v]) => v.toFixed(digits))).size, q.pitfalls.length, id);
      for (const [v, hint] of q.pitfalls) assert.ok(hint && !accepts(v) && !accepts(v.toFixed(digits)), id);
    }
    assert.equal(prompts.size, all.length);
    assert.equal(figures.size, all.length);
    if (t.kind === "reason") assert.deepEqual(answers, new Set([0, 1]));
    else assert.ok(answers.size >= 12);
  });
}

test("1.4 逐行核对来源与产物，分别检验种数相等和一一对应", () => {
  const t = find("C01-U04/x-product-count");
  const all = states(t),
    outcomes = new Set(),
    directions = new Set();
  assert.equal(all.length, 12);
  for (const [last, other, target] of all) {
    const q = t.solve([last, other, target]);
    const raw = rows(q.figure).map((row) => row.map(unmark));
    const name = t.axes[2].labels[target];
    assert.ok(q.check.ask.includes(name));
    assert.deepEqual(raw[0], raw[2]);
    assert.equal(raw[1][2], t.axes[1].labels[other]);
    assert.equal(raw[3].join(" "), t.axes[0].labels[last]);
    const index = q.figure.headers.indexOf(name);
    assert.ok(index > 0);
    assert.ok(rows(q.figure).every((r) => r[index].endsWith("*")));
    // 反向索引每一种产物的来源。重复整行不增加种类，空栏保留来源基因。
    const byGene = new Map(),
      rna = new Map(),
      chains = new Map();
    for (const [g, r, p] of raw) {
      if (!byGene.has(g)) byGene.set(g, []);
      byGene.get(g).push([r, p]);
      rna.set(r, g);
      if (p !== "无") chains.set(p, g);
    }
    const counts = [byGene.size, rna.size, chains.size];
    const sources = index === 1 ? rna : chains;
    const equal = sources.size === byGene.size;
    const bijective = equal && new Set(sources.values()).size === byGene.size;
    outcomes.add([index, equal, bijective].join("/"));
    directions.add(Math.sign(sources.size - byGene.size));
    assert.equal(q.check.answer, equal ? 1 : 0);
    assert.ok(q.check.why.includes(sources.size + " 种") && q.check.why.includes(byGene.size + " 个"));
    if (equal && !bijective) {
      assert.deepEqual([...sources.keys()].sort(), ["P1", "P3"]);
      assert.deepEqual([...sources.values()], ["甲", "甲"]);
      assert.match(q.result, /乙没有多肽/);
    }
    assert.deepEqual(
      rows(q.stepFigures[0])[1]
        .filter((s) => s.endsWith("*"))
        .map(unmark),
      [...byGene.keys()],
    );
    const grouped = q.stepFigures[1].rows;
    assert.equal(grouped.length, byGene.size);
    for (const [gene, [rs, ps]] of grouped) {
      const expected = (lookup) =>
        [...lookup]
          .filter(([, source]) => source === gene)
          .map(([label]) => label)
          .sort();
      assert.ok(byGene.has(gene));
      assert.deepEqual(rs.split("、").sort(), expected(rna));
      assert.deepEqual(ps === "无" ? [] : ps.split("、").sort(), expected(chains));
    }
    assert.deepEqual(
      rows(q.proof).map((row) => row[0]),
      counts,
    );
    assert.equal(
      rows(q.proof)[index][1],
      (equal ? "相等" : sources.size > byGene.size ? "更多" : "更少") + "*",
    );
  }
  assert.deepEqual(directions, new Set([-1, 0, 1]));
  assert.deepEqual(
    outcomes,
    new Set(["1/true/true", "1/false/false", "2/true/false", "2/true/true", "2/false/false"]),
  );
});

test("1.5 按单位展开四格，再扣除保留期的量，核对等于下界及全漏、无遗漏", () => {
  const t = find("C01-U05/x-sampling-window");
  const all = states(t),
    boundaries = new Set(),
    byCount = new Map();
  assert.equal(all.length, 18);
  for (const [sheet, b, keep] of all) {
    const q = t.solve([sheet, b, keep]);
    const data = items(q.figure),
      raw = data.slice(0, 4),
      kept = t.axes[2].labels[keep];
    assert.equal(data[4], b);
    assert.equal(data[5], kept);
    assert.equal(raw[2], 8);
    assert.ok(q.prompt.includes(raw.slice(0, 2).join("、")) && q.prompt.includes(raw.slice(2).join("、")));
    assert.ok(q.prompt.includes(kept) && q.prompt.includes(b + " 单位"));
    const cells = raw.map((x, i) => ({ x, keep: q.figure.items[i][0].startsWith(kept) }));
    const eligible = cells.filter((c) => c.x >= b);
    const units = eligible.flatMap((c) => Array(c.x).fill(c.keep));
    assert.ok(units.length > 0);
    const seen = units.filter(Boolean).length,
      miss = units.length - seen;
    const expected = 100 * (1 - seen / units.length);
    near(q.answer, expected);
    assert.equal(q.unit, "%");
    if (miss === 0 || seen === 0) boundaries.add(q.answer);
    if (eligible.some((c) => c.x === b)) boundaries.add("等于下界");
    const seenCells = eligible.filter((c) => c.keep).length,
      missedCells = eligible.length - seenCells;
    assert.deepEqual(
      q.guide.map((g) => [g.answer, g.unit]),
      [
        [eligible.length, "格"],
        [units.length, "单位"],
      ],
    );
    const marked = rows(q.stepFigures[0]);
    for (const [i, x] of raw.entries()) {
      const v = marked[i % 2][Math.floor(i / 2)];
      assert.equal(v, x < b ? x : x + "*");
    }
    const second = q.stepFigures[1];
    assert.deepEqual(items(second), keep ? [miss, seen] : [seen, miss]);
    assert.deepEqual(second.focus, [1 - keep]);
    assert.deepEqual(rows(q.proof), [
      [seenCells, seen, ((100 * seen) / units.length).toFixed(2) + "%"],
      [missedCells, miss, expected.toFixed(2) + "%*"],
      [eligible.length, units.length + "*", "100%"],
    ]);
    assert.ok(q.steps[1].includes(units.length + " 单位"));
    assert.ok(q.steps[2].includes(miss + "/" + units.length));
    near(q.answer + t.solve([sheet, b, 1 - keep]).answer, 100);
    const mistakes = q.pitfalls.map(([v]) => v);
    near(mistakes[0], 100 - expected);
    if (seen && miss) near(mistakes[1], (100 * missedCells) / eligible.length);
    if (eligible.length < 4)
      near(mistakes.at(-1), (100 * sum(cells.filter((c) => !c.keep).map((c) => c.x))) / sum(raw));
    const sameCounts = missedCells + "/" + eligible.length;
    if (!byCount.has(sameCounts)) byCount.set(sameCounts, new Set());
    byCount.get(sameCounts).add(q.answer);
  }
  assert.deepEqual(boundaries, new Set([0, 100, "等于下界"]));
  assert.ok(byCount.get("1/2").size > 1);
});

test("3.1 展开等面积格，用全部无序格对的平方差独立复算总体方差", () => {
  const t = find("C03-U01/x-petal-variance");
  const all = states(t),
    answers = [];
  assert.equal(all.length, 18);
  const expand = ([n, x]) => Array(n).fill(x);
  // 总体方差等于所有无序对的平方差之和除以格数的平方。
  const variance = (xs) => sum(xs.flatMap((x, i) => xs.slice(i + 1).map((y) => (y - x) ** 2))) / xs.length ** 2;
  for (const [k, high] of all) {
    const q = t.solve([k, high]);
    const [a, ...groups] = items(q.figure).map(numbers);
    const first = expand(a),
      second = groups.flatMap(expand);
    assert.equal(first.length, 20);
    assert.equal(second.length, 20);
    assert.equal(groups[0][0], k);
    assert.equal(Math.max(...second), high);
    assert.ok(Math.min(...second) >= 0);
    assert.equal(sum(first), sum(second));
    assert.equal(variance(first), 0);
    const expected = variance(second),
      mu = sum(second) / second.length;
    answers.push(expected);
    assert.equal(q.answer, expected);
    assert.equal(q.unit, "U²");
    assert.ok(q.prompt.includes("总体") && q.prompt.includes("U²"));
    const totals = groups.map((g) => sum(expand(g)));
    const ss = groups.map((g) => sum(expand(g).map((x) => (x - mu) ** 2)));
    assert.deepEqual(
      q.guide.map((g) => [g.answer, g.unit]),
      [
        [sum(second.filter((x) => x !== mu)), "U"],
        [ss[0], "U²"],
      ],
    );
    assert.deepEqual(rows(q.stepFigures[0]), [
      ...groups.map(([n, x], i) => [n, x, totals[i]]),
      [second.length, mu + "*", sum(second)],
    ]);
    assert.deepEqual(items(q.stepFigures[1]), ss);
    assert.deepEqual(rows(q.proof), [
      [mu, 0, 0],
      [mu, sum(ss), expected.toFixed(1) + "*"],
    ]);
    assert.ok(q.steps[0].includes(sum(second) + " U") && q.steps[1].includes(sum(ss) + " U²"));
    assert.ok(q.steps[2].includes(sum(ss) + " ÷ " + second.length));
    const wrong = q.pitfalls.map(([v]) => v);
    near(wrong[0], variance(first));
    near(wrong[1], (expected * second.length) / (second.length - 1));
    near(wrong[2], sum([...new Set(second)].map((x) => (x - mu) ** 2)) / new Set(second).size);
    if (high === 12) assert.equal(second.filter((x) => x === 0).length, k);
    if (k > 1) assert.ok(t.solve([k - 1, high]).answer < expected);
  }
  assert.deepEqual([Math.min(...answers), Math.max(...answers)], [1.2, 28.8]);
});
