import assert from "node:assert/strict";
import test from "node:test";
import { checkPoint, validPoint } from "../app/guide.ts";
import { inherit, extensions } from "../app/variants-inherit.ts";
import { inheritExtras } from "../app/extension-inherit.ts";
import { inheritBridges } from "../app/bridge-inherit.ts";
import { seeded } from "../labs/math.ts";

const generators = [
  ...Object.entries(inherit),
  ...Object.entries(inheritBridges)
    .filter(([, bridge]) => typeof bridge.practice === "object")
    .map(([id, bridge]) => [id + "/example", bridge.practice]),
  ...[...Object.entries(extensions), ...Object.entries(inheritExtras)].map(([id, variant]) => [
    id + "/extension",
    variant,
  ]),
];
const seeds = [
  0,
  1,
  42,
  2026,
  0xffffffff,
  ...Array.from({ length: 96 }, (_, i) => Math.imul(i + 1, 2654435761) >>> 0),
];
const sum = (xs) => xs.reduce((s, x) => s + x, 0);
const quantity = (answer, unit, ...rows) => ({ kind: "number", answer, unit, rows });
const decision = (answer, option, ...rows) => ({ kind: "choice", answer, option, rows });

// Independently enumerate the four equally weighted transmissions at each locus.
// Repeated letters still occupy separate positions.
const cells = (a, b) => [...a].flatMap((x) => [...b].map((y) => [x, y].sort().join("")));
const twoLoci = (a, b) =>
  cells(a.slice(0, 2), b.slice(0, 2)).flatMap((x) => cells(a.slice(2), b.slice(2)).map((y) => x + y));
const count = (xs, predicate) => xs.filter(predicate).length;
const self = twoLoci("AaBb", "AaBb");
const dominantCells = cells("Aa", "Aa").filter((g) => g !== "aa");
const carrierChance = count(dominantCells, (g) => g === "Aa") / dominantCells.length;

// Pascal's recurrence, independent of the generator's combination helper.
function ways(n, k) {
  let row = [1];
  for (let i = 0; i < n; i++) {
    row = Array.from({ length: i + 2 }, (_, j) => (row[j - 1] ?? 0) + (row[j] ?? 0));
  }
  return row[k];
}

