import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { chromBridges } from "../app/bridge-chrom.ts";

function check(id, unit, solve) {
  test(id + " 按已知条件复算", () => {
    const { make } = chromBridges[id].practice;
    const prompts = new Set();
    for (const r of [
      () => 0,
      () => 1 - Number.EPSILON,
      ...Array.from({ length: 128 }, (_, i) => seeded(Math.imul(i, 0x9e3779b9))),
    ]) {
      const q = make(r);
      const data = q.figure.items.map(([, value]) => value);
      for (const value of data)
        if (typeof value === "number" && q.figure.kind !== "parts") assert.ok(q.prompt.includes(String(value)));
      assert.equal(q.unit, unit);
      assert.equal(q.answer, solve(data, q));
      prompts.add(q.prompt);
    }
    assert.ok(prompts.size > 5);
  });
}
check("C04-U01", "株", ([parent, n, target], q) => {
  assert.equal(parent, "TtVvIi");
  assert.ok(q.prompt.includes(target));
  assert.match(target, /^高茎(紫花|白花)缢缩荚$/);
  // 枚举两个配子的三个二进制位，1 表示显性版本。
  let hits = 0;
  for (let a = 0; a < 8; a++)
    for (let b = 0; b < 8; b++) if ((a | b) === (target.includes("紫") ? 6 : 4)) hits++;
  return (n * hits) / 64;
});
check("C04-U02", "个", ([count], q) => {
  assert.match(q.prompt, /每个最终产物/);
  assert.equal(count % 2, 0);
  return (count * 2) / 4;
});
check("C04-U04", "个", ([female, male, n, target]) => {
  const a = parseInt(female);
  assert.equal(a, parseInt(male));
  assert.ok(female.endsWith("XX") && male.endsWith("XO"));
  assert.equal(target, a + 1);
  return ([0, 1].filter((x) => a + 1 + x === target).length * n) / 2;
});
check("C04-U05", "%", ([m, j], q) => {
  assert.ok(q.prompt.includes(m) && q.prompt.includes(j));
  assert.ok(parseFloat(j) > 0 && parseFloat(j) <= parseFloat(m) / 2);
  return Math.round((100 * parseFloat(j)) / parseFloat(m));
});
check("C05-U01", "%", ([k, other], q) => {
  const phase = q.prompt.match(/^(AB\/ab|Ab\/aB)/)[0];
  assert.ok(q.figure.title.startsWith(phase));
  assert.ok(q.prompt.includes(`${k + other} 株中有 ${k} 株`));
  assert.ok(k > 0 && other > 0);
  const ab = Math.sqrt(k / (k + other));
  const estimate = phase === "AB/ab" ? 2 * (0.5 - ab) : 2 * ab;
  assert.ok(estimate >= 0 && estimate <= 0.5);
  assert.ok(Math.abs(q.tolerance - 0.005) < 1e-8);
  return Math.round(estimate * 10000) / 100;
});
for (const id of ["C05-U06", "C06-U03"])
  check(id, "带", (ranges, q) => {
    const limit = Number(q.prompt.match(/编到 (\d+)/)[1]);
    const sets = ranges.map((s) => {
      assert.ok(q.prompt.includes(s));
      const [a, b] = s.split("–").map(Number);
      assert.ok(a >= 1 && b <= limit && a <= b);
      return new Set(Array.from({ length: b - a + 1 }, (_, i) => a + i));
    });
    const overlap = [...sets[0]].filter((x) => sets[1].has(x));
    assert.ok(overlap.length >= 2);
    const left = overlap.filter((x) => !sets[2].has(x));
    assert.deepEqual(left, [id === "C05-U06" ? overlap[0] : overlap.at(-1)]);
    return left[0];
  });
check("C06-U02", "份", ([n, a]) => {
  assert.ok(a > n && a < 2 * n);
  return 4 * n - a - n - n;
});
check("C06-U04", "只", ([n, f, m1, m2], q) => {
  assert.equal(n % 4, 0);
  assert.ok(q.prompt.includes("Xᵀ/Y " + m2));
  return ([f, f, m1, m2].filter((s) => ["全存活", "可存活"].includes(s)).length * n) / 4;
});
check("C06-U05", "份", ([a, b, target], q) => {
  assert.ok(q.prompt.includes(a) && q.prompt.includes(b) && q.prompt.includes(target + " 段"));
  assert.equal(b, "AB、CD");
  const segments = a.split("、");
  assert.equal(new Set(segments).size, 2);
  assert.ok(segments.every((x) => ["AB", "CD", "AD", "CB"].includes(x)));
  return [...(a + b)].filter((x) => x === target).length;
});
