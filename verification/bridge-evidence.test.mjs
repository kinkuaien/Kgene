import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { evidenceBridges } from "../app/bridge-evidence.ts";

function check(id, unit, compute) {
  const variant = evidenceBridges[id].practice;
  test(id + " " + variant.title, () => {
    const results = new Set();
    const high = 1 - Number.EPSILON;
    const sources = [() => 0, () => high, ...Array.from({ length: 128 }, (_, i) => seeded(i))];
    for (const r of sources) {
      const q = variant.make(r);
      const numbers = q.prompt.match(/\d+/g).map(Number);
      const expected = compute(numbers, q.figure.items);
      assert.equal(q.answer, expected);
      assert.equal(q.unit, unit);
      assert.equal(q.tolerance, unit === "%" ? 0.005 + 1e-10 : 0);
      assert.ok(q.steps.at(-1).includes(unit === "%" ? expected.toFixed(2) + "%" : expected + " " + unit));
      results.add(expected);
    }
    assert.ok(results.size >= 3);
  });
}
check("C08-U03", "条", ([n, p, two, three], items) => {
  assert.deepEqual(
    items.map((i) => i[1]),
    [n + " bp", p + "%", "2 条", "3 条"],
  );
  assert.deepEqual([two, three], [2, 3]);
  const gc = n - (2 * n * p) / 100;
  assert.ok(Number.isInteger(gc) && gc > 0 && gc < n);
  return n * 2 + gc;
});
check("C08-U05", "bp", ([n, core, gap], items) => {
  assert.deepEqual(
    items.map((i) => i[1]),
    [n + " 个", "147 bp", gap + " bp", "无"],
  );
  assert.ok(n >= 2 && gap > 0);
  let span = core;
  for (let i = 1; i < n; i++) span += gap + core;
  return span;
});
check("C09-U06", "种", ([a, b, c], items) => {
  assert.deepEqual(
    items.map((i) => i[1]),
    [a, b, c].map((v) => v + " 种"),
  );
  let count = 0;
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) count++;
  return count;
});
check("C10-U01", "%", ([n, m], items) => {
  assert.ok(m > 0 && m < n);
  assert.deepEqual(items, [
    ["带星标", m],
    ["无星标", n - m],
  ]);
  const leaves = Array.from({ length: n }, (_, i) => Array(7).fill(i < m)).flat();
  return Number(((leaves.filter(Boolean).length / leaves.length) * 100).toFixed(2));
});
check("C10-U03", "个", ([n, k], items) => {
  assert.equal(items[0][1], n + " 个待定");
  assert.equal(items.at(-1)[1], k + " 轮");
  assert.ok(k >= 2);
  let layer = Array(n).fill("待定");
  for (let i = 0; i < k; i++)
    layer = layer.flatMap((x) => (x === "待定" ? [x, i === 0 ? "普通" : "稳定"] : [x, x]));
  return layer.filter((x) => x === "稳定").length;
});
check("C10-U05", "列", (values, items) => {
  assert.equal(values.length, 15);
  assert.deepEqual(
    items.map((i) => i[1]),
    [0, 5, 10].map((i) => values.slice(i, i + 5).join("、")),
  );
  let count = 0;
  for (let i = 0; i < 5; i++) if (values[i] !== values[i + 5] || values[i] !== values[i + 10]) count++;
  return count;
});
