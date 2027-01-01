import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { inheritFormulas as figures } from "../labs/read-formula-inherit.ts";

const keys = [
  "C01-U01/2",
  "C02-U03/1",
  "C02-U05/0",
  "C02-U05/2",
  "C02-U05/4",
  "C02-U06/0",
  "C02-U06/1",
  "C02-U06/2",
  "C02-U07/4",
  "C02-U08/3",
];
const seq = (n) => Array.from({ length: n }, (_, i) => i);
const add = (xs) => xs.reduce((a, b) => a + b, 0);
const near = (a, b, margin = 1e-10) => assert.ok(Math.abs(a - b) <= margin, `${a} 与 ${b} 不符`);
const content = (g) => g.rows.map(([, row]) => row);
const options = (a) =>
  "labels" in a ? seq(a.labels.length) : seq(1 + (a.max - a.min) / a.step).map((i) => a.min + a.step * i);
const domain = (m) =>
  m.axes.reduce((states, axis) => states.flatMap((row) => options(axis).map((v) => row.concat(v))), [[]]);
const cases = (key) => domain(figures[key]).map((values) => [values, figures[key].show(values)]);
const products = (a, b) => [...a].flatMap((x) => [...b].map((y) => x + y));
const routes = products("Aa", "Aa");
const ordered = (s) => [...s].sort().join("");

