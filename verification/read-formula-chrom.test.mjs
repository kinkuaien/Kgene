import assert from "node:assert/strict";
import { test } from "node:test";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { chromFormulas } from "../labs/read-formula-chrom.ts";

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const close = (actual, wanted, id) =>
  assert.ok(Math.abs(actual - wanted) < 1e-9, `${id}　${actual} ≠ ${wanted}`);
const keys = [
  "C04-U01/0",
  "C04-U04/1",
  "C04-U05/1",
  "C04-U06/0",
  "C05-U01/2",
  "C05-U03/1",
  "C05-U04/3",
  "C05-U05/0",
  "C05-U05/1",
];
const settings = (t) =>
  t.axes.reduce(
    (xs, a) => xs.flatMap((x) => Array.from({ length: axisCount(a) }, (_, i) => [...x, axisValue(a, i)])),
    [[]],
  );

test("九段公式各有一幅独立的图，标题与初始条件有效", () => {
  assert.deepEqual(Object.keys(chromFormulas).sort(), keys);
  const titles = new Set();
  for (const t of Object.values(chromFormulas)) {
    assert.match(t.title, /？$/);
    assert(!titles.has(t.title));
    titles.add(t.title);
    assert([1, 2].includes(t.axes.length));
    assert.ok(validSettings(t, defaults(t)));
    for (const a of t.axes) {
      assert(a.label.trim() && axisCount(a) > 1);
      if ("labels" in a) {
        assert(a.labels.length <= 4);
        assert.equal(new Set(a.labels).size, a.labels.length);
        assert(a.labels.every((s) => s.length > 0 && s.length <= 7));
      } else {
        assert([a.min, a.max, a.step].every(Number.isInteger));
        assert(a.step > 0 && (a.max - a.min) % a.step === 0);
      }
    }
  }
});

function each(key, kind, num, check) {
  const t = chromFormulas[key];
  test(`${key}　${t.title}　${num} 组`, () => {
    const drawings = new Set(),
      cases = settings(t);
    assert.equal(cases.length, num);
    for (const x of cases) {
      const id = key + " " + x.join(",");
      assert.ok(validSettings(t, x), id);
      const input = Object.freeze([...x]);
      const observation = t.show(input);
      assert.deepEqual(input, x, id);
      assert.deepEqual(t.show([...x]), observation, id);
      const { graphic: g, why, outcome } = observation;
      assert.equal(g.kind, kind, id);
      assert(g.title.trim() && g.title !== t.title && why.trim() && outcome.trim(), id);
      JSON.stringify(observation, (_, v) => {
        if (typeof v === "number") assert(Number.isFinite(v), id);
        if (typeof v === "string") assert.doesNotMatch(v, /NaN|undefined|Infinity|[;；:：]|\\u0000/, id);
        return v;
      });
      const { title, ...body } = g;
      const drawing = JSON.stringify(body);
      assert(!drawings.has(drawing), id + " 图中内容没有变化");
      drawings.add(drawing);
      if (g.groups) {
        assert(g.groups.length >= 2 && g.groups.length <= 8 && new Set(g.groups).size === g.groups.length, id);
        for (const [label, vs] of g.rows) {
          assert(label.trim() && vs.length > 0 && vs.every((v) => Number.isSafeInteger(v) && v >= 0), id);
          if (kind === "dots") assert(vs.length === g.groups.length && sum(vs) <= 60, id);
          else assert(vs.length <= 12 && vs.every((v) => v < g.groups.length), id);
        }
      }
      if (kind === "plot") {
        assert(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at], id);
        assert(
          g.lines.every(([s, vs]) => s && vs.length === g.labels.length),
          id,
        );
      }
      if (kind === "ribbon") {
        for (const [, pieces] of g.rows)
          for (const [name, width, tone] of pieces) {
            assert(width > 0 && Number.isSafeInteger(tone) && tone >= 0 && tone <= 6, id);
            assert.equal(tone === 6, name === "", id);
          }
      }
      check(x, g, outcome, why, id);
    }
  });
}

each("C04-U01/0", "bars", 6, ([n], g, outcome, why, id) => {
  // 逐株更新分布，格数由两方配子配对得到。
  const gametes = ["AB", "Ab", "aB", "ab"];
  const pairs = gametes.flatMap((a) => gametes.map((b) => a + b));
  const p = pairs.filter((s) => s.toLowerCase() === s).length / pairs.length;
  let dist = [1];
  for (let j = 0; j < n; j++) {
    dist = Array.from({ length: j + 2 }, (_, k) => (dist[k] ?? 0) * (1 - p) + (dist[k - 1] ?? 0) * p);
  }
  const expected = [...dist.slice(0, 5), sum(dist.slice(5))];
  assert.deepEqual(g.focus, [0], id);
  assert.equal(g.unit, "%", id);
  assert.equal(g.items.length, expected.length, id);
  g.items.forEach(([, v], k) => assert(v >= 0 && Math.abs(v - 100 * expected[k]) <= 0.005, id));
  assert.match(g.items.at(-1)[0], /至少 5/, id);
  const mean = sum(dist.map((v, i) => i * v));
  close(Number(outcome.match(/期望 ([\d.]+)/)[1]), mean, id);
  assert.ok(outcome.includes(g.items[0][1] + "%"), id);
  assert.ok(why.includes("1/16"), id);
});

