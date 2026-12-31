import assert from "node:assert/strict";
import { test } from "node:test";
import katex from "katex";
import { topics03 } from "../app/explore-03.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function get(key) {
  const topic = topics03.find((t) => t.key === key);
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

test("C03-U01 独立分组不改变 Aa 的份数，按四格合计有纹记录", () => {
  const t = get("C03-U01/x-group-expression");
  for (const [w, limited] of settings(t)) {
    let textured = 0,
      heterozygous = 0;
    for (let i = 0; i < 100; i++)
      for (const a of "Aa")
        for (const b of "Aa") {
          heterozygous += Number(a !== b);
          textured += Number(i < w ? (a + b).includes("A") : !limited && a + b === "AA");
        }
    const q = t.solve([w, limited]);
    assert.equal(heterozygous, 200);
    assert.equal(q.answer, textured / 4);
    close(
      q.proof.rows.slice(0, 2).reduce((z, r) => z + value(r[1][2]), 0),
      q.answer,
    );
  }
  assert.equal(t.solve([60, 0]).answer, 55);
  assert.equal(t.solve([60, 1]).answer, 45);
});

test("C03-U02 从无前驱的版本逐步取出，复核全序的唯一、多解和矛盾", () => {
  const t = get("C03-U02/x-dominance-order");
  for (const x of settings(t)) {
    const edges = ["QR", "RS", "QS"].flatMap(([a, b], i) =>
      x[i] === 3
        ? []
        : x[i] === 0
          ? [[a, b]]
          : x[i] === 1
            ? [[b, a]]
            : [
                [a, b],
                [b, a],
              ],
    );
    function sortOptions(remaining) {
      if (!remaining.length) return [""];
      const first = remaining.filter((v) => !edges.some(([from, to]) => to === v && remaining.includes(from)));
      return first.flatMap((v) => sortOptions(remaining.filter((k) => k !== v)).map((tail) => v + tail));
    }
    const possible = sortOptions(["Q", "R", "S"]);
    const q = t.solve(x);
    assert.equal(q.check.answer, Number(possible.length !== 1));
    assert.deepEqual(
      q.proof.rows
        .filter((r) => r[1][1] === "保留*")
        .map((r) => r[0].replaceAll(" > ", "").slice(1))
        .sort(),
      possible.sort(),
    );
  }
  assert.equal(t.solve([0, 0, 3]).check.answer, 0);
  assert.match(t.solve([0, 0, 1]).result, /成环/);
  assert.match(t.solve([2, 0, 3]).result, /双标/);
  assert.match(t.solve([3, 3, 3]).result, /6 种/);
});

const gametes = ["AB", "Ab", "aB", "ab"];
const zygotes = gametes.flatMap((left) =>
  gametes.map((right) => [+(left[0] === "A") + (right[0] === "A"), +(left[1] === "B") + (right[1] === "B")]),
);
test("C03-U02 枚举十六个合子，倒推四类存活比、交叠损失和总分母", () => {
  const t = get("C03-U02/x-surviving-grid");
  for (const [model, n] of settings(t)) {
    const survivors = zygotes.filter(([a, b]) => (model === 1 || a !== 2) && (model === 0 || b !== 2));
    const counts = [0, 0, 0, 0];
    for (const [a, b] of survivors) counts[2 * Number(!a) + Number(!b)]++;
    const q = t.solve([model, n]);
    assert.deepEqual(
      q.figure.items.slice(0, 4).map((row) => row[1]),
      counts,
    );
    const double = survivors.filter(([a, b]) => a === 1 && b === 1).length;
    assert.equal(q.answer * survivors.length, n * double);
    assert.equal((q.answer / double) * survivors.length, n);
    const cells = q.stepFigures[1].rows.flatMap((r) => r[1]);
    assert.equal(cells.filter((c) => c === "重叠*").length, Number(model === 2));
    assert.equal(cells.filter((c) => c.startsWith("缺") || c === "重叠*").length, 16 - survivors.length);
    assert.equal(q.proof.rows[2][1][0], survivors.length);
    assert.equal(q.proof.rows[1][1][2] + q.answer, n);
    assert.equal(q.guide[0].answer, Number(model === 1));
  }
  assert.equal(t.solve([2, 180]).answer, 80);
});

