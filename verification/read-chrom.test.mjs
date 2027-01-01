import test from "node:test";
import assert from "node:assert/strict";
import { chromReadings } from "../labs/read-chrom.ts";

const sum = (values) => values.reduce((a, b) => a + b, 0);
const covered = new Set();

function settings(axes) {
  let grid = [[]];
  for (const axis of axes) {
    let choices;
    if ("labels" in axis) {
      assert.ok(axis.labels.length >= 2 && axis.labels.length <= 4);
      assert.ok(axis.labels.every((s) => s.length > 0 && s.length <= 7));
      choices = axis.labels.map((_, i) => i);
    } else {
      assert.ok([axis.min, axis.max, axis.step].every(Number.isInteger));
      assert.ok(axis.step > 0 && axis.max > axis.min);
      choices = [];
      for (let x = axis.min; x <= axis.max; x += axis.step) choices.push(x);
      assert.equal(choices.at(-1), axis.max);
    }
    assert.ok(choices.includes(axis.start));
    grid = grid.flatMap((v) => choices.map((x) => [...v, x]));
  }
  return grid;
}

function checkShape(g) {
  if (g.kind === "dots" || g.kind === "field") {
    for (const [, row] of g.rows) {
      assert.ok(row.every((n) => Number.isInteger(n) && n >= 0));
      if (g.kind === "dots") {
        assert.equal(row.length, g.groups.length);
        assert.ok(sum(row) <= 60);
      } else {
        assert.ok(row.length > 0 && row.length <= 12);
        assert.ok(row.every((n) => n < g.groups.length));
      }
    }
    if (g.kind === "field") for (const [r, c] of g.focus) assert.ok(g.rows[r]?.[1][c] !== undefined);
  }
  if (g.kind === "ribbon") {
    for (const [, pieces] of g.rows) {
      for (const [label, span, tone] of pieces) {
        assert.ok(span > 0 && Number.isFinite(span));
        assert.ok(tone >= 0 && tone <= 6 && Number.isInteger(tone));
        assert.equal(label === "", tone === 6);
      }
    }
  }
  if (g.kind === "lineage") {
    const depths = [],
      parents = new Set();
    for (const [i, [, p]] of g.nodes.entries()) {
      assert.ok(i === 0 ? p === -1 : p >= 0 && p < i && Number.isInteger(p));
      depths.push(i === 0 ? 1 : 1 + depths[p]);
      if (p >= 0) parents.add(p);
    }
    assert.ok(Math.max(...depths) <= 4 && g.nodes.length - parents.size <= 6);
  }
  if (g.kind === "plot") {
    assert.ok(g.labels.length >= 3 && g.labels.length <= 21);
    assert.ok(g.at >= 0 && g.at < g.labels.length);
    for (const [, values] of g.lines) assert.equal(values.length, g.labels.length);
  }
}

function check(key, kind, verify) {
  covered.add(key);
  test(key + " " + chromReadings[key].title, () => {
    const reading = chromReadings[key];
    assert.match(reading.title, /？$/);
    assert.ok(reading.axes.length >= 1 && reading.axes.length <= 2);
    const seen = new Set();
    for (const values of settings(reading.axes)) {
      const input = Object.freeze([...values]);
      const result = reading.show(input);
      assert.deepEqual(input, values);
      assert.deepEqual(reading.show([...values]), result);
      assert.ok(result.why && result.outcome);
      JSON.stringify(result, (_, value) => {
        if (typeof value === "number") assert.ok(Number.isFinite(value));
        if (typeof value === "string") assert.doesNotMatch(value, /NaN|Infinity|undefined|null|[：:；;]/);
        return value;
      });
      const { title, ...drawing } = result.graphic;
      assert.ok(title);
      assert.equal(drawing.kind, kind);
      checkShape(drawing);
      // No two settings may collapse to the same drawing even if their captions differ.
      const fingerprint = JSON.stringify(drawing);
      assert.ok(!seen.has(fingerprint), key + " controls " + values + " only changed text outside the graphic");
      seen.add(fingerprint);
      verify(values, drawing, result);
    }
  });
}

