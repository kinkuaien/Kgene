import test from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../labs/math.ts";
import { checkPoint, validPoint } from "../app/guide.ts";
import { chrom } from "../app/variants-chrom.ts";
import { chromBridges } from "../app/bridge-chrom.ts";
import { chromExtras } from "../app/extension-chrom.ts";

const originals = Object.fromEntries(
  Object.entries(chromBridges)
    .filter(([, bridge]) => typeof bridge.practice?.make === "function")
    .map(([id, bridge]) => [id, bridge.practice]),
);

function* samples(variant) {
  for (const end of [0, 1 - Number.EPSILON]) yield variant.make(() => end);
  for (let i = 0; i < 96; i++) yield variant.make(seeded(Math.imul(i, 2654435761)));
}

const values = (q) => q.figure.items.map(([, value]) => value);
const sum = (list) => list.reduce((total, n) => total + n, 0);
const num = (answer, unit, rows, digits = Number.isInteger(answer) ? 0 : 1) => ({ answer, unit, rows, digits });
const choice = (option, rows) => ({ option, rows });
const tenth = (value) => Math.round(value * 10) / 10;

// 从题设图重算，不用生成器的答案、解答图和中间变量。
const variants = {
  "C04-U01/q0": ([, pairs]) => [num(2 * pairs * 2, "个", [1])],
  "C04-U01/q2": ([a, b]) => [num((a + b) * (1 - 1 / 4) ** 2, "株", [0, 1])],
  "C04-U02/q1": ([cells, total]) => [num((2 * total) / cells, "pg", [0, 1])],
  "C04-U02/q2": ([, n]) => [num(n + n, "条", [1])],
  "C04-U03/q0": ([, , n]) => [num(n / 2, "只", [1, 2])],
  "C04-U03/q2": ([a, b]) => [num(b / (a + b), "概率", [0, 1], 4)],
  "C04-U04/q0": ([a]) => [num(a / 2, "只", [0])],
  "C04-U04/q2": ([a]) => [num(a / 2, "只", [0])],
  "C04-U05/q1": ([a]) => [num(a / 2, "只", [0])],
  "C04-U05/q2": ([p]) => [num(p / 2, "%", [0])],
  "C04-U06/q0": ([, x]) => [num(x - 1, "条", [1])],
  "C04-U06/q2": ([x, , u, p]) => [num(((x * u - u) * p) / 100, "个单位", [0, 2, 3])],
  "C05-U01/q1": ([, rate]) => [num(100 - rate, "%", [0, 1])],
  "C05-U01/q2": ([, , n, p]) => [num((n / 100) * p, "个", [0, 2, 3])],
  "C05-U02/q0": ([x]) => [num(x * (4 - 2), "个", [0])],
  "C05-U02/q2": ([, rec]) => [num(rec / 2, "个", [1])],
  "C05-U03/q0": (counts) => [num(sum(counts) - counts[1] - counts[2], "个", [0, 3])],
  "C05-U03/q2": ([l, r]) => [num(tenth(l + r), "cM", [0, 1])],
  "C05-U04/q1": (counts, raw, q) => {
    const right = q.figure.items.filter(([name]) => /^[Aa](Bc|bC)$/.test(name));
    return [num(sum(right.map(([, v]) => v)), "个", [2, 3, 4, 5])];
  },
  "C05-U04/q2": ([n, l, r, outer]) => {
    const extra = Math.round((n * l) / 100) + Math.round((n * r) / 100) - Math.round((n * outer) / 100);
    return [num((100 * extra) / n, "个百分点", [1, 2, 3])];
  },
  "C05-U05/q0": ([p, l, r, d]) => {
    const n = p + l + r + d;
    const left = n - p - r,
      right = n - p - l;
    return [num(left, "个", [1, 3]), num((left * right) / n, "个", [0, 1, 2, 3])];
  },
  "C05-U05/q1": ([n, l, r, i]) => {
    const left = (n * l) / 100;
    return [num(left, "个", [0, 1]), num((left * r * (10 - Math.round(10 * i))) / 1000, "个", [0, 1, 2, 3])];
  },
  "C05-U06/q0": ([start, end]) => [num(tenth(end - start), "Mb", [0, 1])],
  "C05-U06/q2": ([n, unknown]) => [num(n - unknown, "次", [0, 1])],
  "C05-U07/q1": (counts) => {
    const pairs = [0, 2, 4, 6].map((i) => counts[i] + counts[i + 1]).sort((a, b) => a - b);
    const [both, single1, single2] = pairs;
    const expected = ((both + single1) * (both + single2)) / sum(counts);
    return [num(both, "只", [6, 7]), num(expected, "只", [0, 1, 2, 3, 4, 5, 6, 7])];
  },
  "C05-U07/q2": ([n, l, r, i]) => {
    const right = (n * r) / 100;
    const double = (right * l * (1 - i)) / 100;
    return [num(double, "个", [0, 1, 2, 3]), num(right - double, "个", [0, 2])];
  },
  "C06-U01/q1": ([pairs, , extra]) => [num(pairs + pairs + extra, "条", [0, 2])],
  "C06-U02/q0": ([copies, , u]) => [num(copies * u, "个单位", [0, 2])],
  "C06-U02/q2": ([, cells]) => [num(3 * cells, "bp", [1])],
  "C06-U03/q0": ([, l, r]) => [num(l + r, "个", [1, 2])],
  "C06-U04/q1": ([a, b]) => [num(a / 4 + b / 4, "个", [0, 1])],
  "C06-U04/q2": ([x]) => [num(4 * x - 2 * x, "个", [0])],
  "C06-U05/q0": ([n, k]) => [num(n - k - k, "条", [0, 1])],
  "C06-U05/q2": ([, y]) => [num(y + 2 * y, "份", [1])],
  "C06-U06/q0": ([groups, n]) => [num(n / groups, "条", [0, 1])],
  "C06-U06/q2": ([n, copies]) => [num(2 ** (n / copies), "种", [0, 1])],
  "C06-U07/q0": ([a, b]) => [num(a + b + 1, "条", [0, 1])],
  "C06-U07/q2": ([n, sex]) => [num(n - sex, "条", [0, 1])],
};

