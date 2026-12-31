import assert from "node:assert/strict";
import test from "node:test";
import { seeded } from "../labs/math.ts";
import { evidence } from "../app/variants-evidence.ts";
import { evidenceBridges } from "../app/bridge-evidence.ts";
import { evidenceExtras } from "../app/extension-evidence.ts";

const examples = Object.entries(evidenceBridges)
  .filter(([, b]) => typeof b.practice === "object")
  .map(([id, b]) => [id + "/example", b.practice]);
const variants = {
  ...evidence,
  ...Object.fromEntries(examples),
  ...Object.fromEntries(Object.entries(evidenceExtras).map(([id, g]) => [id + "/extension", g])),
};
const pct = (a, b) => Math.floor((a * 20000 + b) / (2 * b)) / 100;
const sum = (arr) => arr.reduce((a, b) => a + b, 0);

// 只按条件图的原始计数复算。每项依次为重点结果、易错输入、应在图中出现的中间量。
const checks = {
  "C07-U01/q1": ([a, b, c]) => [pct(a + c, a + b + c), [66.67, pct(b, a + b + c)], [a + c, a + b + c]],
  "C07-U02/q2": ([n, a, x]) => [pct(a - x, a), [pct(a - x, n), pct(x, a)], [a - x, a]],
  "C07-U03/q2": ([a, x, b, y]) => [
    pct(a + b, a + b + x + y),
    [pct(x + y, a + b + x + y), pct(a, a + x)],
    [a + b, x + y],
  ],
  "C07-U04/q1": ([n, k, m]) => [n + k * m, [n + m, n], [k * m]],
  "C07-U05/q1": ([a, b, x, y]) => [pct(x, b + x), [pct(x, a + x), pct(x, a + b + x + y)], [b + x]],
  "C07-U06/q2": ([, a, b, x]) => [a - x + b - x, [a + b - x, x], [a - x, b - x]],
  "C08-U01/q1": ([a, b, c]) => [pct(a, a + b), [pct(a, a + b + c), pct(b, a + b)], [a + b]],
  "C08-U02/q2": ([n, a, b]) => [pct(n - a - b, n), [pct(n - a, n), pct(n - a - b, n - a)], [a + b, n]],
  "C08-U03/q1": ([a, b]) => [((a + b) * 34) / 100, [((a + b) * 68) / 100, (b * 34) / 100], [a + b]],
  "C08-U03/q2": ([n, a, t]) => [
    pct(n - a - t, 2 * n),
    [pct(n - a - t, n), pct(a + t, 2 * n)],
    [n - a - t, 2 * n],
  ],
  "C08-U04/q0": ([n, ...stems]) => [
    n - 2 * sum(stems),
    [n - sum(stems), n - sum(stems) === 2 * sum(stems) ? sum(stems) : sum(stems) * 2],
    [sum(stems), 2 * sum(stems)],
  ],
  "C08-U05/q1": ([a, b]) => [2 * a + 2 * b, [8 * (a + b), a + b], [a + b, 8 * (a + b)]],
  "C08-U05/q2": ([bp, n, w]) => {
    const free = bp - n * w;
    return [free / (n - 1), [Math.floor((free * 20 + n) / (2 * n)) / 10, free], [n * w, free, n - 1]];
  },
  "C08-U06/q1": ([a, b]) => [2 * a + 4 * b, [2 * (a + b), a + 2 * b], [2 * a, 4 * b]],
  "C09-U01/q1": ([n, r]) => [n * (2 ** r - 2), [n * (2 ** r - 1), n * 2 ** r], [2 * n, n * 2 ** r]],
  "C09-U01/q2": ([a, b]) => {
    const k = (a + b) / (a / 2);
    return [Math.log2(k), [Math.log2(k / 2), k], [a / 2, a + b, k]];
  },
  "C09-U02/q1": ([a, b, s]) => [Math.max(a, b) / s, [(a + b) / s, Math.min(a, b) / s], [a / s, b / s]],
  "C09-U02/q2": ([n, m, e]) => [
    2 * (n - m) - e,
    [2 * n - m - e, m === e ? 2 * n : 2 * (n - m)],
    [2 * n, 2 * m, e],
  ],
  "C09-U03/q1": ([a, b, c, d, i]) => [
    a + c + d,
    [a + b + c + d, a + c + d + i],
    [a + b + c + d + i, a + b + c + d],
  ],
  "C09-U04/q1": ([n, s, t, a, b]) => [
    n - s - t - a - b,
    [n - t - a - b, n - s - a - b],
    [n - s, n - s - t, a + b],
  ],
  "C09-U05/q1": ([a, b]) => [a / 3 - 2 + b / 3 - 2, [(a + b) / 3 - 2, (a + b) / 3 - 3], [a / 3 - 2, b / 3 - 2]],
  "C09-U05/q2": ([a, b]) => [a + 1 + b + 1, [a + b, a + b + 1], [a + 1, b + 1]],
  "C09-U06/q2": ([n, a, b, x]) => [pct(a - x + b, n), [pct(a + b, n), pct(x, n)], [a + b - x, n]],
  "C10-U01/q1": ([a, b, c]) => [
    pct(b + 2 * c, 2 * (a + b + c)),
    [pct(b + c, a + b + c), pct(b + c, 2 * (a + b + c))],
    [b + 2 * c, 2 * (a + b + c)],
  ],
  "C10-U02/q1": ([a, b]) => [3 * b - 3 * a, [b - a, 3 * b], [3 * a, 3 * b]],
  "C10-U03/q1": ([n, w, x]) => [n * w - x * w, [x * w, n * w - x], [n * w, x * w]],
  "C10-U04/q1": ([n, x, y]) => [n - x - y, [n - x, x === y ? y : n - y], [n - x, y]],
  "C10-U05/q1": ([a, b, x, y]) => [
    pct(a * x, a * x + b * y),
    [pct(a, a + b), pct(a * x, a * x + b)],
    [a * x, b * y],
  ],
  "C10-U06/q1": ([a, b, c]) => [
    pct(b + c, a + b + c),
    [pct(c, a + b + c), pct(b, a + b + c)],
    [b + c, a + b + c],
  ],
  "C10-U07/q1": ([n, t, p]) => [n - t + 1 - p, [n - t + 2 - p, 1 + p], [n - t - 2 * p]],
  "C08-U03/example": ([n, a]) => {
    const at = (n * a) / 50;
    return [3 * n - at, [2 * n], [2 * at, 3 * (n - at)]];
  },
  "C08-U05/example": ([n, w, g]) => [n * (w + g) - g, [n * (w + g), n * w], [n - 1, (n - 1) * g]],
  "C09-U06/example": ([a, b, c]) => [a * b * c, [a + b + c, a === 2 && b === 2 ? 4 : a * b + c], [a * b]],
  "C10-U01/example": ([m, u]) => [pct(m, m + u), [m === u ? 100 : pct(u, m + u)], [m, m + u]],
  "C10-U03/example": ([n, , , , k]) => {
    let stable = 0;
    for (let i = 1; i < k; i++) stable = stable * 2 + n;
    return [stable, [n * 2 ** (k - 1), n * (2 ** k - 1)], [n * 2 ** k, n * 2 ** (k - 1), n]];
  },
  "C10-U05/example": (_, raw) => {
    const [base, a, b] = raw.map((row) => row.split("、"));
    const counts = base.map((v, i) => Number(a[i] !== v) + Number(b[i] !== v));
    const cols = counts.flatMap((n, i) => (n ? [i + 1] : []));
    return [cols.length, [sum(counts), counts.filter((n) => n === 2).length], [cols.join("、")]];
  },
  "C07-U01/extension": ([n, a, x, y]) => [a / x + (n - a) / y, [a / x, n], [a / x, (n - a) / y]],
  "C07-U02/extension": ([n, a, b, x]) => [a + b + x - n, [n - x, a + b], [a + b, n - x]],
  "C07-U04/extension": ([n, a, b]) => {
    const x = b - a,
      y = n + a - b;
    return [Math.min(x, y), [Math.max(x, y), Math.min(x, y) - 1], [x, y]];
  },
  "C07-U05/extension": ([a, p, q]) => [(a * p) / q, [(a * p) / 100], [(a * p) / 100]],
  "C07-U06/extension": ([n, x, s]) => [
    pct(n - x - s, n - x),
    [pct(n - x - s, n), pct(s, n - x)],
    [n - x - s, n - x],
  ],
  "C08-U03/extension": ([n, h]) => [h - 2 * n, [3 * n - h, n], [2 * n]],
  "C08-U05/extension": ([n, w, g]) => [(n + g) / (w + g), [(n - w) / (w + g)], [n + g, w + g]],
  "C09-U01/extension": ([h, m, l, k]) => {
    let t = 2 * (h + m + l);
    for (let i = 0; i < k; i++) t *= 2;
    return [pct(2 * h + m, t), [pct(2 * h + m, t / 2), pct(2 * h, t)], [2 * h + m, t]];
  },
  "C09-U04/extension": ([size, a, b]) => {
    const d = a - b,
      target = Math.ceil(d / size) * size;
    return [target - d, [target - d + size, Math.abs(d) % size], [d, target || 0]];
  },
  "C10-U01/extension": ([a, x, b, y]) => [
    pct(a * x, a * x + b * y),
    [pct(a, a + b)],
    [a * x, b * y, a * x + b * y],
  ],
  "C10-U05/extension": (_, raw) => {
    const [a, b, c] = raw.map((s) => s.split("、"));
    const both = a.filter((v) => b.includes(v));
    return [
      c.filter((v) => both.includes(v)).length,
      [both.length, new Set([...a, ...b, ...c]).size],
      [both.join("、") + " 号"],
    ];
  },
};

