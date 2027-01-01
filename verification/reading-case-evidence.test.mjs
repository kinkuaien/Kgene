import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import katex from "katex";
import { evidenceCases } from "../app/explore-reading-evidence.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const [cards, history, strip] = evidenceCases;
const states = (t) =>
  t.axes.reduce(
    (rows, a) => rows.flatMap((x) => Array.from({ length: axisCount(a) }, (_, i) => [...x, axisValue(a, i)])),
    [[]],
  );
const unmark = (v) => String(v).replace(/\*$/, "");
const counts = (row) => row[1].map((v) => Number(unmark(v)));
const numbers = (s) => s.match(/\d+/g)?.map(Number) ?? [];
const near = (v, w) => assert.ok(Math.abs(v - w) < 1e-10, String(v) + " ≠ " + w);
const read = (name) =>
  JSON.parse(readFileSync(new URL("../course/" + name + ".json", import.meta.url), "utf8"));

test("第七章三幅图对应的节号、课件段落、书页和表达式", () => {
  const course = read("C07"),
    { units } = read("readings");
  assert.deepEqual(
    evidenceCases.map((t) => t.key),
    ["C07-U01/x-tag-dosage", "C07-U02/x-mark-history", "C07-U05/x-range-evidence"],
  );
  assert.deepEqual(
    evidenceCases.map((t) => t.kind),
    ["numeric", "reason", "reason"],
  );
  for (const [t, block] of [
    [cards, 0],
    [history, 1],
    [strip, 1],
  ]) {
    const [id] = t.key.split("/");
    const unit = course[Number(id.slice(-2)) - 1];
    assert.deepEqual(t.refs.slides, unit.blocks[block].pages);
    assert.deepEqual(t.refs.zh, [units[id].zh.pdf]);
    if (t.refs.en) assert.deepEqual(t.refs.en, [units[id].en.pdf]);
    for (const s of [t.title, t.intro, t.boundary, t.task, ...t.axes.map((a) => a.label)]) checkText(s, t.key);
  }
  katex.renderToString(cards.formula, { throwOnError: true, strict: "error", trust: false });
});