function overlap(_, raw) {
  const [[a, b], [c, d]] = raw.map((range) => range.split("–").map(Number));
  const shared = Array.from({ length: b - a + 1 }, (_, i) => a + i).filter((band) => c <= band && band <= d);
  return [num(shared.length, "个带", [0, 1])];
}

const examples = {
  "C04-U01": ([, n], raw) => {
    const high = n - n / 4;
    return [num(raw[2].includes("紫花") ? high - high / 4 : high / 4, "株", [0, 1, 2])];
  },
  "C04-U02": ([n]) => [num(2 * n, "个", [0, 1])],
  "C04-U04": ([a, , , target]) => [num(target - (a / 2 + 1), "条", [0, 1, 3])],
  "C04-U05": ([male]) => [choice(`除以雄性占比 ${male}%`, [0, 1])],
  "C05-U01": ([k, other], _, q) => {
    const parent = q.figure.title.split(" ")[0].split("/").includes("ab");
    return [num(Math.sqrt(k / (other + k)), "概率", [0, 1], 6), choice(parent ? "亲本型" : "重组型", [0])];
  },
  "C05-U06": overlap,
  "C06-U02": ([n]) => [num(4 * n - n - n, "份", [0, 2])],
  "C06-U03": overlap,
  "C06-U04": ([n], raw) => [
    num((raw.slice(2).filter((status) => status === "可存活").length * n) / 4, "只", [0, 2, 3]),
  ],
  "C06-U05": (_, [source, , target]) => [num([...source].filter((seg) => seg === target).length, "份", [0, 2])],
};

const advanced = {
  "C04-U02": ([n, , g1]) => [num((n * (g1 * 2)) / 4, "pg", [0, 2])],
  "C04-U03": ([normal, xx, o]) => [num(2 * normal + xx + o, "个", [0, 1, 2])],
  "C04-U05": ([a, b, n]) => {
    const likelihood = 0.5 ** n;
    const all = (a * likelihood + b) / (a + b);
    return [num(likelihood, "概率", [0, 2], n), num(all, "概率", [0, 1, 2], 6)];
  },
  "C05-U03": ([, rate], [phase]) => [
    num(phase.split("/").includes("AB") ? 50 - rate / 2 : rate / 2, "%", [0, 1]),
    choice("AB 和 Ab", [0, 2]),
  ],
  "C05-U04": ([l, r, n, d]) => [num((n * l) / 100 + (n * r) / 100, "次", [0, 1, 2]), num(d + d, "次", [3])],
  "C05-U05": ([l, r, , n]) => {
    const p = ((((n * l) / 100) * r) / 100 / n) * 100;
    const pct = Number(p.toFixed(2));
    return [num(pct, "%", [0, 1], String(pct).split(".")[1]?.length ?? 0)];
  },
  "C05-U07": ([a, p, b, q]) => [num(a - (a * p) / 100, "次", [0, 1]), num((b * q) / 100, "次", [2, 3])],
  "C06-U01": ([, , start, end]) => [num(start - 1 + (12 - end), "个", [2, 3])],
  "C06-U06": ([a, b]) => [num(b - a / 2, "组", [0, 1])],
  "C06-U07": ([n, t, b]) => {
    const withoutT = n - t,
      withTandB = b - withoutT - t;
    return [num(withTandB, "份", [0, 2])];
  },
};

