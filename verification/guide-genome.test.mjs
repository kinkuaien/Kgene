import assert from "node:assert/strict";
import { test } from "node:test";
import { genome } from "../app/variants-genome.ts";
import { genomeBridges } from "../app/bridge-genome.ts";
import { genomeExtras } from "../app/extension-genome.ts";
import { checkPoint, validPoint } from "../app/guide.ts";
import { seeded } from "../labs/math.ts";

const variants = { ...genome };
for (const [id, { practice }] of Object.entries(genomeBridges)) {
  if (typeof practice === "object") variants[id + "/example"] = practice;
}
for (const [id, variant] of Object.entries(genomeExtras)) variants[id + "/extension"] = variant;

const nums = (value) => (String(value).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const count = (n, predicate) => Array.from({ length: n }, (_, i) => i).filter(predicate).length;
const quantity = (answer, unit, ...rows) => ({ kind: "number", answer, unit, rows });
const choice = (answer, correct, wrong, ...rows) => ({ kind: "choice", answer, correct, wrong, rows });

// 每项先记原题消耗的随机数个数。复核步骤只读题设图，不取终答或复算图。
const checks = {
  "C11-U01/q1": [2, () => [choice(1, /仍能阻遏/, /已解除阻遏/, 1)]],
  "C11-U02/q1": [3, ([n, p]) => [quantity((n / 100) * p, "次", 0, 1)]],
  "C11-U02/example": [3, ([n, , stopped]) => [quantity(n - stopped, "次", 0, 2)]],
  "C11-U03/q1": [3, ([n, upstream]) => [quantity(n - upstream, "次", 0, 1)]],
  "C11-U03/example": [4, ([, , b, q]) => [quantity(q / b, "个/条", 2, 3)]],
  "C11-U03/extension": [
    4,
    ([a, p, b, q]) => [
      quantity(p / a, "个/份", 0, 1),
      quantity((p * b - q * a) / (a * b), "个/份", 0, 1, 2, 3),
    ],
  ],
  "C11-U04/q1": [4, ([a, p]) => [quantity(p / a, "个/份", 0, 1)]],
  "C11-U04/extension": [
    4,
    ([a, b, p]) => [quantity(p / a, "个/份", 0, 2), quantity((p * b) / a, "个", 0, 1, 2)],
  ],
  "C11-U05/q1": [3, ([n, a, b]) => [quantity(n - (a + b), "个", 0, 1, 2)]],
  "C11-U05/example": [3, ([n, h, , y]) => [quantity(n * y - h * y, "单位", 0, 1, 3)]],
  "C11-U05/extension": [
    3,
    ([high, low, mean]) => [quantity(high - low, "单位", 0, 1), quantity(mean - low, "单位", 1, 2)],
  ],
  "C11-U06/q0": [2, ([, k]) => [quantity(1 << k, "倍", 1)]],
  "C11-U06/extension": [3, ([n, full, , k]) => [quantity(full + full, "张", 1), quantity(n << k, "张", 0, 3)]],
  "C11-U07/q0": [2, ([n, span]) => [quantity(n - 1, "个", 0), quantity(span / (n - 1), "bp", 0, 1)]],
  "C11-U07/q1": [2, ([n]) => [quantity(n + n, "个", 0)]],
  "C11-U07/example": [2, ([n, , gap]) => [quantity(n * gap - gap, "bp", 0, 2, 3)]],
  "C11-U08/q1": [2, () => [choice(0, /扣除/, /每条一个复合物计入/, 0, 1)]],
  "C11-U08/example": [3, ([n, s]) => [quantity(n * s, "个", 0, 1)]],
  "C11-U08/extension": [3, ([n, , p]) => [quantity((n * p) / 100, "枚", 0, 2)]],
  "C11-U09/q1": [3, ([a, , c]) => [quantity(a + c, "个", 0, 1, 2)]],
  "C11-U09/example": [
    3,
    ([a, b], [, , mother, father]) => {
      assert.deepEqual([mother, father].sort(), ["乙", "甲"]);
      const sizes = { 甲: a, 乙: b };
      const option = (group) => new RegExp("^" + group + "组的 " + sizes[group] + " 粒种子$");
      return [choice(father === "乙" ? 0 : 1, option(mother), option(father), 0, 1, 2, 3)];
    },
  ],
  "C12-U01/q1": [3, ([start, , end]) => [quantity(end - start, "次", 0, 2)]],
  "C12-U01/example": [
    4,
    ([a, x, b, y]) => [quantity((b * y - a * x) / 100, "Mb", 0, 1, 2, 3), quantity(b - a, "Mb", 0, 2)],
  ],
  "C12-U01/extension": [3, ([p, other, d]) => [quantity(other + d, "Mb", 1, 2), quantity(100 - p, "%", 0)]],
  "C12-U02/q0": [4, ([a, x]) => [quantity(x + a + x - x, "bp", 0, 1)]],
  "C12-U03/q1": [2, ([, resolved]) => [quantity(resolved + resolved, "份", 1)]],
  "C12-U04/q0": [2, ([small, large]) => [quantity(large / small, "倍", 0, 1)]],
  "C12-U04/extension": [3, ([k, n]) => [quantity(k << n, "个", 0, 1)]],
  "C12-U05/q1": [4, ([, , a, b]) => [quantity(a + b, "张", 2, 3)]],
  "C12-U05/example": [2, ([a, r, b, s, c]) => [quantity(a + r + b + s + c - (a + r + c), "kb", 1, 2, 3)]],
  "C13-U01/q0": [
    6,
    ([, , start, end]) => [
      quantity(
        count(end + 1, (i) => i >= start),
        "nt",
        2,
        3,
      ),
    ],
  ],
  "C13-U01/extension": [
    6,
    ([, end, start]) => [
      quantity(
        count(start, (i) => i > end),
        "bp",
        0,
        1,
      ),
    ],
  ],
  "C13-U02/q1": [3, ([, n, k]) => [quantity(n - 2 * k + k, "个", 1, 2)]],
  "C13-U02/example": [
    2,
    ([, n]) => {
      let pairs = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) pairs++;
      return [quantity(pairs, "对", 1, 2)];
    },
  ],
  "C13-U02/extension": [2, ([, n, m]) => [quantity(n * m, "对", 1, 2)]],
  "C13-U03/q0": [3, ([a, b, k]) => [quantity(a * b, "种", 0, 1), quantity(1 << k, "种", 2)]],
  "C13-U03/example": [
    2,
    ([n, , k]) => {
      const required = (1 << k) - 1;
      const allowed = count(1 << n, (mask) => (mask & required) === required);
      return [quantity(n - k, "个", 0, 2), quantity(allowed, "种", 0, 2)];
    },
  ],
  "C13-U04/q1": [3, ([, a, b]) => [quantity(a - 1 + (b - 1), "份", 1, 2)]],
  "C13-U04/q2": [2, () => [choice(0, /仍等于乙在全部卡中的符合比例/, /还要乘甲/, 0, 1)]],
  "C13-U04/example": [3, ([t, f]) => [quantity(t - f, "bp", 0, 1)]],
  "C13-U05/q0": [
    6,
    ([a, b, c, d, e, f]) => [
      quantity(Math.max(a, c, e), "Mb", 0, 2, 4),
      quantity(Math.min(b, d, f), "Mb", 1, 3, 5),
    ],
  ],
  "C13-U05/extension": [
    4,
    ([a, b, c, d, e, f]) => [
      quantity(Math.max(a, c, e), "Mb", 0, 1, 2),
      quantity(Math.min(b, d, f), "Mb", 0, 1, 2),
    ],
  ],
  "C13-U06/q1": [3, ([, a, b]) => [quantity(a + (b - a) / 2, "格", 1, 2)]],
  "C13-U06/extension": [3, ([obs, gain]) => [quantity(obs / gain, "单位", 0, 1)]],
  "C13-U07/q0": [4, ([, a, b, x]) => [quantity(a - x + (b - x) + x, "kb", 1, 2, 3)]],
  "C13-U07/example": [
    4,
    (_, raw) => [quantity(["父源", "母源", "父源"].filter((s) => s === raw[3]).length, "项", 0, 1, 2, 3)],
  ],
  "C13-U08/q0": [2, () => [choice(1, /倍数相乘/, /增减百分比相加/, 0, 1)]],
  "C13-U08/example": [2, ([p, q]) => [quantity((10000 - 2 * p * q - q * q) / 100, "%", 0)]],
};

