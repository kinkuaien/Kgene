import { test } from "node:test";
import assert from "node:assert/strict";
import { genome } from "../app/variants-genome.ts";
import { genomeBridges } from "../app/bridge-genome.ts";
import { genomeExtras } from "../app/extension-genome.ts";
import { seeded } from "../labs/math.ts";

const variants = { ...genome };
for (const [id, { practice }] of Object.entries(genomeBridges)) {
  if (typeof practice === "object") variants[id + "/example"] = practice;
}
for (const [id, v] of Object.entries(genomeExtras)) variants[id + "/extension"] = v;
const nums = (v) => (String(v).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const two = (x) => Math.round(x * 100 + 1e-8) / 100;
const percent = (a, b) => two((100 * a) / b);
// 仅从条件图取输入。每个参考解依次返回复算图各行的数值、两种错值。
// 表格从左到右读取，分数、区间和算式保留每一个数。
const checks = {
  "C11-U01/q1": ([n, b]) => [
    [b, n - b],
    [b, n],
  ],
  "C11-U02/q1": ([n, p, t]) => [
    [t, (n * p) / 100 - t],
    [percent(t, n), 100 - percent(t, (n * p) / 100)],
  ],
  "C11-U02/example": ([n, a, b]) => [
    [n - a, n - b, (n - a) / (n - b)],
    [two((n - b) / (n - a)), b - a],
  ],
  "C11-U03/q1": ([n, u, m]) => [
    [n - u, m + u - n],
    [n - u, m],
  ],
  "C11-U03/example": ([a, p, b, q]) => [
    [p, a, p / a, q, b, q / b],
    [two((a * q) / (b * p)), p / a - q / b],
  ],
  "C11-U03/extension": ([a, p, b, q]) => [
    [p, a, p / a, q, b, q / b, p / a - q / b],
    [percent(q * a, p * b), p / a - q / b],
  ],
  "C11-U04/q1": ([a, p, b, q]) => [
    [p, a, p / a, q, b, q / b],
    [percent(q, p), percent(p * b, q * a)],
  ],
  "C11-U04/extension": ([a, b, p, q]) => [
    [q, (p * b) / a - q],
    [p - q, p - (p * b) / a],
  ],
  "C11-U05/q1": ([n, a, b]) => [
    [a, b, n - a - b],
    [percent(n - a - b, n - a), percent(n - a, n)],
  ],
  "C11-U05/example": ([n, h, x, y]) => {
    const l = n - h,
      total = n * y + h * (x - y);
    return [
      [h, h * x, (h * x) / n, l, l * y, (l * y) / n, n, total, total / n],
      [(x + y) / 2, total],
    ];
  },
  "C11-U05/extension": ([h, l, m]) => [
    [m - l, h - l, percent(m - l, h - l)],
    [percent(h - m, h - l), m - l],
  ],
  "C11-U06/q0": ([p, k]) => [
    [2 ** k, p, 100 * 2 ** k, p / 2 ** k],
    [p / 2, p],
  ],
  "C11-U06/extension": ([n, f, h, k]) => {
    const total = n * 2 ** k,
      count = f + f + h;
    return [
      [f + f, h, count, total, percent(count, total)],
      [percent(count, total * 2), percent(f + h, total)],
    ];
  },
  "C11-U07/q0": ([n, s, w]) => [
    [w, s / (n - 1) - w],
    [s / (n - 1), s - w],
  ],
  "C11-U07/q1": ([n, r]) => [
    [r, n + n - r],
    [2 * n, r],
  ],
  "C11-U07/example": ([n, w, d]) => [
    [n * w, (n - 1) * d],
    [n * (w + d), n * w],
  ],
  "C11-U08/q1": ([n, f]) => [
    [n, f, n - f, n - f],
    [n, f],
  ],
  "C11-U08/example": ([n, s, m]) => {
    const placed = Math.min(n * s, m);
    return [
      [n * s, placed, m, percent(placed, m)],
      [placed, percent(n * s > m ? n * s : n, m)],
    ];
  },
  "C11-U08/extension": ([n, s, p]) => {
    const need = (n * p) / 100;
    let k = 1;
    while (k * s < need) k++;
    return [
      [k - 1, (k - 1) * s, k, k * s],
      [k * s === need ? k + 1 : k - 1, Math.ceil(n / s)],
    ];
  },
  "C11-U09/q1": ([a, b, c]) => [
    [a + c, b],
    [66.67, percent(b, a + b + c)],
  ],
  "C11-U09/example": ([a, b], raw) => {
    const n = raw[2] === "甲" ? a : b,
      other = a + b - n;
    return [
      [n, 1, 2, n / 2, other, 0, 0, a + b, n / 2],
      [(a + b) / 2, other / 2],
    ];
  },
  "C12-U01/q1": ([a, k, b]) => [
    [b - a, k + a - b],
    [b - a, k],
  ],
  "C12-U01/example": ([a, x, b, y]) => {
    const u = (a * x) / 100,
      v = (b * y) / 100;
    return [
      [u, v, v - u, a, b, b - a],
      [y - x, percent(v - u, b)],
    ];
  },
  "C12-U01/extension": ([p, b, d]) => {
    const total = ((b + d) * 100) / (100 - p);
    return [
      [100 - p, b + d, p, total - b - d, 100, total],
      [b + d, percent(b + d, p)],
    ];
  },
  "C12-U02/q0": ([a, x, b, y]) => [
    [a, x, a + x, b, y, b + y, a + b, x + y, a + b + x + y],
    [a + b, a + b + 2 * (x + y)],
  ],
  "C12-U03/q1": ([a, b]) => [
    [a, 2, a + a, b, 2, b + b, a + b, 2, 2 * (a + b)],
    [a + b + b, a + b],
  ],
  "C12-U04/q0": ([a, b]) => {
    const x = Math.log2(a),
      y = Math.log2(b);
    return [
      [a, x, b, y, b - a, y - x],
      [b / a, b - a],
    ];
  },
  "C12-U04/extension": ([k, n, one, m]) => [
    [k, 2 ** n, k * 2 ** n, one, 2 ** m, 2 ** m],
    [100 / 2 ** (m - n), 100 * k],
  ],
  "C12-U05/q1": ([a, b, x, y]) => [
    [a + b, x + y],
    [percent(x + y, a + b), percent(x, a + b + x + y)],
  ],
  "C12-U05/example": ([a, r, b, s, c]) => [
    [a + r + c, b + s],
    [a + r + s + c, a + c],
  ],
  "C13-U01/q0": ([a, b, c, d, e, f]) => [
    [b - a + 1, d - c + 1, f - e + 1],
    [b + d + f - a - c - e, f - a + 1],
  ],
  "C13-U01/extension": ([a, b, c, d, e, f]) => [
    [c - b - 1, e - d - 1],
    [c + e - b - d, f - a + 1],
  ],
  "C13-U02/q1": ([len, n, k]) => [
    [n - 2 * k, k, n - k, two((n - k) / len)],
    [two(n / len), two((n - 2 * k) / len)],
  ],
  "C13-U02/example": ([k, n]) => {
    const per = (n * (n - 1)) / 2;
    return [
      [2 * per, per, k, k * per],
      [2 * per * k, per],
    ];
  },
  "C13-U02/extension": ([n, , m]) => [
    [m, n * m - m],
    [n * m, 2 * (n * m - m)],
  ],
  "C13-U03/q0": ([a, b, n]) => [
    [a * b, 2 ** n, a * b * 2 ** n],
    [(a + b) * 2 ** n, 2 ** n],
  ],
  "C13-U03/example": ([n, , k]) => [
    [2 ** n, 2 ** (n - k)],
    [2 ** (n + 1), 2 ** (n - k + 1)],
  ],
  "C13-U04/q1": ([l, a, b]) => [
    [2, 2 * l, a + b, (a + b) * l, a + b - 2, (a + b - 2) * l],
    [(a + b) * l, (a + b - 1) * l],
  ],
  "C13-U04/q2": ([a, b]) => [
    [10000, 100 * a, a * b, (a * b) / 100],
    [a + b, Math.min(a, b)],
  ],
  "C13-U04/example": ([t, f, u]) => [
    [t, t - f, u, (t - f) / u],
    [t - f, (t - f) * u],
  ],
  "C13-U05/q0": ([a, b, c, d, e, f]) => {
    const l = Math.max(a, c, e),
      r = Math.min(b, d, f);
    return [
      [l, r, two(Math.max(0, r - l))],
      [two(Math.max(b, d, f) - Math.min(a, c, e)), two(r < l ? l - r : r - l + 0.1)],
    ];
  },
  "C13-U05/extension": ([a, b, c, d, e, f, ...points]) => {
    const hits = points.filter((x) => x >= a && x <= b && x >= c && x <= d && x >= e && x <= f);
    return [
      [Math.max(a, c, e), Math.min(b, d, f), ...hits, hits.length],
      [hits.filter((x) => ![a, b, c, d, e, f].includes(x)).length, points.length],
    ];
  },
  "C13-U06/q1": ([v, a, b]) => [
    [a + b, (a + b) / 2, v, (a + b) / 2, two((2 * v) / (a + b))],
    [two(v / (a + b)), two(v / a)],
  ],
  "C13-U06/extension": ([v, g, a]) => [
    [v / g, (2 * v) / g, a, (2 * v) / g - a],
    [v / g, (2 * v) / g],
  ],
  "C13-U07/q0": ([n, a, b, x]) => [
    [a - x, b - x, x, n - a - b + x],
    [a + b - x, n - a - b],
  ],
  "C13-U07/example": ([a, b, c], raw) => {
    const keepFather = raw[3] === "母源",
      left = keepFather ? a + c : b;
    return [
      [a + c, keepFather ? a + c : 0, b, keepFather ? 0 : b, a + b + c, left],
      [a + b + c - left, (a + b + c) / 2],
    ];
  },
  "C13-U08/q0": ([a, b]) => [
    [a / 100, b / 100, (a * b) / 100],
    [a + b - 100, b],
  ],
  "C13-U08/example": ([p], raw, fig) => {
    const [n] = nums(fig.title);
    return [
      [p, (p * p) / 100, n, (n * p * p) / 10000],
      [(n * p) / 100, n - (n * p * p) / 10000],
    ];
  },
};

test("三章复算图覆盖所有生成器", () => {
  assert.deepEqual(Object.keys(variants).sort(), Object.keys(checks).sort());
  assert.equal(Object.keys(variants).length, 48);
});

for (const [id, solve] of Object.entries(checks)) {
  test(id + " 核对复算图中间量和两个典型错值", () => {
    const { make } = variants[id];
    function verify(q, tag) {
      const raw = q.figure.items.map(([, v]) => v);
      const [expected, wrong] = solve(raw.flatMap(nums), raw, q.figure);
      const p = q.proof;
      const values = p.kind === "table" ? p.rows.flatMap(([, cells]) => cells) : p.items.map(([, v]) => v);
      assert.deepEqual(values.flatMap(nums), expected, tag);
      assert.ok(nums(p.title).concat(expected).includes(q.answer), tag);
      assert.deepEqual(
        q.pitfalls.map(([value]) => value),
        wrong,
        tag,
      );
      assert.ok(Math.abs(wrong[0] - wrong[1]) > 2 * q.tolerance, tag);
      assert.ok(
        q.pitfalls.some(([value]) => Math.abs(value - q.answer) > q.tolerance),
        tag,
      );
    }
    for (let i = 1; i <= 256; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      verify(make(seeded(seed)), "seed=" + seed);
    }
    for (let mask = 0; mask < 64; mask++) {
      let i = 0;
      verify(
        make(() => (mask & (1 << i++) ? 1 - Number.EPSILON : 0)),
        "mask=" + mask,
      );
    }
  });
}

test("空交集、单点相接和正常重叠", () => {
  for (const [seed, state] of [
    [6, "分离"],
    [209, "单点相接"],
    [1, "重叠"],
  ]) {
    const q = genome["C13-U05/q0"].make(seeded(seed));
    assert.equal(q.proof.items[2][1], state);
    assert.equal(q.proof.items[3][1], q.answer.toFixed(2) + " Mb");
  }
});

test("空位超过圆片数时，图中上限为全部圆片", () => {
  const q = variants["C11-U08/example"].make(seeded(757));
  assert.deepEqual(
    q.proof.items.map(([, v]) => v),
    [102, "100 枚", "100 枚", "100.00%"],
  );
  assert.equal(q.pitfalls[1][0], 102);
});
