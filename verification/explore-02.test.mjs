import assert from "node:assert/strict";
import { test } from "node:test";
import { topics02 } from "../app/explore-02.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import katex from "katex";
import { checkPoint } from "../app/guide.ts";

function get(key) {
  const topic = topics02.find((t) => t.key === key);
  assert.ok(topic, key);
  return topic;
}
function settings(t) {
  return t.axes.reduce(
    (sets, a) => sets.flatMap((v) => Array.from({ length: axisCount(a) }, (_, i) => [...v, axisValue(a, i)])),
    [[]],
  );
}
function close(actual, expected, eps = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} ≠ ${expected}`);
}
const value = (x) => Number(String(x).replace(/[%*]+$/, ""));

test("C02-U01 配子、无序合子与外观三种记录可逆的条件不同", () => {
  const t = get("C02-U01/x-read-origin");
  for (const [other, layer] of settings(t)) {
    const q = t.solve([other, layer]);
    const readable = layer === 0 || (layer === 1 && other !== 1) || (layer === 2 && other === 2);
    assert.equal(q.check.answer, readable ? 0 : 1);
    const overlap = readable ? "无" : layer === 1 ? "Aa*" : "紫*";
    assert.deepEqual(
      q.proof.rows.map((r) => r[1][1]),
      [overlap, overlap],
    );
  }
});

test("C02-U02 按首次越界的组号划分互斥事件", () => {
  const t = get("C02-U02/x-extreme-group");
  for (const [m, p] of settings(t)) {
    let untouched = 100,
      hit = 0;
    for (let i = 0; i < m; i++) {
      const first = (untouched * p) / 100;
      hit += first;
      untouched -= first;
    }
    const q = t.solve([m, p]);
    close(q.answer, hit);
    assert.equal(q.guide[0].answer, 100 - p);
    close(value(q.proof.rows[1][1][0]), untouched, 0.005);
  }
  close(t.solve([20, 5]).answer, 64.1514077591458);
});

test("C02-U03 按三类亲本各自的四格逐轮转移，复算整群自交和版本频率", () => {
  const t = get("C02-U03/x-selfing");
  for (const [rounds, upper, lower] of settings(t)) {
    let group = [upper, 100 - upper - lower, lower];
    const starting = (2 * group[0] + group[1]) / 2;
    const q = t.solve([rounds, upper, lower]);
    assert.equal(q.proof.rows.length, rounds + 1);
    for (const [, cells] of q.proof.rows) {
      assert.deepEqual(cells.map(value), [...group, starting]);
      assert.equal(
        group.reduce((a, b) => a + b),
        100,
      );
      const children = [0, 0, 0];
      for (const [type, weight] of group.entries()) {
        for (const a of [
          [0, 0],
          [0, 1],
          [1, 1],
        ][type]) {
          for (const b of [
            [0, 0],
            [0, 1],
            [1, 1],
          ][type])
            children[a + b] += weight / 4;
        }
      }
      group = children;
    }
    assert.equal(q.answer, value(q.proof.rows.at(-1)[1][1]));
  }
  assert.deepEqual(t.solve([3, 20, 20]).proof.rows.at(-1)[1].map(value), [46.25, 7.5, 46.25, 50]);
});

test("C02-U03 显性亲本三格逐一列出后代记录，用二分类方差复核家系 χ²", () => {
  const t = get("C02-U03/x-family-evidence");
  for (const [m, n, seen] of settings(t)) {
    let hits = 0,
      total = 0;
    for (const parent of ["AA", "Aa", "aA"]) {
      for (let path = 0; path < 2 ** m; path++) {
        const versions = Array.from({ length: m }, (_, i) => parent[(path >> i) & 1]);
        hits += Number(versions.includes("a"));
        total++;
      }
    }
    const p = hits / total;
    const q = t.solve([m, n, seen]);
    close(q.answer, (seen - n * p) ** 2 / (n * p * (1 - p)));
    close(q.proof.rows[0][1][1], n * p);
    close(q.guide[0].answer - q.guide[1].answer, n * p);
    close(value(q.stepFigures.at(-1).rows[1][1][1]), (3 * seen - 2 * n) ** 2 / (2 * n), 0.00050001);
  }
  const q = t.solve([3, 96, 52]);
  assert.ok(q.answer < 3.841 && q.pitfalls[0][0] > 3.841);
  assert.deepEqual(
    q.proof.rows.slice(0, 2).map((r) => r[1][1]),
    [56, 40],
  );
});

test("C02-U04 枚举双亲各八条等权传递路径，分别合并种类和累计条件权重", () => {
  const t = get("C02-U04/x-visible-triple");
  function transmissions(parent) {
    return Array.from({ length: 8 }, (_, k) => [
      parent[k & 1],
      parent[2 + ((k >> 1) & 1)],
      parent[4 + ((k >> 2) & 1)],
    ]);
  }
  for (const [b, c] of settings(t)) {
    const q = t.solve([b, c]);
    const x = transmissions("Aa" + ["Bb", "Bb", "BB", "BB"][b] + ["Cc", "Cc", "CC", "CC"][c]);
    const y = transmissions("Aa" + ["bb", "Bb", "Bb", "bb"][b] + ["cc", "Cc", "Cc", "CC"][c]);
    const genotypes = new Set(),
      phenotypes = new Set();
    let visible = 0,
      hits = 0;
    for (const left of x)
      for (const right of y) {
        const g = left.map((v, i) => [v, right[i]].sort().join(""));
        const traits = g.map((s) => s !== s.toLowerCase());
        genotypes.add(g.join(""));
        phenotypes.add(traits.join(""));
        if (traits.every(Boolean)) {
          visible++;
          hits += Number(g.filter((s) => s[0] !== s[1]).length === 2);
        }
      }
    const kinds = [
      new Set(x.map((row) => row.join(""))).size,
      new Set(y.map((row) => row.join(""))).size,
      genotypes.size,
      phenotypes.size,
    ];
    assert.deepEqual(
      kinds.map((_, i) => q.stepFigures[0].rows.reduce((p, row) => p * row[1][i], 1)),
      kinds,
    );
    assert.equal(q.guide[1].answer, visible);
    assert.equal(q.proof.rows[3][1][1], hits);
    close(q.answer, (100 * hits) / visible);
    close(q.pitfalls[0][0], (100 * hits) / 64);
  }
  assert.equal(t.solve([0, 2]).answer, t.solve([3, 2]).answer);
});

test("C02-U04 枚举八对候选，有限样本检验支持集，理论表检验逐格概率", () => {
  const t = get("C02-U04/x-parent-pairs");
  for (const [mode, a, b] of settings(t)) {
    const q = t.solve([mode, a, b]);
    const observed = q.figure.rows.flatMap((r) => r[1]);
    assert.equal(
      observed.reduce((x, y) => x + y),
      64,
    );
    assert.equal(observed[2] + observed[3], a * 32);
    assert.equal(observed[1] + observed[3], b * 16);
    const expected = [];
    for (const A of ["AA", "Aa"])
      for (const B of ["BB", "Bb"])
        for (const D of ["BB", "Bb"]) {
          const counts = [0, 0, 0, 0];
          for (const u of A)
            for (const v of B)
              for (const w of D) {
                counts[Number(u === "a") * 2 + Number(v + w === "bb")] += 8;
              }
          if (observed.every((n, i) => (mode ? n === counts[i] : !n || counts[i] > 0)))
            expected.push(A + B + " × aa" + D);
        }
    assert.deepEqual(q.proof.rows.map((r) => r[1].join(" × ")).sort(), expected.sort());
    assert.equal(q.check.answer, Number(expected.length !== 1));
  }
  assert.equal(t.solve([1, 0, 1]).proof.rows.length, 1);
  assert.equal(t.solve([0, 0, 1]).proof.rows.length, 2);
});

test("C02-U05 整数权重递推星卡累计数，首次达标前后逐项核对", () => {
  const t = get("C02-U05/x-star-threshold");
  for (const [scope, k, goal] of settings(t)) {
    const d = [2n, 3n, 4n, 9n][scope],
      q = t.solve([scope, k, goal]);
    let states = Array(k + 1).fill(0n);
    states[0] = 1n;
    let all = 1n;
    for (let n = 1; n <= q.answer; n++) {
      const next = states.map(() => 0n);
      for (let i = 0; i <= k; i++) {
        next[i] += states[i] * (d - 1n);
        next[Math.min(i + 1, k)] += states[i];
      }
      states = next;
      all *= d;
      assert.equal(
        states.reduce((a, b) => a + b),
        all,
      );
      assert.equal(states[k] * 100n >= BigInt(goal) * all, n === q.answer);
      if (n >= q.answer - 1)
        close(
          value(q.proof.rows[n - q.answer + 1][1][1]),
          (100 * Number(states[k])) / Number(all),
          0.00005 + 1e-12,
        );
    }
    assert.equal(q.guide[0].answer, Number(d));
    assert.equal(q.guide[1].answer, k - 1);
  }
  assert.equal(t.solve([2, 2, 80]).answer, 11);
});

test("C02-U05 枚举抽满上限的记录，再截到首张星卡，分别按组和按张计权", () => {
  const t = get("C02-U05/x-stop-average");
  for (const [index, m] of settings(t)) {
    const p = [0.2, 0.4, 0.5, 0.6, 0.8][index];
    let stars = 0,
      length = 0,
      mean = 0,
      second = 0;
    for (let mask = 0; mask < 2 ** m; mask++) {
      const cards = Array.from({ length: m }, (_, j) => (mask >> j) & 1);
      const weight = cards.reduce((v, x) => v * (x ? p : 1 - p), 1);
      const first = cards.indexOf(1),
        n = first < 0 ? m : first + 1;
      const count = Number(first >= 0);
      stars += weight * count;
      length += weight * n;
      mean += (weight * count) / n;
      if (first === 1) second += weight;
    }
    const q = t.solve([index, m]);
    close(stars / length, p);
    close(q.answer, 100 * mean);
    close(q.guide[0].answer, 100 * second);
    close(value(q.proof.rows[1][1][1]), length);
    assert.ok(mean > p && mean < stars);
  }
  close(t.solve([2, 2]).answer, 62.5);
});

test("C02-U06 用逐次折半的概率递推复核双侧集合，中心只计一次", () => {
  const t = get("C02-U06/x-exact-tails");
  for (const [n, d] of settings(t)) {
    let mass = [1];
    for (let i = 0; i < n; i++) {
      const previous = mass;
      mass = Array.from({ length: i + 2 }, (_, k) => ((previous[k] ?? 0) + (previous[k - 1] ?? 0)) / 2);
    }
    const q = t.solve([n, d]);
    const p = mass.reduce((v, w, k) => v + (Math.abs(2 * k - n) >= 2 * d ? w : 0), 0);
    close(q.answer, 100 * p);
    assert.equal(q.proof.rows[3][1][1], p * 2 ** n);
    if (d === 0) assert.equal(q.answer, 100);
    if (2 * d === n) assert.equal(q.answer, 200 / 2 ** n);
  }
  close(t.solve([8, 3]).answer, (100 * 18) / 256);
  close(t.solve([20, 4]).answer, (100 * 120920) / 2 ** 20);
});

test("C02-U06 独立生成联合理论比，按首末两格的倒数权重复核 χ² 和临界判断", () => {
  const t = get("C02-U06/x-class-fit");
  const seen = [new Set(), new Set(), new Set()];
  for (const [kind, n, d] of settings(t)) {
    const prior =
      kind === 0
        ? [0.25, 0.5, 0.25]
        : Array.from({ length: 2 ** (kind + 1) }, (_, i) => {
            let p = 1;
            for (let bit = 0; bit <= kind; bit++) p *= i & (1 << bit) ? 0.25 : 0.75;
            return p;
          }).sort((a, b) => b - a);
    const q = t.solve([kind, n, d]);
    const expected = prior.map((p) => n * p);
    const observations = [...expected];
    observations[0] -= d;
    observations[observations.length - 1] += d;
    assert.deepEqual(
      q.figure.items.map((row) => row[1]),
      observations,
    );
    assert.ok(Math.min(...expected) >= 5);
    assert.equal(q.guide[1].answer, Math.min(...expected));
    assert.equal(Number(q.guide[0].options[q.guide[0].answer]), expected.length - 1);
    const score = d * d * (1 / expected[0] + 1 / expected.at(-1));
    close(q.answer, score);
    const result = score > [5.991464547, 7.814727903, 14.067140449][kind] ? "拒绝" : "不拒绝";
    assert.equal(q.proof.rows.at(-1)[1][0], result);
    seen[kind].add(result);
  }
  assert.ok(seen.every((outcomes) => outcomes.size === 2));
});

test("C02-U07 枚举全家一致的基因型，逐模型核对父方候选与不可解释的记录", () => {
  const t = get("C02-U07/x-pedigree-models");
  for (const x of settings(t)) {
    const [father, mother, son, daughter] = x;
    const q = t.solve(x);
    const kept = [];
    for (const [i, name] of ["常显", "常隐", "伴 X 显", "伴 X 隐", "伴 Y"].entries()) {
      const fathers = new Set();
      if (i <= 1) {
        const show = (g) => Number(i === 0 ? g.includes("A") : g === "aa");
        for (const f of ["AA", "Aa", "aa"])
          for (const m of ["AA", "Aa", "aa"]) {
            if (show(f) !== father || show(m) !== mother) continue;
            const possible = new Set();
            for (const a of f) for (const b of m) possible.add(show(a + b));
            if (possible.has(son) && possible.has(daughter)) fathers.add(f);
          }
      } else if (i <= 3) {
        const show = (a, b) => Number(i === 2 ? a || b : a && b);
        for (const xf of [0, 1])
          for (const xm of [
            [0, 0],
            [1, 0],
            [1, 1],
          ]) {
            if (xf !== father || show(...xm) !== mother) continue;
            if (xm.includes(son) && xm.some((a) => show(xf, a) === daughter)) fathers.add(xf ? "X¹Y" : "X⁰Y");
          }
      } else {
        for (const y of [0, 1]) {
          if ([y, 0, y, 0].every((n, j) => x[j] === n)) fathers.add(y ? "XY¹" : "XY⁰");
        }
      }
      const [key, [decision, genotype, conflict]] = q.proof.rows[i];
      assert.equal(key, name);
      assert.equal(decision, fathers.size ? "保留*" : "排除");
      assert.equal(genotype, fathers.size ? [...fathers].join(" 或 ") : "—");
      assert.equal(conflict === "无", fathers.size > 0);
      if (fathers.size) kept.push(name);
    }
    assert.ok(kept.length);
    assert.equal(q.check.answer, Number(kept.length > 1));
    assert.ok(q.result.includes(kept.join("、")));
  }
  assert.match(t.solve([1, 0, 1, 0]).result, /常显、常隐、伴 X 隐、伴 Y/);
});

test("C02-U08 固定随机位置带星或不带星，枚举余下各张后用贝叶斯公式还原", () => {
  const t = get("C02-U08/x-reported-rows");
  for (const [m, index, r] of settings(t)) {
    const p = [0.25, 0.5, 0.75][index],
      q = t.solve([m, index, r]);
    const given = (star) => {
      let total = 0;
      for (let mask = 0; mask < 2 ** (m - 1); mask++) {
        let weight = 1,
          count = star;
        for (let i = 0; i < m - 1; i++) {
          const bit = (mask >> i) & 1;
          count += bit;
          weight *= bit ? p : 1 - p;
        }
        if (count >= r) total += weight;
      }
      return total;
    };
    const yes = p * given(1),
      no = (1 - p) * given(0);
    close(q.answer, (100 * yes) / (yes + no));
    close(value(q.proof.rows[1][1][0]), m * yes, 0.00000051);
    close(value(q.proof.rows[1][1][1]), m * (yes + no), 0.00000051);
    assert.ok(q.answer > 100 * p);
  }
  close(t.solve([4, 0, 1]).answer, (100 * 64) / 175);
});

function verifyFrame(f) {
  assert.ok(f.title.trim());
  const rows = f.rows ?? f.items;
  assert.ok(rows.length > 0 && rows.length <= 8);
  if (f.kind === "table") assert.ok(f.headers.length >= 1 && f.headers.length <= 4);
  if (f.kind === "tree") assert.ok(f.root.trim() && rows.length >= 2 && rows.length <= 4);
  if (f.items) assert.ok(rows.length >= 2);
  for (const row of rows) {
    assert.ok(row[0].trim());
    if (f.kind === "table") assert.equal(row[1].length, f.headers.length);
    if (f.kind === "tracks") assert.ok(row[1].length >= 2 && row[1].length <= 12);
    if (f.kind === "tree") assert.equal(row.length, 3);
    if (["parts", "bars"].includes(f.kind)) assert.ok(Number.isFinite(row[1]) && row[1] >= 0);
    for (const cell of row.flat())
      assert.ok(Number.isFinite(cell) || (typeof cell === "string" && cell.trim()));
  }
  for (const i of f.focus ?? []) assert.ok(Number.isInteger(i) && i >= 0 && i < rows.length);
}

test("C02 穷举本章设置，核对图表、换数、判分精度与分步提示", () => {
  assert.equal(new Set(topics02.map((t) => t.key)).size, topics02.length);
  for (const t of topics02) {
    assert.match(t.key, /^C02-U0[1-8]\/x-[a-z]+(-[a-z]+)*$/);
    assert.ok(t.axes.length >= 1 && t.axes.length <= 4);
    const controls = defaults(t);
    assert.ok(validSettings(t, controls));
    if (t.formula) katex.renderToString(t.formula, { throwOnError: true });
    for (const [index, a] of t.axes.entries()) {
      assert.ok(axisCount(a) >= 2 && axisCount(a) <= 31);
      if ("step" in a) assert.ok([a.min, a.max, a.step].every(Number.isInteger) && a.step > 0);
      if (t.kind === "numeric") {
        const samples = trace(t, controls, index);
        assert.ok(samples.every((p) => Number.isFinite(p.result)));
        assert.equal(samples.find((p) => p.value === a.start).result, t.solve(controls).answer);
      }
    }
    const xs = settings(t),
      answers = new Set(),
      prompts = new Set();
    assert.ok(xs.length <= 2000);
    for (const x of xs) {
      assert.ok(validSettings(t, x));
      const q = t.solve(x);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|null|\[object Object\]/);
      assert.ok(q.prompt.trim() && q.steps.length >= 3 && q.steps.every((s) => s.trim()));
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.notDeepEqual(q.figure, q.proof);
      for (const frame of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(frame);
      prompts.add(q.prompt);
      if (t.kind === "reason") {
        assert.ok(q.check.why && q.result && q.check.options[q.check.answer]);
        answers.add(q.check.answer);
        continue;
      }
      answers.add(q.answer);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2);
      assert.ok(q.pitfalls.length >= 1);
      for (const point of q.guide) {
        assert.ok(point.rows.length > 0 && point.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
        const text = point.kind === "choice" ? String(point.answer) : point.answer.toFixed(point.digits);
        assert.ok(checkPoint(point, text));
        if (point.kind === "number" && point.unit === q.unit)
          assert.ok(Math.abs(point.answer - q.answer) > q.tolerance);
      }
      const digits = q.tolerance === 0 ? 0 : Math.round(-Math.log10(2 * q.tolerance));
      if (!digits) assert.ok(Number.isInteger(q.answer) && q.prompt.includes("填整数"));
      assert.ok(Math.abs(Number(q.answer.toFixed(digits)) - q.answer) <= q.tolerance, t.key);
      assert.ok(Math.abs(((q.answer * 10 ** digits) % 1) - 0.5) > 1e-7, t.key);
      const wrong = [];
      for (const [v, hint] of q.pitfalls) {
        assert.ok(Number.isFinite(v) && hint.trim());
        assert.ok(Math.abs(q.answer - v) > 2 * q.tolerance, t.key + " " + x);
        assert.ok(
          wrong.every((p) => Math.abs(v - p) > 2 * q.tolerance),
          t.key + " " + x,
        );
        wrong.push(v);
      }
    }
    assert.ok(answers.size >= 2, t.key);
    assert.equal(prompts.size, xs.length, t.key);
    if (t.kind === "numeric") assert.ok(prompts.size >= 6, t.key);
  }
});
