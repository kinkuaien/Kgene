import test from "node:test";
import assert from "node:assert/strict";
import { topics05 } from "../app/explore-05.ts";
import { checkPoint } from "../app/guide.ts";
import katex from "katex";

const topic = (name) => {
  const t = topics05.find((s) => s.key.endsWith("/x-" + name));
  assert.ok(t, name);
  return t;
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);
}
function* settings([axis, ...rest]) {
  if (!axis) {
    yield [];
    return;
  }
  const values =
    "labels" in axis
      ? axis.labels.map((_, i) => i)
      : Array.from({ length: (axis.max - axis.min) / axis.step + 1 }, (_, i) => axis.min + i * axis.step);
  for (const x of values) for (const tail of settings(rest)) yield [x, ...tail];
}
function each(name, verify) {
  const t = topic(name);
  for (const xs of settings(t.axes)) verify(t.solve(xs), xs);
}
function checkFrame(f) {
  assert.ok(f.title.trim());
  if ("items" in f) {
    assert.ok(f.items.length >= 2 && f.items.length <= 8);
    if (f.kind === "bars" || f.kind === "parts")
      assert.ok(f.items.every(([, x]) => Number.isFinite(x) && x >= 0));
    if (f.kind === "parts") assert.ok(f.items.some(([, x]) => x > 0));
    assert.ok(f.items.every(([label, v]) => label.trim() && String(v).trim()));
    return;
  }
  assert.ok(f.rows.length <= 8 && f.rows.length > 0);
  if (f.kind === "tree") {
    assert.ok(f.root.trim() && f.rows.length >= 2 && f.rows.length <= 4);
    for (const row of f.rows) assert.ok(row.length === 3 && row.every((x) => x.trim()));
    return;
  }
  if (f.kind === "table") assert.ok(f.headers.length >= 1 && f.headers.length <= 4);
  for (const [label, values] of f.rows) {
    assert.ok(label.trim() && values.every((v) => String(v).trim()));
    if (f.kind === "tracks") assert.ok(values.length >= 2 && values.length <= 12);
    else assert.equal(values.length, f.headers.length);
  }
}