function verify(point, expected, size, tag) {
  assert.equal(point.kind, expected.kind, tag);
  assert.deepEqual(point.rows, expected.rows, tag);
  assert.ok(point.rows.length && new Set(point.rows).size === point.rows.length, tag);
  for (const i of point.rows) assert.ok(Number.isInteger(i) && i >= 0 && i < size, tag);
  assert.match(point.ask, /？$/, tag);
  for (const line of [point.ask, point.hint, point.why]) {
    assert.ok(line.trim().length > 0, tag);
    assert.doesNotMatch(line, /[：:；;]|undefined|NaN|Infinity/, tag);
  }
  assert.notEqual(point.hint, point.why, tag);
  assert.equal(point.answer, expected.answer, tag);
  assert.ok(checkPoint(point, String(expected.answer)), tag);
  assert.ok(!validPoint(point, "") && !checkPoint(point, "1/0"), tag);
  if (point.kind === "choice") {
    assert.ok([0, 1].includes(point.answer), tag);
    assert.equal(point.options.length, 2, tag);
    assert.notEqual(point.options[0], point.options[1], tag);
    assert.match(point.options[point.answer], expected.correct, tag);
    assert.match(point.options[1 - point.answer], expected.wrong, tag);
    assert.ok(!checkPoint(point, String(1 - point.answer)) && !validPoint(point, "2"), tag);
  } else {
    assert.ok(Number.isFinite(point.answer), tag);
    assert.equal(point.unit, expected.unit, tag);
    // 本组非整数中间量均精确到十分位，整值应恢复精确判分。
    const digits = Number.isInteger(expected.answer) ? 0 : 1;
    assert.equal(point.digits, digits, tag);
    assert.ok(nums(point.why).includes(expected.answer), tag);
    assert.ok(checkPoint(point, Math.round(expected.answer * 10) + "/10"), tag);
    assert.ok(!checkPoint(point, String(expected.answer + 0.1)), tag);
  }
}

