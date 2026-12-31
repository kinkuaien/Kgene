import assert from "node:assert/strict";
import test from "node:test";
import { inheritExtras } from "../app/extension-inherit.ts";
import { grade } from "../app/grading.ts";
import { seeded } from "../labs/math.ts";

const range = (size) => Array.from({ length: size }, (_, i) => i);
function unique(max, accept) {
  const hits = range(max + 1).filter(accept);
  assert.equal(hits.length, 1);
  return hits[0];
}
function grid() {
  const gametes = ["AB", "Ab", "aB", "ab"];
  return gametes.flatMap((x) => gametes.map((y) => x + y));
}
const oracles = {
  "C01-U03": [
    "条",
    2,
    225,
    ([rate, n], text) => {
      assert.match(text, /单独一类 (Ab|aB) /);
      return unique(n, (x) => 200 * x === n * rate);
    },
  ],
  "C01-U04": [
    "枚",
    18,
    110,
    ([n, rate]) => {
      // Count the two outer boxes after the second round.
      const left = (n * (100 - rate)) / 200,
        right = (n * rate) / 400;
      assert.ok(Number.isInteger(left) && Number.isInteger(right));
      return n - left - right;
    },
  ],
  "C01-U05": [
    "株",
    6,
    160,
    ([n, freq, aa]) => unique(n - aa, (h) => 100 * (2 * (n - aa - h) + h) === 2 * n * freq),
  ],
  "C02-U01": [
    "%",
    4,
    96,
    ([rate]) =>
      unique(100, (h) => {
        // Four equally weighted offspring slots per parent card.
        const outcomes = range(100).map((i) => (i < h ? ["Aa", "Aa", "aa", "aa"] : ["Aa", "Aa", "Aa", "Aa"]));
        return outcomes.flat().filter((x) => x === "aa").length === 4 * rate;
      }),
  ],
  "C02-U04": [
    "张",
    60,
    420,
    ([n, rate]) => {
      let count = 0;
      for (const g of grid())
        for (const mark of [0, 25, 50, 75]) {
          const star = g.includes("A") && mark < rate;
          if (star !== g.includes("B")) count++;
        }
      return (n * count) / 64;
    },
  ],
  "C02-U05": [
    "次",
    1,
    5,
    ([one, d, goal]) => {
      assert.equal(one, 1);
      // Add the probabilities of first success at each successive turn.
      let chance = 0;
      for (let i = 1; i <= 12; i++) {
        chance += (1 - 1 / d) ** (i - 1) / d;
        if (chance * 100 >= goal) return i;
      }
      assert.fail("未达到题定概率");
    },
  ],
  "C02-U06": [
    "无量纲",
    0.05,
    38.4,
    ([a, b, k]) => {
      const obs = [a * k, b * k],
        expected = (obs[0] + obs[1]) / 2;
      return Number(obs.reduce((s, o) => s + (o - expected) ** 2 / expected, 0).toFixed(2));
    },
  ],
  "C03-U03": [
    "株",
    20,
    288,
    ([yellow], text) => {
      const dominant = text.includes("含 A 一律白色");
      if (!dominant) assert.match(text, /bb 一律白色/);
      const cells = grid();
      const y = cells.filter((g) => !g.includes("A") && g.includes("B")).length;
      const w = cells.filter((g) => (dominant ? g.includes("A") : !g.includes("B"))).length;
      return (yellow * w) / y;
    },
  ],
  "C03-U04": [
    "张",
    1,
    8,
    ([total, a, b]) => {
      function count(n) {
        let pairs = 0;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs++;
        return pairs;
      }
      return unique(total + 1, (c) => c > 0 && count(a) + count(b) + count(c) === total);
    },
  ],
  "C03-U05": ["%", 0, 100, ([a, b, rate, total]) => unique(100, (x) => a * rate + b * x === 100 * total)],
};

test("章节范围及题型数量", () =>
  assert.deepEqual(Object.keys(inheritExtras).sort(), Object.keys(oracles).sort()));
for (const [id, [unit, min, max, calculate]] of Object.entries(oracles)) {
  test(id + " " + inheritExtras[id].title, () => {
    const seen = new Set();
    function verify(d) {
      const numbers = d.prompt.match(/\d+/g).map(Number);
      const expected = calculate(numbers, d.prompt);
      seen.add(expected);
      assert.equal(d.answer, expected, d.prompt);
      assert.equal(d.unit, unit);
      assert.ok(d.hint.length > 0 && d.steps.length >= 2 && d.steps.every((s) => s.trim()));
      assert.doesNotMatch(JSON.stringify(d), /NaN|undefined|Infinity/);
      assert.ok(d.figure.items.length >= 2 && d.figure.items.length <= 4);
      for (const [, value] of d.figure.items) {
        for (const n of String(value).match(/\d+/g) ?? []) assert.ok(numbers.includes(Number(n)), d.prompt);
      }
      const decimal = unit === "无量纲";
      const formatted = decimal ? expected.toFixed(2) : String(expected);
      assert.ok(d.steps.at(-1).includes(formatted));
      assert.ok(grade(d, formatted));
      assert.ok(!grade(d, ""));
      assert.ok(!grade(d, String(expected + (decimal ? 0.01 : 0.001))));
      assert.ok(!grade(d, String(expected - (decimal ? 0.01 : 0.001))));
      if (!decimal) assert.equal(d.tolerance, 0);
      else assert.ok(d.tolerance >= 0.005 && d.tolerance < 0.00501);
    }
    const { make } = inheritExtras[id];
    for (const seed of [
      0,
      1,
      42,
      2026,
      987654321,
      0xffffffff,
      ...range(96).map((i) => Math.imul(i + 1, 2654435761) >>> 0),
    ]) {
      const d = make(seeded(seed));
      assert.deepEqual(d, make(seeded(seed)));
      verify(d);
    }
    // Force all endpoint combinations, including mixed low/high draws.
    for (let mask = 0; mask < 16; mask++) {
      let index = 0;
      verify(make(() => (mask & (1 << index++) ? 1 - Number.EPSILON : 0)));
    }
    assert.equal(Math.min(...seen), min);
    assert.equal(Math.max(...seen), max);
    assert.ok(seen.size >= 5);
  });
}
test("恰好达标也算达到下限", () => {
  const draws = [0, 0.5];
  const d = inheritExtras["C02-U05"].make(() => draws.shift());
  assert.match(d.prompt, /1\/2.*75%/);
  assert.equal(d.answer, 2);
});
