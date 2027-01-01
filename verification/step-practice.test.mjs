import { test } from "node:test";
import { oldWording } from "./legacy-draw.mjs";
import assert from "node:assert/strict";
import { getContent } from "../bin/content.mjs";
import { pauses } from "../app/pauses.ts";
import { bridges } from "../app/bridges.ts";
import { stories } from "../app/stories.ts";
import {
  checkPoint,
  pointFormat,
  pointReason,
  pointRounding,
  roundingNote,
  displayPoint,
  amount,
} from "../app/guide.ts";
import { buildDrill, drillKeys, newDrill } from "../app/drills.ts";
import { changes, replay, intervalRows, drawInsight } from "../app/replay.ts";
const atlas = getContent();
test("每道例题有且只有一个可以跳过的中途自查，先展示已知信息", () => {
  const ids = Object.keys(atlas).flatMap((ch) =>
    atlas[ch].map((_, i) => ch + "-U" + String(i + 1).padStart(2, "0")),
  );
  assert.deepEqual(new Set(pauses.keys()), new Set(ids));
  for (const [id, { after, point: p }] of pauses) {
    const [ch, j] = id.split("-U");
    const { worked } = atlas[ch][Number(j) - 1];
    assert(Number.isInteger(after) && after > 0 && after < worked.steps.length, id);
    assert(stories[id][after] && stories[id][after + 1], id);
    assert.deepEqual(p.rows, []);
    for (const v of [p.ask, p.hint, p.why, displayPoint(p)])
      assert(v.trim().length && !/NaN|Infinity|\[object|undefined|\$\{|TODO|�/.test(v), id + " " + v);
    assert.equal(new Set([worked.question, bridges[id].ask, p.ask, p.why, p.hint]).size, 5, id);
    assert.equal(checkPoint(p, String(p.answer)), true, id);
    for (const v of ["", "1/0", "0.5%", "NaN", "--", "∞"]) assert(!checkPoint(p, v), id);
    if (p.kind === "number") {
      assert(Number.isInteger(p.digits) && p.digits >= 0 && p.digits <= 6, id);
      assert(p.digits || Number.isSafeInteger(p.answer), id);
      assert(pointFormat(p).length > 0);
      assert(checkPoint(p, p.answer.toFixed(p.digits)), id);
      for (const f of [-1, 1]) assert(!checkPoint(p, String(p.answer + f * 10 ** -p.digits)), id);
    } else {
      assert.deepEqual([p.options.length, new Set(p.options).size], [2, 2]);
      assert(!checkPoint(p, String(1 - p.answer)));
    }
  }
});
test("第 18 章逐题核对中间值及家系反例", () => {
  const check = (i, x) => assert(checkPoint(pauses.get("C18-U0" + i).point, x));
  check(1, "1/4");
  check(2, String(80 - 80 / 4));
  check(3, "1");
  check(4, "30/60");
  check(5, String(1843 - 1186));
});
test("恰好半个末位时交代精确数与四舍五入；保留旧式容差、已存数值和准确分数", () => {
  const seed = Math.imul(176, 0x9e3779b9) >>> 0;
  const p = buildDrill("C14-U02", seed).guide[1];
  assert.equal(p.answer, 7 / 640);
  assert.deepEqual(pointRounding(p), { exact: "0.0109375", decimal: "0.010938" });
  assert.match(pointReason(p), /7\/640 ≈ 0\.010938/);
  assert.match(displayPoint(p), /0\.010938$/);
  assert.match(roundingNote(p), /0\.0109375/);
  for (const x of ["7/640", "0.010937", "0.010938"]) assert(checkPoint(p, x));
  for (const x of ["0.0109369", "0.0109381"]) assert(!checkPoint(p, x));
  for (const [a, d, target] of [
    [-1.005, 2, "-1.01"],
    [0.421875, 5, "0.42188"],
    [0.6171875, 6, "0.617188"],
    [9.03125, 4, "9.0313"],
  ]) {
    const q = amount("", a, "", [], "", "", d);
    assert.equal(pointRounding(q).decimal, target);
    assert(checkPoint(q, target));
  }
  for (const v of [0, 6 / 7, 0.100000001, 0.124999, 0.125001]) {
    const q = amount("", v, "", [], "", "", 2);
    assert.equal(pointRounding(q), undefined);
    assert.equal(roundingNote(q), "");
  }
});
test("所有换数题能回看本组数据的题设、推导图和结论。下一组不借用前题答案", () => {
  for (const key of drillKeys)
    for (const seed of [0, 1, 42, 0xffffffff]) {
      const q = buildDrill(key, seed),
        before = structuredClone(q);
      const scenes = replay(q, key);
      assert.equal(scenes[0].frame, q.figure);
      assert.equal(scenes.at(-1).frame, q.proof);
      assert(scenes.length >= 3, key);
      if (q.stepFigures) {
        assert.deepEqual(
          scenes.slice(1, 1 + q.steps.length).map((s) => s.frame),
          q.stepFigures,
          key,
        );
      } else
        for (const [i, pt] of q.guide.entries()) {
          const scene = scenes[i + 1];
          assert.deepEqual(scene.frame, { ...q.figure, focus: pt.rows }, key);
          assert(scene.detail.includes(pt.ask) && scene.note === pointReason(pt));
        }
      const second = buildDrill(key, newDrill(key, 1, { seed }, () => seed / 2 ** 32).seed);
      assert.notEqual(second.prompt, q.prompt);
      for (const row of changes(q.figure, second.figure)) {
        assert(row.label && row.old !== row.now);
        assert.deepEqual(Object.keys(row), ["label", "old", "now"]);
      }
      assert.deepEqual(q, before, key);
    }
});
test("给定量对照按条件名称、出现次序、单位匹配，不靠行号猜测", () => {
  const a = {
    items: [
      ["甲", 0],
      ["乙", 1],
      ["甲", 2],
    ],
    unit: "份",
  };
  const b = {
    items: [
      ["乙", 1],
      ["甲", 2],
      ["丙", 4],
    ],
    unit: "份",
  };
  assert.deepEqual(changes(a, b), [
    { label: "甲", old: "0 份", now: "2 份" },
    { label: "丙", old: "未列", now: "4 份" },
    { label: "甲", old: "2 份", now: "未列" },
  ]);
  assert.deepEqual(changes(a, structuredClone(a)), []);
  assert.equal(changes(a, { ...a, unit: "%" }).length, 3);
});

import { createHash } from "node:crypto";
import { reviewTopics } from "../app/explorations.ts";
import { choicesFor, drillIds } from "../app/drills.ts";
test("v0.7.0 全部 458 种换数练习的 117,248 份旧记录可按原种子复现", () => {
  const h = createHash("sha256");
  const added = new Set(reviewTopics.map((x) => x.key));
  const old = drillKeys.filter((k) => !added.has(k));
  assert.equal(old.length, 458);
  for (const key of old)
    for (let i = 0; i < 256; i++) {
      const seed = i === 1 ? 0xffffffff : Math.imul(i, 0x9e3779b9) >>> 0;
      h.update(JSON.stringify([key, seed, oldWording(key, buildDrill(key, seed))]));
    }
  assert.equal(h.digest("hex"), "2a828410d13aa9968230260c9f29ecc210f58340a427d9b2b20cc2e805e7f47a");
});
test("全部小节至少两个换数入口，前十七章各补有独立解法的题型", () => {
  for (const id of drillIds) assert(choicesFor(id).length >= 2, id);
  for (let ch = 1; ch <= 17; ch++)
    assert(reviewTopics.filter((q) => q.key.startsWith("C" + String(ch).padStart(2, "0") + "-")).length >= 2);
});

import { applicableDraw, keyForVariant } from "../app/drills.ts";
test("Edwards 近似的新题按课程限定抽值，旧题仍可复现并识别越界记录", () => {
  const id = keyForVariant("C14-U05", 0);
  let outside = 0;
  for (let i = 0; i < 4096; i++) {
    const seed = Math.imul(i, 0x9e3779b9) >>> 0;
    const old = buildDrill(id, seed),
      r = () => seed / 2 ** 32;
    const x = old.guide[0].answer;
    assert.equal(applicableDraw(id, old), x >= 0.001 && x <= 0.01);
    if (x < 0.001) outside++;
    for (const p of [undefined, { seed }]) {
      const n = buildDrill(id, newDrill(id, 3, p, r).seed);
      const frequency = n.guide[0].answer;
      assert(frequency >= 0.001 && frequency <= 0.01);
      if (p) assert.notEqual(old.prompt, n.prompt);
    }
  }
  assert(outside > 0);
});

test("集合图中同一编号始终占同一列，各行按新增的元素嵌套", () => {
  const [initial, , delta] = stories["C10-U07"];
  const last = initial.rows.at(-1)[1];
  assert.deepEqual(last, ["9", "10", "14", "18", "21"]);
  let seen = [];
  for (const [i, [, row]] of initial.rows.entries()) {
    const values = row.filter((x) => x !== "·");
    assert.equal(values.length, i + 1);
    assert(row.every((v, n) => v === "·" || v === last[n]));
    assert(seen.every((v) => values.includes(v)));
    assert.deepEqual(
      values.filter((x) => !seen.includes(x)),
      [String(delta.items[i][1])],
    );
    seen = values;
  }
});

test("计数区间占满首尾两个位置，距离区间只算两端之差，投影和题目答案吻合", () => {
  const one = { items: [5, 5, 7, 7, 8, 9].map((x) => ["点", x]) };
  assert.deepEqual(
    intervalRows("C13-U01", one).map((x) => [x.start, x.width]),
    [
      [0, 20],
      [40, 20],
      [60, 40],
    ],
  );
  assert.deepEqual(
    intervalRows("C13-U05", one).map((x) => [x.start, x.width]),
    [
      [0, 0],
      [50, 0],
      [75, 25],
    ],
  );
  assert.equal(intervalRows("C13-U02", one), undefined);
  assert.equal(intervalRows("C13-U05", { items: [] }), undefined);
  for (let i = 0; i < 512; i++) {
    const seed = Math.imul(i, 0x9e3779b9) >>> 0;
    for (const key of ["C13-U01", "C13-U05"]) {
      const q = buildDrill(key, seed);
      const rows = intervalRows(key, q.figure);
      const count = key === "C13-U01";
      const extent = Math.max(...rows.map((x) => x.r)) - Math.min(...rows.map((x) => x.l)) + Number(count);
      assert(rows.every((x) => x.width > 0 && x.start >= 0 && x.start + x.width <= 100 + 1e-9));
      const span = count
        ? rows.reduce((sum, x) => sum + x.width, 0)
        : Math.max(0, Math.min(...rows.map((x) => x.start + x.width)) - Math.max(...rows.map((x) => x.start)));
      assert(Math.abs((span * extent) / 100 - q.answer) < 1e-9);
    }
  }
});

test("两格和四格复算分别使用 3∶1、9∶3∶3∶1 与等比期望，贡献逐格核对，全精度求和", () => {
  for (const [key, parts, digits] of [
    ["C02-U06", [3, 1], 2],
    ["C02-U06/example", [9, 3, 3, 1], 3],
    ["C02-U06/q0", [1, 1, 1, 1], 2],
  ]) {
    const denom = parts.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 512; i++) {
      const q = buildDrill(key, Math.imul(i, 0x9e3779b9) >>> 0);
      const { frame: f, label } = replay(q, key).at(-2);
      assert.equal(label, "逐格贡献");
      const total = q.figure.items.reduce((sum, [, v]) => sum + Number(v), 0);
      let statistic = 0;
      for (const [j, [name, value]] of q.figure.items.entries()) {
        const expected = (total * parts[j]) / denom;
        const term = (value - expected) ** 2 / expected;
        if (key === "C02-U06") {
          assert.deepEqual(f.items[j], [name, Number(term.toFixed(4))]);
          assert.deepEqual(q.proof.rows[j], [name, [value, expected, term.toFixed(4)]]);
        } else assert.deepEqual(f.rows[j], [name, [value, expected, term.toFixed(4)]]);
        statistic += term;
      }
      assert(Math.abs(q.answer - statistic) <= 0.5 * 10 ** -digits + 1e-10);
    }
  }
});

test("复算解释按当题条件显示，异型缺项、相同分母和重叠为零均有正反例", () => {
  const rules = [
    ["C07-U05", (v) => v[0] === v[1]],
    ["C07-U06", (v) => v[3] === 0],
    ["C08-U02", (v) => v[2] === 0],
    ["C11-U08/example", (v) => v[2] === 100],
  ];
  for (const [id, check] of rules) {
    const shown = new Set();
    for (let i = 0; i < 512; i++) {
      const q = buildDrill(id, Math.imul(i, 0x9e3779b9) >>> 0);
      const enabled = !!drawInsight(id, q);
      assert.equal(enabled, check(q.figure.items.map((x) => Number(x[1]))));
      shown.add(enabled);
    }
    assert.equal(shown.size, 2, id);
  }
  for (const [id, idx] of [
    ["C09-U03", [0, 2, 3]],
    ["C12-U05/example", [0, 1, 4]],
  ]) {
    for (let i = 0; i < 512; i++) {
      const q = buildDrill(id, Math.imul(i, 0x9e3779b9) >>> 0);
      const parts = idx.map((j) => Number(q.figure.items[j][1]));
      assert.equal(
        q.answer,
        parts.reduce((a, b) => a + b, 0),
      );
      assert(drawInsight(id, q).includes(parts.join(" + ") + " = " + q.answer));
    }
  }
});

import { allPitfallsMatch, checkDrill } from "../app/drills.ts";
test("两种算法碰巧得到相同数值时，解释原因，下一题优先给出能辨别的数字", () => {
  const keys = [
    "C01-U01/q1",
    "C02-U06",
    "C02-U06/q0",
    "C02-U08",
    "C03-U03/q0",
    "C03-U04/extension",
    "C03-U05/extension",
    "C05-U01",
    "C05-U06/x-map-length",
    "C05-U06/x-map-rate",
    "C14-U07/extension",
    "C15-U06/example",
    "C15-U07/q2",
    "C17-U04/extension",
  ];
  for (const key of keys) {
    let count = 0;
    for (let i = 0; i < 512; i++) {
      const seed = Math.imul(i, 0x9e3779b9) >>> 0;
      const q = buildDrill(key, seed);
      const matches = q.pitfalls.every(([x]) => checkDrill(q, String(x)));
      assert.equal(allPitfallsMatch(q), matches);
      assert.equal(!!drawInsight(key, q), matches, key);
      if (!matches) continue;
      count++;
      const next = buildDrill(key, newDrill(key, 3, { seed }, () => seed / 2 ** 32).seed);
      assert.notEqual(q.prompt, next.prompt);
      assert(!allPitfallsMatch(next), key);
    }
    assert(count > 0 && count < 512, key);
  }
});
