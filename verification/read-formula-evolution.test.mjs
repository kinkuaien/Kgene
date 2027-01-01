import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evolutionFormulas } from "../labs/read-formula-evolution.ts";

const total = (xs) => xs.reduce((a, b) => a + b, 0);
const numbers = (text) =>
  text
    .replaceAll("−", "-")
    .match(/[+-]?\d+(?:\.\d+)?/g)
    ?.map(Number) ?? [];
const count = (xs, value) => xs.filter((x) => x === value).length;
const sumWidths = (pieces) => total(pieces.map((piece) => piece[1]));
const nearly = (x, y) => assert.ok(Math.abs(x - y) < 1e-10, x + " ≠ " + y);

const checks = {
  "C16-U01/0"([k, pending], { graphic: g, outcome, why }) {
    const [before, now] = g.rows.map(([, v]) => v);
    // Follow each split, including an undivided cell left at the end.
    let sizes = [168];
    for (let i = 0; i < k; i++) sizes = sizes.flatMap((v) => [v / 2, v / 2]);
    assert.deepEqual(
      before.map(([, v]) => v),
      sizes,
    );
    const next = sizes.flatMap((v, i) => (pending && i === sizes.length - 1 ? [v] : [v / 2, v / 2]));
    assert.deepEqual(
      now.map(([, v]) => v),
      next,
    );
    for (const [i, [label, v, t, hit]] of before.entries()) {
      const children = now.filter((piece) => piece[2] === t);
      assert.equal(sumWidths(children), v);
      assert.equal(Number(label), v);
      assert.equal(hit, i === sizes.length - 1);
      assert.ok(children.every(([s, w, , marked]) => marked === hit && +s === w));
    }
    const mean = total(next) / next.length;
    assert.deepEqual(numbers(outcome), [next.length, 168, next.length, mean]);
    if (pending) {
      assert.ok(mean > sizes[0] / 2);
      assert.deepEqual(numbers(why), [k + 1, sizes[0] / 2]);
    } else {
      assert.equal(mean, sizes[0] / 2);
      assert.equal(now.length, 2 * before.length);
    }
  },
  "C17-U01/1"([n, last], { graphic: g, outcome, why }) {
    const subjects = [...Array(n).fill("AA"), ...Array(9 - n).fill("aa"), ["AA", "Aa", "aa"][last]];
    const [upper, lower] = g.rows.map(([, vs]) => vs);
    assert.deepEqual(
      upper.map((v, i) => g.groups[v] + g.groups[lower[i]]),
      subjects,
    );
    assert.deepEqual(g.focus, [
      [0, 9],
      [1, 9],
    ]);
    const copies = [...subjects.join("")];
    const A = count(copies, "A"),
      a = count(copies, "a");
    assert.deepEqual(numbers(outcome), [
      copies.length,
      A,
      (100 * A) / copies.length,
      a,
      (100 * a) / copies.length,
    ]);
    assert.equal(numbers(why)[0], count([...subjects.at(-1)], "A"));
    assert.equal(A + a, 20);
  },
  "C17-U01/3"([local, m], { graphic: g, outcome }) {
    // Use 400 contributions, so each portion of the pool has a whole number of copies.
    assert.equal(g.lines.length, 2);
    assert.equal(g.unit.trim(), "个百分点");
    assert.equal(g.labels.length, 11);
    const mixed = g.labels.map((s, i) => {
      const external = parseInt(s, 10);
      assert.equal(external, 10 * i);
      const localCopies = ((400 - 4 * m) * local) / 100,
        outsideCopies = (4 * m * external) / 100;
      assert.ok(Number.isInteger(localCopies) && Number.isInteger(outsideCopies));
      const result = (localCopies + outsideCopies) / 4;
      assert.ok(result >= Math.min(local, external) && result <= Math.max(local, external));
      assert.equal(g.lines[0][1][i], external - local);
      assert.equal(g.lines[1][1][i], result - local);
      if (m === 0 || local === external) assert.equal(result, local);
      if (m === 100) assert.equal(result, external);
      return result;
    });
    assert.equal(numbers(outcome)[0], parseInt(g.labels[g.at], 10));
    assert.equal(numbers(outcome).at(-1), mixed[g.at]);
  },
  "C17-U03/0"([f, m], { graphic: g, outcome }) {
    // A daughter takes one draw from each pool. A son only takes a maternal X.
    const pool = (p) => Array.from({ length: 5 }, (_, i) => (i * 20 < p ? "a" : "A"));
    const mothers = pool(f),
      fathers = pool(m);
    const daughters = mothers.flatMap((a) => fathers.map((b) => [a, b]));
    const female = (count(daughters.flat(), "a") * 100) / (2 * daughters.length);
    const male = (count(mothers, "a") * 100) / mothers.length;
    const [d, s] = g.rows.map(([, r]) => r);
    assert.equal(total(d), 10);
    assert.equal(total(s), 10);
    assert.equal(d[0] + d[2], 5);
    assert.equal(d[1] + d[3], 5);
    assert.equal(s[1] + s[3], 0);
    assert.equal(d[0] * 20, f);
    assert.equal(d[1] * 20, m);
    assert.equal((d[0] + d[1]) * 10, female);
    assert.equal(s[0] * 10, male);
    assert.equal(2 * (female - male), m - f);
    assert.deepEqual(numbers(outcome), f === m ? [female, male] : [female, male, f - m, female - male]);
    if (f === m) assert.match(outcome, /零/);
  },
  "C17-U03/2"([major, which], { graphic: g, outcome, why }) {
    const [frequency, target] = evolutionFormulas["C17-U03/2"].axes.map((a, i) => a.labels[[major, which][i]]);
    const copies = (v) => (v === frequency ? 2 : 1);
    for (const axis of [g.rows, g.cols]) {
      assert.equal(axis.length, 4);
      for (const v of "甲乙丙") assert.equal(count(axis, v), copies(v));
    }
    const seen = new Map();
    const directions = new Set();
    assert.equal(g.entries.length, 16);
    g.entries.forEach((cell, i) => {
      const row = g.rows[Math.floor(i / 4)],
        col = g.cols[i % 4];
      assert.deepEqual([...cell.g].sort(), [row, col].sort());
      assert.equal(cell.label, row === col ? "纯合" : "杂合");
      if (seen.has(cell.g)) assert.equal(cell.tone, seen.get(cell.g));
      seen.set(cell.g, cell.tone);
      assert.equal(cell.selected, cell.g === target);
      if (cell.selected) directions.add(row + col);
    });
    assert.equal(new Set(seen.values()).size, 6);
    const same = target[0] === target[1];
    const probability = (copies(target[0]) / 4) * (copies(target[1]) / 4) * (same ? 1 : 2);
    assert.equal(directions.size, same ? 1 : 2);
    assert.equal(g.entries.filter((c) => c.selected).length, probability * 16);
    assert.deepEqual(numbers(outcome), [16 * probability, 16, 100 * probability]);
    assert.match(why, same ? /相同/ : /不重叠/);
  },
  "C17-U05/0"([initial, fitness], { graphic: g, outcome, why }) {
    // Enumerate the 16 ordered pairs and give each copy half of the genotype weight.
    const pool = Array.from({ length: 4 }, (_, i) => (i * 25 < initial ? "a" : "A"));
    const pairs = pool.flatMap((x) => pool.map((y) => [x, y]));
    const weighted = pairs.map(([x, y]) => (x === y ? 1 : fitness / 100));
    const weightsForA = pairs.map((pair, i) => (weighted[i] * count(pair, "a")) / 2);
    const mean = total(weighted) / pairs.length;
    const after = (100 * total(weightsForA)) / total(weighted);
    const [old, now] = g.rows.map(([, v]) => v);
    assert.equal(sumWidths(old), 16);
    assert.equal(sumWidths(now), total(weighted));
    assert.equal(sumWidths(now.filter(([, , , hit]) => hit)), total(weightsForA));
    assert.equal(sumWidths(old.filter(([, , , hit]) => hit)), (initial * 16) / 100);
    const mixed = now.filter(([, , tone]) => tone === 1 || tone === 2);
    assert.equal(mixed.length, fitness ? 2 : 0);
    if (fitness) assert.equal(mixed[0][1], mixed[1][1]);
    const values = numbers(outcome);
    nearly(values[0], mean);
    nearly(values.at(-1), Number(after.toFixed(2)));
    assert.equal(outcome.includes("约"), Math.abs(values.at(-1) - after) > 1e-9);
    assert.match(outcome, after < initial ? /降/ : after > initial ? /升/ : /仍为/);
    assert.deepEqual(numbers(why).slice(-2), [total(weightsForA), total(weighted)]);
    if (fitness === 100 || initial === 50) assert.equal(after, initial);
  },
};

