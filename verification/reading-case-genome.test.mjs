import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { genomeCases } from "../app/explore-reading-genome.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const keys = ["C10-U06/x-middle-fate", "C11-U02/x-entry-evidence", "C11-U08/x-common-cause"];
const plain = (v) => (typeof v === "string" && v.endsWith("*") ? v.slice(0, -1) : String(v));
const cells = (f) => f.rows.map(([, row]) => row.map(plain));
const integers = (s) => Array.from(s.matchAll(/\d+/gu), (m) => Number(m[0]));
const unique = (values) => assert.equal(new Set(values).size, values.length);

test("逐段核对图解键、课件物理页和本地阅读索引", () => {
  assert.deepEqual(
    genomeCases.map((t) => t.key),
    keys,
  );
  unique(genomeCases.map((t) => t.title));
  const { books } = JSON.parse(readFileSync(new URL("../course/readings.json", import.meta.url), "utf8"));
  for (const [i, t] of genomeCases.entries()) {
    const [ch, unit] = t.key.split("/")[0].split("-U");
    const course = JSON.parse(readFileSync(new URL(`../course/${ch}.json`, import.meta.url), "utf8"));
    const block = course[Number(unit) - 1].blocks[[3, 4, 2][i]];
    assert.deepEqual(t.refs.slides, block.pages);
    const refs = Object.entries(t.refs).filter(([k]) => k !== "slides");
    assert.ok(refs.length);
    for (const [book, pages] of refs) {
      assert.ok(pages.length);
      unique(pages);
      for (const p of pages) assert.ok(Number.isSafeInteger(p) && p > 0 && p <= books[book].count);
    }
  }
});

