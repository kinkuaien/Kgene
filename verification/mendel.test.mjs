import { test } from "node:test";
import assert from "node:assert/strict";
import {
  actions,
  bloodCross,
  bloodGenes,
  bloodName,
  branchTotals,
  chiTail,
  complementGroups,
  familyEvidence,
  fitCounts,
  heights,
  mergeTraits,
  negativeD,
  pairs,
  registration,
  rhPairs,
  seedKind,
  spots,
  twoTraits,
} from "../labs/mendel-math.ts";

function near(value, expected, epsilon = 1e-12) {
  assert.ok(Math.abs(value - expected) <= epsilon, value + " ≠ " + expected);
}
const total = (numbers) => numbers.reduce((a, b) => a + b, 0);

test("双因子棋盘按父方配子合并等权列，保留单格基因型", () => {
  const self = twoTraits("YyRr");
  assert.deepEqual(self.frequencies, [9, 3, 3, 1]);
  assert.deepEqual(self.rows, ["YR", "Yr", "yR", "yr"]);
  assert.equal(self.grid[0][3], "YyRr");
  assert.equal(self.all.filter((g) => g === "YyRr").length, 4);
  assert.equal(seedKind("yyRr"), "绿圆");
  const single = twoTraits("Yyrr");
  assert.deepEqual(single.columns, ["Yr", "yr"]);
  assert.deepEqual(single.frequencies, [3, 3, 1, 1]);
  const back = twoTraits("yyrr");
  assert.deepEqual(back.frequencies, [1, 1, 1, 1]);
  assert.deepEqual(back.all, ["YyRr", "Yyrr", "yyRr", "yyrr"]);
});

test("分枝图所有端点与独立路径枚举一致，包括零次和全部命中", () => {
  for (const p of [0.25, 0.5])
    for (let n = 1; n <= 5; n++) {
      const paths = Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, "0"));
      for (let k = 0; k <= n; k++)
        for (const more of [true, false]) {
          const accepted = paths.filter((path) => {
            const x = path.split("1").length - 1;
            return more ? x >= k : x === k;
          });
          const mass = total(
            accepted.map((path) => [...path].reduce((v, x) => v * (x === "1" ? p : 1 - p), 1)),
          );
          const result = branchTotals(n, k, p, more);
          assert.equal(result.paths, accepted.length);
          near(result.probability, mass);
          if (!more) near(result.pathWeight * result.paths, mass);
        }
    }
});

test("两类 Pearson 与连续性校正，越过显著性界线和半单位截断", () => {
  const red = fitCounts([305, 95], [3, 1], false);
  assert.deepEqual(red.expected, [300, 100]);
  near(red.statistic, 1 / 3);
  near(red.p, 0.5637028616507731);
  near(fitCounts([305, 95], [3, 1], true).statistic, 0.27);
  assert.ok(fitCounts([60, 40], [1, 1], false).p < 0.05);
  assert.ok(fitCounts([60, 40], [1, 1], true).p > 0.05);
  assert.equal(fitCounts([30, 10], [3, 1], true).statistic, 0);
  assert.equal(fitCounts([31, 10], [3, 1], true).statistic, 0);
  assert.equal(fitCounts([10, 11], [1, 1], true).p, 1);
});

test("四类固定比例不做连续性校正，期望数不取整", () => {
  const leaves = fitCounts([247, 90, 83, 34], [9, 3, 3, 1], true);
  assert.deepEqual(leaves.expected, [255.375, 85.125, 85.125, 28.375]);
  assert.equal(leaves.corrected, false);
  assert.equal(leaves.df, 3);
  near(leaves.statistic, 1.7219774840920214);
  near(leaves.p, 0.6320588024328261);
  const peas = fitCounts([315, 101, 108, 32], [9, 3, 3, 1], false);
  near(peas.statistic, 0.4700239808153477);
  near(peas.p, 0.9254258951036158);
  assert.ok(leaves.terms[3] > leaves.terms[0]);
});

