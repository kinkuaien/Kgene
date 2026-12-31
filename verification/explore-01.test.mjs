import assert from "node:assert/strict";
import { test } from "node:test";
import { topics01 } from "../app/explore-01.ts";
import { coreTopics } from "../app/explore-core.ts";
const sample = (suffix, ...x) =>
  [...topics01, ...coreTopics].find((t) => t.key.endsWith("/x-" + suffix)).solve(x);
test("花色的分类阈值、单株读数与组均值不能互换", () => {
  const known = [8, 4, 0];
  const colors = known.map((v) => v > 0);
  const counts = [
    colors.filter(Boolean).length,
    colors.filter((v) => !v).length,
    known.filter((v) => v === 4).length,
    known.flatMap((a) => known.filter((b) => a >= b && (a + b) / 2 === 4)).length,
  ];
  counts.forEach((n, i) => assert.equal(sample("trait-scale", i).check.answer, n === 1 ? 0 : 1));
});
test("反应规范区分同斜率、交叉与相遇，不能按终点次序判交互", () => {
  for (let d = 1; d <= 7; d++)
    for (let i = 0; i < 3; i++) {
      const q = sample("reaction", i, d);
      const [[, a, b], [, c, e]] = q.contrast.series;
      assert.equal(q.check.answer, Number(a - c !== b - e));
      assert.equal(e - b, d + [0, -2, -8][i]);
      if (b === e) assert.match(q.result, /一样高/);
    }
});
test("同样的总体均值可来自构成变化，也可来自组内改变", () => {
  for (let i = 10; i <= 90; i += 5)
    for (let d = -1; d <= 4; d++) {
      const points = Array.from({ length: 100 }, (_, k) => (k < i ? 6 + d : 2 + d));
      assert.equal(sample("mixture", i, d).answer, points.reduce((a, b) => a + b, 0) / 100);
    }
  assert.equal(sample("mixture", 75, 0).answer, 5);
  assert.equal(sample("mixture", 50, 1).answer, 5);
});
test("历史成果、证据属性、问题方向按所给资料判断", () => {
  for (let i = 0; i < 3; i++) {
    assert.equal(sample("milestones", i, 0).check.answer, 0);
    assert.equal(sample("milestones", i, 1).check.answer, 1);
    for (let j = 0; j < 3; j++) assert.equal(sample("direction", i, j).check.answer, Number(i !== j));
    for (let u = 0; u < 2; u++)
      for (let v = 0; v < 2; v++) {
        const q = sample("information", u, v, i);
        assert.equal(q.check.answer, Number(![1, u, v][i]));
      }
  }
});
test("有记录且正确、错记、缺记三类互斥且完整", () => {
  for (let n = 2000; n <= 12000; n += 2000)
    for (let c = 50; c <= 100; c += 5)
      for (let a = 90; a <= 100; a++) {
        const missed = (n * (100 - c)) / 100;
        const errors = ((n - missed) * (100 - a)) / 100;
        const q = sample("coverage", n, c, a);
        assert.equal(q.answer, n - missed - errors);
        assert.deepEqual(
          q.proof.items.map((x) => x[1]),
          [q.answer, errors, missed],
        );
        assert.ok(q.proof.items.every((x) => Number.isInteger(x[1])));
      }
});
test("差异数除以可比数。到共同参照的距离不足以还原彼此的距离", () => {
  for (let n = 120; n <= 240; n += 20)
    for (let m = 0; m <= 40; m += 10)
      for (let d = 0; d <= 30; d += 2) {
        const q = sample("differences", n, m, d);
        const equal = n - m - d;
        assert.ok(Math.abs(q.answer + (100 * equal) / (n - m) - 100) < 1e-10);
      }
  for (let d = 0; d < 3; d++) {
    const q = sample("reference", d, 1);
    const [, [, a], [, b]] = q.figure.rows;
    assert.equal(q.proof.rows[0][1][2], a.filter((v, i) => v !== b[i]).length + "*");
    assert.equal(q.check.answer, 0);
    assert.equal(sample("reference", d, 0).check.answer, 1);
  }
});
test("过半严格大于一半，即使全票支持也不代表赞成公开个人资料", () => {
  for (let i = 0; i < 4; i++)
    for (let n = 8; n <= 20; n++) assert.equal(sample("survey", i, n).check.answer, i === 0 && n > 10 ? 0 : 1);
});
test("近交只在三种基因型之间重分配拷贝，频率与总和守恒", () => {
  for (let p = 5; p < 100; p += 5)
    for (let f = 0; f <= 100; f += 5) {
      const q = sample("inbreeding", p, f);
      const [a, b, c] = q.proof.rows.map((x) => parseFloat(x[1][1]));
      assert.ok(Math.abs(a + b + c - 100) < 1e-9);
      assert.ok(Math.abs(a + b / 2 - p) < 1e-9);
      assert.ok(Math.abs(b - q.answer) < 1e-9);
      assert.ok(Math.abs(a - ((p * f) / 100 + (100 - f) * (p / 100) ** 2)) < 1e-9);
    }
});