each("C04-U04/1", "ribbon", 4, ([pair], g, outcome, why, id) => {
  const cards = [
    ["XO", "XY"],
    ["XY", "XX"],
    ["XY", "XXY"],
    ["XX", "XXY"],
  ][pair];
  const sets = sum(g.rows[0][1].map((piece) => piece[1]));
  assert.equal(sets, 2, id);
  const types = { XO: [1, 0, "雄"], XY: [1, 1, "雄"], XX: [2, 0, "雌"], XXY: [2, 1, "雌"] };
  for (const [j, card] of cards.entries()) {
    const [x, y, sex] = types[card];
    const [name, strip] = g.rows[j + 1];
    assert.ok(name.startsWith(card), id);
    assert.equal(sum(strip.map((piece) => piece[1])), x + y, id);
    assert.equal(strip.filter(([s, , , on]) => s === "X" && on).length, x, id);
    assert.equal(strip.filter(([s, , , on]) => s === "Y" && !on).length, y, id);
    assert.ok(outcome.includes(card + " 的指数为 " + x / sets + "（" + sex + "）"), id);
  }
  if (pair === 0) assert.match(why, /不育/, id);
});

each("C04-U05/1", "lineage", 14, ([m, only], g, outcome, why, id) => {
  const records = Array.from({ length: 16 }, (_, i) => (i >= m ? "雌" : i % 2 ? "红雄" : "白雄"));
  const scope = records.filter((v) => !only || v !== "雌");
  const white = scope.filter((v) => v === "白雄").length;
  const counts = g.nodes.map(([label]) => Number(label.split(" ")[1]));
  const depths = [];
  assert.equal(counts[0], scope.length, id);
  for (const [j, [, p]] of g.nodes.entries()) {
    assert(j === 0 ? p === -1 : p >= 0 && p < j, id);
    depths.push(j === 0 ? 1 : depths[p] + 1);
    const children = counts.filter((_, k) => g.nodes[k][1] === j);
    if (children.length) assert.equal(sum(children), counts[j], id);
  }
  assert(Math.max(...depths) <= 4, id);
  const hits = g.nodes.filter(([, , , marked]) => marked);
  assert.equal(hits.length, 1, id);
  assert.equal(hits[0][0], "白眼 " + white, id);
  assert.match(g.nodes[hits[0][1]][0], /^雄/, id);
  assert.ok(
    outcome.includes(white + "/" + scope.length) && outcome.includes((100 * white) / scope.length + "%"),
    id,
  );
});

each("C04-U06/0", "dots", 4, ([mode], g, outcome, why, id) => {
  const copies = [
    [3, 3],
    [2, 2, 2],
    [3, 2, 1],
    [1, 1, 1, 1, 1, 1],
  ][mode];
  const barr = copies.map((x) => Array.from({ length: x }).slice(1).length);
  assert.deepEqual(
    g.rows.map(([, v]) => sum(v)),
    copies,
    id,
  );
  assert.deepEqual(
    g.rows.map(([, v]) => v[1]),
    barr,
    id,
  );
  assert(
    g.rows.every(([, v]) => v[0] === 1),
    id,
  );
  assert.ok(outcome.includes(sum(barr) + " 个巴氏小体"), id);
  assert.equal(sum(barr) === 0, mode === 3, id);
});

each("C05-U01/2", "dots", 22, ([rate, byAllele], g, outcome, why, id) => {
  const gametes = g.rows.map(([, counts]) => counts.flatMap((v, k) => Array(v).fill(g.groups[k])));
  const all = gametes.flat(),
    qty = (s) => all.filter((label) => label === s).length;
  assert.equal(all.length, 40, id);
  assert.equal(qty("AB"), qty("ab"), id);
  assert.equal(qty("Ab"), qty("aB"), id);
  assert.equal(((qty("Ab") + qty("aB")) / all.length) * 100, rate, id);
  for (const letter of "AaBb") assert.equal(all.filter((s) => s.includes(letter)).length, 20, id);
  for (const [i, row] of gametes.entries())
    for (const label of row) {
      assert.equal(byAllele ? label.startsWith("A") : label === "AB" || label === "ab", i === 0, id);
    }
  assert.ok(outcome.includes(qty("AB") * 2.5 + "%") && outcome.includes(qty("aB") * 2.5 + "%"), id);
  if (rate === 0) assert.equal(qty("aB"), 0, id);
  if (rate === 50) assert.equal(qty("AB"), qty("Ab"), id);
});

