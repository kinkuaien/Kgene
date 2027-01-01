import test from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { traitsReview } from "../app/explore-review-traits.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";
import { grade } from "../app/grading.ts";
import { verifyFrame } from "./frame.mjs";

const topics = new Map(traitsReview.map((t) => [t.key, t]));
const indices = (n) => Array.from({ length: n }, (_, i) => i);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const numbers = (s) => (s.replaceAll("−", "-").match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const items = (f) => f.items.map(([, v]) => Number.parseFloat(v));
const cells = (f) => f.rows.map(([, vs]) => vs.map((v) => Number.parseFloat(v)));
const pointValues = (q) => q.guide.map((p) => p.answer);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} ≠ ${expected}`);
const includesValue = (xs, x) => xs.some((y) => Math.abs(y - x) < 1e-10);
const round2 = (x) => Math.round(x * 100) / 100;

function checkQuestion(q, settings, digits) {
  const key = settings.join(",");
  assert.ok(q.steps.length === 3 || q.steps.length === 4, key);
  assert.equal(q.stepFigures.length, q.steps.length);
  assert.deepEqual(q.stepFigures.at(-1), q.proof);
  assert.notDeepEqual(q.figure, q.proof);
  assert.ok(q.figure.items.length > 1);
  for (const f of [q.figure, ...q.stepFigures]) verifyFrame(f, key);
  JSON.stringify(q, (_field, value) => {
    if (typeof value === "number") assert.ok(Number.isFinite(value));
    if (typeof value === "string")
      assert.doesNotMatch(value, /NaN|Infinity|undefined|\$\{|\d+\.\d{10,}|[；：;]/);
    return value;
  });
  assert.equal(q.tolerance, digits ? 0.0050000001 : 0);
  const accepted = (text) => grade({ ...q, kind: "number" }, text);
  const shown = q.answer.toFixed(digits);
  assert.ok(accepted(shown));
  for (const direction of [-1, 1]) {
    assert.ok(!accepted((+shown + direction * 10 ** -digits).toFixed(digits)), key);
  }
  assert.ok(!accepted("") && !accepted("1/0"));
  assert.ok(q.guide.length > 0 && q.guide.length <= 2);
  for (const p of q.guide) {
    assert.ok(p.ask && p.why && p.hint && p.ask !== q.prompt);
    assert.ok(p.rows.length && p.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
    assert.equal(new Set(p.rows).size, p.rows.length);
    assert.equal(p.kind, "number");
    const label = p.answer.toFixed(p.digits);
    assert.ok(checkPoint(p, label));
    for (const direction of [-1, 1])
      assert.ok(!checkPoint(p, (+label + direction * 10 ** -p.digits).toFixed(p.digits)));
  }
  assert.ok(q.hint && q.pitfalls.length);
  assert.equal(new Set(q.pitfalls.map(([x]) => x.toFixed(digits))).size, q.pitfalls.length);
  for (const [v, advice] of q.pitfalls) {
    assert.ok(advice.length > 6);
    assert.ok(!accepted(String(v)) && !accepted(v.toFixed(digits)), key + " 错因提示误中正确答案");
  }
}

test("两章各四题，同节专题按完整键区分，图表公式与控件可独立使用", () => {
  assert.equal(traitsReview.length, 8);
  assert.equal(topics.size, traitsReview.length);
  assert.equal(new Set(traitsReview.map((t) => t.title)).size, traitsReview.length);
  assert.deepEqual([...topics.keys()].map((key) => key.split("/")[0]).sort(), [
    "C14-U03",
    "C14-U05",
    "C14-U05",
    "C14-U08",
    "C15-U01",
    "C15-U03",
    "C15-U06",
    "C15-U08",
  ]);
  for (const t of traitsReview) {
    assert.match(t.key, /^C1[45]-U0\d\/x-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(t.kind, "numeric");
    assert.ok(t.refs.slides.length && t.refs.zh.length);
    assert.ok(t.intro && t.title && t.boundary && t.task && t.metric);
    katex.renderToString(t.formula, { throwOnError: true, strict: "error", trust: false });
    assert.ok(t.axes.length === 2 || t.axes.length === 3);
    assert.ok(validSettings(t, defaults(t)));
    assert.ok(t.axes.every((a) => axisCount(a) >= 2 && axisCount(a) <= 31));
  }
});

function cases(id, count, digits, check) {
  test(id + " 穷举 " + count + " 组，按题面复算并检查每一步", () => {
    const topic = topics.get(id);
    const configs = topic.axes.reduce(
      (xs, axis) => xs.flatMap((x) => indices(axisCount(axis)).map((j) => [...x, axisValue(axis, j)])),
      [[]],
    );
    assert.equal(configs.length, count);
    assert.ok(count >= 12 && count <= 600);
    const prompts = new Set(),
      figures = new Set(),
      results = new Set();
    for (const x of configs) {
      assert.ok(validSettings(topic, x));
      const q = topic.solve(Object.freeze(x));
      assert.deepEqual(q, topic.solve([...x]));
      prompts.add(q.prompt);
      figures.add(JSON.stringify(q.figure.items));
      results.add(q.answer.toFixed(digits));
      checkQuestion(q, x, digits);
      check(q, numbers(q.prompt), x);
    }
    assert.equal(prompts.size, count);
    assert.equal(figures.size, count);
    assert.ok(results.size >= 2);
    for (const [i, axis] of topic.axes.entries()) {
      const outcomes = indices(axisCount(axis)).map((j) => {
        const x = defaults(topic);
        x[i] = axisValue(axis, j);
        return topic.solve(x).answer;
      });
      assert.ok(new Set(outcomes).size > 1, axis.label);
    }
  });
}

cases("C14-U05/x-twin-denominators", 336, 2, (q, [n, empty, people], x) => {
  assert.deepEqual([n, empty, people], x);
  assert.deepEqual(items(q.figure), x);
  // Enumerate all possible rosters, then count eligible individuals, not pairs.
  const rosters = indices(n + 1)
    .map((both) => {
      const single = n - empty - both;
      return { both, single };
    })
    .filter((r) => r.single >= 0 && 2 * r.both + r.single === people);
  assert.equal(rosters.length, 1);
  const [{ both, single }] = rosters;
  const roster = [
    ...Array(both).fill([true, true]),
    ...Array(single).fill([true, false]),
    ...Array(empty).fill([false, false]),
  ];
  const pool = roster.flatMap((pair) => pair.flatMap((marked, i) => (marked ? [pair[1 - i]] : [])));
  const matching = pool.filter(Boolean).length;
  const eligible = roster.filter((pair) => pair.some(Boolean)).length;
  const byPair = (100 * both) / eligible;
  assert.equal(q.unit, "%");
  assert.match(q.prompt, /百分号前/);
  close(q.answer, (100 * matching) / pool.length);
  assert.deepEqual(pointValues(q), [eligible, both]);
  const [selection, distribution, branches] = q.stepFigures;
  assert.deepEqual(items(selection), [eligible, empty]);
  assert.deepEqual(cells(distribution), [
    [both, matching],
    [single, single],
    [eligible, people],
  ]);
  assert.deepEqual(
    branches.rows.map((row) => numbers(row[2])[0]),
    [matching, single],
  );
  assert.deepEqual(cells(q.proof), [
    [both, eligible, round2(byPair)],
    [matching, people, round2(q.answer)],
  ]);
  assert.equal(q.answer > byPair, Boolean(both && single));
  assert.ok(q.steps.at(-1).includes(q.answer.toFixed(2) + "%"));
  if (both && single)
    assert.ok(
      includesValue(
        q.pitfalls.map(([v]) => v),
        byPair,
      ),
    );
});

cases("C14-U08/x-score-calibration", 221, 2, (q, [n, p, observed, m, r, other], x) => {
  assert.deepEqual(x, [observed, other]);
  assert.deepEqual(
    q.figure.items.flatMap(([, s]) => numbers(s)),
    [n, p, observed, m, r, other],
  );
  // Independently use weighted, within-group percentage-point gaps.
  const rates = [(observed * 100) / n, (other * 100) / m];
  const gaps = [rates[0] - p, rates[1] - r];
  const expected = (n * Math.abs(gaps[0]) + m * Math.abs(gaps[1])) / (n + m);
  const aggregate = Math.abs(n * gaps[0] + m * gaps[1]) / (n + m);
  const predicted = [(n * p) / 100, (m * r) / 100];
  assert.equal(q.unit, "个百分点");
  close(q.answer, expected);
  assert.deepEqual(pointValues(q), [rates[1], other - predicted[1]]);
  const [comparison, signed, absolute] = q.stepFigures;
  assert.deepEqual(items(comparison), [p, rates[0], r, rates[1]]);
  const deltas = [observed - predicted[0], other - predicted[1]];
  assert.deepEqual(cells(signed), [
    [observed, predicted[0], deltas[0]],
    [other, predicted[1], deltas[1]],
    [observed + other, sum(predicted), sum(deltas)],
  ]);
  const abs = deltas.map(Math.abs);
  assert.deepEqual(items(absolute), [...abs, sum(abs)]);
  assert.deepEqual(cells(q.proof), [
    [sum(abs), expected],
    [Math.abs(sum(deltas)), aggregate],
  ]);
  assert.equal(expected > aggregate, gaps[0] * gaps[1] < 0);
  assert.equal(q.steps.at(-1).includes("相互抵消"), expected > aggregate);
  const unweighted = sum(gaps.map(Math.abs)) / gaps.length;
  const mistakes = q.pitfalls.map(([v]) => v);
  for (const wrong of [aggregate, unweighted]) {
    assert.equal(includesValue(mistakes, wrong), wrong !== expected);
  }
  if (aggregate === unweighted && aggregate !== expected) {
    // One wrong number can come from either pooling first or ignoring group size.
    const hints = q.pitfalls.filter(([v]) => v === aggregate);
    assert.equal(hints.length, 1);
    assert.match(hints[0][1], /绝对值/);
    assert.match(hints[0][1], /人数|权重/);
  }
});

// For each possible total, keep the fewest non-2:2 rows among every way of
// appending a tetrad. This does not depend on the ceiling formula in the model.
function minExceptions(n, target) {
  let costs = [0];
  for (let group = 0; group < n; group++) {
    const next = Array(costs.length + 4).fill(Infinity);
    for (const [previous, cost] of costs.entries())
      for (const added of [0, 1, 2, 3, 4]) {
        next[previous + added] = Math.min(next[previous + added], cost + Number(added !== 2));
      }
    costs = next;
  }
  return costs[target];
}

cases("C15-U03/x-tetrad-bound", 126, 0, (q, [n, dark, light, lo, hi], x) => {
  assert.deepEqual(x, [n, dark]);
  assert.deepEqual([lo, hi], [0, 4]);
  assert.deepEqual(numbers(q.figure.title), [n, 4]);
  assert.deepEqual(items(q.figure), [dark, light]);
  assert.equal(dark + light, n * 4);
  assert.equal(q.unit, "组");
  assert.equal(q.answer, minExceptions(n, dark));
  const [baseline, remainder, arrangement] = q.stepFigures;
  const allHalf = (4 * n) / 2;
  assert.deepEqual(pointValues(q), [allHalf, dark - allHalf]);
  assert.deepEqual(items(baseline), [allHalf, dark]);
  const [distance, full, odd] = items(remainder);
  assert.equal(distance, Math.abs(dark - allHalf));
  assert.equal(2 * full + odd, distance);
  assert.ok([0, 1].includes(odd));
  const layout = arrangement.rows.flatMap(([label, row]) => {
    const [per, repeats] = numbers(label);
    assert.ok(repeats >= 1);
    assert.equal(row.length, 4);
    const shaded = row.filter((cell) => cell.startsWith("深")).length;
    assert.equal(per, shaded);
    assert.equal(row.filter((cell) => cell.endsWith("*")).length, Math.abs(shaded - 2));
    return Array(repeats).fill(shaded);
  });
  assert.equal(layout.length, n);
  assert.equal(sum(layout), dark);
  const exceptional = layout.filter((count) => count !== 2);
  assert.equal(exceptional.length, q.answer);
  const regular = n - exceptional.length;
  assert.deepEqual(cells(q.proof), [
    [regular, regular * 2],
    [exceptional.length, sum(exceptional)],
    [n, dark],
  ]);
  assert.equal(q.steps.at(-1).includes("一组全深"), q.answer === 0);
  if (odd) assert.ok(q.pitfalls.some(([v]) => v === full));
});

cases("C15-U08/x-new-transcripts", 180, 0, (q, [m, z, mLoss, zLoss, end], x) => {
  assert.deepEqual(x, [mLoss, zLoss, end]);
  assert.deepEqual(items(q.figure), [m, z, mLoss, zLoss, end]);
  // Net change plus the number of old records lost equals new survivors.
  const lostM = (mLoss * m) / 100,
    lostZ = (zLoss * z) / 100;
  const change = end - (m + z);
  const expected = change + lostM + lostZ;
  assert.equal(q.unit, "份");
  assert.equal(q.answer, expected);
  assert.ok(expected >= 0 && expected <= end);
  assert.deepEqual(pointValues(q), [m - lostM, m + z - lostM - lostZ]);
  const [percentages, counts] = q.stepFigures;
  assert.deepEqual(cells(percentages), [
    [mLoss, 100 - mLoss],
    [zLoss, 100 - zLoss],
  ]);
  assert.deepEqual(cells(counts), [
    [m, lostM, m - lostM],
    [z, lostZ, z - lostZ],
    [m + z, lostM + lostZ, end - expected],
  ]);
  assert.deepEqual(items(q.proof), [m - lostM, z - lostZ, expected]);
  assert.equal(sum(items(q.proof)), end);
  assert.equal(q.steps.at(-1).includes("不能排除"), expected === 0);
  assert.ok(q.pitfalls.some(([v]) => v === change));
  if (lostZ < z) assert.ok(q.pitfalls.some(([v]) => v === expected + z - lostZ));
});

test("关键反例与端点可直接用控件复现", () => {
  const answer = (key, ...settings) => {
    const t = topics.get(key);
    assert.ok(validSettings(t, settings));
    return t.solve(settings).answer;
  };
  assert.equal(answer("C14-U05/x-twin-denominators", 31, 2, 29), 0);
  assert.equal(answer("C14-U05/x-twin-denominators", 26, 5, 42), 100);
  assert.equal(answer("C14-U08/x-score-calibration", 10, 90), 0);
  assert.equal(answer("C14-U08/x-score-calibration", 16, 84), 3);
  assert.equal(answer("C14-U08/x-score-calibration", 4, 84), 3);
  assert.equal(answer("C14-U08/x-score-calibration", 12, 72), 5);
  assert.deepEqual(
    [16, 17, 18, 19].map((d) => answer("C15-U03/x-tetrad-bound", 8, d)),
    [0, 1, 1, 2],
  );
  assert.equal(answer("C15-U03/x-tetrad-bound", 5, 0), 5);
  assert.equal(answer("C15-U03/x-tetrad-bound", 5, 20), 5);
  assert.equal(answer("C15-U08/x-new-transcripts", 25, 0, 80), 0);
  assert.equal(answer("C15-U08/x-new-transcripts", 50, 25, 80), 25);
  assert.equal(answer("C15-U08/x-new-transcripts", 100, 100, 120), 120);
});

const holzinger = "C14-U05/x-twin-holzinger";
const eggMatches = "C15-U01/x-egg-matches";

cases(holzinger, 364, 2, (q, [mz, m, dz, d], x) => {
  assert.deepEqual(x, [mz, m, d]);
  assert.deepEqual(items(q.figure), [mz, m, dz, d]);
  assert.ok(mz < dz && m <= mz && d < dz);
  // Independent calculation from discordance: how much of the DZ discordance
  // has disappeared in MZ? Use cross-products to verify the exact proof.
  const singleM = mz - m,
    singleD = dz - d;
  const expected = 100 * (1 - singleM / mz / (singleD / dz));
  assert.equal(q.unit, "%");
  close(q.answer, expected);
  assert.ok(q.answer >= 0 && q.answer <= 100);
  assert.deepEqual(pointValues(q), [(100 * m) / mz, (100 * singleD) / dz]);
  assert.deepEqual(
    q.guide.map((p) => [p.unit, p.rows]),
    [
      ["%", [0, 1]],
      ["%", [2, 3]],
    ],
  );
  const [rates, comparison, scale] = q.stepFigures;
  assert.deepEqual(cells(rates), [
    [mz, m, round2((100 * m) / mz)],
    [dz, d, round2((100 * d) / dz)],
  ]);
  const [whole] = numbers(comparison.title);
  const [scaledM, scaledD] = items(comparison);
  assert.ok(Number.isInteger(whole) && whole > 0);
  assert.equal(scaledM * mz, m * whole);
  assert.equal(scaledD * dz, d * whole);
  const [shared, excess, remainder] = items(scale);
  assert.equal(shared, scaledD);
  assert.equal(shared + excess, scaledM);
  assert.equal(shared + excess + remainder, whole);
  assert.deepEqual(scale.focus, [1, 2]);
  assert.deepEqual(numbers(q.steps[0]), [m, mz, round2((100 * m) / mz), d, dz, (100 * d) / dz]);
  assert.deepEqual(numbers(q.steps[1]), [whole, m, whole / mz, scaledM, d, whole / dz, scaledD, excess]);
  assert.equal(q.steps[1].includes("反而"), m < d && m * dz > d * mz);
  assert.equal(q.steps[1].includes("相等"), m * dz === d * mz);
  assert.deepEqual(numbers(q.steps[2]), [scaledD, whole, whole - scaledD, whole - scaledD, whole, excess]);
  const proof = q.proof.items.map(([, value]) => numbers(value));
  assert.deepEqual(proof[0], [excess, whole]);
  assert.deepEqual(proof[1], [excess + remainder, whole]);
  const [top, bottom = 1] = proof[2];
  assert.ok(bottom > 0);
  assert.equal((bottom - top) * mz * singleD, bottom * dz * singleM);
  assert.deepEqual(proof[3], [round2(expected)]);
  assert.ok(q.steps[3].includes(q.answer.toFixed(2) + "%"));
  assert.equal(q.steps[3].includes("≈"), Math.abs(expected - round2(expected)) > 1e-8);
  const wrong = q.pitfalls.map(([v]) => v);
  assert.ok(includesValue(wrong, (100 * (m - d)) / singleD));
  const difference = 100 * (m / mz - d / dz);
  assert.equal(includesValue(wrong, difference), Math.abs(expected - difference) > 1e-8);
});

test("双生子预设复原课堂分数，另有对数与率次序相反、两率相等及同卵全同现", () => {
  const t = topics.get(holzinger);
  const initial = t.solve(defaults(t));
  assert.deepEqual(items(initial.figure), [15, 10, 40, 2]);
  assert.equal(initial.proof.items[2][1], "37/57");
  close(initial.answer, 3700 / 57);
  assert.equal(initial.answer.toFixed(1), "64.9");
  const reverse = t.solve([30, 9, 10]);
  assert.ok(reverse.answer > 0 && reverse.pitfalls.some(([v]) => v < 0));
  assert.equal(t.solve([30, 9, 12]).answer, 0);
  assert.equal(t.solve([15, 15, 12]).answer, 100);
  assert.equal(t.solve([30, 9, 0]).answer, 30);
  assert.equal(t.solve([20, 10, 10]).answer.toFixed(2), "33.33");
});

cases(eggMatches, 294, 2, (q, [all, same, a, aa, ba], x) => {
  assert.deepEqual(x, [same, aa, ba]);
  assert.deepEqual(items(q.figure), [all, same, a, aa, ba]);
  // Recreate one archive. Split identical parents between A and B to check
  // that neither type contributes to the direction tally.
  const records = indices(all).map((i) => {
    if (i < same) {
      const type = i % 2 ? "A" : "B";
      return [type, type, type];
    }
    if (i < same + a) return ["A", "B", i - same < aa ? "A" : "B"];
    return ["B", "A", i - same - a < ba ? "A" : "B"];
  });
  const usable = records.filter(([egg, sperm]) => egg !== sperm);
  const follows = ([egg, , child]) => egg === child;
  const matched = usable.filter(follows).length;
  const expected = (100 * matched) / usable.length;
  const groups = ["A", "B"].map((type) => usable.filter(([egg]) => egg === type));
  const [first, second] = groups;
  assert.equal(first.length, a);
  assert.ok(first.length > 0 && second.length > 0);
  assert.equal(first.filter(follows).length, aa);
  assert.equal(second.filter(([, , child]) => child === "A").length, ba);
  assert.equal(q.unit, "%");
  close(q.answer, expected);
  assert.deepEqual(pointValues(q), [second.length, second.filter(follows).length]);
  assert.deepEqual(
    q.guide.map((p) => [p.unit, p.rows]),
    [
      ["条", [0, 1, 2]],
      ["条", [0, 1, 2, 4]],
    ],
  );
  const [filter, split, matrix] = q.stepFigures;
  assert.deepEqual(items(filter), [same, usable.length]);
  assert.deepEqual(
    items(split),
    groups.map((g) => g.length),
  );
  assert.deepEqual(
    cells(matrix),
    groups.map((g) => [
      g.filter(([, , c]) => c === "A").length,
      g.filter(([, , c]) => c === "B").length,
      g.length,
    ]),
  );
  assert.deepEqual(
    matrix.rows.map(([, vs]) => vs.map((v) => String(v).endsWith("*"))),
    [
      [true, false, false],
      [false, true, false],
    ],
  );
  assert.deepEqual(
    cells(q.proof),
    [...groups, usable].map((g) => [
      g.filter(follows).length,
      g.length,
      round2((100 * g.filter(follows).length) / g.length),
    ]),
  );
  assert.deepEqual(numbers(q.steps[0]), [same, all, same, usable.length]);
  assert.deepEqual(numbers(q.steps[1]), [a, usable.length, a, second.length]);
  assert.deepEqual(numbers(q.steps[2]), [aa, ba, second.length, ba, second.filter(follows).length]);
  assert.deepEqual(numbers(q.steps[3]), [
    aa,
    second.filter(follows).length,
    matched,
    matched,
    usable.length,
    round2(expected),
  ]);
  assert.equal(q.steps[3].includes("加权"), first.length !== second.length);
  assert.equal(q.steps[3].includes("≈"), Math.abs(expected - round2(expected)) > 1e-8);
  const mistakes = [
    (100 * matched) / records.length,
    (100 * records.filter(follows).length) / records.length,
    (100 * usable.filter(([, , child]) => child === "A").length) / usable.length,
  ].filter((v) => v !== expected);
  assert.deepEqual(new Set(q.pitfalls.map(([v]) => v)), new Set(mistakes));
  for (const [value, hint] of q.pitfalls) {
    if (mistakes.filter((v) => v === value).length > 1) {
      assert.match(hint, /同型/);
      assert.match(hint, /乙供卵/);
    }
  }
});

test("可判记录可全随卵或全随供精方，乙供卵时增加甲型子代使随卵比例下降", () => {
  const t = topics.get(eggMatches);
  const result = (...settings) => {
    assert.ok(validSettings(t, settings));
    return t.solve(settings).answer;
  };
  assert.equal(result(24, 0, 24), 0);
  assert.equal(result(24, 24, 0), 100);
  assert.equal(result(24, 4, 4), 50);
  assert.ok(result(4, 4, 4) > 50);
  const preset = defaults(t);
  close(result(...preset), (100 * 52) / 60);
  assert.ok(result(12, 20, 8) < result(...preset));
  assert.ok(result(12, 24, 4) > result(...preset));
});

const gapKey = "C14-U03/x-interaction-gap";
const samplingKey = "C15-U06/x-without-replacement";

test("两道补题沿用旧题次序，关联反应规范、有限取样和阈值段", () => {
  assert.deepEqual(
    traitsReview.map((t) => t.key),
    [
      "C14-U05/x-twin-denominators",
      "C14-U08/x-score-calibration",
      "C15-U03/x-tetrad-bound",
      "C15-U08/x-new-transcripts",
      holzinger,
      eggMatches,
      gapKey,
      samplingKey,
    ],
  );
  assert.deepEqual(topics.get(gapKey).refs.slides, [19]);
  assert.deepEqual(topics.get(samplingKey).refs.slides, [37, 38, 39]);
});

cases(gapKey, 168, 0, (q, [aLow, aHigh, bLow, bHigh], x) => {
  assert.deepEqual(x, [aHigh, bLow, bHigh]);
  assert.equal(q.unit, "吨/公顷");
  assert.equal(q.figure.unit, q.unit);
  assert.deepEqual(items(q.figure), [aLow, aHigh, bLow, bHigh]);
  assert.ok(bLow > aLow && items(q.figure).every((v) => v > 0));
  // Compare the lead of B in each environment. How much of that lead did A recover?
  const before = bLow - aLow,
    after = bHigh - aHigh;
  const recovered = before - after;
  assert.equal(q.answer, recovered);
  const [a, b] = pointValues(q);
  assert.equal(aLow + a, aHigh);
  assert.equal(bLow + b, bHigh);
  assert.deepEqual(
    q.guide.map((p) => [p.rows, p.unit, p.digits]),
    [
      [[0, 1], q.unit, 0],
      [[2, 3], q.unit, 0],
    ],
  );
  const [first, paired, difference] = q.stepFigures;
  assert.deepEqual(items(first), [aLow, aHigh, a]);
  assert.deepEqual(cells(paired), [
    [aLow, aHigh, a],
    [bLow, bHigh, b],
  ]);
  assert.deepEqual(items(difference), [a, b, recovered]);
  const proof = cells(q.proof);
  assert.deepEqual(
    proof.slice(0, 2).map((row) => row.slice(0, 2)),
    [
      [aLow, bLow],
      [aHigh, bHigh],
    ],
  );
  for (const row of proof) assert.equal(row[0], row[1] + row[2]);
  for (const i of [0, 1, 2]) assert.equal(proof[1][i], proof[0][i] + proof[2][i]);
  assert.deepEqual(proof[2], [a, b, recovered]);
  assert.ok(q.proof.rows[2][1][2].endsWith("*"));
  assert.deepEqual(numbers(q.steps[0]), [aHigh, aLow, a]);
  assert.deepEqual(numbers(q.steps[1]), [bHigh, bLow, b]);
  assert.deepEqual(numbers(q.steps[2]), [a, b, recovered]);
  const last = q.steps[3];
  assert.deepEqual(numbers(last), [aLow - bLow, aHigh - bHigh, aHigh - bHigh, aLow - bLow, recovered]);
  assert.equal(last.includes("未见互作"), before === after);
  assert.equal(last.includes("排名反转"), after < 0);
  assert.equal(last.includes("并列"), after === 0);
  assert.equal(last.includes("不平行"), after > 0 && before !== after);
  if (recovered) assert.ok(q.steps[2].includes((recovered > 0 ? "甲" : "乙") + "的增量较大"));
  const wrong = q.pitfalls.map(([v]) => v);
  assert.ok(wrong.includes(aHigh - bHigh));
  if (recovered) assert.ok(wrong.includes(-recovered));
  if (b < 0) {
    const signTip = q.pitfalls.find(([v]) => v === a + b);
    assert.ok(signTip);
    assert.match(signTip[1], /负号/);
  }
  if (aHigh - bHigh === -recovered) {
    const tip = q.pitfalls.find(([v]) => v === -recovered)[1];
    assert.match(tip, /高肥/);
    assert.match(tip, /甲.*减乙/);
  }
});

test("同样由乙领先，能区分平行与不交叉的互作，也能判断负增量、并列和反转", () => {
  const topic = topics.get(gapKey);
  const run = (...xs) => {
    assert.ok(validSettings(topic, xs));
    return topic.solve(xs).answer;
  };
  assert.equal(run(...defaults(topic)), 1);
  assert.deepEqual(
    [8, 7, 6, 5].map((v) => run(6, 5, v)),
    [0, 1, 2, 3],
  );
  assert.equal(run(6, 5, 9), -1);
  assert.equal(run(2, 5, 4), 0);
  assert.equal(run(3, 5, 5), 0);
  assert.equal(run(2, 4, 9), -6);
  assert.equal(run(8, 6, 2), 9);
});

// Enumerate every subset of distinct card IDs. Separately count ordered
// samples that allow the same card to recur. Neither uses a binomial formula.
function subsets(cards) {
  return cards.reduce((sets, id) => [...sets, ...sets.map((set) => [...set, id])], [[]]);
}
function repeatProbability(cards, marked, n, threshold) {
  let above = 0,
    all = 0;
  function visit(size, hits) {
    if (size === n) {
      all++;
      if ((100 * hits) / n > threshold) above++;
      return;
    }
    for (const card of cards) visit(size + 1, hits + Number(card < marked));
  }
  visit(0, 0);
  return (100 * above) / all;
}

cases(samplingKey, 27, 2, (q, [total, marked, n, threshold], x) => {
  assert.deepEqual(x, [marked, n, threshold]);
  assert.equal(q.unit, "%");
  assert.match(q.prompt, /不放回/);
  assert.match(q.prompt, /严格超过/);
  assert.deepEqual(items(q.figure), [total, marked, n, threshold]);
  const cards = indices(total);
  const samples = subsets(cards).filter((set) => set.length === n);
  const counts = samples.map((set) => set.filter((id) => id < marked).length);
  const scores = counts.map((k) => (100 * k) / n);
  const frequencies = indices(n + 1).map((k) => counts.filter((v) => v === k).length);
  const hits = scores.filter((v) => v > threshold).length;
  const equal = scores.filter((v) => v === threshold).length;
  const below = scores.filter((v) => v < threshold).length;
  const all = samples.length;
  const asPct = (count) => (100 * count) / all;
  close(q.answer, asPct(hits));
  assert.equal(below + equal + hits, all);
  const minimum = indices(n + 1).find((k) => (100 * k) / n > threshold);
  assert.deepEqual(pointValues(q), [minimum, all]);
  assert.deepEqual(
    q.guide.map((p) => [p.rows, p.unit, p.digits]),
    [
      [[2, 3], "张", 0],
      [[0, 2], "种", 0],
    ],
  );
  const [limit, order, grouped] = q.stepFigures;
  assert.deepEqual(items(limit), [n, threshold, (n * threshold) / 100, minimum]);
  const [ordered, copies, unique] = items(order);
  assert.equal(
    ordered,
    indices(n).reduce((prod, i) => prod * (total - i), 1),
  );
  assert.equal(copies, ordered / samples.length);
  assert.equal(unique, samples.length);
  const markedSets = subsets(cards.filter((id) => id < marked)),
    blankSets = subsets(cards.filter((id) => id >= marked));
  assert.equal(grouped.rows.length, n + 1);
  for (const [k, [label, row]] of grouped.rows.entries()) {
    const [m, u] = numbers(label);
    assert.equal(m, k);
    assert.equal(u, n - k);
    assert.deepEqual(
      row.map((v) => Number.parseFloat(v)),
      [
        markedSets.filter((set) => set.length === m).length,
        blankSets.filter((set) => set.length === u).length,
        frequencies[k],
      ],
    );
    assert.equal(String(row[2]).endsWith("*"), frequencies[k] > 0 && (100 * k) / n > threshold);
  }
  assert.deepEqual(
    cells(q.proof),
    [below, equal, hits, all].map((v) => [v, round2(asPct(v))]),
  );
  assert.deepEqual(numbers(q.steps[0]), [n, n, threshold, (n * threshold) / 100, minimum]);
  assert.deepEqual(numbers(q.steps[1]), [
    ...indices(n).map((i) => total - i),
    ordered,
    n,
    copies,
    ordered,
    copies,
    all,
  ]);
  const feasible = frequencies.findIndex((count, k) => count > 0 && (100 * k) / n > threshold);
  assert.deepEqual(numbers(q.steps[2]).slice(0, 2), [marked, total - marked]);
  if (feasible < 0) assert.match(q.steps[2], /不够|只有/);
  else {
    assert.deepEqual(numbers(q.steps[2]).slice(2, 4), [feasible, n - feasible]);
    assert.equal(numbers(q.steps[2]).at(-1), frequencies[feasible]);
  }
  const included = frequencies.filter((v, k) => v > 0 && (100 * k) / n > threshold);
  const result = numbers(q.steps[3]);
  assert.deepEqual(result.slice(0, included.length), included);
  assert.ok(q.steps[3].includes(hits + "/" + all));
  assert.ok(q.steps[3].includes(q.answer.toFixed(2) + "%"));
  assert.equal(q.steps[3].includes("≈"), Math.abs(asPct(hits) - round2(asPct(hits))) > 1e-8);
  const wrong = q.pitfalls.map(([v]) => v);
  const replacement = repeatProbability(cards, marked, n, threshold);
  assert.equal(includesValue(wrong, replacement), replacement !== q.answer);
  assert.equal(includesValue(wrong, asPct(hits + equal)), equal !== 0);
  if (included.length > 1) assert.ok(includesValue(wrong, asPct(included[0])));
});

test("同样四张取样，不放回与有放回的越阈概率不同，严格不等式排除恰好一半", () => {
  const t = topics.get(samplingKey);
  const initial = t.solve(defaults(t));
  assert.deepEqual(items(initial.figure), [8, 4, 4, 50]);
  assert.deepEqual(
    cells(initial.proof).map((row) => row[0]),
    [17, 36, 17, 70],
  );
  assert.equal(initial.answer.toFixed(2), "24.29");
  assert.ok(initial.pitfalls.some(([v, msg]) => v === 31.25 && msg.includes("放回")));
  assert.ok(initial.pitfalls.some(([v, msg]) => v.toFixed(2) === "75.71" && msg.includes("等于")));
  assert.equal(t.solve([3, 4, 75]).answer, 0);
  assert.equal(t.solve([5, 5, 25]).answer, 100);
  for (const n of [3, 5]) {
    const q = t.solve([4, n, 50]);
    assert.equal(q.answer, 50);
    assert.equal(cells(q.proof)[1][0], 0);
    assert.ok(q.pitfalls.every(([v]) => v !== 50));
  }
});
