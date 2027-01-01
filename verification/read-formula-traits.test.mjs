import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traitsFormulas } from "../labs/read-formula-traits.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";

const keys = [
  "C14-U02/1",
  "C14-U03/2",
  "C14-U03/3",
  "C14-U04/0",
  "C14-U04/1",
  "C14-U05/1",
  "C14-U05/2",
  "C14-U07/2",
];
const indices = (n) => Array.from({ length: n }, (_, i) => i);
const numbers = (s) => (s.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const data = (rows) => rows.map(([, values]) => values);
const total = (xs) => xs.reduce((sum, v) => sum + v, 0);
const close = (a, b, tolerance = 1e-10) => assert.ok(Math.abs(a - b) < tolerance, `${a} ≠ ${b}`);
const view = (id, ...x) => traitsFormulas[id].show(x);
const states = (model) =>
  model.axes.reduce(
    (sets, axis) => sets.flatMap((row) => indices(axisCount(axis)).map((i) => [...row, axisValue(axis, i)])),
    [[]],
  );

// Compare the actual display geometry, including scaling and selectable highlights.
// A new caption, label or explanation alone must not pass as a changed figure.
function geometry(g) {
  if (g.rows) for (const [name] of g.rows) assert.ok(name.length > 0 && name.length <= 8);
  if (g.groups) {
    assert.ok(g.groups.length >= 2 && g.groups.length <= 8);
    assert.equal(new Set(g.groups).size, g.groups.length);
  }
  switch (g.kind) {
    case "ribbon": {
      const rows = data(g.rows);
      const max = Math.max(...rows.map((row) => total(row.map((p) => p[1]))));
      assert.ok(max > 0);
      return rows.map((row) =>
        row
          .filter(([label, w, t]) => {
            assert.ok(w >= 0 && Number.isInteger(t) && t >= 0 && t <= 7);
            if (t !== 6) assert.ok(label.length > 0 && label.length <= 10);
            return w > 0;
          })
          .map(([, w, t, marked]) => [w / max, t, !!marked]),
      );
    }
    case "field": {
      for (const cells of data(g.rows)) {
        assert.ok(cells.length <= 12);
        assert.ok(cells.every((v) => Number.isInteger(v) && g.groups[v]));
      }
      for (const [i, j] of g.focus) assert.ok(g.rows[i][1][j] != null);
      return [data(g.rows), g.focus];
    }
    case "plot": {
      assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
      assert.ok(g.lines.every(([label, row]) => label && row.length === g.labels.length));
      return [data(g.lines), g.at, g.reference];
    }
    case "dots":
      for (const counts of data(g.rows)) {
        assert.equal(counts.length, g.groups.length);
        assert.ok(counts.every((n) => Number.isInteger(n) && n >= 0));
        assert.ok(total(counts) > 0 && total(counts) <= 60);
      }
      return data(g.rows);
    case "bars": {
      const values = data(g.items);
      assert.ok(values.every((v) => v >= 0));
      assert.ok(g.focus.every((i) => g.items[i]));
      return values.map((v) => v / Math.max(...values));
    }
    default:
      assert.fail(g.kind);
  }
}

test("八个精确键均落在有公式的段落，标题、控件和所有图形独立有效", () => {
  const units = JSON.parse(readFileSync(new URL("../course/C14.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(traitsFormulas).sort(), keys);
  const titles = new Set(),
    captions = new Set();
  for (const key of keys) {
    const [, unit, block] = key.match(/^C14-U(\d+)\/(\d+)$/);
    assert.ok(units[+unit - 1].blocks[+block].formula.length);
    const model = traitsFormulas[key];
    titles.add(model.title);
    assert.match(model.title, /？$/);
    assert.ok(model.axes.length === 1 || model.axes.length === 2);
    assert.ok(validSettings(model, defaults(model)));
    assert.ok(!validSettings(model, []));
    for (const axis of model.axes) {
      assert.ok(axis.label && axisCount(axis) >= 2);
      if ("labels" in axis) {
        assert.equal(axis.labels.length, new Set(axis.labels).size);
        assert.ok(axis.labels.length <= 4 && axis.labels.every((s) => s.length > 0 && s.length <= 7));
      } else assert.ok([axis.min, axis.max, axis.step].every(Number.isSafeInteger) && axis.step > 0);
    }
    const rows = states(model),
      shapes = new Set();
    for (const setting of rows) {
      assert.ok(validSettings(model, setting));
      const result = model.show(Object.freeze([...setting]));
      assert.deepEqual(result, model.show(setting));
      const { graphic, outcome, why } = result;
      assert.ok(graphic.title && outcome && why);
      const text = JSON.stringify(result, (_, value) => {
        if (typeof value === "number") assert.ok(Number.isFinite(value));
        return value;
      });
      assert.doesNotMatch(text, /NaN|undefined|Infinity|[；：;]|\$\{/);
      shapes.add(JSON.stringify(geometry(graphic)));
    }
    captions.add(model.show(defaults(model)).graphic.title);
    assert.equal(shapes.size, rows.length, key + " 有条件只改变文字");
  }
  assert.equal(titles.size, 8);
  assert.equal(captions.size, 8);
});

function each(id, n, check) {
  test(id + " · " + n + " 组条件逐一复算", () => {
    const model = traitsFormulas[id],
      settings = states(model);
    assert.equal(settings.length, n);
    for (const x of settings) check(model.show(x), x, model.axes);
  });
}

each("C14-U02/1", 16, ({ graphic: g, outcome, why }, [group, offset], axes) => {
  const [m] = numbers(axes[0].labels[group]);
  const sample = indices(m).map((i) => (i === 0 ? 10 : i % 2 ? 10 + offset : 10 - offset));
  const mean = total(sample) / sample.length;
  assert.equal(mean, 10);
  const ss = total(sample.map((v) => (v - mean) ** 2));
  const variance = ss / (m - 1);
  const [sd, se] = [Math.sqrt(variance), Math.sqrt(variance / m)];
  for (const [i, row] of data(g.rows).entries()) {
    const [before, left, right, after] = row.map((p) => p[1]);
    close(before, after);
    close(before + left, 6);
    close(left, right);
    close(left, [sd, se][i]);
  }
  const [spread, numerator, size, precision] = numbers(outcome);
  assert.deepEqual([spread, numerator, size], [sd, sd, m]);
  close(precision, se, 0.005);
  assert.deepEqual(numbers(why).slice(-3), [ss, m - 1, variance]);
});

each("C14-U03/2", 9, ({ graphic: g, outcome, why }, [additive, split]) => {
  const [broad, narrow] = data(g.rows);
  assert.deepEqual(broad, narrow);
  const counts = g.groups.map((_, i) => broad.filter((v) => v === i).length);
  assert.equal(total(counts), 10);
  assert.equal(counts[0], additive);
  assert.equal(counts[3], 4);
  if (split === 0) assert.equal(counts[2], 0);
  if (split === 1) assert.equal(counts[1], counts[2]);
  if (split === 2) assert.equal(counts[1], 0);
  const selected = data(g.rows).map((row, i) =>
    row.filter((_, j) => g.focus.some(([r, c]) => r === i && c === j)),
  );
  assert.deepEqual(selected, [broad.filter((t) => t !== 3), narrow.filter((t) => t === 0)]);
  const [H, h] = selected.map((r) => (100 * r.length) / broad.length);
  assert.deepEqual(numbers(outcome), [H, h, H - h]);
  assert.deepEqual(numbers(why), counts.slice(1, 3));
});

each("C14-U03/3", 45, ({ graphic: g, outcome, why }, [parent, h]) => {
  const [s, r] = data(g.lines);
  const means = g.labels.map((v) => numbers(v)[0]);
  assert.equal(means[g.at], parent);
  assert.equal(g.reference, r[g.at]);
  for (const [i, mean] of means.entries()) {
    const offspring = ((100 - h) * 30 + h * mean) / 100;
    assert.equal(30 + s[i], mean);
    assert.equal(30 + r[i], offspring);
    if (i === g.at) {
      assert.equal(numbers(outcome)[0], offspring);
      assert.match(outcome, offspring === 30 ? /不变/ : offspring < 30 ? /降低/ : /升高/);
    }
  }
  assert.deepEqual(numbers(why), [30, parent - 30, h]);
  if (h === 100) assert.deepEqual(r, s);
  if (!h) assert.ok(r.every((v) => v === 0));
});
// Integrate the right tail and its first moment directly, independent of the
// lesson's integral from zero and its density-to-area shortcut for the mean.
const cache = new Map();
function tailMoments(x) {
  if (!cache.has(x)) {
    const step = 1 / 5000;
    let mass = 0,
      moment = 0;
    for (let i = 0; i < (9 - x) / step; i++) {
      const z = x + (i + 0.5) * step;
      const weight = (step * Math.exp((-z * z) / 2)) / Math.sqrt(2 * Math.PI);
      mass += weight;
      moment += z * weight;
    }
    cache.set(x, { mass, mean: moment / mass });
  }
  return cache.get(x);
}

each("C14-U04/0", 7, ({ graphic: g, outcome, why }, [x]) => {
  const [left, right] = data(g.lines);
  const z = g.labels.map(Number);
  assert.equal(z[g.at], x);
  assert.equal(g.reference, right[g.at]);
  assert.equal(g.unit, "%");
  for (const [i, t] of z.entries()) {
    const q = tailMoments(t).mass;
    close(right[i], q * 100, 0.000501);
    close(left[i], (1 - q) * 100, 0.000501);
    close(left[i] + right[i], 100);
    if (i) assert.ok(right[i] < right[i - 1] && left[i] > left[i - 1]);
  }
  assert.equal(numbers(outcome)[0], right[g.at]);
  assert.equal(numbers(why)[0], left[g.at]);
  assert.match(outcome, x === 0 ? /均值处/ : x < 0 ? /左侧/ : /右侧/);
  assert.equal(right.filter((v) => v === g.reference).length, 1);
  if (!x) assert.equal(g.reference, 50);
});

each("C14-U04/1", 16, ({ graphic: g, outcome, why }, [cut, move], axes) => {
  const x = Number(axes[0].labels[cut]),
    shift = Number(axes[1].labels[move]);
  const [general, family] = data(g.rows);
  const a = tailMoments(x).mean;
  assert.ok(a > x);
  close(general[0][1], x);
  close(total(general.map((p) => p[1])), a, 1e-6);
  close(family[0][1], shift);
  close(total(family.map((p) => p[1])), x);
  assert.equal(general[0][2], family[1][2]);
  const [tailMean, b] = numbers(outcome);
  close(tailMean, a, 0.000501);
  close(b, shift / a, 0.000501);
  if (!shift) assert.equal(b, 0);
  else assert.ok(b < shift / x);
  assert.deepEqual(numbers(why), [shift, x]);
});

each("C14-U05/1", 15, ({ graphic: g, outcome, why }, [base, gain]) => {
  const [first, second] = numbers(outcome);
  for (const [i, row] of data(g.rows).entries()) {
    assert.equal(total(row), 10);
    const [common, extra, rest] = row;
    assert.equal(10 * common, [20, base][i]);
    assert.equal(10 * extra, gain);
    // Fractional reduction in non-concordance, using both complementary counts.
    const expected = 100 * (1 - rest / (10 - common));
    close([first, second][i], expected, 0.005);
  }
  assert.equal(second > first, gain > 0);
  if (!gain) assert.deepEqual([first, second], [0, 0]);
  if (base + gain === 100) assert.equal(second, 100);
  assert.deepEqual(numbers(why), [20, base, 80, 100 - base]);
});

each("C14-U05/2", 19, ({ graphic: g, outcome, why }, [n]) => {
  const [base, a, other, b] = data(g.items);
  assert.equal(g.unit, "%");
  assert.deepEqual(g.focus, [1, 3]);
  assert.equal(base, 0.1);
  assert.ok(other >= 0.1 && other <= 1);
  close(other * 100, n);
  for (const [q, estimate] of [
    [base, a],
    [other, b],
  ]) {
    // Invert the two-decimal estimate. Its neighbours must bracket the true frequency.
    assert.ok((estimate - 0.005) ** 2 < 100 * q && (estimate + 0.005) ** 2 > 100 * q);
  }
  const [ratio, root] = numbers(outcome);
  close(ratio, other / base);
  assert.ok((root - 0.005) ** 2 < ratio && (root + 0.005) ** 2 > ratio);
  assert.deepEqual(numbers(why), [75, 0.1, 1, other, n / 10000]);
  if (n === 40) assert.deepEqual([ratio, root], [4, 2]);
  if (n === 100) assert.equal(b, 10);
});

each("C14-U07/2", 12, ({ graphic: g, outcome, why }, [level, size], axes) => {
  const alpha = Number(axes[0].labels[level]),
    m = Number(axes[1].labels[size]);
  const [line, point] = data(g.rows);
  const [single, correction] = line.map((p) => p[1]);
  const [cutoff] = numbers(outcome);
  close(cutoff * m, alpha);
  close(10 ** -single, alpha);
  close(10 ** correction, m);
  close(10 ** (-single - correction), cutoff);
  const [p, height] = numbers(why);
  assert.equal(height, point[0][1]);
  close(10 ** -height, p);
  close(numbers(why).at(-1), single + correction, 0.000501);
  assert.match(outcome, p === cutoff ? /恰好达到/ : p < cutoff ? /超过/ : /低于/);
  if (m === 1) assert.equal(correction, 0);
});

test("固定位移或同现率差时，分母影响结果，另有三组校正线等高边界", () => {
  const b = (cut) => numbers(view("C14-U04/1", cut, 2).outcome)[1];
  assert.ok(b(0) > b(1) && b(1) > b(2) && b(2) > b(3));
  const index = (base) => numbers(view("C14-U05/1", base, 20).outcome);
  assert.deepEqual(index(60), [25, 50]);
  assert.deepEqual(index(80), [25, 100]);
  const family = traitsFormulas["C14-U07/2"];
  const equal = states(family).filter((x) => family.show(x).outcome.includes("恰好达到"));
  assert.deepEqual(equal, [
    [0, 3],
    [1, 2],
    [2, 1],
  ]);
});
