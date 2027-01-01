import test from "node:test";
import assert from "node:assert/strict";
import { inheritReview } from "../app/explore-review-inherit.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";
import { grade } from "../app/grading.ts";
import { verifyFrame } from "./frame.mjs";

const series = (n) => Array.from({ length: n }, (_, i) => i);
const repeat = (n, x) => Array(n).fill(x);
const choices = (a) => series(axisCount(a)).map((i) => axisValue(a, i));
const states = (t) => t.axes.reduce((cases, a) => cases.flatMap((x) => choices(a).map((v) => [...x, v])), [[]]);
const casesFor = (key) => {
  const t = inheritReview.find((item) => item.key === key);
  assert.ok(t, key);
  return states(t).map((x) => [x, t.solve(x)]);
};
const rows = (frame) => frame.rows.map(([, v]) => v);
const items = (frame) => frame.items.map(([, v]) => v);
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-9, `${v} 与 ${expected} 不符`);
function result(q, expected, unit) {
  near(q.answer, expected);
  assert.equal(q.unit, unit);
  const integer = unit === "株" || unit === "种";
  assert.equal(q.tolerance === 0, integer);
  const label = expected.toFixed(integer ? 0 : 2);
  assert.ok(q.steps.at(-1).includes(label), q.steps.at(-1));
  if (!integer) assert.ok(q.tolerance > 0.00499 && q.tolerance < 0.00501);
}

test("三章共十一题，标识、页码、默认条件和每个控件的作用", () => {
  assert.equal(inheritReview.length, 11);
  assert.deepEqual(
    inheritReview.slice(9).map((t) => t.key),
    ["C02-U05/x-overlap-cases", "C02-U05/x-visible-types"],
  );
  for (const ch of ["C01", "C02", "C03"])
    assert.equal(inheritReview.filter((t) => t.key.startsWith(ch)).length, ch === "C02" ? 5 : 3);
  assert.equal(new Set(inheritReview.map((t) => t.key)).size, inheritReview.length);
  assert.equal(new Set(inheritReview.map((t) => t.title)).size, inheritReview.length);
  for (const t of inheritReview) {
    assert.match(t.key, /^C0[123]-U0\d\/x-[a-z]+(-[a-z]+)*$/);
    assert.equal(t.kind, "numeric");
    assert.ok(t.title && t.intro && t.task && t.metric && t.boundary);
    assert.ok(t.refs.slides.length && t.refs.zh.length && t.refs.en.length);
    const bound = [0, 84, 130, 119][Number(t.key[2])];
    for (const [k, pages] of Object.entries(t.refs)) {
      assert.equal(new Set(pages).size, pages.length);
      assert.ok(pages.every((n) => n > 0 && n <= { slides: bound, zh: 526, en: 650 }[k]));
    }
    assert.ok(t.axes.length >= 2 && t.axes.length <= 3);
    const d = defaults(t);
    assert.ok(validSettings(t, d));
    t.axes.forEach((a, i) => {
      const variants = choices(a).map((v) => t.solve(d.map((w, j) => (i === j ? v : w))));
      assert.equal(new Set(variants.map((q) => JSON.stringify(q.figure.items))).size, variants.length);
      assert.ok(new Set(variants.map((q) => q.answer)).size > 1);
    });
  }
});

