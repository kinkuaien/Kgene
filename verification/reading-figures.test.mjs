import assert from "node:assert/strict";
import { test } from "node:test";
import { getContent } from "../bin/content.mjs";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import {
  applicationTitles,
  inlineModels,
  inlineTitles,
  figureTitle,
  illustratedBlocks,
} from "../labs/reading-index.ts";

const atlas = getContent();
const readable = (s) => assert(typeof s === "string" && s.trim() !== "", "缺少读图标签");
function check(g) {
  readable(g.title);
  function tone(v) {
    assert(Number.isInteger(v) && v >= 0 && v < 8, "图例超出调色板");
  }
  if (g.rows && g.kind !== "square")
    for (const [s, r] of g.rows) {
      readable(s);
      assert(r.length > 0);
    }
  switch (g.kind) {
    case "square":
      assert.equal(g.rows.length * g.cols.length, g.entries.length);
      assert(g.entries.length === 4 || g.entries.length === 16);
      for (const c of g.entries) {
        readable(c.label);
        readable(c.g);
        tone(c.tone);
        assert(!(c.selected && c.excluded));
      }
      break;
    case "division":
      assert([1, 2, 4].includes(g.cells.length));
      g.cells.forEach(readable);
      break;
    case "bands":
      assert.equal(g.lanes.length, 2);
      for (const [name, series] of g.lanes) {
        readable(name);
        assert.equal(
          series.reduce((v, b) => v + b.fraction, 0),
          1,
        );
        assert(series.every((b) => b.density >= 0 && b.density <= 1 && b.fraction > 0));
      }
      break;
    case "wheel":
      assert.equal(new Set(g.symbols).size, 6);
      readable(g.symbols[g.origin]);
      break;
    case "dots":
    case "field":
      assert(g.groups.length >= 2 && g.groups.length <= 8);
      assert.equal(new Set(g.groups).size, g.groups.length);
      g.groups.forEach(readable);
      for (const [, v] of g.rows) {
        assert(v.every((n) => Number.isSafeInteger(n) && n >= 0));
        if (g.kind === "dots") {
          assert.equal(v.length, g.groups.length);
          assert(v.reduce((a, b) => a + b, 0) <= 60);
        } else {
          assert(v.length <= 12 && v.every((n) => n < g.groups.length));
        }
      }
      if (g.kind === "field") for (const [i, j] of g.focus) assert(g.rows[i]?.[1][j] != null);
      break;
    case "ribbon":
      for (const [, v] of g.rows) {
        for (const [s, len, t] of v) {
          assert(len >= 0);
          tone(t);
          assert(typeof s === "string");
        }
      }
      assert(g.rows.some(([, v]) => v.some(([, len, t]) => len && t !== 6)));
      break;
    case "lineage":
      assert(g.nodes.length >= 2);
      g.nodes.forEach(([s, parent, t], i) => {
        readable(s);
        if (t != null) tone(t);
        assert(
          Number.isInteger(parent) && (i === 0 ? parent === -1 : parent >= 0 && parent < i),
          "亲代必须先出现",
        );
      });
      break;
    case "plot":
      assert(g.labels.length >= 3 && g.labels.length <= 21);
      assert(g.labels[g.at] != null);
      assert(g.lines.length > 0);
      for (const [label, vs] of g.lines) {
        readable(label);
        assert.equal(vs.length, g.labels.length);
        assert(vs.every(Number.isFinite));
      }
      break;
    case "flow":
    case "tracks":
      for (const [, v] of g.rows) v.forEach(readable);
      break;
    case "tree":
      readable(g.root);
      break;
    case "table":
      for (const [, v] of g.rows) assert.equal(g.headers.length, v.length);
      break;
    case "bars":
    case "parts":
      for (const [s, v] of g.items) {
        readable(s);
        assert(Number.isFinite(v) && v >= 0);
      }
      for (const i of g.focus ?? []) assert(g.items[i]);
      break;
    default:
      assert.fail(g.kind);
  }
}
test("讲解插图都落在对应段落，每节都有直接入口，第 18 章保留原来的五幅专图", () => {
  const known = new Set();
  for (const [ch, units] of Object.entries(atlas))
    units.forEach((unit, i) => {
      const id = ch + "-U" + String(i + 1).padStart(2, "0");
      const figures = illustratedBlocks(id);
      assert(figures.length > 0, id);
      if (ch !== "C18")
        unit.blocks.forEach((b, n) => {
          if (b.formula?.length) assert(figures.includes(n), id + " 公式旁缺少读图 " + b.title);
        });
      for (const n of figures) {
        assert(unit.blocks[n]?.title, id + " 第 " + (n + 1) + " 段");
        const key = id + "/" + n;
        known.add(key);
        assert.equal(figureTitle(id, n), ch === "C18" ? applicationTitles[key] : inlineModels.get(key)?.title);
        readable(figureTitle(id, n));
      }
      assert.equal(figureTitle(id, unit.blocks.length), undefined);
    });
  assert.deepEqual(new Set(inlineTitles.keys()), known);
  assert.equal(inlineModels.size + 5, known.size);
  assert.equal(new Set(inlineTitles.values()).size, known.size);
});
for (const [key, s] of inlineModels)
  test(key + " " + s.title + " · 所有刻度与分支", () => {
    const initial = defaults(s);
    assert(validSettings(s, initial));
    assert(!validSettings(s, []));
    assert(s.axes.length === 1 || s.axes.length === 2);
    let rows = [[]];
    for (const a of s.axes) {
      readable(a.label);
      const size = axisCount(a);
      assert(Number.isInteger(size) && size > 1);
      if ("labels" in a) {
        assert.equal(new Set(a.labels).size, size);
        a.labels.forEach(readable);
      }
      rows = rows.flatMap((v) => Array.from({ length: size }, (_, i) => v.concat(axisValue(a, i))));
    }
    const byAxis = s.axes.map(() => new Map());
    const all = new Set();
    for (const row of rows) {
      assert(validSettings(s, row));
      const { graphic, outcome, why } = s.show(Object.freeze([...row]));
      try {
        check(graphic);
        readable(outcome);
        readable(why);
        const text = JSON.stringify({ graphic, outcome, why }, (k, v) => {
          if (typeof v === "number") assert(Number.isFinite(v));
          return v;
        });
        assert(!/NaN|undefined|Infinity|\\u0000/.test(text));
        const { title, ...drawing } = graphic;
        const shape = JSON.stringify(drawing);
        all.add(shape);
        for (const [j, sets] of byAxis.entries()) {
          const rest = row.filter((_, k) => k !== j).join(",");
          if (!sets.has(rest)) sets.set(rest, new Set());
          sets.get(rest).add(shape);
        }
        assert.deepEqual(s.show(row), { graphic, outcome, why });
      } catch (e) {
        e.message += `，图解 ${key}，条件 ${row.join(",")}`;
        throw e;
      }
    }
    assert(all.size > 1);
    byAxis.forEach((sets, j) =>
      assert(
        [...sets.values()].some((v) => v.size > 1),
        s.axes[j].label + " 未改变图中数据",
      ),
    );
  });
