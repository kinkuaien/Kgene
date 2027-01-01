import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { getContent, readJSON } from "../bin/content.mjs";
import { reviewDraw, pool } from "../app/round.ts";
import { seeded } from "../labs/math.ts";

const mapping = readJSON("course/feedback.json");
const result = await build({
  stdin: {
    contents:
      'export * from "./app/progress.ts";export * from "./app/practice.ts";export * from "./app/course.ts";',
    loader: "ts",
    resolveDir: process.cwd(),
  },
  define: {
    __ATLAS__: JSON.stringify(getContent()),
    __PAGES__: JSON.stringify(readJSON("planning/page-index.json")),
    __REVISION__: '"test"',
  },
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
});
const m = {};
new Function("require", "module", result.outputFiles[0].text)(createRequire(import.meta.url), m);
const {
  decode,
  merge,
  initial,
  remember,
  resume,
  bank,
  byKey,
  units,
  startRound,
  currentIndex,
  answerRound,
  accept,
  results,
  sectionTarget,
  questionTarget,
  address,
  locationFor,
  numberHint,
} = m.exports;
const copy = (s) => decode(JSON.stringify(s));
const k1 = "C05-U04/q1",
  k2 = "C01-U01/q0",
  k3 = "C01-U01/q1";
const old = () => {
  const prev = initial();
  prev.app = "Genetics";
  for (const k of ["places", "solutions", "working", "round", "terms", "drills"]) delete prev[k];
  prev.position = "#/C05-U04/3/1";
  prev.updated = 140;
  prev.saved = ["C05-U04"];
  prev.notes = { "C05-U04": "先核对总数" };
  return prev;
};

