import assert from "node:assert/strict";
import { test } from "node:test";
import { topics14 } from "../app/explore-14.ts";
import { axisCount, axisValue, defaults, validSettings, trace } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

const find = (name) => {
  const model = topics14.find((t) => t.key.endsWith("/x-" + name));
  assert.ok(model, name);
  return model;
};
function* settings(axes, prefix = []) {
  if (prefix.length === axes.length) {
    yield prefix;
    return;
  }
  const axis = axes[prefix.length];
  for (let i = 0; i < axisCount(axis); i++) yield* settings(axes, [...prefix, axisValue(axis, i)]);
}
function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);
}
const sum = (values) => values.reduce((a, b) => a + b, 0);
const numbers = (q) => q.figure.items.map(([, value]) => Number.parseFloat(value));

test("回交按每条等可能路径枚举，检查目标越界、非整数份和两侧共有的中点", () => {
  const model = find("backcross");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [lo, hi, , parent, size, target] = numbers(q);
    const den = Number(q.figure.items[2][1].split("/")[1]),
      n = Math.log2(den) / 2;
    assert.equal(q.guide[0].answer, n);
    const d = (hi - lo) / (2 * n);
    assert.equal(q.guide[1].answer, d);
    let lengths = [(parent + lo) / 2];
    for (let i = 0; i < n; i++) lengths = lengths.flatMap((v) => [v, v + d]);
    const count = (v) => (size * lengths.filter((y) => y === v).length) / lengths.length;
    assert.equal(q.answer, count(target));
    assert.equal(q.tolerance, 0);
    let total = 0;
    for (const [, [length, ways, predicted]] of q.proof.rows) {
      assert.equal(ways, lengths.filter((v) => v === length).length);
      assert.equal(Number.parseFloat(predicted), count(length));
      total += Number.parseFloat(predicted);
    }
    assert.equal(total, size);
  }
  assert.equal(model.solve([20, 0, 1, 2]).answer, 0);
  assert.equal(model.solve([20, 0, 0, 1]).answer, 0);
  assert.equal(model.solve([24, 0, 0, 2]).answer, model.solve([24, 0, 1, 2]).answer);
});

test("将频数行展开成独立观测，直接求离差平方和及标准误", () => {
  const model = find("frequency-sem");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const data = q.figure.items.flatMap(([length, n]) => Array(n).fill(parseFloat(length)));
    const n = data.length,
      mean = sum(data) / n;
    const variance = sum(data.map((v) => (v - mean) ** 2)) / (n - 1);
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [n, sum(data)],
    );
    close(q.answer, Math.sqrt(variance / n));
    close(q.pitfalls[0][0], Math.sqrt(variance));
  }
  close(model.solve([2, 2, 1]).answer, Math.sqrt(14 / 30));
});

test("用株间两两差值重算协方差和 r，单位变动只缩放协方差", () => {
  const model = find("paired-correlation"),
    signs = new Set();
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      rows = q.figure.items.map(([, v]) => v.split("，").map(Number));
    let a = 0,
      b = 0,
      c = 0;
    for (const [i, [u, v]] of rows.entries())
      for (const [w, z] of rows.slice(i + 1)) {
        a += (u - w) ** 2;
        b += (v - z) ** 2;
        c += (u - w) * (v - z);
      }
    close(q.guide[0].answer, c / rows.length);
    close(q.guide[1].answer, c / (rows.length * (rows.length - 1)));
    close(q.answer, c / Math.sqrt(a * b));
    const base = model.solve([x[0], x[1], 0]);
    close(q.answer, base.answer);
    close(q.guide[1].answer, base.guide[1].answer * (x[2] ? 10 : 1));
    signs.add(Math.sign(q.answer));
  }
  assert.deepEqual(signs, new Set([-1, 0, 1]));
});

test("由估得的广狭义之差重建 F₂ 与回交平均方差", () => {
  const model = find("six-variances");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [p1, p2, f1, v, b1, b2] = numbers(q);
    const [e, a] = q.guide.map((g) => g.answer),
      d = (q.answer * v) / 100;
    close(e * 3, p1 + p2 + f1);
    assert.ok(a > 0 && d >= 0 && e > 0);
    close(e + a + d, v);
    close(e + a / 2 + d, (b1 + b2) / 2);
    const [broad, narrow] = q.proof.rows.map(([, cells]) => parseFloat(cells[2]));
    close(broad, (100 * (v - e)) / v, 0.005);
    close(narrow, (100 * a) / v, 0.005);
    assert.ok(narrow <= broad && broad <= 100);
  }
  assert.equal(model.solve([12, 0, 1]).answer, 25);
});

