import { test } from "node:test";
import assert from "node:assert/strict";
import { sum } from "../labs/math.ts";
import {
  bodyParts,
  cmsModel,
  contexts,
  eyeTrace,
  fate,
  floralWhorls,
  flowerVariants,
  fungalRecords,
  leafCohort,
  maternalSignals,
  patterns,
  responseEdge,
  segmentMap,
  shellGenotypes,
  shellLineage,
  signalAt,
  stages,
  tissue,
  transitionStages,
  vulvaPattern,
} from "../labs/development-math.ts";

function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-10, a + " ≠ " + b);
}

test("紫茉莉独立取样的两端和混合概率，单份时不出现花斑", () => {
  for (let i = 0; i <= 20; i++)
    for (let n = 1; n <= 8; n++) {
      const p = i / 20,
        data = leafCohort(p, n, 12);
      near(data.expected[0], p ** n);
      near(data.expected[2], (1 - p) ** n);
      near(sum(data.expected), 1);
      near(data.expected[1], 1 - p ** n - (1 - p) ** n);
      assert.equal(sum(data.observed), 24);
      assert.ok(data.draws.every((k) => Number.isInteger(k) && k >= 0 && k <= n));
      if (n === 1) assert.equal(data.observed[1], 0);
    }
  assert.deepEqual(leafCohort(0, 4, 8).observed, [0, 0, 24]);
  assert.deepEqual(leafCohort(1, 4, 8).observed, [24, 0, 0]);
  assert.deepEqual(leafCohort(0.5, 3, 12).expected, [0.125, 0.75, 0.125]);
  assert.deepEqual(leafCohort(0.5, 3, 12), leafCohort(0.5, 3, 12));
  assert.notDeepEqual(leafCohort(0.5, 3, 12).draws, leafCohort(0.5, 3, 13).draws);
});

test("核位点始终二比二，脉孢菌胞质传递随方向整体翻转", () => {
  for (let shift = 0; shift < 3; shift++) {
    const a = fungalRecords(true, shift),
      b = fungalRecords(false, shift);
    assert.deepEqual(a.nuclear, b.nuclear);
    assert.equal(a.nuclear.filter(Boolean).length, 2);
    assert.ok(a.cytoplasmic.every(Boolean));
    assert.ok(!b.cytoplasmic.some(Boolean));
  }
});

test("核质六格合计为一，只有 S 与 rr 同时出现才不育", () => {
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 20; j++) {
      const r = i / 20,
        s = j / 20,
        { rows, sterile } = cmsModel(r, s);
      near(sum(rows.flat()), 1);
      near(sum(rows[1]), s);
      near(rows[0][0] + rows[1][0], r * r);
      near(rows[0][1] + rows[1][1], 2 * r * (1 - r));
      near(sterile, s * (1 - r) ** 2);
      near(sterile, rows[1][2]);
    }
  assert.equal(cmsModel(0, 1).sterile, 1);
  assert.equal(cmsModel(1, 1).sterile, 0);
});

test("严格组织阈值对恰好相等、零及上界的处理", () => {
  assert.equal(tissue(60, 55).expressed, true);
  assert.equal(tissue(70, 75).expressed, false);
  for (let v = 0; v <= 100; v++) {
    assert.equal(tissue(v, v).expressed, false);
    if (v) assert.equal(tissue(v, v - 1).expressed, true);
  }
});

test("螺旋向随产卵者，F₁ 自交后代按等窝大小计算联合分布", () => {
  const [first, second, third] = shellLineage("dd", "DD");
  assert.deepEqual(first.left, [0, 1, 0]);
  assert.deepEqual(second.right, [0.25, 0.5, 0.25]);
  assert.deepEqual(third.left, [0, 0, 0.25]);
  assert.deepEqual(third.right, [0.375, 0.25, 0.125]);
  assert.deepEqual(shellLineage("DD", "dd")[0].right, [0, 1, 0]);
  for (const m of shellGenotypes)
    for (const f of shellGenotypes) {
      const line = shellLineage(m, f),
        reverse = shellLineage(f, m);
      assert.deepEqual(line[0].genotypes, reverse[0].genotypes);
      assert.deepEqual(line.slice(1), reverse.slice(1));
      for (const [i, g] of line.entries()) {
        near(sum(g.genotypes), 1);
        near(sum(g.right) + sum(g.left), 1);
        near(sum(g.left), i ? line[i - 1].genotypes[2] : Number(m === "dd"));
        if (i > 0) assert.equal(g.left[0] + g.left[1], 0);
      }
    }
});

