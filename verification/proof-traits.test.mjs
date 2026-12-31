import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { traits } from "../app/variants-traits.ts";
import { evolution } from "../app/variants-evolution.ts";
import { traitsBridges } from "../app/bridge-traits.ts";
import { evolutionBridges } from "../app/bridge-evolution.ts";
import { traitsExtras } from "../app/extension-traits.ts";

const cases = { ...traits, ...evolution };
for (const [id, b] of Object.entries({ ...traitsBridges, ...evolutionBridges }))
  if (typeof b.practice === "object") cases[id + "/example"] = b.practice;
for (const [id, b] of Object.entries(traitsExtras)) cases[id + "/extension"] = b;

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const num = (v) => Number(String(v).match(/-?\d+(?:\.\d+)?/)?.[0]);
const close = (a, b, epsilon = 1e-8) => assert.ok(Math.abs(a - b) <= epsilon + 1e-9, `${a} vs ${b}`);

// Reconstruct the result from the displayed cells, independently of the answer field.
const tables = {
  "C14-U02/q0": (rows) => {
    const mean = sum(rows.map((row) => row[0])) / rows.length;
    for (const [v, d, s] of rows) {
      assert.equal(v - mean, d);
      assert.equal(d * d, num(s));
    }
    return sum(rows.map((row) => num(row[2]))) / (rows.length - 1);
  },
  "C14-U07/example": (rows) =>
    sum(
      rows.map(([v, e, d]) => {
        assert.equal(v - e, num(d));
        return (v - e) ** 2 / e;
      }),
    ),
  "C15-U02/example": (rows) => (100 * rows[1][0]) / num(rows[1][1]),
  "C15-U06/example": (rows) => rows.filter(([, d]) => d > 0).length,
  "C15-U06/q2": (rows) => num(rows[1][0]),
  "C15-U07/extension": (rows) => (100 * sum(rows.slice(0, 3).map((row) => num(row[2])))) / rows[3][0],
  "C15-U08/example": (rows) => num(rows[1][1]) / num(rows[0][1]),
  "C16-U03/q2": (rows) => rows.filter(([, a, b]) => a === "是" && b === "是").length,
  "C16-U06/q1": (rows) =>
    sum(
      rows.map(([n, k, t]) => {
        assert.equal(num(t), n * k);
        return n * k;
      }),
    ),
  "C16-U07/q1": (rows) => sum(rows.slice(0, 2).map(([a, b]) => a + b)),
  "C16-U08/q1": (rows) => num(rows[0][2]) - num(rows[1][2]),
  "C17-U03/q1": (rows) => {
    for (let i = 1; i < rows.length; i++) assert.equal(rows[i][0], -rows[i - 1][0] / 2);
    return Math.abs(rows.at(-1)[0]);
  },
  "C17-U03/example": (rows) => {
    for (const [f, m] of rows.slice(0, 3)) close((2 * num(f) + num(m)) / 3, num(rows.at(-1)[0]), 0.005);
    return num(rows.at(-1)[1]);
  },
  "C17-U04/extension": (rows) => rows[1][0] / 2,
  "C17-U07/extension": (rows) => num(rows[1][0]),
};
function fromProof(id, q) {
  const p = q.proof;
  if (p.kind === "table") return tables[id](p.rows.map((row) => row[1]));
  if (p.kind === "path") {
    const v = p.items.at(-1)[1];
    if (q.tolerance) assert.ok(v.includes(q.answer.toFixed(2)));
    return num(v);
  }
  assert.equal(p.kind, "parts");
  const values = p.items.map(([, v]) => v);
  assert.ok(values.every((v) => v >= 0 && Number.isFinite(v)));
  const selected = sum(p.focus.map((i) => values[i]));
  return q.unit === "%" || q.unit === "个百分点" ? (100 * selected) / sum(values) : selected;
}