test("逐代响应和各代增量的加权和相符，分辨零差值与零遗传率", () => {
  const model = find("generation-response");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const changes = q.figure.items.slice(1).map(([, s]) => {
      const [difference, percent] = s.split("，").map(parseFloat);
      return (difference * percent) / 100;
    });
    assert.equal(q.guide[0].answer, changes[1]);
    const start = numbers(q)[0];
    for (const [i, [, [base, change, next]]] of q.proof.rows.entries()) {
      close(base, start + sum(changes.slice(0, i)));
      close(Number(change), changes[i]);
      close(parseFloat(next), start + sum(changes.slice(0, i + 1)));
    }
    close(q.answer, start + sum(changes));
  }
  assert.equal(model.solve([4, 2, 1]).answer, 53);
  assert.equal(model.solve([0, 0, 0]).answer, 50);
  assert.equal(model.solve([-6, 0, 0]).answer, 47);
});

// Integrate the right tail numerically to check both printed columns independently.
function normalTail(z) {
  const density = (u) => Math.exp(-(u * u) / 2) / Math.sqrt(2 * Math.PI);
  const n = 800,
    h = (9 - z) / n;
  let area = density(z) + density(9);
  for (let i = 1; i < n; i++) area += (i % 2 ? 4 : 2) * density(z + h * i);
  return (area * h) / 3;
}

test("阈值表两列符合标准正态右尾和条件均值，按所给精度复算亲属回归", () => {
  const model = find("threshold-table");
  for (const [pct, row] of model.solve(defaults(model)).figure.items.slice(2)) {
    const [z, a] = row.split(" / ").map(Number);
    const tail = normalTail(z);
    close(tail, parseFloat(pct) / 100, 0.000001);
    close(Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI) / tail, a, 0.00001);
  }
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      items = q.figure.items;
    const fromCount = ([, counts]) => {
      const [num, den] = counts.split(" / ").map(Number);
      const rate = (100 * num) / den;
      return items
        .find(([p]) => p === rate + "%")[1]
        .split(" / ")
        .map(Number);
    };
    const [z0, a0] = fromCount(items[0]),
      [z1] = fromCount(items[1]);
    const kinship = items[1][0] === "半同胞" ? 0.25 : 0.5;
    close(z0 - kinship * (q.answer / 100) * a0, z1);
    assert.ok(q.answer > 0 && q.answer < 100);
    close(q.guide[1].answer, z0 - z1);
  }
  assert.equal(model.solve([2, 50, 0]).answer.toFixed(2), "35.23");
});

test("同养相关上界是符合两条不等式的最大份额，不能直接当作点估计", () => {
  const model = find("shared-environment");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [apart, same, sib] = numbers(q);
    const common = same - apart;
    close(q.guide[0].answer, common);
    close(q.guide[1].answer + common, sib);
    const feasible = (h) => h <= apart + 1e-12 && h / 2 + common <= sib + 1e-12;
    const admissible = Array.from({ length: 101 }, (_, i) => i).filter((i) => feasible(i / 100));
    assert.equal(q.answer, Math.max(...admissible));
    assert.ok(feasible((q.answer - 1) / 100));
    assert.ok(!feasible(q.answer / 100 + 0.00001));
  }
  assert.equal(model.solve([66, 36]).answer, 60);
  assert.equal(model.solve([74, 30]).answer, 32);
});

test("家系表只接受同一亲本行，检查合并行和沿行重读的百分点差", () => {
  const model = find("family-strata");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [a, b, first] = x;
    const rates = q.figure.rows.map(([, row]) => row.map(parseFloat));
    for (const j of [0, 1, 2]) close(rates[3][j], sum(rates.slice(0, 3).map((r) => r[j])) / 3);
    const marked = q.figure.rows.flatMap(([, row], i) =>
      row.flatMap((v, j) => (v.endsWith("*") ? [[i, j]] : [])),
    );
    assert.equal(marked.length, 2);
    assert.equal(q.check.answer, marked[0][0] === marked[1][0] ? 0 : 1);
    assert.equal(q.check.answer, a === b ? 0 : 1);
    const diff = rates[a][first + 1] - rates[a][first];
    assert.equal(parseFloat(q.proof.rows[1][1][2]), diff);
    assert.ok(q.result.includes(diff + " 个百分点"));
  }
  assert.equal(model.solve([1, 1, 0]).check.answer, 0);
  assert.equal(model.solve([1, 3, 0]).check.answer, 1);
});