for (const topic of inheritReview) {
  test(topic.key + " 穷举题面、逐步图、中间试算、精度与错因", () => {
    const prompts = new Set(),
      cases = states(topic);
    assert.ok(cases.length >= 12 && cases.length <= 600);
    for (const x of cases) {
      const id = topic.key + " " + x.join(",");
      assert.ok(validSettings(topic, x), id);
      const q = topic.solve(Object.freeze([...x]));
      assert.deepEqual(topic.solve(x), q);
      prompts.add(q.prompt);
      assert.ok(q.hint && q.steps.length >= 3 && q.steps.length <= 4, id);
      assert.equal(new Set(q.steps).size, q.steps.length, id);
      assert.ok(
        q.steps.every((s) => /\d/.test(s)),
        id,
      );
      assert.equal(q.stepFigures.length, q.steps.length, id);
      assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
      assert.notDeepEqual(q.figure, q.proof, id);
      for (const f of [q.figure, ...q.stepFigures]) verifyFrame(f, id);
      JSON.stringify(q, (_, value) => {
        if (typeof value === "string")
          assert.doesNotMatch(value, /[；;：:]|NaN|Infinity|undefined|\$\{|\d+\.\d{10,}/, id);
        if (typeof value === "number") assert.ok(Number.isFinite(value), id);
        return value;
      });
      const question = { kind: "number", ...q };
      const digits = q.tolerance ? 2 : 0;
      const rounded = q.answer.toFixed(digits);
      assert.ok(grade(question, rounded), id);
      assert.ok(!grade(question, "") && !grade(question, "1/0"), id);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2, id);
      for (const point of q.guide) {
        assert.ok(point.ask && point.hint && point.why, id);
        assert.notEqual(point.ask, q.prompt, id);
        assert.notEqual(point.hint, point.why, id);
        assert.ok(!point.hint.includes("＝"), id);
        assert.ok(point.rows.length && point.rows.every((r) => Number.isInteger(r) && q.figure.items[r]), id);
        assert.equal(new Set(point.rows).size, point.rows.length);
        assert.ok(!checkPoint(point, ""), id);
        if (point.kind === "number") {
          assert.ok(checkPoint(point, point.answer.toFixed(point.digits)), id);
        } else {
          assert.equal(new Set(point.options).size, 2);
          assert.ok(checkPoint(point, String(point.answer)));
          assert.ok(!checkPoint(point, String(1 - point.answer)), id);
        }
      }
      for (const sign of [1, -1]) {
        assert.ok(!grade(question, (Number(rounded) + sign * 10 ** -digits).toFixed(digits)), id);
        for (const p of q.guide.filter((p) => p.kind === "number")) {
          const label = p.answer.toFixed(p.digits);
          assert.ok(!checkPoint(p, (Number(label) + sign * 10 ** -p.digits).toFixed(p.digits)), id);
        }
      }
      assert.ok(q.pitfalls.length > 0, id);
      assert.equal(new Set(q.pitfalls.map((p) => p[0].toFixed(digits))).size, q.pitfalls.length, id);
      for (const [wrong, why] of q.pitfalls) {
        assert.ok(why && !grade(question, String(wrong)) && !grade(question, wrong.toFixed(digits)), id);
      }
    }
    assert.equal(prompts.size, cases.length);
  });
}

test("1.1 逐一配对，不借用组合公式，检查白花只有一株及同色全异型", () => {
  for (const [[a, h, w], q] of casesFor("C01-U01/x-same-color-pairs")) {
    const plants = [...repeat(a, "AA"), ...repeat(h, "Aa"), ...repeat(w, "aa")];
    const pairs = plants.flatMap((s, i) => plants.slice(i + 1).map((t) => [s, t]));
    const same = pairs.filter(([s, t]) => s.includes("A") === t.includes("A"));
    const different = same.filter(([s, t]) => s !== t);
    const purple = same.filter(([s]) => s.includes("A"));
    const white = same.length - purple.length;
    result(q, (100 * different.length) / same.length, "%");
    assert.deepEqual(items(q.figure), [a, h, w]);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [purple.length, different.length],
    );
    assert.deepEqual(
      rows(q.stepFigures[0]).map((r) => r[1]),
      [purple.length + "*", white + "*", same.length + "*"],
    );
    assert.deepEqual(
      items(q.stepFigures[1]),
      ["AAAA", "AAAa", "AaAa", "aaaa"].map((g) => same.filter((p) => p.join("") === g).length),
    );
    assert.equal(rows(q.proof)[2][2], q.answer.toFixed(2) + "%*");
    assert.ok(q.steps[0].includes(`同色合计 ${same.length} 对`));
    assert.ok(q.steps[1].includes(`＝ ${different.length} 对`));
    near(q.pitfalls[0][0], (100 * different.length) / pairs.length);
    if (w === 1) assert.equal(rows(q.proof)[1][2], "—");
    if (a === 1 && h === 1 && w === 1) assert.equal(q.answer, 100);
  }
});

