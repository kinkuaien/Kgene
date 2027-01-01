import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { evolutionCases } from "../app/explore-reading-evolution.ts";
import { axisCount, axisLabel, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { checkText, verifyFrame } from "./frame.mjs";

function casesFor(key, kind, size) {
  const topic = evolutionCases.find((item) => item.key === key);
  assert.equal(topic.kind, kind);
  assert.ok(validSettings(topic, defaults(topic)));
  for (const s of [topic.title, topic.intro, topic.task, topic.boundary]) checkText(s, key);
  if (topic.formula) katex.renderToString(topic.formula, { strict: "error", throwOnError: true });
  const settings = topic.axes.reduce(
    (all, a) => all.flatMap((x) => Array.from({ length: axisCount(a) }, (_, i) => [...x, axisValue(a, i)])),
    [[]],
  );
  assert.equal(settings.length, size);
  const draws = settings.map((x) => {
    const id = key + " " + x;
    assert.ok(validSettings(topic, x), id);
    const q = topic.solve(Object.freeze(x));
    assert.deepEqual(q, topic.solve([...x]), id);
    assert.ok(q.steps.length >= 3, id);
    assert.equal(q.steps.length, q.stepFigures.length, id);
    assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
    const frames = [q.figure, ...q.stepFigures];
    for (const f of frames) verifyFrame(f, id);
    assert.equal(new Set(frames.map((f) => JSON.stringify(f))).size, frames.length, id);
    for (const s of [q.prompt, ...q.steps]) checkText(s, id);
    assert.doesNotMatch(JSON.stringify(q), /NaN|Infinity|undefined|\$\{/);
    return { x, q, labels: x.map((v, i) => axisLabel(topic.axes[i], v)) };
  });
  for (const field of ["prompt", "figure", "proof"]) {
    assert.equal(new Set(draws.map(({ q }) => JSON.stringify(q[field]))).size, size, key + " " + field);
  }
  return draws;
}

test("C11-U09　按档案中的对象和留存代次区分理论界线、最早记录与证据限度（8 组）", () => {
  const draws = casesFor("C11-U09/x-unexposed-generation", "reason", 8);
  const generations = ["F₀", "F₁", "F₂", "F₃", "F₄"];
  const outcomes = { present: 0, later: 0, none: 0 };
  const choices = new Map();
  for (const {
    q,
    labels: [branch, file],
  } of draws) {
    const given = q.figure.items;
    const maternal = branch === "母系";
    assert.match(given[0][1], maternal ? /F₀.*F₁/ : /F₀.*父/);
    assert.match(given[1][1], maternal ? /胎儿.*生殖细胞/ : /父亲.*生殖细胞/);
    const records = given.slice(2).map(([name]) => name.slice(0, 2));
    assert.deepEqual(records, file.split("、"));
    assert.ok(records.every((g) => q.prompt.includes(g)));
    assert.ok(given.slice(2).every(([, value]) => /F₀.*相似/.test(value)));
    // 母系图里的胎儿和将来由其生殖细胞形成的后代各占一栏。父系档案没有胎儿这一层。
    const direct = new Set(maternal ? ["F₀", "F₁", "F₂"] : ["F₀", "F₁"]);
    const outside = generations.filter((g) => !direct.has(g));
    const eligible = outside.filter((g) => records.includes(g));
    const first = outside[0];
    const present = records.includes(first);
    const earliest = eligible[0];
    outcomes[present ? "present" : earliest ? "later" : "none"]++;
    const [roles, ledger] = q.stepFigures;
    assert.deepEqual(
      roles.rows.map(([, [g]]) => g.replace("*", "")),
      [...direct],
    );
    assert.equal(roles.rows.at(-1)[0], given[1][1]);
    assert.deepEqual(ledger.rows[0][1], generations);
    for (const [i, g] of generations.entries()) {
      assert.equal(ledger.rows[1][1][i], direct.has(g) ? "内" : g === first ? "外*" : "外");
      assert.equal(ledger.rows[2][1][i], i === 0 ? "参照" : records.includes(g) ? "相似" : "—");
    }
    assert.equal(q.check.options.length, 2);
    assert.equal(q.check.answer, present ? 0 : 1);
    assert.match(q.check.options[q.check.answer], present ? /有记录/ : /缺档/);
    assert.ok(q.check.why.includes(first));
    assert.doesNotMatch(q.prompt + JSON.stringify(given), /首次超出|最早可用|缺档|有记录/);
    if (!choices.has(branch)) choices.set(branch, new Set());
    choices.get(branch).add(q.check.answer);
    assert.deepEqual(
      q.proof.items.slice(0, 3).map(([, v]) => v),
      [first, file, earliest ?? "暂无"],
    );
    assert.match(q.proof.items[3][1], earliest ? /环境/ : /直接影响/);
    assert.ok(q.steps[1].includes(first));
    if (earliest) assert.ok(q.steps[1].includes(earliest));
    assert.match(q.steps[2], earliest ? /共同.*环境/ : /不能断言/);
    assert.match(q.result, /不足以证明跨代遗传/);
    assert.ok(q.result.includes(first));
    if (earliest) assert.ok(q.result.includes(earliest));
    else assert.match(q.result, /都还在范围内/);
  }
  assert.deepEqual(outcomes, { present: 4, later: 3, none: 1 });
  assert.equal(choices.size, 2);
  for (const answers of choices.values()) assert.deepEqual(answers, new Set([0, 1]));
});

test("C13-U08　从起点逐格查表，核对正差、持平、反向与错值（12 组）", () => {
  const draws = casesFor("C13-U08/x-trajectory-rank", "numeric", 12);
  let tied = 0;
  for (const {
    q,
    x,
    labels: [start, ranks, indicator],
  } of draws) {
    const given = q.figure.items;
    assert.equal(given.length, 7);
    assert.equal(given[6][1], start);
    assert.ok(q.prompt.includes(start + "是起点"));
    assert.ok(q.prompt.includes("指标 " + indicator));
    assert.ok(q.figure.title.includes(indicator));
    const cards = given.slice(0, 6).map(([name, data]) => {
      const [rank, value] = data.match(/\d+/g).map(Number);
      return { name, rank, value };
    });
    assert.equal(cards.map((c) => c.name).join(""), "甲乙丙丁戊己");
    assert.equal([cards[0].rank, cards[3].rank].join("、"), ranks);
    for (const key of ["rank", "value"]) assert.ok(q.prompt.includes(cards.map((c) => c[key]).join("、")));
    assert.doesNotMatch(q.prompt + JSON.stringify(given), /\d+%/);
    // 按起点到各坐标的距离逐格查表，独立于题目按坐标升降序排列的实现。
    const origin = cards.find((c) => c.name === start).rank;
    assert.ok(origin === 1 || origin === 6);
    const route = Array.from({ length: 6 }, (_, d) => cards.find((c) => Math.abs(c.rank - origin) === d));
    assert.equal(new Set(route.map((c) => c.rank)).size, 6);
    const [line, comparisons] = q.stepFigures;
    for (const [i, key] of ["rank", "name", "value"].entries()) {
      assert.deepEqual(
        line.rows[i][1],
        route.map((c) => String(c[key])),
      );
    }
    assert.ok(q.steps[0].includes(route.map((c) => c.name).join("→")));
    const rising = [];
    let equal = 0,
      falling = 0;
    assert.equal(comparisons.rows.length, 5);
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1],
        b = route[i];
      const edge = a.name + "→" + b.name;
      if (a.value < b.value) rising.push(edge);
      else if (a.value === b.value) equal++;
      else falling++;
      const [label, [before, after, change]] = comparisons.rows[i - 1];
      assert.equal(label, edge);
      assert.deepEqual([before, after], [a.value, b.value]);
      assert.equal(Number(String(change).replace("*", "")) + before, after);
      assert.equal(String(change).endsWith("*"), a.value < b.value);
    }
    assert.ok(rising.length > 0 && falling > 0);
    if (equal) tied++;
    assert.deepEqual(
      q.proof.items.map(([, count]) => count),
      [rising.length, equal, falling],
    );
    const pct = 20 * rising.length;
    assert.equal(q.answer, pct);
    assert.equal(q.tolerance, 0);
    assert.equal(q.unit, "%");
    assert.ok(q.proof.title.includes(pct + "%"));
    assert.ok(q.steps[2].includes(pct + "%"));
    assert.ok(grade(q, String(pct)));
    for (const v of [pct - 1, pct + 1, pct / 100, "", "1/0"]) assert.ok(!grade(q, String(v)));
    const [direction, count] = q.guide;
    assert.equal(q.guide.length, 2);
    assert.equal(direction.options[direction.answer], route[1].name);
    assert.ok(direction.rows.includes(6));
    for (const name of [start, ...direction.options]) {
      assert.ok(direction.rows.includes(cards.findIndex((c) => c.name === name)));
    }
    assert.ok(checkPoint(direction, String(direction.answer)));
    assert.ok(!checkPoint(direction, String(1 - direction.answer)));
    assert.ok(checkPoint(count, String(rising.length)));
    assert.ok(!checkPoint(count, String(rising.length + 1)));
    assert.equal(count.unit, "对");
    assert.ok(rising.every((edge) => count.why.includes(edge)));
    for (const g of q.guide) {
      assert.equal(new Set(g.rows).size, g.rows.length);
      assert.ok(g.rows.every((row) => given[row]));
      for (const s of [g.ask, g.hint, g.why]) checkText(s, q.prompt);
      assert.ok(!checkPoint(g, ""));
      assert.doesNotMatch(g.hint, /\d+%/);
    }
    const wrong = new Set(q.pitfalls.map(([v]) => v));
    assert.equal(wrong.size, q.pitfalls.length);
    assert.ok(wrong.has(20 * falling));
    const perCard = (100 * rising.length) / cards.length;
    for (const wrongPercentage of [perCard, Math.round(perCard)]) {
      const tips = q.pitfalls.filter(([v]) => v === wrongPercentage);
      assert.equal(tips.length, 1);
      assert.match(tips[0][1], /分母.*相邻/);
    }
    if (equal) {
      assert.ok(wrong.has(100 - 20 * falling));
      assert.ok(wrong.has((100 * rising.length) / (falling + rising.length)));
    }
    for (const [v, hint] of q.pitfalls) {
      assert.ok(Number.isFinite(v) && !grade(q, String(v)));
      checkText(hint, q.prompt);
    }
    for (const { x: other, q: alternative } of draws) {
      if (x.filter((v, i) => other[i] !== v).length !== 1) continue;
      assert.notEqual(q.answer, alternative.answer);
      if (x[0] !== other[0]) {
        assert.deepEqual(given.slice(0, 6), alternative.figure.items.slice(0, 6));
        assert.equal(q.answer + alternative.answer, 100 - 20 * equal);
      }
    }
  }
  assert.equal(tied, 4);
});
