import assert from "node:assert/strict";
import { test } from "node:test";
import { chromCases } from "../app/explore-reading-chrom.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { verifyFrame, checkText } from "./frame.mjs";

const [bands, output] = chromCases;
const settings = (t) =>
  t.axes.reduce(
    (rows, ax) =>
      rows.flatMap((row) => Array.from({ length: axisCount(ax) }, (_, i) => [...row, axisValue(ax, i)])),
    [[]],
  );
const prose = (s, id) => {
  checkText(s, id);
  assert.doesNotMatch(s, /[;；:：�]|\$\{|\d+\.\d{10,}/, id);
};
const clean = (s) => String(s).replace(/\*$/, "");
function inspect(t, x) {
  const id = t.key + " " + x;
  assert.ok(validSettings(t, x), id);
  const q = t.solve(Object.freeze(x));
  assert.deepEqual(q, t.solve([...x]), id);
  assert.ok(q.steps.length >= 3 && q.steps.length <= 4, id);
  assert.equal(q.stepFigures.length, q.steps.length, id);
  assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
  assert.notDeepEqual(q.figure, q.proof, id);
  for (const f of [q.figure, ...q.stepFigures]) verifyFrame(f, id);
  for (const s of [q.prompt, ...q.steps]) prose(s, id);
  return q;
}

test("第 6 章两幅图分别配带序辨析和按来源加权的计算题", () => {
  assert.deepEqual(
    chromCases.map((t) => [t.key, t.kind]),
    [
      ["C06-U01/x-band-order", "reason"],
      ["C06-U03/x-parent-output", "numeric"],
    ],
  );
  assert.deepEqual(bands.refs.slides, [8, 9, 10]);
  assert.deepEqual(output.refs.slides, [34, 35]);
  assert.match(bands.boundary, /大致相反.*不能/);
  for (const t of chromCases) {
    assert.ok(validSettings(t, defaults(t)));
    assert.ok(t.axes.length >= 2 && t.axes.length <= 3);
    [t.title, t.intro, t.boundary, t.task].forEach((s) => prose(s, t.key));
    const all = settings(t).map((x) => inspect(t, x));
    for (const field of ["prompt", "figure", "proof"])
      assert.equal(new Set(all.map((q) => JSON.stringify(q[field]))).size, all.length, t.key + " " + field);
  }
});

test("八组带序记录按甲的原格号预测乙的符号，逐案核对明暗与角标", () => {
  const cases = settings(bands);
  assert.equal(cases.length, 8);
  const verdicts = new Set(),
    picks = new Set();
  const hypotheses = [
    [0, 1, 2, 3, 4, 5],
    [0, 4, 3, 2, 1, 5],
  ];
  for (const x of cases) {
    const [card, tag] = x,
      id = bands.key + " " + x;
    const q = bands.solve(x);
    const [numbers, first, second] = q.figure.rows.map(([, cells]) => cells);
    assert.deepEqual(numbers, ["1", "2", "3", "4", "5", "6"], id);
    const triangle = (row) => row.flatMap((v, i) => (v.endsWith("△") ? [i + 1] : []));
    assert.deepEqual(triangle(first), tag ? [2] : [], id);
    assert.match(q.prompt, /仅将第 2 至 5 格这四格倒转/, id);
    assert.equal(triangle(second).length, tag, id);
    for (const row of [first, second]) {
      assert.equal(row.length, 6, id);
      assert.ok(
        row.every((v) => /^[●○]△?$/.test(v)),
        id,
      );
      assert.ok(q.prompt.includes(row.map((v) => v[0]).join("")), id);
    }
    if (tag) {
      assert.ok(q.prompt.includes("乙的第 " + triangle(second)[0] + " 格"), id);
      const plain = bands.solve([card, 0]).figure.rows;
      for (const [i, row] of [first, second].entries())
        assert.deepEqual(
          row.map((v) => v[0]),
          plain[i + 1][1],
          id,
        );
    }

    // 把甲的每一格连同角标搬到候选位置，再按乙的图例印出符号。比较原记录，不借用模型的深浅判据。
    const predicts = hypotheses.map((order) =>
      order.map((i) => first[i].replace(/[●○]/, (v) => (v === "●" ? "○" : "●"))),
    );
    const fits = predicts.map((row) => row.every((v, i) => v === second[i]));
    assert.ok(fits.some(Boolean), id);
    verdicts.add(fits.join(","));
    const confirmed = !fits[0] && fits[1];
    assert.equal(q.check.answer, confirmed ? 0 : 1, id);
    picks.add(q.check.answer);
    assert.equal(new Set(q.check.options).size, 2, id);
    [q.check.ask, q.check.why, ...q.check.options, q.result].forEach((s) => prose(s, id));
    assert.match(q.result, confirmed ? /只有.*倒转/ : fits[1] ? /不能判定/ : /只有.*原序/, id);
    assert.doesNotMatch(q.prompt, /只有中段倒转|只有保持原序|两种排列都符合/, id);
    const [legend, comparison, proof] = q.stepFigures;
    const asDepth = (row) => row.map((v) => (v[0] === "○" ? "深" : "浅"));
    const observed = asDepth(second);
    assert.deepEqual(
      legend.rows[0][1],
      second.map((v) => v[0]),
      id,
    );
    assert.deepEqual(legend.rows[1][1], observed, id);
    assert.deepEqual(legend.rows[2][1], asDepth(predicts[0]), id);
    assert.deepEqual(comparison.rows[2][1], observed, id);
    for (const [i, pred] of predicts.entries()) {
      const cells = comparison.rows[i][1];
      assert.deepEqual(cells.map(clean), asDepth(pred), id);
      const diffs = pred.map((v, j) => v[0] !== second[j][0]);
      assert.deepEqual(
        cells.map((v) => v.endsWith("*")),
        diffs,
        id,
      );
      assert.ok(q.steps[1].includes(diffs.filter(Boolean).length + " 格不同"), id);
      assert.equal(proof.rows[i + 1][1][2].endsWith("*"), fits[i], id);
    }
    for (const [index, row] of [second, ...predicts].entries()) {
      const [pattern, position] = proof.rows[index][1];
      assert.equal(pattern, asDepth(row).slice(1, 5).join(""), id);
      assert.equal(position, triangle(row)[0] ?? "未记", id);
    }
    if (fits.every(Boolean)) {
      assert.equal(tag, 0, id);
      assert.deepEqual(predicts[0], predicts[1], id);
      const revealed = bands.solve([card, 1]);
      assert.equal(revealed.proof.rows.filter(([, cells]) => cells[2].endsWith("*")).length, 1, id);
    }
  }
  assert.equal(verdicts.size, 3);
  assert.equal(picks.size, 2);
});

test("54 组缺失记录逐个细胞核算，核对保留量、完整分母、舍入和错值", () => {
  const cases = settings(output);
  assert.equal(cases.length, 54);
  const results = [];
  for (const x of cases) {
    const [count, u, loss] = x,
      id = output.key + " " + x;
    const q = output.solve(x);
    assert.equal(q.unit, "%", id);
    assert.ok(q.prompt.includes("甲类有 " + count + " 个细胞，乙类有 " + (10 - count) + " 个"), id);
    assert.ok(q.prompt.includes("各贡献 " + u + " 单位"), id);
    assert.match(q.prompt, /百分号前.*两位小数/, id);
    assert.ok(q.prompt.includes(output.axes[2].labels[loss] + "拷贝"), id);
    assert.equal(q.figure.items[4][1], output.axes[2].labels[loss], id);
    assert.match(q.figure.items[2][1], /母 8.*父 0/, id);
    assert.ok(q.figure.items[3][1].includes("母 " + u) && q.figure.items[3][1].includes("父 " + u), id);
    [q.hint, output.metric].forEach((s) => prose(s, id));
    const sizes = q.figure.items.slice(0, 2).map(([, v]) => parseInt(v, 10));
    assert.deepEqual(sizes, [count, 10 - count], id);
    // 按题面铺开十个细胞的二十份贡献，删除指定来源后逐份累加。
    const cells = Array.from({ length: 10 }, (_, i) => (i < count ? [8, 0] : [u, u]));
    const sum = (arr) => arr.reduce((total, v) => total + v, 0);
    const full = sum(cells.flat());
    const remaining = cells.map((pair) => pair.filter((_, i) => i !== loss)[0]);
    const kept = sum(remaining);
    const lost = sum(cells.map((pair) => pair[loss]));
    assert.equal(kept + lost, full, id);
    const expected = (kept / full) * 100;
    assert.ok(Math.abs(q.answer - expected) < 1e-10, id);
    results.push(expected);
    assert.equal(q.answer < 50, loss === 0, id);
    assert.ok(Math.abs(q.answer + output.solve([count, u, 1 - loss]).answer - 100) < 1e-10, id);
    const [reference, keptByClass, proof] = q.stepFigures;
    for (const [i, group] of [cells.slice(0, count), cells.slice(count)].entries()) {
      assert.deepEqual(
        reference.rows[i][1].map((v) => Number(clean(v))),
        [group.length, sum(group[0]), sum(group.flat())],
        id,
      );
    }
    assert.deepEqual(
      keptByClass.items.map(([, v]) => v),
      [sum(remaining.slice(0, count)), sum(remaining.slice(count))],
      id,
    );
    assert.equal(keptByClass.items[0][1] === 0, loss === 0, id);
    const rounded = expected.toFixed(2);
    assert.deepEqual(
      proof.items.map(([, s]) => s),
      [kept + " 单位", full + " 单位", rounded + "%"],
      id,
    );
    assert.ok(q.steps[0].includes(full + " 单位"), id);
    assert.ok(q.steps[1].includes("保留" + output.axes[2].labels[1 - loss]), id);
    assert.ok(q.steps.at(-1).includes(rounded + "%"), id);
    assert.equal(q.steps.at(-1).includes("≈"), (10000 * kept) % full !== 0, id);
    const accept = (v) => grade({ kind: "number", ...q }, String(v));
    assert.ok(accept(rounded) && accept(100 * kept + "/" + full), id);
    for (const wrong of [Number(rounded) - 0.01, Number(rounded) + 0.01, "", "1/0"])
      assert.ok(!accept(wrong), id);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [full, lost],
      id,
    );
    for (const [i, g] of q.guide.entries()) {
      assert.equal(g.unit, "单位", id);
      assert.deepEqual(g.rows, i ? [0, 1, 2, 3, 4] : [0, 1, 2, 3], id);
      [g.ask, g.why, g.hint].forEach((s) => prose(s, id));
      assert.ok(checkPoint(g, String(g.answer)), id);
      for (const wrong of ["", g.answer - 1, g.answer + 1]) assert.ok(!checkPoint(g, String(wrong)), id);
    }
    const cellAverage = sum(cells.map((pair, i) => remaining[i] / sum(pair))) / cells.length;
    for (const [error, concept] of [
      [50, /拷贝/],
      [(100 * lost) / full, /缺失部分/],
      [100 * cellAverage, /加权/],
    ]) {
      const matches = q.pitfalls.filter(([v]) => Math.abs(error - v) < 1e-9);
      assert.equal(matches.length, 1, id);
      assert.match(matches[0][1], concept, id);
    }
    for (const [wrong, advice] of q.pitfalls) {
      prose(advice, id);
      assert.ok(!accept(wrong) && !accept(wrong.toFixed(2)), id);
      assert.equal(q.pitfalls.filter(([v]) => Math.abs(v - wrong) <= 2 * q.tolerance).length, 1, id);
    }
  }
  assert.equal(Math.min(...results).toFixed(2), "1.35");
  assert.equal(Math.max(...results).toFixed(2), "98.65");
});