test("首版 JSON 备份保留笔记、收藏及上次题号", () => {
  const p = copy(old());
  assert.deepEqual(p.saved, ["C05-U04"]);
  assert.equal(p.notes["C05-U04"], "先核对总数");
  assert.deepEqual(resume(p, "C05-U04"), { id: "C05-U04", tab: "随堂练习", quiz: 1 });
  assert.equal(p.round, null);
  assert.deepEqual(p.working, {});
  assert.deepEqual(p.solutions, {});
});
test("每一道题的考点跳转与题目回跳都可逆", () => {
  for (const e of bank) {
    const t = sectionTarget(e);
    assert.equal(t.block + 1, mapping[e.key].block);
    const q = questionTarget(e);
    assert.deepEqual(locationFor(address(t)), t);
    assert.deepEqual(locationFor(address(q)), q);
    const p = remember(remember(initial(), t, 40), q, 50);
    assert.deepEqual(resume(p, e.id), q);
    assert.deepEqual(resume(p, e.id, "知识讲解"), t);
    assert.deepEqual(resume(p, e.id, "随堂练习"), q);
  }
});
test("所有常见错答仅触发本题对应的提示，容差内的答案不触发提示", () => {
  let count = 0;
  for (const item of bank) {
    for (const [vals, hint] of mapping[item.key].hints) {
      count++;
      for (const n of vals) assert.equal(numberHint(item, String(n)), hint, item.key + " " + n);
    }
    if (item.q.kind === "number") {
      for (const candidate of [item.q.answer, "1/0", "", item.q.answer + item.q.tolerance / 2, 999999991]) {
        assert.equal(numberHint(item, String(candidate)), undefined, item.key);
      }
    }
  }
  assert.equal(
    count,
    Object.values(mapping).reduce((a, b) => a + b.hints.length, 0),
  );
});
test("恢复未提交数值、下一个推演步骤与讲解定位，反馈不会重复记分", () => {
  let p = copy(old());
  p.solutions["C05-U04"] = { draft: "双交两次", level: 2, when: 140 };
  p.working[k1] = { input: "3/", when: 150 };
  p.round = { ...startRound([k3, k2]), input: "２００／２" };
  p = copy(p);
  assert.equal(p.working[k1].input, "3/");
  assert.equal(p.solutions["C05-U04"].level, 2);
  assert.equal(currentIndex(p.round), 0);
  const answered = copy(answerRound(p));
  assert.equal(currentIndex(answered.round), 0);
  assert.equal(answered.round.feedback, true);
  assert.equal(answered.responses[k3].tries, 1);
  assert.equal(results(answered.round)[0].correct, true);
  assert.throws(() => answerRound(answered));
  const renewed = copy({ ...answered, round: { ...answered.round, feedback: false, input: "1" } });
  assert.equal(currentIndex(renewed.round), 1);
  assert.equal(renewed.round.input, "1");
  assert.equal(answerRound(renewed).responses[k3].tries, 1);
});
test("结束的答卷、越界草稿、错误章节与无效选项不能作为未完成进度导入", () => {
  const p = initial(),
    r = startRound([k2, k1]);
  for (const round of [
    { ...r, keys: [k2, k2] },
    { ...r, keys: ["unknown"] },
    { ...r, input: "wrong" },
    { ...r, feedback: true },
    { ...r, picks: ["1", "88"] },
    { ...r, picks: ["0"], feedback: true, input: "1" },
  ])
    assert.throws(() => copy({ ...p, round }));
  for (const extra of [
    { solutions: { bad: { draft: "t", level: 0, when: 1 } } },
    { solutions: { "C05-U04": { draft: "", level: 50, when: 1 } } },
    { working: { [k2]: { input: "bad", when: 123 } } },
    { places: { "C01-U01/2": { to: "#/C01-U03/2", when: 5 } } },
  ])
    assert.throws(() => copy({ ...p, ...extra }));
  assert.throws(() => startRound(bank.slice(0, 21).map((i) => i.key)));
});
test("答题后清除输入，合并不带回旧草稿，保留本机轮次", () => {
  const base = initial();
  base.round = startRound([k2, k3]);
  base.working[k1] = { input: "12", when: 55 };
  const corrected = accept(base, k1, String(byKey.get(k1).q.answer));
  assert.equal(corrected.working[k1], undefined);
  const other = { ...base, round: startRound([k3]) };
  const combined = merge(copy(corrected), copy(other));
  assert.deepEqual(combined.round, corrected.round);
  assert.equal(combined.working[k1], undefined);
  const again = merge(combined, copy(other));
  assert.deepEqual(again, combined);
  const received = merge(initial(), copy(other));
  assert.deepEqual(received.round, other.round);
});
test("优先未订正、再选新题、最后复习较早答对的题，收藏范围不混入其他小节", () => {
  const list = pool(units.slice(0, 5), {}, "全部题目");
  const a = {
    [list[0].key]: { when: 50, correct: true, wasWrong: true },
    [list[1].key]: { when: 40, correct: false, wasWrong: true },
    [list[4].key]: { when: 1, correct: true },
  };
  const r = reviewDraw(list, a, 20, seeded(9));
  assert.equal(r[0], list[1]);
  assert.deepEqual(r.slice(-2), [list[4], list[0]]);
  assert.equal(new Set(r.map((x) => x.key)).size, list.length);
  assert.equal(pool(units, a, "曾经答错").length, 2);
  assert.equal(new Set(r.map((x) => x.unit.id)).size, 5);
});

// The new activities share existing storage, but never affect the score of
// a course question. Backups from before the rename are still importable.
import { daysLeft, selectCards, termItems, assess, intervals } from "../app/cards.ts";
import { drillIds, drillKeys, buildDrill, checkDrill, newDrill } from "../app/drills.ts";

