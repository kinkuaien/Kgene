import assert from "node:assert/strict";
import { test } from "node:test";
import { chromReview } from "../app/explore-review-chrom.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const states = (topic) =>
  topic.axes.reduce(
    (rows, axis) =>
      rows.flatMap((row) => Array.from({ length: axisCount(axis) }, (_, i) => [...row, axisValue(axis, i)])),
    [[]],
  );
const close = (actual, expected, id) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${id}　${actual} ≠ ${expected}`);
const value = (s) => Number.parseFloat(String(s).replace(/^≈ /, ""));
const values = (frame) => frame.items.map(([, v]) => value(v));
const sum = (xs) => xs.reduce((n, x) => n + x, 0);
function prose(text, id) {
  checkText(text, id);
  assert.doesNotMatch(text, /[;；:：�]|\$\{|\d+\.\d{10,}/, id);
}
function expectAdvice(q, mistake, concept, id) {
  const matched = q.pitfalls.filter(([wrong]) => Math.abs(wrong - mistake) < 1e-9);
  assert.equal(matched.length, 1, id);
  assert.match(matched[0][1], concept, id);
}

function checkFeedback(q, digits, id) {
  const accepted = (input) => grade({ kind: "number", ...q }, input);
  const correct = q.answer.toFixed(digits);
  assert.ok(accepted(correct), id);
  for (const raw of [
    "",
    "1/0",
    "NaN",
    ...[-1, 1].map((d) => (Number(correct) + d * 10 ** -digits).toFixed(digits)),
  ]) {
    assert.ok(!accepted(raw), id + " " + raw);
  }
  assert.ok(q.pitfalls.length > 0, id);
  for (const [wrong, advice] of q.pitfalls) {
    assert.ok(Number.isFinite(wrong) && !accepted(String(wrong)) && !accepted(wrong.toFixed(digits)), id);
    assert.equal(q.pitfalls.filter(([v]) => Math.abs(v - wrong) <= 2 * q.tolerance).length, 1, id);
    prose(advice, id);
  }
  assert.ok(q.guide.length === 1 || q.guide.length === 2, id);
  for (const p of q.guide) {
    [p.ask, p.hint, p.why].forEach((s) => prose(s, id));
    assert.ok(p.rows.length > 0 && new Set(p.rows).size === p.rows.length, id);
    assert.ok(
      p.rows.every((r) => Number.isInteger(r) && r >= 0 && r < q.figure.items.length),
      id,
    );
    assert.ok(!checkPoint(p, ""), id);
    if (p.kind === "number") {
      assert.notEqual(p.unit, q.unit, id);
      const label = p.answer.toFixed(p.digits);
      assert.ok(checkPoint(p, label), id);
      for (const d of [-1, 1])
        assert.ok(!checkPoint(p, (Number(label) + d * 10 ** -p.digits).toFixed(p.digits)), id);
    } else {
      assert.equal(new Set(p.options).size, 2, id);
      assert.ok(checkPoint(p, String(p.answer)) && !checkPoint(p, String(1 - p.answer)), id);
    }
  }
}

test("第 4 至 6 章数值专题的数量和新增顺序正确，默认条件下每个控件都能改变结果", () => {
  assert.deepEqual(
    chromReview.slice(9).map((t) => t.key),
    ["C05-U03/x-third-distance", "C06-U04/x-inverted-centromere"],
  );
  for (const ch of ["C04", "C05", "C06"])
    assert.equal(chromReview.filter((t) => t.key.startsWith(ch + "-")).length, ch === "C04" ? 3 : 4);
  for (const field of ["key", "title"])
    assert.equal(new Set(chromReview.map((t) => t[field])).size, chromReview.length);
  for (const t of chromReview) {
    assert.equal(t.kind, "numeric");
    assert.match(t.key, /^C0[456]-U0[1-7]\/x-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    [t.title, t.intro, t.boundary, t.task, t.metric].forEach((s) => prose(s, t.key));
    assert.ok(t.axes.length === 2 || t.axes.length === 3);
    assert.ok(validSettings(t, defaults(t)));
    for (const [i, a] of t.axes.entries()) {
      const line = trace(t, defaults(t), i);
      assert.equal(line.length, axisCount(a));
      assert.ok(new Set(line.map((p) => p.result)).size > 1, t.key + " " + a.label);
    }
    assert.ok(t.refs.slides.length && (t.refs.en?.length || t.refs.zh?.length));
    for (const pages of Object.values(t.refs)) {
      assert.equal(pages.length, new Set(pages).size);
      assert.ok(pages.every((n) => Number.isSafeInteger(n) && n > 0));
    }
  }
});

function verify(unit, count, unitLabel, limits, oracle) {
  const topic = chromReview.find((t) => t.key === unit);
  test(`${unit}　${topic.title}，逐题核对 ${count} 组条件`, () => {
    const inputs = states(topic),
      prompts = new Set(),
      figures = new Set(),
      answers = [];
    assert.equal(inputs.length, count);
    assert.ok(12 <= count && count <= 600);
    for (const x of inputs) {
      const id = topic.key + " " + x.join(",");
      assert.ok(validSettings(topic, x), id);
      const q = topic.solve(Object.freeze(x));
      assert.deepEqual(q, topic.solve([...x]), id);
      prompts.add(q.prompt);
      figures.add(JSON.stringify(q.figure.items));
      [q.prompt, q.hint, ...q.steps].forEach((s) => prose(s, id));
      assert.equal(q.unit, unitLabel, id);
      assert.ok(q.steps.length >= 3 && q.steps.length <= 4, id);
      assert.equal(q.steps.length, q.stepFigures.length, id);
      for (const frame of [q.figure, ...q.stepFigures]) verifyFrame(frame, id);
      assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
      assert.notDeepEqual(q.figure, q.proof, id);
      const expected = oracle(x, q, id),
        digits = unitLabel === "号" ? 0 : unitLabel === "cM" ? 1 : unitLabel === "无量纲" ? 3 : 2;
      close(q.answer, expected, id);
      answers.push(q.answer);
      assert.ok(q.steps.at(-1).includes(expected.toFixed(digits)), id);
      assert.ok(JSON.stringify(q.proof).includes(expected.toFixed(digits)), id);
      assert.ok(q.prompt.includes(["填整数", "一位小数", "两位小数", "三位小数"][digits]), id);
      assert.ok(q.prompt.includes(unitLabel === "%" ? "百分号" : unitLabel), id);
      checkFeedback(q, digits, id);
    }
    assert.equal(prompts.size, count);
    assert.equal(figures.size, count);
    close(Math.min(...answers), limits[0], unit);
    close(Math.max(...answers), limits[1], unit);
  });
}

verify("C04-U01/x-chromatid-draw", 21, "%", [200 / 31, 50], ([n, mode], q, id) => {
  const deck = [];
  for (let pair = 1; pair <= n; pair++)
    for (const origin of ["母", "父"])
      for (const copy of [1, 2]) {
        deck.push({ pair, origin, copy });
      }
  const first = deck.shift();
  const eligible = deck.filter((card) => {
    if (mode === 2) return card.origin === "父";
    if (mode === 1) return card.origin !== first.origin || card.pair !== first.pair;
    return true;
  });
  const targets = eligible.filter((card) => card.pair === first.pair && card.origin !== first.origin);
  assert.equal(value(q.figure.items[0][1]), n, id);
  assert.equal(q.figure.items[3][1], q.proof.rows[0][0], id);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [deck.length + 1, eligible.length],
    id,
  );
  const [copy, strip] = q.stepFigures;
  assert.equal(value(copy.rows[1][1][2]), deck.length + 1, id);
  assert.equal(
    strip.rows.flatMap(([, cells]) => cells).filter((cell) => cell.endsWith("*")).length,
    targets.length,
    id,
  );
  assert.equal(
    strip.rows[0][1][1] === "姐妹",
    eligible.some((c) => c.pair === 1 && c.origin === "母"),
    id,
  );
  assert.deepEqual(q.proof.rows[0][1].slice(0, 2), [targets.length, eligible.length], id);
  assert.ok(q.steps[1].includes(eligible.length + " 张"), id);
  const fathers = new Set(targets.map((c) => c.origin));
  expectAdvice(q, (100 * fathers.size) / eligible.length, /两条单体/, id);
  return (targets.length / eligible.length) * 100;
});

verify("C04-U06/x-escape-share", 168, "%", [0, 50], ([one, two, total], q, id) => {
  const [zero, n1, n2, active, observed] = values(q.figure);
  assert.deepEqual([n1, n2, active, observed], [one, two, 80, total], id);
  assert.equal(zero + n1 + n2, 20, id);
  const nuclei = [...Array(zero).fill(0), ...Array(n1).fill(1), ...Array(n2).fill(2)];
  const silent = sum(nuclei),
    base = sum(nuclei.map(() => active));
  // 逐核把反推的单条表达量代回总量，避免只检查合计栏。
  const contribution = (active * q.answer) / 100;
  close(sum(nuclei.map((k) => active + k * contribution)), observed, id);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [silent, base],
    id,
  );
  const [copies, sources] = q.stepFigures;
  for (const [k, n] of [zero, n1, n2].entries())
    assert.deepEqual(copies.rows[k][1].map(value), [n, n, n * k], id);
  assert.deepEqual(copies.rows[3][1].map(value), [nuclei.length, nuclei.length, silent], id);
  assert.deepEqual(values(sources), [base, total - base], id);
  assert.deepEqual(values(q.proof).slice(0, 2), [total - base, active * silent], id);
  assert.ok(q.steps[1].includes(observed - base + " 单位"), id);
  if (observed === base) {
    assert.equal(q.answer, 0, id);
    expectAdvice(q, 100, /活跃拷贝/, id);
  } else {
    const positiveNuclei = nuclei.filter((k) => k > 0).length;
    expectAdvice(q, ((observed / active - nuclei.length) / positiveNuclei) * 100, /两个小体/, id);
    if (observed === active * silent)
      expectAdvice(q, (100 * (observed - base)) / (base + observed), /全部 X/, id);
  }
  return ((total / active - nuclei.length) / silent) * 100;
});

verify("C05-U04/x-order-bias", 125, "cM", [0, 8.5], (counts, q, id) => {
  const rows = q.figure.items;
  const total = sum(values(q.figure));
  assert.equal(total, 1000, id);
  assert.deepEqual(values(q.figure).slice(1), counts, id);
  assert.equal(new Set(counts).size, 3, id);
  // 直接按亲本来源的切换次数逐段计数，分别尝试三种中间标记。
  function switches(group, order) {
    const both = group.split("/").map((gamete) => {
      const origins = order.map((i) => gamete[i] === gamete[i].toUpperCase());
      return Number(origins[0] !== origins[1]) + Number(origins[1] !== origins[2]);
    });
    assert.equal(both[0], both[1], id);
    return both[0];
  }
  const alternatives = [
    [1, 0, 2],
    [0, 1, 2],
    [0, 2, 1],
  ].map((order) => {
    const changes = rows.map(([group, count]) => [switches(group, order), count]);
    const twice = changes.filter(([n]) => n === 2);
    assert.equal(twice.length, 1, id);
    return {
      order,
      double: twice[0][1],
      single: sum(changes.filter(([n]) => n === 1).map(([, k]) => k)),
      events: sum(changes.map(([n, k]) => n * k)),
    };
  });
  const byColumn = alternatives[1],
    correct = alternatives.find((x) => x.double === Math.min(...counts));
  const mid = "ABC"[correct.order[1]];
  const [table, events] = q.stepFigures;
  assert.equal(table.rows.find(([, v]) => v[1].endsWith("*"))[1][1], mid + "*", id);
  assert.ok(q.steps[0].includes(correct.order.map((i) => "ABC"[i]).join("–")), id);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [total - rows[0][1], correct.single],
    id,
  );
  assert.deepEqual(
    events.rows.map(([, v]) => v[2]),
    [byColumn.events, correct.events],
    id,
  );
  assert.deepEqual(
    values(q.proof).slice(0, 2),
    [byColumn, correct].map((x) => (100 * x.events) / total),
    id,
  );
  assert.equal(q.answer === 0, mid === "B", id);
  expectAdvice(q, (100 * byColumn.events) / total, /总图距/, id);
  return (100 * (byColumn.events - correct.events)) / total;
});

verify("C05-U06/x-map-boundary", 96, "Mb", [0.2, 4.5], ([length, distance, left], q, id) => {
  const [span, observed, h, r] = values(q.figure);
  assert.deepEqual([span, observed, h, r], [length, distance, left, 1], id);
  // 两段斜率差为 2 至 5，按 1/60 Mb 穷举整段即可覆盖所有可能的分界。
  const hits = [];
  for (let x = 0; x <= span * 60; x++) {
    if (h * x + r * (span * 60 - x) === observed * 60) hits.push(x / 60);
  }
  assert.equal(hits.length, 1, id);
  assert.ok(hits[0] > 0 && hits[0] < span, id);
  const [base, slopes] = q.stepFigures;
  assert.equal(sum(values(base)), observed, id);
  assert.equal(values(base)[0], span * r, id);
  assert.deepEqual(
    slopes.rows.map(([, row]) => row.map(value)),
    [
      [r, 0, r],
      [r, h - r, h],
    ],
    id,
  );
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [observed - span * r, h - r],
    id,
  );
  assert.deepEqual(
    values(q.proof).slice(0, 2),
    q.guide.map((p) => p.answer),
    id,
  );
  close(q.answer * h + (span - q.answer) * r, distance, id);
  assert.ok(q.steps[2].includes(distance + " cM"), id);
  expectAdvice(q, observed / h, /右段/, id);
  return hits[0];
});

verify("C06-U02/x-repeat-sources", 36, "%", [100 / 13, 75], ([a, b], q, id) => {
  const [first, second] = q.figure.items.slice(0, 2).map(([, text]) => text.split("＋").map(Number));
  assert.deepEqual(
    [first, second],
    [
      [3, 1],
      [2, 2],
    ],
    id,
  );
  assert.deepEqual(values(q.figure).slice(2), [a, b], id);
  // 每张签展开成四个等可能的双亲传递组合，限定总数后再观察是否不对称。
  const retained = [];
  for (let ticket = 0; ticket < a + b; ticket++) {
    const parent = ticket < a ? first : second;
    for (const x of parent) for (const y of parent) if (x + y === 4) retained.push([x, y]);
  }
  const unequal = retained.filter(([x, y]) => x !== y).length;
  const [grid, weights] = q.stepFigures;
  assert.deepEqual(
    grid.rows.map(([, v]) => v.map(value)),
    first.map((x) => first.map((y) => x + y)),
    id,
  );
  assert.equal(grid.rows.flatMap(([, v]) => v).filter((v) => String(v).endsWith("*")).length, unequal / a, id);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [unequal / a, retained.length / 4],
    id,
  );
  const expectedWeights = [unequal / 4, (retained.length - unequal) / 4];
  assert.deepEqual(
    weights.rows.map((row) => value(row[2])),
    expectedWeights,
    id,
  );
  assert.deepEqual(values(q.proof).slice(0, 2), expectedWeights, id);
  assert.ok(q.steps[1].includes(retained.length / 4 + " 单位"), id);
  expectAdvice(q, (100 * unequal) / ((a + b) * 4), /分母/, id);
  if (a === b) close(q.answer, 100 / 3, id);
  if (a === 2 * b) assert.equal(q.answer, 50, id);
  return (100 * unequal) / retained.length;
});

verify("C06-U07/x-division-mixture", 105, "%", [0, 100], ([groups, normal, high], q, id) => {
  assert.deepEqual(values(q.figure), [groups, normal, 4, high], id);
  const products = [
    [1, 1, -1, -1],
    [1, -1, 0, 0],
  ];
  const [population, tracks, inference] = q.stepFigures;
  const changes = tracks.rows.map(([, cells]) =>
    cells.map((s) => (s.includes("+") ? 1 : s.includes("−") ? -1 : 0)),
  );
  assert.deepEqual(changes, products, id);
  const ordinary = products.findIndex((row) => row.filter((k) => k === 0).length === 2);
  assert.ok(q.guide[0].options[q.guide[0].answer].includes(tracks.rows[ordinary][0]), id);
  const abnormal = groups - normal;
  assert.deepEqual(values(population), [normal, abnormal], id);
  assert.equal(q.guide[1].answer, abnormal * products[1].filter((k) => k === 1).length, id);
  const solutions = [];
  for (let first = 0; first <= abnormal; first++) {
    const reconstructed = Array.from({ length: abnormal }, (_, i) => products[i < first ? 0 : 1]).flat();
    if (reconstructed.filter((k) => k === 1).length === high) solutions.push(first);
  }
  assert.equal(solutions.length, 1, id);
  const [first] = solutions,
    second = abnormal - first;
  assert.deepEqual(values(inference), [q.guide[1].answer, high, first], id);
  assert.deepEqual(
    q.proof.rows.map(([, row]) => row.slice(0, 2).map(value)),
    [
      [first, 2 * first],
      [second, second],
      [abnormal, high],
    ],
    id,
  );
  close(sum(q.proof.rows.slice(0, 2).map(([, row]) => value(row[2]))), 100, id);
  assert.ok(q.steps[2].includes(second + " 组"), id);
  if (first > 0) expectAdvice(q, (first / groups) * 100, /正常/, id);
  else expectAdvice(q, (100 * high) / (groups * products[0].length), /产物/, id);
  return (first / abnormal) * 100;
});

verify("C04-U01/x-triple-heterozygotes", 36, "株", [40, (960 * 8) / 27], ([n, k], q, id) => {
  const gametes = ["T", "t"].flatMap((t) => ["V", "v"].flatMap((v) => ["I", "i"].map((i) => t + v + i)));
  const grid = gametes.flatMap((a) => gametes.map((b) => [...a].map((gene, i) => gene + b[i])));
  const visible = (row, limit) => row.slice(0, limit).every((pair, i) => pair.includes("TVI"[i]));
  const selected = grid.filter((row) => visible(row, k));
  const heterozygotes = selected.filter((row) => row.every(([a, b]) => a !== b));
  const [single, combined] = q.stepFigures;
  for (let i = 0; i < 3; i++) {
    const allowed = grid.filter((row) => i >= k || row[i].includes("TVI"[i]));
    const mixed = allowed.filter((row) => row[i][0] !== row[i][1]);
    assert.deepEqual(single.rows[i][1].slice(1).map(value), [allowed.length / 16, mixed.length / 16], id);
    assert.equal(q.figure.items[i + 1][1], i < k ? ["高茎", "紫花", "饱满荚"][i] : "不限", id);
  }
  assert.equal(value(q.figure.items.at(-1)[1]), n, id);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [selected.length, heterozygotes.length],
    id,
  );
  assert.deepEqual(values(combined), [heterozygotes.length, selected.length - heterozygotes.length], id);
  assert.equal(q.proof.items[1][1], heterozygotes.length + "/" + selected.length, id);
  assert.ok(q.steps[1].includes(selected.length + " 格"), id);
  if (!k && n === 640) assert.equal(q.answer, 80, id);
  if (k) expectAdvice(q, (n * heterozygotes.length) / grid.length, /分母/, id);
  else expectAdvice(q, (n * grid.filter((row) => visible(row, 3)).length) / grid.length, /显性/, id);
  return (n * heterozygotes.length) / selected.length;
});

verify("C05-U07/x-maize-map", 441, "无量纲", [18000 / (208 * 298), 1], (controls, q, id) => {
  const rows = q.figure.items,
    counts = new Map(rows);
  assert.equal(counts.size, 8, id);
  assert.deepEqual(
    ["++y", "b+y", "+++"].map((name) => counts.get(name)),
    controls,
    id,
  );
  const n = sum(values(q.figure));
  assert.equal(n, 1000, id);
  const groups = [];
  for (const [name, count] of rows) {
    assert.match(name, /^[b+][v+][y+]$/, id);
    assert.ok(Number.isInteger(count) && count > 0, id);
    assert.ok(q.prompt.includes(name + " " + count), id);
    const mate = [...name].map((s, i) => (s === "+" ? "bvy"[i] : "+")).join("");
    assert.ok(counts.has(mate), id);
    assert.notEqual(count, counts.get(mate), id);
    if (name < mate) groups.push({ names: [name, mate], size: count + counts.get(mate) });
  }
  groups.sort((a, b) => b.size - a.size);
  assert.equal(groups.length, 4, id);
  assert.ok(groups[0].size > groups[1].size && groups[2].size > groups[3].size, id);
  const parents = groups[0].names,
    doubles = groups[3].names;
  // 双交的两种来源各自独立指向同一中间位。直接对每对标记查亲本搭配。
  for (const d of doubles) {
    const diffs = parents.map((p) => [0, 1, 2].filter((i) => p[i] !== d[i]));
    assert.deepEqual(
      diffs.find((idx) => idx.length === 1),
      [0],
      id,
    );
  }
  const changed = (g, i, j) => parents.every((p) => g[i] !== p[i] || g[j] !== p[j]);
  const totalWhere = (predicate) => sum(rows.filter(([g]) => predicate(g)).map(([, v]) => v));
  const left = totalWhere((g) => changed(g, 1, 0)),
    right = totalWhere((g) => changed(g, 0, 2));
  const outer = totalWhere((g) => changed(g, 1, 2));
  const both = totalWhere((g) => changed(g, 1, 0) && changed(g, 0, 2));
  assert.equal(both, groups[3].size, id);
  assert.ok(
    [left, right, outer].every((c) => c > 0 && c < n / 2),
    id,
  );
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [both, left],
    id,
  );
  const [pairs, order, regions] = q.stepFigures;
  for (const [name, row] of pairs.rows) {
    const [a, b] = name.split(" / ");
    assert.deepEqual(row.map(value), [counts.get(a), counts.get(b), counts.get(a) + counts.get(b)], id);
  }
  for (const [label, cells] of order.rows) {
    const [v, b, y] = cells.map((s) => s.replace("*", ""));
    const original = b + v + y;
    assert.ok((label.startsWith("亲本") ? parents : doubles).includes(original), id);
    assert.equal(counts.get(original), Number(label.split(" ")[1]), id);
  }
  assert.ok(q.steps[1].includes("v—b—y"), id);
  for (const [i, amount] of [left, right, outer].entries()) {
    assert.deepEqual(regions.rows[i][1].map(value), [amount, (100 * amount) / n], id);
  }
  assert.ok(q.steps[2].includes((100 * outer) / n + "%"), id);
  // 用给定左段重组时右段的条件概率与右段边际概率之比复算。
  const c = both / left / (right / n);
  const [observed, expected, shown, interference] = values(q.proof);
  assert.equal(observed, both, id);
  close(expected, (left / n) * right, id);
  assert.equal(shown, Number(c.toFixed(3)), id);
  assert.equal(interference, Number((1 - c).toFixed(3)), id);
  expectAdvice(q, both / n, /频率/, id);
  expectAdvice(q, both / (left - both) / ((right - both) / n), /单交/, id);
  return c;
});

verify("C06-U02/x-tetrad-retained", 56, "%", [50, 100], ([n, u], q, id) => {
  const produce = (exchange) => {
    const copies = [2, 2, 2, 2];
    if (exchange) {
      copies[0] += 1;
      copies[1] -= 1;
    }
    return copies;
  };
  const records = Array.from({ length: n }, (_, i) => produce(i < u));
  const hasOriginalCount = (x) => x === 2;
  const intact = records.flat().filter(hasOriginalCount).length;
  const total = records.flat().length;
  assert.deepEqual(values(q.figure).slice(0, 4), [n, u, 4, 2], id);
  const [patterns, subtotals] = q.stepFigures;
  for (const [i, group] of [records.slice(u), records.slice(0, u)].entries()) {
    const cells = patterns.rows[i][1];
    assert.deepEqual(cells.map(value), produce(i === 1), id);
    assert.equal(sum(cells.map(value)), 8, id);
    assert.ok(
      cells.every((cell) => cell.endsWith("*") === hasOriginalCount(value(cell))),
      id,
    );
    assert.deepEqual(
      subtotals.rows[i][1].map(value),
      [
        group.length,
        produce(i === 1).filter(hasOriginalCount).length,
        group.flat().filter(hasOriginalCount).length,
      ],
      id,
    );
  }
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [produce(true)[1], total - intact],
    id,
  );
  assert.deepEqual(values(q.proof).slice(0, 2), [intact, total], id);
  assert.ok(q.steps[1].includes(n - u + " 组"), id);
  if (u === n) assert.equal(q.answer, 50, id);
  if (!u) {
    assert.equal(q.answer, 100, id);
    expectAdvice(q, 50, /不等交换/, id);
  } else {
    const whole = records.filter((row) => row.every(hasOriginalCount)).length;
    expectAdvice(q, (100 * whole) / n, /未参与/, id);
  }
  return (100 * intact) / total;
});

verify("C05-U03/x-third-distance", 12, "cM", [0.5, 5.5], ([ab, index, far], q, id) => {
  const topic = chromReview.find((t) => t.key === "C05-U03/x-third-distance");
  const bc = value(topic.axes[1].labels[index]);
  const clue = topic.axes[2].labels[far];
  const tick = value(q.figure.items[3][1]);
  assert.equal(tick, 0.5, id);
  assert.deepEqual(values(q.figure).slice(0, 2), [ab, bc], id);
  assert.equal(q.figure.items[2][1], clue, id);
  assert.match(clue, far ? /^大于 2 cM$/ : /^小于 2 cM$/, id);
  for (const given of [ab + " cM", bc + " cM", clue]) assert.ok(q.prompt.includes(given), id);

  // 把 B 放在零点，逐格放 A 和 C，整图的镜像也保留作核对。
  const maps = [];
  for (let a = -6; a <= 6; a++) {
    for (let c = -6; c <= 6; c++) {
      if (!a || !c || a === c || Math.abs(a) * tick !== ab || Math.abs(c) * tick !== bc) continue;
      const order = [
        [a, "A"],
        [0, "B"],
        [c, "C"],
      ]
        .sort(([x], [y]) => x - y)
        .map(([, name]) => name);
      const distance = Math.abs(a - c) * tick;
      maps.push({ a, c, order, distance, fits: far ? distance > 2 : distance < 2 });
    }
  }
  assert.equal(maps.length, 4, id);
  assert.equal(new Set(maps.map((m) => m.distance)).size, 2, id);
  const valid = maps.filter((m) => m.fits);
  assert.equal(valid.length, 2, id);
  assert.deepEqual(valid[0].order, [...valid[1].order].reverse(), id);
  assert.equal(valid[0].distance, valid[1].distance, id);
  const keep = valid.find((m) => m.a > 0);
  const reject = maps.find((m) => !m.fits && m.a > 0);
  const [strip, comparison] = q.stepFigures;
  assert.equal(strip.rows.length, 2, id);
  for (const [i, [, cells]] of strip.rows.entries()) {
    const labels = cells.map((v) => v.replace("*", ""));
    assert.equal(labels.filter((v) => v !== "·").length, 3, id);
    const b = labels.indexOf("B");
    const drawing = maps.find((m) => m.a === labels.indexOf("A") - b && m.c === labels.indexOf("C") - b);
    assert.ok(drawing && drawing.a > 0, id);
    assert.equal(drawing.c < 0, i === 0, id);
    assert.equal(cells[labels.indexOf("C")], "C*", id);
    const [order, operation, result] = comparison.rows[i][1];
    assert.equal(order, drawing.order.join("—"), id);
    assert.equal(value(result), drawing.distance, id);
    assert.ok(operation.includes(i ? "−" : "＋"), id);
    assert.ok(q.steps[1].includes(drawing.distance + " cM"), id);
  }
  const [gaps, middle] = q.guide;
  assert.equal(gaps.answer, Math.abs(keep.c), id);
  assert.deepEqual(gaps.rows, [1, 3], id);
  const sameSide = maps.find((m) => m.a > 0 && m.c > 0);
  assert.equal(middle.options[middle.answer], sameSide.order[1], id);
  assert.deepEqual(middle.rows, [0, 1], id);
  assert.deepEqual(
    q.proof.items.map(([, v]) => v),
    [clue, reject.order.join("—"), keep.order.join("—"), keep.distance + " cM"],
    id,
  );
  assert.ok(q.steps.at(-1).includes(keep.order[1] + " 居中"), id);
  expectAdvice(q, reject.distance, reject.a * reject.c > 0 ? /同侧/ : /异侧/, id);
  expectAdvice(q, (Math.abs(keep.c - keep.a) + 1) * tick, /间隔/, id);
  return keep.distance;
});

verify("C06-U04/x-inverted-centromere", 63, "号", [2, 8], ([left, right, p], q, id) => {
  assert.equal(q.tolerance, 0, id);
  assert.deepEqual(values(q.figure), [9, left, right, p], id);
  for (const n of [p, left, right]) assert.ok(q.prompt.includes(n + " 号"), id);

  // 实际倒读两端之间的纸格，不用格号反射公式。
  const paper = Array.from({ length: 9 }, (_, i) => ({ number: i + 1, mark: i + 1 === p }));
  const cut = paper.slice(left - 1, right);
  const turned = [...paper];
  turned.splice(left - 1, cut.length, ...[...cut].reverse());
  const inside = cut.some((c) => c.mark);
  const position = turned.findIndex((c) => c.mark) + 1;
  const moved = position !== p;
  const [area, mapping, proof] = q.stepFigures;
  const [size, location] = q.guide;
  assert.equal(size.answer, cut.length, id);
  assert.deepEqual(size.rows, [1, 2], id);
  assert.equal(location.options[location.answer], inside ? "区内" : "区外", id);
  assert.deepEqual(location.rows, [1, 2, 3], id);
  assert.ok(location.why.includes(inside ? "臂间" : "臂内"), id);
  const row = (f, i) => f.rows[i][1];
  const marked = (cells) => cells.flatMap((cell, i) => (cell.endsWith("*") ? [i + 1] : []));
  assert.deepEqual(
    marked(row(area, 0)),
    cut.map((c) => c.number),
    id,
  );
  const symbols = row(area, 1);
  assert.equal(new Set(symbols).size, paper.length, id);
  assert.equal(symbols.filter((s) => s !== "●*").join(""), "ABCDEFGH", id);
  assert.equal(symbols[p - 1], "●*", id);
  assert.deepEqual(marked(symbols), [p], id);
  assert.deepEqual(
    row(mapping, 0).map(value),
    paper.map((c) => c.number),
    id,
  );
  assert.deepEqual(
    row(mapping, 1).map(value),
    turned.map((c) => c.number),
    id,
  );
  assert.deepEqual(marked(row(mapping, 1)), [left, right], id);
  assert.deepEqual(
    row(proof, 0).map(value),
    paper.map((c) => c.number),
    id,
  );
  assert.deepEqual(marked(row(proof, 0)), [position], id);
  assert.deepEqual(row(proof, 1), symbols, id);
  assert.deepEqual(
    row(proof, 2),
    turned.map((c) => symbols[c.number - 1]),
    id,
  );
  assert.deepEqual(marked(row(proof, 2)), [position], id);
  assert.ok(proof.title.includes(inside ? "臂间倒位" : "臂内倒位"), id);
  assert.ok(q.steps[0].includes(cut.map((c) => symbols[c.number - 1].replace("*", "")).join("")), id);
  assert.ok(q.steps[1].includes(inside ? "臂间倒位" : "臂内倒位"), id);
  assert.ok(q.steps[2].includes(position + " 号格"), id);
  if (inside) {
    const rank = [...cut].reverse().findIndex((c) => c.mark) + 1;
    expectAdvice(q, rank, /位次/, id);
    if (p === left) assert.equal(position, right, id);
    if (p === right) assert.equal(position, left, id);
    if (!moved) {
      assert.equal(cut[Math.floor(cut.length / 2)].number, p, id);
      assert.match(q.steps[2], /正中/, id);
      expectAdvice(q, p + 1, /间隔/, id);
    } else {
      assert.ok(q.steps[2].includes(position > p ? "向右" : "向左"), id);
      expectAdvice(q, p, /偏离正中/, id);
      if (rank === p) expectAdvice(q, p, /原格号.*位次/, id);
    }
  } else {
    assert.equal(moved, false, id);
    expectAdvice(q, [...paper].reverse().findIndex((c) => c.mark) + 1, /整张/, id);
    expectAdvice(
      q,
      paper.findIndex((c) => c.mark),
      /第一格/,
      id,
    );
  }
  return position;
});
