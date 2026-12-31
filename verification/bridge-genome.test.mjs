import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { genomeBridges } from "../app/bridge-genome.ts";

function verify(id, unit, compute, tolerance = 0) {
  const variant = genomeBridges[id].practice;
  test(id + " " + variant.title, () => {
    const prompts = new Set();
    const low = () => 0,
      high = () => 1 - Number.EPSILON;
    for (const r of [low, high, ...Array.from({ length: 128 }, (_, i) => seeded(Math.imul(i, 0x9e3779b9)))]) {
      const q = variant.make(r);
      prompts.add(q.prompt);
      const data = q.figure.items.map(([, v]) => v);
      const expected = compute(data, q.prompt);
      assert.equal(q.unit, unit);
      assert.ok(Math.abs(q.tolerance - tolerance) < 1e-9);
      assert.ok(Math.abs(q.answer - expected) < 1e-9, q.prompt);
      assert.ok(q.steps.at(-1).includes(String(q.answer)));
    }
    assert.ok(prompts.size > 8);
  });
}

verify("C11-U02", "倍", ([n, a, b]) => {
  assert.ok(a >= 0 && a < b && b < n);
  return (n - a) / (n - b);
});
verify("C11-U03", "倍", ([a, p, b, q]) => (p * b) / (a * q));
verify(
  "C11-U05",
  "单位",
  ([total, h, x, y]) => {
    assert.ok(h > 0 && h < total && x > y);
    return y + ((x - y) * h) / total;
  },
  0.05,
);
verify("C11-U07", "bp", ([n, core, gap, end]) => n * (core + gap) - gap + end);
verify("C11-U08", "%", ([rings, sites, total]) => Math.min(100, (rings * sites * 100) / total), 0.005);
verify("C11-U09", "粒", ([a, b, m, f], prompt) => {
  assert.notEqual(m, f);
  assert.ok(prompt.includes(m + "组母本杂合"));
  return (f === "甲" ? b : a) * 0.5;
});
verify(
  "C12-U01",
  "%",
  ([a, x, b, y]) => {
    assert.ok(b > a);
    return (b * parseFloat(y) - a * parseFloat(x)) / (b - a);
  },
  0.005,
);
verify("C12-U05", "kb", ([left, r, mid, s, right]) => {
  assert.equal(r, s);
  assert.ok(mid > 0);
  return left + r + right;
});
verify("C13-U02", "对", ([branches, n]) => {
  const tips = Array.from({ length: branches * n }, (_, i) => Math.floor(i / n));
  let count = 0;
  for (const [i, branch] of tips.entries())
    for (const other of tips.slice(i + 1)) if (branch === other) count++;
  return count;
});
verify("C13-U03", "种", ([n, a, b]) => {
  assert.ok(a === 0 && b > 0 && b < n);
  let count = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    count++;
    if ((mask & ((1 << b) - 1)) === (1 << b) - 1) count++;
  }
  return count;
});
verify("C13-U04", "次", ([total, fixed, u]) => {
  assert.equal((total - fixed) % u, 0);
  return (total - fixed) / u;
});
verify("C13-U07", "单位", ([a, b, c, loss], prompt) => {
  assert.ok(prompt.includes(loss + "区段整段缺失"));
  return a + b + c - (loss === "父源" ? a + c : b);
});
verify("C13-U08", "个", ([p, q], prompt) => {
  assert.equal(p + q, 100);
  const total = Number(prompt.match(/(\d+) 个二聚体/)[1]);
  return (total * (10000 - 2 * p * q - q * q)) / 10000;
});
