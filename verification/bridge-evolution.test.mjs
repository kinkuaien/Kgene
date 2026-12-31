import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { evolutionBridges } from "../app/bridge-evolution.ts";

function exercise(id, check) {
  const { make, title } = evolutionBridges[id].practice;
  test(title, () => {
    const seen = new Set();
    for (const rng of [
      () => 0,
      () => 1 - Number.EPSILON,
      ...Array.from({ length: 100 }, (_, i) => seeded(Math.imul(i, 0x9e3779b9))),
    ]) {
      const q = make(rng);
      seen.add(q.prompt);
      check(q, q.prompt.match(/\d+/g).map(Number));
    }
    assert.ok(seen.size > 20);
  });
}

exercise("C16-U01", (q, [total, n]) => {
  assert.ok(n >= 2 && n <= 7);
  assert.deepEqual(q.figure.items, [
    ["起始细胞", "1 个"],
    ["总体积", total + " 个体积单位"],
    ["同步全裂", n + " 轮"],
  ]);
  let mean = total;
  for (let i = 0; i < n; i++) mean /= 2;
  assert.ok(Number.isInteger(mean));
  assert.deepEqual([q.answer, q.unit, q.tolerance], [mean, "体积单位", 0]);
  assert.ok(q.steps.at(-1).endsWith("＝ " + mean + " 个体积单位。"));
});

exercise("C16-U03", (q, [front, end, high, low]) => {
  assert.ok(front > high && high > low && low > end && end === 0);
  assert.deepEqual(q.figure.items, [
    ["前端", front],
    ["后端", end],
    ["甲阈值", high],
    ["乙阈值", low],
  ]);
  const width = (100 * (high - low)) / (front - end);
  assert.deepEqual([q.answer, q.unit, q.tolerance], [width, "%", 0]);
  assert.ok(q.steps.at(-1).endsWith("＝ " + width + "%。"));
});

exercise("C17-U02", (q, [total, aa]) => {
  assert.ok(aa > 0 && aa < total);
  assert.deepEqual(q.figure.items, [
    ["全群体", total + " 个"],
    ["隐性表型", aa + " 个"],
  ]);
  // Count a copies left after accounting for both copies in each aa.
  const count = 2 * Math.sqrt(total * aa) - 2 * aa;
  assert.ok(Number.isInteger(count) && count > 0 && count + aa <= total);
  assert.deepEqual([q.answer, q.unit, q.tolerance], [count, "个", 0]);
  assert.ok(q.steps[2].endsWith("＝ " + count / total + "。"));
  assert.ok(q.steps[3].endsWith("＝ " + count + " 个 Aa。"));
});

exercise("C17-U03", (q, [f, m]) => {
  assert.ok(0 <= f && f < m && m <= 100);
  assert.deepEqual(q.figure.items, [
    ["雌性 XX", f],
    ["雄性 XY", m],
  ]);
  for (let i = 0; i < 60; i++) {
    [f, m] = [(f + m) / 2, f];
    if (i < 2) assert.ok(q.steps[i].includes(f + "%、" + m + "%"));
  }
  assert.ok(Math.abs(f - m) < 1e-10);
  assert.equal(q.answer, Math.round(100 * f) / 100);
  assert.equal(q.unit, "%");
  assert.ok(q.tolerance >= 0.005 && q.tolerance < 0.005001);
  assert.ok(q.steps.at(-1).endsWith(f.toFixed(2) + "%。"));
});