test("母源轴上 Bicoid 递减，翻译未受抑时 Caudal 在轴上均匀", () => {
  for (let t = 0; t < transitionStages.length; t++) {
    for (let x = 0; x < 100; x++) {
      const p = maternalSignals(t, x / 100, true),
        q = maternalSignals(t, (x + 1) / 100, true);
      assert.ok(p.bcd >= q.bcd && p.cad <= q.cad);
      near(maternalSignals(t, x / 100, false).cad, transitionStages[t].cad);
      assert.ok(p.cad <= transitionStages[t].cad);
    }
  }
  assert.deepEqual(maternalSignals(0, 0.2, true), { bcd: 0, cad: 0 });
});

test("特化和决定在中性环境相似，在有效的另一种诱导下不同", () => {
  const expected = [
    ["肌肉", "未定", "表皮"],
    ["肌肉", "肌肉", "表皮"],
    ["肌肉", "肌肉", "肌肉"],
    ["肌肉", "肌肉", "肌肉"],
  ];
  stages.forEach((stage, i) =>
    assert.deepEqual(
      contexts.map((c) => fate(stage, c)),
      expected[i],
    ),
  );
});

test("位置阈值处理全零输入、恰达前端、无交点和全轴满足", () => {
  assert.equal(responseEdge(0, 0), 100);
  assert.equal(responseEdge(0, 1), null);
  assert.equal(responseEdge(60, 60), 0);
  assert.equal(responseEdge(100, 70), 30);
  assert.equal(signalAt(100, 45), 55);
  for (let a = 0; a <= 100; a++)
    for (let t = 0; t <= 100; t++) {
      const edge = responseEdge(a, t);
      if (t > a) assert.equal(edge, null);
      else if (t === 0) assert.equal(edge, 100);
      else {
        assert.ok(edge >= 0 && edge < 100);
        near(signalAt(a, edge), t);
      }
    }
});

test("重复单元在连片缺失、交替缺失、段内缺失时分别保留 10、7、14 个位置", () => {
  for (let i = 0; i <= 10; i++) {
    const gap = segmentMap(patterns[0], i);
    assert.equal(gap.filter((x) => x === "完整").length, 10);
    assert.deepEqual(gap.slice(i, i + 4), Array(4).fill("缺失"));
  }
  for (const index of [0, 1]) {
    const gap = segmentMap(patterns[1], index);
    assert.equal(gap.filter((x) => x === "缺失").length, 7);
    assert.ok(gap.every((x, i) => (x === "缺失") === (i % 2 === index)));
    assert.ok(segmentMap(patterns[2], index).every((x) => x === (index ? "后部保留" : "前部保留")));
  }
});

test("头部变化不增加翅对数，第三胸节身份变化以翅样结构取代平衡棒", () => {
  for (const legs of [true, false])
    for (const wings of [true, false]) {
      const p = bodyParts(legs, wings);
      assert.equal(p.head, legs ? "腿样附肢" : "触角");
      assert.equal(p.wingPairs + p.halterePairs, 2);
      assert.equal(p.third, wings ? "翅样附肢" : "平衡棒");
      assert.equal(p.wingPairs, wings ? 2 : 1);
    }
});

test("经典花四轮满足 A 与 C 拮抗扩展，缺 B 仅影响中间两轮", () => {
  const patterns = [
    ["萼片", "花瓣", "雄蕊", "心皮"],
    ["心皮", "雄蕊", "雄蕊", "心皮"],
    ["萼片", "萼片", "心皮", "心皮"],
    ["萼片", "花瓣", "花瓣", "萼片"],
  ];
  flowerVariants.forEach((v, i) => {
    const ws = floralWhorls(v);
    assert.deepEqual(
      ws.map((w) => w.organ),
      patterns[i],
    );
    assert.deepEqual(
      ws.map((w) => w.changed),
      patterns[i].map((o, j) => o !== patterns[0][j]),
    );
  });
});

test("线虫的强诱导和侧向诱导分开，侧向输入缺失时不强判次级", () => {
  assert.deepEqual(
    vulvaPattern(6, true).map((p) => p.identity),
    ["三级", "三级", "次级", "初级", "次级", "三级"],
  );
  for (let i = 4; i <= 7; i++) {
    assert.equal(vulvaPattern(i, true).filter((c) => c.identity === "次级").length, 2);
    assert.equal(vulvaPattern(i, false).filter((c) => c.identity === "待定").length, 2);
    assert.equal(vulvaPattern(i, false).find((c) => c.identity === "初级").cell, i);
  }
});

test("短脉冲能否维持网络活动取决于组织响应与反馈同时存在", () => {
  for (const start of [true, false])
    for (const can of [true, false])
      for (const loop of [true, false]) {
        const trace = eyeTrace(start, can, loop);
        assert.equal(trace.length, 5);
        assert.deepEqual(trace[0], { up: start, down: false });
        assert.equal(trace[1].down, start && can);
        assert.equal(trace[4].down, start && can && loop);
        assert.equal(trace[4].up, start && can && loop);
      }
});