each("C05-U03/1", "plot", 39, ([sample, a], g, outcome, why, id) => {
  const parents = [34, 44, 74][sample],
    n = 2 * parents + 12;
  const [[, correct], [, doubled]] = g.lines;
  assert.equal(g.at, a, id);
  assert.equal(g.labels.length, 13, id);
  for (const [j, label] of g.labels.entries()) {
    const [r1, r2] = label.split("＋").map(Number);
    assert.deepEqual([r1, r2], [j, 12 - j], id);
    close(correct[j], (100 * (r1 + r2)) / n, id);
    // 把多的一类替换为少的一类，漏掉的正是二者之差。
    close(correct[j] - doubled[j], (100 * Math.abs(r1 - r2)) / n, id);
    assert.equal(correct[j] === doubled[j], j === 6, id);
  }
  assert.equal(doubled[0], 0, id);
  assert.equal(doubled[12], 0, id);
  assert.ok(why.includes(parents + " 个") && outcome.includes(correct[a] + " cM"), id);
  if (a !== 6) assert.ok(outcome.includes(correct[a] - doubled[a] + " cM"), id);
});

each("C05-U04/3", "ribbon", 12, ([sl, d], g, outcome, why, id) => {
  // 将三条带按宽度展开，逐个后代判断是否在左段、右段或两段中都计入。
  const [all, left, right] = g.rows.map(([, pieces]) =>
    pieces.flatMap(([label, w, tone, hit]) => Array(w).fill(tone === 6 ? "" : hit ? "双" : label[0])),
  );
  for (const row of [all, left, right]) assert.equal(row.length, 50, id);
  let doubles = 0,
    events = 0;
  for (let j = 0; j < 50; j++) {
    const l = left[j],
      r = right[j];
    if (l && r) doubles++;
    events += Number(!!l) + Number(!!r);
    assert.equal(all[j], l && r ? "双" : l ? "左" : r ? "右" : "亲", id);
    if (l) assert.equal(l, all[j], id);
    if (r) assert.equal(r, all[j], id);
  }
  assert.equal(doubles, d, id);
  assert.equal(all.filter((c) => c === "左").length, sl, id);
  assert.equal(all.filter((c) => c === "右").length, 6, id);
  assert.equal(events, sl + 6 + 2 * d, id);
  assert.ok(
    outcome.includes(left.filter(Boolean).length + "/50") &&
      outcome.includes(right.filter(Boolean).length + "/50"),
    id,
  );
  assert.ok(outcome.includes((100 * events) / 50 + " cM"), id);
});

each("C05-U05/0", "field", 12, ([l, r], g, outcome, why, id) => {
  const cells = g.rows.flatMap(([, row]) => row);
  assert.equal(cells.length, 50, id);
  const left = cells.filter((v) => v === 1 || v === 3).length;
  const right = cells.filter((v) => v === 2 || v === 3).length;
  const both = cells.filter((v) => v === 3).length;
  assert.equal((100 * left) / cells.length, l, id);
  assert.equal((100 * right) / cells.length, r, id);
  assert.equal(both * cells.length, left * right, id);
  const marked = [];
  for (const [i, [, row]] of g.rows.entries()) {
    assert.equal(row.length, 10, id);
    assert.equal(row.filter((v) => v >= 2).length * 10, r, id);
    row.forEach((v, j) => {
      if (v === 3) marked.push([i, j]);
    });
  }
  assert.deepEqual(g.focus, marked, id);
  const expected = (25 * l * r) / 10000;
  assert.ok(outcome.includes(both + "/50") && outcome.includes(expected + " 个"), id);
  if (l === 0) assert.equal(g.focus.length, 0, id);
});

each("C05-U05/1", "plot", 54, ([d, n], g, outcome, why, id) => {
  const [[, c], [, interference]] = g.lines;
  assert.equal(g.reference, 1, id);
  assert.equal(g.labels[g.at], n + " 个", id);
  assert.equal(g.labels.length, 9, id);
  for (const [j, label] of g.labels.entries()) {
    const total = Number.parseInt(label),
      only = total / 5 - d;
    const neither = total - 2 * only - d;
    assert(
      [d, only, neither].every((v) => Number.isInteger(v) && v >= 0),
      id,
    );
    // 给定左段已重组时，右段重组的条件概率相对其边际概率的倍数。
    const ratio = d / (only + d) / ((only + d) / total);
    close(c[j], ratio, id);
    close(interference[j] + c[j], 1, id);
    if (j) assert(c[j] < c[j - 1] && interference[j] > interference[j - 1], id);
  }
  assert(interference[0] < 0 && interference.at(-1) > 0, id);
  assert.equal(interference.filter((v) => v === 0).length, 1, id);
  const numbers = outcome.match(/-?\d+(?:\.\d+)?/g).map(Number);
  assert.equal(numbers[0], n / 25, id);
  close(numbers[1], Number(c[g.at].toFixed(3)), id);
  close(numbers[2], Number(interference[g.at].toFixed(3)), id);
  assert.equal(why.includes("干涉为零"), n === 25 * d, id);
});
