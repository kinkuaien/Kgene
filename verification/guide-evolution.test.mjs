import assert from "node:assert/strict";
import test from "node:test";
import { evolutionBridges } from "../app/bridge-evolution.ts";
import { checkPoint, validPoint } from "../app/guide.ts";
import { evolution } from "../app/variants-evolution.ts";
import { seeded } from "../labs/math.ts";

const exercises = { ...evolution };
for (const [id, { practice }] of Object.entries(evolutionBridges)) {
  if (practice && typeof practice !== "string") exercises[id] = practice;
}

const numeric = (answer, unit, rows) => ({ kind: "number", answer, unit, rows });
const choice = (correct, wrong, rows) => ({ kind: "choice", correct, wrong, rows });

// 每项给出原题抽取次数及复算函数。只取题设图和题面中的数据，不读取解答。
const cases = {
  "C16-U01/q0": [2, ([, n]) => [numeric(1 << n, "倍", [1])]],
  "C16-U02/q2": [3, ([start, divided]) => [numeric(start + divided, "个", [0, 1])]],
  "C16-U03/q0": [3, ([front, back]) => [numeric(front - back, "单位", [0, 1])]],
  "C16-U03/q2": [
    4,
    (signals, prompt) => {
      const [low, high] = prompt
        .match(/至少为 (\d+) 单位且严格低于 (\d+) 单位/)
        .slice(1)
        .map(Number);
      assert.ok(high > low);
      const rows = signals.flatMap((v, i) => (v === low || v === high ? [i] : []));
      assert.equal(rows.length, 2);
      return [choice("读数为 " + low + " 单位的位置", "读数为 " + high + " 单位的位置", rows)];
    },
  ],
  "C16-U04/q1": [
    2,
    ([last, first, step]) => {
      let intervals = 0;
      for (let i = first + step; i <= last; i += step) intervals++;
      return [numeric(intervals, "次", [0, 1, 2])];
    },
  ],
  "C16-U05/q0": [2, ([left]) => [numeric(left / 3, "个", [0])]],
  "C16-U06/q1": [2, ([, missing]) => [numeric(missing + missing, "轮", [1])]],
  "C16-U07/q1": [2, ([a, b]) => [numeric(2 * a + 2 * b, "个", [0, 1])]],
  "C16-U08/q1": [2, ([n, hits]) => [numeric((100 * hits) / n, "%", [0, 1])]],
  "C17-U01/q0": [
    3,
    ([AA, Aa, aa]) => {
      const all = 2 * (AA + Aa + aa);
      return [numeric(all - 2 * AA - Aa, "份", [1, 2])];
    },
  ],
  "C17-U01/q2": [
    3,
    ([home, away, share]) => [numeric((100 * home - share * (home - away)) / 100, "%", [0, 1, 2])],
  ],
  "C17-U02/q0": [2, ([p]) => [numeric((100 * p - p * p) / 100, "%", [0])]],
  "C17-U02/q1": [
    2,
    ([purple, white]) => {
      const total = purple + white;
      // 总 a 拷贝数中扣掉白花的两份，剩下的每份都来自一朵 Aa。
      const remaining = 2 * Math.sqrt(total * white) - 2 * white;
      return [numeric(Math.sqrt((10000 * white) / total), "%", [0, 1]), numeric(remaining, "朵", [0, 1])];
    },
  ],
  "C17-U03/q0": [
    2,
    ([f, m]) => {
      const pair = f + "% 和 " + m + "%";
      return [choice("将 " + pair + " 相乘", "取 " + pair + " 的平均值", [0, 1])];
    },
  ],
  "C17-U03/q1": [4, ([f, m]) => [numeric(Math.abs(f - m) / 2, "个百分点", [0, 1])]],
  "C17-U04/q0": [3, ([a, b, p]) => [numeric(2 * a + 2 * b, "份", [0, 1]), numeric(100 - p, "%", [2])]],
  "C17-U04/q2": [2, () => [choice("方差与拷贝数成反比", "方差与拷贝数成正比", [0, 1])]],
  "C17-U05/q0": [
    1,
    ([q, wAA, wAa, waa]) => {
      const AA = (100 - q) ** 2,
        aa = q ** 2;
      const Aa = 10000 - AA - aa;
      const retained = (wAA * AA + wAa * Aa + waa * aa) / 100;
      return [numeric(retained, "%", [0, 1, 2, 3]), numeric(Aa / 100, "%", [0, 2])];
    },
  ],
  "C17-U05/q1": [
    2,
    ([AA, Aa, aa]) => {
      const s = Aa - AA,
        t = Aa - aa;
      return [
        numeric(s, "分", [0, 1]),
        choice(s + "(1 − q) ＝ " + t + "q", s + "q ＝ " + t + "(1 − q)", [0, 1, 2]),
      ];
    },
  ],
  "C17-U06/q0": [2, ([, n]) => [numeric(1 << n, "个", [1])]],
  "C17-U06/q2": [1, ([n]) => [numeric(1 << n, "个", [0])]],
  "C17-U07/q1": [3, ([pair, survive]) => [numeric((pair * survive) / 100, "%", [0, 1])]],
  "C17-U08/q0": [3, ([local, a, b]) => [numeric(local + a + b, "条", [0, 1, 2])]],
  "C16-U01": [2, ([start, , n]) => [numeric(start << n, "个", [0, 2])]],
  "C16-U03": [
    3,
    ([front, back, high, low]) => {
      const edge = (threshold) => 100 - (100 * (threshold - back)) / (front - back);
      return [numeric(edge(high), "%", [0, 1, 2]), numeric(edge(low), "%", [0, 1, 3])];
    },
  ],
  "C17-U02": [2, ([total, aa]) => [numeric(Math.sqrt((10000 * aa) / total), "%", [0, 1])]],
  "C17-U03": [2, ([f, m]) => [numeric(f + f + m, "条", [0, 1])]],
};

