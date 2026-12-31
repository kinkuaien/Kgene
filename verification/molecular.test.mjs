import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  baseCounts,
  chromatinSpan,
  densityModels,
  transcriptLengths,
  translationFrame,
  lineageAt,
  framePositions,
  branchFates,
  cloneHistory,
  pathway,
} from "../labs/molecular-math.ts";

const sum = (a) => a.reduce((s, v) => s + v, 0);

test("三章19个模型与实际单元一一对应", () => {
  const codes = ["08", "09", "10"];
  const ids = codes.flatMap((c, index) => {
    const units = JSON.parse(readFileSync(new URL("../course/C" + c + ".json", import.meta.url), "utf8"));
    assert.equal(units.length, [6, 6, 7][index]);
    return units.map((_, i) => "C" + c + "-U" + String(i + 1).padStart(2, "0"));
  });
  const source = readFileSync(new URL("../labs/molecular.tsx", import.meta.url), "utf8");
  const entries = [...source.matchAll(/["'](C\d\d-U\d\d)["']\s*:\s*(\w+)/g)];
  assert.deepEqual(entries.map((m) => m[1]).sort(), ids);
  assert.equal(new Set(entries.map((m) => m[2])).size, 19);
});

test("GC从零到全部，完整双链的计数、氢键上下界和比例恒等", () => {
  for (let bp = 100; bp <= 2000; bp += 100)
    for (let f = 0; f <= 100; f += 5) {
      const n = baseCounts(bp, f);
      assert.equal(n.gc + n.at, bp);
      assert.equal(2 * (n.gc + n.at), n.total);
      assert.equal(n.gc * 100, f * bp);
      assert.equal(n.bonds, 2 * bp + n.gc);
      assert.ok(n.bonds >= 2 * bp && n.bonds <= 3 * bp);
    }
  assert.deepEqual(baseCounts(750, 44), { gc: 330, at: 420, total: 1500, bonds: 1830 });
});

test("首尾恰止于核心，每增加一颗只增加一个连接区", () => {
  assert.equal(chromatinSpan(1, 60).free, 0);
  for (let n = 2; n <= 6; n++)
    for (let gap = 20; gap <= 80; gap += 5) {
      const now = chromatinSpan(n, gap),
        before = chromatinSpan(n - 1, gap);
      assert.equal(now.bp - before.bp, 147 + gap);
      assert.equal(now.histones - before.histones, 8);
      assert.equal(now.free, (n - 1) * gap);
    }
  assert.equal(chromatinSpan(6, 38).bp, 1072);
});

test("第一轮排除全保留，第二轮区分半保留与分散", () => {
  const zero = densityModels(0);
  assert.equal(zero.mixed, 0);
  assert.equal(zero.light, 0);
  for (const lane of zero.lanes) assert.deepEqual(lane, [{ density: 1, fraction: 1 }]);
  const first = densityModels(1).lanes,
    second = densityModels(2).lanes;
  assert.deepEqual(
    first[0].map((b) => b.density),
    [1, 0],
  );
  assert.deepEqual(first[1], [{ density: 0.5, fraction: 1 }]);
  assert.deepEqual(first[2], first[1]);
  assert.deepEqual(second[1], [
    { density: 0.5, fraction: 0.5 },
    { density: 0, fraction: 0.5 },
  ]);
  assert.deepEqual(second[2], [{ density: 0.25, fraction: 1 }]);
});

test("三个密度模型守恒，按链逐轮展开可独立得到半保留模型", () => {
  let pairs = ["HH"];
  for (let n = 0; n <= 6; n++) {
    const m = densityModels(n);
    for (const lane of m.lanes) {
      assert.equal(sum(lane.map((b) => b.fraction)), 1);
      assert.equal(sum(lane.map((b) => b.fraction * b.density)) * m.total, 1);
      assert.ok(lane.every((b) => b.fraction > 0 && b.density >= 0 && b.density <= 1));
    }
    assert.equal(m.mixed, pairs.filter((p) => p === "HL").length);
    assert.equal(m.light, pairs.filter((p) => p === "LL").length);
    assert.equal(m.heavyStrandShare, 2 / (pairs.length * 2));
    pairs = pairs.flatMap(([a, b]) => [a + "L", b + "L"]);
  }
});

test("两种剪接都从同一前体开始，不把帽、尾当作模板序列", () => {
  const retained = transcriptLengths(true),
    skipped = transcriptLengths(false);
  assert.equal(retained.primary, 330);
  assert.equal(skipped.primary, retained.primary);
  assert.equal(retained.mature, 210);
  assert.equal(skipped.mature, 165);
  assert.equal(retained.removed, 120);
  assert.equal(skipped.removed, 165);
  assert.equal(retained.mature - skipped.mature, retained.parts[2]);
});

test("肽链先转移再移位，终止与释放不增加残基", () => {
  const frames = Array.from({ length: 9 }, (_, i) => translationFrame(i));
  assert.deepEqual(
    frames.map((f) => f.residues),
    [1, 1, 2, 2, 2, 3, 3, 3, 3],
  );
  assert.deepEqual(
    frames.map((f) => f.offset),
    [0, 0, 0, 1, 1, 1, 2, 2, 2],
  );
  assert.deepEqual(
    frames.map((f) => f.site),
    ["P", "P", "A", "P", "P", "A", "P", "P", "游离"],
  );
  assert.deepEqual(
    frames.filter((f) => f.incoming).map((f) => f.incoming),
    ["甘", "丝", "释放因子"],
  );
  for (const f of frames) assert.equal(f.bonds, f.residues - 1);
});

test("二倍体杂合细胞占比是变异拷贝占比的两倍", () => {
  for (let g = 1; g <= 4; g++)
    for (let i = 0; i < 2 ** g; i++) {
      const result = lineageAt(g, i);
      assert.equal(result.start, i);
      assert.equal(result.affected * 2 ** g, 16);
      assert.equal(result.copies * 2, result.share);
    }
  assert.equal(lineageAt(4, 15).copies, 1 / 32);
});

test("三位边界与局部编号分开判断，补偿后不伪造缺失的位置", () => {
  const [ref, one, three, two] = [0, 1, 2, 3].map(framePositions);
  assert.deepEqual(
    [ref, one, three, two].map((f) => f.aligned),
    [true, false, true, true],
  );
  assert.deepEqual(one.groups.slice(-1), [[12]]);
  assert.deepEqual(three.groups.slice(2), ref.groups.slice(1));
  assert.deepEqual(two.groups, [
    [1, 2, 3],
    [0, 4, 5],
    [6, 7, 9],
    [10, 11, 12],
  ]);
  assert.ok(!two.positions.includes(8));
});

test("损伤谱系中含U的分子与已固定的替换分别统计", () => {
  const unrepaired = branchFates(false),
    restored = branchFates(true);
  assert.deepEqual(unrepaired[1], ["U·A", "C·G"]);
  assert.deepEqual(unrepaired[2].toSorted(), ["C·G", "C·G", "T·A", "U·A"]);
  for (let r = 0; r <= 2; r++) assert.deepEqual(restored[r], Array(2 ** r).fill("C·G"));
});

test("重复数情境不改变增殖数，增殖差异不凭空增加重复长度种类", () => {
  for (let round = 0; round <= 4; round++) {
    const base = cloneHistory(round, false, true),
      bias = cloneHistory(round, true, true),
      stable = cloneHistory(round, true, false);
    assert.equal(base.secondShare, 0.25);
    assert.equal(bias.total, stable.total);
    assert.equal(bias.distinct, base.distinct);
    assert.equal(stable.distinct, 1);
    assert.equal(bias.secondShare, 3 ** round / (3 * 2 ** round + 3 ** round));
  }
});

test("枚举所有单、双阻断，用逐段通行结果独立核对积累和恢复", () => {
  for (let a = 0; a < 4; a++)
    for (const b of [null, 0, 1, 2, 3]) {
      if (a === b) continue;
      const model = pathway(a, b);
      const walk = (start) => {
        while (start < 4 && start !== a && start !== b) start++;
        return start;
      };
      assert.equal(model.stop, walk(0));
      const can = [0, 1, 2, 3, 4].map((i) => walk(i) === 4);
      assert.deepEqual(model.bypass, can);
      assert.equal(model.beyond, can.indexOf(true));
      assert.deepEqual(
        model.reachable,
        [0, 1, 2, 3, 4].map((i) => i <= walk(0)),
      );
    }
});
