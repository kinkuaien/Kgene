import { checkText, verifyFrame } from "./frame.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { getContent } from "../bin/content.mjs";
import { quantitative } from "../app/explorations.ts";
import { conditions } from "../app/conditions.ts";
import { stories } from "../app/stories.ts";
import { comparisons } from "../labs/comparisons.ts";
import { bridges } from "../app/bridges.ts";
import { segregation } from "../app/drill-segregation.ts";
import { mapping } from "../app/drill-mapping.ts";
import {
  matchesDrill,
  drillStatus,
  answerLabel,
  extraVariants,
  buildDrill,
  drillTip,
  checkDrill,
  choicesFor,
  drillIds,
  drillKeys,
  drillKey,
  drillTarget,
  keyForVariant,
  lastDrill,
  newDrill,
  workedKey,
} from "../app/drills.ts";

const all = Object.entries(getContent()).flatMap(([ch, list]) =>
  list.map((u, i) => [ch + "-U" + String(i + 1).padStart(2, "0"), u]),
);
const ids = all.map(([id]) => id);
test("每一节的两组对照、起步问答和图解均对齐，初始帧加逐步帧没有缺口", () => {
  for (const data of [comparisons, stories, bridges]) assert.deepEqual(Object.keys(data).sort(), ids);
  const intros = new Set(),
    qs = new Set(),
    kinds = new Set();
  let n = 0,
    matched = 0;
  for (const [id, unit] of all) {
    const [question, a, b, left, right, why] = comparisons[id];
    [question, a, b, left, right, why].forEach((s) => checkText(s, id));
    assert.notEqual(a, b, id);
    assert.notEqual(left, right, id);
    assert(!qs.has(question), id);
    qs.add(question);
    const frames = stories[id];
    assert.equal(frames.length, 1 + unit.worked.steps.length, id);
    frames.forEach((f, i) => {
      verifyFrame(f, id + " 第 " + i + " 步");
      kinds.add(f.kind);
      n++;
      if (i) assert.notDeepEqual(f, frames[i - 1], id);
    });
    const entry = bridges[id];
    assert.ok(!intros.has(entry.ask), id);
    intros.add(entry.ask);
    assert.equal(entry.options.length, 2, id);
    assert.notEqual(entry.options[0], entry.options[1], id);
    assert([0, 1].includes(entry.answer), id);
    [entry.ask, ...entry.options, entry.why].forEach((s) => checkText(s, id));
    const linked = choicesFor(id).filter((c) => c.worked);
    if (entry.practice) {
      assert.equal(linked.length, 1, id);
      assert.equal(workedKey(id), typeof entry.practice === "string" ? entry.practice : id + "/example", id);
      assert.equal(drillTarget(workedKey(id)).id, id);
      matched++;
    } else assert.equal(linked.length, 0, id);
  }
  assert.equal(n, 537);
  assert.equal(kinds.size, 7);
  assert.equal(matched, 87);
});
test("每道定性原例有两种独立的新条件，题面、选项及解释完整", () => {
  assert.deepEqual(
    Object.keys(conditions).sort(),
    ids.filter((id) => !workedKey(id)),
  );
  const seen = new Set();
  for (const [id, entries] of Object.entries(conditions)) {
    assert.equal(entries.length, 2);
    for (const ex of entries) {
      assert(!seen.has(ex.ask));
      seen.add(ex.ask);
      assert.notEqual(ex.ask, bridges[id].ask);
      assert.equal(new Set(ex.options).size, 2);
      assert([0, 1].includes(ex.answer));
      [ex.ask, ...ex.options, ex.why].forEach((s) => checkText(s, id));
    }
  }
  assert.equal(seen.size, 72);
});
test("每道随堂数值题都有独立入口，按类记录，概念题不会错误匹配", () => {
  let total = 0;
  const allKeys = [];
  assert.deepEqual(drillIds, ids);
  for (const [id, u] of all) {
    const choices = choicesFor(id);
    assert(choices.length >= 1, id);
    assert.equal(choices[0].key, id);
    assert.equal(new Set(choices.map((c) => c.title)).size, choices.length, id);
    for (const c of choices) {
      allKeys.push(c.key);
      checkText(c.title, id);
      assert.equal(drillKey(drillTarget(c.key)), c.key, id);
      assert.equal(drillTarget(c.key).id, id);
      const history = Object.fromEntries(
        choices.map((k, i) => [k.key, newDrill(k.key, k.key === c.key ? 30 : i)]),
      );
      assert.equal(drillKey(lastDrill(id, history)), c.key);
    }
    u.questions.forEach((q, i) => {
      const key = keyForVariant(id, i);
      if (q.kind !== "number") return assert.equal(key, undefined, id);
      total++;
      assert.equal(choices.filter((c) => c.quiz === i && c.key === key).length, 1, id);
    });
  }
  assert.deepEqual(allKeys.sort(), drillKeys);
  assert.equal(total, 179);
  assert.equal(Object.keys(extraVariants).length, 55);
  assert.equal(drillKeys.length, 312 + quantitative.length);
  assert.equal(
    drillKeys.length,
    26 +
      total +
      quantitative.length +
      Object.keys(extraVariants).length +
      Object.values(bridges).filter((b) => typeof b.practice === "object").length,
  );
});
test("兼容 Kgene v0.3.0 旧题的随机数据、步骤、单位和容差", () => {
  // Fingerprint sampled from the previous 26 generators before adding figures.
  const hash = createHash("sha256"),
    legacy = Object.keys({ ...segregation, ...mapping }).sort();
  assert.equal(legacy.length, 26);
  for (const id of legacy)
    for (let k = 0; k < 8; k++) {
      const seed = k === 0 ? 0 : k === 1 ? 0xffffffff : Math.imul(k, 0x9e3779b9) >>> 0;
      const q = buildDrill(id, seed);
      hash.update(JSON.stringify([id, seed, q.prompt, q.answer, q.unit, q.tolerance, q.steps, q.hint]));
    }
  assert.equal(hash.digest("hex"), "9a9240d0258d49b39851eeda79f8435284f15c3f04dc9c85fbe81f85db490a4d");
});
test("每种变式的题设图、独立判分、重复抽题和不同种子的确定性", () => {
  for (const key of drillKeys) {
    const prompts = new Set(),
      answers = new Set();
    for (let k = 0; k < 96; k++) {
      const seed = k === 1 ? 0xffffffff : Math.imul(k, 0x9e3779b9) >>> 0;
      const q = buildDrill(key, seed);
      verifyFrame(q.figure, key);
      verifyFrame(q.proof, key + " 复算");
      assert.notDeepEqual(q.figure, q.proof);
      assert(checkDrill(q, answerLabel(q)), key + " 显示答案应能通过判分");
      assert(q.pitfalls?.length, key);
      for (const [value, tip] of q.pitfalls) {
        assert(Number.isFinite(value), key + " 错值");
        checkText(tip, key);
        if (checkDrill(q, String(value))) assert.equal(drillTip(q, String(value)), "");
      }
      assert.ok(q.steps.length >= 2, key);
      assert.ok(Number.isFinite(q.answer) && Number.isFinite(q.tolerance) && q.tolerance >= 0, key);
      [q.prompt, q.hint, ...q.steps].forEach((s) => checkText(s, key));
      assert(checkDrill(q, String(q.answer)), key);
      assert(!checkDrill(q, "0/0"), key);
      assert(!checkDrill(q, String(q.answer + q.tolerance + 10)), key);
      assert.deepEqual(buildDrill(key, seed), q, key);
      const fresh = newDrill(key, 2, { seed }, () => seed / 4294967296);
      assert.notEqual(buildDrill(key, fresh.seed).prompt, q.prompt, key);
      prompts.add(q.prompt);
      answers.add(q.answer);
    }
    assert(
      prompts.size >= 4 && answers.size >= 2,
      key + " " + prompts.size + " 题面 " + answers.size + " 种答案",
    );
  }
});
test("换数提示只在数值与错误模式相符时出现", () => {
  const q = { ...buildDrill("C02-U03", 42), answer: 25, unit: "%", tolerance: 0.005 };
  assert.match(drillTip(q, "１／４"), /百分数/);
  assert.match(drillTip(q, "24.99"), /舍入/);
  assert.match(drillTip({ ...q, unit: "株", prompt: "填整数。", tolerance: 0 }, "1.5"), /整数/);
  for (const x of ["", "10/", "22", "25", "25.0", "100/4"]) assert.equal(drillTip(q, x), "");
  assert.equal(drillTip({ ...q, unit: "倍" }, "0.25"), "");
});

