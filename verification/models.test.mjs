import { test } from "node:test";
import assert from "node:assert/strict";
import { seq, binomial, cross, seeded, sum, choose, sample } from "../labs/math.ts";
import {
  crosses,
  mapThree,
  linkedGametes,
  twoPoint,
  predictThree,
  fromClasses,
  intervalCandidates,
} from "../labs/linkage-math.ts";
import {
  normalTail,
  liability,
  phenotypeDistribution,
  effectiveLoci,
  components,
  twinIndex,
  candidates,
  threshold,
  signals,
  risks,
} from "../labs/quantitative-math.ts";
import {
  alleleFrequency,
  mixFrequency,
  proportions,
  xPath,
  drift,
  nextFrequency,
  selectOverTime,
  isolation,
} from "../labs/population-math.ts";
import { parseNum, validAnswer, grade } from "../app/grading.ts";
import { pool, draw } from "../app/round.ts";
import { getContent } from "../bin/content.mjs";
const near = (a, b, margin = 1e-9) => assert(Math.abs(a - b) < margin, a + " ≠ " + b);
test("输入允许全角、分数、负值与科学计数，拒绝非有限数值及下溢", () => {
  for (const [a, b] of [
    ["−２．５", -2.5],
    ["１／４", 0.25],
    ["¼", 0.25],
    ["0.02 / .1", 0.2],
    [" 3.1e+1", 31],
    ["1e-5", 0.00001],
    ["+4.", 4],
    ["0/3", 0],
  ])
    near(parseNum(a), b);
  const q = { kind: "number", answer: 1 / 3, tolerance: 0.001 };
  for (const v of [
    "",
    " ",
    "-.",
    "/",
    "1/0",
    "∞",
    "0/0",
    "1/2/3",
    "1/",
    "12abc",
    "abc",
    "1,000",
    "1e500",
    "1e-900",
    "0x10",
    "1e-300/1e300",
    "0.3%",
    "1-2",
    "3+2",
    "1,2.3",
    "5/9x",
    "1e3x",
    "~1",
  ]) {
    assert(Number.isNaN(parseNum(v)), v);
    assert(!validAnswer(q, v));
    assert(!grade(q, v));
  }
  assert(grade(q, "1/3"));
  assert(grade(q, ".333"));
  assert(!grade(q, ".33"));
  assert(!grade({ kind: "choice", options: ["a", "b", "c"], correct: 0 }, "00"));
});
test("九种单因子亲本组合的配子来源、分离比和正反交", () => {
  const opts = ["AA", "Aa", "aa"];
  for (const x of opts)
    for (const y of opts) {
      const cells = cross(x, y);
      assert.deepEqual(
        cells.map((v) => v.g).sort(),
        cross(y, x)
          .map((v) => v.g)
          .sort(),
      );
      assert.equal(cells.length, 4);
      assert.equal(
        cells.filter((v) => v.g === "aa").length,
        [...x].filter((k) => k === "a").length * [...y].filter((k) => k === "a").length,
      );
    }
  const smooth = cross("Aa", "Aa").filter((v) => v.g !== "aa");
  near(smooth.filter((v) => v.g === "Aa").length / smooth.length, 2 / 3);
  for (const p of [0, 0.25, 0.5, 0.75, 1]) {
    near(sum(binomial(12, p)), 1);
    near(sample(150000, p, seeded(22)) / 150000, p, 0.006);
  }
});
test("连锁相和两点测交，含空计数和重组率边界", () => {
  for (const n of seq(51)) {
    const a = linkedGametes(false, n / 100),
      b = linkedGametes(true, n / 100);
    near(sum(a), 1);
    near(sum(b), 1);
    near(a[2] + a[3], n / 100);
    near(b[0] + b[1], n / 100);
  }
  near(twoPoint([48, 449, 451, 52], true).r, 0.1);
  near(twoPoint([367, 37, 43, 353], false).r, 0.1);
  assert(Number.isNaN(twoPoint([0, 0, 0, 0], false).r));
});
test("三点测交按原始八项计数复算三种材料的图序、双交和外侧重组率", () => {
  const expected = [
    ["ec/cv/ct", 5318, 546, 448, 8],
    ["w/sn³/m", 1000, 200, 151, 8],
    ["v/b/y", 1000, 180, 280, 40],
  ];
  for (const [i, d] of crosses.entries()) {
    const m = mapThree(d),
      [genes, total, l, r, double] = expected[i];
    assert.equal(m.names.join("/"), genes);
    assert.equal(m.n, total);
    assert.equal(m.dco, double);
    near(m.left, l / total);
    near(m.right, r / total);
    near(m.outer, (l + r - 2 * double) / total);
    near(m.C, (double * total) / (l * r));
    near(m.C + m.I, 1);
    const paths = m.rows.flatMap((v) => [m.render(v.code), m.render(v.code, true)]);
    assert.equal(new Set(paths).size, 8);
    const predicted = predictThree(total, m.left, m.right, m.C);
    m.rows.forEach((row, j) => near(predicted[j], row.n));
    const reversed = {
      ...d,
      pairs: [...d.pairs]
        .reverse()
        .map(([bits, a, b]) => [bits.replace(/[01]/g, (c) => (c === "1" ? "0" : "1")), b, a]),
    };
    assert.deepEqual(mapThree(reversed).names, m.names);
  }
  const blank = fromClasses(100, 0, 0, 0);
  assert(Number.isNaN(blank.C));
});
test("连锁图反推法的数量守恒、区间重组和互惠类", () => {
  for (const i of seq(26))
    for (const j of seq(26))
      for (const c of [0, 40 / 50.4, 1, 1.5]) {
        const l = (5 + i) / 100,
          r = (5 + j) / 100;
        const bins = predictThree(2000, l, r, c);
        assert(bins.every((v) => v >= 0));
        near(sum(bins), 2000);
        const result = fromClasses(...bins);
        near(result.left, l);
        near(result.right, r);
        near(result.C, c);
      }
  assert.deepEqual(
    intervalCandidates(
      [
        [2, 5, true],
        [1, 3, false],
      ],
      6,
    ),
    [4, 5],
  );
});
test("加性基因模型和极端重现率", () => {
  for (const k of seq(6).map((n) => n + 1)) {
    const { values, ps, mixture } = phenotypeDistribution(k, 1.5);
    assert.equal(ps.length, 2 * k + 1);
    near(sum(ps), 1);
    near(ps[0], 1 / 4 ** k);
    near(sum(ps.map((p, i) => p * values[i])), 30 + 2 * k);
    near(ps[k], choose(2 * k, k) / 4 ** k);
    near(effectiveLoci(2 * 4 ** k, 4, 2), k);
    near(effectiveLoci(4 ** k, 1, 1), k);
    near(sum(seq(1401).map((i) => mixture(5 + i * 0.06))) * 0.06, 1, 1e-7);
  }
  assert.equal(effectiveLoci(72, 0, 1), null);
  near(effectiveLoci(72, 1, 1), 3.08496250072);
});
test("广义、狭义遗传率与选择响应的不同分母", () => {
  const a = components(2, 3, 5, 9);
  near(a.H2, 0.5);
  near(a.h2, 0.2);
  near(a.response, 1.8);
  near(sum(a.shares), 1);
  near(components(2, 3, 5, -9).response, -1.8);
  assert.equal(components(0, 0, 3, 9).response, 0);
  const b = components(2, 9, 5, 9);
  assert(b.H2 > a.H2 && b.h2 < a.h2);
});
test("正态阈值模型的右尾、亲属位移和历史指数边界", () => {
  near(normalTail(0), 0.5);
  near(normalTail(1), 0.158655253931);
  near(normalTail(1.96), 0.024997895148);
  near(normalTail(3.5), 0.000232629079, 1e-9);
  near(normalTail(-0.5) + normalTail(0.5), 1);
  const r = liability(2, 0.3, 0.25);
  near(r.h2, 0.50564, 0.0001);
  assert(r.qRel > r.q);
  near(liability(3.09, 1.25, 0.5).h2, 0.7426, 0.001);
  assert.equal(twinIndex(0.75, 1), null);
  near(twinIndex(0.7, 0.4), 0.5);
  assert(twinIndex(0.5, 0.8) < 0);
});
test("数量性状区间、显著性阈值、风险比和风险差", () => {
  assert.deepEqual(candidates([false, false, false]), [0, 1, 2, 3]);
  assert.deepEqual(candidates([true, true, true]), [1]);
  near(threshold(1e6), 7.301029995664);
  assert.equal(signals().filter((v) => v >= threshold(1e6)).length, 2);
  near(risks(2000, 60, 40).ratio, 1.5);
  near(risks(2000, 60, 40).delta, 0.01);
  assert.equal(risks(2000, 5, 0).ratio, null);
});
test("常染色体频率的守恒与迁入极限", () => {
  assert.equal(alleleFrequency(0, 0, 0), null);
  near(alleleFrequency(36, 48, 16), 0.6);
  near(mixFrequency(0.6, 0.3, 0.2), 0.54);
  near(mixFrequency(1, 0.3, 1), 0.3);
  for (const i of seq(101)) {
    const p = i / 100,
      obs = proportions(p);
    near(sum(obs), 1);
    near(alleleFrequency(...obs), p);
    assert(obs[1] <= 0.5 + 1e-10);
  }
});
test("X 连锁每代两性差变号减半，加权频率保持", () => {
  for (const f of [0, 0.12, 0.9, 1])
    for (const m of [0, 0.38, 0.9, 1]) {
      const result = xPath(f, m, 12);
      for (const i of seq(13)) {
        near((2 * result.female[i] + result.male[i]) / 3, result.target);
        near(result.female[i] - result.male[i], (f - m) * (-0.5) ** i);
      }
    }
});
test("中性漂变的离散性、吸收态、均值与方差", () => {
  for (const n of [5, 10, 50]) {
    const paths = drift(n, 0.5, 1, 20000, 821);
    const xs = paths.map((v) => v[1]);
    near(sum(xs) / xs.length, 0.5, 0.005);
    near(sum(xs.map((v) => (v - 0.5) ** 2)) / xs.length, 0.25 / (2 * n), 0.001);
    for (const p of [0, 1])
      assert(
        drift(n, p, 30, 5, 45)
          .flat()
          .every((v) => v === p),
      );
  }
  const a = drift(10, 0.6, 80, 5, 42);
  assert.deepEqual(a, drift(10, 0.6, 80, 5, 42));
  assert.notDeepEqual(a, drift(10, 0.6, 80, 5, 43));
  for (const x of a.flat()) near(x * 20, Math.round(x * 20));
});
test("适合度模型的平衡与合子前后各阶段的条件比例", () => {
  near(nextFrequency(0.25, [1, 1, 0]).q, 0.2);
  near(nextFrequency(1 / 6, [0.8, 1, 0]).q, 1 / 6);
  assert.equal(nextFrequency(1, [1, 1, 0]), null);
  for (const q of [0.05, 0.2, 0.95]) near(selectOverTime(q, [0.8, 1, 0], 150).at(-1), 1 / 6);
  assert.deepEqual(isolation(200, 0.4, 0.25, 1).counts, [200, 80, 20, 20]);
  near(isolation(200, 0.6, 0.5, 0.4).all, 0.12);
});
test("自测不重复、章节均衡、题型和订正状态过滤", () => {
  const units = Object.entries(getContent()).flatMap(([c, a]) =>
    a.map((u, i) => ({ ...u, id: c + "-U" + (i + 1) })),
  );
  const all = pool(units, {}, "全部题目");
  assert.equal(all.length, 369);
  assert.equal(pool(units, {}, "只算数值题").length, 179);
  const wrong = { [all[0].key]: { correct: false }, [all[1].key]: { correct: true } };
  assert.equal(pool(units, wrong, "未作答").length, 367);
  assert.deepEqual(pool(units, wrong, "待订正"), [all[0]]);
  for (const n of [1, 5, 20, 118, 123, 350, 360, 369, 370]) {
    const res = draw(all, n, seeded(151));
    assert.equal(new Set(res.map((r) => r.key)).size, Math.min(n, all.length));
    assert.equal(new Set(res.map((r) => r.unit.id)).size, Math.min(n, units.length));
  }
  assert.deepEqual(draw([], 10), []);
});