test("本章每个合法条件都能出题、逐步展示并判分", () => {
  assert.equal(new Set(topics05.map((t) => t.key)).size, topics05.length);
  for (const t of topics05) {
    assert.match(t.key, /^C05-U0[1-7]\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.ok(t.axes.length >= 1 && t.axes.length <= 4);
    assert.ok(t.refs.zh || t.refs.en || t.refs.guide);
    for (const [k, ns] of Object.entries(t.refs))
      assert.ok(
        ns.length &&
          ns.every(
            (n) => Number.isInteger(n) && n >= 1 && n <= { slides: 105, zh: 526, en: 650, guide: 288 }[k],
          ),
      );
    if (t.formula) katex.renderToString(t.formula, { throwOnError: true, strict: "error" });
    for (const a of t.axes) {
      if ("labels" in a) assert.ok(a.labels.length >= 2 && a.labels[a.start]);
      else {
        const n = (a.max - a.min) / a.step + 1;
        assert.ok(
          [a.min, a.max, a.step, a.start, n].every(Number.isInteger) && a.step >= 1 && n >= 2 && n <= 31,
        );
        assert.ok(a.start >= a.min && a.start <= a.max && (a.start - a.min) % a.step === 0);
      }
    }
    const prompts = new Set(),
      answers = new Set();
    let count = 0;
    for (const xs of settings(t.axes)) {
      count++;
      const q = t.solve(xs);
      const where = t.key + " " + xs;
      assert.ok(q.prompt.trim() && q.steps.length >= 3 && q.steps.every((s) => s.trim()), where);
      assert.equal(q.stepFigures.length, q.steps.length, where);
      assert.doesNotMatch(
        JSON.stringify(q),
        /undefined|NaN|Infinity|\[object Object\]|[0-9]\.[0-9]{10,}[%份条次]/,
      );
      for (const frame of [q.figure, ...q.stepFigures, q.proof]) checkFrame(frame);
      assert.notDeepEqual(q.figure, q.proof, where);
      prompts.add(q.prompt);
      if (t.kind === "numeric") {
        assert.ok(t.metric.trim() && q.hint.trim() && Number.isFinite(q.answer) && q.answer >= 0, where);
        assert.ok(q.guide.length === 1 || q.guide.length === 2, where);
        for (const p of q.guide) {
          assert.ok(
            p.hint.trim() &&
              p.why.trim() &&
              p.rows.length &&
              p.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
            where,
          );
          assert.ok(checkPoint(p, p.kind === "number" ? p.answer.toFixed(p.digits) : String(p.answer)), where);
        }
        const digits = q.tolerance ? Math.round(-Math.log10(2 * q.tolerance)) : 0;
        if (q.tolerance) {
          assert.ok(Math.abs(((q.answer * 10 ** digits) % 1) - 0.5) > 1e-8, where + " 舍入中点");
          assert.ok(Math.abs(+q.answer.toFixed(digits) - q.answer) <= q.tolerance, where);
        } else assert.ok(Number.isInteger(q.answer), where);
        assert.ok(
          q.pitfalls.length &&
            q.pitfalls.every(
              ([x, tip]) => Number.isFinite(x) && Math.abs(x - q.answer) > q.tolerance && tip.trim(),
            ),
          where,
        );
        answers.add(q.answer.toFixed(digits));
      } else {
        assert.ok(
          q.check.options.length === 2 &&
            q.check.options[q.check.answer].trim() &&
            q.check.why.trim() &&
            q.result.trim(),
          where,
        );
        answers.add(q.check.answer);
      }
    }
    assert.ok(count <= 2000, t.key);
    assert.ok(prompts.size >= (t.kind === "numeric" ? 6 : 2) && answers.size > 1, t.key);
  }
});

test("四格等频的平方和恒等式和独立性检验的交叉积公式分别复算", () => {
  each("four-cells", (q, [a, b, c, d]) => {
    const n = a + b + c + d,
      obs = [a, b, c, d];
    near(q.answer, (4 * sum(obs.map((x) => x * x))) / n - n);
    near(q.guide[0].answer, n / 4);
    const independent = (n * (a * d - b * c) ** 2) / ((a + b) * (c + d) * (a + c) * (b + d));
    const [fixed, fitted] = q.proof.rows.map((row) => row[1]);
    assert.equal(fixed[1], 3);
    assert.equal(fitted[1], 1);
    assert.equal(+fitted[0], +independent.toFixed(4));
    assert.equal(fitted[2], independent > 3.841 ? "拒绝" : "未拒绝");
    if (independent > 3.841) {
      assert.ok(q.steps.at(-1).includes(a * d > b * c ? "AB/ab" : "Ab/aB"));
      assert.ok(q.steps.at(-1).includes(((100 * Math.min(a + d, b + c)) / n).toFixed(2) + "%"));
    } else assert.match(q.steps.at(-1), /不能定亲本相/);
  });
  const t = topic("four-cells");
  const q = t.solve(t.axes.map((a) => a.start));
  near(q.answer, 1531 / 83);
  assert.match(q.steps.at(-1), /22\/83/);
  const bias = t.solve([34, 10, 32, 23]);
  assert.match(bias.steps.at(-1), /13\.64|13\.65/);
  assert.match(bias.steps.at(-1), /先核对偏分离/);
  assert.match(bias.steps.at(-1), /不能直接采信/);
  const skew = t.solve([30, 30, 12, 11]);
  assert.deepEqual(
    skew.proof.rows.map((row) => row[1][2]),
    ["拒绝", "未拒绝"],
  );
});

test("互交只从非全显性部分恢复一份互惠数，归一后用频率之比检验并发", () => {
  each("covered", (q, [p, l, r, d]) => {
    const shown = q.figure.items.map((row) => row[1]);
    assert.equal(sum(shown), 2000);
    const denominator = 2000 - shown[0] + p;
    const probs = [p, p, l, r, d].map((x) => x / denominator);
    near(sum(probs), 1);
    const [, , left, right, both] = probs;
    near(q.answer, both / ((left + both) * (right + both)));
    assert.equal(q.guide[1].answer, denominator);
    assert.ok(q.answer > 0 && q.answer < 1);
  });
  const q = topic("covered").solve([365, 91, 171, 9]);
  assert.equal(q.guide[1].answer, 1001);
  near(q.answer, 0.5005);
});

test("逐条切换两端来源，复核图长和奇数次的比例", () => {
  each("crossing-counts", (q, xs) => {
    const counts = [100 - sum(xs), ...xs];
    let switched = 0,
      visits = 0;
    for (const [times, n] of counts.entries())
      for (let i = 0; i < n; i++) {
        let right = false;
        for (let k = 0; k < times; k++) {
          right = !right;
          visits++;
        }
        switched += +right;
      }
    assert.equal(q.answer, visits);
    assert.equal(q.guide[0].answer, switched);
    assert.ok(visits > switched && switched <= 50);
  });
  const t = topic("crossing-counts");
  const q = t.solve([30, 20, 8, 2]);
  assert.equal(q.answer, 102);
  assert.equal(q.guide[0].answer, 38);
});

test("追踪四条线上的右端标记，穷举第二次配对", () => {
  const paths = [
    [1, 2],
    [0, 2],
    [0, 3],
    [1, 3],
  ];
  function recombinants(events) {
    const origin = [0, 0, 1, 1],
      out = [...origin];
    for (const [a, b] of events) [out[a], out[b]] = [out[b], out[a]];
    return out.filter((v, i) => origin[i] !== v).length;
  }
  each("double-strands", (q, [single, double, mode]) => {
    const totals = [0, 0, 0];
    for (let i = 0; i < 100; i++) {
      const exchanges =
        i < single ? [paths[0]] : i < single + double ? [paths[0], paths[mode === 3 ? i % 4 : mode]] : [];
      totals[recombinants(exchanges) / 2]++;
    }
    assert.deepEqual(
      q.proof.rows.slice(0, 3).map((row) => row[1][0]),
      totals,
    );
    near(q.answer, totals[1] / 2 + totals[2]);
    assert.equal(q.guide[1].answer, 2 * (totals[1] - single) + 4 * totals[2]);
  });
});
test("有序八格还原四个产物，换起点或镜像不改变分离判断", () => {
  const strings = ["MMMMmmmm", "MMmmMMmm", "MMmmmmMM"];
  const count = (s) => {
    const products = [...s].filter((_, i) => i % 2 === 0);
    const discordant = products.filter((v, i) => v !== (i < 2 ? "M" : "m")).length;
    return Math.min(discordant, 4 - discordant);
  };
  each("centromere", (q, [n, a, b]) => {
    const counts = [n - a - b, a, b];
    for (const reverse of [true, false]) {
      const rec = sum(strings.map((s, i) => counts[i] * count(reverse ? [...s].reverse().join("") : s)));
      near(q.answer, (100 * rec) / (n * 4));
      assert.equal(q.guide[1].answer, rec / 2);
    }
  });
  const t = topic("centromere");
  assert.equal(t.solve([200, 36, 20]).answer, 14);
  assert.equal(t.solve([200, 16, 40]).answer, 14);
});

const types = ["AB", "Ab", "aB", "ab"];
function distribution(repulsion, rf) {
  const first = repulsion ? "Ab" : "AB",
    second = repulsion ? "aB" : "ab";
  const alleles = [first, second];
  const result = Object.fromEntries(types.map((g) => [g, 0]));
  for (let i = 0; i < 2; i++)
    for (const swap of [0, 1]) {
      result[alleles[i][0] + alleles[i ^ swap][1]] += (swap ? rf : 100 - rf) / 200;
    }
  return result;
}

test("枚举十六种配子组合，按两个显性性状直接累加", () => {
  each("phase-pair", (q, [a, b, r, s]) => {
    const grid = [
      [0, 0],
      [0, 0],
    ];
    for (const [g, p] of Object.entries(distribution(a, r)))
      for (const [h, v] of Object.entries(distribution(b, s))) {
        grid[+!(g + h).includes("A")][+!(g + h).includes("B")] += p * v * 100;
      }
    near(q.answer, grid[0][0]);
    for (const i of [0, 1]) for (const j of [0, 1]) near(parseFloat(q.proof.rows[i][1][j]), grid[i][j]);
    near(q.guide[1].answer, grid[1][1]);
  });
  const t = topic("phase-pair");
  assert.equal(t.solve([0, 1, 20, 20]).answer, 54);
  assert.equal(t.solve([1, 1, 0, 0]).answer, 50);
  assert.equal(t.solve([0, 1, 50, 50]).answer, 56.25);
});

test("用颜色反推的重组率正向构造四类，复原可见计数与失去信息的一列", () => {
  each("pooled-color", (q, [phase, index, n]) => {
    const d = distribution(phase, q.answer);
    const observed = Number(q.figure.items[1][1].split(" ")[1]);
    near(n * d[types[index]], observed);
    near(d.AB + d.Ab, 0.5);
    for (const [g, vals] of q.proof.rows) near(parseFloat(vals[2]), n * d[g]);
    assert.equal(q.guide[0].answer, +(d[types[index]] < 0.25));
  });
  const q = topic("pooled-color").solve([1, 0, 500, 14]);
  assert.equal(q.answer, 22);
  assert.match(q.prompt, /有色 55 份/);
});

test("按每个标记对重新判别八类记录，零计数和缺测分开", () => {
  each("eight-classes", (q, [mode, phase]) => {
    const rows = q.figure.rows.flatMap(([, r]) => [
      [r[0], r[1]],
      [r[2], r[3]],
    ]);
    const first = ["ABC", "Abc", "AbC", "ABc"][phase];
    if (mode === 6) {
      assert.equal(rows.filter(([, n]) => n === "缺测").length, 2);
      assert.equal(q.check.answer, 1);
      assert.match(q.result, /缺测/);
      return;
    }
    const n = sum(rows.map(([, x]) => x));
    assert.equal(n, 400);
    const rf = [
      [0, 1],
      [0, 2],
      [1, 2],
    ].map(
      ([i, j]) => (100 * sum(rows.map(([g, f]) => ((g[i] === first[i]) !== (g[j] === first[j]) ? f : 0)))) / n,
    );
    assert.deepEqual(
      q.stepFigures[1].rows.map(([, v]) => parseFloat(v[2])),
      rf,
    );
    const unique = rf.filter((x) => x === Math.max(...rf)).length === 1 && Math.max(...rf) < 50;
    assert.equal(q.check.answer, unique ? 0 : 1);
    if (unique) {
      const middle = ["C", "B", "A"][rf.indexOf(Math.max(...rf))];
      const track = q.proof.rows[0][1];
      assert.equal(track[2], middle + "*");
      assert.equal(track[0] + track[4], ["AB", "AC", "BC"][rf.indexOf(Math.max(...rf))]);
      const expected = rf
        .slice()
        .sort((a, b) => a - b)
        .slice(0, 2);
      assert.deepEqual(
        [parseFloat(track[1]), parseFloat(track[3])].sort((a, b) => a - b),
        expected,
      );
    }
    if (mode === 1) assert.equal(rows.filter(([, n]) => n === 0).length, 2);
    if (mode === 3) assert.deepEqual(rf, [50, 10, 50]);
    if (mode === 5) assert.match(q.result, /并列/);
  });
});

test("从矩阵最大一项推中间点，区分短段连接、未见连锁与缺测", () => {
  each("linkage-groups", (q, [, mode, de]) => {
    const rates = q.figure.rows[0][1].map((v) => v.split(" "));
    const endpoints = rates.find(([, v]) => v === "14")[0];
    const track = q.proof.rows[0][1];
    assert.equal(
      track[2][0],
      [..."ABC"].find((x) => !endpoints.includes(x)),
    );
    assert.equal(+track[1] + +track[3], 15);
    assert.equal(+q.proof.rows[1][1][1], de);
    const observed = q.figure.rows[1][1].slice(1).map((v) => Number(v.slice(3)));
    const connected = observed.some((x) => x < 50);
    assert.equal(q.check.answer, +connected);
    assert.equal(q.proof.rows[1][1].includes("F"), connected);
    if (mode === 2) assert.match(q.check.why, /未测量/);
    if (mode === 0) assert.match(q.check.why, /50%/);
    if (connected) assert.equal(observed[0], de + observed[1] - 1);
  });
});

test("按父方显性遮盖逐格合并女儿表型，只用可逆的完整组估计重组率", () => {
  each("ancestral-phase", (q, [gp, f]) => {
    const grand = types[gp];
    const parents = types.filter((g) => (g[0] === grand[0]) === (g[1] === grand[1]));
    const father = types[f];
    const visible = types.map((g) => [0, 1].map((i) => [father[i], g[i]].sort()[0]).join(""));
    const complete = new Set(visible).size === 4;
    assert.equal(q.guide[1].answer, +complete);
    const table = q.proof.rows;
    let denominator = 0,
      rec = 0;
    for (const [label, [boys, girls, category]] of table) {
      assert.equal(complete, typeof girls === "number");
      const n = boys + (complete ? girls : 0);
      denominator += n;
      if (!parents.includes(label)) rec += n;
      assert.equal(category, parents.includes(label) ? "亲本" : "重组*");
    }
    assert.equal(denominator, complete ? 140 : 80);
    near(q.answer, (100 * rec) / denominator);
    const totals = Object.fromEntries(types.map((g) => [g, 0]));
    for (const [g, [, [, , category]]] of table.entries()) {
      const original = g < 2 ? (category === "亲本" ? 14 : 10) : category === "亲本" ? 28 : 8;
      totals[visible[g]] += original;
    }
    for (const [g, n] of Object.entries(totals))
      if (n) assert.ok(q.prompt.split("女儿各表型为 ")[1].includes(g + " " + n));
  });
});

test("把 h 分别插入三个间隔，用可见带序的一次切换定位", () => {
  each("hidden-site", (q, [gap, , , n]) => {
    const data = q.figure.items;
    assert.equal(sum(data.map((row) => row[1])), n);
    const candidates = [];
    for (let h = 1; h <= 3; h++) {
      const switches = data.map(([g]) => {
        const signs = [...g].map((c) => c === c.toUpperCase());
        signs.splice(h, 0, false);
        return signs.slice(1).filter((v, i) => v !== signs[i]).length;
      });
      if (Math.max(...switches) <= 1) candidates.push(h);
    }
    assert.deepEqual(candidates, [gap + 1]);
    const left = sum(data.filter(([g]) => g[0] === "A").map(([, v]) => v));
    near(q.answer, (100 * left) / n);
    assert.equal(q.proof.rows[0][1][(gap + 1) * 2], "H*");
    assert.equal(q.guide[0].answer, n);
  });
  const q = topic("hidden-site").solve([1, 8, 12, 200]);
  assert.equal(q.answer, 10);
  assert.deepEqual(q.proof.rows[0][1], ["A", "4", "B", "6", "H*", "7", "C", "3", "D"]);
});

test("从八类实际组合求两个边际及联合频率，穷举自交的全部有序组合", () => {
  each("phase-self", (q, [, l, r, c]) => {
    const [a, b] = q.figure.items[0][1].split("/");
    const classes = q.stepFigures[2].rows.flatMap(([, row]) =>
      row[0].split("/").map((g) => [g, parseFloat(row[2]) / 100]),
    );
    assert.equal(new Set(classes.map(([g]) => g)).size, 8);
    let left = 0,
      right = 0,
      both = 0,
      out = 0;
    near(sum(classes.map(([, v]) => v)), 1);
    for (const [g, p] of classes) {
      const source = [...g].map((x, i) => (x === a[i] ? 0 : x === b[i] ? 1 : NaN));
      assert.ok(source.every(Number.isFinite));
      const x = source[0] !== source[1],
        y = source[1] !== source[2];
      if (x) left += p;
      if (y) right += p;
      if (x && y) both += p;
      for (const [h, v] of classes) if ((g + h).toLowerCase() === g + h) out += p * v;
    }
    near(left * 100, l);
    near(right * 100, r);
    near((100 * both) / left / right, c);
    near(100 * out, q.answer);
  });
  const t = topic("phase-self");
  near(t.solve([1, 10, 20, 50]).answer, 0.2025);
  near(t.solve([2, 10, 20, 0]).answer, 0);
});