test("Kgene 读取旧版，拒绝其他课程的备份", () => {
  const p = copy(old());
  assert.equal(p.app, "Kgene");
  assert.deepEqual(p.drills, {});
  assert.deepEqual(p.terms, {});
  assert.throws(() => copy({ ...p, app: "Kstat" }));
  assert.equal(copy(p).position, old().position);
});
test("473 张术语卡可定位到原词，重复点击不跳过复习间隔", () => {
  const now = new Date(2026, 10, 1, 23, 55).getTime();
  const tomorrow = new Date(2026, 10, 2, 0, 1).getTime();
  const cards = termItems(units);
  assert.equal(cards.length, 473);
  assert.equal(new Set(cards.map((c) => c.key)).size, 473);
  for (const c of cards) {
    const url = address({ id: c.id, tab: "知识讲解", term: c.index });
    assert.equal(locationFor(url).term, c.index);
  }
  let item = assess(undefined, true, now);
  assert.equal(daysLeft(item, now), 1);
  assert.equal(assess(item, true, now + 1), item);
  assert.equal(daysLeft(item, tomorrow), 0);
  item = assess(item, true, tomorrow);
  assert.equal(daysLeft(item, tomorrow), 3);
  const memory = { [cards[0].key]: item, [cards[2].key]: assess(undefined, false, now) };
  assert.deepEqual(selectCards(cards, memory, "待复习", tomorrow), [cards[2]]);
  const today = selectCards(cards, memory, "日常", tomorrow);
  assert.equal(today.length, cards.length - 1);
  assert.equal(today[0], cards[2]);
  assert.equal(today[1], cards[1]);
  assert.deepEqual(selectCards(cards, memory, "全部", tomorrow), cards);
  for (let i = 1; i < 12; i++) item = assess(item, true, tomorrow + 35 * 86400000 * i);
  assert.equal(item.level, intervals.length - 1);
  assert.equal(assess(item, false, item.when + 1).level, 0);
});
test("每款变式跨设备复现，换题有新数据，成绩不混入随堂练习", () => {
  const p = initial();
  assert.equal(drillIds.length, 123);
  for (const id of drillIds) {
    const d = newDrill(id, 42, undefined, seeded(17));
    const q = buildDrill(id, d.seed);
    assert(checkDrill(q, String(q.answer)));
    assert(!checkDrill(q, "7/"));
    assert(!checkDrill(q, String(q.answer + 5)));
    const next = newDrill(id, 43, d, seeded(17));
    assert.notEqual(q.prompt, buildDrill(id, next.seed).prompt);
    p.drills[id] = { ...d, input: "7/" };
    const t = { id, tab: "例题推演", drill: true };
    assert.deepEqual(locationFor(address(t)), t);
    assert.deepEqual(resume(remember(p, t, 24), id), t);
  }
  const r = copy(p);
  assert.deepEqual(r.drills, p.drills);
  assert.equal(Object.keys(r.responses).length, 0);
  assert.deepEqual(r.done, []);
  assert(locationFor("#/C08-U01/2/drill").drill);
  assert(!locationFor("#/C08-U01/2/drill/q42").drill);
});
test("变式和术语记录逐条合并，损坏的数据无法越界或覆盖题库", () => {
  const a = initial(),
    b = initial(),
    key = "C01-U01/t0",
    id = "C05-U04";
  a.terms[key] = { level: 2, when: 9 };
  b.terms[key] = { level: 0, when: 10 };
  a.drills[id] = newDrill(id, 55);
  b.drills[id] = newDrill(id, 42);
  const joined = copy(merge(copy(a), copy(b)));
  assert.deepEqual(joined.drills[id], a.drills[id]);
  assert.deepEqual(joined.terms[key], b.terms[key]);
  assert.deepEqual(merge(joined, b), joined);
  for (const t of [
    { level: -1, when: 0 },
    { level: 6, when: 1 },
    { level: 1.1, when: 0 },
    { level: 3, when: 1e25 },
  ])
    assert.throws(() => copy({ ...a, terms: { [key]: t } }));
  assert.throws(() => copy({ ...a, terms: { "C01-U01/t999": a.terms[key] } }));
  for (const bad of [
    { seed: -1 },
    { seed: 4294967296 },
    { seed: 3.3 },
    { input: "1/0", submitted: true },
    { input: "1".repeat(121) },
    { revealed: "是" },
  ])
    assert.throws(() => copy({ ...a, drills: { [id]: { ...a.drills[id], ...bad } } }));
  assert.throws(() => copy({ ...a, drills: { __invalid: a.drills[id] } }));
});
test("123 节在三本资料中都有可复查的页码，搜索可从书页和文件页反查", () => {
  const { readings, guide, books, search } = m.exports;
  assert.deepEqual(
    Object.keys(readings),
    units.map((u) => u.id),
  );
  assert.equal(guide.length, 14);
  assert.equal(search("", "查课本").length, 123);
  assert.equal(search("换数练习").filter((h) => h.type === "变式").length, drillKeys.length);
  for (const u of units) {
    const r = readings[u.id];
    for (const name of ["zh", "en", "guide"]) {
      const ref = name === "guide" ? guide[r.guide - 1] : r[name];
      assert.ok(ref.title && ref.pdf > 0 && ref.pdf <= books[name].count);
      if (name !== "guide") {
        assert.equal(ref.pdf - ref.page, name === "zh" ? 12 : 22);
        assert(ref.question.length >= 12);
        assert.equal(typeof ref.background, "boolean");
      }
      const label = { zh: "中文", en: "英文", guide: "引导" }[name];
      for (const key of [label + " PDF " + ref.pdf, label + ref.page])
        assert(
          search(key, "查课本").some((h) => h.target.id === u.id && h.target.reading),
          key,
        );
    }
    assert.notEqual(r.zh.question, r.en.question);
  }
});
test("变式地址、题型检索、讲解回跳和跨端草稿逐题保持一致", () => {
  const { search } = m.exports;
  const hits = search("", "换数练习");
  assert.equal(hits.length, drillKeys.length);
  assert.equal(new Set(hits.map((h) => address(h.target))).size, drillKeys.length);
  const a = initial(),
    b = initial();
  for (const [i, hit] of hits.entries()) {
    const { target: t } = hit;
    const where = address(t);
    assert.deepEqual(locationFor(where), t);
    const key = where.slice(2).replace("/2/drill", "");
    assert(drillKeys.includes(key), key);
    assert.equal(hit.type, "变式");
    assert.deepEqual(resume(remember(a, t, 31), t.id, t.tab), t);
    const state = { ...newDrill(key, i + 1, undefined, seeded(7919 + i)), input: "８／" };
    (i % 2 ? a : b).drills[key] = state;
  }
  const joined = copy(merge(copy(a), copy(b)));
  assert.deepEqual(joined.drills, { ...a.drills, ...b.drills });
  assert.equal(Object.keys(joined.drills).length, drillKeys.length);
  assert.equal(Object.keys(joined.responses).length, 0);
  for (const invalid of [
    "q42",
    "q-1",
    "example/other",
    "q1/q0",
    "../q1",
    "__proto__",
    "constructor",
    "q01",
    "q0x",
  ]) {
    const key = "C01-U01/" + invalid;
    assert(!locationFor("#/C01-U01/2/drill/" + invalid)?.drill);
    assert.throws(() => copy({ ...a, drills: { [key]: newDrill("C01-U01", 20) } }));
  }
  const first = search("", "换数练习", "C01");
  assert(first.length > 0 && first.every((h) => h.target.id.startsWith("C01-")));
  assert(search("三点测交", "换数练习").some((h) => h.target.id === "C05-U04"));
  assert(search("原例同法", "换数练习").length >= 65);
});

