import test from "node:test";
import assert from "node:assert/strict";
import {
  arm,
  changes,
  deletion,
  division,
  dosage,
  errors,
  flyResult,
  genomes,
  inheritance,
  insertion,
  movedSegments,
  inversion,
  inversions,
  karyotype,
  nondisjunction,
  pBands,
  ploidy,
  qBands,
  reference,
  robChoices,
  robertsonian,
  segregation,
  sexOutcome,
  sexSystem,
  unequal,
} from "../labs/chromosome-math.ts";

test("复制和两次分裂都按每个细胞计数，分裂中全部产物的 DNA 守恒", () => {
  for (const meiosis of [true, false]) {
    const expected = meiosis
      ? [
          [1, 4, 4, 2],
          [1, 4, 8, 4],
          [2, 2, 4, 2],
          [4, 2, 2, 1],
        ]
      : [
          [1, 4, 4, 2],
          [1, 4, 8, 4],
          [2, 4, 4, 2],
        ];
    expected.forEach((values, i) => {
      const r = division(meiosis, i, false);
      assert.deepEqual([r.cells.length, r.chromosomes, r.dna, r.c], values);
      assert.equal(r.cells.length * r.dna, i === 0 ? 4 : 8);
    });
  }
});

test("两对独立取向只切换同源来源，单次减数分裂只产生两种互补组合", () => {
  assert.deepEqual(division(true, 3, false).cells, ["AB", "AB", "ab", "ab"]);
  assert.deepEqual(division(true, 3, true).cells, ["Ab", "Ab", "aB", "aB"]);
  assert.deepEqual(division(false, 2, true).cells, ["AaBb", "AaBb"]);
});

test("果蝇初级与次级例外的同一眼色对应不同 Y 来源", () => {
  const primary = flyResult("white", 2, 0),
    secondary = flyResult("secondary", 3, 0);
  assert.equal(primary.type, "XO");
  assert.equal(secondary.type, "XY");
  assert.equal(primary.result, "红眼雄蝇");
  assert.equal(secondary.result, primary.result);
  assert.equal(flyResult("white", 1, 1).result, "白眼雌蝇");
  assert.equal(flyResult("secondary", 1, 1).type, "XYY");
  assert.equal(flyResult("white", 2, 1).x, 0);
  assert.equal(flyResult("f1", 1, 1).result, "白眼雄蝇");
});

test("性别决定按物种区分，卵与精子的空贡献不计作染色体", () => {
  assert.equal(sexOutcome("人类", 1, 1).outcome, "通常为男性");
  assert.equal(sexOutcome("果蝇", 1, 1).outcome, "雌蝇");
  assert.equal(sexOutcome("果蝇", 2, 0).outcome, "不育雄蝇");
  assert.equal(sexOutcome("鸟类", 1, 0).type, "ZW");
  assert.equal(sexOutcome("蝗虫", 0, 1).type, "XO");
  assert.equal(sexOutcome("西方蜜蜂", 0, 0).type, "n＝16");
  assert.equal(sexOutcome("西方蜜蜂", 0, 1).type, "2n＝32");
  for (const s of ["人类", "果蝇", "鸟类", "蝗虫", "西方蜜蜂"]) {
    const { eggs, sperm } = sexSystem(s);
    eggs.forEach((_, i) =>
      sperm.forEach((_, j) => {
        const r = sexOutcome(s, i, j);
        assert.ok(r.egg && r.father && r.type && r.outcome && r.reason);
      }),
    );
  }
});

test("三种伴性模型全枚举，分母为女儿或儿子时各占两格", () => {
  for (const mode of ["X 隐性", "X 显性", "Y 连锁"]) {
    for (const m of [0, 1, 2])
      for (const f of [0, 1]) {
        const { rows } = inheritance(mode, m, f);
        const daughters = rows.map((r) => r[0]),
          sons = rows.map((r) => r[1]);
        assert.equal(sons.filter((g) => g.expresses).length, mode === "Y 连锁" ? 2 * f : m);
        assert.equal(
          daughters.filter((g) => g.expresses).length,
          mode === "Y 连锁" ? 0 : mode === "X 隐性" ? m * f : f ? 2 : m,
        );
        assert.equal(
          rows.flat().filter((g) => g.copies > 0).length,
          mode === "Y 连锁" ? 2 * f : (f ? 2 : m) + m,
        );
      }
  }
});

test("完全沉默和完全逃逸分别给出基准和全部拷贝表达量", () => {
  for (let n = 1; n <= 4; n++) {
    assert.deepEqual(dosage(n, 0), { barr: n - 1, activity: 100 });
    assert.equal(dosage(n, 100).activity, 100 * n);
  }
  assert.equal(dosage(3, 20).activity, 140);
});

test("核型的条数和带区剂量分开，倒位不改变靶区总量", () => {
  for (const b of [...pBands, ...qBands]) {
    assert.equal(karyotype(changes[3], b).copies, 2);
    assert.equal(karyotype(changes[4], b).total, 45);
    assert.equal(karyotype(changes[1], b).copies, ["p14", "p15"].includes(b) ? 1 : 2);
    assert.equal(karyotype(changes[2], b).copies, ["p12", "p13"].includes(b) ? 3 : 2);
  }
  assert.deepEqual(karyotype(changes[3], "p12").p, ["p11", "p14", "p13", "p12", "p15"]);
});