test("十个键精确落在有公式的正文段，控件全组合可重复，标题以外的图形逐项变化", () => {
  assert.deepEqual(Object.keys(figures).sort(), keys.slice().sort());
  const titles = new Set(),
    pictures = new Set(),
    chapters = new Map();
  let total = 0;
  for (const key of keys) {
    const [unit, p] = key.split("/");
    const [ch, u] = unit.split("-U");
    if (!chapters.has(ch))
      chapters.set(ch, JSON.parse(readFileSync(new URL(`../course/${ch}.json`, import.meta.url), "utf8")));
    assert.ok(chapters.get(ch)[Number(u) - 1].blocks[Number(p)].formula?.length, key);
    const model = figures[key];
    assert.match(model.title, /？$/);
    titles.add(model.title);
    assert.ok(model.axes.length === 1 || model.axes.length === 2);
    for (const a of model.axes) {
      assert.ok(a.label && options(a).includes(a.start));
      if ("labels" in a) {
        assert.ok(a.labels.length >= 2 && a.labels.length <= 4);
        assert.equal(new Set(a.labels).size, a.labels.length);
        assert.ok(a.labels.every((s) => s.length > 0 && [...s].length <= 7));
      } else {
        assert.ok([a.min, a.max, a.step].every(Number.isSafeInteger));
        assert.ok(a.min < a.max && a.step > 0 && (a.max - a.min) % a.step === 0);
      }
    }
    const shapes = new Set();
    const settings = domain(model);
    total += settings.length;
    for (const values of settings) {
      const arg = Object.freeze(values.slice());
      const result = model.show(arg);
      assert.deepEqual(result, model.show(values.slice()));
      assert.deepEqual(arg, values);
      const { graphic, outcome, why } = result;
      assert.ok(outcome && why && graphic.title);
      pictures.add(graphic.title);
      JSON.stringify(result, (_, x) => {
        if (typeof x === "number") assert.ok(Number.isFinite(x), key);
        if (typeof x === "string")
          assert.doesNotMatch(x, /NaN|Infinity|undefined|\$\{|[；;：:]|\d+\.\d{10,}/, key);
        return x;
      });
      const { title, ...drawing } = graphic;
      shapes.add(JSON.stringify(drawing));
      if (graphic.kind === "ribbon")
        for (const row of content(graphic)) {
          for (const [s, span, tone] of row) {
            assert.ok(span > 0 && Number.isInteger(tone) && tone >= 0 && tone <= 6);
            assert.ok(s.length <= 7 && (s.length || tone === 6));
          }
        }
      if (["field", "dots"].includes(graphic.kind)) {
        const k = graphic.groups.length;
        assert.ok(k >= 2 && k <= 8 && new Set(graphic.groups).size === k);
        for (const row of content(graphic)) {
          assert.ok(row.every((x) => Number.isSafeInteger(x) && x >= 0));
          if (graphic.kind === "dots") assert.ok(row.length === k && add(row) <= 60);
          else assert.ok(row.length <= 12 && row.every((x) => x < k));
        }
      }
    }
    assert.equal(shapes.size, settings.length, key);
  }
  assert.equal(total, 95);
  assert.equal(titles.size, keys.length);
  assert.equal(pictures.size, keys.length);
});

test("1.1 逐一筛选四种传递记录，包含白花不可能、必然及双亲均未知", () => {
  const fractions = new Set();
  for (const [[m, f], { graphic: g, outcome }] of cases("C01-U01/2")) {
    const allowed = ["Aa", "A", "a"];
    const possible = products(allowed[m], allowed[f]);
    const white = possible.filter((s) => s === "aa").length;
    fractions.add(white / possible.length);
    const [mother, father, colors] = content(g);
    for (const row of [mother, father, colors])
      assert.deepEqual(
        row.map((v) => v[1]),
        [1, 1, 1, 1],
      );
    assert.deepEqual(
      mother.map((v, i) => v[0] + father[i][0]),
      routes,
    );
    assert.deepEqual(
      colors.map((v) => v[0]),
      routes.map((s) => (!possible.includes(s) ? "" : s.includes("A") ? "紫" : "白")),
    );
    assert.equal(colors.filter((v) => v[2] === 6).length, 4 - possible.length);
    assert.ok(outcome.includes(white + "/" + possible.length));
  }
  assert.deepEqual(fractions, new Set([0, 1 / 4, 1 / 2, 1]));
});

test("2.3 从每个末枝回看两种配子的来源，分别核对基因型和显性表型", () => {
  for (const [[choice], { graphic: g, outcome }] of cases("C02-U03/1")) {
    const paths = [],
      marked = [];
    g.nodes.forEach(([label, parent, tone, hit], i) => {
      assert.ok(label && label.length <= 6);
      assert.ok(i === 0 ? parent === -1 : parent >= 0 && parent < i);
      if (g.nodes.some(([, p]) => p === i)) return;
      assert.equal(g.nodes[parent][1], 0);
      const pair = g.nodes[parent][0].at(-1) + label[1];
      paths.push(pair);
      assert.equal(label.split("·")[1], ordered(pair));
      if (hit) marked.push(pair);
    });
    assert.deepEqual(paths, routes);
    const desired = routes.filter((s) =>
      choice === 3 ? s.includes("A") : ordered(s) === ["AA", "Aa", "aa"][choice],
    );
    assert.deepEqual(marked, desired);
    assert.ok(outcome.includes(desired.length + "/4"));
  }
});

test("2.5 对每一列做集合运算，覆盖互斥、独立和重叠但不独立", () => {
  for (const [[mode, both], { graphic: g, outcome }] of cases("C02-U05/0")) {
    const [u, v] = [
      [["AA"], ["Aa", "aA"]],
      [
        ["AA", "Aa"],
        ["Aa", "aa"],
      ],
      [
        ["AA", "Aa", "aA"],
        ["Aa", "aA", "aa"],
      ],
    ][mode];
    const target = both ? u.filter((s) => v.includes(s)) : [...new Set([...u, ...v])];
    const flags = (group) => routes.map((s) => Number(group.includes(s)));
    assert.deepEqual(content(g), [flags(u), flags(v), flags(target)]);
    assert.deepEqual(g.focus.map(([r, c]) => (r === 2 ? routes[c] : null)).sort(), target.slice().sort());
    assert.ok(outcome.includes(target.length + "/4"));
    if (both) assert.equal(target.length / u.length === v.length / 4, mode === 1);
    else assert.equal(target.length === u.length + v.length, mode === 0);
  }
});

test("2.5 枚举所有配子对，按末位分段，对照种类数与出现次数", () => {
  for (const [[m], { graphic: g, outcome }] of cases("C02-U05/2")) {
    let gametes = [""];
    for (let i = 0; i < m; i++) gametes = products(gametes, "Aa");
    const zygotes = gametes.flatMap((x) =>
      gametes.map((y) =>
        seq(m)
          .map((j) => ordered(x[j] + y[j]))
          .join(""),
      ),
    );
    const phenotypes = zygotes.map((z) =>
      z
        .match(/../g)
        .map((pair) => (pair.includes("A") ? "显" : "隐"))
        .join(""),
    );
    const widths = (xs, ends) => ends.map((end) => [...new Set(xs)].filter((s) => s.endsWith(end)).length);
    assert.deepEqual(
      content(g).map((r) => r.map((p) => p[1])),
      [widths(gametes, ["A", "a"]), widths(zygotes, ["AA", "Aa", "aa"]), widths(phenotypes, ["显", "隐"])],
    );
    const frequency = (end) => zygotes.filter((x) => x.endsWith(end)).length;
    assert.equal(frequency("Aa"), 2 * frequency("AA"));
    assert.ok(outcome.includes("基因型 " + new Set(zygotes).size + " 种"));
  }
});

test("2.5 逐条枚举首次命中的时点，用全部命中数复算期望", () => {
  for (const [[rate, n], { graphic: g, outcome, why }] of cases("C02-U05/4")) {
    let histories = [""];
    for (let i = 0; i < n; i++) histories = products(histories, rate ? "01" : "0123");
    const first = histories.map((s) => s.indexOf("0"));
    const any = first.filter((i) => i >= 0).length;
    const total = add(histories.map((s) => [...s].filter((c) => c === "0").length));
    assert.equal(g.rows.length, n);
    content(g).forEach((row, i) => {
      const earlier = first.filter((t) => t >= 0 && t < i).length;
      const now = first.filter((t) => t === i).length;
      const remaining = first.filter((t) => t === -1 || t > i).length;
      const weights = [earlier, now, remaining].filter(Boolean).map((x) => x / histories.length);
      assert.deepEqual(
        row.map((p) => p[1]),
        weights,
      );
      assert.equal(row.find((p) => p[3])[1], now / histories.length);
    });
    assert.ok(outcome.includes(any + "/" + histories.length));
    assert.ok(outcome.includes(total / histories.length + " 次"));
    assert.ok(why.includes(histories.length - any + "/" + histories.length));
    if (!rate && n === 4) {
      assert.equal(any, 175);
      assert.equal(total, 256);
    }
  }
});

test("2.6 逐粒分配四份理论权重，检查取整前后的合计和 5 粒界线", () => {
  for (const [[n], { graphic: g, outcome }] of cases("C02-U06/0")) {
    const expected = [0, 0, 0];
    for (let i = 0; i < n; i++)
      for (const route of routes) {
        expected[[...route].filter((a) => a === "a").length] += 0.25;
      }
    const rounded = expected.map((v) => Math.floor(v + 0.5));
    const rows = content(g);
    for (const [i, row] of rows.slice(0, 3).entries()) {
      const [x, y] = row[0].split("/").map(Number);
      assert.equal(x / y, expected[i] / n);
      assert.equal(parseFloat(row[1]), expected[i]);
      assert.equal(row[1].endsWith("*"), expected[i] < 5);
      assert.equal(Number(row[2]), rounded[i]);
    }
    assert.equal(parseFloat(rows[3][1]), n);
    assert.equal(parseFloat(rows[3][2]), add(rounded));
    assert.equal(rows[3][2].endsWith("*"), n !== add(rounded));
    assert.equal(outcome.includes("低于"), n < 20);
    if (n === 19) assert.deepEqual(rows[0], ["1/4", "4.75*", "5"]);
    if (n === 20) assert.deepEqual(rows[0], ["1/4", "5", "5"]);
  }
});

test("2.6 按实测平方除以期望再减总数，复算每一个 χ² 点及正负对称性", () => {
  for (const [[mode, d], { graphic: g, outcome }] of cases("C02-U06/1")) {
    const [a, b] = [
      [40, 40],
      [60, 20],
      [70, 10],
    ][mode];
    assert.equal(g.labels.length, 11);
    assert.equal(Number(g.labels[g.at]), d);
    const [one, two] = g.lines.map(([, ys]) => ys);
    for (const [i, x] of g.labels.map(Number).entries()) {
      const chi = (a + x) ** 2 / a + (b - x) ** 2 / b - 80;
      near(one[i] + two[i], chi);
      near(one[i] * a, two[i] * b);
      near(one[i], one.at(-1 - i));
      near(two[i], two.at(-1 - i));
      assert.ok(one[i] >= 0 && two[i] >= 0);
      if (x === 0) assert.equal(one[i] + two[i], 0);
    }
    assert.ok(outcome.includes(a + d + " 个") && outcome.includes(b - d + " 个"));
    near(parseFloat(outcome.match(/([\d.]+)。$/)[1]), one[g.at] + two[g.at], 0.000051);
  }
});

// 用半径 t 的权重 t^(df−1) exp(−t²/2) 做数值积分。分子分母的归一化常数相消。
function tailByArea(x, df) {
  function area(start) {
    const step = (12 - start) / 6000;
    let mass = 0;
    for (let i = 0; i < 6000; i++) {
      const t = start + (i + 0.5) * step;
      mass += t ** (df - 1) * Math.exp((-t * t) / 2);
    }
    return mass * step;
  }
  return area(Math.sqrt(x)) / area(0);
}

test("2.6 逐个补回空格，固定总数只约束一次，换格不改变右尾面积", () => {
  const observed = new Map();
  for (const [[mode, last], { graphic: g, outcome, why }] of cases("C02-U06/2")) {
    const rows = content(g),
      k = rows.length;
    assert.equal(k, mode + 2);
    const index = last ? k - 1 : 0;
    const free = rows.filter((r) => r[1] === 0);
    assert.equal(free.length, k - 1);
    const missing = 36 - add(free.map((r) => r[0]));
    assert.deepEqual(rows[index], [0, missing]);
    assert.ok(outcome.includes("＝ " + missing + " 个") && outcome.includes("自由度为 " + free.length));
    const values = rows.map(add);
    if (observed.has(k)) assert.deepEqual(values, observed.get(k));
    observed.set(k, values);
    const chi = (add(values.map((v) => v * v)) * k) / 36 - 36;
    near(Number(why.match(/χ²（约 ([\d.]+)/)[1]), chi, 0.00051);
    near(Number(why.match(/([\d.]+)%/)[1]), 100 * tailByArea(chi, k - 1), 0.0051);
  }
});

test("2.7 从两代等权来源筛选未表现的甲，再分别追踪两方传出的版本", () => {
  for (const [[source, partner], { graphic: g, outcome }] of cases("C02-U07/4")) {
    const [p1, p2] = [
      ["AA", "Aa"],
      ["Aa", "Aa"],
      ["Aa", "aa"],
    ][source];
    const candidates = products(p1, p2).filter((s) => s !== "aa");
    const paths = candidates.flatMap((s) => products(s, partner ? "aa" : "Aa").map((child) => ({ s, child })));
    const subsets = [
      paths.filter((r) => r.s.includes("a")),
      paths.filter((r) => r.child[0] === "a"),
      paths.filter((r) => r.child === "aa"),
    ];
    assert.deepEqual(
      content(g),
      subsets.map((xs) => {
        const kept = (24 * xs.length) / paths.length;
        return [kept, 24 - kept];
      }),
    );
    const den = Number(outcome.match(/＝ 1\/(\d+)/)[1]);
    near(1 / den, subsets[2].length / paths.length);
    if (source === 1 && !partner) assert.equal(den, 6);
    if (source === 2) assert.equal(subsets[0].length, paths.length);
    if (partner) assert.equal(subsets[2].length, subsets[1].length);
  }
});

test("2.8 逐一组合两方各八个等权位置，含零概率格和独立分配端点", () => {
  const pools = [
    ["Ab", "Ab", "Ab", "Ab", "aB", "aB", "aB", "aB"],
    ["AB", "Ab", "Ab", "Ab", "aB", "aB", "aB", "ab"],
    ["AB", "AB", "Ab", "Ab", "aB", "aB", "ab", "ab"],
  ];
  for (const [[egg, pollen], { graphic: g, outcome }] of cases("C02-U08/3")) {
    const pairs = products(pools[egg], pools[pollen]);
    assert.equal(pairs.length, 64);
    assert.equal(g.entries.length, 16);
    assert.equal(g.entries.filter((cell) => cell.selected).length, 1);
    for (const [i, cell] of g.entries.entries()) {
      const key = g.rows[Math.floor(i / 4)] + g.cols[i % 4];
      const count = pairs.filter((s) => s === key).length;
      assert.equal(cell.label, count + "/64");
      assert.equal(cell.g, ordered(key[0] + key[2]) + ordered(key[1] + key[3]));
      assert.equal(cell.selected, key === "abab");
      assert.equal(cell.tone === 5, count === 0);
    }
    const hits = pairs.filter((s) => s === "abab").length;
    assert.ok(outcome.includes("＝ " + hits + "/64"));
    if (!egg || !pollen) assert.equal(hits, 0);
    if (egg === 2 && pollen === 2) assert.ok(g.entries.every((c) => c.label === "4/64"));
  }
});