// Each calculation receives only numbers, raw labels from the given diagram and the prompt.
const checks = {
  "C01-U01/q1": ([a, b]) => [quantity(a + b, "株", 0, 1)],
  "C01-U02/q1": ([east]) => [quantity((east * count(cells("Rr", "rr"), (g) => g === "rr")) / 4, "株", 0)],
  "C01-U03/q2": ([, a, b]) => [quantity(a + b, "张", 1, 2)],
  "C01-U04/q0": ([n, a]) => [quantity(2 * (n / 2 - a), "个", 0, 1)],
  "C01-U05/q1": ([aa, het, rec]) => [
    quantity(2 * aa + het, "份", 0, 1),
    quantity(2 * (aa + het + rec), "份", 0, 1, 2),
  ],
  "C02-U01/q1": ([, , rec]) => [quantity(2 * rec, "份", 2)],
  "C02-U02/q1": ([, purple, white]) => [quantity(purple + white, "株", 1, 2)],
  "C02-U03/q0": ([, n]) => [quantity(dominantCells.length ** n, "种", 0, 1)],
  "C02-U03/q2": ([, , n]) => [quantity(n - n / 3, "株", 0, 2)],
  "C02-U04/q0": ([a, b]) => [
    quantity(
      ((a + b) * count(twoLoci("AaBb", "aabb"), (g) => g.includes("A") && g.endsWith("bb"))) / 16,
      "张",
      0,
      1,
    ),
  ],
  "C02-U04/q2": ([pages, size]) => [
    quantity((pages * size * count(self, (g) => g.includes("A") && g.includes("B"))) / 16 / 4, "株", 0, 1),
  ],
  "C02-U05/q0": ([n, k]) => [quantity(ways(n, k), "种", 0, 1)],
  "C02-U05/q1": ([all, white, n]) => [quantity((1 - white / all) ** n, "无量纲", 0, 1, 2)],
  "C02-U06/q0": (obs) => {
    const mean = sum(obs) / obs.length;
    return [
      quantity(mean, "粒", 0, 1, 2, 3),
      quantity(sum(obs.map((x) => (x - mean) ** 2)), "粒²", 0, 1, 2, 3),
    ];
  },
  "C02-U06/q2": ([n], [, ratio]) => {
    const weights = ratio.split("∶").map(Number);
    return [quantity((n * Math.min(...weights)) / sum(weights), "张", 0, 1)];
  },
  "C02-U07/q1": ([carrier, other]) => [quantity((100 * carrier) / (2 * (carrier + other)), "%", 0, 1)],
  "C02-U07/q2": ([, , n]) => [
    quantity(carrierChance ** 2, "无量纲", 0, 1),
    quantity((dominantCells.length / 4) ** n, "无量纲", 2),
  ],
  "C02-U08/q1": ([a, , n]) => [quantity(n - (n * (100 - a)) / 100, "个", 0, 2)],
  "C02-U08/q2": ([, light, pending]) => [quantity(light + pending, "张", 1, 2)],
  "C03-U01/q1": ([n]) => [quantity((n * count(cells("RW", "WW"), (g) => g === "RW")) / 4, "株", 0)],
  "C03-U01/q2": ([a, b]) => [quantity(4 * (a + b) - a, "格", 0, 1)],
  "C03-U02/q0": ([, , n]) => [quantity(n - n / 3, "只", 0, 1, 2)],
  "C03-U02/q1": ([old, added]) => [quantity(ways(old + added, 2) - ways(old, 2) - ways(added, 2), "种", 0, 1)],
  "C03-U03/q0": ([a]) => {
    const yellow = twoLoci("BbEe", "BbEe").filter((g) => g.endsWith("ee"));
    return [quantity((a * count(yellow, (g) => g === "Bbee")) / yellow.length, "张", 0)];
  },
  "C03-U03/q2": ([rows, size]) => [
    quantity((rows * size * count(twoLoci("AaBb", "Aabb"), (g) => g.endsWith("bb"))) / 16, "株", 0, 1),
  ],
  "C03-U04/q0": ([a, b]) => [
    quantity(
      ((a + b) * count(twoLoci("IiYy", "iiYy"), (g) => g.startsWith("ii") && g.includes("Y"))) / 16,
      "个",
      0,
      1,
    ),
  ],
  "C03-U04/q2": ([a, b]) => [quantity(a * b, "组", 0, 1)],
  "C03-U05/q0": ([], [parents]) => [
    quantity(
      count(cells(...parents.split(" × ")), (g) => g === "Gg"),
      "格",
      0,
      1,
    ),
  ],
  "C03-U05/q2": ([g, rate]) => [
    quantity(100 * g - g * rate, "份", 0, 1),
    quantity(10000 - g * rate, "份", 0, 1, 2),
  ],
  "C03-U06/q0": ([, k]) => [quantity(ways(6, k), "种", 1)],
  "C03-U06/q2": ([m]) => [decision(1, `只保留甲为母方的 ${m} 株`, 0, 1)],

  "C01-U02/example": ([, n], [, , color]) => {
    const target = color === "红花" ? "R" : "r";
    return [quantity((n * count([..."Rr"], (letter) => letter === target)) / 2, "株", 0, 1, 2)];
  },
  "C02-U02/example": ([a, b]) => [quantity((a + b) / 4, "粒", 0, 1)],
  "C02-U03/example": ([, n]) => [quantity(n / dominantCells.length, "株", 0, 1)],
  "C02-U05/example": ([], [parent, target]) => {
    const loci = parent.match(/../g);
    const weights = loci.map((letters, i) =>
      count(cells(letters, letters), (g) => g === target.slice(2 * i, 2 * i + 2)),
    );
    return [
      quantity(
        weights.reduce((acc, w) => (acc * 4) / w, 1),
        "份",
        0,
        1,
      ),
    ];
  },
  "C02-U06/example": (obs) => {
    const n = sum(obs);
    return [
      quantity((n * 9) / 16, "株", 0, 1, 2, 3),
      quantity((16 * obs[0] - 9 * n) ** 2 / (144 * n), "无量纲", 0),
    ];
  },
  "C02-U07/example": () => [decision(0, "双方都必为 Aa", 0, 1), quantity(carrierChance, "无量纲", 0, 1, 2)],
  "C02-U08/example": ([], [a, b]) => {
    const target = new RegExp("^" + (a + b).replaceAll("_", ".") + "$");
    return [
      quantity(
        count(self, (g) => target.test(g)),
        "格",
        0,
        1,
      ),
    ];
  },
  "C03-U01/example": ([red, pink]) => [quantity(red + pink, "株", 0, 1)],
  "C03-U02/example": ([], [abo, rh, goal]) => [
    quantity(
      count(cells(...abo.split(" × ")), (g) => g === "AB"),
      "格",
      0,
      2,
    ),
    quantity(
      count(cells(...rh.split(" × ")), (g) => g.includes("D") === goal.includes("阳性")),
      "格",
      1,
      2,
    ),
  ],
  "C03-U03/example": ([], [parents]) => {
    const combinations = twoLoci(...parents.split(" × "));
    return [
      quantity(
        count(combinations, (g) => /^(A.bb|aaB.)$/.test(g)),
        "格",
        0,
        1,
      ),
    ];
  },
  "C03-U05/example": (counts, _, prompt) => {
    const rows = prompt.includes("至少有中等斑") ? [2, 3] : [1, 2, 3];
    return [quantity(sum(rows.map((i) => counts[i])), "只", ...rows)];
  },
  "C03-U06/example": ([base, step, height]) => {
    const matching = self.filter((g) => base + step * g.replace(/[ab]/g, "").length === height);
    return [quantity((height - base) / step, "份", 0, 1, 2), quantity(matching.length, "种", 0, 1, 2)];
  },

  "C01-U03/extension": ([, rate, n]) => [quantity((n * rate) / 100, "条", 1, 2)],
  "C01-U04/extension": ([n, rate]) => {
    const remain = (n * (100 - rate)) / 100;
    return [quantity(n - remain, "枚", 0, 1), quantity((n - remain) / 4, "枚", 0, 1, 2)];
  },
  "C01-U05/extension": ([n, freq]) => [quantity(2 * n - (2 * n * freq) / 100, "份", 0, 1)],
  "C02-U01/extension": ([, , rate]) => [decision(0, `x × 1/2 ＝ ${rate}%`, 0, 1, 2)],
  "C02-U03/extension": ([, , n]) => {
    const dominantFrom = (g) => count(cells(g, "aa"), (child) => child.includes("A"));
    return [
      quantity(count(dominantCells, (g) => g === "Aa") / count(dominantCells, (g) => g === "AA"), "倍", 0),
      quantity((dominantFrom("AA") / dominantFrom("Aa")) ** n, "倍", 1, 2),
    ];
  },
  "C02-U04/extension": ([, rate, , n]) => {
    const stars = self.map((g) => (g.includes("A") ? rate : 0));
    const roundOnly = self.map((g, i) => (g.includes("B") ? 100 - stars[i] : 0));
    return [
      quantity((n * sum(stars)) / 1600, "张", 0, 1, 3),
      quantity((n * sum(roundOnly)) / 1600, "张", 0, 1, 2, 3),
    ];
  },
  "C02-U05/extension": ([, goal]) => [quantity(100 - goal, "%", 1)],
  "C02-U06/extension": ([a, b, scale]) => {
    const first = a * scale,
      second = b * scale;
    return [quantity((first + second) / 2, "个", 0, 1, 2, 3), quantity((first - second) ** 2 / 4, "个²", 0, 2)];
  },
  "C03-U03/extension": ([, , , yellow], [, rule]) => [
    quantity(yellow / count(self, (g) => g.startsWith("aa") && g.includes("B")), "株", 0, 2, 3),
    quantity(
      count(self, (g) => (rule === "含 A" ? g.includes("A") : g.endsWith("bb"))),
      "份",
      0,
      1,
    ),
  ],
  "C03-U04/extension": ([total, a, b]) => [quantity(total - ways(a, 2) - ways(b, 2), "对", 0, 1, 2)],
  "C03-U05/extension": ([a, , rate, total]) => [quantity(total - (a * rate) / 100, "个", 0, 2, 3)],
};