check("C04-U01/2", "lineage", ([same, pair], { nodes }, { outcome }) => {
  const leaves = nodes.slice(3);
  assert.deepEqual(
    leaves.map((n) => n[0].at(-1)),
    [...(same ? "AAAA" : "AAaa")],
  );
  const selected = leaves.filter((n) => n[3]);
  assert.equal(selected.map((n) => n[0][0]).join(""), ["甲乙", "甲丙", "丙丁"][pair]);
  assert.equal(selected[0][1] === selected[1][1], pair !== 1);
  assert.equal(outcome.includes("非姐妹"), pair === 1);
});

check("C04-U02/4", "ribbon", ([mode], { rows }, { outcome }) => {
  for (const [, pieces] of rows) {
    assert.equal(sum(pieces.map((p) => p[1])), 16);
    assert.equal(sum(pieces.map((p) => parseInt(p[0]))), 4);
  }
  const final = rows[2][1];
  assert.deepEqual(
    final.map((p) => parseInt(p[0])),
    mode === 2 ? [1, 1, 2] : [1, 1, 1, 1],
  );
  assert.equal(final[0][1] > 8, mode !== 0);
  assert.equal(outcome.includes("2C"), mode === 2);
});

check("C04-U03/2", "dots", ([auto, n], { rows }, { outcome }) => {
  const [f, m, all] = rows.map((row) => row[1]);
  assert.deepEqual(all, [n * 1.5, n / 2]);
  assert.equal(sum(f), n);
  assert.equal(sum(m), n);
  assert.equal(f[1], auto ? n / 4 : 0);
  assert.equal(m[1], auto ? n / 4 : n / 2);
  assert.ok(outcome.includes("雌蝇预计 " + f[1] + " 只") && outcome.includes("雄蝇预计 " + m[1] + " 只"));
});

check("C04-U04/3", "lineage", ([mother, father], { nodes }, { outcome }) => {
  const eggs = nodes.filter((n) => n[1] === 0),
    paternal = "Aa"[father];
  assert.equal(eggs.map((n) => n[0].at(-1)).join(""), ["AA", "Aa", "aa"][mother]);
  for (const egg of eggs) {
    const [male, female] = nodes.filter((n) => n[1] === nodes.indexOf(egg));
    const maternal = egg[0].at(-1);
    assert.equal(male[0], "雄 " + maternal);
    assert.equal(female[0], "雌 " + [paternal, maternal].sort().join(""));
    assert.ok(female[3] && !male[3]);
  }
  assert.ok(outcome.includes("父源 " + paternal));
});

check("C04-U05/2", "flow", ([auto], { rows }, { outcome }) => {
  const [son, daughter] = rows.map((row) => row[1]);
  assert.equal(son.at(-1), auto ? "孙子 ½*" : "孙子全有*");
  assert.equal(daughter.at(-1), auto ? "外孙 ½*" : "外孙全无");
  assert.equal(daughter[1].includes("Aa"), !!auto);
  assert.match(outcome, auto ? /一半/ : /得不到/);
});

check("C04-U06/3", "ribbon", ([model], { rows }, { outcome }) => {
  const perX = rows.map(([, pieces]) => pieces.filter((p) => p[2] !== 6).map((p) => p[1]));
  assert.deepEqual(
    perX,
    [
      [[2], [1, 1]],
      [[1], [0.5, 0.5]],
      [[1], [1]],
    ][model],
  );
  assert.equal(sum(perX[0]), sum(perX[1]));
  assert.ok(outcome.includes(sum(perX[1]) + " 份"));
});

check("C05-U01/3", "plot", ([trans], { lines, labels, at }, { outcome }) => {
  const [testCross, self] = lines.map(([_, v]) => v);
  labels.forEach((label, i) => {
    const r = parseInt(label) / 100;
    const pl = trans ? r / 2 : (1 - r) / 2;
    assert.ok(Math.abs(testCross[i] / 100 - pl) < 1e-12);
    assert.ok(Math.abs(self[i] / 100 - pl ** 2) < 1e-12);
  });
  assert.equal(self.at(-1), 6.25);
  assert.equal(self[0], trans ? 0 : 25);
  assert.equal(labels[at], "20%");
  assert.ok(outcome.includes("自交占 " + self[at] + "%"));
});