test("1.4 从 100 枚的最终位置回溯两段经历，核对差值方向与空中间格", () => {
  const signs = new Set();
  for (const [[p, z], q] of casesFor("C01-U04/x-stage-fractions")) {
    const chips = series(100).map((i) => (i < p ? "P" : i >= 100 - z ? "PIZ" : "PI"));
    const passed = chips.filter((s) => s.includes("I"));
    const done = passed.filter((s) => s.includes("Z"));
    const stopped = passed.length - done.length;
    const expected = 100 * (passed.length / chips.length - done.length / passed.length);
    result(q, expected, "个百分点");
    signs.add(Math.sign(q.answer));
    assert.deepEqual(items(q.figure).map(parseFloat), [100, p, z]);
    assert.equal(q.guide[0].answer, stopped);
    const denominator = q.guide[1];
    assert.match(denominator.options[denominator.answer], /I.*Z/);
    assert.deepEqual(items(q.stepFigures[0]), [p, stopped, z]);
    assert.equal(rows(q.stepFigures[1])[1][2], done.length + "/" + passed.length);
    assert.ok(q.steps[1].includes(((100 * z) / passed.length).toFixed(2) + "%"));
    assert.ok(rows(q.proof)[2][2].includes(expected.toFixed(2)));
    assert.equal(q.pitfalls[0][0], stopped);
    if (stopped === 0) assert.equal(q.answer, -50);
    if (p === 50 && z === 25) assert.equal(q.answer, 0);
  }
  assert.deepEqual(signs, new Set([-1, 0, 1]));
});

test("2.1 枚举全部紫花组成，确认原读数只有一种解释", () => {
  const bounds = new Set();
  for (const [[w, total], q] of casesFor("C02-U01/x-purple-scores")) {
    const purple = 20 - w;
    const score = (h) =>
      [...repeat(h, 6), ...repeat(purple - h, 10), ...repeat(w, 0)].reduce((s, x) => s + x, 0);
    const possible = series(purple + 1).filter((h) => score(h) === total);
    assert.equal(possible.length, 1);
    const [h] = possible;
    result(q, h, "株");
    const baseline = score(0),
      deficit = baseline - total;
    bounds.add(h);
    assert.deepEqual(items(q.figure).map(parseFloat), [20, w, 10, 6, total]);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [baseline, deficit],
    );
    assert.deepEqual(items(q.stepFigures[0]).map(parseFloat), [purple, 10, baseline]);
    assert.deepEqual(items(q.stepFigures[1]), [baseline, total, deficit]);
    assert.equal(q.stepFigures[1].kind, "bars");
    assert.ok(q.steps[0].includes(baseline + " 分"));
    assert.ok(q.steps[1].includes("＝ " + deficit + " 分"));
    assert.deepEqual(rows(q.proof), [
      [purple - h, 10, 10 * (purple - h)],
      [h + "*", 6, 6 * h],
      [w, 0, 0],
      [20, "—", total + "*"],
    ]);
    if (w > 0) assert.ok(q.pitfalls.some(([v]) => v === w + h));
    if (w === 6 && total === 140) assert.equal(q.answer, 0);
    if (w === 0 && total === 120) assert.equal(q.answer, 20);
  }
  assert.ok(bounds.has(0) && bounds.has(20));
});

test("2.8 以四万份合子正推两次筛选，核验给定登记比及存活率上下限", () => {
  const extremes = [];
  for (const [[s, index, k], q] of casesFor("C02-U08/x-survival-register")) {
    const recordRate = [0.6, 0.75, 1][index];
    const dominant = 30000 * (s / 100);
    const regR = dominant / k;
    const liveR = regR / recordRate;
    result(q, (liveR / 10000) * 100, "%");
    assert.ok(liveR <= 10000 && liveR > 0);
    near(dominant / (((10000 * q.answer) / 100) * recordRate), k);
    extremes.push(q.answer);
    const regPct = 100 * recordRate;
    assert.deepEqual(items(q.figure), ["3∶1", s + "%", "100%", regPct + "%", k + "∶1"]);
    const d = dominant / 50,
      r = regR / 50;
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [d, r],
    );
    assert.deepEqual(rows(q.stepFigures[0]), [
      [600, d, d + "*"],
      [200, "?", "?"],
    ]);
    assert.deepEqual(rows(q.stepFigures[1]), [
      [k, d, 600],
      [1, r + "*", 200],
    ]);
    assert.ok(q.steps[0].includes("＝ " + d + " 份"));
    assert.ok(q.steps[1].includes("＝ " + r + " 份"));
    assert.deepEqual(rows(q.proof), [
      [s, 100, s],
      [q.answer.toFixed(2) + "*", regPct, regR / 100],
    ]);
    near(q.pitfalls[0][0], (100 * regR) / (regR + dominant));
    if (regPct === 100) near(q.answer, regR / 100);
    if (k === 3 && regPct !== 100) assert.ok(q.answer > s);
  }
  assert.equal(Math.min(...extremes), 20);
  assert.equal(Math.max(...extremes), 100);
});

