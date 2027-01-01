import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { genomeFormulas } from "../labs/read-formula-genome.ts";

const covered = [];
const values = (g) => g.rows.map(([, row]) => row);
function verify(key, title, count, inspect) {
  covered.push(key);
  test(key + " " + title + " · " + count + " 组条件", () => {
    const [unit, i] = key.split("/");
    const [chapter, number] = unit.split("-U");
    const lessons = JSON.parse(
      readFileSync(new URL("../course/" + chapter + ".json", import.meta.url), "utf8"),
    );
    const block = lessons[Number(number) - 1].blocks[i];
    assert.equal(block.title, title);
    assert.ok(block.formula.length > 0);
    const model = genomeFormulas[key];
    assert.match(model.title, /？$/u);
    assert.ok(model.axes.length === 1 || model.axes.length === 2);
    assert.ok(validSettings(model, defaults(model)));
    let states = [[]];
    for (const a of model.axes) {
      assert.ok(a.label.trim() && axisCount(a) >= 2);
      if ("labels" in a) {
        assert.ok(a.labels.length <= 4 && new Set(a.labels).size === a.labels.length);
        assert.ok(a.labels.every((s) => s.trim() && s.length <= 7));
      }
      states = states.flatMap((row) =>
        Array.from({ length: axisCount(a) }, (_, j) => row.concat(axisValue(a, j))),
      );
    }
    assert.equal(states.length, count);
    const shapes = new Set();
    for (const x of states) {
      const copy = [...x];
      assert.ok(validSettings(model, x));
      const result = model.show(Object.freeze(x));
      const { graphic: g, outcome, why } = result;
      assert.deepEqual(copy, x);
      assert.deepEqual(model.show(copy), result);
      assert.notEqual(g.title, model.title);
      for (const s of [g.title, outcome, why]) assert.ok(s.trim());
      const text = JSON.stringify(result, (_, v) => {
        if (typeof v === "number") assert.ok(Number.isFinite(v));
        return v;
      });
      assert.doesNotMatch(text, /NaN|undefined|Infinity|\\u0000|\[object Object\]|[；：]/u);
      // Compare geometry and data only, without titles, legends, or explanations.
      const shape = JSON.stringify(inspect(g, outcome, why, ...x));
      assert.ok(!shapes.has(shape), key + " " + x + " 图形与其他条件相同");
      shapes.add(shape);
    }
  });
}

verify("C09-U04/0", "容量足够还要有分组证据", 6, (g, out, why, n, third) => {
  assert.equal(g.kind, "dots");
  assert.equal(g.groups.length, n);
  assert.equal(new Set(g.groups).size, n);
  assert.equal(g.rows.length, n);
  // Enumerate ordered choices including repeated symbols. Group by the first two positions.
  const counts = Array.from({ length: n }, () => Array(n).fill(0));
  let total = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < (third ? n : 1); k++) {
        counts[i][j]++;
        total++;
      }
    }
  assert.deepEqual(values(g), counts);
  assert.ok(counts.every((row) => row.reduce((s, v) => s + v, 0) <= 60));
  assert.ok(out.includes("= " + total + " 种"));
  assert.ok(out.includes("20 种"));
  if (total < 20) assert.ok(out.includes("差 " + (20 - total) + " 种"));
  else assert.match(out, /足以/);
  if (n === 4) assert.equal(total, third ? 64 : 16);
  if (third) assert.match(why, /分组.*证据/);
  return values(g);
});

verify("C13-U01/2", "逐个区间数碱基", 16, (g, out, why, end, start) => {
  assert.equal(g.kind, "field");
  assert.equal(g.groups.length, 3);
  assert.equal(new Set(g.groups).size, 3);
  const [short, full] = values(g);
  const positions = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  // Walk the two closed intervals. The first cell after a gap has no previous step.
  const kept = positions.filter((x) => x <= end || x >= start);
  const first = kept.filter((x) => !kept.includes(x - 1));
  assert.equal(first.length, 2);
  assert.deepEqual(
    full,
    positions.map((x) => (kept.includes(x) ? 0 : 2)),
  );
  assert.deepEqual(
    short,
    positions.map((x, i) => (first.includes(x) ? 1 : full[i])),
  );
  assert.deepEqual(
    g.focus,
    [0, 1].flatMap((i) => first.map((x) => [i, x - 1])),
  );
  assert.equal(short.filter((v) => v === 0).length, kept.length - 2);
  assert.ok(out.includes("= " + kept.length + " nt"));
  if (kept.length === 2) {
    assert.equal(short.filter((v) => v === 0).length, 0);
    assert.match(why, /零步/);
  }
  return values(g);
});

verify("C13-U03/2", "可变片段怎样组合", 12, (g, out, why, p, rule) => {
  assert.equal(g.kind, "ribbon");
  assert.equal(g.rows.length, p);
  const combinations = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  const permitted = combinations.map(([a, b]) => [true, a + b === 1, a + b <= 1, a + b >= 1][rule]);
  const distinct = new Set();
  for (const [leader, row] of g.rows) {
    assert.equal(row.length, 4);
    row.forEach(([label, width, tone], i) => {
      assert.equal(width, 1);
      assert.equal(tone === 6, !permitted[i]);
      if (!permitted[i]) return assert.equal(label, "");
      assert.equal(tone, i);
      assert.ok(label.trim() && label.length <= 3);
      assert.deepEqual([Number(/甲|都留/.test(label)), Number(/乙|都留/.test(label))], combinations[i]);
      distinct.add(leader + label);
    });
  }
  assert.equal(distinct.size, [4, 2, 3, 3][rule] * p);
  assert.ok(out.includes("= " + distinct.size + " 种"));
  return values(g).map((row) => row.map(([, width, tone]) => [width, tone]));
});

verify("C13-U06/3", "先读坐标，再读背景", 4, (g, out, why, observed) => {
  assert.equal(g.kind, "plot");
  assert.equal(g.reference, 1);
  assert.equal(g.lines.length, 1);
  const backgrounds = g.labels.map((s) => Number(s.match(/\d+/u)[0]));
  assert.deepEqual(backgrounds, [1, 2, 3, 4, 5, 6]);
  const ratios = g.lines[0][1];
  assert.equal(ratios.length, backgrounds.length);
  for (const [i, e] of backgrounds.entries()) {
    assert.equal(ratios[i] * e, observed);
    assert.equal(Math.sign(ratios[i] - g.reference), Math.sign(observed - e));
    if (i && observed > 0) assert.ok(ratios[i] < ratios[i - 1]);
  }
  assert.ok(backgrounds[g.at] > 0);
  if (backgrounds.includes(observed)) assert.equal(ratios[g.at], 1);
  assert.equal(ratios[2], 2 * ratios[5]);
  if (observed === 0) {
    assert.ok(ratios.every((r) => r === 0));
    assert.match(out, /都是 0/);
  } else {
    assert.ok(out.includes(ratios[2] + " 倍降到 " + ratios[5] + " 倍"));
  }
  assert.match(why, /背景为 0 时不能/);
  return ratios;
});

test("第 9、13 章只补指定的四段，读图问题各不相同", () => {
  assert.deepEqual(Object.keys(genomeFormulas).sort(), [...covered].sort());
  assert.equal(new Set(Object.values(genomeFormulas).map((m) => m.title)).size, 4);
});