test("错位交换两个产物合计不变，偏移不超过可对齐的单元数", () => {
  for (const n of [2, 3, 4])
    for (let k = 0; k < n; k++) {
      const r = unequal(n, k);
      assert.equal(r.larger + r.smaller, n * 2);
      assert.equal(r.larger - r.smaller, 2 * k);
      assert.ok(r.smaller >= 1);
    }
});

test("整段缺失不能把剩余正常版本的剂量不足当成假显性", () => {
  for (let start = 1; start <= 6; start++)
    for (let end = start; end <= 6; end++) {
      const r = deletion(start, end, false, 1);
      assert.equal(r.lost.length, end - start + 1);
      assert.equal(r.exposed, start <= 3 && end >= 3);
      assert.equal(r.terminal, end === arm.length - 1);
      assert.equal(r.status, r.exposed ? "假显性" : "功能足够");
    }
  assert.equal(deletion(3, 3, true, 2).status, "单倍剂量不足");
  assert.equal(deletion(3, 3, true, 1).physical, 1);
  assert.equal(deletion(3, 3, false, 2).functional, 0);
});

test("倒位环内单交换的两条重组单体保留全体标记，着丝粒数按类型分配", () => {
  for (const region of inversions) {
    const r = inversion(region);
    assert.deepEqual([...r.inverted].sort(), [...reference].sort());
    assert.ok(r.cut > r.i && r.cut < r.j);
    assert.ok(r.mirror > r.i && r.mirror < r.j);
    assert.equal(reference[r.cut - 1], r.inverted[r.mirror]);
    assert.equal(reference[r.cut], r.inverted[r.mirror - 1]);
    assert.deepEqual(r.centers, region.includes("●") ? [1, 1] : [2, 0]);
    assert.deepEqual([...r.products.flat().join("")].sort(), [...(reference + reference)].sort());
    if (r.peri)
      for (const p of r.products)
        assert.notEqual([...p.join("")].sort().join(""), [...reference].sort().join(""));
  }
});

test("易位六种配子互补，只有交替分离平衡，受精后每段增一份", () => {
  const seen = new Set();
  for (const d of [0, 1, 2]) {
    const a = segregation(d, 0, false),
      b = segregation(d, 1, false);
    for (const [i, r] of [a, b].entries()) {
      seen.add(r.chosen.join());
      assert.equal(r.balanced, d === 0);
      assert.equal(
        r.doses.reduce((s, n) => s + n),
        4,
      );
      assert.deepEqual(
        segregation(d, i, true).doses,
        r.doses.map((v) => v + 1),
      );
    }
    assert.deepEqual(
      a.doses.map((v, i) => v + b.doses[i]),
      [2, 2, 2, 2],
    );
  }
  assert.equal(seen.size, 6);
  assert.deepEqual(segregation(1, 0, false).doses, [1, 2, 1, 0]);
  assert.deepEqual(segregation(2, 0, false).doses, [2, 1, 0, 1]);
});

test("多倍体配子数按来源与分离情形核对", () => {
  assert.equal(ploidy("AABBDD", 7, 0).size, 42);
  assert.equal(ploidy("AABBDD", 7, 0).gamete, 21);
  assert.equal(ploidy("AB", 7, 0).gamete, null);
  for (let x = 2; x <= 7; x++) {
    for (const g of genomes) assert.equal(ploidy(g, x, 1).size, g.length * x);
    for (let k = 0; k <= x; k++) {
      const t = ploidy("AAA", x, k);
      assert.equal(t.gamete, x + k);
      assert.equal(t.uniform, k === 0 || k === x);
      assert.equal(t.probability, 2 / (1 << x));
    }
  }
});

test("减Ⅰ不分离影响四个产物，单侧减Ⅱ不分离仅影响两个", () => {
  for (let n = 2; n <= 23; n++)
    for (const fert of [false, true]) {
      const base = n * (fert ? 2 : 1);
      const expected = [
        [0, 0, 0, 0],
        [1, 1, -1, -1],
        [1, -1, 0, 0],
      ];
      errors.forEach((mode, i) => {
        const r = nondisjunction(mode, n, fert);
        assert.deepEqual(
          r.totals,
          expected[i].map((v) => base + v),
        );
        assert.equal(r.abnormal, [0, 4, 2][i]);
      });
    }
});

test("14 与 21 融合的六种组合按长臂剂量判断，不用条数替代", () => {
  const actual = robChoices.map((c) => {
    const r = robertsonian(c);
    return [r.total, r.q14, r.q21, r.balanced];
  });
  assert.deepEqual(actual, [
    [46, 2, 2, true],
    [45, 2, 2, true],
    [46, 2, 3, false],
    [46, 3, 2, false],
    [45, 2, 1, false],
    [45, 1, 2, false],
  ]);
});

test("插入形成三处新连接，区段方向改变不增减任何一份标记", () => {
  for (const part of movedSegments)
    for (const slot of [1, 2, 3, 4])
      for (const reversed of [true, false]) {
        const r = insertion(part, slot, reversed);
        assert.equal([...(r.donor + r.result)].sort().join(""), "ABCDEKLMNO");
        assert.equal(r.result.slice(slot, slot + part.length), reversed ? [...part].reverse().join("") : part);
        assert.equal(r.junctions.length, 3);
        for (const j of r.junctions) {
          assert.ok(r.donor.includes(j) || r.result.includes(j));
          assert.ok(!r.recipient.includes(j) && !r.source.includes(j));
        }
      }
});
