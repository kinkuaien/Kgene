import assert from "node:assert/strict";
import test from "node:test";
import { inherit, extensions } from "../app/variants-inherit.ts";
import { inheritExtras } from "../app/extension-inherit.ts";
import { inheritBridges } from "../app/bridge-inherit.ts";
import { seeded } from "../labs/math.ts";
const examples = Object.fromEntries(
  Object.entries(inheritBridges)
    .filter(([, b]) => typeof b.practice === "object")
    .map(([id, b]) => [id + "/example", b.practice]),
);
const extras = Object.fromEntries(
  Object.entries({ ...inheritExtras, ...extensions }).map(([id, v]) => [id + "/extension", v]),
);
const variants = { ...inherit, ...examples, ...extras };

const draws = [
  0,
  1,
  42,
  2026,
  0xffffffff,
  ...Array.from({ length: 80 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0),
];
const sample = (key, seed) => variants[key].make(seeded(seed));
const values = (q) => q.figure.items.map(([, v]) => v);
const numbers = (q) => values(q).map((v) => parseFloat(v));
const cell = (p, i, j) => parseFloat(p.rows[i][1][j]);
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const pct = (n, d) => Math.round((10000 * n) / d) / 100;
const wrong = (q, ...xs) =>
  assert.deepEqual(
    q.pitfalls.map(([x]) => x),
    xs,
    q.prompt,
  );

test("第 1–3 章 54 个生成器返回独立复算图与数值提示", () => {
  assert.equal(Object.keys(variants).length, 54);
  assert.equal(new Set(Object.keys(variants).map((id) => id.split("/")[0])).size, 19);
  for (const [id, v] of Object.entries(variants)) {
    const seen = new Set();
    for (const seed of draws) {
      const q = v.make(seeded(seed)),
        p = q.proof;
      assert.ok(p?.title, id);
      seen.add(JSON.stringify(p));
      assert.notDeepEqual(p, q.figure);
      assert.doesNotMatch(JSON.stringify([p, q.pitfalls]), /undefined|NaN|Infinity|null/);
      assert.ok(q.pitfalls.length >= 1 && q.pitfalls.length <= 2);
      for (const [x, h] of q.pitfalls) {
        assert.ok(Number.isFinite(x));
        assert.match(h, /检查/);
      }
      if (p.kind === "parts") {
        assert.equal(p.unit, q.unit);
        assert.ok(p.items.every(([, x]) => Number.isInteger(x) && x >= 0));
        assert.equal(sum(p.focus.map((i) => p.items[i][1])), q.answer, id);
      } else if (p.kind === "path") {
        const digits = q.tolerance === 0 ? 0 : q.unit === "无量纲" ? 3 : 2;
        assert.ok(String(p.items.at(-1)[1]).startsWith(q.answer.toFixed(digits)), id);
      } else {
        assert.equal(p.kind, "table");
        assert.ok(p.rows.every(([, row]) => row.length === p.headers.length));
        assert.ok(p.rows.some(([, row]) => row.some((x) => String(x).endsWith("*"))));
        if (id === "C02-U05/extension") assert.equal(parseInt(p.rows[1][0]), q.answer);
        else if (q.tolerance === 0)
          assert.ok(
            p.rows.some(([, row]) => row.includes(q.answer + "*") || row.includes(q.answer + "%*")),
            id,
          );
        else {
          const digits = id === "C02-U06/example" ? 3 : 2;
          assert.ok(JSON.stringify(p).includes(q.answer.toFixed(digits)), id);
        }
      }
    }
    assert.ok(seen.size > 1, id);
  }
});

test("原例同法题按本次数据重建分母、期望数和错值", () => {
  for (const seed of draws) {
    let q = sample("C01-U03/q2", seed);
    const [parent, r1, r2] = numbers(q);
    assert.deepEqual(
      q.proof.items.slice(0, 2).map(([, v]) => parseInt(v)),
      [r1 + r2, parent + r1 + r2],
    );
    wrong(q, pct(r1 + r2, parent), pct(r1, parent + r1 + r2));
    q = sample("C01-U05/q1", seed);
    const [aa, het, rec] = numbers(q);
    assert.equal(q.proof.items[2][1], aa * 2 + het + "/" + 2 * (aa + het + rec));
    wrong(q, Math.round((1000 * (aa + het)) / (aa + het + rec)) / 1000);
    q = sample("C01-U02/example", seed);
    const n = numbers(q)[1];
    assert.deepEqual(
      q.proof.items.map(([, x]) => x),
      [n / 4, n / 2, n / 4],
    );
    assert.equal(q.proof.focus[0], values(q)[2] === "红花" ? 0 : 2);
    wrong(q, n / 2);
    q = sample("C02-U02/example", seed);
    const [smooth, wrinkle] = numbers(q),
      expected = (smooth + wrinkle) / 4;
    assert.equal(cell(q.proof, 0, 1), expected);
    assert.equal(cell(q.proof, 0, 2) + cell(q.proof, 1, 2), 0);
    assert.equal(cell(q.proof, 0, 2), wrinkle - expected);
    wrong(q, expected, expected - wrinkle);
    q = sample("C02-U03/example", seed);
    const count = numbers(q)[1];
    assert.equal(q.proof.items[2][1], ((count * 2) / 3).toFixed(2) + " 株");
    wrong(q, count / 2);
    q = sample("C02-U05/example", seed);
    const k = values(q)[0].length / 2;
    assert.equal(q.proof.items[1][1], "1/" + 4 ** k);
    wrong(q, numbers(q)[2] * 2 ** k);
    q = sample("C02-U06/example", seed);
    const obs = numbers(q),
      total = sum(obs),
      p = q.proof;
    const contributions = obs.map((x, i) => {
      const e = (total * [9, 3, 3, 1][i]) / 16;
      assert.equal(cell(p, i, 0), x);
      assert.equal(cell(p, i, 1), e);
      assert.equal(cell(p, i, 2), x - e);
      return cell(p, i, 2) ** 2 / e;
    });
    assert.equal(sum(contributions).toFixed(3), q.answer.toFixed(3));
    wrong(q, Number(sum(obs.map((x) => (x - total / 4) ** 2 / (total / 4))).toFixed(3)));
    q = sample("C02-U07/example", seed);
    const kids = numbers(q)[2];
    assert.equal(q.proof.items[1][1], 2 ** kids + "/" + 3 ** kids);
    wrong(q, pct(1, 2 ** kids));
    q = sample("C02-U08/example", seed);
    const slots = values(q).map((x) => (x.endsWith("_") ? 3 : x[0] === x[0].toLowerCase() ? 1 : 2));
    assert.deepEqual(
      q.proof.rows.slice(0, 3).map(([, row]) => row[1]),
      slots.map((n) => n + "/4"),
    );
    assert.equal(q.proof.rows[3][1][0], slots.reduce((a, b) => a * b) + "/64");
    wrong(q, pct(2 ** slots.filter((x) => x === 3).length, 27));
    q = sample("C03-U01/example", seed);
    const [red, pink, white] = numbers(q);
    assert.equal(q.proof.items[0][1], red + pink + " 株");
    wrong(q, Number((red / white).toFixed(2)));
    q = sample("C03-U02/example", seed);
    const [abo, rh, target] = values(q);
    const ab = 4 / 2 ** (abo.split("i").length - 1);
    const negative = rh.split(" × ").reduce((v, g) => v * [...g].filter((c) => c === "d").length, 1);
    assert.equal(cell(q.proof, 0, 0), ab);
    assert.equal(cell(q.proof, 1, 0), target.includes("阴性") ? negative : 4 - negative);
    assert.equal(cell(q.proof, 2, 0), cell(q.proof, 0, 0) * cell(q.proof, 1, 0));
    wrong(q, 25 * ab);
    q = sample("C03-U03/example", seed);
    const [parents, , goal] = values(q);
    const other = parents.split(" × ")[1],
      balls = [];
    for (const x of ["AB", "Ab", "aB", "ab"])
      for (const i of [0, 1])
        for (const j of [2, 3]) {
          const g = [x[0], other[i]].sort().join("") + [x[1], other[j]].sort().join("");
          if (g.includes("A") !== g.includes("B")) balls.push(g);
        }
    const hits = balls.filter((g) => goal.split(" 或 ").includes(g)).length;
    assert.equal(parseInt(q.proof.items[1][1]), balls.length);
    assert.equal(parseInt(q.proof.items[2][1]), hits);
    wrong(q, pct(hits, 16));
    q = sample("C03-U05/example", seed);
    const sizes = numbers(q);
    assert.equal(parseInt(q.proof.items[1][1]), sum(sizes.slice(q.prompt.includes("至少有中等斑") ? 2 : 1)));
    wrong(q, pct(sizes[3], sum(sizes)));
    q = sample("C03-U06/example", seed);
    const [base, step, height] = numbers(q),
      gene = values(q)[3];
    const ways = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, "0")).filter(
      (bits) => base + step * bits.split("1").length - step === height,
    );
    const matches = ways.filter((bits) =>
      [0, 2].every(
        (i) => bits.slice(i, i + 2).split("1").length - 1 === gene.slice(i, i + 2).replace(/[ab]/g, "").length,
      ),
    );
    assert.equal(parseInt(q.proof.items[1][1]), ways.length);
    assert.equal(parseInt(q.proof.items[2][1]), matches.length);
    wrong(q, pct(matches.length, 16));
  }
});