// Typical alternative calculations from the original givens, in input units.
const wrong = {
  "C14-U01/q0": (a, b) => 2 * (a + b),
  "C14-U01/q2": (n) => 100 / 4 ** n,
  "C14-U02/q0": (...xs) => sum(xs.map((x) => (x - sum(xs) / xs.length) ** 2)) / xs.length,
  "C14-U02/q1": (n, s) => s / n,
  "C14-U03/q0": (...v) => (100 * v[0]) / sum(v),
  "C14-U03/q2": (a, b, c) => (100 * (b - a)) / (c - a),
  "C14-U04/q0": (a, b, m) => (100 * (a - b)) / m,
  "C14-U04/q2": (a, b) => a + b,
  "C14-U05/q0": (n, k) => Math.sqrt((100 * k) / n),
  "C14-U05/q2": (n, m, d) => (100 * (m - d)) / n,
  "C14-U06/q1": (a, _, b) => a - b,
  "C14-U07/q0": (n, _, c) => [(100 * c) / n, c],
  "C14-U07/q1": (_, e) => -e,
  "C14-U08/q1": (_, a, b) => 100 * (a / b - 1),
  "C15-U01/q1": (...v) => sum(v),
  "C15-U02/q2": (a, b) => (200 * a * b) / (a + b) ** 2,
  "C15-U03/q0": (a, b) => 4 * (a + b),
  "C15-U04/q1": (a, b) => b / (1000 * a),
  "C15-U05/q0": (...v) => sum(v),
  "C15-U05/q2": (a, b) => (a + b) / 4,
  "C15-U06/q0": (a, b, c) => (100 * (a + b)) / c,
  "C15-U06/q2": (n, p) => Math.floor((n * p) / 100),
  "C15-U07/q0": () => 50,
  "C15-U07/q2": (a, b, c, d) => [50, (100 * (a + b)) / (a + b + c + d)],
  "C15-U08/q1": (a, _, z) => (100 * z) / (a + z),
  "C16-U01/q0": (_, n) => 2 ** n,
  "C16-U02/q2": (a, b, c) => a + b * 2 - c,
  "C16-U03/q0": (a, _, t) => 100 * (1 - t / a),
  "C16-U04/q1": (n, start) => Math.floor((n - start) / 2),
  "C16-U05/q0": (a, b) => ((a + b) * 2) / 3,
  "C16-U06/q1": (a, b) => a + b,
  "C16-U07/q1": (a, b) => a + b,
  "C16-U08/q1": (n, a, m, b) => 100 * (a / n / (b / m) - 1),
  "C17-U01/q0": (a, b, c) => (100 * (b + c)) / (a + b + c),
  "C17-U01/q2": (a, b, t) => a + ((b - a) * t) / 100,
  "C17-U02/q0": (p, n) => (n * p * (100 - p)) / 10000,
  "C17-U02/q1": (a, b) => {
    const q = Math.sqrt(b / (a + b));
    return 200 * q * (1 - q);
  },
  "C17-U03/q0": (a, b) => (a + b) / 2,
  "C17-U03/q1": (a, b, n) => Math.abs(a - b) / 2 ** (n - 1),
  "C17-U04/q0": (a, b, p) => 100 * (1 - p / 100) ** (a + b),
  "C17-U04/q2": (a, b) => a / b,
  "C17-U05/q0": (p) => (100 * p) / (100 + p),
  "C17-U05/q1": (a, b, c) => (100 * (b - c)) / (2 * b - c - a),
  "C17-U06/q0": (a, n) => a * sum(Array.from({ length: n }, (_, i) => 2 ** (i + 1))),
  "C17-U06/q2": (n) => 2 ** n,
  "C17-U07/q1": (a, b) => (a * b) / 100,
  "C17-U08/q0": (a, b, c) => (100 * (b + c)) / a,
  "C14-U07/example": (n, a, _, b) => {
    const e = (a + b) / 2;
    return (a - e) ** 2 * (1 / e + 1 / (n - e));
  },
  "C14-U08/example": (n, a, m, b) => [100 * (a / n - b / m), b / a],
  "C15-U02/example": (a, b, c) => (100 * b) / (a + b + c),
  "C15-U04/example": (a, b, c, d, v) => (100 * v) / (a * b),
  "C15-U05/example": (a, b, c, d) => (100 * (a + b)) / (a + b + c + d),
  "C15-U06/example": (a, n, x, b, m, y) =>
    100 * a === n * x || 100 * b === m * y
      ? Number(100 * a >= n * x) + Number(100 * b >= m * y)
      : Number(100 * a < n * x) + Number(100 * b < m * y),
  "C15-U08/example": (a, b) => [a / b, (100 - a) / (100 - b)],
  "C16-U01/example": (_, v, n) => v / 2 ** (n - 1),
  "C16-U03/example": (f, _, a, b) => 100 * (1 - b / f),
  "C17-U02/example": (n, a) => Math.sqrt(n * a) - a,
  "C17-U03/example": (a, b) => (a + b) / 2,
  "C14-U02/extension": (e, v) => [e, v],
  "C14-U03/extension": (x, h, d) => x + d,
  "C14-U06/extension": (a, b, c, d) => Math.min(b, d) - Math.max(a, c) + 1,
  "C14-U07/extension": (a, b, c, d) => a / (a + b) / (c / (c + d)),
  "C15-U01/extension": (n, f, m) => (100 * (m + f - n)) / n,
  "C15-U02/extension": (a, b, c) => (100 * b) / (a + b + c),
  "C15-U07/extension": (a, b, c) => (100 * c) / (a + b + c),
  "C16-U02/extension": (a, b, c) => (100 * a) / (a + b + c),
  "C16-U04/extension": (_, n, a, b) => [n / 2, Math.max(0, n / 2 - (b - a + 1))],
  "C17-U01/extension": (a, b, c) => [(100 * (b - c)) / (b - a), Math.abs(c - a)],
  "C17-U04/extension": (p, l) => {
    let k = 1;
    while (BigInt(100 - p) ** BigInt(k) * 100n > BigInt(l) * 100n ** BigInt(k)) k++;
    return k;
  },
  "C17-U07/extension": (p, q, n) => Math.ceil((100 * n) / p),
};

