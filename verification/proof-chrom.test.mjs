import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { chrom } from "../app/variants-chrom.ts";
import { chromBridges } from "../app/bridge-chrom.ts";
import { chromExtras } from "../app/extension-chrom.ts";

const examples = Object.fromEntries(
  Object.entries(chromBridges)
    .filter(([, b]) => b.practice?.make)
    .map(([id, b]) => [id, b.practice]),
);
const values = (q) => q.figure.items.map(([, v]) => v);
const numbers = (q) => values(q).map((v) => parseFloat(v));
const errors = (q) => q.pitfalls.map(([value]) => value);
const round = (x, d = 2) => Math.round(x * 10 ** d + 1e-9) / 10 ** d;
const samples = function* (v) {
  for (const edge of [0, 1 - Number.EPSILON]) yield v.make(() => edge);
  for (let i = 0; i < 128; i++) yield v.make(seeded(Math.imul(i, 2654435761)));
};

// Match the result at the end of a path, in a highlighted cell or in the parts breakdown.
function displayed(q) {
  const p = q.proof;
  if (p.kind === "table") {
    if (p.title.includes("有斑占")) return Number(p.title.match(/([\d.]+)%/)[1]);
    const cells = p.rows.flatMap(([, cells]) => cells).filter((v) => String(v).endsWith("*"));
    return parseFloat(String(cells[0]).replace("≈", ""));
  }
  if (p.kind === "parts") return p.focus ? p.items[p.focus[0]][1] : p.items.reduce((sum, [, v]) => sum + v, 0);
  return Number(
    String(p.items.at(-1)[1])
      .match(/-?\d+(?:\.\d+)?/g)
      .at(-1),
  );
}
test("20 节的 58 个生成器均随题复算，错值互异且不命中答案", () => {
  const ids = new Set();
  let total = 0;
  for (const group of [examples, chrom, chromExtras])
    for (const [id, v] of Object.entries(group)) {
      ids.add(id.split("/")[0]);
      total++;
      const drawings = new Set();
      for (const q of samples(v)) {
        const p = q.proof;
        assert.notDeepEqual(p, q.figure, id);
        assert.equal(displayed(q), q.answer, id + " " + q.prompt);
        drawings.add(JSON.stringify(p));
        assert.ok(q.pitfalls.length >= 1 && q.pitfalls.length <= 2, id);
        assert.equal(new Set(errors(q)).size, q.pitfalls.length, id);
        for (const [value, tip] of q.pitfalls) {
          assert.ok(Number.isFinite(value) && Math.abs(value - q.answer) > q.tolerance, id);
          assert.match(tip, /检查/);
        }
      }
      assert.ok(drawings.size > 1, id);
    }
  assert.equal(ids.size, 20);
  assert.equal(total, 58);
});

test("原例同法题根据本次亲本、范围和计数重建中间量", () => {
  for (const [id, v] of Object.entries(examples))
    for (const q of samples(v)) {
      const p = q.proof,
        [a, b, c, d] = numbers(q),
        raw = values(q);
      switch (id) {
        case "C04-U01": {
          const purple = raw[2].includes("紫花");
          const high = b - b / 4,
            flower = purple ? high - high / 4 : high / 4;
          assert.deepEqual(
            p.items.map(([, v]) => parseFloat(v)),
            [high, flower, flower / 4],
          );
          assert.equal(errors(q)[0], flower);
          break;
        }
        case "C04-U02":
          assert.deepEqual(
            p.rows.map(([, r]) => parseFloat(r[2])),
            [2 * a, a, a / 2],
          );
          assert.deepEqual(errors(q), [a, 2 * a]);
          break;
        case "C04-U04":
          assert.deepEqual(
            p.rows.map(([, r]) => r[2]),
            [d, d + 1],
          );
          assert.equal(errors(q)[0], c / 4);
          break;
        case "C04-U05":
          assert.equal(parseFloat(p.items[1][1]), Math.round(b * 10));
          assert.equal(errors(q)[0], b);
          break;
        case "C05-U01": {
          const single = Math.sqrt(a / (a + b));
          assert.equal(p.items[1][1], "≈" + single.toFixed(5));
          assert.equal(errors(q)[0], round(100 * single));
          assert.equal(p.items[2][1], q.figure.title.startsWith("Ab/") ? "2q" : "1 − 2q");
          break;
        }
        case "C05-U06":
        case "C06-U03": {
          const sets = raw.map((range) => {
            const [lo, hi] = range.split("–").map(Number);
            return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
          });
          const both = sets[0].filter((k) => sets[1].includes(k)),
            excluded = both.filter((k) => sets[2].includes(k));
          assert.deepEqual(
            both.filter((k) => !excluded.includes(k)),
            [displayed(q)],
          );
          assert.ok(excluded.includes(errors(q)[0]));
          assert.equal(
            p.items[1][1],
            excluded.length === 1 ? String(excluded[0]) : excluded[0] + "–" + excluded.at(-1),
          );
          break;
        }
        case "C06-U02":
          assert.deepEqual(p.rows[1][1].map(parseFloat), [b, 2 * a - b, a, 4 * a]);
          assert.equal(errors(q)[0], 4 * a - b);
          break;
        case "C06-U04":
          assert.equal(p.rows[1][1][2], raw[3] === "不存活" ? 0 : a / 4);
          assert.ok(errors(q).includes(a));
          break;
        case "C06-U05": {
          const tally = [..."ABCD"].map((label) => raw[0].split(label).length - 1);
          assert.deepEqual(p.rows[0][1], tally);
          assert.deepEqual(
            p.rows[2][1].map(parseFloat),
            tally.map((x) => x + 1),
          );
          assert.equal(errors(q)[0], tally["ABCD".indexOf(raw[2])]);
          break;
        }
        default:
          assert.fail(id);
      }
    }
});

