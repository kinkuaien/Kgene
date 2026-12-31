import test from "node:test";
import assert from "node:assert/strict";
import { topics04 } from "../app/explore-04.ts";
import { checkPoint } from "../app/guide.ts";
import katex from "katex";

const topic = (name) => {
  const t = topics04.find((s) => s.key.endsWith("/x-" + name));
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
  assert.equal(new Set(topics04.map((t) => t.key)).size, topics04.length);
  for (const t of topics04) {
    assert.match(t.key, /^C04-U0[1-6]\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.ok(t.axes.length >= 1 && t.axes.length <= 4);
    assert.ok(t.refs.zh || t.refs.en || t.refs.guide);
    for (const [k, ns] of Object.entries(t.refs))
      assert.ok(
        ns.length &&
          ns.every(
            (n) => Number.isInteger(n) && n >= 1 && n <= { slides: 77, zh: 526, en: 650, guide: 288 }[k],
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

test("枚举同源体取向和互补分法，每次四个产物只有两个来源组合", () => {
  each("assortment", (q, [n, , either]) => {
    let hits = 0;
    const pairings = new Set();
    for (let mask = 0; mask < 1 << n; mask++) {
      const opposite = ((1 << n) - 1) ^ mask;
      pairings.add(Math.min(mask, opposite));
      if (mask === 0 || (either && opposite === 0)) hits++;
    }
    near(q.answer, (100 * hits) / (2 * pairings.size));
    const products = q.stepFigures[1].rows.map(([, v]) => v.slice(1).join(""));
    assert.equal(new Set(products).size, 2);
    assert.equal(products[0], products[1]);
    assert.equal(products[2], products[3]);
    const match = products.filter((s) => !s.includes("父") || (either && !s.includes("母"))).length;
    assert.equal(q.proof.rows[0][1][0], match);
  });
});
test("胚、胚乳同粒，共用一次母源与一次父源抽取，逐个核对剂量", () => {
  each("double-fertilization", (q, [, target, n, k]) => {
    const [mom, dad] = q.figure.items.map((v) => v[1]);
    let hits = 0;
    for (const x of mom)
      for (const y of dad) {
        const copies = +(x === "A") * 2 + +(y === "A");
        if (x !== y && copies === 2 - target) hits++;
      }
    assert.equal(q.answer, (n * hits) / 4);
    assert.deepEqual(
      q.stepFigures[0].rows.map(([, r]) => parseFloat(r[2])),
      [2 * k, 3 * k, 2 * k],
    );
  });
  const t = topic("double-fertilization");
  assert.equal(t.solve([0, 0, 120, 7]).answer, 60);
  assert.equal(t.solve([1, 0, 120, 7]).answer, 0);
});
test("减Ⅰ前期三种证据、两个中期和局部证据不足", () => {
  each("synapsis", (q, [i, k]) => {
    assert.equal(q.check.answer, +(i >= 4));
    assert.ok(q.result.includes(["偶线期", "粗线期", "双线期", "减Ⅰ中期", "减Ⅱ中期", "局部"][i]));
    assert.equal(q.proof.rows[2][1][0], i === 5 ? "?" : i === 4 ? k : 2 * k);
    assert.equal(q.proof.rows[2][1][1], i === 5 ? "?" : i === 4 ? 2 * k : 4 * k);
  });
});
test("由反推的 2n 正向模拟复制与每一轮均分，区分单极和单细胞", () => {
  each("pole-counts", (q, [phase, whole, dna]) => {
    const replicated = 2 * q.answer,
      perCell = replicated / (phase === 2 ? 2 : 1);
    assert.equal(perCell / (whole ? 1 : 2), dna);
    assert.equal(q.proof.rows[0][1][1], perCell / 2);
    assert.equal(q.proof.rows[0][1][0], perCell / (phase === 1 ? 4 : 2));
    assert.equal(q.proof.rows[1][1][0], phase === 0 ? 2 * q.answer : q.answer);
  });
});
test("按小时累计复制量，检验 S 起点和 G₂ 起点", () => {
  each("cycle-clock", (q, [g, s, t, m]) => {
    let mass = m;
    for (let i = 0; i < t; i++) if (i >= g && i < g + s) mass += m / s;
    near(q.answer, mass);
    assert.ok(q.proof.rows[3][0].startsWith(t < g ? "G₁" : t < g + s ? "S" : "G₂"));
    assert.equal(q.proof.rows[3][1][2], "10 条");
  });
  assert.equal(topic("cycle-clock").solve([6, 8, 10, 12]).answer, 18);
});

test("从估出的分支概率枚举配对、卵来源和父方贡献，重建可见比例", () => {
  each("secondary", (q, [kept, e]) => {
    const p = q.answer / 100;
    assert.ok(p > 0 && p <= 1);
    const states = [
      ["X", 0.5 - p / 4],
      ["XY", 0.5 - p / 4],
      ["XX", p / 4],
      ["Y", p / 4],
    ];
    let recorded = 0,
      exception = 0;
    for (const [egg, prob] of states)
      for (const father of ["X", "Y"]) {
        if (["XXX", "YY"].includes(egg + father)) continue;
        recorded += prob / 2;
        if (egg === "XX" || egg === "Y") exception += prob / 2;
      }
    near(exception / recorded, e / kept);
    near(kept / recorded, q.guide[0].answer);
  });
  const t = topic("secondary");
  assert.equal(t.solve([1900, 100]).answer, 20);
  assert.equal(t.solve([900, 300]).answer, 100);
});
test("性指数的界值按整数交叉比较，Y 不进分子", () => {
  each("sex-index", (q, [x, total, y]) => {
    near(q.answer * total, 3 * x);
    const region =
      6 * x < total
        ? "低于雄型界值"
        : 6 * x === total
          ? "典型雄型"
          : 3 * x < total
            ? "中间型"
            : 3 * x === total
              ? "典型雌型"
              : "高于雌型界值";
    assert.equal(q.stepFigures[1].rows[0][1][2], region + "*");
    assert.equal(topic("sex-index").solve([x, total, 1 - y]).answer, q.answer);
  });
});
test("完整展开 X 传递和独立常染色体的十六格", () => {
  each("two-systems", (q, [m, f, a, scope]) => {
    const [p, s] = ["AaAa", "Aaaa", "aaaa"][a].match(/../g);
    let total = 0,
      hits = 0;
    for (const xm of m ? "mm" : "+m")
      for (const xf of f ? "mY" : "+Y")
        for (const i of p)
          for (const j of s) {
            if ((scope === 1 && xf !== "Y") || (scope === 2 && xf === "Y")) continue;
            total++;
            if (![xm, xf].includes("+") && i + j === "aa") hits++;
          }
    near(q.answer, (100 * hits) / total);
  });
  const t = topic("two-systems");
  assert.equal(t.solve([0, 0, 0, 0]).answer, 6.25);
  assert.equal(t.solve([0, 0, 0, 1]).answer, 12.5);
  assert.equal(t.solve([0, 0, 0, 2]).answer, 0);
});
test("沿 Z 正反交追溯两代，再按 C 遮盖合并白色记录", () => {
  each("z-masking", (q, [direction, visible, scope]) => {
    const [z1, z2] = direction ? "bB" : "Bb";
    const mom = z2 + "W",
      dad = z1 + z2;
    const gene = visible ? "CC" : "Cc";
    const counts = [0, 0, 0];
    for (const i of mom)
      for (const j of dad)
        for (const c of gene)
          for (const d of gene) {
            if ((scope === 1 && i === "W") || (scope === 2 && i !== "W")) continue;
            const idx = c + d === "cc" ? 2 : (i + j).includes("B") ? 0 : 1;
            counts[idx]++;
          }
    const pct = counts.map((x) => (100 * x) / sum(counts));
    near(q.answer, pct[0]);
    assert.deepEqual(
      q.proof.rows[scope][1].map((x) => parseFloat(x)),
      pct,
    );
  });
  assert.deepEqual(topic("z-masking").solve([0, 0, 1]).proof.rows[1][1].map(parseFloat), [37.5, 37.5, 25]);
});
test("X 特有区和共有区能否区分，逐个检查父方配子的影响", () => {
  each("shared-xy", (q, [mom, x, y]) => {
    const alleles = [...["Aa", "aa", "AA"][mom]];
    const rates = ["", y ? "A" : "a"].map((d) => 50 * alleles.filter((m) => !(m + d).includes("A")).length);
    const female = 50 * alleles.filter((m) => !(m + (x ? "a" : "A")).includes("A")).length;
    assert.deepEqual(q.proof.rows[0][1].map(parseFloat), rates);
    assert.deepEqual(q.proof.rows[1][1], [female, female]);
    assert.equal(q.check.answer, +(rates[0] !== rates[1]));
  });
});
test("先删除不满足已知表型的雌性，再数剩余杂合子", () => {
  each("sex-expression", (q, [, limited]) => {
    const [m, f] = q.figure.items[0][1].split(" × ");
    const retained = [...m].flatMap((x) => [...f].map((y) => x + y)).filter((g) => limited || g !== "AA");
    near(q.answer, (100 * retained.filter((g) => g[0] !== g[1]).length) / retained.length);
  });
  const t = topic("sex-expression");
  near(t.solve([0, 0]).answer, 200 / 3);
  assert.equal(t.solve([0, 1]).answer, 50);
});
test("母源、父源分别求和后两模型完全相同，逐细胞才可区分", () => {
  each("expression-scale", (q, [view, h, p]) => {
    const values = q.proof.rows.slice(0, 4).map(([, v]) => v);
    const totals = [0, 1, 2, 3].map((i) => sum(values.map((r) => r[i])));
    assert.equal(new Set(totals).size, 1);
    near(totals[0], 2 * h * (1 + p / 100));
    for (const [a, b, c, d] of values) {
      assert.equal(a + b, c + d);
      assert.equal(c, d);
      assert.notEqual(a, b);
    }
    assert.equal(q.check.answer, +!!view);
    if (view)
      assert.deepEqual(
        q.figure.rows.map(([, v]) => v),
        values.map((v) => (view === 1 ? v.slice(0, 2) : v.slice(2))),
      );
  });
});