const numbers = (value) => (String(value).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
function verify(id, q) {
  const frame = q.proof;
  assert.ok(frame && frame.title !== q.figure.title);
  assert.doesNotMatch(JSON.stringify([frame, q.pitfalls]), /NaN|Infinity|undefined|null|\.\d{8,}/);
  close(fromProof(id, q), q.answer, q.tolerance);
  const inputs = q.figure.items.flatMap(([, v]) => numbers(v));
  let expected;
  if (id === "C16-U03/q2") {
    const [lo, hi] = frame.headers.slice(1, 3).map(num);
    assert.ok(inputs.includes(lo) && inputs.includes(hi));
    expected = [inputs.filter((v) => v >= lo && v <= hi).length, inputs.filter((v) => v > lo && v < hi).length];
  } else expected = [wrong[id](...inputs)].flat();
  assert.equal(q.pitfalls.length, expected.length);
  q.pitfalls.forEach(([v, hint], i) => {
    assert.ok(hint.startsWith("检查"));
    close(v, expected[i], 0.005);
  });
}
for (const [id, variant] of Object.entries(cases)) {
  test(id + " 复算图和错值按本题数据同步", () => {
    const signatures = new Set();
    function check(q) {
      verify(id, q);
      signatures.add(JSON.stringify(q.proof));
    }
    for (let i = 0; i < 128; i++) check(variant.make(seeded(Math.imul(i, 0x9e3779b9))));
    for (let mask = 0; mask < 64; mask++) {
      let j = 0;
      check(variant.make(() => (mask & (1 << j++) ? 1 - Number.EPSILON : 0)));
    }
    assert.ok(signatures.size >= 4);
  });
}
test("严格界值取等时，前一份未越过", () => {
  const draws = [25.5 / 96, 9.5 / 12];
  const q = cases["C15-U06/q2"].make(() => draws.shift());
  assert.deepEqual(
    q.proof.rows.map(([, r]) => r),
    [
      [91, "等于", "否"],
      ["92*", "高于", "是*"],
    ],
  );
  assert.equal(q.pitfalls[0][0], 91);
});
test("两组负荷同时等于各自阈值", () => {
  const q = cases["C15-U06/example"].make(() => 0.5);
  assert.equal(q.answer, 0);
  assert.deepEqual(
    q.proof.rows.map(([, r]) => r.slice(1)),
    [
      [0, "否*"],
      [0, "否*"],
    ],
  );
  assert.equal(q.pitfalls[0][0], 2);
});
test("落空上限与最小整组边界", () => {
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 8; j++) {
      const draws = [(i + 0.5) / 5, (j + 0.5) / 8];
      const q = cases["C17-U04/extension"].make(() => draws.shift());
      const [, p, l] = q.figure.items.map(([, v]) => num(v));
      for (const [, [count, value, label]] of q.proof.rows) {
        const miss = BigInt(100 - p) ** BigInt(count) * 100n,
          base = 100n ** BigInt(count);
        assert.equal(label, miss <= BigInt(l) * base ? "是*" : "否");
        close(num(value), Number(miss) / Number(base), 0.005);
      }
    }
});
test("成体期望刚好达到目标与不足一次的边界", () => {
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 20; k++) {
        const draws = [(i + 0.5) / 7, (j + 0.5) / 3, (k + 0.5) / 20];
        const q = cases["C17-U07/extension"].make(() => draws.shift());
        const [p, s, n] = q.figure.items.map(([, v]) => num(v));
        for (const [, [count, expected, label]] of q.proof.rows) {
          close(expected, (num(count) * p * s) / 10000);
          assert.equal(label, expected >= n ? "是*" : "否");
        }
      }
});