// Compare geometry and marks, without captions, conclusions or the plot's readout position.
function shape(g) {
  switch (g.kind) {
    case "ribbon":
      return g.rows.map(([, pieces]) =>
        pieces.map(([label, n, t, marked]) => {
          assert.ok(label && n > 0 && Number.isInteger(t) && t >= 0 && t < 6);
          return [n, t, !!marked];
        }),
      );
    case "field":
    case "dots":
      assert.ok(g.groups.length >= 2 && g.groups.length <= 8);
      return g.rows.map(([, v]) => {
        assert.ok(v.every((n) => Number.isSafeInteger(n) && n >= 0));
        if (g.kind === "field") assert.ok(v.length <= 12 && v.every((n) => n < g.groups.length));
        else assert.ok(total(v) <= 60 && v.length === g.groups.length);
        return v;
      });
    case "plot":
      assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
      return g.lines.map(([, ys]) => {
        assert.equal(ys.length, g.labels.length);
        return ys;
      });
    case "square":
      return g.entries.map(({ tone, selected }) => {
        assert.ok(Number.isInteger(tone) && tone >= 0 && tone < 8);
        return [tone, selected];
      });
    default:
      assert.fail(g.kind);
  }
}
function settings(a) {
  const options =
    a.labels?.map((_, i) => i) ??
    Array.from({ length: (a.max - a.min) / a.step + 1 }, (_, i) => a.min + i * a.step);
  assert.ok(options.length >= 2 && options.includes(a.start));
  if (a.labels) assert.ok(a.labels.length <= 4 && a.labels.every((s) => s.length <= 7));
  return options;
}