check("C05-U02/1", "field", ([events], { rows, groups, focus }, { outcome }) => {
  const products = rows.map(([, r]) => r.map((i) => groups[i]));
  const changed = products.map((row) => row.filter((v) => v === "Ab" || v === "aB").length);
  assert.equal(changed.filter((x) => x === 2).length, events);
  assert.equal(changed.filter((x) => x === 0).length, 6 - events);
  for (const row of products) {
    assert.equal(row.filter((x) => x.includes("A")).length, 2);
    assert.equal(row.filter((x) => x.includes("B")).length, 2);
  }
  assert.equal(focus.length, sum(changed));
  assert.ok(outcome.includes(Number(((100 * sum(changed)) / products.flat().length).toFixed(2)) + "%"));
});

check("C05-U03/2", "field", ([ab, bc], { rows, groups }, { outcome }) => {
  const spans = rows.map(([, row]) => {
    const [a, b, c] = [..."ABC"].map((letter) => row.indexOf(groups.indexOf(letter)));
    assert.equal(Math.abs(a - b), ab);
    assert.equal(Math.abs(b - c), bc);
    return Math.abs(a - c);
  });
  assert.deepEqual(spans, [ab + bc, bc - ab]);
  for (const d of spans) assert.ok(outcome.includes(" " + d + " cM"));
});

check("C05-U04/4", "ribbon", ([pair, lower], { rows }, { outcome }) => {
  const forms = lower ? ["abc", "aBC", "abC", "aBc"] : ["ABC", "Abc", "ABc", "AbC"];
  const visible = [
    [1, 3],
    [2, 3],
    [1, 2],
  ][pair];
  const columns = [
    [0, 1],
    [1, 2],
    [0, 2],
  ][pair];
  for (const [i, [name, pieces]] of rows.entries()) {
    assert.equal(pieces.map((p) => p[0]).join(""), forms[i]);
    assert.deepEqual(
      pieces.flatMap((p, j) => (p[3] ? [j] : [])),
      visible.includes(i) ? columns : [],
    );
    assert.equal(outcome.includes(name), visible.includes(i));
  }
});

check("C05-U05/4", "dots", ([leftOnly, both], { rows }, { outcome, why }) => {
  const [right, other] = rows.map((r) => r[1]);
  assert.equal(sum(right), 10);
  assert.equal(sum(other), 30);
  assert.equal(right[0], both);
  assert.equal(other[0], leftOnly);
  const left = right[0] + other[0];
  if (left === 0) {
    assert.match(outcome, /无定义/);
    return;
  }
  // C = P(right | left) / P(right).
  const c = both / left / 0.25;
  assert.ok(outcome.includes((c === 1 ? "零" : c < 1 ? "正" : "负") + "干涉"));
  assert.ok(outcome.includes(" " + left * 0.25 + " 个"));
  assert.ok(why.includes("≈ " + Number((1 - c).toFixed(3)) + "。"));
});

check("C05-U06/1", "plot", ([end, rest], { lines, at }, { outcome }) => {
  const [local, uniform] = lines.map((row) => row[1]);
  const steps = local.slice(1).map((v, i) => v - local[i]);
  assert.deepEqual(uniform, [0, 3, 6, 9, 12]);
  assert.equal(local[0], 0);
  assert.equal(local.at(-1), 12);
  assert.equal(steps.filter((n) => n === rest).length, 3);
  assert.equal(steps.indexOf(Math.max(...steps)) + 1, end);
  assert.equal(at, end);
  assert.ok(outcome.includes(steps[end - 1] + " cM"));
  assert.ok(outcome.includes([100, 75, 50][rest] + "%"));
});