test("三组生成器覆盖 25 节", () => {
  assert.equal(Object.keys(variants).length, 47);
  assert.equal(new Set(Object.keys(variants).map((k) => k.split("/")[0])).size, 25);
  assert.deepEqual(Object.keys(variants).sort(), Object.keys(checks).sort());
});
for (const [id, g] of Object.entries(variants)) {
  test(id + " 复算及错值", () => {
    function verify(q) {
      const raw = q.figure.items.map(([, v]) => v);
      const [answer, errors, middle] = checks[id](raw.map(parseFloat), raw);
      assert.equal(q.answer, answer);
      const f = q.proof;
      assert.notEqual(f.title, q.figure.title);
      const cells = f.kind === "table" ? f.rows.flatMap(([, values]) => values) : f.items.map(([, v]) => v);
      const focus =
        f.kind === "table"
          ? cells.filter((v) => String(v).endsWith("*")).map((v) => v.slice(0, -1))
          : f.focus.map((i) => cells[i]);
      const text =
        q.unit === "%"
          ? answer.toFixed(2) + "%"
          : q.unit === "nm"
            ? answer.toFixed(2) + " nm"
            : id === "C08-U05/q2"
              ? answer.toFixed(1) + " bp"
              : String(answer);
      assert.deepEqual(focus.map(String), [
        f.kind === "path" && q.tolerance === 0 ? text + " " + q.unit : text,
      ]);
      for (const value of middle)
        assert.ok(
          cells.some((v) => (typeof value === "string" ? v === value : parseFloat(v) === value)),
          JSON.stringify({ value, cells }),
        );
      assert.deepEqual(
        q.pitfalls.map(([v]) => v),
        errors,
      );
      assert.equal(new Set(errors).size, errors.length);
      assert.ok(errors.some((v) => Math.abs(v - answer) > q.tolerance));
      for (const [wrong, hint] of q.pitfalls) {
        assert.ok(Number.isFinite(wrong) && wrong >= 0);
        assert.match(hint, /检查/);
      }
    }
    for (let i = 0; i < 128; i++) verify(g.make(seeded(Math.imul(i, 0x9e3779b1) >>> 0)));
    for (let mask = 0; mask < 32; mask++) {
      let j = 0;
      verify(g.make(() => (mask & (1 << j++) ? 1 - Number.EPSILON : 0)));
    }
  });
}

test("双标占比恰在舍入中点，分母为带甲卡数", () => {
  const draws = [0, 23 / 32, 0];
  const { proof } = evidence["C07-U02/q2"].make(() => draws.shift());
  assert.deepEqual(proof.rows[0][1], [116, 12, 128, "90.63%*"]);
});
test("汇合数等于到端数时，两种错法不能共用一个输入", () => {
  const { pitfalls } = evidence["C09-U02/q2"].make(() => 0);
  assert.deepEqual(
    pitfalls.map(([v]) => v),
    [20, 22],
  );
  assert.match(pitfalls[1][1], /汇合和到端/);
});
