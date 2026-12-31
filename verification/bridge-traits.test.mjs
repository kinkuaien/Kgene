import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { traitsBridges } from "../app/bridge-traits.ts";

function check(id, unit, compute) {
  test(id + " 按题面复算并核对图示", () => {
    const { make } = traitsBridges[id].practice;
    const prompts = new Set(),
      results = new Set();
    for (const random of [
      () => 0,
      () => 1 - Number.EPSILON,
      () => 0.5,
      ...Array.from({ length: 128 }, (_, i) => seeded(Math.imul(i, 2654435761))),
    ]) {
      const q = make(random);
      prompts.add(q.prompt);
      const numbers = q.prompt.match(/\d+/g).map(Number);
      const data = q.figure.items.map(([, v]) => v);
      const exact = compute(numbers, data, q.figure);
      assert.equal(q.unit, unit);
      assert.equal(q.tolerance, unit === "组" ? 0 : 0.0050000001);
      assert.equal(q.answer, Math.round(exact * 100 + 1e-8) / 100, q.prompt);
      results.add(q.answer);
    }
    assert.ok(prompts.size > 20);
    if (unit === "组") assert.deepEqual(results, new Set([0, 1, 2]));
  });
}

check("C14-U07", "", ([n, a, b], data) => {
  assert.deepEqual(data, [n, a, n, b]);
  assert.ok(a < n && b < n && a > 0 && b > 0);
  const c = n - a,
    d = n - b;
  // 四格表交叉乘积公式
  return (2 * n * (a * d - b * c) ** 2) / ((a + c) * (b + d) * (a + b) * (c + d));
});
check("C14-U08", "倍", ([n, a, b], data) => {
  assert.deepEqual(data, [n, a, n, b]);
  assert.ok(0 < b && b < a && a <= n);
  return a / n / (b / n);
});
check("C15-U02", "%", ([g, m, w], data) => {
  assert.deepEqual(data, [g, m, w]);
  assert.ok(w > 0);
  return 100 * (1 - g / (g + m));
});
check("C15-U04", "%", ([c, k, p, v], data) => {
  assert.deepEqual(
    data.map((s) => parseInt(s, 10)),
    [c, k, p, 1, v],
  );
  assert.ok(v > 0 && v < c * k * p);
  return (100 * v) / p / k / c;
});
check("C15-U05", "%", ([a, b, c, d], data) => {
  assert.deepEqual(data, [a, b, c, d]);
  return 100 - (100 * c) / (a + b + c + d);
});
check("C15-U06", "组", ([n, a, x, m, b, y], data) => {
  assert.deepEqual(data, [`${a}/${n} 份`, x + "%", `${b}/${m} 份`, y + "%"]);
  assert.ok(a <= n && b <= m);
  return [100 * a - n * x, 100 * b - m * y].filter((v) => v > 0).length;
});
check("C15-U08", "倍", ([n, a, b], data, figure) => {
  assert.deepEqual(data, [a, b]);
  assert.ok(figure.title.includes(n + " 单位"));
  assert.ok(b < a && a < 100);
  return (n - (n * b) / 100) / (n - (n * a) / 100);
});