test("进阶题核对分母、分段重组、组数与标记剂量的典型错法", () => {
  for (const [id, v] of Object.entries(chromExtras))
    for (const q of samples(v)) {
      const [a, b, c, d] = numbers(q),
        p = q.proof;
      let wrong;
      switch (id) {
        case "C04-U02":
          assert.equal(p.rows[0][1][2] + p.rows[1][1][2], b);
          assert.equal(parseFloat(p.rows[0][1][0]) + p.rows[1][1][0], a);
          wrong = (2 * b) / c;
          break;
        case "C04-U03":
          assert.equal(p.items[2][1], 2 * a + b + c);
          wrong = c / 2;
          break;
        case "C04-U05":
          assert.equal(p.rows[1][1][2], b * 2 ** c);
          wrong = round((100 * a) / (a + b));
          break;
        case "C05-U03": {
          const fraction = values(q)[0] === "AB/ab" ? 100 - b : b;
          assert.equal(p.rows[0][1][1], fraction + "%");
          wrong = (c * fraction) / 200;
          break;
        }
        case "C05-U04":
          assert.equal(parseFloat(p.items[2][1]), (c * (a + b)) / 100 - 2 * d);
          wrong = a + b;
          break;
        case "C05-U05":
          assert.equal(parseFloat(p.items[1][1]), (a * b * d) / 10000);
          wrong = c === 1 ? 0 : (a * b * d) / 10000;
          break;
        case "C05-U07":
          assert.deepEqual(p.rows[2][1].slice(0, 2), [a + c, a - (a * b) / 100 + (c * d) / 100]);
          wrong = (100 - b + d) / 2;
          break;
        case "C06-U01":
          assert.equal(p.rows[1][1][2], 24 - (d - c + 1));
          wrong = a * (d - c);
          break;
        case "C06-U06":
          assert.equal(p.rows[1][1][1] - p.rows[0][1][1], c);
          wrong = (c / (b - a / 2)) * 2;
          break;
        case "C06-U07":
          for (let j = 0; j < 3; j++)
            assert.equal(
              p.rows.slice(0, 3).reduce((s, [, row]) => s + parseFloat(row[j]), 0),
              [a, b, c][j],
            );
          wrong = b;
          break;
        default:
          assert.fail(id);
      }
      assert.equal(errors(q)[0], wrong, id);
    }
});

test("四分体、剂量和双交换的计数口径", () => {
  for (const q of samples(chrom["C04-U06/q2"])) {
    const [x, y, u, p] = numbers(q),
      v = (u * p) / 100;
    assert.deepEqual(
      q.proof.rows.slice(0, 2).map(([, row]) => row[2]),
      [u + (x - 1) * v, u + (y - 1) * v],
    );
    assert.equal(errors(q)[0], (x - 1) * v);
  }
  for (const q of samples(chrom["C05-U02/q0"])) {
    const [x, y] = numbers(q);
    assert.deepEqual(
      q.proof.items.slice(0, 2).map(([, v]) => parseFloat(v)),
      [4 * (x + y), 2 * x],
    );
    assert.equal(errors(q)[0], (100 * x) / (x + y));
  }
  for (const q of samples(chrom["C05-U04/q1"])) {
    const [, , x, y, u, v] = numbers(q);
    assert.deepEqual(errors(q), [(x + y) / 10, (x + y + 2 * (u + v)) / 10]);
    assert.equal(q.proof.items[2][1], x + y + u + v + "/1000");
  }
  for (const q of samples(chrom["C05-U07/q1"])) {
    const [a, b, c, d, e, f, g, h] = numbers(q),
      total = a + b + c + d + e + f + g + h;
    const expected = ((c + d + g + h) * (e + f + g + h)) / total;
    assert.equal(q.proof.items[2][1], expected + " 只");
    assert.equal(displayed(q), round((g + h) / expected, 3));
  }
  for (const q of samples(chrom["C06-U04/q2"])) {
    const [x, y] = numbers(q);
    assert.deepEqual(q.proof.rows[2][1], [4 * (x + y), 2 * x, 2 * x + 4 * y + "*"]);
    assert.deepEqual(errors(q), [4 * y, 4 * (x + y) - x]);
  }
});
test("负干涉、并发系数与干涉相等、密度互为倒数及两段恰好等长", () => {
  const seen = new Set();
  for (let i = 0; i < 2048; i++) {
    for (const key of ["C05-U05/q0", "C05-U06/q0", "C06-U03/q0"]) {
      const q = chrom[key].make(seeded(Math.imul(i, 2654435761)));
      const [a, b, c, d] = numbers(q);
      if (key === "C05-U05/q0") {
        const expected = ((b + d) * (c + d)) / (a + b + c + d);
        if (d > expected) {
          seen.add("负");
          assert.ok(displayed(q) < 0);
        }
        if (2 * d === expected) {
          seen.add("相等");
          assert.deepEqual(errors(q), [round((1000 * d) / (b * c) - 1, 3) * -1]);
        }
      } else if (key === "C05-U06/q0" && q.answer === 1) {
        seen.add("密度");
        assert.equal(errors(q)[0], round(b - a));
      } else if (key === "C06-U03/q0" && a === 2 * (b + c)) {
        seen.add("等长");
        assert.equal(errors(q)[0], a - b);
      }
    }
  }
  assert.equal(seen.size, 4);
});