test("C03-U02 交换接收方向后按集合差复核全部可行组合和零相容边界", () => {
  const t = get("C03-U02/x-compatibility");
  for (const [index, side, query] of settings(t)) {
    const left = [1, 2],
      right = [index + 1, index + 2];
    const receiver = side ? right : left,
      other = side ? left : right;
    const expected = [];
    for (let a = 1; a <= 4; a++)
      for (let b = a + 1; b <= 4; b++) {
        if (
          [a, b].filter((v) => receiver.includes(v)).length === 1 &&
          [a, b].some((v) => !receiver.includes(v) && other.includes(v))
        )
          expected.push(a + "·" + b);
      }
    const q = t.solve([index, side, query]);
    const cells = q.proof.rows
      .flatMap((r) => r[1])
      .filter((v) => v !== "不相容")
      .map((v) => v.replace("*", ""));
    assert.deepEqual(cells.sort(), expected);
    assert.equal(q.check.answer, Number(!expected.includes(["1·2", "1·3", "2·3", "2·4"][query])));
    if (!index) assert.match(q.result, /无定义/);
  }
  assert.equal(t.solve([1, 0, 0]).check.answer, 1);
  assert.equal(t.solve([1, 1, 0]).check.answer, 0);
});

test("C03-U03 前体与本位两张四格表交叉，逐张反查空白来源", () => {
  const t = get("C03-U03/x-blank-origin");
  for (const [marker, gate, query] of settings(t)) {
    let blank = 0,
      hits = 0,
      both = 0;
    const [first, second] = [
      ["Hh", "Hh"],
      ["Hh", "hh"],
      ["HH", "hh"],
    ][gate];
    for (const u of "Pi")
      for (const v of marker ? "ii" : "Qi")
        for (const g of first)
          for (const h of second) {
            const lacks = g + h === "hh",
              tag = u + v !== "ii";
            if (lacks || !tag) {
              blank++;
              both += Number(lacks && !tag);
              hits += Number(query ? tag : lacks);
            }
          }
    const q = t.solve([marker, gate, query]);
    close(q.answer * blank, 100 * hits);
    assert.equal(q.proof.rows[1][1][0], both);
    assert.equal(q.proof.rows[3][1][0], blank);
    if (gate === 2) assert.equal(q.answer, 0);
  }
  close(t.solve([0, 0, 0]).answer, 400 / 7);
  close(t.solve([0, 0, 1]).answer, 300 / 7);
});

test("C03-U03 按九张 F₂ 亲本卡逐家推到 F₃，全未见的后验反算出亲本原权重", () => {
  const t = get("C03-U03/x-family-followup");
  const parents = zygotes.filter(([a, b]) => a && b);
  assert.equal(parents.length, 9);
  for (const [m, inverse] of settings(t)) {
    let none = 0,
      doubleNone = 0;
    for (const [a, b] of parents) {
      const versions = [];
      for (const v of a === 2 ? "AA" : "Aa") for (const w of b === 2 ? "BB" : "Bb") versions.push(v + w);
      let misses = 0;
      for (const x of versions) for (const y of versions) misses += Number(x + y !== "abab");
      let noPath = 1n;
      for (let i = 0; i < m; i++) noPath *= BigInt(misses);
      none += Number(noPath);
      if (a === 1 && b === 1) doubleNone += Number(noPath);
    }
    const total = parents.length * 16 ** m;
    const q = t.solve([m, inverse]);
    close(q.answer, 100 * (inverse ? doubleNone / none : 1 - none / total));
    const found = t.solve([m, 0]).answer / 100,
      post = t.solve([m, 1]).answer / 100;
    close(post * (1 - found) + found, 4 / 9);
    close(value(q.proof.rows[1][1][1]), (9 * none) / total, 0.00000051);
    if (m > 1) assert.ok(found < 1 - (35 / 36) ** m);
  }
  close(t.solve([1, 0]).answer, 100 / 36);
  close(t.solve([1, 1]).answer, (100 * 3) / 7);
});

