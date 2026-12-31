import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  cisTrans,
  sugars,
  translation,
  silence,
  methylation,
  corePosition,
  binding,
  transposition,
  cointegrates,
  mosaic,
  recombination,
  transcript,
  ancestor,
  splice,
  chooseExon,
  intersection,
  contact,
  parentalLoss,
  steadyState,
} from "../labs/regulation-math.ts";

test("实际教学单元都登记一次且有独立组件", () => {
  const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const expected = [11, 12, 13].flatMap((n) =>
    JSON.parse(read("course/C" + n + ".json")).map((_, i) => "C" + n + "-U" + String(i + 1).padStart(2, "0")),
  );
  const registry = Array.from(read("labs/regulation.tsx").matchAll(/"(C1[123]-U\d\d)"\s*:\s*(\w+)/g));
  assert.deepEqual(registry.map((r) => r[1]).sort(), expected);
  assert.equal(new Set(registry.map((r) => r[2])).size, 22);
});

test("正常与超阻遏蛋白可作用于任一正常位点，Oᶜ 只影响本地", () => {
  for (const site of [0, 1, 2]) {
    assert.deepEqual(cisTrans(0, site, 0).blocked, [false, false]);
    assert.deepEqual(cisTrans(1, site, 1).blocked, [false, false]);
    for (const state of [cisTrans(1, site, 0), cisTrans(2, site, 0), cisTrans(2, site, 1)]) {
      assert.deepEqual(state.blocked, [site !== 1, site !== 2]);
    }
  }
});
test("两种糖的四种组合中只有一组强转录", () => {
  assert.deepEqual(
    [0, 1].flatMap((l) => [0, 1].map((g) => sugars(l, g).level)),
    [0, 0, 2, 1],
  );
  assert.equal(sugars(0, 0).activated, true);
  assert.equal(sugars(1, 1).blocked, false);
});
test("核糖体滞留、成熟模板减少与翻译减弱有不同的读数", () => {
  assert.deepEqual(translation(8, 25, 60), { complete: 6, occupied: 6 });
  assert.deepEqual(translation(8, 25, 120), { complete: 6, occupied: 12 });
  assert.deepEqual(translation(4, 100, 120), { complete: 0, occupied: 0 });
  assert.deepEqual(silence(50, 50, true), { rna: 50, yieldPerRNA: 50, protein: 25 });
  assert.equal(silence(25, 25, false).protein, 100);
  assert.equal(silence(50, 100, true).protein, silence(100, 50, true).protein);
});
test("半保留复制逐链追踪，分开计算双链位点和目标 C 的阳性比例", () => {
  for (let r = 0; r <= 4; r++)
    for (let m = 0; m <= 4; m++) {
      const { copies, full, half, bare, marked, any } = methylation(r, m);
      const n = 2 ** r,
        undone = Math.max(0, r - m);
      assert.equal(copies.length, n);
      assert.equal(full + half + bare, n);
      assert.equal(marked, 2 ** -undone);
      assert.equal(any, Math.min(1, 2 ** (1 - undone)));
      assert.equal(full, undone ? 0 : n);
      assert.equal(
        copies.flat().reduce((a, b) => a + b),
        2 ** (Math.min(m, r) + 1),
      );
    }
  assert.equal(methylation(1, 0).half, 2);
});
test("核小体包裹长度和标记位点两端包含关系", () => {
  for (let pos = 80; pos <= 320; pos++) {
    const { left, right, covered } = corePosition(pos);
    assert.equal(right - left + 1, 147);
    assert.equal(covered, pos >= 127 && pos <= 273);
  }
});
test("结合上限同时受容量、分子数、区室分隔约束", () => {
  assert.deepEqual(binding(2, 3, 20, true), { capacity: 6, bound: 6, free: 14 });
  assert.deepEqual(binding(6, 4, 8, true), { capacity: 24, bound: 8, free: 0 });
  assert.deepEqual(binding(6, 4, 8, false), { capacity: 24, bound: 0, free: 8 });
  assert.equal(binding(0, 4, 1, true).free, 1);
});
test("剪切粘贴的净增为零，复制型 DNA 与逆转座都能净增", () => {
  for (let n = 0; n <= 5; n++)
    for (const route of [0, 1, 2]) {
      const r = transposition(5, n, route);
      assert.equal(r.total, 5 + n - r.empty);
      assert.equal(r.total, route ? 5 + n : 5);
      assert.equal(r.empty + r.retained, n);
    }
});
test("共整合体解离改变分子数，元件拷贝在此前就已复制", () => {
  for (let joined = 0; joined <= 6; joined++)
    for (let resolved = 0; resolved <= 6; resolved++) {
      const s = cointegrates(6, joined, resolved);
      assert.equal(s.original + s.linked + s.separated, 6);
      assert.equal(s.copies, 6 + joined);
      assert.equal(s.molecules, 2 * (s.original + s.separated) + s.linked);
      assert.equal(s.linked, Math.max(0, joined - resolved));
    }
});
test("着色克隆按 2 的幂增长，四区不重叠，切出后功能丧失则无色", () => {
  for (let d = 0; d <= 6; d++)
    for (let n = 1; n <= 4; n++) {
      const r = mosaic(d, n, true);
      assert.equal(r.painted.size, n * 2 ** d);
      assert.equal(r.share, (n * 2 ** d) / 256);
      for (let i = 0; i < 4; i++) {
        const size = r.cells.filter((p, k) => p.region === i && r.painted.has(k)).length;
        assert.equal(size, i < n ? 2 ** d : 0);
      }
      assert.equal(mosaic(d, n, false).painted.size, 0);
    }
  assert.equal(mosaic(5, 1, true).share, mosaic(3, 4, true).share);
});
test("同向重复留下单份，反向重复倒位不减长", () => {
  for (const length of [2, 6, 12])
    for (const repeat of [1, 2, 4]) {
      for (const inverted of [true, false]) {
        const r = recombination(length, repeat, inverted);
        assert.equal(r.original, r.lost + r.linear);
        assert.equal(r.lost, inverted ? 0 : length + repeat);
        if (!inverted) assert.equal(r.linear, 7 + repeat);
      }
    }
});
test("转录本改变方向只改变顺序，跳过中段才改变长度", () => {
  assert.deepEqual(transcript(true, false).order, [0, 1, 2]);
  assert.deepEqual(transcript(true, true).order, [2, 1, 0]);
  assert.deepEqual(transcript(false, true).order, [2, 0]);
  for (const keep of [true, false])
    for (const reverse of [true, false]) {
      const t = transcript(keep, reverse);
      assert.equal(t.mature, keep ? 360 : 280);
      assert.equal(t.mature + t.removed, 600);
    }
});
test("先复制有四对旁系两对直系，后复制有一对旁系两对直系", () => {
  for (const early of [true, false]) {
    const n = early ? 4 : 3,
      counts = [0, 0];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const r = ancestor(early, i, j);
        counts[Number(r.duplication)]++;
        assert.deepEqual(r, ancestor(early, j, i));
      }
    assert.deepEqual(counts, early ? [2, 4] : [2, 1]);
  }
  assert.equal(ancestor(true, 0, 3).duplication, true);
  assert.equal(ancestor(false, 1, 2).duplication, false);
});
test("枚举 32 组片段和两个首段，联动与互斥规则在任意切换后均成立", () => {
  for (const mode of [0, 1, 2]) {
    const values = new Set();
    for (let m = 0; m < 32; m++)
      for (const p of [0, 1]) {
        const r = splice(m, mode, p);
        values.add([p, ...r.indices].join("-"));
        assert.equal(r.count, mode ? 32 : 64);
        assert.equal(
          r.nt,
          (p ? 120 : 90) +
            150 +
            [30, 45, 60, 75, 90].reduce((sum, len, i) => sum + ((r.chosen >> i) & 1) * len, 0),
        );
        for (let i = 0; i < 5; i++) {
          const next = chooseExon(r.chosen, mode, i);
          assert.equal(splice(next, mode, p).chosen, next);
          assert.equal(chooseExon(next, mode, i), r.chosen);
          if (mode) assert.equal(Boolean(next & 1) === Boolean(next & 2), mode === 1);
        }
      }
    assert.equal(values.size, mode ? 32 : 64);
  }
});
test("区间交集分别处理空集、共端点、有长度却没有候选和多个候选", () => {
  const shared = (l, r) =>
    intersection([
      [2, 13],
      [l, 15],
      [0, r],
    ]);
  assert.equal(shared(12, 4).empty, true);
  assert.deepEqual(shared(6, 6), { left: 6, right: 6, empty: false, length: 0, candidates: [6] });
  assert.deepEqual(shared(4, 5).candidates, []);
  assert.deepEqual(shared(1, 14).candidates, [3, 6, 9, 12]);
  for (let a = 1; a <= 14; a++)
    for (let b = 1; b <= 14; b++) {
      const r = shared(a, b);
      assert.deepEqual(
        r.candidates,
        [3, 6, 9, 12].filter((n) => n >= a && n <= b),
      );
      assert.ok(r.length >= 0);
    }
});
test("接触矩阵对称，固定距离背景下只有选中的区段对额外富集", () => {
  for (let k = 1; k <= 5; k++)
    for (let g = 1; g <= 5; g++) {
      let n = 0;
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const r = contact(i, j, k, g);
          assert.deepEqual(r, contact(j, i, k, g));
          assert.equal(r.observed / r.baseline, r.ratio);
          if (r.ratio > 1) n++;
        }
      assert.equal(n, g > 1 ? 2 : 0);
    }
});
test("相同剂量可因亲本来源与组织差异而改变表达", () => {
  assert.equal(parentalLoss(0, true).b, 60);
  assert.equal(parentalLoss(1, true).a, 0);
  assert.equal(parentalLoss(1, true).b, 60);
  assert.equal(parentalLoss(2, true).b, 0);
  assert.equal(parentalLoss(1, false).b, 30);
  assert.equal(parentalLoss(2, false).b, 30);
});
test("恒定合成与一级降解模型以相对速率计算稳态", () => {
  assert.deepEqual(steadyState(150, 100, 150), { synthesis: 150, protein: 100 });
  assert.equal(steadyState(200, 50, 100).protein, 100);
  assert.equal(steadyState(200, 150, 50).protein, 600);
  assert.equal(steadyState(50, 50, 200).protein, 12.5);
});
