import assert from "node:assert/strict";
import { test } from "node:test";
import { topics13 } from "../app/explore-13.ts";
import { axisCount, axisValue, defaults, validSettings, trace } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

const find = (name) => {
  const model = topics13.find((t) => t.key.endsWith("/x-" + name));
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

test("按新表各次首次出现的互斥事件取补集，核对零记录概率", () => {
  const model = find("unseen-records");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [a, b] = q.figure.items.slice(0, 2).map(([, s]) => s.split(" / ").map(Number));
    const p = b[0] / b[1],
      trials = numbers(q)[2];
    let absent = 1,
      seen = 0;
    for (let i = 0; i < trials; i++) {
      seen += absent * p;
      absent *= 1 - p;
    }
    close(q.answer, 100 * (1 - seen));
    close(q.guide[0].answer, 100 * p);
    close(q.guide[1].answer, (100 * p) / (a[0] / a[1]));
  }
  assert.equal(model.solve([20, 25, 1]).answer.toFixed(2), "35.85");
  assert.equal(model.solve([20, 30, 1]).guide[1].answer, 60);
});

test("从单套基因座数反推占用和二倍体总量，非重复全排满是上限", () => {
  const model = find("genome-capacity");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [n, len, r, p, avg] = numbers(q);
    const allocated = q.answer * avg,
      unique = (allocated * 100) / p;
    close((2 * unique * 100) / (100 - r), 1000 * n * len);
    close(q.guide[0].answer, (n * len) / 2);
    close(q.guide[1].answer, unique);
    assert.ok(q.answer < q.proof.rows[0][1][0]);
  }
  assert.equal(model.solve([10, 12, 25, 40]).answer, 3000);
});

test("只有祖先有间隔而副本仅保留成熟连接时才支持加工后来源，共同转录另判", () => {
  const model = find("copy-history");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [ancestor, mature, copy] = q.figure.rows.map(([, v]) => v);
    const processed = ancestor.includes("间") && mature.join("") === copy.join("");
    assert.equal(q.check.answer, (x[2] ? x[1] === 2 : processed) ? 0 : 1);
  }
  assert.equal(model.solve([2, 2, 0]).check.answer, 1);
  assert.equal(model.solve([2, 2, 1]).check.answer, 0);
});

test("逐张枚举合法组合，按去掉非翻译首段后的产物键合并", () => {
  const model = find("chain-pairs");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [a, b, , , u] = numbers(q);
    const products = new Set(),
      records = new Set();
    for (let i = 0; i < a; i++)
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < b; k++)
          for (const mid of [1, 2])
            for (const last of q.figure.items[mid + 1][1].split("、"))
              for (let head = 0; head < u; head++) {
                const key = [i, j, k, mid, last].join(".");
                products.add(key);
                records.add(key + "." + head);
              }
    assert.equal(q.answer, records.size - products.size);
    assert.equal(q.guide[1].answer, products.size / (a * 2));
  }
  assert.equal(model.solve([3, 2, 0, 2]).answer, 72);
  assert.equal(model.solve([3, 2, 1, 2]).answer, 48);
});

test("枚举有编号的卡对，放回与否只改变能否两次抽到同一张", () => {
  const model = find("random-match");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      cards = numbers(q)
        .slice(0, 3)
        .flatMap((n, i) => Array(n).fill(i));
    let all = 0,
      same = 0,
      blue = 0;
    cards.forEach((a, i) =>
      cards.forEach((b, j) => {
        if (x[3] && i === j) return;
        all++;
        if (a === b) {
          same++;
          if (a === 1) blue++;
        }
      }),
    );
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [all, blue],
    );
    close(q.answer, (100 * same) / all);
  }
  assert.equal(model.solve([5, 3, 2, 0]).answer, 38);
  close(model.solve([5, 3, 2, 1]).answer, (100 * 28) / 90);
});

test("用所有内部界标位置核对纸带，无序清单保留重复段，直条与纸环分别判定", () => {
  const model = find("paper-boundaries");
  const bag = (values) => [...values].sort((a, b) => a - b).join("、");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [red, blue, both] = q.figure.rows.map(([, row]) => row[0]);
    let fits = 0;
    for (let r = 1; r < 12; r++)
      for (let b = 1; b < 12; b++) {
        if (r === b) continue;
        const distance = Math.abs(r - b);
        if (x[0]) {
          if (red === "12" && blue === "12" && bag([distance, 12 - distance]) === both) fits++;
        } else if (
          bag([r, 12 - r]) === red &&
          bag([b, 12 - b]) === blue &&
          bag([Math.min(r, b), distance, 12 - Math.max(r, b)]) === both
        )
          fits++;
      }
    assert.equal(q.check.answer, fits ? 0 : 1);
    if (!x[0] && fits) assert.equal(fits, 2);
  }
  assert.equal(model.solve([0, 2]).check.answer, 1);
  assert.equal(model.solve([1, 5]).check.answer, 0);
});

test("相同总深度对应不同实测覆盖率，按泊松正次数逐项求和作独立核对", () => {
  const model = find("depth-and-breadth");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      xs = numbers(q),
      d = sum(xs) / xs.length;
    let mass = Math.exp(-d),
      positive = 0;
    for (let k = 1; k < 80; k++) {
      mass *= d / k;
      positive += mass;
    }
    const covered = 1 - xs.filter((v) => v === 0).length / xs.length;
    close(q.answer, 100 * (covered - positive));
    close(q.guide[0].answer, d);
    close(q.guide[1].answer, 100 * covered);
    close(q.answer + 100 * positive, 100 * covered);
  }
  const all = model.solve([16, 3]),
    half = model.solve([16, 2]);
  assert.equal(all.guide[0].answer, half.guide[0].answer);
  close(all.answer - half.answer, 50);
  assert.equal(half.answer.toFixed(2), "-36.47");
});

