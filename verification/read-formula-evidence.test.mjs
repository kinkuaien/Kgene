import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evidenceFormulas as models } from "../labs/read-formula-evidence.ts";

const sizes = {
  "C03-U01/4": 9,
  "C03-U03/0": 8,
  "C05-U07/1": 63,
  "C05-U07/2": 18,
  "C05-U07/3": 25,
  "C05-U07/4": 15,
  "C06-U06/0": 24,
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const numbers = (s) => (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const levels = (axis) =>
  axis.labels
    ? axis.labels.map((_, i) => i)
    : Array.from({ length: (axis.max - axis.min) / axis.step + 1 }, (_, i) => axis.min + i * axis.step);

function* cases(key) {
  const m = models[key];
  const tuples = m.axes.reduce((xs, a) => xs.flatMap((x) => levels(a).map((v) => [...x, v])), [[]]);
  for (const x of tuples) yield [x, m.show(Object.freeze(x))];
}

test("仅对应七个含公式的正文段，所有条件都能改变可见的图形", () => {
  assert.deepEqual(Object.keys(models).sort(), Object.keys(sizes).sort());
  const titles = new Set();
  for (const [key, size] of Object.entries(sizes)) {
    const [chapter, unit, paragraph] = key.split(/-U|\//);
    const units = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    assert.ok(units[Number(unit) - 1].blocks[Number(paragraph)].formula.length, key);
    const m = models[key];
    titles.add(m.title);
    assert.match(m.title, /？$/);
    assert.ok(m.axes.length >= 1 && m.axes.length <= 2);
    for (const a of m.axes) {
      const inputs = levels(a);
      assert.ok(a.label && inputs.length >= 2 && inputs.every(Number.isInteger) && inputs.includes(a.start));
      if (a.labels) {
        assert.ok(a.labels.length <= 4 && a.labels.every((label) => label && [...label].length <= 7));
        assert.equal(new Set(a.labels).size, a.labels.length);
      } else assert.equal(inputs.at(-1), a.max);
    }
    const shapes = new Set();
    for (const [x, o] of cases(key)) {
      assert.deepEqual(o, m.show([...x]));
      const {
        graphic: { title, ...visible },
        outcome,
        why,
      } = o;
      assert.ok(title && outcome && why);
      assert.doesNotMatch(
        JSON.stringify(o, (_, v) => {
          if (typeof v === "number") assert.ok(Number.isFinite(v));
          return v;
        }),
        /NaN|Infinity|undefined|null|\$\{|[：；;]|\d+\.\d{9,}/,
      );
      const shape = JSON.stringify(visible);
      assert.ok(!shapes.has(shape), key + " " + x);
      shapes.add(shape);
    }
    assert.equal(shapes.size, size, key);
  }
  assert.equal(titles.size, Object.keys(sizes).length);
});

test("3.1 两方各传一份，合并有色表型仍保留两个不同来源的 RW", () => {
  for (const [[view, target], { graphic: g, outcome }] of cases("C03-U01/4")) {
    assert.equal(g.kind, "square");
    assert.deepEqual(g.rows, ["R", "W"]);
    assert.deepEqual(g.cols, ["R", "W"]);
    assert.equal(g.entries.length, 4);
    const groups = new Map();
    for (const [i, cell] of g.entries.entries()) {
      const copies = Number(g.rows[Math.floor(i / 2)] === "W") + Number(g.cols[i % 2] === "W");
      assert.equal(cell.g, "R".repeat(2 - copies) + "W".repeat(copies));
      assert.equal(cell.selected, target === copies);
      assert.ok(!cell.excluded && cell.label && cell.tone >= 0 && cell.tone < 8);
      if (!groups.has(cell.label)) groups.set(cell.label, []);
      groups.get(cell.label).push(cell.g);
    }
    assert.deepEqual(
      [...groups.values()].map((gs) => gs.length),
      view === 2 ? [3, 1] : [1, 2, 1],
    );
    assert.equal(g.entries[1].tone === g.entries[0].tone, view === 2);
    if (view === 1) assert.match(g.entries[1].label, /R.*W/);
    const selected = g.entries.filter((c) => c.selected);
    assert.deepEqual(numbers(outcome).slice(0, 3), [selected.length, selected.length, 4]);
  }
});

test("3.3 由两方各四类配子枚举十六种联合记录，换先后只改变树的分支", () => {
  const counts = new Map();
  const gametes = ["AB", "Ab", "aB", "ab"];
  for (const x of gametes)
    for (const y of gametes) {
      const pair = x + y;
      const name = (pair.includes("A") ? "A_" : "aa") + (pair.includes("B") ? "B_" : "bb");
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  for (const [[order, target], { graphic: g, outcome }] of cases("C03-U03/0")) {
    assert.equal(g.kind, "lineage");
    assert.equal(g.nodes.length, 7);
    assert.equal(g.nodes[0][1], -1);
    const names = new Set();
    const branches = new Map();
    for (const [i, [label, p, tone, marked]] of g.nodes.entries()) {
      if (!i) continue;
      assert.ok(p >= 0 && p < i && tone >= 0 && tone < 8);
      if (p === 0) continue;
      const name = label.split(" ")[0],
        weight = counts.get(name);
      names.add(name);
      const parent = g.nodes[p];
      assert.equal(parent[1], 0);
      assert.equal(parent[0].split(" ")[0], name.slice(2 * order, 2 * order + 2));
      assert.equal(numbers(label)[0], weight);
      branches.set(p, (branches.get(p) ?? 0) + weight);
      assert.equal(marked, name === [...counts.keys()][target]);
      if (marked) {
        assert.ok(parent[3]);
        assert.ok(outcome.includes(name));
        const [a, fa, b, fb, n, d] = numbers(outcome);
        assert.equal(a / fa, Number(parent[0].match(/(\d+)\/4/)[1]) / 4);
        assert.equal((a / fa) * (b / fb), weight / 16);
        assert.deepEqual([n, d], [weight, 16]);
      }
    }
    assert.deepEqual(names, new Set(counts.keys()));
    assert.deepEqual([...branches.values()], [12, 4]);
    assert.equal(g.nodes.filter((v) => v[3]).length, 2);
  }
});

test("5.7 四类按实测数平方和独立复算 χ²，检查正负对称、空格和 5% 判断", () => {
  const flags = new Set();
  for (const [[size, d], { graphic: g, outcome }] of cases("C05-U07/1")) {
    const total = parseInt(models["C05-U07/1"].axes[0].labels[size], 10),
      e = total / 4;
    assert.equal(g.kind, "plot");
    assert.equal(g.labels.length, 21);
    assert.equal(g.reference, 7.815);
    assert.equal(Number(g.labels[g.at]), d);
    for (const [j, s] of g.labels.entries()) {
      const shift = Number(s);
      const obs = [e + shift, e - shift, e, e];
      assert.ok(Math.min(...obs) >= 0 && sum(obs) === total);
      const chi = sum(obs.map((n) => n * n)) / e - total;
      assert.ok(Math.abs(g.lines[1][1][j] - chi) < 1e-10);
      assert.equal(g.lines[1][1][j], 2 * g.lines[0][1][j]);
      assert.equal(g.lines[1][1][j], g.lines[1][1].at(-1 - j));
      if (j === g.at) {
        const [upper, lower, value] = numbers(outcome);
        assert.deepEqual([upper, lower], obs.slice(0, 2));
        assert.ok(Math.abs(value - chi) < 1e-10);
        assert.equal(outcome.includes("未拒绝"), chi < g.reference);
        if (!upper || !lower) flags.add("空格");
        flags.add(chi === 0 ? "等频" : chi > g.reference ? "拒绝" : "未拒绝");
      }
    }
  }
  assert.equal(flags.size, 4);
});

test("5.7 在 ℓ 处判定哪条互惠记录能留下，补回后分子分母同时翻倍", () => {
  for (const [[left, side], { graphic: g, outcome }] of cases("C05-U07/2")) {
    assert.equal(g.kind, "ribbon");
    assert.equal(g.rows.length, 3);
    const observed = [left, 100 - left];
    const visibleTotal = sum(observed) + 750 + 30 + 40 + 20 + 60;
    const allTotal = 2 * visibleTotal;
    for (const [, pieces] of g.rows) {
      assert.equal(pieces.length, 2);
      assert.equal(sum(pieces.map((p) => p[1])), 10);
      assert.deepEqual(
        pieces.map((p) => p[3]),
        [side === 0, side === 1],
      );
    }
    for (const [i, count] of observed.entries()) {
      // 从 c 走到 d，分别把切换放在 ℓ 之前或之后。
      for (const beginsOnPlus of [true, false]) {
        const lost = i === 0 ? !beginsOnPlus : beginsOnPlus;
        const [label, len, tone] = g.rows[lost ? 2 : 1][1][i];
        assert.ok(label.startsWith(beginsOnPlus ? "+++def" : "abc+++"));
        assert.equal(numbers(label)[0], count);
        assert.equal(tone, g.rows[0][1][i][2]);
        assert.ok(len > 0);
        assert.equal(len, (100 * (2 * count)) / allTotal);
        assert.equal(len, numbers(g.rows[0][1][i][0])[0]);
      }
    }
    const [surviving, n, full, m, distance] = numbers(outcome);
    assert.deepEqual([surviving, n, full, m], [observed[side], visibleTotal, observed[side] * 2, allTotal]);
    assert.equal(surviving / n, full / m);
    assert.equal(distance, (100 * full) / m);
    if (left === 70) assert.equal(distance, side === 0 ? 7 : 3);
  }
});

test("5.7 逐行数相邻格的换源次数与两端来源，固定图距仍可有不同重组率", () => {
  const byLength = new Map();
  for (const [[a, b], { graphic: g, outcome }] of cases("C05-U07/3")) {
    assert.equal(g.kind, "field");
    assert.equal(g.groups.length, 2);
    assert.equal(g.rows.length, 4);
    const expectedFocus = [];
    const changes = g.rows.map(([label, cells], i) => {
      assert.equal(cells.length, 5);
      assert.ok(cells.every((v) => v === 0 || v === 1));
      const switches = cells.slice(1).filter((v, j) => v !== cells[j]).length;
      assert.deepEqual(numbers(label), [i + 1, switches]);
      if (cells[0] !== cells.at(-1)) expectedFocus.push([i, 0], [i, 4]);
      return switches;
    });
    assert.deepEqual(changes, [0, 2, a, b]);
    assert.deepEqual(g.focus, expectedFocus);
    const length = sum(changes),
      outside = expectedFocus.length / 2;
    assert.deepEqual(numbers(outcome), [length, 4, (100 * length) / 4, outside, 4, (100 * outside) / 4]);
    if (!byLength.has(length)) byLength.set(length, new Set());
    byLength.get(length).add(outside);
  }
  assert.deepEqual(byLength.get(4), new Set([0, 2]));
  assert.deepEqual(byLength.get(10), new Set([0]));
});

test("5.7 由八个互惠类的期望数反查总量、左右边际和干涉", () => {
  const independent = new Map();
  for (const [[r, I], { graphic: g, outcome }] of cases("C05-U07/4")) {
    assert.equal(g.kind, "flow");
    assert.equal(g.rows.length, 4);
    const pairs = g.rows.map(([, row]) => {
      assert.equal(row.length, 4);
      assert.ok(row[2].endsWith("*"));
      const combined = parseInt(row[2], 10),
        each = numbers(row[3])[0];
      const before = Number(row[0]),
        delta = Number(row[1].slice(1));
      const calc = { "×": before * delta, "−": before - delta, "+": before + delta };
      assert.equal(combined, calc[row[1][0]]);
      assert.ok(Number.isSafeInteger(each) && each >= 0);
      assert.equal(2 * each, combined);
      return [each, each];
    });
    const n = sum(pairs.flat());
    const [d, left, right, parent] = pairs.map(sum);
    assert.equal(n, 1000);
    assert.equal((left + d) / n, 0.2);
    assert.equal((100 * (right + d)) / n, r);
    const base = ((left + d) * (right + d)) / n;
    assert.equal(Number(g.rows[0][1][0]), base);
    assert.equal(100 * (1 - d / base), I);
    assert.deepEqual(numbers(outcome), [20, r, d, parent]);
    if (I === 0) independent.set(r, [d, parent]);
    if (I === 100) assert.equal(d, 0);
    const [initialD, initialP] = independent.get(r);
    assert.equal(initialD - d, initialP - parent);
  }
  assert.equal(independent.size, 3);
});

test("6.6 按染色体编号逐种均分，每组各含一条，配子可包含多个完整基本组", () => {
  let max = 0;
  for (const [[x, s], { graphic: g, outcome }] of cases("C06-U06/0")) {
    const sets = parseInt(models["C06-U06/0"].axes[1].labels[s], 10);
    assert.equal(g.kind, "dots");
    assert.equal(new Set(g.groups).size, x);
    assert.ok(x >= 2 && x <= 8);
    const [one, gamete, somatic] = g.rows.map(([, counts]) => counts);
    for (const row of [one, gamete, somatic]) {
      assert.equal(row.length, x);
      assert.ok(row.every((n) => Number.isSafeInteger(n) && n > 0));
      assert.ok(sum(row) <= 60);
    }
    for (let i = 0; i < x; i++) {
      assert.equal(one[i], 1);
      assert.equal(somatic[i], sets);
      assert.equal(gamete[i] * 2, somatic[i]);
    }
    assert.equal(sum(gamete) === sum(one), sets === 2);
    assert.deepEqual(numbers(outcome), [2, sets, x, sum(somatic), sets / 2, x, sum(gamete)]);
    if (x === 7 && sets === 4) assert.deepEqual([sum(somatic), sum(gamete)], [28, 14]);
    max = Math.max(max, sum(somatic));
  }
  assert.equal(max, 56);
});