test("合并时同一题型的中间步骤和终答随整组随机数据迁移", () => {
  const older = initial(),
    recent = initial(),
    key = "C05-U04";
  older.drills[key] = { ...newDrill(key, 70, undefined, () => 0), input: "5/" };
  const fresh = {
    ...newDrill(key, 100, undefined, () => 0.5),
    input: "６／",
    guide: {
      at: 1,
      open: true,
      items: [
        { text: "7", mode: "check" },
        { text: "８／", mode: "edit" },
      ],
    },
  };
  recent.drills[key] = fresh;
  for (const [a, b] of [
    [older, recent],
    [recent, older],
  ]) {
    const result = copy(merge(copy(a), copy(b)));
    assert.deepEqual(result.drills[key], fresh);
    assert.deepEqual(result.responses, {});
    assert.deepEqual(result.done, []);
    assert.deepEqual(copy(merge(result, copy(recent))).drills[key], fresh);
  }
  const corrupt = copy(recent);
  corrupt.drills[key].guide.items[1].mode = "check";
  assert.throws(() => copy(corrupt), /分步练习/);
  assert.equal(older.drills[key].input, "5/");
});
import { investigations, freshStudy, studyTarget } from "../app/explorations.ts";
import { draw } from "../app/explore-kit.ts";