function verifyPoint(q, point, reference, id) {
  const { ask, hint, why, rows } = point;
  for (const message of [ask, hint, why]) {
    assert.ok(message.trim(), id);
    assert.doesNotMatch(message, /[：:；;]|NaN|undefined|Infinity/, id);
  }
  assert.match(ask, /？/, id);
  assert.notEqual(ask, q.prompt, id);
  assert.notEqual(hint, why, id);
  assert.deepEqual(rows, reference.rows, id);
  assert.ok(rows.length > 0 && new Set(rows).size === rows.length, id);
  assert.ok(
    rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
    id,
  );
  assert.equal(validPoint(point, ""), false, id);
  assert.equal(checkPoint(point, ""), false, id);
  if ("option" in reference) {
    assert.equal(point.kind, "choice", id);
    assert.ok([0, 1].includes(point.answer), id);
    assert.equal(point.options.length, 2, id);
    assert.equal(new Set(point.options).size, 2, id);
    assert.ok(
      point.options.every((s) => s.trim() && !/[：:；;]/.test(s)),
      id,
    );
    assert.equal(point.options[point.answer], reference.option, id);
    assert.equal(checkPoint(point, String(point.answer)), true, id);
    assert.equal(checkPoint(point, String(1 - point.answer)), false, id);
    assert.equal(validPoint(point, "2"), false, id);
    return;
  }
  assert.equal(point.kind, "number", id);
  const { answer, unit, digits } = point;
  assert.ok(Number.isFinite(answer) && answer >= 0, id);
  assert.equal(answer, reference.answer, id);
  assert.equal(unit, reference.unit, id);
  assert.equal(digits, reference.digits, id);
  assert.ok(
    Number.isInteger(digits) && digits <= 6 && (Number.isInteger(answer) ? digits === 0 : digits >= 1),
    id,
  );
  assert.equal(checkPoint(point, String(answer)), true, id);
  assert.equal(checkPoint(point, answer.toFixed(digits)), true, id);
  assert.equal(checkPoint(point, String(answer + 10 ** -digits)), false, id);
  assert.equal(checkPoint(point, "1/0"), false, id);
}

const groups = [
  ["变式", chrom, variants, 38, 42],
  ["同法原例", originals, examples, 10, 11],
  ["进阶", chromExtras, advanced, 10, 14],
];

for (const [name, bank, recompute, total, points] of groups) {
  test(name + "的每种题都用本次题设复核步骤、图行、单位与判分", () => {
    assert.deepEqual(Object.keys(bank).sort(), Object.keys(recompute).sort());
    assert.equal(Object.keys(bank).length, total);
    let count = 0;
    for (const [id, variant] of Object.entries(bank)) {
      const draws = new Set();
      let length;
      for (const q of samples(variant)) {
        const raw = values(q);
        const expected = recompute[id](raw.map(parseFloat), raw, q);
        const label = name + " " + id + " " + raw.join("、");
        assert.ok(Array.isArray(q.guide), label);
        assert.equal(q.guide.length, expected.length, label);
        assert.ok([1, 2].includes(q.guide.length), label);
        length ??= q.guide.length;
        assert.equal(q.guide.length, length, label);
        q.guide.forEach((point, i) => verifyPoint(q, point, expected[i], label));
        draws.add(JSON.stringify(q.guide));
      }
      assert.ok(draws.size > 1, id);
      count += length;
    }
    assert.equal(count, points);
  });
}

test("概率允许输入分数，舍入的中间量不替代原值", () => {
  for (const q of samples(chrom["C04-U03/q2"])) {
    const [a, b, n] = values(q).map(parseFloat);
    assert.ok(checkPoint(q.guide[0], b + "/" + (a + b)));
    assert.equal(Math.round(q.guide[0].answer * n), q.answer);
  }
  for (const q of samples(chromExtras["C04-U05"])) {
    const [a, b, n] = values(q).map(parseFloat);
    const [record, all] = q.guide;
    assert.ok(checkPoint(record, "1/" + 2 ** n));
    assert.ok(checkPoint(all, a + b * 2 ** n + "/" + (a + b) * 2 ** n));
    const posterior = ((a / (a + b)) * record.answer) / all.answer;
    assert.ok(Math.abs(q.answer - 100 * posterior) <= q.tolerance);
  }
  const phases = new Set();
  for (const q of samples(originals["C05-U01"])) {
    const [k, other] = values(q);
    const [single, classification] = q.guide;
    assert.ok(Math.abs(single.answer ** 2 - k / (k + other)) < 1e-14);
    phases.add(classification.answer);
    const paired = 2 * single.answer;
    const rate = classification.options[classification.answer] === "亲本型" ? 1 - paired : paired;
    assert.ok(Math.abs(q.answer - 100 * rate) <= q.tolerance);
  }
  assert.deepEqual(phases, new Set([0, 1]));
});

test("零计数、单带缺失和负干涉仍能分步判分", () => {
  const first = (variant) => variant.make(() => 0);
  assert.ok(checkPoint(first(originals["C06-U04"]).guide[0], "0"));
  assert.equal(first(chromExtras["C06-U01"]).guide[0].answer, 11);
  const male = first(chrom["C05-U07/q1"]);
  assert.equal(values(male)[6], 0);
  const [actual, independent] = male.guide;
  assert.ok(checkPoint(actual, String(values(male)[7])));
  assert.ok(Math.abs(actual.answer / independent.answer - male.answer) <= male.tolerance);
  const signs = new Set();
  for (const q of samples(chrom["C05-U05/q0"])) {
    const observed = values(q)[3];
    const expected = q.guide[1].answer;
    const interference = 1 - observed / expected;
    signs.add(Math.sign(interference));
    assert.ok(Math.abs(q.answer - interference) <= q.tolerance);
  }
  assert.ok(signs.has(-1) && signs.has(1));
});