check("C05-U06/3", "flow", ([other, child], { rows }, { outcome }) => {
  const observed = child ? "ddMm" : "DdMm";
  const possible = [];
  for (const first of ["DM", "Dm", "dM", "dm"]) {
    for (const second of [["dm"], ["dM", "dm"], ["dM"]][other]) {
      const offspring = [0, 1].map((i) => [first[i], second[i]].sort().join("")).join("");
      if (offspring === observed) possible.push(first);
    }
  }
  assert.deepEqual(rows.map(([, v]) => v[1].slice(-2)).sort(), possible.sort());
  for (const [, v] of rows) {
    assert.equal(v[0], observed);
    assert.equal(v[2].includes("重组"), ["Dm", "dM"].includes(v[1].slice(-2)));
  }
  assert.equal(outcome.includes("不能计入"), possible.length > 1);
});

check("C05-U07/0", "field", ([visible], { rows }, { outcome }) => {
  const paternal = ["+++", "x++", "xy+", "xyz"][visible];
  const masked = [...paternal].map((c) => Number(c === "+"));
  assert.deepEqual(rows[0][1], masked);
  assert.deepEqual(rows[1][1], [0, 0, 0]);
  assert.ok(outcome.includes(sum(masked) ? sum(masked) + " 列" : "雌雄都能"));
});

check("C06-U01/2", "field", ([stain, flip], { rows, focus }, { outcome }) => {
  const [a, b] = rows.map((row) => row[1]);
  const invert = (row) => row.map((n) => 1 - n);
  const ref = stain === 2 ? invert(a) : a;
  const sample = stain === 0 ? b : invert(b);
  assert.deepEqual(
    sample,
    (flip ? [0, 1, 5, 4, 3, 2, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7]).map((i) => ref[i]),
  );
  assert.deepEqual(
    focus,
    a.flatMap((n, i) => (n === b[i] ? [] : [[1, i]])),
  );
  assert.equal(focus.length, stain === 1 ? (flip ? 6 : 8) : flip ? 2 : 0);
  assert.ok(outcome.includes(focus.length + " 格"));
});

check("C06-U02/2", "ribbon", ([n], { rows }, { outcome }) => {
  const strings = rows.map(([, pieces]) => pieces.map((p) => p[0]).join(""));
  assert.deepEqual(strings, ["L" + "R".repeat(n) + "T", "L" + "R".repeat(4 - n) + "T"]);
  for (const [, pieces] of rows)
    pieces.forEach((p, i) => {
      const inner = pieces[i - 1]?.[0] === "R" && pieces[i + 1]?.[0] === "R";
      assert.equal(!!p[3], inner);
    });
  assert.equal(outcome.includes("没有"), n === 2);
});

check("C06-U03/4", "flow", ([loss, mode], { rows }, { outcome }) => {
  const amounts = rows.map(([, r]) => parseInt(r[2]));
  const total = [
    [1, 1, 2],
    [0, 1, 1],
    [1, 0, 1],
  ][loss][mode];
  assert.equal(sum(amounts), total);
  assert.ok(outcome.includes("合计 " + total + " 份"));
  assert.equal(rows.filter(([, r]) => r[1] === "缺失").length, Number(loss > 0));
  if (loss) assert.equal(amounts[loss - 1], 0);
});

check("C06-U04/2", "dots", ([cross], { rows }, { outcome }) => {
  const parental = 4 * (8 - cross) + 2 * cross;
  assert.deepEqual(rows[0][1], [parental, 32 - parental]);
  assert.deepEqual(rows[1][1], [parental, 0]);
  assert.ok(outcome.includes("能计数的 " + parental + " 个"));
});

check("C06-U04/3", "field", ([rule], { rows }, { outcome }) => {
  const gametes = ["aB", "Ab"];
  let survive = 0;
  for (const [i, first] of gametes.entries())
    for (const [j, second] of gametes.entries()) {
      const dies =
        (rule !== 1 && first[0] + second[0] === "aa") || (rule !== 0 && first[1] + second[1] === "bb");
      if (!dies) survive++;
      assert.equal(rows[i][1][j], dies ? 2 : first === second ? 1 : 0);
    }
  assert.equal(survive, rule === 2 ? 2 : 3);
  assert.match(outcome, survive === 2 ? /全部/ : /三分之二/);
});