test("专题可从本章目录、公式、课本文件页检索，演示和推演分别续读", () => {
  const { search, describePlace } = m.exports;
  const all = search("", "专题探究");
  assert.equal(all.length, investigations.length);
  assert.equal(new Set(all.map((h) => address(h.target))).size, all.length);
  const equations = search("", "公式速查");
  assert.equal(equations.filter((h) => h.target.block != null).length, 91);
  assert.equal(equations.length, 91 + investigations.filter((t) => t.formula).length);
  for (const [i, s] of investigations.entries()) {
    const live = studyTarget(s.key),
      worked = studyTarget(s.key, true);
    const p = remember(remember(initial(), live, 20 + i), worked, 21 + i);
    assert.deepEqual(resume(p, live.id), worked);
    for (const target of [live, worked]) {
      assert.deepEqual(locationFor(address(target)), target);
      assert.deepEqual(resume(p, target.id, target.tab), target);
      assert.ok(describePlace(target).includes(s.title));
      assert.equal(locationFor(address(target) + "/extra").topic, undefined);
    }
    assert.ok(all.some((h) => h.target.topic === s.key));
    assert.equal(
      equations.some((h) => h.target.topic === s.key),
      Boolean(s.formula),
    );
    const ch = live.id.slice(0, 3);
    assert.ok(search(s.title, "专题探究", ch).some((h) => h.target.topic === s.key));
    const book = Object.keys(s.refs).find((k) => k !== "slides");
    const page = s.refs[book].at(-1);
    const text = { zh: "中文", en: "英文", guide: "引导" }[book] + " PDF " + page;
    assert.ok(
      search(text, "专题探究", ch).some((h) => h.target.topic === s.key),
      s.key + " " + text,
    );
  }
});
test("专题记录连同本次条件、保留的推演和草稿整组恢复，旧版无此字段也可导入", () => {
  const a = initial(),
    b = initial(),
    previous = initial();
  delete previous.studies;
  assert.deepEqual(copy(previous).studies, {});
  for (const [i, t] of investigations.entries()) {
    const key = t.key;
    a.studies[key] = { ...freshStudy(t), level: 1, draft: "上次思路", when: 11 };
    b.studies[key] = {
      ...freshStudy(t),
      settings: draw(t, seeded(i)),
      level: 2,
      draft: "这一轮 " + i,
      when: 12,
      ...(t.kind === "reason" ? { guess: i % 2 } : {}),
    };
  }
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    const restored = copy(merge(copy(x), copy(y)));
    assert.deepEqual(restored.studies, b.studies);
    assert.deepEqual(restored.responses, {});
    assert.deepEqual(restored.drills, {});
  }
  assert.throws(() => copy({ ...previous, studies: { unknown: {} } }), /专题/);
  assert.throws(() => copy({ ...previous, studies: [] }), /格式/);
  const [k, t] = Object.entries(a.studies)[0];
  assert.throws(() => copy({ ...a, studies: { [k]: { ...t, level: 99 } } }), /专题/);
});

test("新增课件的中英文检索别名和第 18 章小节号对应正确", () => {
  const { search } = m.exports;
  for (const [n, queries] of [
    [1, ["顺向遗传学", "chemical genetics", "18.1"]],
    [2, ["逆向遗传学", "一基因多效", "18.2"]],
    [3, ["cystic fibrosis", "LOD", "家系分析", "18.3"]],
    [4, ["GWAS", "队列分析", "OR", "LD", "RR", "RD", "18.4"]],
    [5, ["ASO", "Spinraza", "nusinersen", "18.5"]],
  ]) {
    for (const query of queries) {
      const hits = search(query, "全部", "C18");
      assert.ok(
        hits.some((h) => h.target.id === "C18-U0" + n),
        query,
      );
    }
  }
});