test("筛选换数题不会把已看解法、未提交草稿和已答对混在一起", () => {
  for (const [kind, expected] of [
    ["原例同法", 87],
    ["随堂配套", 179],
    ["进阶练习", 55],
    ["专题变式", 26],
    ["探究配套", quantitative.length],
  ]) {
    assert.equal(drillKeys.filter((k) => matchesDrill(k, kind)).length, expected, kind);
  }
  for (const key of drillKeys) {
    const d = newDrill(key, 1, undefined, () => 0.315);
    const q = buildDrill(key, d.seed);
    assert.equal(drillStatus(key), "未作答");
    assert.equal(drillStatus(key, d), "未作答");
    assert(matchesDrill(key, "有草稿", { ...d, input: "１２／" }));
    assert(matchesDrill(key, "已看解法", { ...d, revealed: true }));
    assert(matchesDrill(key, "待订正", { ...d, input: "-953462", submitted: true }));
    assert(matchesDrill(key, "已答对", { ...d, input: answerLabel(q), submitted: true }));
    assert(!matchesDrill(key, "已答对", { ...d, input: answerLabel(q), submitted: false }));
  }
});
test("一个错误对应多种推理时不武断归因，注意量纲和双交换的重复计数", () => {
  const q = buildDrill("C05-U04", 25);
  const [p, l, r, d1, d2] = q.figure.items.map(([, v]) => v);
  const total = p + l + r + d1 + d2;
  assert.match(drillTip(q, String((100 * (l + r)) / total)), /外侧/);
  assert.match(drillTip(q, ((100 * (l + r + d1 + d2)) / total).toFixed(2)), /只算了一次/);
  assert.equal(drillTip(q, answerLabel(q)), "");
  assert.equal(
    drillTip(
      {
        ...q,
        pitfalls: [
          [20, "甲"],
          [20, "乙"],
        ],
      },
      "20",
    ),
    "",
  );
  assert.equal(
    drillTip(
      {
        ...q,
        pitfalls: [
          [20, "甲"],
          [20, "甲"],
        ],
      },
      "20",
    ),
    "甲",
  );
});
test("全部 26 种原版换数题增加本题复算图，按当前种子和题目条件核对", () => {
  for (let i = 0; i < 128; i++) {
    const draw = (id) => buildDrill(id, Math.imul(i, 7919) >>> 0);
    const flower = draw("C01-U01");
    const marks = flower.proof.rows.flatMap(([, v]) => v).filter((v) => v.endsWith("*")).length;
    const n = Number(flower.prompt.match(/新一批 (\d+) 株/)[1]);
    assert.equal((n * marks) / 4, flower.answer);
    const classes = draw("C02-U04").proof;
    assert.equal(classes.items[classes.focus[0]][1], draw("C02-U04").answer);
    const chi = draw("C02-U06");
    const statistic = chi.proof.rows.reduce((s, [, [o, e]]) => s + (o - e) ** 2 / e, 0);
    assert.ok(Math.abs(statistic - chi.answer) < 1e-10);
    const map = draw("C05-U04");
    const [[, a], [, b], [, both]] = map.proof.rows;
    assert.equal(a[2] + b[2], both[2]);
    const total = map.figure.items.reduce((s, [, v]) => s + v, 0);
    assert(checkDrill(map, String((both[2] * 100) / total)));
    const height = draw("C14-U01");
    assert.equal(height.proof.items[1][1], height.answer);
    assert.equal(
      height.proof.items.reduce((s, [, v]) => s + v, 0),
      Number(height.prompt.match(/(\d+) 株 F₂/)[1]),
    );
    const mix = draw("C17-U01");
    assert.ok(Math.abs(mix.proof.rows.reduce((s, [, v]) => s + parseFloat(v[2]), 0) - mix.answer) < 1e-8);
    const taken = draw("C17-U04");
    assert.equal(taken.proof.items[1][1], taken.answer);
    assert.ok(Math.abs(taken.proof.items[0][1] + taken.answer - 100) < 1e-8);
  }
});