test("卡方右尾在分段点连续，极值、小期望数与非法计数受保护", () => {
  for (const [df, critical] of [
    [1, 3.841458820694124],
    [3, 7.814727903251179],
  ]) {
    near(chiTail(critical, df), 0.05);
    near(chiTail(3 - 1e-12, df), chiTail(3 + 1e-12, df));
    assert.equal(chiTail(0, df), 1);
    assert.equal(chiTail(1e5, df), 0);
    let last = 1;
    for (let i = 0; i <= 200; i++) {
      const p = chiTail(i * 0.12, df);
      assert.ok(p >= 0 && p <= last);
      last = p;
    }
  }
  for (const obs of [[0, 0], [0, -1], [0, 1.5], [1, NaN], [10000, 0], [2]]) {
    assert.equal(fitCounts(obs, [3, 1], true), null);
  }
  assert.equal(fitCounts([15, 4], [3, 1], false).p, null);
  assert.equal(fitCounts([15, 5], [3, 1], false).p, 1);
  assert.equal(fitCounts([0, 80, 0, 0], [9, 3, 3, 1], false).reliable, true);
  assert.ok(fitCounts([0, 9999], [1, 1], false).p < 1e-30);
});

test("家系按共享亲本更新，已知 Aa 后独立传递", () => {
  near(familyEvidence(true, 0, false).next, 1 / 6);
  near(familyEvidence(true, 1, false).posterior, 3 / 5);
  for (let n = 0; n <= 5; n++) {
    const weight = 2 * (3 / 4) ** n;
    near(familyEvidence(true, n, false).posterior, weight / (1 + weight));
    near(familyEvidence(true, n, true).next, 0.25);
    near(familyEvidence(false, n, false).next, 0.25);
    near(familyEvidence(false, n, true).posterior, 1);
  }
});

test("登记率改变不重抽原样本，增加样本保留已有前缀", () => {
  const all = registration(250, 1, 0),
    none = registration(250, 0, 0),
    part = registration(250, 0.6, 0);
  assert.equal(none.totalRecessive, all.totalRecessive);
  assert.equal(none.recordedRecessive, 0);
  assert.equal(all.recorded, 250);
  assert.equal(none.recorded, 250 - all.totalRecessive);
  assert.equal(part.recorded, none.recorded + part.recordedRecessive);
  near(part.expected, 1 / 6);
  assert.deepEqual(registration(1000, 0.6, 0).points.slice(0, part.points.length), part.points);
  assert.ok(part.points.every((p) => p.observed <= p.original));
});

test("ABO 全部 36 种亲本组合与 Rh 简化分离", () => {
  assert.equal(bloodName("AB"), "IᴬIᴮ");
  for (const a of bloodGenes)
    for (const b of bloodGenes) {
      const forward = bloodCross(a, b);
      assert.deepEqual(forward.outcomes, bloodCross(b, a).outcomes);
      const oracle = [0, 0, 0, 0];
      for (const m of a)
        for (const f of b) {
          const alleles = new Set([m, f]);
          oracle[alleles.has("A") ? (alleles.has("B") ? 2 : 0) : alleles.has("B") ? 1 : 3]++;
        }
      assert.deepEqual(forward.outcomes, oracle);
    }
  assert.deepEqual(bloodCross("AB", "ii").outcomes, [2, 2, 0, 0]);
  assert.deepEqual(bloodCross("Ai", "Bi").outcomes, [1, 1, 1, 1]);
  assert.deepEqual(rhPairs.map(negativeD), [1, 2, 0, 4]);
  near(((bloodCross("Ai", "Bi").outcomes[2] / 4) * negativeD(rhPairs[0])) / 4, 1 / 16);
});

