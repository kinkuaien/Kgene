import { test } from "node:test";
import { oldWording } from "./legacy-draw.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildDrill, decodeDrill, legacyDrillKeys, drillStatus, newDrill } from "../app/drills.ts";
import {
  amount,
  checkPoint,
  displayPoint,
  isRounded,
  readGuide,
  startGuide,
  stateOf,
  usedGuide,
  validPoint,
} from "../app/guide.ts";

test("v0.4.0 的 304 种题型和 77,824 组随机数据保持一致", () => {
  const hash = createHash("sha256");
  const originalKeys = legacyDrillKeys.filter((k) => !k.startsWith("C18-"));
  assert.equal(originalKeys.length, 304);
  const full = createHash("sha256");
  let total = 0;
  for (const key of originalKeys) {
    const points = buildDrill(key, 0).guide;
    assert(points?.length === 1 || points?.length === 2, key);
    total += points.length;
    for (let k = 0; k < 256; k++) {
      const seed = k === 0 ? 0 : k === 1 ? 0xffffffff : Math.imul(k, 0x9e3779b9) >>> 0;
      const q = buildDrill(key, seed);
      full.update(JSON.stringify([key, seed, oldWording(key, q)]));
      const { guide, ...previous } = q;
      hash.update(JSON.stringify([key, seed, previous]));
      assert.equal(guide.length, points.length, key);
      for (const p of guide) {
        assert.equal(new Set(p.rows).size, p.rows.length, key);
        assert(p.rows.length > 0 && p.rows.every((i) => Number.isInteger(i) && previous.figure.items[i]), key);
        assert(checkPoint(p, String(p.answer)), key);
        if (k < 3) {
          for (const s of [p.ask, p.why, p.hint, ...(p.options ?? [])]) {
            assert(s.trim() && !/\[object|NaN|Infinity|undefined|TODO|\$\{|�/.test(s), key + " " + s);
          }
          assert.notEqual(p.why, p.hint, key);
        }
        if (p.kind === "number") {
          assert(p.digits >= 0 && p.digits <= 6 && (p.digits > 0 || Number.isInteger(p.answer)), key);
          assert(checkPoint(p, p.answer.toFixed(p.digits)), key);
          assert(!checkPoint(p, String(p.answer + 1)), key);
        } else {
          assert.equal(new Set(p.options).size, 2, key);
          assert(!checkPoint(p, String(1 - p.answer)), key);
        }
      }
    }
  }
  assert.equal(total, 378);
  // Captured before extending the v0.5.0 registry. This also protects saved checkpoints.
  assert.equal(full.digest("hex"), "3aaf33fdb8dc6a2af446b8f9562180f7bbf2df54ae895a6aacaddc1cbc22bb71");
  // Captured from the unmodified v0.4.0 package before writing the first guide.
  assert.equal(hash.digest("hex"), "980fa5b7d445e39befb87172bd890bb950778f9628beee36fc84ee5269704753");
});
test("保留准确分数、舍入边界与百分数的数值口径", () => {
  const p = amount("", 2 / 3, "", [0], "", "", 4);
  for (const input of ["2/3", "２／３", "0.6667", "０．６６６６６７", "4⁄6", "20/30", "6.667e-1"])
    assert(checkPoint(p, input), input);
  for (const input of ["", "2／", "1/0", "3/2", "2x", "0.6666", "66.67", "0.667", "1e-4000"])
    assert(!checkPoint(p, input), input);
  assert.equal(displayPoint(p), "2/3 ≈ 0.6667");
  assert.equal(displayPoint({ ...p, answer: 0.375 }), "0.3750");
  assert(!isRounded({ ...p, answer: 0.375 }));
  const pct = amount("", 12.5, "%", [1], "", "", 1);
  assert.equal(displayPoint(pct), "12.5%");
  assert(checkPoint(pct, "12.45"));
  assert(checkPoint(pct, "12.55"));
  assert(!checkPoint(pct, "1/8"));
  assert(!checkPoint(pct, "12.550001"));
  assert(!validPoint(pct, "12.5%"));
  assert(!checkPoint(amount("", 4, "个", [0], "", ""), "4.01"));
});
test("未提交的中间结果单独保存。只有通过核对的最终答案才标为已答对", () => {
  const id = "C05-U04",
    d = newDrill(id, 11, undefined, () => 0);
  const q = buildDrill(id, d.seed),
    g = startGuide(q.guide);
  d.guide = g;
  assert(!usedGuide(g));
  assert.equal(drillStatus(id, d), "未作答");
  g.items[0] = { text: String(q.guide[0].answer), mode: "check" };
  assert.equal(stateOf(q.guide[0], g.items[0]), "right");
  g.at = 1;
  g.items[1] = { text: "１２／", mode: "edit" };
  assert.equal(drillStatus(id, d), "有草稿");
  assert.deepEqual(decodeDrill(id, JSON.parse(JSON.stringify(d))), d);
  assert.equal(d.input, "");
  assert.equal(d.submitted, false);
  g.items[1] = { text: "-1", mode: "check" };
  assert.equal(stateOf(q.guide[1], g.items[1]), "retry");
  assert.equal(drillStatus(id, d), "有草稿");
  g.items[1].mode = "explain";
  assert.equal(stateOf(q.guide[1], g.items[1]), "shown");
  assert.equal(drillStatus(id, d), "有草稿");
  assert.equal(drillStatus(id, { ...d, input: "-1", submitted: true }), "待订正");
  assert.equal(drillStatus(id, { ...d, input: String(q.answer), submitted: true }), "已答对");
  assert.equal(drillStatus(id, { ...d, revealed: true }), "已看解法");
  const fresh = newDrill(id, 14, d, () => 0);
  assert.notEqual(fresh.seed, d.seed);
  assert.equal(fresh.guide, undefined);
  assert.deepEqual(decodeDrill(id, fresh), fresh);
});
test("拒绝越界步骤、损坏记录和无效选择，导入时忽略外部答案及反馈", () => {
  const id = "C01-U01",
    d = newDrill(id, 8, undefined, () => 0);
  const { guide } = buildDrill(id, d.seed);
  const g = startGuide(guide);
  assert.equal(guide[0].kind, "choice");
  const patch = (a) => ({ ...g, items: [{ ...g.items[0], ...a }, g.items[1]] });
  for (const bad of [
    null,
    0,
    [],
    {},
    { ...g, open: "false" },
    { ...g, at: -1 },
    { ...g, at: 0.5 },
    { ...g, at: 2 },
    { ...g, items: [] },
    { ...g, items: [g.items[1]] },
    { ...g, items: [null, null] },
    patch({ text: "2" }),
    patch({ text: 1 }),
    patch({ mode: "check" }),
    patch({ mode: "done" }),
    { ...g, items: [g.items[0], { text: "1/", mode: "check" }] },
    { ...g, items: [g.items[0], { text: "0".repeat(121), mode: "edit" }] },
  ])
    assert.throws(() => decodeDrill(id, { ...d, guide: bad }), /分步练习/);
  assert.deepEqual(readGuide(guide, { ...patch({ correct: true, why: "伪造" }), answer: 1 }), g);
  assert(!usedGuide(g));
  assert.equal(stateOf(guide[0], { text: "0", mode: "check" }), "retry");
  assert.equal(stateOf(guide[0], { text: "1", mode: "check" }), "right");
});