test("把杂合组拆成两条等概率路径，从四条路径重算 F₂ 方差", () => {
  const model = find("dominance");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [lo, m, hi] = numbers(q),
      values = [lo, m, m, hi];
    const mean = sum(values) / 4;
    close(q.guide[0].answer, m - (lo + hi) / 2);
    close(q.guide[1].answer, mean);
    close(q.answer, sum(values.map((v) => (v - mean) ** 2)) / 4);
    close(q.answer, model.solve([lo + hi - m, x[1]]).answer);
    close(q.answer, sum(q.proof.rows.slice(0, 3).map(([, row]) => row[2])));
  }
  assert.equal(model.solve([16, 8]).answer, 9);
  assert.equal(model.solve([14, 8]).answer, 8);
  assert.equal(model.solve([18, 8]).answer, 12);
});

test("两组等位频率均为一半，用两行差的平方除以列和复算六格 χ²", () => {
  const model = find("genotype-table");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const [a, b] = q.figure.items.slice(0, 2).map(([, s]) => s.split("，").map(Number));
    for (const row of [a, b]) {
      assert.equal(sum(row), 100);
      assert.equal(row[0] * 2 + row[1], 100);
    }
    const chi = sum(a.map((v, i) => (v - b[i]) ** 2 / (v + b[i])));
    close(q.answer, chi);
    assert.equal(q.guide[0].answer, (a[1] + b[1]) / 2);
    assert.ok(a.every((v, i) => v + b[i] >= 10));
    const [, , tests, level] = numbers(q);
    const critical = -2 * Math.log(level / tests);
    assert.equal(q.proof.rows.at(-1)[1].at(-1), chi >= critical ? "达到*" : "未达到*");
  }
  const smaller = model.solve([10, 30, 1]),
    larger = model.solve([10, 30, 2]);
  close(smaller.answer, 100 / 3);
  assert.equal(smaller.answer, larger.answer);
  assert.notEqual(smaller.steps.at(-1), larger.steps.at(-1));
});

test("由四个单倍型频率的交叉乘积之差核对 D，包含零格、独立和反向偏离", () => {
  const model = find("haplotype-ld");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      counts = numbers(q);
    assert.ok(counts.every((v) => v >= 0));
    assert.equal(sum(counts), 100);
    const [ab, an, nb, nn] = counts.map((v) => v / 100);
    close(q.answer, ab * nn - an * nb);
    close(q.guide[0].answer, ab + an);
    close(q.guide[1].answer, ab + nb);
    for (const [i, [, row]] of q.proof.rows.entries()) close(parseFloat(row[2]), [1, -1, -1, 1][i] * q.answer);
  }
  for (const [ab, value] of [
    [10, -0.15],
    [25, 0],
    [40, 0.15],
  ])
    close(model.solve([ab, 50, 50]).answer, value);
});

test("按实际株数和假想各区各半两种口径复算排序，覆盖维持、消失和反转", () => {
  const model = find("standardization"),
    cases = new Set();
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      raw = [],
      weighted = [];
    for (const [name, row] of q.figure.rows) {
      const [[a, n], [b, m]] = row.map((cell) => cell.split("/").map(Number));
      assert.ok(n > 0 && m > 0 && a <= n && b <= m && a >= 0 && b >= 0);
      raw.push((100 * (a + b)) / (n + m));
      weighted.push((50 * a) / n + (50 * b) / m);
      assert.deepEqual(q.contrast.series[raw.length - 1], [name, raw.at(-1), weighted.at(-1)]);
    }
    const before = Math.sign(raw[0] - raw[1]),
      after = Math.sign(weighted[0] - weighted[1]);
    assert.equal(q.check.answer, before === after ? 0 : 1);
    cases.add(before * after);
  }
  assert.deepEqual(cases, new Set([0, 1, -1]));
});