test("七种互作在自交式双杂合组合和双隐性测交中均守恒", () => {
  const standard = [
    [9, 3, 3, 1],
    [9, 7],
    [9, 6, 1],
    [15, 1],
    [12, 3, 1],
    [9, 3, 4],
    [13, 3],
  ];
  const back = [
    [1, 1, 1, 1],
    [1, 3],
    [1, 2, 1],
    [3, 1],
    [2, 1, 1],
    [1, 1, 2],
    [3, 1],
  ];
  assert.equal(actions.length, standard.length);
  for (const i of actions.keys()) {
    for (const compare of [false, true]) {
      const result = mergeTraits(i, compare);
      assert.deepEqual(result.totals, (compare ? back : standard)[i]);
      assert.equal(total(result.totals), result.denominator);
    }
  }
  assert.deepEqual(mergeTraits(5, false).labels, ["B_E_", "B_ee", "bbE_", "bbee"]);
  assert.deepEqual(mergeTraits(6, false).labels, ["I_Y_", "I_yy", "iiY_", "iiyy"]);
});

test("互补群枚举不重数，区分信息不足、唯一分组和传递矛盾", () => {
  const empty = Array(10).fill(0);
  const all = complementGroups(empty);
  assert.equal(all.possible.length, 52);
  assert.deepEqual(all.forced, empty);
  assert.equal(complementGroups([2, 1, 0, 0, 1, 0, 2, 0, 0, 0]).possible.length, 2);
  assert.deepEqual(complementGroups([2, 1, 2, 2, 1, 2, 2, 2, 2, 2]).possible, [[0, 1, 0, 1, 2]]);
  for (const solution of all.possible) {
    const data = pairs.map(([a, b]) => (solution[a] === solution[b] ? 1 : 2));
    const checked = complementGroups(data);
    assert.deepEqual(checked.possible, [solution]);
    assert.deepEqual(checked.forced, data);
  }
  const contradiction = [2, 1, 1, 0, 1, 0, 2, 0, 0, 0];
  const clash = complementGroups(contradiction);
  assert.deepEqual(clash.possible, []);
  assert.deepEqual(clash.conflict, [0, 1, 2]);
  for (const k of clash.conflict) {
    const part = contradiction.slice();
    part[k] = 0;
    assert.ok(complementGroups(part).possible.length > 0);
  }
});

test("外显率的分母固定，空集合不报告表现度均值", () => {
  const base = spots(10, 0);
  assert.equal(base.count, 28);
  near(base.frequency, 28 / 48);
  near(base.mean, (14 * 10 + 10 * 15 + 4 * 20) / 28);
  assert.deepEqual(spots(20, 0).scores, base.scores);
  assert.equal(spots(30, 5).mean, null);
  assert.equal(spots(5, 5).count, 40);
  assert.equal(spots(5, -5).count, 28);
});

test("株高分布保留总概率和均值，互换亲本只在来源受限时改变均值", () => {
  const curve = (cross, expression, noise = 0, n = 2) => heights(n, cross, expression, noise);
  assert.deepEqual(
    curve("Aa × Aa", "双份表达").doses,
    [1, 4, 6, 4, 1].map((v) => v / 16),
  );
  for (let m = 2; m <= 6; m++)
    for (let w = 0; w <= 3; w++)
      for (const expr of ["双份表达", "仅母源", "仅父源"]) {
        const a = curve("AA × aa", expr, w, m),
          b = curve("aa × AA", expr, w, m);
        near(a.mean - b.mean, expr === "双份表达" ? 0 : expr === "仅母源" ? 2 : -2);
        for (const o of [a, b, curve("Aa × Aa", expr, w, m)]) {
          near(total(o.bins.map((t) => t.probability)), 1);
          near(total(o.bins.map((t) => t.base)), 1);
          near(total(o.bins.map((t) => t.base * t.value)), o.mean);
          assert.ok(o.bins.every((t) => t.base >= 0 && t.probability >= 0));
        }
      }
});
