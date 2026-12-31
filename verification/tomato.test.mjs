import { test } from "node:test";
import assert from "node:assert/strict";
import { tomatoStats } from "../labs/quantitative-math.ts";

test("按番茄原表加权的样本统计量与逐株展开所得相同", () => {
  for (const [g, n, sum, sq, rounded] of [
    ["F1", 52, 626, 7602, "1.14"],
    ["F2", 72, 872, 10864, "2.07"],
  ]) {
    const data = tomatoStats(g, true);
    const plants = data.counts.flatMap((count, i) => Array(count).fill(i + 6));
    assert.equal(plants.length, n);
    assert.equal(data.n, n);
    assert.equal(data.total, sum);
    assert.equal(
      plants.reduce((s, v) => s + v * v, 0),
      sq,
    );
    const variance = (sq - sum ** 2 / n) / (n - 1);
    assert(Math.abs(variance - data.variance) < 1e-10);
    assert.equal(data.sd.toFixed(2), rounded);
    assert.equal(data.weights.length, 13);
  }
});
test("切换分母不改频数与离均差平方和，空档和极端型保留", () => {
  for (const generation of ["F1", "F2"]) {
    const a = tomatoStats(generation, true),
      b = tomatoStats(generation, false);
    assert.equal(a.ss, b.ss);
    assert.equal(b.divisor, b.n);
    assert.equal(a.divisor, a.n - 1);
    assert(b.sd < a.sd);
    assert.equal(b.counts[11], 0);
    assert.equal(b.deviations[11], 0);
    assert.equal(b.counts[12], generation === "F1" ? 0 : 1);
  }
});