function checkFrame(frame) {
  assert.ok(frame.title.trim());
  const rows = frame.items ?? frame.rows;
  assert.ok(rows.length >= 1 && rows.length <= 8);
  for (const [name, values] of rows) {
    assert.ok(name.trim());
    if (frame.kind === "table") {
      assert.ok(frame.headers.length >= 1 && frame.headers.length <= 4);
      assert.equal(values.length, frame.headers.length);
    } else if (frame.kind === "tracks") assert.ok(values.length >= 2 && values.length <= 12);
    else if (frame.kind === "tree") {
      assert.ok(frame.root.trim() && rows.length >= 2 && rows.length <= 4);
      assert.ok(rows.every((r) => r.length === 3));
    } else {
      assert.ok(rows.length >= 2);
      assert.ok(!frame.focus || frame.focus.every((i) => Number.isInteger(i) && i >= 0 && i < rows.length));
      if (["parts", "bars"].includes(frame.kind)) assert.ok(Number.isFinite(values) && values >= 0);
    }
  }
  if (frame.kind === "parts") assert.ok(rows.some((r) => r[1] > 0));
  for (const v of rows.flat(Infinity)) assert.ok(typeof v === "number" ? Number.isFinite(v) : v.trim());
}

test("本章每个设置均能还原题图、分步图与复算图，检查精度、错值和条件变化", () => {
  const keys = new Set();
  for (const model of topics14) {
    assert.match(model.key, /^C14-U0[1-8]\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.ok(!keys.has(model.key));
    keys.add(model.key);
    assert.ok(model.refs.zh || model.refs.en || model.refs.guide);
    for (const pages of Object.values(model.refs)) assert.ok(pages.every((v) => Number.isInteger(v) && v > 0));
    const initial = defaults(model);
    assert.ok(validSettings(model, initial));
    assert.ok(model.axes.length >= 1 && model.axes.length <= 4);
    assert.ok(model.axes.reduce((n, a) => n * axisCount(a), 1) <= 2000);
    for (const [i, axis] of model.axes.entries()) {
      assert.ok(axisCount(axis) >= 2 && axisCount(axis) <= 31);
      if ("step" in axis) assert.ok(axis.step > 0 && [axis.min, axis.max, axis.step].every(Number.isInteger));
      if (model.kind === "numeric") assert.ok(trace(model, initial, i).every((d) => Number.isFinite(d.result)));
    }
    const prompts = new Set(),
      answers = new Set();
    for (const x of settings(model.axes)) {
      const q = model.solve(x);
      assert.ok(validSettings(model, x));
      assert.deepEqual(q, model.solve([...x]));
      assert.ok(q.steps.length >= 3 && q.steps.every((s) => s.trim()));
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.notDeepEqual(q.figure, q.proof);
      for (const f of [q.figure, ...q.stepFigures, q.proof]) checkFrame(f);
      const text = JSON.stringify(q, (_, v) => (typeof v === "number" ? 0 : v));
      assert.doesNotMatch(text, /undefined|NaN|Infinity|\[object Object\]|\.\d{10}/);
      prompts.add(q.prompt);
      if (model.kind === "reason") {
        assert.ok(q.check.options[q.check.answer] && q.check.why && q.result);
        answers.add(q.check.answer);
        continue;
      }
      const digits = q.tolerance ? Math.round(-Math.log10(2 * q.tolerance)) : 0;
      assert.ok(Number.isFinite(q.answer));
      assert.ok(Math.abs(q.answer - Number(q.answer.toFixed(digits))) <= q.tolerance);
      if (digits)
        assert.ok(Math.abs(Math.abs((q.answer * 10 ** digits) % 1) - 0.5) > 1e-7, model.key + " " + x);
      else assert.ok(Number.isInteger(q.answer));
      answers.add(q.answer.toFixed(digits));
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2);
      for (const g of q.guide) {
        assert.ok(
          g.rows.length && g.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
        );
        assert.ok(checkPoint(g, g.kind === "number" ? g.answer.toFixed(g.digits) : String(g.answer)));
        if (g.kind === "number") assert.ok(Math.abs(Math.abs((g.answer * 10 ** g.digits) % 1) - 0.5) > 1e-7);
      }
      assert.ok(q.pitfalls.length);
      for (const [i, [wrong, tip]] of q.pitfalls.entries()) {
        assert.ok(tip.trim() && Number.isFinite(wrong) && Math.abs(wrong - q.answer) > 2 * q.tolerance);
        for (const [other] of q.pitfalls.slice(i + 1)) assert.ok(Math.abs(other - wrong) > 2 * q.tolerance);
      }
    }
    assert.ok(prompts.size >= (model.kind === "numeric" ? 6 : 2), model.key);
    assert.ok(answers.size >= 2, model.key);
  }
});