test("第 11 至 13 章每个独立换数题都能试算", () => {
  assert.deepEqual(Object.keys(variants).sort(), Object.keys(checks).sort());
  const points = Object.values(variants).flatMap((v) => v.make(seeded(1)).guide);
  assert.equal(Object.keys(variants).length, 48);
  assert.equal(points.length, 59);
  assert.equal(points.filter((p) => p.kind === "number").length, 54);
});

for (const [id, [draws, solve]] of Object.entries(checks)) {
  test(id + " 按本题图示复算分步练习", () => {
    const { make } = variants[id];
    function run(rng, tag) {
      let used = 0;
      const q = make(() => {
        used++;
        return rng();
      });
      assert.equal(used, draws, tag);
      const raw = q.figure.items.map(([, value]) => value);
      const expected = solve(raw.flatMap(nums), raw);
      assert.equal(q.guide.length, expected.length, tag);
      assert.equal(new Set(q.guide.map((p) => p.ask)).size, expected.length, tag);
      for (const [i, p] of q.guide.entries()) verify(p, expected[i], raw.length, tag + " 步骤 " + (i + 1));
    }
    for (let i = 0; i < 128; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      run(seeded(seed), "seed=" + seed);
    }
    // 逐项取上下界，包括中段首尾重合、父母来源互换和注释完全重叠。
    for (let mask = 0; mask < 1 << draws; mask++) {
      let i = 0;
      run(() => (mask & (1 << i++) ? 1 - Number.EPSILON : 0), "mask=" + mask);
    }
  });
}

test("连续区间相接时长度为零，闭区间相接仍可选中端点", () => {
  for (const seed of [1, 6, 209]) {
    const q = genome["C13-U05/q0"].make(seeded(seed));
    const [lo, hi] = q.guide.map((p) => p.answer);
    assert.equal(Math.sign(hi - lo), seed === 1 ? 1 : seed === 6 ? -1 : 0);
    assert.equal(q.answer, Math.max(0, Math.round(hi * 10) - Math.round(lo * 10)) / 10);
  }
  for (const [draw, limits] of [
    [
      [0, 0.2, 0.8, 0.4],
      [12, 12],
    ],
    [
      [0, 0, 0.6, 0.2],
      [10, 11],
    ],
    [
      [0, 0, 0.95, 0],
      [13, 10],
    ],
  ]) {
    const q = genomeExtras["C13-U05"].make(() => draw.shift());
    assert.deepEqual(
      q.guide.map((p) => p.answer),
      limits,
    );
    const [a, b, c, points] = q.figure.items.map(([, v]) => nums(v));
    const valid = points.filter((x) => [a, b, c].every(([start, end]) => start <= x && x <= end));
    assert.equal(q.answer, valid.length);
  }
});

test("空位多于圆片时先算容量，再按圆片数限制容纳比例", () => {
  const rings = genomeBridges["C11-U08"].practice.make(seeded(757));
  assert.equal(rings.guide[0].answer, 102);
  assert.equal(rings.answer, 100);
});

test("单个位点的保留段仍贡献一个核苷酸", () => {
  const q = genome["C13-U01/q0"].make(() => 0);
  assert.equal(q.figure.items[2][1], q.figure.items[3][1]);
  assert.equal(q.guide[0].answer, 1);
});