function verifyPoint(point, expected, items) {
  const { rows, ask, hint, why, answer } = point;
  assert.equal(point.kind, expected.kind);
  assert.ok(rows.length && rows.every((i) => Number.isInteger(i) && i >= 0 && i < items.length));
  assert.equal(new Set(rows).size, rows.length);
  assert.deepEqual(rows, expected.rows);
  assert.match(ask, /？$/);
  assert.ok(hint.trim() && why.trim() && why !== hint);
  assert.doesNotMatch(
    [ask, hint, why, ...(point.options ?? [])].join(""),
    /[;:；：]|NaN|undefined|Infinity|\.\d{7}/,
  );
  assert.equal(validPoint(point, ""), false);
  assert.equal(checkPoint(point, "1/0"), false);
  if (point.kind === "choice") {
    assert.ok(answer === 0 || answer === 1);
    assert.equal(point.options.length, 2);
    assert.equal(point.options[answer], expected.correct);
    assert.equal(point.options[1 - answer], expected.wrong);
    assert.equal(checkPoint(point, String(answer)), true);
    assert.equal(checkPoint(point, String(1 - answer)), false);
    assert.equal(validPoint(point, "2"), false);
    return;
  }

  assert.ok(Number.isFinite(answer));
  assert.equal(point.unit, expected.unit);
  assert.equal(answer, expected.answer);
  const digits = String(expected.answer).split(".")[1]?.length ?? 0;
  assert.ok(digits <= 6);
  assert.equal(point.digits, digits);
  assert.ok(
    why
      .match(/\d+(?:\.\d+)?/g)
      .map(Number)
      .includes(expected.answer),
    why,
  );
  const scale = 10 ** digits;
  assert.equal(checkPoint(point, answer.toFixed(digits)), true);
  assert.equal(checkPoint(point, Math.round(answer * scale) + "/" + scale), true);
  for (const sign of [-1, 1]) {
    assert.equal(checkPoint(point, (answer + sign / scale).toFixed(digits)), false);
  }
}

test("第 16–17 章覆盖全部变式和独立原例，两种正确选项都有使用", () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(exercises).sort());
  const points = Object.values(exercises).flatMap(({ make }) => make(seeded(42)).guide);
  assert.equal(points.length, 32);
  assert.deepEqual(
    points
      .filter((p) => p.kind === "choice")
      .map((p) => p.answer)
      .sort(),
    [0, 0, 1, 1],
  );
});

for (const [id, [draws, solve]] of Object.entries(cases)) {
  test(id + " 从题设复算分步答案，核对图中位置、精度和判分", () => {
    const { make } = exercises[id];
    const prompts = new Set();
    const streams = [
      () => () => 0,
      () => () => 1 - 2 ** -53,
      ...Array.from({ length: 128 }, (_, i) => () => seeded(Math.imul(i, 0x9e3779b1))),
    ];
    for (const stream of streams) {
      const random = stream();
      let calls = 0;
      const q = make(() => {
        calls++;
        return random();
      });
      assert.equal(calls, draws);
      assert.deepEqual(q, make(stream()));
      prompts.add(q.prompt);
      const items = q.figure.items;
      const givens = items.map(([, value]) => Number(String(value).match(/\d+/)[0]));
      const expected = solve(givens, q.prompt);
      assert.ok(Array.isArray(q.guide) && q.guide.length >= 1 && q.guide.length <= 2);
      assert.equal(q.guide.length, expected.length);
      q.guide.forEach((point, i) => verifyPoint(point, expected[i], items));
    }
    assert.ok(prompts.size >= 10);
  });
}