function permutations(letters) {
  if (!letters.length) return [""];
  return letters.flatMap((ch) => permutations(letters.filter((v) => v !== ch)).map((s) => ch + s));
}

test("在 24 个地标排列中逐段检验纸条，保留未知格并合并镜像", () => {
  const model = find("overlap-order"),
    orders = permutations(["甲", "乙", "丙", "丁"]);
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      possible = new Set();
    for (const ordering of orders) {
      const spans = [];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j <= 4; j++) spans.push(ordering.slice(i, j));
      const valid = q.figure.rows.every(([, row]) =>
        spans.some((span) =>
          row.every((flag, i) => flag === "?" || span.includes(q.figure.headers[i]) === (flag === "有")),
        ),
      );
      if (valid) possible.add([ordering, [...ordering].reverse().join("")].sort()[0]);
    }
    const shown = q.proof.rows
      .filter(([, row]) => row.at(-1) === "保留*")
      .map(([order]) => [order, [...order].reverse().join("")].sort()[0]);
    assert.deepEqual(new Set(shown), possible);
    assert.equal(q.check.answer, possible.size === 1 ? 0 : 1);
  }
  assert.equal(model.solve([1, 0]).check.answer, 0);
  assert.equal(model.solve([2, 0]).check.answer, 1);
  assert.match(model.solve([1, 1]).result, /冲突/);
});

test("穷举同一百格中的重叠数，核对接触上下界均可实现", () => {
  const model = find("contact-bounds");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [n, a, b] = numbers(q);
    const feasible = [];
    for (let k = 0; k <= n; k++)
      if ([a - k, b - k, n - (a - k) - (b - k) - k].every((v) => v >= 0)) feasible.push(k);
    assert.equal(q.answer, x[2] ? feasible.at(-1) : feasible[0]);
    for (const [i, [, row]] of q.proof.rows.entries()) {
      const [onlyA, onlyB, both, none] = row.map(parseFloat);
      assert.equal(onlyA + both, a);
      assert.equal(onlyB + both, b);
      assert.equal(onlyA + onlyB + both + none, n);
      assert.equal(both, i ? feasible.at(-1) : feasible[0]);
    }
  }
  assert.equal(model.solve([65, 55, 0]).answer, 20);
  assert.equal(model.solve([65, 55, 1]).answer, 55);
  assert.equal(model.solve([45, 55, 0]).answer, 0);
});

test("枚举未定相记录的每种同侧对数，检查独立乘积是否还可达到", () => {
  const model = find("unknown-phase");
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [known, apart, unknown] = q.figure.rows[0][1];
    assert.equal(known + apart + unknown, 20);
    const possible = [];
    for (let i = 0; i <= unknown; i++) {
      const same = known + i,
        different = apart + (unknown - i);
      const cards = [...Array(same).fill(["甲乙", "无"]), ...Array(different).fill(["甲", "乙"])].flat();
      const rate = (s) => cards.filter((v) => v.includes(s)).length / cards.length;
      if (rate("甲乙") === rate("甲") * rate("乙")) possible.push(i);
    }
    assert.equal(q.check.answer, possible.length ? 1 : 0);
    assert.equal(q.proof.rows[0][1][0], known);
    assert.equal(q.proof.rows[2][1][0], known + unknown);
  }
  assert.equal(model.solve([20, 2]).check.answer, 1);
  assert.equal(model.solve([20, 0]).check.answer, 0);
  assert.equal(model.solve([8, 4]).check.answer, 1);
});

test("逐版用 RNA 除以 DNA，来源对换时校正表达比互为倒数", () => {
  const model = find("parental-bias");
  for (const x of settings(model.axes)) {
    const q = model.solve(x);
    const [dna, rna] = q.figure.items.slice(1).map(([, s]) => s.split("，").map(Number));
    const expression = dna.map((v, i) => rna[i] / v);
    const paternal = q.figure.items[0][1] === "父源" ? 0 : 1;
    close(q.answer, expression[paternal] / expression[1 - paternal]);
    close(q.answer * model.solve([...x.slice(0, 3), 1 - x[3]]).answer, 1);
    close(q.guide[0].answer, dna[paternal] / dna[1 - paternal]);
    close(q.guide[1].answer, rna[paternal] / rna[1 - paternal]);
  }
  assert.equal(model.solve([60, 0, 30, 0]).answer, 2);
  assert.equal(model.solve([30, 0, 30, 0]).answer, 1);
});

test("由短时段的存量差反推速度，检查方向、零速和非负边界", () => {
  const model = find("rna-velocity"),
    signs = new Set();
  for (const x of settings(model.axes)) {
    const q = model.solve(x),
      [u, s, beta, gamma] = numbers(q),
      dt = 0.2;
    const next = s * (1 - dt * gamma) + dt * beta * u;
    assert.ok(next >= 0);
    close((next - s) / dt, q.answer);
    close(q.proof.rows[2][1][1], next - s);
    close(q.guide[0].answer, Number(q.proof.rows[0][1][1]) / dt);
    close(q.guide[1].answer, -Number(q.proof.rows[1][1][1]) / dt);
    signs.add(Math.sign(q.answer));
  }
  assert.deepEqual(signs, new Set([-1, 0, 1]));
  assert.equal(model.solve([12, 30, 1, 0]).answer, 3);
  assert.equal(model.solve([6, 30, 1, 0]).answer, 0);
  assert.equal(model.solve([4, 30, 1, 0]).answer, -1);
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
  for (const model of topics13) {
    assert.match(model.key, /^C13-U0[1-8]\/x-[a-z]+(?:-[a-z]+)*$/);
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
