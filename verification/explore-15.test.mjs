import assert from "node:assert/strict";
import { test } from "node:test";
import { topics15 } from "../app/explore-15.ts";
import { axisCount, axisValue, defaults, validSettings, trace } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

const find = (name) => {
  const model = topics15.find((t) => t.key.endsWith("/x-" + name));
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
const unmark = (v) => v.replace(/\*$/, "");

test("正反交证据逐列与三种模型的预测相交，允许多个解释", () => {
  const model = find("reciprocal-evidence");
  const expected = [
    [
      ["深", "深", "深"],
      ["浅", "浅", "深"],
    ],
    [
      ["深", "深", "深"],
      ["浅", "浅", "浅"],
    ],
    [
      ["深", "深", "分离"],
      ["浅", "深", "分离"],
    ],
  ];
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const matches = expected.map((rows) =>
      q.figure.rows.every(([, cells], i) =>
        cells.slice(1).every((obs, k) => obs === "—" || obs === rows[i][k]),
      ),
    );
    assert.equal(q.check.answer, matches[x[1]] ? 0 : 1);
    assert.equal(matches.filter(Boolean).length, [3, 2, 1, 1][x[0]]);
    assert.deepEqual(
      q.proof.rows.map(([, row]) => row.at(-1) === "保留*"),
      matches,
    );
  }
});

test("四分体核分离固定，按亲本标记和逻辑规则独立判定每一格", () => {
  const model = find("tetrad-sources");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [plus, minus] = q.figure.rows.map(([, row]) => row);
    const [nuc, plastid, mito, display] = q.proof.rows.map(([, row]) => row.map(unmark));
    assert.equal(nuc.filter((n) => n === "A").length, 2);
    assert.deepEqual(plastid, Array(4).fill(plus[1]));
    assert.deepEqual(mito, Array(4).fill(minus[2]));
    const flags = nuc.map((n) => {
      const nuclear = n === "A",
        blue = plus[1] === "蓝",
        circle = minus[2] === "圆";
      return [nuclear || blue, nuclear && circle, nuclear || (blue && circle)][x[2]];
    });
    assert.deepEqual(
      display,
      flags.map((v) => (v ? "显" : "隐")),
    );
    assert.equal(q.check.answer, flags.filter(Boolean).length === 2 ? 0 : 1);
  }
});

test("双亲标记必须同时出现在单株记录内，不能把合并记录当作共存", () => {
  const model = find("plastid-evidence");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const coexists = q.figure.rows
      .slice(0, 2)
      .some(([, row]) => row[2].includes("甲") && row[2].includes("乙"));
    assert.equal(q.check.answer, coexists ? 0 : 1);
    assert.equal(coexists, x[0] === 3);
  }
});

test("核质互补要求同格具备两个条件，核分离可被部分或完全遮住", () => {
  const model = find("complementation"),
    patterns = new Set();
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const targets = q.figure.rows.map(([, row]) => row[0] === "A" && row[1] === "有");
    assert.deepEqual(
      q.proof.rows[2][1].map(unmark),
      targets.map((v) => (v ? "完整" : "缺失")),
    );
    const count = targets.filter(Boolean).length;
    assert.equal(q.check.answer, count === 2 ? 0 : 1);
    if (x[0] >= 1 && x[0] <= 3) patterns.add(count);
    assert.equal(q.stepFigures[0].rows.at(-1)[1].at(-1), "完整*");
  }
  assert.deepEqual(patterns, new Set([0, 1, 2]));
});

test("只有前提满足而结论缺失才能构成反例，未记录不能当作否定", () => {
  const model = find("host-evidence");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const count = q.figure.rows.filter(([, v]) => v[x[1]] === "有" && v[2] === "无").length;
    assert.equal(q.check.answer, count ? 0 : 1);
    assert.equal(q.proof.rows[x[1]][1][1], count ? "被推翻*" : "证据不足*");
  }
  assert.equal(model.solve([0, 0]).check.answer, 1);
  assert.equal(model.solve([3, 1]).check.answer, 0);
});

test("四区长度计入两段重复区，以完整细胞的 Mb 数独立复算质量占比", () => {
  const model = find("plastid-share");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [large, small, , count, copies, other] = numbers(q);
    const ir = Number(q.figure.items[2][1].match(/各 (\d+)/)[1]);
    const lengths = q.stepFigures[0].rows[1][1].map(parseFloat);
    assert.deepEqual(lengths, [large, ir, small, ir]);
    const unit = sum(lengths) / 1000;
    const target = sum(Array(count * copies).fill(unit));
    close(q.answer, 100 * (1 - other / (target + other)));
    assert.equal(q.guide[0].answer, sum(lengths));
    assert.equal(q.guide[1].answer, count * copies);
  }
  assert.equal(model.solve([10, 10, 4, 1]).answer, 20);
});

test("按读取地点缩小候选表，含义相同与地点唯一是两件事", () => {
  const model = find("code-context");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [entry, system, place] = x;
    const possible = q.figure.rows[entry][1].filter((_, i) =>
      i === 0 ? place !== 2 : i === system + 1 && place !== 1,
    );
    assert.equal(q.check.answer, new Set(possible).size === 1 ? 0 : 1);
    assert.deepEqual(
      q.proof.rows.filter(([, r]) => r[1] === "可用*").map(([, r]) => r[0]),
      possible,
    );
  }
  assert.equal(model.solve([0, 0, 0]).check.answer, 1);
  assert.equal(model.solve([0, 1, 0]).check.answer, 0);
});