function checkStep(q, point, expected, label) {
  assert.equal(point.kind, expected.kind, label);
  assert.equal(point.answer, expected.answer, label);
  assert.deepEqual(point.rows, expected.rows, label);
  assert.ok(point.rows.length > 0, label);
  assert.equal(new Set(point.rows).size, point.rows.length, label);
  assert.ok(
    point.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
    label,
  );
  assert.notEqual(point.ask, q.prompt, label);
  for (const s of [point.ask, point.hint, point.why, ...(point.options ?? [])]) {
    assert.ok(s.trim(), label);
    assert.doesNotMatch(s, /[:：;；]|undefined|Infinity|NaN|null/, label);
  }
  for (const input of ["", "1/0", "错"]) {
    assert.equal(validPoint(point, input), false, label);
    assert.equal(checkPoint(point, input), false, label);
  }
  assert.equal(checkPoint(point, String(expected.answer)), true, label);
  if (point.kind === "number") {
    assert.ok(Number.isFinite(point.answer), label);
    assert.equal(point.unit, expected.unit, label);
    assert.ok(Number.isInteger(point.digits), label);
    if (Number.isInteger(expected.answer)) assert.equal(point.digits, 0, label);
    else assert.ok(point.digits >= 1 && point.digits <= 6, label);
    assert.equal(checkPoint(point, expected.answer.toFixed(point.digits)), true, label);
    assert.equal(checkPoint(point, String(expected.answer + 10 ** -point.digits)), false, label);
  } else {
    assert.ok(point.answer === 0 || point.answer === 1, label);
    assert.equal(point.options.length, 2, label);
    assert.equal(new Set(point.options).size, 2, label);
    assert.equal(point.options[point.answer], expected.option, label);
    assert.equal(checkPoint(point, String(1 - point.answer)), false, label);
    assert.equal(validPoint(point, "2"), false, label);
  }
}