test("C03-U03 枚举两种遮盖规则，用 Σ O²/E − N 反查有符号差和各自判定", () => {
  const t = get("C03-U03/x-masking-fit");
  const conclusions = new Set();
  for (const [n, s, d] of settings(t)) {
    const q = t.solve([n, s, d]);
    const o = q.figure.items.map((r) => r[1]);
    assert.equal(
      o.reduce((a, b) => a + b),
      n,
    );
    assert.equal(o[2] * 16, n * s);
    assert.equal(o[1] - (n * 3) / 16, d);
    const scores = [0, 1].map((model) => {
      const e = [0, 0, 0];
      for (const [a, b] of zygotes) {
        const color = model === 0 ? (a ? 0 : b ? 1 : 2) : !b ? 2 : a ? 0 : 1;
        e[color] += n / 16;
      }
      assert.deepEqual(
        q.stepFigures[1].rows.map((r) => r[1][model + 1]),
        e,
      );
      return o.reduce((v, y, i) => v + (y * y) / e[i], -n);
    });
    close(q.answer, scores[0] - scores[1]);
    for (const [i, score] of scores.entries()) {
      assert.equal(q.proof.rows[i][1][2], score > -2 * Math.log(0.05) ? "拒绝" : "不拒绝");
      close(value(q.proof.rows[i][1][0]), score, 0.00000051);
    }
    conclusions.add(Math.sign(q.answer));
  }
  assert.deepEqual(conclusions, new Set([-1, 1]));
});

test("C03-U03 遍历 4⁴ 张等权卡，四个独立事件按先后顺序归入六个终点", () => {
  const t = get("C03-U03/x-branch-colors");
  for (const x of settings(t)) {
    const count = [0, 0, 0, 0, 0, 0];
    for (let card = 0; card < 256; card++) {
      const [a, b, c, d] = x.map((cut, i) => ((card >> (2 * i)) & 3) <= cut);
      if (!a) count[0]++;
      else if (!b) count[1]++;
      else count[2 + Number(c) + 2 * Number(d)]++;
    }
    const q = t.solve(x);
    assert.deepEqual(
      q.proof.rows.slice(0, 6).map((r) => r[1][0]),
      count,
    );
    assert.equal(q.answer, 256 - count[0] - count[1] - count[2] - count[5]);
    assert.equal(q.pitfalls[0][0] - q.answer, 2 * count[5]);
  }
  assert.equal(t.solve([1, 2, 1, 2]).answer, 48);
});

test("C03-U04 在十六个等权格上直接合并外观，还原四、六、九类及双杂合条件比例", () => {
  const t = get("C03-U04/x-phenotype-axes");
  const classes = new Set();
  for (const [r, c] of settings(t)) {
    const show = (n, rule) => (rule === 0 ? Number(n > 0) : rule === 1 ? n : Number(n === 2));
    const group = ([a, b]) => show(a, r) + "·" + show(b, c);
    const observed = zygotes.map(group);
    const same = observed.filter((v) => v === group([1, 1])).length;
    const q = t.solve([r, c]);
    close(q.answer, 400 / same);
    const frame = q.stepFigures[1];
    const expected = [...new Set(observed)].map((label) => observed.filter((v) => v === label).length).sort();
    assert.deepEqual(frame.rows.flatMap((row) => row[1].map(value)).sort(), expected);
    assert.equal(frame.rows.length * frame.headers.length, expected.length);
    classes.add(expected.length);
    assert.equal(q.answer === 100, r === 1 && c === 1);
  }
  assert.deepEqual(classes, new Set([4, 6, 9]));
  close(t.solve([1, 0]).answer, 200 / 3);
});