test("3.2 枚举十种无序基因型，按可呈现的毛色分别求拷贝上限", () => {
  // 编号越小越显性。以每只兔的可行配对为准，不预设分组权重。
  const pairs = series(4).flatMap((a) =>
    series(4)
      .filter((b) => b >= a)
      .map((b) => [a, b]),
  );
  assert.equal(pairs.length, 10);
  const colors = ["野生型", "青紫蓝", "喜马拉雅", "白化"];
  for (const [[c, h, index], q] of casesFor("C03-U02/x-coat-ceiling")) {
    const target = index + 1;
    const counts = [5, c, h, 10];
    const rabbits = counts.flatMap((n, id) => repeat(n, id));
    const maxima = rabbits.map((color) => {
      const options = pairs.filter((p) => Math.min(...p) === color);
      return Math.max(...options.map((p) => p.filter((v) => v === target).length));
    });
    const copies = maxima.reduce((s, x) => s + x, 0),
      n = rabbits.length;
    result(q, (100 * copies) / (2 * n), "%");
    const groups = [1, 2, 0].map((i) => maxima.filter((m) => m === i).length);
    assert.deepEqual(items(q.figure), [...counts.map((x) => x + " 只"), colors[target]]);
    assert.equal(q.guide[0].answer, groups[0]);
    const point = q.guide[1];
    assert.match(point.options[point.answer], /不能/);
    assert.deepEqual(items(q.stepFigures[0]), groups);
    const arrangement = q.stepFigures[1].rows;
    assert.deepEqual(
      arrangement.map(([label]) => Number(label.match(/\d+/)[0])),
      groups,
    );
    const groupCaps = [1, 2, 0];
    for (const [i, [, row]] of arrangement.entries()) {
      const shown = row.slice(0, 2).filter((name) => name === colors[target]).length;
      assert.equal(shown, groupCaps[i]);
      assert.equal(parseFloat(row[2]), shown);
    }
    assert.ok(q.steps[0].includes(2 * n + " 份"));
    assert.ok(q.steps[1].includes(colors[target]));
    assert.deepEqual(rows(q.proof), [
      [groups[0], 1, groups[0]],
      [groups[1], 2, 2 * groups[1]],
      [groups[2], 0, 0],
      [n, "—", copies + "*"],
    ]);
    assert.ok(q.proof.title.includes(copies + "/" + 2 * n));
    assert.ok(q.proof.title.includes(q.answer.toFixed(2) + "%"));
    near(q.pitfalls[0][0], (100 * counts[target]) / n);
    near(q.pitfalls[1][0], 2 * q.answer);
    assert.ok(q.answer > q.pitfalls[0][0]);
  }
});

test("3.5 按个体编号配对，覆盖等外显率、无人新增和全部新增", () => {
  const sameRates = new Set(),
    endpoints = new Set();
  for (const [[early, late, both], q] of casesFor("C03-U05/x-new-spots")) {
    const before = new Set(series(early));
    const after = new Set([...series(both), ...series(late - both).map((i) => early + i)]);
    const transitions = series(100).map((i) => Number(before.has(i)) * 2 + Number(after.has(i)));
    const [neither, appeared, lost, stayed] = series(4).map(
      (code) => transitions.filter((x) => x === code).length,
    );
    const base = neither + appeared;
    assert.equal(stayed + appeared, late);
    assert.equal(stayed, both);
    result(q, (100 * appeared) / base, "%");
    endpoints.add(q.answer);
    if (early === 40 && late === 40) sameRates.add(q.answer);
    assert.deepEqual(items(q.figure).map(parseFloat), [100, early, late, both]);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [base, lost],
    );
    assert.deepEqual(items(q.stepFigures[0]), [early, base]);
    assert.deepEqual(rows(q.stepFigures[1]), [
      [stayed, lost, early],
      [stayed, appeared + "*", late],
    ]);
    assert.ok(q.steps[0].includes("＝ " + base + " 只"));
    assert.ok(q.steps[1].includes("＝ " + appeared + " 只"));
    assert.deepEqual(rows(q.proof), [
      [stayed, lost, early],
      [appeared + "*", neither, base + "*"],
      [late, neither + lost, 100],
    ]);
    assert.ok(q.proof.title.includes(q.answer.toFixed(2) + "%"));
    if (appeared) assert.equal(q.pitfalls[0][0], appeared);
    if (early === late && early === both) assert.equal(q.answer, 0);
    if (!neither) assert.equal(q.answer, 100);
  }
  assert.equal(sameRates.size, 5);
  assert.ok(endpoints.has(0) && endpoints.has(100));
});