import { inlineTitles } from "../labs/reading-index.ts";
test("讲解图解能逐幅检索、定位、导出和续读。非法图号停在本节", () => {
  const { search, describePlace } = m.exports;
  const hits = search("", "互动图解");
  assert.equal(hits.length, inlineTitles.size);
  assert.deepEqual(new Set(hits.map((h) => h.title)), new Set(inlineTitles.values()));
  for (const [key, title] of inlineTitles) {
    const [id, num] = key.split("/");
    const t = { id, tab: "知识讲解", figure: Number(num) };
    assert.equal(address(t), "#/" + id + "/1/fig" + num);
    assert.deepEqual(locationFor(address(t)), t);
    assert.equal(describePlace(t), "互动图解 · " + title);
    assert.deepEqual(search(title, "互动图解").find((h) => h.title === title)?.target, t);
    const saved = copy(remember(initial(), t, 12));
    assert.deepEqual(resume(saved, id), t);
    assert.deepEqual(resume(saved, id, "知识讲解"), t);
    assert.deepEqual(saved.responses, {});
    assert.deepEqual(saved.drills, {});
  }
  assert.deepEqual(locationFor("#/C01-U01/1/fig999"), { id: "C01-U01", tab: "知识讲解" });
  assert.deepEqual(locationFor("#/C01-U01/1/fig3/0"), { id: "C01-U01", tab: "知识讲解" });
  assert.deepEqual(locationFor("#/C01-U01/2/fig3"), { id: "C01-U01", tab: "例题推演" });
});

test("公式速查按节号查询先列本节正文公式，再列同节专题公式", () => {
  const { search, numOf } = m.exports;
  const entries = search("", "公式速查");
  for (const { id } of units) {
    const expected = entries.filter((x) => x.target.id === id);
    if (!expected.length) continue;
    const result = search(numOf(id), "公式速查", id.slice(0, 3));
    assert.deepEqual(
      result.slice(0, expected.length).map((x) => address(x.target)),
      expected.map((x) => address(x.target)),
      id,
    );
  }
  const hits = search("5.4", "公式速查");
  assert.equal(hits[0].title, "每一区都计入双交换");
  assert(hits.some((x) => x.target.topic === "C05-U04/x-order-bias"));
});

import { inlineTitles as allDiagramTitles } from "../labs/reading-index.ts";
import { practiceByFigure, practiceAfterFigure } from "../app/figure-practice.ts";
import { drillKey as readExerciseKey, hasDrill as registeredExercise } from "../app/drills.ts";
import { studyByKey as topicLinks } from "../app/explorations.ts";

test("接着练的目标都能回读，专题与配套题成对出现，跨节链接标明去向", () => {
  const chapters = new Set();
  const used = new Set();
  for (const [key, picks] of Object.entries(practiceByFigure)) {
    assert(allDiagramTitles.has(key), key);
    const [id, k] = key.split("/");
    const links = practiceAfterFigure(id, Number(k));
    assert(picks.length === 1 || picks.length === 2);
    assert.deepEqual(
      links.map((x) => x.key),
      picks,
    );
    const unique = new Set();
    for (const branch of links) {
      const { key: target, title, example, practice } = branch;
      const lesson = target.split("/")[0];
      const item = topicLinks.get(target);
      assert(title.trim() && (example || practice), key);
      if (lesson !== id) assert(title.startsWith("第 " + m.exports.numOf(lesson) + " 节 · "));
      assert.equal(!!example, !!item || target === lesson + "/walk");
      if (item) assert.equal(!!practice, item.kind === "numeric");
      if (practice) {
        assert(registeredExercise(readExerciseKey(practice)), key);
        if (!target.endsWith("/walk")) assert.equal(readExerciseKey(practice), target);
      }
      for (const t of [example, practice].filter(Boolean)) {
        assert.equal(t.id, lesson);
        assert.equal(t.tab, "例题推演");
        const h = address(t);
        assert(!unique.has(h), key + " " + h);
        unique.add(h);
        assert.equal(address(locationFor(h)), h, key + " " + h);
      }
    }
    chapters.add(key.slice(0, 3));
    used.add(key);
  }
  assert.equal(chapters.size, 18);
  for (const [key] of allDiagramTitles) assert(used.has(key), key + " 缺少对应的推演或练习");
  assert.deepEqual(practiceAfterFigure("C01-U01", 99), []);
});