test("第 1–3 章的随堂变式、独立原例和进阶题都有独立核算", () => {
  assert.equal(generators.length, 54);
  assert.deepEqual(generators.map(([key]) => key).sort(), Object.keys(checks).sort());
  const points = generators.flatMap(([, v]) => v.make(seeded(42)).guide);
  assert.equal(points.length, 67);
  assert.equal(
    count(points, (p) => p.kind === "number"),
    64,
  );
  assert.deepEqual(new Set(points.filter((p) => p.kind === "choice").map((p) => p.answer)), new Set([0, 1]));
});

for (const [key, variant] of generators) {
  test(`${key} 根据题设核算分步练习和图示范围`, () => {
    const seen = new Set();
    for (const seed of seeds) {
      const q = variant.make(seeded(seed));
      const label = key + " seed " + seed;
      assert.deepEqual(variant.make(seeded(seed)), q, label);
      const raw = q.figure.items.map(([, value]) => value);
      const ns = raw.map((value) => Number(String(value).match(/\d+/)?.[0]));
      const expected = checks[key](ns, raw, q.prompt);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2, label);
      assert.equal(q.guide.length, expected.length, label);
      q.guide.forEach((p, i) => checkStep(q, p, expected[i], label + " step " + (i + 1)));
      seen.add(JSON.stringify(q.guide));
    }
    assert.ok(seen.size > 1, key);
  });
}

test("分数与边界值按原始精度判分", () => {
  const make = (id, value) => generators.find(([key]) => key === id)[1].make(() => value);
  const nearOne = 1 - Number.EPSILON;
  const complement = make("C02-U05/q1", nearOne).guide[0];
  assert.equal(checkPoint(complement, "14348907/1073741824"), true);
  assert.equal(checkPoint(complement, "0.0134"), false);
  const family = make("C02-U07/q2", 0).guide;
  assert.equal(checkPoint(family[0], "4/9"), true);
  assert.equal(checkPoint(family[1], "9/16"), true);
  assert.equal(checkPoint(family[0], "4/9/2"), false);
  const smooth = make("C02-U03/example", 0).guide[0];
  assert.equal(checkPoint(smooth, "100/3"), true);
  assert.equal(checkPoint(smooth, "33.33"), false);
  assert.equal(make("C02-U07/q1", nearOne).guide[0].answer, 37.5);

  assert.equal(make("C02-U06/q0", 0).guide[1].answer, 0);
  assert.equal(make("C02-U06/example", 0.5).guide[1].answer, 0);
  assert.equal(make("C02-U05/extension", 0).guide[0].answer, 50);
  assert.equal(make("C03-U04/extension", 0).guide[0].answer, 0);
  assert.equal(make("C03-U05/extension", 0).guide[0].answer, 0);
  const all = make("C03-U05/extension", nearOne);
  assert.equal(all.guide[0].answer, parseInt(all.figure.items[1][1]));
});
