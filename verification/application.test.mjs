import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { getContent, readJSON, sources } from "../bin/content.mjs";
import { stories } from "../app/stories.ts";
import { annotations } from "../app/source-notes.ts";
import { drillKeys, choicesFor } from "../app/drills.ts";
import { investigations, topicsIn } from "../app/explorations.ts";
import {
  square,
  tissue,
  descendants,
  familyCounts,
  margins,
  projectGroups,
  totalProjects,
  groupShare,
} from "../labs/application-math.ts";
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, x + " != " + y);

test("18 章的五段目录、教材索引与独立练习相互定位，页序保留原文件的封面和末页", () => {
  const { C18 } = getContent();
  assert.equal(sources.find((s) => s.id === "C18").count, 38);
  assert.deepEqual(
    C18.map((u) => [u.start, u.end]),
    [
      [1, 12],
      [13, 18],
      [19, 23],
      [24, 27],
      [28, 38],
    ],
  );
  const readings = readJSON("course/readings.json").units;
  const references = [
    [419, 351],
    [420, 464],
    [423, 170],
    [431, 548],
    [401, 448],
  ];
  for (const [i, u] of C18.entries()) {
    const id = "C18-U0" + (i + 1);
    assert.deepEqual([readings[id].zh.pdf, readings[id].en.pdf], references[i]);
    assert(u.blocks.length === 5 && u.questions.length === 3 && u.explore.items.length === 5);
    const slides = new Set(u.blocks.flatMap((b) => b.pages));
    for (let p = Math.max(2, u.start); p <= Math.min(u.end, 37); p++) assert.ok(slides.has(p), id + " p" + p);
    assert.equal(u.worked.steps.length + 1, stories[id].length);
    const topics = topicsIn(id);
    assert.ok(topics.length >= 2);
    for (const t of topics) {
      assert.ok(t.refs.slides.every((p) => p >= u.start && p <= u.end));
      assert.equal(
        choicesFor(id).some((x) => x.key === t.key),
        t.kind === "numeric",
      );
    }
  }
  assert.equal(drillKeys.filter((k) => k.startsWith("C18-")).length, 18);
  assert.equal(investigations.filter((t) => t.key.startsWith("C18-")).length, 15);
  assert.equal(Object.keys(annotations).filter((k) => k.startsWith("C18-")).length, 11);
});

test("保留 v0.6.0 原有 1184 个偏移、长度和顺序，18 章新增 19 个图页，保留 19 页索引", () => {
  const current = readJSON("planning/page-index.json");
  const old = Object.entries(current.pages).filter(([k]) => !k.startsWith("C18-"));
  const added = Object.keys(current.pages)
    .filter((k) => k.startsWith("C18-"))
    .map((k) => Number(k.slice(-3)));
  assert.deepEqual(added, [2, 3, 7, 8, 9, 10, 11, 13, 18, 19, 20, 22, 24, 25, 26, 27, 28, 29, 30]);
  assert.equal(old.length, 1184);
  assert.equal(
    old.at(-1)[1].reduce((a, b) => a + b),
    147465312,
  );
  const digest = "baec36261e6c39fa2327b14feae1cfdfdf669e9f61fd3c0e39419913e4cca156";
  assert.equal(
    createHash("sha256")
      .update(JSON.stringify({ pages: Object.fromEntries(old), size: 147465312, digest }))
      .digest("hex"),
    "a0c7b5fc773ebf125429951f8e3385634e41d856c376fdcc4eec34b1a548b448",
  );
  assert.ok(readFileSync("app/storage.ts", "utf8").includes("slides/" + digest));
});

test("花色四格与零次概率对照，每个样本量独立计算", () => {
  for (const diff of [false, true]) {
    let none = 1;
    for (let n = 1; n <= 32; n++) {
      const q = square(diff, n);
      assert.deepEqual(
        q.cells.map((c) => c.genotype),
        diff ? ["AABB", "AABb", "AaBB", "AaBb"] : ["A/A", "A/a₂", "a₁/A", "a₁/a₂"],
      );
      assert.deepEqual(
        q.cells.map((c) => c.pale),
        [false, false, false, !diff],
      );
      assert.equal(q.expected, diff ? 0 : n / 4);
      none *= diff ? 1 : 3 / 4;
      close(q.none, none);
    }
  }
});