test("1.3 从两份来源档案逐条识别重组型，验证按次数排名会出错", () => {
  const cases = casesFor("C01-U03/x-phase-records");
  assert.equal(cases.length, 50);
  const ranksWrong = new Set(),
    rates = [];
  for (const [[source, upper, lower], q] of cases) {
    const [cross, ...labels] = items(q.figure);
    const donors = cross.split(" × ");
    const parental = donors.map((g) => g[0] + g[2]);
    assert.deepEqual(parental, source ? ["Ab", "aB"] : ["AB", "ab"]);
    const types = ["AB", "Ab", "aB", "ab"];
    const counts = labels.map(parseFloat);
    assert.deepEqual(counts, [upper, source ? 17 : 8, lower, source ? 7 : 18]);
    assert.deepEqual(
      q.figure.items.slice(1).map(([tag]) => tag),
      types,
    );
    const cards = types.flatMap((type, i) => repeat(counts[i], type));
    const origin = cards.filter((card) => parental.includes(card));
    const changed = cards.filter((card) => !parental.includes(card));
    const mixed = types.filter((c) => changed.includes(c));
    result(q, (100 * changed.length) / cards.length, "%");
    rates.push(q.answer);
    const [which, howMany] = q.guide;
    assert.equal(
      which.options[which.answer],
      mixed.find((c) => c[0] === "A"),
    );
    assert.equal(howMany.answer, changed.length);
    assert.ok(mixed.every((tag) => howMany.why.includes(tag)));
    assert.ok(q.prompt.includes(counts.join("、")) && q.prompt.includes(cross));
    assert.deepEqual(
      rows(q.stepFigures[0]),
      parental.map((tag, i) => [donors[i], tag + "*", origin.filter((c) => c === tag).length]),
    );
    const cardCount = (tag) => cards.filter((c) => c === tag).length;
    for (const [i, tag] of parental.entries()) {
      assert.deepEqual(rows(q.stepFigures[1])[i], [
        tag + " " + cardCount(tag),
        mixed[i] + " " + cardCount(mixed[i]) + "*",
      ]);
      assert.ok(q.steps[0].includes(tag) && q.steps[0].includes(mixed[i]));
    }
    assert.deepEqual(rows(q.stepFigures[1]).at(-1), [origin.length, changed.length + "*"]);
    assert.ok(q.steps[1].includes("合计 " + cards.length + " 份"));
    assert.deepEqual(items(q.proof), [origin.length, changed.length, cards.length / 2]);
    assert.deepEqual(q.proof.focus, [1]);
    assert.ok(q.steps[2].includes(changed.length + "/" + cards.length));
    near(q.pitfalls[0][0], 100 - q.answer);
    const ordered = counts.slice().sort((x, y) => x - y);
    if (ordered[0] + ordered[1] < changed.length) {
      ranksWrong.add(source);
      near(q.pitfalls.at(-1)[0], (100 * (ordered[0] + ordered[1])) / cards.length);
    } else assert.equal(q.pitfalls.length, 2);
  }
  assert.equal(ranksWrong.size, 2);
  assert.equal(Math.min(...rates), 31.25);
  assert.equal(Math.max(...rates), 48);
});