check("C06-U05/4", "ribbon", ([kind], { rows }, { outcome }) => {
  const arms = rows.map(([, pieces]) => pieces.map((p) => p[0]).join(""));
  assert.deepEqual(arms, ["p●q", ["p●q", "p●p", "q●q"][kind]]);
  for (const [, pieces] of rows) {
    const center = pieces.findIndex((p) => p[0] === "●");
    assert.equal(sum(pieces.slice(0, center).map((p) => p[1])), 3);
  }
  for (const arm of "pq") {
    const copies = [...arms.join("")].filter((c) => c === arm).length;
    assert.ok(outcome.includes(arm + " 臂 " + copies + " 份"));
  }
});

check("C06-U06/2", "field", ([pattern], { rows, groups, focus }, { outcome }) => {
  const [a, b] = rows.map(([, values]) => values.map((i) => parseInt(groups[i])));
  assert.deepEqual(
    a.map((n, i) => n + b[i]),
    [4, 4, 4, 4],
  );
  assert.equal(sum(a), pattern === 1 ? 9 : 8);
  assert.equal(sum(b), pattern === 1 ? 7 : 8);
  assert.equal(a.filter((n) => n !== 2).length, pattern);
  assert.equal(focus.length, pattern * 2);
  assert.equal(outcome.includes("失衡"), pattern > 0);
});

check("C06-U07/0", "bars", ([other], { items, focus }, { outcome, why }) => {
  const copies = items.map(([, n]) => n);
  assert.equal(sum(copies), 6);
  assert.equal(copies[0], Number(other !== 1));
  assert.equal(copies.filter((n) => n === 1).length, other === 1 ? 0 : 2);
  assert.deepEqual(focus, [...new Set([0, other - 1])]);
  assert.match(outcome, other === 1 ? /缺体/ : /双单体/);
  assert.match(why, other === 1 ? /三个二价体/ : /两个单价体/);
});

check("C06-U07/1", "lineage", ([event], { nodes }, { outcome }) => {
  const leaves = nodes.filter(([, p]) => p > 0);
  const copies = leaves.map((n) => parseInt(n[0]));
  assert.deepEqual(
    copies,
    [
      [2, 2, 2, 2],
      [3, 3, 1, 1],
      [3, 1, 2, 2],
      [2, 2, 3, 1],
    ][event],
  );
  assert.equal(sum(copies), 8);
  for (const [i, parent] of nodes.entries()) {
    const daughters = nodes.filter(([, p]) => p === i);
    if (daughters.length)
      assert.equal(
        sum(daughters.map((n) => Number(n[0].match(/\d/)[0]))),
        2 * Number(parent[0].match(/\d/)[0]),
      );
  }
  assert.ok(outcome.includes(leaves.filter((n) => n[3]).length + " 个细胞"));
});

test("第 4 至 6 章的 20 节均有讲解图，每章至少三种图形，每张都有独立断言", () => {
  assert.deepEqual(Object.keys(chromReadings).sort(), [...covered].sort());
  let count = 0;
  for (const [chapter, total] of [
    [4, 6],
    [5, 7],
    [6, 7],
  ]) {
    const kinds = new Set();
    for (let unit = 1; unit <= total; unit++) {
      const records = Object.entries(chromReadings).filter(([key]) =>
        key.startsWith("C0" + chapter + "-U0" + unit + "/"),
      );
      assert.ok(records.length >= 1 && records.length <= 2);
      for (const [, model] of records) {
        kinds.add(model.show(model.axes.map((a) => a.start)).graphic.kind);
        count += settings(model.axes).length;
      }
    }
    assert.ok(kinds.size >= 3);
  }
  assert.equal(Object.keys(chromReadings).length, 23);
  console.log("已独立核对 " + count + " 组设置");
});