test("逐支列出核基因型的四条路径，先按母系胞质判育性再按株合并", () => {
  const model = find("family-restoration");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    let fertile = 0,
      heterozygous = 0;
    for (const i of [0, 1]) {
      const [egg, other] = q.figure.items[2 * i][1].split("，");
      assert.notEqual(other, "S·rr");
      const size = numbers(q)[2 * i + 1];
      let excluded = 0;
      for (const a of egg.slice(-2))
        for (const b of other.slice(-2)) {
          if (egg.startsWith("S") && a === "r" && b === "r") excluded += size / 4;
          else fertile += size / 4;
          if (a !== b) heterozygous += size / 4;
        }
      assert.equal(q.proof.rows[i][1][1], excluded);
    }
    close(q.answer, (100 * heterozygous) / fertile);
  }
  assert.equal(model.solve([80, 80, 0]).answer, 80);
  close(model.solve([80, 80, 1]).answer, (100 * 80) / 140);
});

test("逐条枚举圆点是否带标记，核对二项分布、严格和包含等号的尾部", () => {
  const model = find("threshold-tail");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [n, pct, t, include] = x;
    const p = pct / 100,
      pmf = Array(n + 1).fill(0);
    let probability = 0;
    for (let mask = 0; mask < 2 ** n; mask++) {
      const k = mask.toString(2).split("1").length - 1;
      const mass = p ** k * (1 - p) ** (n - k);
      pmf[k] += mass;
      if (include ? 100 * k >= n * t : 100 * k > n * t) probability += mass;
    }
    close(sum(pmf), 1);
    close(q.answer, 100 * probability);
    close(q.guide[0].answer, (n * t) / 100);
    close(q.guide[1].answer, sum(pmf.map((v, i) => v * i)));
    for (const [k, pr] of pmf.entries()) close(parseFloat(q.proof.rows[k][1][1]), 100 * pr);
  }
  assert.equal(model.solve([4, 50, 50, 0]).answer, 31.25);
  assert.equal(model.solve([4, 50, 50, 1]).answer, 68.75);
  assert.equal(model.solve([6, 100, 100, 0]).answer, 0);
  assert.equal(model.solve([6, 0, 0, 1]).answer, 100);
});

test("按供卵者等权枚举本人来源，左旋而产右旋窝的只能是 Dd", () => {
  const model = find("shell-inference");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const observed = [];
    for (const [i, pair] of ["dd", "Dd"].entries()) {
      const n = parseInt(q.figure.items[i][1].split("，")[1]);
      const left = pair === "dd";
      if ((x[1] === 1 && !left) || (x[1] === 2 && left)) continue;
      for (const a of pair)
        for (const b of "Dd") {
          if (a === "D" || b === "D") observed.push(...Array(n / 4).fill(a !== b));
        }
    }
    close(q.answer, (100 * observed.filter(Boolean).length) / observed.length);
    assert.equal(q.proof.rows[1][1][2], 0);
    close(q.proof.rows[0][1][2], q.guide[1].answer);
  }
  assert.equal(model.solve([80, 1]).answer, 100);
  close(model.solve([80, 2]).answer, 200 / 3);
  assert.equal(model.solve([80, 0]).answer, 80);
});

test("暂时补偿只改变早期，按同一个体前后两次显色逐条比对", () => {
  const model = find("transient-color");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const [egg, sire, na, , nb] = q.figure.items.map(([, s]) => s);
    const totals = [0, 0, 0];
    for (const [mother, father, size] of [
      [egg, sire, na],
      ["Aa", "Aa", nb],
    ]) {
      for (const a of mother)
        for (const b of father) {
          const own = a === "A" || b === "A",
            early = own || mother.includes("A");
          totals[own ? 0 : early ? 1 : 2] += parseInt(size) / 4;
        }
    }
    assert.equal(q.answer, totals[1]);
    assert.equal(q.guide[1].answer, totals[0]);
    assert.equal(sum(totals), x[0] + x[2]);
    assert.deepEqual(q.proof.rows[2][1].slice(0, 3).map(parseFloat), totals);
  }
  assert.equal(model.solve([80, 0, 80]).answer - model.solve([80, 1, 80]).answer, 40);
});

test("分开判断初现、存量严格占优和清零，禁止把基因种数当成份数", () => {
  const model = find("maternal-transition");
  const outcomes = new Set();
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      rows = q.figure.rows;
    const [name, [mother, z]] = rows.find(([, v]) => v[1] !== 0);
    const comparable = q.figure.headers[1].includes("份");
    const greater = rows.find(([, v]) => v[0] < v[1]);
    const zero = rows.find(([, v]) => v[0] === 0);
    assert.equal(q.check.answer, comparable && z > mother ? 0 : 1);
    assert.deepEqual(
      q.proof.rows.map(([, r]) => unmark(r[0])),
      [name, !comparable ? "无法判断" : (greater?.[0] ?? "尚未出现"), zero?.[0] ?? "尚未出现"],
    );
    outcomes.add(comparable ? Math.sign(z - mother) : "异量纲");
  }
  assert.deepEqual(outcomes, new Set([-1, 0, 1, "异量纲"]));
  assert.match(model.solve([0, 0, 0]).steps.at(-1), /80 份/);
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
  for (const model of topics15) {
    assert.match(model.key, /^C15-U0[1-8]\/x-[a-z]+(?:-[a-z]+)*$/);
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