test("六幅图定位到指定公式段，图题不重复", () => {
  const titles = new Set();
  assert.deepEqual(Object.keys(evolutionFormulas).sort(), Object.keys(checks).sort());
  for (const ch of ["C16", "C17"]) {
    const lessons = JSON.parse(readFileSync(new URL("../course/" + ch + ".json", import.meta.url), "utf8"));
    for (const key of Object.keys(checks).filter((k) => k.startsWith(ch))) {
      const [, unit, block] = key.split(/-U|\//);
      assert.ok(lessons[+unit - 1].blocks[+block].formula?.length, key);
      const { title } = evolutionFormulas[key];
      assert.match(title, /？$/);
      assert.ok(!titles.has(title));
      titles.add(title);
    }
  }
});
for (const [key, model] of Object.entries(evolutionFormulas)) {
  const states = model.axes.reduce((all, a) => all.flatMap((row) => settings(a).map((n) => [...row, n])), [[]]);
  test(key + " 独立核算 " + states.length + " 组条件及可点选图形", () => {
    assert.ok([1, 2].includes(model.axes.length));
    const seen = new Set();
    for (const x of states) {
      const observation = model.show(Object.freeze([...x]));
      assert.deepEqual(observation, model.show([...x]));
      assert.ok(observation.why && observation.outcome && observation.graphic.title);
      JSON.stringify(observation, (_, v) => {
        if (typeof v === "number") assert.ok(Number.isFinite(v));
        if (typeof v === "string") assert.doesNotMatch(v, /NaN|undefined|Infinity|[；;：:]|\d+\.\d{8,}/);
        return v;
      });
      checks[key](x, observation);
      const drawing = JSON.stringify(shape(observation.graphic));
      assert.ok(!seen.has(drawing), key + " " + x);
      seen.add(drawing);
    }
  });
}