test("40 组题面、题设图和结论图随条件变化，步骤可逐幅核对", () => {
  for (const [t, n] of [
    [cards, 24],
    [history, 4],
    [strip, 12],
  ]) {
    assert.equal(t.axes.length, 2);
    assert.ok(validSettings(t, defaults(t)));
    const xs = states(t),
      prompts = new Set(),
      givens = new Set(),
      proofs = new Set();
    assert.equal(xs.length, n);
    for (const x of xs) {
      assert.ok(validSettings(t, x));
      const q = t.solve(Object.freeze(x));
      assert.deepEqual(q, t.solve([...x]));
      assert.ok(q.steps.length >= 3);
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.deepEqual(q.stepFigures.at(-1), q.proof);
      for (const f of [q.figure, ...q.stepFigures]) verifyFrame(f, t.key);
      const data = (f) => JSON.stringify(f.rows ?? f.items);
      assert.equal(new Set([q.figure, ...q.stepFigures].map(data)).size, q.steps.length + 1);
      prompts.add(q.prompt);
      givens.add(data(q.figure));
      proofs.add(data(q.proof));
      const texts = [q.prompt, ...q.steps];
      if (t.kind === "reason") {
        const { ask, options, answer, why } = q.check;
        assert.equal(options.length, 2);
        assert.notEqual(...options);
        assert.ok([0, 1].includes(answer));
        texts.push(ask, ...options, why, q.result);
      } else {
        texts.push(q.hint, ...q.guide.flatMap((g) => [g.ask, g.hint, g.why]), ...q.pitfalls.map((p) => p[1]));
      }
      for (const s of texts) {
        checkText(s, t.key);
        assert.doesNotMatch(s, /�|\$\{|\d+\.\d{10,}|[；：;]/);
      }
    }
    assert.deepEqual([prompts.size, givens.size, proofs.size], [n, n, n]);
  }
});

test("逐格列出纸卡，核对两次试算、按卡加权、错值和百分数舍入", () => {
  const results = new Set();
  const tally = (group) => {
    const list = group.flat();
    return [list.filter((v) => v === "A").length, list.filter((v) => v === "○").length, list.length];
  };
  const percent = ([a, , sum]) => (a / sum) * 100;
  for (const [b, k] of states(cards)) {
    const q = cards.solve([b, k]);
    const album = Array.from({ length: 20 }, (_, i) => [
      ...(i < b ? ["A", "A"] : ["A"]),
      ...Array(k).fill("○"),
    ]);
    const byClass = [album.slice(b), album.slice(0, b)];
    const [first, second] = byClass.map(tally);
    const all = tally(album),
      [marked, extra, total] = all;
    const expected = percent(all);
    near(q.answer, expected);
    assert.equal(q.unit, "%");
    assert.deepEqual(
      q.figure.items.map(([, s]) => numbers(s)),
      [[20], [b, 2], [1], [k]],
    );
    assert.deepEqual(numbers(q.prompt), [20, b, 1, 2, k]);
    const [count, parts, proof] = q.stepFigures;
    assert.deepEqual(
      count.rows.slice(0, 2).map(counts),
      byClass.map((g) => [g.length, tally([g[0]])[0], tally(g)[0]]),
    );
    assert.equal(unmark(count.rows[2][1][2]), String(marked));
    assert.equal(parts.kind, "parts");
    assert.deepEqual(
      parts.items.map((i) => i[1]),
      [marked, extra],
    );
    assert.deepEqual(proof.rows.slice(0, 3).map(counts), [first, second, all]);
    assert.ok(q.steps[0].includes(marked + " 张"));
    assert.ok(q.steps[1].includes("= " + total + "。"));
    // 按整数余数确定百分数末位，单独排查恰好落在两个舍入值中间的情况。
    const scaled = marked * 10000;
    const remainder = scaled % total;
    assert.notEqual(2 * remainder, total);
    const cents = Math.floor(scaled / total) + Number(2 * remainder > total);
    const shown = (cents / 100).toFixed(2);
    results.add(shown);
    assert.equal(unmark(proof.rows.at(-1)[1][0]), shown + "%");
    assert.ok(q.steps[2].includes(marked + "/" + total + (remainder ? " ≈ " : " = ") + shown + "%"));
    assert.ok(!q.prompt.includes(shown + "%"));
    assert.ok(grade(q, shown));
    for (const bad of ["", "1/0", String(expected / 100), String((cents - 1) / 100), String((cents + 1) / 100)])
      assert.ok(!grade(q, bad));
    assert.equal(q.guide.length, 2);
    for (const [i, g] of q.guide.entries()) {
      const answer = all[i];
      assert.equal(g.kind, "number");
      assert.equal(g.unit, "张");
      assert.equal(g.digits, 0);
      assert.deepEqual(g.rows, i === 0 ? [0, 1, 2] : [0, 3]);
      assert.ok(!numbers(g.hint).includes(answer));
      assert.ok(numbers(g.why).includes(answer));
      assert.ok(checkPoint(g, String(answer)));
      for (const bad of ["", String(answer - 1), String(answer + 1)]) assert.ok(!checkPoint(g, bad));
    }
    const byCell = (album.filter((row) => row.includes("A")).length / album.length) * 100;
    const wrong = [byCell, 100 - expected, (percent(first) + percent(second)) / 2];
    assert.equal(q.pitfalls.length, wrong.length);
    assert.equal(new Set([...wrong, expected].map((v) => v.toFixed(2))).size, 4);
    for (const [i, [v]] of q.pitfalls.entries()) {
      near(v, wrong[i]);
      assert.ok(!grade(q, v.toFixed(2)));
    }
  }
  assert.equal(results.size, 24);
});

test("固定每格附卡数时乙格越多占比越高，固定乙格数时附卡越多占比越低", () => {
  for (const x of states(cards)) {
    for (const axis of [0, 1]) {
      const line = trace(cards, x, axis);
      for (let i = 1; i < line.length; i++) {
        const delta = line[i].result - line[i - 1].result;
        assert.ok(axis === 0 ? delta > 0 : delta < 0);
      }
    }
  }
});

test("把七张纸卡逐一当作起点，未知卡不参与筛选，核对四组记录和所有可行路径", () => {
  const names = ["总卡", "甲", "乙", "甲一", "甲二", "乙一", "乙二"];
  const parents = [-1, 0, 0, 1, 1, 2, 2];
  const pathTo = (i) => (i < 0 ? [] : [...pathTo(parents[i]), names[i]]);
  const models = names.map((origin) => ({ origin, stars: names.map((_, i) => pathTo(i).includes(origin)) }));
  const verdicts = [0, 0];
  for (const [branch, state] of states(history)) {
    const q = history.solve([branch, state]);
    const other = names.indexOf(history.axes[0].labels[branch]);
    const recorded = history.axes[1].labels[state];
    const known = new Map([
      [3, true],
      [other, recorded === "有星"],
    ]);
    const possible = models.filter((m) => [...known].every(([node, yes]) => m.stars[node] === yes));
    const status = (marked) => (marked ? "有星" : "无星");
    assert.equal(q.figure.root, names[0]);
    assert.ok(q.prompt.includes(names[other] + recorded));
    assert.deepEqual(
      q.figure.rows,
      [3, 4, 5, 6].map((i) => [names[parents[i]], names[i], known.has(i) ? status(known.get(i)) : "?"]),
    );
    const [paths, compare, proof] = q.stepFigures;
    assert.deepEqual(
      paths.rows.map(([, row]) => row.map(unmark)),
      [pathTo(3), pathTo(other)],
    );
    const candidates = models.filter((m) => m.stars[3]);
    assert.deepEqual(
      compare.rows,
      candidates.map((m) => [m.origin + "起", [status(m.stars[3]), status(m.stars[other]), recorded]]),
    );
    assert.deepEqual(proof.headers, pathTo(3));
    assert.deepEqual(
      proof.rows.map(([r]) => r),
      possible.map((m) => m.origin + "起"),
    );
    for (const [i, m] of possible.entries()) {
      const row = proof.rows[i][1];
      assert.equal(row.filter((v) => v === "首*").length, 1);
      assert.equal(proof.headers[row.indexOf("首*")], m.origin);
      assert.deepEqual(
        row.map((v) => v !== "无"),
        proof.headers.map((name) => m.stars[names.indexOf(name)]),
      );
      assert.ok(q.check.why.includes(m.origin) && q.result.includes(m.origin));
    }
    assert.ok(possible.length === 1 || possible.length === 2);
    const unique = possible.length === 1;
    assert.equal(q.check.answer, unique ? 0 : 1);
    assert.match(q.check.options[q.check.answer], unique ? /唯一/ : /不止/);
    assert.equal(q.result.includes("还不能确定"), !unique);
    verdicts[q.check.answer]++;
  }
  assert.deepEqual(verdicts, [2, 2]);
});

test("穷举纸带上每个窄段，核对第三点、最短跨度、合格例子和排除依据", () => {
  const cells = Array.from({ length: 10 }, (_, i) => i + 1);
  const windows = (n) => cells.slice(0, 11 - n).map((s) => cells.slice(s - 1, s - 1 + n));
  const covering = (n, points) => windows(n).filter((w) => points.every((p) => w.includes(p)));
  const positions = (row, mark) => cells.filter((i) => unmark(row[1][i - 1]) === mark);
  const verdicts = [0, 0];
  let justFits = 0,
    shortByOne = 0;
  for (const [width, index] of states(strip)) {
    const q = strip.solve([width, index]);
    const [extra] = numbers(strip.axes[1].labels[index]);
    const initial = [5, 6],
      all = [...initial, extra].sort((a, b) => a - b);
    const before = covering(width, initial),
      after = covering(width, all);
    const minimum = cells.find((n) => covering(n, all).length > 0);
    const [shortest] = covering(minimum, all);
    const [first, second, proof] = q.stepFigures;
    assert.deepEqual(
      q.figure.items.map(([, s]) => numbers(s)),
      [[width], [1, 10], initial, [extra]],
    );
    assert.ok(q.prompt.includes("连续 " + width + " 格") && q.prompt.includes("记下第 " + extra + " 格"));
    assert.ok(before.length > 1);
    assert.deepEqual(
      first.rows.slice(1).map((row) => positions(row, "内")),
      before,
    );
    assert.deepEqual(
      first.rows.slice(1).map((row) => numbers(row[0])[0]),
      before.map((w) => w[0]),
    );
    assert.ok(q.steps[0].includes("共 " + before.length + " 种"));
    assert.deepEqual(positions(second.rows[1], "●"), all);
    assert.deepEqual(
      second.rows[2][1].map(unmark),
      cells.map((i) => (shortest.includes(i) ? String(shortest.indexOf(i) + 1) : "—")),
    );
    assert.ok(q.steps[1].includes("= " + minimum + " 格"));
    assert.ok(q.check.why.includes(minimum + " 格"));
    assert.deepEqual(counts(proof.rows[0]), cells);
    assert.deepEqual(positions(proof.rows[1], "●"), all);
    assert.deepEqual(positions(proof.rows[3], "内"), cells);
    const example = positions(proof.rows[2], "内");
    assert.equal(example.length, width);
    assert.equal(example.at(-1), all.at(-1));
    const fits = after.length > 0;
    assert.equal(q.check.answer, fits ? 1 : 0);
    assert.match(q.check.options[q.check.answer], fits ? /至少/ : /都不够/);
    if (fits) {
      assert.deepEqual(example, after[0]);
      assert.ok(q.result.includes("仍不确定"));
    } else {
      assert.ok(!example.includes(all[0]) && q.steps[2].includes("漏掉了第 " + all[0] + " 格"));
      assert.ok(q.result.includes("只剩全带"));
    }
    if (width === minimum) justFits++;
    if (width === minimum - 1) shortByOne++;
    verdicts[q.check.answer]++;
  }
  assert.deepEqual(verdicts, [6, 6]);
  assert.deepEqual([justFits, shortByOne], [3, 3]);
});
