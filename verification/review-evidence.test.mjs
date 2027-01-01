import assert from "node:assert/strict";
import test from "node:test";
import { evidenceReview } from "../app/explore-review-evidence.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { verifyFrame } from "./frame.mjs";

const expected = new Map([
  ["C07-U01", 15],
  ["C07-U04", 108],
  ["C08-U02", 91],
  ["C08-U03", 24],
  ["C08-U06", 81],
  ["C09-U03", 120],
  ["C09-U05", 150],
  ["C09-U06", 12],
  ["C10-U06", 294],
  ["C10-U07", 24],
]);
const byUnit = new Map(evidenceReview.map((t) => [t.key.split("/")[0], t]));
const series = (n, f) => Array.from({ length: n }, (_, i) => f(i));
function* cases(unit) {
  const t = byUnit.get(unit);
  const inputs = t.axes.reduce(
    (prev, a) => prev.flatMap((x) => series(axisCount(a), (i) => [...x, axisValue(a, i)])),
    [[]],
  );
  for (const x of inputs) yield [x, t.solve(Object.freeze(x))];
}
const cells = (frame, row = 0) => frame.rows[row][1].map((v) => String(v).replace(/\*$/, ""));
const numbers = (f, row) => cells(f, row).map(Number);
const attempts = (q) => q.guide.map((g) => g.answer);
const values = (f) => f.items.map(([, v]) => v);
const matchNumbers = (s, ns) => {
  const tokens = s.match(/\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  for (const n of ns) assert.ok(tokens.includes(Math.abs(n)), s + " 缺 " + n);
};

test("第 7 至 10 章指定小节各有一项，标识与来源完整", () => {
  assert.equal(evidenceReview.length, expected.size);
  assert.deepEqual([...byUnit.keys()].sort(), [...expected.keys()]);
  assert.equal(new Set(evidenceReview.map((t) => t.title)).size, expected.size);
  for (const t of evidenceReview) {
    assert.equal(t.kind, "numeric");
    assert.match(t.key, /^C\d{2}-U\d{2}\/x-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(t.axes.length === 2 || t.axes.length === 3);
    assert.ok(validSettings(t, defaults(t)));
    assert.ok(t.refs.slides?.length && (t.refs.en?.length || t.refs.zh?.length));
    for (const list of Object.values(t.refs)) {
      assert.equal(new Set(list).size, list.length);
      assert.ok(list.every((i) => Number.isInteger(i) && i > 0));
    }
    for (const text of [t.title, t.intro, t.boundary, t.task, t.metric, ...t.axes.map((a) => a.label)]) {
      assert.ok(text.trim());
      assert.doesNotMatch(text, /[：；;]/);
    }
    for (const a of t.axes) assert.ok(axisCount(a) >= 2 && axisCount(a) <= 31);
  }
});

for (const [unit, total] of expected) {
  test(`${unit} 穷举 ${total} 组，核对题面、步骤图、判分精度与错因`, () => {
    const t = byUnit.get(unit);
    const prompts = new Set(),
      diagrams = new Set();
    const traces = t.axes.map(() => new Set());
    const initial = defaults(t);
    let count = 0;
    for (const [x, q] of cases(unit)) {
      const id = unit + " " + x;
      count++;
      assert.ok(validSettings(t, x), id);
      assert.deepEqual(q, t.solve([...x]), id);
      prompts.add(q.prompt);
      diagrams.add(JSON.stringify(q.figure.items));
      x.forEach((_, i) => {
        if (x.every((v, j) => j === i || v === initial[j])) traces[i].add(q.answer);
      });
      assert.doesNotMatch(JSON.stringify(q), /NaN|Infinity|undefined|\$\{|[；：;]|\[object Object\]/, id);
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.ok(q.steps.length >= 3 && q.steps.length <= 4);
      assert.ok(q.steps.every((s) => s.length > 8));
      for (const f of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(f, id);
      assert.notDeepEqual(q.figure, q.proof);
      assert.deepEqual(q.stepFigures.at(-1), q.proof);
      assert.ok(new Set(q.stepFigures.map((f) => JSON.stringify(f))).size === q.steps.length);
      assert.ok(q.hint && q.unit);
      const digits = q.unit === "%" ? 2 : 0;
      const answer = q.answer.toFixed(digits);
      const ok = (s) => grade({ kind: "number", answer: q.answer, tolerance: q.tolerance }, s);
      assert.ok(ok(answer) && !ok("") && !ok("1/0"), id);
      assert.ok(q.steps.at(-1).includes(answer), id);
      assert.ok(JSON.stringify(q.proof).includes(answer), id);
      for (const step of [-1, 1]) assert.ok(!ok((+answer + step * 10 ** -digits).toFixed(digits)), id);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2);
      for (const g of q.guide) {
        assert.ok(g.ask && g.hint && g.why && g.ask !== q.prompt);
        assert.ok(g.rows.length && new Set(g.rows).size === g.rows.length);
        assert.ok(g.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length));
        assert.equal(g.kind, "number");
        assert.ok(Number.isInteger(g.answer) && g.digits === 0);
        assert.ok(!(g.unit === q.unit && g.answer === q.answer), id);
        assert.ok(checkPoint(g, String(g.answer)) && !checkPoint(g, ""));
        for (const step of [-1, 1]) assert.ok(!checkPoint(g, String(g.answer + step)), id);
      }
      assert.ok(q.pitfalls.length);
      const wrong = new Set();
      for (const [v, hint] of q.pitfalls) {
        assert.ok(hint.length > 8 && Number.isFinite(v));
        const label = v.toFixed(digits);
        assert.ok(!ok(label) && !wrong.has(label), id + " " + label);
        wrong.add(label);
      }
    }
    assert.equal(count, total);
    assert.ok(count >= 12 && count <= 600);
    assert.equal(prompts.size, count);
    assert.equal(diagrams.size, count);
    traces.forEach((s) => assert.ok(s.size > 1, unit + " 默认设置下有无效控件"));
  });
}

test("7.1 枚举大小分支组合，反查两种统计量唯一对应的大支数", () => {
  const extremes = new Set();
  for (const [[p, m], q] of cases("C07-U01")) {
    const possible = [];
    for (let big = 0; big <= 20; big++)
      for (let small = 0; small + big <= 20; small++) {
        if (5 * (big + small) === p && 4 * big + 2 * small === m) possible.push([big, small]);
      }
    assert.equal(possible.length, 1);
    const [[big, small]] = possible;
    assert.equal(q.answer, big);
    assert.deepEqual(attempts(q), [m - 2 * big]);
    assert.deepEqual(values(q.stepFigures[0]), [big + small, 20 - big - small]);
    assert.deepEqual(values(q.stepFigures[1]), [m - 2 * big, m, 2 * big]);
    assert.deepEqual(numbers(q.proof, 0), [small, 2, 2 * small]);
    assert.deepEqual(numbers(q.proof, 1), [big, 4, 4 * big]);
    matchNumbers(q.steps[0], [big + small]);
    matchNumbers(q.steps[1], [m - 2 * big, m, 2 * big]);
    if (!big) extremes.add("全小");
    if (!small) extremes.add("全大");
  }
  assert.equal(extremes.size, 2);
});

test("7.4 逐格沿相反方向走，分别核对绕回、恰好到零和未跨界", () => {
  const endpoints = new Set();
  for (const [[a, b, target], q] of cases("C07-U04")) {
    const forward = [b],
      reverse = [a];
    while (forward.at(-1) < target) {
      forward.push(forward.at(-1) + 1);
      reverse.push(reverse.at(-1) === 0 ? 11 : reverse.at(-1) - 1);
    }
    assert.deepEqual(numbers(q.stepFigures[0], 0), forward);
    assert.deepEqual(numbers(q.proof, 0), forward);
    assert.deepEqual(numbers(q.proof, 1), reverse);
    assert.deepEqual(attempts(q), [forward.length - 1]);
    assert.equal(q.answer, reverse.at(-1));
    assert.ok(q.answer >= 0 && q.answer < 12);
    const provisional = numbers(q.stepFigures[1])[2];
    assert.equal(provisional, reverse.includes(0) && q.answer !== 0 ? q.answer - 12 : q.answer);
    endpoints.add(Math.sign(provisional));
    matchNumbers(q.steps[0], [b, target, forward.length - 1]);
    matchNumbers(q.steps[1], [a, provisional]);
    assert.ok(q.pitfalls.every(([v]) => v >= 0 && v < 12));
  }
  assert.equal(endpoints.size, 3);
});

test("8.2 逐个尝试异型栏的命中数，同型栏共同命中多少都不影响解", () => {
  const directions = new Set();
  for (const [[same, difference], q] of cases("C08-U02")) {
    const discordant = 80 - same;
    const possible = [];
    for (let x = 0; x <= discordant; x++) {
      const y = discordant - x;
      if ([0, same / 2, same].every((both) => x + both - (y + both) === difference)) possible.push([x, y]);
    }
    assert.equal(possible.length, 1);
    const [[rna, coat]] = possible;
    assert.equal(q.answer, rna);
    assert.deepEqual(attempts(q), [discordant]);
    assert.deepEqual(numbers(q.stepFigures[0], 1), [discordant, difference]);
    assert.equal(numbers(q.stepFigures[1], 2)[2], 2 * rna);
    assert.deepEqual(numbers(q.proof), [rna, coat, discordant, difference]);
    matchNumbers(q.steps[0], [same, discordant, difference]);
    matchNumbers(q.steps[1], [2 * rna]);
    matchNumbers(q.steps[2], [rna, coat]);
    assert.equal(Math.sign(rna - coat), Math.sign(difference));
    assert.ok(q.pitfalls.some(([v]) => v === (80 + difference) / 2));
    directions.add(Math.sign(difference));
  }
  assert.equal(directions.size, 3);
});

test("8.6 枚举未复制、均分和同去的母细胞，按两个子细胞分别累计份数", () => {
  const seen = new Set();
  for (const [[m, c, single], q] of cases("C08-U06")) {
    const solutions = [];
    for (let notCopied = 0; notCopied <= m; notCopied++) {
      for (let even = 0; even <= m - notCopied; even++) {
        const together = m - even - notCopied;
        const empty = notCopied + together;
        const one = notCopied + even * 2;
        const two = together;
        if (one === single && one + 2 * two === c && empty + one + two === 2 * m)
          solutions.push([even, together]);
      }
    }
    assert.equal(solutions.length, 1);
    const [[even, together]] = solutions;
    const copied = even + together;
    const correct = (100 * together) / copied;
    const rounded = correct.toFixed(2);
    assert.equal(q.answer, correct);
    assert.deepEqual(attempts(q), [copied, together]);
    assert.deepEqual(values(q.stepFigures[0]), [m + " 份", c + " 份", copied + " 次"]);
    assert.deepEqual(numbers(q.stepFigures[1], 1), [2 * together, 2, together]);
    assert.deepEqual(cells(q.proof), [String(even), String(together), String(copied), rounded + "%"]);
    assert.equal(q.steps[2].includes("≈"), Number(rounded) !== correct);
    matchNumbers(q.steps[0], [c, m, copied]);
    matchNumbers(q.steps[1], [single, together, 2 * together]);
    if (together) assert.ok(q.pitfalls.some(([v]) => v === (100 * together) / (2 * m)));
    seen.add(correct);
  }
  assert.ok(seen.has(0) && seen.has(100));
});

test("9.3 逐份拼出外显子编号，直接比较相邻两段的原编号", () => {
  let withoutOld = false;
  for (const [[n, skip, count], q] of cases("C09-U03")) {
    const ids = series(n, (i) => i + 1);
    const short = ids.filter((v) => v === 1 || v > skip + 1);
    const contacts = (xs) => xs.slice(1).map((v, i) => [xs[i], v]);
    const old = (xs) => contacts(xs).filter(([a, b]) => b - a === 1).length;
    const oldFull = old(ids),
      oldShort = old(short);
    const collection = series(12, (i) => (i < count ? short : ids));
    const result = collection.reduce((t, record) => t + old(record), 0);
    assert.equal(q.answer, result);
    assert.deepEqual(attempts(q), [oldFull, oldShort]);
    assert.deepEqual(numbers(q.stepFigures[0]), [12 - count, n, oldFull, oldFull * (12 - count)]);
    const marked = q.stepFigures[1].rows[1][1].filter((s) => s.endsWith("*")).map((s) => parseInt(s, 10));
    assert.deepEqual(marked, short.slice(0, 2));
    assert.deepEqual(
      cells(q.stepFigures[1], 1)
        .filter((s) => s !== "—")
        .map(Number),
      short,
    );
    assert.deepEqual(numbers(q.proof, 1), [count, oldShort, count * oldShort]);
    assert.equal(numbers(q.proof, 2)[2], result);
    matchNumbers(q.steps[0], [n, 12 - count, oldFull]);
    matchNumbers(q.steps[1], [short.length, oldShort]);
    matchNumbers(q.steps[2], [result, count * oldShort]);
    const all = collection.flatMap(contacts).length;
    assert.ok(q.pitfalls.some(([v]) => v === all));
    if (oldShort === 0) {
      assert.deepEqual(short, [1, n]);
      withoutOld = true;
    }
  }
  assert.ok(withoutOld);
});

test("9.5 把残基分给各条独立的链，逐次统计真正发生的移位", () => {
  const edge = new Set();
  for (const [[n, r, pending], q] of cases("C09-U05")) {
    const lengths = Array(n).fill(0);
    for (let i = 0; i < r; i++) lengths[i % n]++;
    let bonds = 0,
      moves = 0,
      cells = 0;
    for (const [i, length] of lengths.entries()) {
      for (let j = 1; j < length; j++) {
        bonds++;
        if (i < pending && j === length - 1) continue;
        moves++;
        cells += 3;
      }
    }
    assert.equal(q.answer, cells);
    assert.deepEqual(attempts(q), [bonds, moves]);
    assert.deepEqual(values(q.stepFigures[0]), [n, bonds]);
    assert.deepEqual(numbers(q.stepFigures[1]), [bonds, pending, moves]);
    assert.deepEqual(values(q.proof), [bonds + " 次", pending + " 次", moves + " 次", cells + " 格"]);
    assert.ok(q.pitfalls.some(([v]) => v === moves));
    matchNumbers(q.steps[0], [r, n, bonds]);
    matchNumbers(q.steps[1], [pending, moves]);
    matchNumbers(q.steps[2], [moves, cells]);
    if (pending === 0) edge.add("全部已移");
    if (pending === n) edge.add("全在移位前");
  }
  assert.equal(edge.size, 2);
});

test("10.6 逐次展开两条产物的记录，按三项观察反查事件组成", () => {
  const inverse = new Map();
  for (let x = 0; x <= 12; x++)
    for (let y = 0; y <= 13; y++)
      for (let z = 0; z <= 5; z++) {
        // 每对中的两位分别表示侧翼搭配改变和局部转换。
        const pairs = [
          ...series(x, () => [
            [1, 0],
            [1, 0],
          ]),
          ...series(y, () => [
            [0, 1],
            [0, 0],
          ]),
          ...series(z, () => [
            [1, 1],
            [1, 0],
          ]),
        ];
        const records = pairs.flat();
        const tally = (predicate) => records.filter(([a, b]) => predicate(a, b)).length;
        const key = [tally((a) => a), tally((_, b) => b), tally((a, b) => a && b)].join();
        assert.ok(!inverse.has(key));
        inverse.set(key, { x, y, z, events: pairs.length, changed: tally((a, b) => a || b) });
      }
  const common = new Set();
  for (const [[f, l, b], q] of cases("C10-U06")) {
    const { x, y, z, events, changed } = inverse.get([f, l, b].join());
    assert.equal(q.answer, events);
    assert.deepEqual(values(q.figure), [f, l, b]);
    assert.deepEqual(attempts(q), [x + z, y]);
    assert.deepEqual(numbers(q.stepFigures[0]), [f, 2, x + z]);
    assert.deepEqual(numbers(q.stepFigures[1]), [l, z, y]);
    assert.deepEqual(numbers(q.proof), [x, z, y, events]);
    matchNumbers(q.steps[0], [f, x + z]);
    matchNumbers(q.steps[1], [l, z, y]);
    matchNumbers(q.steps[2], [x, y, events]);
    assert.ok(q.pitfalls.some(([v]) => v === changed));
    assert.ok(q.pitfalls.some(([v]) => v === (z ? events + z : x)));
    common.add(z);
  }
  assert.ok(common.has(0) && common.has(5));
});

test("10.7 枚举十二步的全部受阻集合，从每个状态出发检查终点", () => {
  const byObservations = new Map();
  const states = series(13, (i) => i);
  for (let mask = 0; mask < 2 ** 12; mask++) {
    const blocks = states.slice(1).filter((step) => mask & (1 << (step - 1)));
    if (blocks.length !== 3 && blocks.length !== 4) continue;
    const stop = (from) => {
      let i = from;
      while (i < 12 && !blocks.includes(i + 1)) i++;
      return i;
    };
    const key = [stop(0), states.find((i) => stop(i) === 12), blocks.length].join();
    if (!byObservations.has(key)) byObservations.set(key, []);
    byObservations.get(key).push(blocks);
  }
  const extremes = new Set();
  for (const [[start, end, n], q] of cases("C10-U07")) {
    const sets = byObservations.get([start, end, n].join());
    assert.equal(q.answer, sets.length);
    const fixed = sets[0].filter((i) => sets.every((s) => s.includes(i)));
    const choices = new Set(sets.flat().filter((i) => !fixed.includes(i)));
    const need = sets[0].filter((i) => !fixed.includes(i)).length;
    assert.deepEqual(fixed, [start + 1, end]);
    assert.deepEqual(attempts(q), [choices.size + fixed.length, need]);
    assert.deepEqual(numbers(q.stepFigures[0], 0), [start, fixed[0]]);
    assert.deepEqual(numbers(q.stepFigures[0], 1), [end, fixed[1]]);
    assert.deepEqual(numbers(q.stepFigures[1]), states.slice(1));
    const marks = q.stepFigures[1].rows[1][1];
    assert.equal(marks[fixed[0] - 1], "首");
    assert.equal(marks[fixed[1] - 1], "末");
    assert.deepEqual(
      states.slice(1).filter((i) => marks[i - 1] === "选*"),
      [...choices].sort((a, b) => a - b),
    );
    assert.deepEqual(numbers(q.proof), [choices.size, need, sets.length]);
    matchNumbers(q.steps[0], [start, ...fixed]);
    matchNumbers(q.steps[1], [choices.size, n, need]);
    matchNumbers(q.steps[2], [sets.length]);
    if (need === 2) assert.ok(q.pitfalls.some(([v]) => v === sets.length * 2));
    if (start === 0 && end === 12) extremes.add(sets.length);
  }
  assert.deepEqual(extremes, new Set([10, 45]));
});

test("每个演示任务都能用控件复现，趋势与中间量相符", () => {
  const line = (unit, index, x = defaults(byUnit.get(unit))) => {
    const topic = byUnit.get(unit);
    assert.ok(validSettings(topic, x));
    return trace(topic, x, index).map((p) => p.result);
  };
  const decreasing = (ys) => ys.slice(1).every((y, i) => y < ys[i]);
  const branches = line("C07-U01", 0);
  assert.ok(decreasing(branches));
  assert.equal(branches.at(-1), 0);

  // 无论乙图怎样设定，只移动甲图参照点就能到达零点并再退一格。
  for (const [x] of cases("C07-U04")) {
    if (x[0] !== 0) continue;
    const ring = line("C07-U04", 0, x);
    const zero = ring.indexOf(0);
    assert.equal(new Set(ring).size, 12);
    assert.equal(ring[zero - 1], 11);
    assert.equal(ring[zero + 1], 1);
  }
  const matches = line("C08-U02", 1);
  for (const [i, rna] of matches.entries()) {
    assert.equal(rna + matches.at(-1 - i), 2 * matches[Math.floor(matches.length / 2)]);
  }
  const copy = byUnit.get("C08-U06");
  const copied = attempts(copy.solve(defaults(copy)))[0];
  const partitions = trace(copy, defaults(copy), 2);
  assert.ok(decreasing(partitions.map((p) => p.result)));
  const counts = partitions.map((p) => attempts(copy.solve([...defaults(copy).slice(0, 2), p.value])));
  assert.ok(counts.every(([total]) => total === copied));
  assert.ok(decreasing(counts.map(([, sameSide]) => sameSide)));

  const short = line("C09-U03", 2, [5, 3, 1]);
  assert.ok(short.slice(1).every((v, i) => short[i] - v === 4));
  const shifts = line("C09-U05", 2);
  assert.ok(shifts.slice(1).every((v, i) => shifts[i] - v === 3));
  const events = line("C10-U06", 2);
  assert.ok(events.slice(1).every((v, i) => events[i] - v === 1));
  for (const [x] of cases("C10-U07")) {
    if (x[2] !== 3) continue;
    const [three, four] = line("C10-U07", 2, x);
    assert.ok(four > three);
  }
});

test("9.6 按两页条件分别清点，检验已知哪种写法不影响剩余候选数", () => {
  // 逐格累计落入两页、单页或都不符合的份数，不用幂公式复算。
  function tally(slots, lastKnown = false) {
    const bins = [0, 0, 0, 0];
    function count(i, mask) {
      if (i === slots.length) {
        bins[mask]++;
        return;
      }
      const [ways, page] = slots[i];
      for (let j = 0; j < ways; j++) {
        const fits = j === (lastKnown ? ways - 1 : 0);
        count(i + 1, fits ? mask : mask & ~page);
      }
    }
    count(0, 3);
    return {
      left: bins[1] + bins[3],
      right: bins[2] + bins[3],
      both: bins[3],
      onlyLeft: bins[1],
      onlyRight: bins[2],
    };
  }
  const results = new Set();
  const extremes = new Set();
  for (const [[a, b, k], q] of cases("C09-U06")) {
    const alpha = series(a, (i) => [2, i < k ? 1 : 0]);
    const beta = series(b, (i) => [3, i < k ? 2 : 0]);
    const slots = [...alpha, ...beta];
    const total = tally(slots),
      first = tally(alpha),
      second = tally(beta);
    assert.deepEqual(tally(slots, true), total);
    const { left, right, both, onlyLeft, onlyRight } = total;
    assert.ok(left > right && right > 1);
    assert.equal(q.answer, onlyLeft - onlyRight);
    assert.deepEqual(attempts(q), [left, right]);
    assert.deepEqual(
      q.guide.map((g) => g.rows),
      [
        [0, 1, 2],
        [0, 1, 3],
      ],
    );
    assert.deepEqual(
      values(q.figure).map((s) => s.match(/\d+/g).map(Number)),
      [[a, 2], [b, 3], [k], [k]],
    );
    assert.deepEqual(q.prompt.match(/\d+/g).map(Number), [a, b, 2, 3, k, k]);
    for (const [i, step] of q.stepFigures.slice(0, 2).entries()) {
      assert.equal(step.rows.length, i + 2);
      assert.equal(step.rows[0][1].length, a + b);
      for (const page of i === 0 ? [1] : [1, 2]) {
        const row = step.rows[page][1];
        assert.equal(row.filter((s) => s.endsWith("*")).length, k);
        assert.deepEqual(
          row,
          slots.map(([ways, known]) => (page === known ? "1*" : String(ways))),
        );
      }
    }
    assert.deepEqual(numbers(q.proof, 0), [first.left, second.left, left]);
    assert.deepEqual(numbers(q.proof, 1), [first.right, second.right, right]);
    assert.equal(numbers(q.proof, 2)[2], q.answer);
    matchNumbers(q.guide[0].why, [first.left, second.left, left]);
    matchNumbers(q.guide[1].why, [first.right, second.right, right]);
    matchNumbers(q.steps[0], [a, k, a - k, left]);
    matchNumbers(q.steps[1], [b, k, b - k, right]);
    matchNumbers(q.steps[2], [left, right, q.answer]);
    assert.deepEqual(new Set(q.pitfalls.map(([v]) => v)), new Set([0, both, left + right]));
    assert.ok(q.answer > both && q.answer < right + left);
    if (a === k) assert.equal(first.left, 1);
    if (b === k) assert.equal(second.right, 1);
    if (a === k && b === k) assert.equal(both, 1);
    if (a === 3 && b === 3) extremes.add(q.answer);
    results.add(q.answer);
  }
  assert.equal(results.size, expected.get("C09-U06"));
  const traceResults = trace(byUnit.get("C09-U06"), [3, 3, 2], 2).map((p) => p.result);
  assert.deepEqual(new Set(traceResults), extremes);
  assert.ok(traceResults[0] > traceResults[1]);
});

test("8.3 把两张反向编号的纸带逐列对齐，独立读出对应区间的两个端点", () => {
  const unit = "C08-U03",
    topic = byUnit.get(unit);
  assert.equal(topic.key, unit + "/x-opposite-index");
  assert.ok(topic.formula?.trim());
  const edges = new Set(),
    answers = new Set();
  for (const [[n, start, width], q] of cases(unit)) {
    // 先摆出两条编号纸带，再从指定起点取连续列，不用同列编号和求答案。
    const upper = series(n, (i) => i + 1),
      lower = [...upper].reverse();
    const from = upper.indexOf(start);
    const top = upper.slice(from, from + width),
      bottom = lower.slice(from, from + width);
    const high = Math.max(...bottom),
      low = Math.min(...bottom);
    assert.equal(top.length, width);
    assert.equal(bottom.length, width);
    assert.ok(width > 1 && low < high && low >= 1 && high <= n);
    assert.equal(q.unit, "号");
    assert.equal(q.tolerance, 0);
    assert.equal(q.answer, low);
    assert.ok(![top[0], top.at(-1)].includes(q.answer));
    assert.deepEqual(attempts(q), [top.at(-1), high]);
    assert.deepEqual(
      q.guide.map((g) => g.unit),
      ["号", "号"],
    );
    assert.deepEqual(
      q.guide.map((g) => g.rows),
      [
        [1, 3],
        [0, 1, 2, 3],
      ],
    );
    assert.deepEqual(q.prompt.match(/\d+/g).map(Number), [n, 1, n, start, width]);
    assert.deepEqual(
      values(q.figure).map((s) => s.match(/\d+/g).map(Number)),
      [[n], [1, n], [n, 1], [start, width]],
    );
    const [counting, aligned, proof] = q.stepFigures;
    const marked = (frame, row) =>
      frame.rows[row][1].filter((v) => v.endsWith("*")).map((v) => parseInt(v, 10));
    assert.deepEqual(numbers(counting), upper);
    assert.deepEqual(marked(counting, 0), top);
    assert.deepEqual(
      cells(counting, 1),
      upper.map((v) => (top.includes(v) ? String(top.indexOf(v) + 1) : "—")),
    );
    const sums = new Set(upper.map((v, i) => v + lower[i]));
    assert.equal(sums.size, 1);
    const [sum] = sums;
    assert.deepEqual(numbers(aligned), [upper.at(-1), lower.at(-1), sum]);
    assert.deepEqual(numbers(aligned, 1), [top[0], bottom[0], sum]);
    assert.deepEqual(numbers(proof, 0), upper);
    assert.deepEqual(numbers(proof, 1), lower);
    assert.deepEqual(marked(proof, 0), top);
    assert.deepEqual(marked(proof, 1), bottom);
    assert.deepEqual(
      lower.filter((v) => v >= low && v <= high),
      bottom,
    );
    matchNumbers(q.guide[0].why, [width, width - 1, top.at(-1)]);
    matchNumbers(q.guide[1].why, [from, high]);
    matchNumbers(q.steps[0], [start, width, width - 1, top.at(-1)]);
    matchNumbers(q.steps[1], [sum, start, high]);
    matchNumbers(q.steps[2], [low, high, width, top.at(-1)]);
    assert.deepEqual(
      new Set(q.pitfalls.map(([v]) => v)),
      new Set([bottom[0], bottom.at(-1) - 1, bottom.at(-1) + 1]),
    );
    answers.add(low);
    if (high === n) edges.add("左端");
    if (low === 1) edges.add("右端");
    if (low > 1 && high < n) edges.add("内部");
    if (top.includes(n / 2) && top.includes(n / 2 + 1)) edges.add("跨中线");
    // 按演示任务扩大上带圈选区。下带最大编号固定，最小编号减小两格。
    if (width === 3) {
      const larger = topic.solve([n, start, 5]);
      assert.equal(attempts(larger)[1], high);
      assert.equal(larger.answer, low - 2);
    }
  }
  assert.equal(edges.size, 4);
  assert.equal(Math.min(...answers), 1);
  assert.equal(Math.max(...answers), 10);
});