test("根、叶权重从零到全部，整株变化等于局部差的加权和", () => {
  for (let r = 0; r <= 100; r += 5)
    for (let l = 0; l <= 100; l += 5)
      for (let w = 0; w <= 100; w += 5) {
        const q = tissue(r, l, w);
        close(q.total, l + ((r - l) * w) / 100);
        close(q.a + q.b, q.total);
        close(q.r + q.l, q.difference);
        if (r === l) assert.equal(q.total, l);
        assert(q.total <= Math.max(r, l) && q.total >= Math.min(r, l));
      }
  const ex = tissue(40, 80, 25);
  assert.equal(ex.r, -7.5);
  assert.equal(ex.l, 7.5);
  assert.equal(ex.total, 70);
});

test("第 22 页的题设图在轻量版可独立核对，标记 B 的反例在所选记录中为零", () => {
  assert.deepEqual(
    descendants.map((x) => (x.present ? 1 : 0)),
    [1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0],
  );
  assert.deepEqual(
    stories["C18-U03"][0].rows.map((r) => r[1]),
    [
      ["1/1 2/2", "3/3 3/3"],
      ["1/2 1/1 2/2", "4/4 4/4 4/4"],
      ["1/1 1/2", "3/3 3/3"],
      ["2/2 1/2", "4/4 3/4"],
      ["2/2", "3/3"],
      ["2/2", "4/4"],
    ],
  );
  for (const [key, counts] of [
    [
      "A",
      [
        [2, 1],
        [1, 2],
        [2, 3],
      ],
    ],
    [
      "B",
      [
        [5, 0],
        [0, 1],
        [0, 5],
      ],
    ],
  ]) {
    assert.deepEqual(
      familyCounts(key).map((g) => [g.filled, g.hollow]),
      counts,
    );
  }
  assert.match(annotations["C18-P022"], /11 人不能直接换成 11 次/);
});

test("病例对照的整列扩充不改变 OR，只有队列才返回两组风险", () => {
  for (let a = 5; a < 60; a += 5)
    for (let scale = 1; scale <= 4; scale++) {
      const cases = margins(false, a, scale),
        cohort = margins(true, a, scale);
      const p = a / (a + 30 * scale),
        q = (60 - a) / (60 - a + 60 * scale);
      assert.equal(cases.risks, null);
      close(cases.odds, a / (60 - a) / 0.5);
      close(cases.odds, cohort.odds);
      close(cohort.risks.p, p);
      close(cohort.risks.q, q);
      close(cohort.risks.ratio, p / q);
      close(cohort.risks.delta, 100 * (p - q));
    }
  assert.equal(margins(false, 40, 1).odds, 4);
  close(margins(true, 40, 1).risks.ratio, 16 / 7);
  assert.equal(margins(true, 35, 1).risks.delta.toFixed(2), "24.43");
});

test("第 30 页按十类原计数复算，并单列两处与图中整数百分比不符的项目", () => {
  const a = projectGroups.map((_, i) => groupShare(i));
  assert.deepEqual(
    a.map((g) => g.count),
    [1186, 161, 155, 147, 36, 28, 13, 25, 50, 42],
  );
  assert.equal(totalProjects, 1843);
  assert.deepEqual(
    a.map((g) => g.label),
    [65, 9, 8, 8, 2, 2, 1, 1, 3, 1],
  );
  assert.deepEqual(
    a.filter((g) => !g.matches).map((g) => [g.name, g.nearest]),
    [
      ["肿瘤", 64],
      ["健康志愿者", 2],
    ],
  );
  assert.equal(a[0].share.toFixed(2), "64.35");
  close(
    a.reduce((s, x) => s + x.share, 0),
    100,
  );
  assert.match(annotations["C18-P030"], /64\.35%.*65%.*2\.28%/);
});