test("2.3 枚举自交的四种等权来源，逐家核对检出期望和等平均粒数反例", () => {
  const cases = casesFor("C02-U03/x-unequal-families");
  assert.equal(cases.length, 60);
  const outcomes = [..."Aa"].flatMap((a) => [..."Aa"].map((b) => a + b));
  const smooth = outcomes.filter((g) => g.includes("A"));
  const hit = [0];
  let histories = [false];
  for (let j = 1; j <= 8; j++) {
    histories = histories.flatMap((found) => outcomes.map((g) => found || g === "aa"));
    hit[j] = histories.filter(Boolean).length / histories.length;
  }
  function tally(families, grains) {
    // 每组三个等权的亲本来源中，AA 永远不会留下皱粒。
    const origins = repeat(families / smooth.length, smooth).flat();
    const het = origins.filter((p) => p.includes("a")).length;
    const seen = origins.reduce((sum, p) => sum + (p === "AA" ? 0 : hit[grains]), 0);
    return { families, grains, het, seen };
  }
  const sameMean = new Map();
  for (const [[a, m, n], q] of cases) {
    const [first, second] = [tally(a, m), tally(72 - a, n)];
    const expected = first.seen + second.seen;
    result(q, expected, "家");
    assert.ok(expected > 0 && expected < first.het + second.het);
    assert.deepEqual(items(q.figure).slice(1).map(parseFloat), [a, m, second.families, n]);
    assert.equal(q.guide[0].answer, first.het);
    near(q.guide[1].answer, 100 * (1 - hit[m]));
    assert.equal(q.guide[1].unit, "%");
    for (const [i, { families, grains, het, seen }] of [first, second].entries()) {
      assert.deepEqual(rows(q.stepFigures[0])[i], [families, families - het, het + "*"]);
      const detail = rows(q.stepFigures[1])[i];
      assert.ok(q.prompt.includes(families + " 家，每家记 " + grains + " 粒"));
      assert.equal(detail[0], grains);
      assert.equal(detail[2], (100 * hit[grains]).toFixed(2) + "%*");
      assert.ok(q.steps[1].includes(detail[1]));
      assert.ok(q.steps[2].includes(het + " × [1 − " + detail[1] + "]"));
      assert.deepEqual(rows(q.proof)[i], [families, het, seen.toFixed(3)]);
    }
    assert.deepEqual(rows(q.proof)[2], [72, first.het + second.het, expected.toFixed(2) + "*"]);
    near(q.pitfalls[0][0], first.het + second.het);
    assert.ok(q.pitfalls[1][0] > expected);
    near(q.pitfalls[2][0], first.families * hit[m] + second.families * hit[n]);
    if (a === 36 && m + n === 8) {
      sameMean.set(m, q.answer);
      near(q.pitfalls[1][0], (first.het + second.het) * hit[4]);
    }
  }
  assert.equal(sameMean.size, 3);
  assert.ok(sameMean.get(1) < sameMean.get(2) && sameMean.get(2) < sameMean.get(3));
});

test("3.2 枚举两个位点的双亲与传递路径，按双亲基因型去重", () => {
  const cases = casesFor("C03-U02/x-parent-candidates");
  assert.equal(cases.length, 16);
  const pairs = (s) => [...s].flatMap((x, i) => [...s.slice(i)].map((y) => x + y));
  const abo = (g) => [..."AB"].filter((s) => g.includes(s)).join("") || "O";
  const rh = (g) => (g.includes("D") ? "阳性" : "阴性");
  const adults = pairs("ABi").flatMap((x) => pairs("Dd").map((y) => [x, y]));
  const pass = (p, q) => [...p].flatMap((a) => [...q].map((b) => a + b));
  const kept = (list, i) => [...new Set(list.map((pair) => pair[i]))];
  let unchanged = false,
    unique = false;
  for (const [[other, group, negative], q] of cases) {
    const offspring = ["A", "B", "AB", "O"][group],
      sign = negative ? "阴性" : "阳性";
    const phenotypeB = other ? "阴性" : "阳性";
    const left = adults.filter(([g, h]) => abo(g) === "A" && rh(h) === "阳性");
    const right = adults.filter(([g, h]) => abo(g) === "B" && rh(h) === phenotypeB);
    const prior = left.flatMap(([a, b]) => right.map(([c, d]) => [a, c, b, d]));
    const compatible = [];
    for (const [a, c, b, d] of prior) {
      const routes = pass(a, c).flatMap((x) => pass(b, d).map((y) => [abo(x), rh(y)]));
      assert.equal(routes.length, 16);
      if (routes.some(([blood, r]) => blood === offspring && r === sign)) compatible.push([a, c, b, d]);
    }
    assert.ok(compatible.length);
    result(q, compatible.length, "种");
    const [a, b, d, e] = series(4).map((i) => kept(compatible, i));
    const combinations = (pool, i) => new Set(pool.map((r) => r[i] + "/" + r[i + 1])).size;
    const beforeD = combinations(prior, 2);
    assert.ok(items(q.figure)[1].endsWith(phenotypeB));
    assert.ok(items(q.figure)[2].startsWith(offspring + " 型") && items(q.figure)[2].endsWith(sign));
    const [canAA, before] = q.guide;
    assert.equal(!canAA.options[canAA.answer].includes("不"), a.includes("AA"));
    assert.ok(q.prompt.includes(offspring + " 型 D " + sign));
    assert.ok(q.proof.title.includes(offspring + " 型 D " + sign));
    assert.equal(before.answer, beforeD);
    for (const [i, allowed] of [a, b].entries()) {
      const [given, genotypes, count] = rows(q.stepFigures[0])[i];
      assert.deepEqual(genotypes.slice(0, -1).split("、"), allowed);
      assert.equal(count, allowed.length);
      assert.ok(allowed.every((g) => g.includes(given)));
      const mate = compatible[0][1 - i];
      const transmitted = [
        ...new Set([...allowed[0]].filter((x) => [...mate].some((y) => abo(x + y) === offspring))),
      ];
      assert.deepEqual(transmitted, [given]);
    }
    for (const [i, allowed] of [d, e].entries()) {
      const [old, remaining, count] = rows(q.stepFigures[1])[i];
      assert.deepEqual(old.split("、"), kept(prior, i + 2));
      assert.deepEqual(remaining.slice(0, -1).split("、"), allowed);
      assert.equal(count, allowed.length);
    }
    const abos = combinations(compatible, 0),
      ds = combinations(compatible, 2);
    assert.ok(q.steps[0].includes("＝ " + abos + " 种"));
    assert.ok(q.steps[1].includes("＝ " + ds + " 种"));
    assert.deepEqual(rows(q.proof), [
      [combinations(prior, 0), abos],
      [beforeD, ds],
      [prior.length, compatible.length + "*"],
    ]);
    if (compatible.length < prior.length) assert.ok(q.pitfalls.some(([v]) => v === prior.length));
    if (offspring === "O" && negative) {
      assert.equal(q.answer, 1);
      unique = true;
    }
    if (offspring === "AB" && !negative) {
      assert.equal(q.answer, prior.length);
      unchanged = true;
    }
  }
  assert.ok(unique && unchanged);
});