test("进阶题核对守恒、等号边界和错误分母", () => {
  for (const seed of draws) {
    let q = sample("C01-U04/extension", seed);
    const [n, rate] = values(q)
      .slice(0, 2)
      .map((x) => Number(x.match(/\d+/)[0]));
    for (const i of [0, 1]) assert.equal(sum([0, 1, 2].map((j) => cell(q.proof, i, j))), n);
    const inI = (n * rate) / 100,
      arrivals = (n - inI) / 2;
    wrong(q, inI + arrivals, ((inI + arrivals) * 3) / 4);
    q = sample("C02-U03/extension", seed);
    const k = numbers(q)[2];
    assert.equal(cell(q.proof, 2, 2), 2 ** k + 2);
    wrong(q, pct(2, 3), pct(1, 2 ** k));
    q = sample("C02-U05/extension", seed);
    const goal = numbers(q)[1];
    for (const [i, [, row]] of q.proof.rows.entries()) {
      const [x, y] = row[0].split("/").map(Number);
      assert.equal(x * 100 >= goal * y, i === 1);
    }
    wrong(q, q.answer + 1);
    q = sample("C02-U06/extension", seed);
    const [left, right, factor] = numbers(q);
    const avg = (left + right) / 2,
      base = ((left - avg) ** 2 + (right - avg) ** 2) / avg;
    assert.equal(cell(q.proof, 1, 0), avg * factor);
    assert.equal(cell(q.proof, 1, 1), ((left - avg) * factor) ** 2);
    wrong(q, Math.round(100 * base) / 100, Math.round(100 * base * factor ** 2) / 100);
    q = sample("C03-U05/extension", seed);
    const [a, b, rateA, total] = numbers(q);
    assert.equal(cell(q.proof, 1, 1), total - (a * rateA) / 100);
    wrong(q, pct(total, a + b));
  }
  const boundary = extras["C02-U05/extension"].make(() => 0);
  assert.deepEqual(boundary.proof.rows, [
    ["0 次", ["0/1", "否"]],
    ["1 次", ["1/2", "是*"]],
  ]);
  const zero = examples["C02-U02/example"].make(() => 0.5);
  assert.equal(cell(zero.proof, 0, 2), 0);
  for (const r of [0, 1 - Number.EPSILON]) {
    const q = extras["C03-U05/extension"].make(() => r);
    assert.equal(cell(q.proof, 1, 2), r === 0 ? 0 : 100);
  }
});