function cases(index, size, inspect) {
  const t = genomeCases[index];
  test(`${keys[index]} · ${size} 组记录`, () => {
    assert.equal(t.kind, "reason");
    assert.ok(t.axes.length >= 2 && t.axes.length <= 3);
    let all = [[]];
    for (const axis of t.axes) {
      assert.ok(axis.labels.length >= 2 && axis.labels.length <= 4);
      assert.ok(axis.labels[axis.start]);
      unique(axis.labels);
      all = all.flatMap((x) => axis.labels.map((_, i) => [...x, i]));
    }
    assert.equal(all.length, size);
    const rows = all.map((x) => {
      const id = t.key + " " + x;
      const q = t.solve(Object.freeze(x));
      assert.deepEqual(q, t.solve([...x]), id);
      assert.ok(q.steps.length >= 3);
      assert.equal(q.steps.length, q.stepFigures.length);
      assert.equal(q.check.options.length, 2);
      unique(q.check.options);
      assert.ok([0, 1].includes(q.check.answer));
      for (const s of [
        t.title,
        t.intro,
        t.task,
        t.boundary,
        q.prompt,
        q.result,
        q.check.ask,
        q.check.why,
        ...q.check.options,
        ...q.steps,
      ]) {
        checkText(s, id);
        assert.doesNotMatch(s, /[：；;:]|�|\$\{/u);
      }
      for (const f of [q.figure, ...q.stepFigures, q.proof]) {
        verifyFrame(f, id);
        if (f.kind === "tracks") {
          assert.ok(f.rows.every(([, strip]) => strip.length === f.rows[0][1].length));
          assert.ok(f.rows.every(([, strip]) => strip.every((c) => plain(c).length <= 4)));
        }
      }
      unique([q.figure, ...q.stepFigures, q.proof].map((f) => JSON.stringify(f)));
      inspect(q, x);
      return q;
    });
    assert.deepEqual(new Set(rows.map((q) => q.check.answer)), new Set([0, 1]));
    unique(rows.map((q) => q.prompt));
    unique(rows.map((q) => JSON.stringify(q.figure.rows)));
    unique(rows.map((q) => JSON.stringify(q.proof.rows)));
  });
}

cases(0, 4, (q, [a, b]) => {
  const [counts, bands, arrows] = q.stepFigures;
  const ends = [
    ["●", "①②③", "●"],
    ["●●", "①②", "●●●"],
  ];
  const observed = [a ? 5 : 2, b ? 7 : 5];
  assert.deepEqual(integers(q.prompt), observed);
  // Generate both forward pictures for each original and keep only a matching linear count.
  const directions = ends.map(([left, middle, right], i) => {
    assert.deepEqual(q.figure.rows[i][1], [left, middle, right, observed[i]]);
    const flipped = [...middle].reverse().join("");
    const possible = [
      { dir: "同向", line: [left, "", right], circle: middle },
      { dir: "反向", line: [left, flipped, right], circle: "" },
    ].filter((d) => d.line.join("").length === observed[i]);
    assert.equal(possible.length, 1);
    const { line, circle, dir } = possible[0];
    const total = ends[i].join("").length;
    const n = line[1].length;
    assert.deepEqual(cells(counts)[i].map(Number), [observed[i], left.length + right.length, n]);
    assert.deepEqual(cells(bands)[2 * i + 1], [...ends[i], "无"]);
    const after = cells(bands)[2 * i + 2];
    assert.deepEqual(after, [left, line[1] || "空", right, circle || "无"]);
    assert.deepEqual([...after.join("").replace(/[空无]/gu, "")].sort(), [...ends[i].join("")].sort());
    assert.equal(arrows.rows[i][2], dir);
    const [onLine, inCircle, sum, inferred] = cells(q.proof)[i];
    assert.equal(Number(onLine) + Number(inCircle), total);
    assert.equal(Number(sum), total);
    assert.equal(Number(inCircle), circle.length);
    assert.equal(inferred, dir);
    assert.ok(q.steps[0].includes(`${observed[i]} − ${left.length + right.length} = ${n}`));
    assert.ok(q.result.split("。")[i].includes(dir));
    return dir;
  });
  assert.equal(q.check.answer, directions[0] === directions[1] ? 0 : 1);
  if (observed[0] === observed[1]) {
    assert.notEqual(directions[0], directions[1]);
    assert.deepEqual(
      cells(q.proof).map((row) => Number(row[1])),
      [0, 2],
    );
  }
});

cases(1, 12, (q, [covered, n, r]) => {
  const [fractions, means, comparison] = q.stepFigures;
  const [templates, entry, total] = q.figure.rows[1][1];
  assert.deepEqual(q.figure.rows[0][1], [10, "露出 6", 40]);
  assert.equal(templates, 20);
  const [state, value] = entry.split(" ");
  assert.equal(state, covered ? "遮挡" : "露出");
  assert.equal(Number(value), n ? 14 : 4);
  assert.equal(total, [40, 60, 120][r]);
  assert.deepEqual(integers(q.prompt), [10, 6, 40, templates, Number(value), total]);
  assert.ok(q.prompt.includes(value + " 份" + state));
  // Reconstruct the twenty individual states. Compare with two copies of the first record.
  const open = Array.from({ length: templates }, (_, i) =>
    i < Number(value) ? state === "露出" : state === "遮挡",
  ).filter(Boolean).length;
  const deltaOpen = open - 2 * 6;
  const deltaTotal = total - 2 * 40;
  assert.ok(deltaOpen && deltaTotal);
  const agrees = deltaOpen * deltaTotal > 0;
  const percent = open * 5 + "%";
  const avg = total / templates;
  const sign = (x) => (x > 0 ? "升高" : "降低");
  assert.equal(q.check.answer, agrees ? 1 : 0);
  assert.deepEqual(cells(fractions), [
    ["6", "10", "60%"],
    [String(open), "20", percent],
  ]);
  assert.deepEqual(
    means.items.map(([, v]) => v),
    [4, avg],
  );
  assert.deepEqual(
    comparison.rows.map((row) => row[2]),
    [sign(deltaOpen), sign(deltaOpen), sign(deltaTotal)],
  );
  assert.deepEqual(cells(q.proof), [
    ["60%", percent, sign(deltaOpen)],
    ["4", String(avg), sign(deltaTotal)],
  ]);
  assert.ok(q.check.why.includes(percent));
  assert.ok(q.steps[1].includes(`${total} ÷ 20 = ${avg}`));
  assert.ok(q.result.includes(agrees ? "同向" : "反向"));
  if (total === 60) assert.ok(total > 40 && avg < 4);
  if (total === 40) assert.equal(avg, 4 / 2);
});

cases(2, 6, (q, [mix, sheet]) => {
  const [pooled, layers, expected] = q.stepFigures;
  const raw = q.figure.rows.flatMap(([, row]) => row);
  assert.deepEqual(q.prompt.match(/\d+\/\d+/gu), raw);
  // Expand fractions into observations. Work from the four cells without assuming
  // that either within-layer difference is equal to the other.
  const groups = q.figure.rows.map(([, row]) =>
    row.map((s) => {
      const [hits, n] = s.split("/").map(Number);
      assert.ok(hits >= 0 && hits <= n && n > 0);
      return Array.from({ length: n }, (_, i) => i < hits);
    }),
  );
  const count = (xs) => xs.filter(Boolean).length;
  const rate = (xs) => (100 * count(xs)) / xs.length;
  const [[weakLow, strongLow], [weakHigh, strongHigh]] = groups;
  assert.equal(strongHigh.length, mix ? 5 : 15);
  assert.equal(weakHigh.length, strongLow.length);
  assert.equal(strongHigh.length, weakLow.length);
  const totals = groups.map((group) => group.flat());
  assert.deepEqual(
    totals.map((xs) => xs.length),
    [20, 20],
  );
  const rows = [totals, [weakLow, weakHigh], [strongLow, strongHigh]];
  const deltas = rows.map(([lo, hi]) => rate(hi) - rate(lo));
  assert.notEqual(deltas[0], 0);
  const keeps = deltas.slice(1).every((d) => Math.sign(d) === Math.sign(deltas[0]));
  assert.equal(q.check.answer, keeps ? 0 : 1);
  assert.deepEqual(
    cells(pooled),
    totals.map((xs) => [String(count(xs)), "20", rate(xs) + "%"]),
  );
  const comparisons = rows.map(([lo, hi], i) => [
    rate(lo) + "%",
    rate(hi) + "%",
    deltas[i] === 0 ? "相同" : deltas[i] > 0 ? "更高" : "更低",
  ]);
  assert.deepEqual(cells(q.proof), comparisons);
  assert.deepEqual(cells(layers), comparisons.slice(1));
  const matched = rows.slice(1).map(([lo, hi]) => [hi.length, (hi.length * rate(lo)) / 100, count(hi)]);
  const combined = matched[0].map((v, i) => v + matched[1][i]);
  assert.deepEqual(
    cells(expected).map((row) => row.map(Number)),
    [...matched, combined],
  );
  assert.ok(q.steps[2].includes("= " + combined[1] + " 份"));
  assert.ok(q.check.why.includes(rate(totals[1]) + "%"));
  assert.equal(Math.sign(deltas[0]), mix ? -1 : 1);
  if (sheet === 1) {
    assert.deepEqual(deltas.slice(1), [0, 0]);
    assert.equal(combined[1], combined[2]);
    assert.match(q.result, /共同上游/u);
  } else {
    assert.ok(groups[1].some((xs) => count(xs) === 0 || count(xs) === xs.length));
    assert.ok(deltas.slice(1).every((d) => d === (sheet === 0 ? -20 : 20)));
    assert.equal(Math.abs(combined[1] - combined[2]), 4);
    assert.match(q.result, keeps ? /不能据此/u : /方向反转/u);
  }
});