test("2.5 枚举配子配对，按两条入选规则逐株筛选并核对交集", () => {
  const topic = inheritReview.find((t) => t.key === "C02-U05/x-overlap-cases");
  const cases = casesFor(topic.key);
  assert.equal(cases.length, 32);
  const gametes = ["AB", "Ab", "aB", "ab"];
  const cells = gametes.flatMap((x) => gametes.map((y) => [x[0] + y[0], x[1] + y[1]]));
  const answers = [];
  for (const [[leaf, rule, n], q] of cases) {
    const leafName = topic.axes[0].labels[leaf],
      ruleName = topic.axes[1].labels[rule];
    const exact = ruleName === "恰好一项";
    const draws = cells.map(([a, b]) => ({
      flower: a.includes("A"),
      leaf: b.includes("B") === (leafName === "有斑"),
      row: [...a].filter((x) => x === "a").length,
      col: [...b].filter((x) => x === "b").length,
    }));
    assert.equal(n % draws.length, 0);
    const plants = draws.flatMap((x) => repeat(n / draws.length, x));
    const purple = plants.filter((x) => x.flower).length;
    const matching = plants.filter((x) => x.leaf).length;
    const union = plants.filter((x) => x.flower || x.leaf).length;
    const single = plants.filter((x) => x.flower !== x.leaf).length;
    const both = plants.filter((x) => x.flower && x.leaf).length;
    const onlyA = plants.filter((x) => x.flower && !x.leaf).length;
    const onlyB = plants.filter((x) => !x.flower && x.leaf).length;
    const neither = plants.filter((x) => !(x.flower || x.leaf)).length;
    result(q, exact ? single : union, "株");
    answers.push(q.answer);
    assert.equal(items(q.figure)[1], n + " 株");
    assert.ok(items(q.figure)[3].includes(leafName) && q.prompt.includes("叶片" + leafName));
    assert.equal(items(q.figure)[4], ruleName);
    assert.ok(q.prompt.includes(ruleName));
    assert.deepEqual(
      q.guide.map((g) => [g.answer, g.unit]),
      [
        [matching, "株"],
        [draws.filter((x) => x.flower && x.leaf).length, "格"],
      ],
    );
    assert.deepEqual(items(q.stepFigures[0]), [purple, matching]);
    const grid = rows(q.stepFigures[1]);
    assert.equal(grid.length, 3);
    for (const i of series(3))
      for (const j of series(3)) {
        const group = plants.filter((x) => x.row === i && x.col === j);
        assert.ok(group.length);
        assert.equal(grid[i][j], group.every((x) => x.flower && x.leaf) ? group.length + "*" : group.length);
      }
    assert.ok(q.steps[0].includes(purple + " 株") && q.steps[0].includes(matching + " 株"));
    assert.ok(q.steps[1].includes(both + " 株"));
    assert.ok(q.steps[2].includes(ruleName));
    assert.deepEqual(rows(q.proof), [
      [onlyA, onlyA, onlyA],
      [onlyB, onlyB, onlyB],
      [both, both + "*", "0*"],
      [neither, 0, 0],
      [n, exact ? union : union + "*", exact ? single + "*" : single],
    ]);
    const other = topic.solve([leaf, 1 - rule, n]);
    assert.equal(Math.abs(q.answer - other.answer), both);
    assert.deepEqual(
      q.pitfalls.map(([v]) => v),
      [purple + matching, other.answer, both],
    );
    if (leafName === "无斑") assert.equal(purple + matching, n);
    else assert.ok(purple + matching > n);
  }
  assert.deepEqual([Math.min(...answers), Math.max(...answers)], [18, 150]);
});