test("C03-U04 对每个浅色亲本枚举所有传递路径，再反查全为中色组的亲本构成", () => {
  const t = get("C03-U04/x-light-families");
  const pale = zygotes.filter(([, b]) => b === 0).map(([a]) => ["bb", "Bb", "BB"][a]);
  assert.equal(pale.length, 4);
  for (const [m, redraw] of settings(t)) {
    let sameHits = 0,
      fromBB = 0;
    for (const parent of pale)
      for (let mask = 0; mask < 2 ** m; mask++) {
        if (Array.from({ length: m }, (_, i) => parent[(mask >> i) & 1]).every((v) => v === "B")) {
          sameHits++;
          if (parent === "BB") fromBB++;
        }
      }
    const same = sameHits / (pale.length * 2 ** m);
    const cards = pale.join("");
    let freshHits = 1,
      total = 1;
    for (let i = 0; i < m; i++) {
      freshHits *= cards.split("B").length - 1;
      total *= cards.length;
    }
    const q = t.solve([m, redraw]);
    close(q.answer, 100 * (redraw ? freshHits / total : same));
    close(q.pitfalls[0][0], 100 * (redraw ? same : freshHits / total));
    close(same * (fromBB / sameHits), 0.25);
    assert.ok(same > freshHits / total && same > 0.25);
    assert.equal(q.proof.rows[0][1][1], "100%");
  }
  close(t.solve([4, 0]).answer, 28.125);
  close(t.solve([4, 1]).answer, 6.25);
});

test("C03-U05 由两组有纹似然比更新赔率，再从后验还原亚组总量", () => {
  const t = get("C03-U05/x-phenocopy");
  for (const [p, f, b] of settings(t)) {
    const q = t.solve([p, f, b]);
    const oddsAgainst = (((100 - p) / p) * b) / f;
    close(q.answer, 100 / (1 + oddsAgainst));
    const total = value(q.proof.rows[2][1][0]);
    close((((total * q.answer) / 100) * 100) / f, 10 * p);
    if (b > 0) close((total * (1 - q.answer / 100) * 100) / b, 10 * (100 - p));
    else assert.equal(q.answer, 100);
    if (f === b) close(q.answer, p);
    else assert.equal(q.answer > p, f > b);
    assert.equal(total, q.guide[0].answer + q.guide[1].answer);
  }
  close(t.solve([40, 75, 10]).answer, 500 / 6);
});

test("C03-U06 沿两代有序拷贝追踪版本，重置来源不改变 A 的传递机会", () => {
  const t = get("C03-U06/x-origin-reset");
  const states = new Set();
  for (const [origin, role, read] of settings(t)) {
    const copies = origin === 0 ? ["A", "a"] : ["a", "A"];
    const children = copies.map((v) => (role === 0 ? [v, "a"] : ["a", v]));
    const current = copies[read],
      seen = children.find((c) => c.includes("A"))[read];
    states.add(current + seen);
    const q = t.solve([origin, role, read]);
    assert.equal(q.check.answer, current === "a" && seen === "A" ? 0 : 1);
    assert.equal(q.proof.rows[0][1][1], current === "A" ? "表达" : "沉默");
    assert.equal(q.proof.rows[1][1][1], seen === "A" ? "表达*" : "沉默*");
    assert.equal(q.proof.rows[1][1][2], "1/2");
    const active = children.filter((c) => c[read] === "A").length;
    assert.equal(q.proof.rows[3][1][2], active ? "1/2*" : "0*");
  }
  assert.equal(states.size, 4);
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

test("C03 穷举本章设置，核对图表、换数、判分精度与分步提示", () => {
  assert.equal(new Set(topics03.map((t) => t.key)).size, topics03.length);
  for (const t of topics03) {
    assert.match(t.key, /^C03-U0[1-6]\/x-[a-z]+(-[a-z]+)*$/);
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
      const shown = JSON.stringify(q, (_, v) => (typeof v === "number" ? "" : v));
      assert.doesNotMatch(shown, /\.\d{10,}/);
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
      assert.ok(Math.abs(((Math.abs(q.answer) * 10 ** digits) % 1) - 0.5) > 1e-7, t.key);
      const wrong = [];
      for (const [v, hint] of q.pitfalls) {
        assert.ok(Number.isFinite(v) && hint.trim());
        assert.ok(Math.abs(q.answer - v) > 2 * q.tolerance, t.key + " " + x);
        assert.ok(wrong.every((p) => Math.abs(v - p) > 2 * q.tolerance));
        wrong.push(v);
      }
    }
    assert.ok(answers.size >= 2, t.key);
    assert.equal(prompts.size, xs.length, t.key);
    if (t.kind === "numeric") assert.ok(prompts.size >= 6, t.key);
  }
});