test("2.5 逐对合并配子，按同一表型归组，独立数出合并后少了多少类", () => {
  const topic = inheritReview.find((t) => t.key === "C02-U05/x-visible-types");
  const cases = casesFor(topic.key);
  assert.equal(cases.length, 12);
  const answers = [];
  for (const [[index, h], q] of cases) {
    const size = parseInt(topic.axes[0].labels[index], 10);
    let gametes = [""];
    while (gametes.length < size) gametes = gametes.flatMap((s) => [s + "0", s + "1"]);
    assert.equal(gametes.length, size);
    const m = gametes[0].length;
    assert.ok(h >= 1 && h < m);
    // 每一位记录两份配子中标记为 1 的等位基因份数，前 h 位的三种状态都能区分。
    const genotypes = new Set(),
      groups = new Map();
    for (const a of gametes)
      for (const b of gametes) {
        const genotype = [...a].map((x, i) => Number(x) + Number(b[i])).join("");
        const phenotype = genotype.slice(0, h) + genotype.slice(h).replaceAll("2", "1");
        genotypes.add(genotype);
        if (!groups.has(phenotype)) groups.set(phenotype, new Set());
        groups.get(phenotype).add(genotype);
      }
    const lost = [...groups.values()].reduce((sum, set) => sum + set.size - 1, 0);
    const intermediate = new Set([...groups.keys()].map((s) => s.slice(0, h))).size;
    const dominant = new Set([...groups.keys()].map((s) => s.slice(h))).size;
    result(q, lost, "种");
    answers.push(q.answer);
    assert.ok(q.prompt.includes(size + " 种配子") && q.prompt.includes(h + " 个位点"));
    assert.equal(parseInt(items(q.figure)[1], 10), size);
    assert.equal(parseInt(items(q.figure)[2], 10), h);
    assert.deepEqual(
      q.guide.map((g) => [g.answer, g.unit]),
      [
        [m, "个"],
        [dominant, "种"],
      ],
    );
    assert.deepEqual(items(q.stepFigures[0]).map(parseFloat), [size, m, m - h]);
    assert.deepEqual(
      items(q.stepFigures[1]),
      ["2", "1", "0"].map((first) => [...genotypes].filter((g) => g[0] === first).length),
    );
    assert.deepEqual(rows(q.stepFigures[2]), [
      [m - h, 2, dominant + "*"],
      [h, 3, intermediate + "*"],
      [m, "—", groups.size + "*"],
    ]);
    assert.deepEqual(items(q.proof), [size, genotypes.size, groups.size]);
    assert.ok(q.steps[0].includes(m + " 个位点"));
    assert.ok(q.steps[1].includes(genotypes.size + " 种"));
    assert.ok(q.steps[2].includes(groups.size + " 种表型"));
    assert.ok(q.proof.title.includes(lost + " 种"));
    const allDominant = new Set([...genotypes].map((s) => s.replaceAll("2", "1"))).size;
    assert.deepEqual(
      q.pitfalls.map(([v]) => v),
      [groups.size, genotypes.size - allDominant, gametes.length * gametes.length - groups.size],
    );
    if (h > 1) {
      const fewer = topic.solve([index, h - 1]);
      assert.equal(items(fewer.proof)[1], genotypes.size);
      assert.ok(fewer.answer > lost);
    }
  }
  assert.deepEqual([Math.min(...answers), Math.max(...answers)], [27, 1995]);
});
