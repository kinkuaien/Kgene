import assert from "node:assert/strict";
import { test } from "node:test";
import { genomeReview } from "../app/explore-review-genome.ts";
import { axisCount, axisValue, defaults, validSettings } from "../app/explore-kit.ts";
import { grade } from "../app/grading.ts";
import { checkPoint } from "../app/guide.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const values = (frame) => frame.items.map(([, value]) => value);
const clean = (cell) => (typeof cell === "string" ? cell.replace(/\*$/, "") : cell);
const matrix = (frame) => frame.rows.map(([, cells]) => cells.map((v) => Number(clean(v))));
const unique = (xs, id) => assert.equal(new Set(xs).size, xs.length, id);
const almost = (x, y, id) => assert.ok(Math.abs(x - y) < 1e-10, id + " " + x + " ≠ " + y);
function texts(value, id) {
  if (typeof value === "string") {
    checkText(value, id);
    assert.doesNotMatch(value, /[；：�]|\$\{|\d+\.\d{10,}/u, id);
  } else if (typeof value === "number") assert.ok(Number.isFinite(value), id);
  else if (value && typeof value === "object") for (const v of Object.values(value)) texts(v, id);
}

function validate(q, unit, id) {
  texts(q, id);
  assert.equal(q.unit, unit, id);
  assert.ok(q.steps.length >= 3 && q.steps.length <= 4, id);
  assert.equal(q.stepFigures.length, q.steps.length, id);
  assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
  const frames = [q.figure, ...q.stepFigures];
  frames.forEach((f) => verifyFrame(f, id));
  unique(
    frames.map((f) => JSON.stringify(f)),
    id,
  );

  const digits = q.prompt.includes("两位小数") ? 2 : 0;
  if (!digits) assert.match(q.prompt, /整数/, id);
  if (unit === "%") assert.match(q.prompt, /百分号前/, id);
  assert.ok(digits ? q.tolerance >= 0.005 && q.tolerance < 0.005001 : q.tolerance === 0, id);
  const label = q.answer.toFixed(digits);
  const correct = (text) => grade({ kind: "number", answer: q.answer, tolerance: q.tolerance }, text);
  assert.ok(correct(label), id);
  assert.ok(q.steps.at(-1).includes(label), id);
  for (const d of [-1, 1]) assert.ok(!correct((+label + d * 10 ** -digits).toFixed(digits)), id);
  for (const bad of ["", "1/0", "NaN"]) assert.ok(!correct(bad), id);
  assert.ok(q.pitfalls.length > 0, id);
  unique(
    q.pitfalls.map(([v]) => v),
    id,
  );
  for (const [v, hint] of q.pitfalls) {
    assert.ok(!correct(String(v)), id);
    checkText(hint, id);
  }

  assert.ok(q.guide.length === 1 || q.guide.length === 2, id);
  for (const p of q.guide) {
    assert.match(p.ask, /？/, id);
    assert.notEqual(p.hint, p.why, id);
    unique(p.rows, id);
    assert.ok(
      p.rows.length && p.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
      id,
    );
    assert.ok(!checkPoint(p, ""), id);
    assert.ok(checkPoint(p, String(p.answer)), id);
    if (p.kind === "number") {
      assert.ok(Number.isSafeInteger(p.answer) && p.digits === 0, id);
      for (const d of [-1, 1]) assert.ok(!checkPoint(p, String(p.answer + d)), id);
    } else {
      assert.equal(p.options.length, 2, id);
      unique(p.options, id);
      assert.ok(!checkPoint(p, String(1 - p.answer)), id);
    }
  }
}

// Check the printed results of each equality against independently reconstructed counts.
const equalities = (q) =>
  q.steps.map((s) => Array.from(s.matchAll(/=\s*(\d+(?:\.\d+)?)/gu), (m) => Number(m[1])));
const oneOrTwo = (option) => (option.includes("一") ? 1 : /两|二/u.test(option) ? 2 : NaN);

const tested = [];
function review(key, size, unit, limits, verify) {
  tested.push(key);
  test(key + " · " + size + " 组题设", () => {
    const s = genomeReview.find((t) => t.key === key);
    assert.equal(s.kind, "numeric");
    assert.ok(s.axes.length >= 2 && s.axes.length <= 3);
    assert.ok(validSettings(s, defaults(s)));
    const states = s.axes.reduce(
      (xs, axis) =>
        xs.flatMap((x) => Array.from({ length: axisCount(axis) }, (_, i) => [...x, axisValue(axis, i)])),
      [[]],
    );
    assert.equal(states.length, size);
    assert.ok(size >= 12 && size <= 600);
    const prompts = [],
      results = [];
    for (const x of states) {
      const id = key + " " + x;
      assert.ok(validSettings(s, x), id);
      const q = s.solve(Object.freeze(x));
      assert.deepEqual(q, s.solve([...x]), id);
      validate(q, unit, id);
      verify(q, x, id);
      prompts.push(q.prompt);
      results.push(q.answer);
      for (const [i, axis] of s.axes.entries()) {
        const first = axisValue(axis, 0);
        const other = s.solve(x.map((v, j) => (j === i ? (v === first ? axisValue(axis, 1) : first) : v)));
        assert.notEqual(other.answer, q.answer, id);
        assert.notDeepEqual(other.figure.items, q.figure.items, id);
        assert.notDeepEqual(other.proof, q.proof, id);
      }
    }
    unique(prompts, key);
    assert.deepEqual([Math.min(...results), Math.max(...results)], limits);
  });
}

review("C11-U02/x-pooled-readthrough", 125, "%", [22.5, 85], (q, [p, n, r], id) => {
  // Count the starts that stopped early; this checks the complement, including 0% and 100%.
  const earlyA = (120 * (100 - p)) / 100,
    earlyB = (n * (100 - r)) / 100;
  const total = n + 120,
    stopped = earlyA + earlyB;
  const expected = 100 - (100 * stopped) / total;
  almost(q.answer, expected, id);
  const average = (p + r) / 2;
  assert.equal(Math.sign(q.answer - average), Math.sign(120 - n), id);
  assert.deepEqual(values(q.figure), ["120 次", p + "%", n + " 次", r + "%"]);
  const [first, merged, proof] = q.stepFigures;
  assert.deepEqual(
    first.rows.map(([, row]) => Number(clean(row[2]))),
    [120 - earlyA, n - earlyB],
  );
  assert.deepEqual(values(merged), [total - stopped, stopped]);
  assert.equal(proof.rows[1][1][1], expected.toFixed(2) + "%*");
  assert.equal(q.guide[0].answer, n - earlyB);
  const equalWeight = q.guide[1];
  assert.equal(equalWeight.options[equalWeight.answer].includes("不"), 1 / 120 !== 1 / n);
  assert.deepEqual(equalities(q), [[120 - earlyA, n - earlyB], [total, total - stopped], []]);
  assert.ok(q.steps[2].includes(total - stopped + "/" + total));
  assert.ok(q.steps[2].includes(expected.toFixed(2) + "%"));
  assert.equal(
    q.pitfalls.some(([v]) => v === average),
    n !== 120,
  );
  assert.match(q.steps[2], n === 120 ? /等于/ : n < 120 ? /高于/ : /低于/);
});

review("C11-U07/x-variant-pairs", 121, "个", [0, 30], (q, [empty, copies]) => {
  // Enumerate allocations without assuming how many of the occupied cores are double.
  const fits = [];
  for (let one = 0; one <= 40 - empty; one++) {
    const two = 40 - empty - one;
    if (one + 2 * two === copies) fits.push([one, two]);
  }
  assert.equal(fits.length, 1);
  const [[one, two]] = fits;
  assert.equal(q.answer, one);
  assert.deepEqual(
    values(q.figure).map((s) => parseInt(s, 10)),
    [40, 2, empty, copies],
  );
  const [groups, excess, summary] = q.stepFigures;
  assert.deepEqual(values(groups), [empty, one + two]);
  assert.deepEqual(
    values(excess).map((s) => parseInt(s, 10)),
    [copies, one + two, two],
  );
  assert.deepEqual(matrix(summary), [
    [empty, 0],
    [one, one],
    [two, 2 * two],
    [40, copies],
  ]);
  assert.equal(q.guide[0].answer, one + two);
  const repeat = q.guide[1];
  assert.deepEqual(repeat.options.map(oneOrTwo).sort(), [1, 2]);
  assert.equal(oneOrTwo(repeat.options[repeat.answer]) - 1, 1);
  assert.deepEqual(equalities(q), [[one + two], [two], [one, copies]]);
  assert.ok(q.pitfalls.every(([v]) => [two, copies].includes(v)));
});

review("C12-U02/x-ltr-subset", 121, "%", [0, 100], (q, [ltr, autonomousWithout]) => {
  // Reconstruct from the autonomous row, opposite to the worked solution.
  const autonomousWith = 80 - 40 - autonomousWithout;
  const borrowedWith = ltr - autonomousWith;
  const borrowedWithout = 40 - borrowedWith;
  assert.equal(q.answer * 40, borrowedWith * 100);
  assert.deepEqual(equalities(q), [
    [autonomousWithout + borrowedWithout],
    [borrowedWithout],
    [borrowedWith, autonomousWith],
    [q.answer],
  ]);
  assert.ok(q.steps[3].includes(borrowedWith + "/40"));
  assert.deepEqual(
    values(q.figure).map((s) => parseInt(s, 10)),
    [80, 40, ltr, autonomousWithout],
  );
  const [structure, without, both, ratio] = q.stepFigures;
  assert.deepEqual(values(structure), [ltr, autonomousWithout + borrowedWithout]);
  assert.deepEqual(values(without), [autonomousWithout, borrowedWithout]);
  const rows = matrix(both);
  assert.ok(rows.flat().every((x) => Number.isInteger(x) && x >= 0));
  assert.deepEqual(rows, [
    [borrowedWith, borrowedWithout, 40],
    [autonomousWith, autonomousWithout, 40],
    [ltr, 80 - ltr, 80],
  ]);
  assert.deepEqual(values(ratio), [borrowedWith + " 张", "40 张", q.answer + "%"]);
  assert.deepEqual(
    q.guide.map((g) => g.answer),
    [autonomousWithout + borrowedWithout, borrowedWithout],
  );
  assert.ok(q.pitfalls.every(([v]) => v * 80 === 100 * borrowedWith || v * 40 === 100 * borrowedWithout));
  if (ltr === autonomousWithout && ltr === 20) assert.equal(borrowedWith, 0);
  if (ltr === autonomousWithout && ltr === 40) assert.equal(borrowedWithout, 0);
});

review("C12-U05/x-reciprocal-span", 96, "kb", [1, 12], (q, [short, long, r]) => {
  // Remove the unchanged ends from the long band, then count its two middle pieces.
  const ends = short - r;
  const middle = (long - ends - 3 * r) / 2;
  const original = ends + 2 * r + middle;
  assert.ok(ends > 0 && middle > 0 && Number.isInteger(middle));
  assert.equal(q.answer, middle);
  assert.deepEqual(values(q.figure), [short, long, r]);
  assert.equal(q.figure.unit, "kb");
  const [lengths, strips, bands] = q.stepFigures;
  assert.deepEqual(values(lengths), [short, original, long]);
  assert.deepEqual(equalities(q), [[original], [r + middle, r + middle], [middle, ends]]);
  const rows = matrix(bands);
  assert.equal(Number(bands.title.match(/\d+/u)[0]), ends);
  for (const [i, [, row]] of strips.rows.entries()) {
    const cells = row.map(clean);
    const repeats = cells.filter((x) => x === "R").length;
    const blocks = cells.filter((x) => x === "中段").length;
    assert.equal(repeats, i + 1);
    assert.equal(blocks, i);
    const [totalR, totalMiddle, size] = rows[i];
    assert.deepEqual([totalR, totalMiddle], [repeats * r, blocks * middle]);
    assert.equal(ends + totalR + totalMiddle, size);
    assert.equal(size, values(lengths)[i]);
  }
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [original, r + middle],
  );
  assert.ok(q.pitfalls.some(([v]) => v === r + middle));
});

review("C13-U01/x-retained-position", 32, "号", [11, 57], (q, [reverse, index]) => {
  // Walk the printed cells one at a time. The jumps identify both splice boundaries.
  const cells = [11, 12, 13, 14, 15, 16, 31, 32, 33, 51, 52, 53, 54, 55, 56, 57];
  if (reverse) cells.reverse();
  const blocks = [];
  for (const v of cells) {
    if (!blocks.length || Math.abs(v - blocks.at(-1).at(-1)) > 1) blocks.push([]);
    blocks.at(-1).push(v);
  }
  const target = cells[index - 1];
  const block = blocks.find((row) => row.includes(target));
  const moves = block.indexOf(target);
  assert.equal(q.answer, target);
  assert.ok(q.steps[0].includes(blocks.map((b) => b.length).join("、")));
  assert.ok(q.steps[1].includes(blocks.map((b) => cells.indexOf(b.at(-1)) + 1).join("、")));
  assert.deepEqual(equalities(q), [[], [], [moves, target]]);
  assert.deepEqual(values(q.figure), [
    "11–16",
    "31–33",
    "51–57",
    reverse ? "递减" : "递增",
    "第 " + index + " 格",
  ]);
  const [ordered, locate, position] = q.stepFigures;
  assert.deepEqual(
    ordered.rows[1][1].map((v) => parseInt(v, 10)),
    blocks.map((b) => b.length),
  );
  for (const [i, b] of blocks.entries()) {
    assert.ok(ordered.rows[0][1][i].includes(b[0] + "→" + b.at(-1)));
    const [start, end, ordinal] = locate.rows[i][1];
    assert.deepEqual(cells.slice(start - 1, end), b);
    assert.equal(ordinal, b === block ? moves + 1 + "*" : "—");
  }
  assert.deepEqual(values(position), [block[0], moves + 1, moves, target]);
  assert.deepEqual(
    q.guide.map((p) => p.answer),
    [cells.indexOf(blocks[2][0]), moves],
  );
  assert.ok(q.pitfalls.some(([v]) => v === target + (reverse ? -1 : 1)));
});

review("C13-U06/x-anchor-pairs", 42, "对", [6, 57], (q, [n, a]) => {
  // Count unordered pairs by direct observation of every visible cell and its mirror.
  const visible = new Map();
  for (let i = 0; i < a; i++)
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const key = [Math.min(i, j), Math.max(i, j)].join(",");
      visible.set(key, (visible.get(key) ?? 0) + 1);
    }
  const multiplicity = [...visible.values()];
  const two = multiplicity.filter((v) => v === 2).length,
    one = multiplicity.filter((v) => v === 1).length;
  const count = multiplicity.reduce((total, k) => total + k, 0);
  assert.equal(q.answer, visible.size);
  assert.deepEqual(values(q.figure).slice(0, 3), [n + " × " + n, "前 " + a + " 行", n + " 列"]);
  const [region, duplicate, summary] = q.stepFigures;
  assert.deepEqual(values(region), [a, count]);
  assert.deepEqual(
    values(duplicate).map((v) => parseInt(v, 10)),
    [a, 2 * two, two],
  );
  assert.deepEqual(matrix(summary), [
    [2 * two, two],
    [one, one],
    [count, visible.size],
  ]);
  assert.equal(q.guide[0].answer, a + count);
  const cross = q.guide[1];
  assert.equal(oneOrTwo(cross.options[cross.answer]), visible.get([0, n - 1].join(",")));
  assert.deepEqual(equalities(q), [[a + count, count], [two], [visible.size, one]]);
  assert.ok(q.pitfalls.some(([v]) => v === count / 2));
  if (a === 1) assert.equal(two, 0);
  if (n === a + 1) assert.equal(visible.size, (n * (n - 1)) / 2);
});

review("C12-U04/x-patch-counts", 45, "块", [0, 8], (q, [regions, paired, area], id) => {
  // Start with every feasible area partition. Pairing two separate patches into a
  // single region reduces the region count by one, without changing the area.
  const possible = [];
  for (let small = 0; 4 * small <= area; small++) {
    for (let large = 0; 8 * large <= area; large++) {
      if (4 * small + 8 * large !== area) continue;
      const pairs = small + large - regions;
      if (pairs >= 0 && 2 * pairs <= small + large) possible.push([pairs, small, large]);
    }
  }
  assert.ok(possible.length >= 2, id);
  const matched = possible.filter(([pairs]) => pairs === paired);
  assert.equal(matched.length, 1, id);
  const [[, small, large]] = matched;
  const count = small + large,
    singles = count - 2 * paired;
  assert.equal(q.answer, large, id);
  assert.deepEqual(values(q.figure), [regions + " 片", paired + " 片", "4 格", "8 格", area + " 格"]);
  const [restore, limits, composition, proof] = q.stepFigures;
  assert.deepEqual(
    values(restore).map((v) => parseInt(v, 10)),
    [singles, 2 * paired, count],
  );
  assert.deepEqual(values(limits), [area - 4 * large, area, area + 4 * small]);
  assert.deepEqual(values(composition), [small, large]);
  const [actual, alternative] = matrix(proof);
  assert.deepEqual(actual, matched[0]);
  assert.notEqual(alternative[2], actual[2]);
  assert.ok(
    possible.some((row) => row.every((v, i) => v === alternative[i])),
    id,
  );
  assert.deepEqual(equalities(q), [
    [singles, count],
    [4 * count, 8 * count, 4 * large],
    [4, large, small],
    [area],
  ]);
  const [contour, baseline] = q.guide;
  assert.equal(contour.options[contour.answer].includes("少算"), regions < count);
  assert.equal(baseline.answer, area - 4 * large);
  assert.equal(baseline.unit, "格");
  if (paired > 0) {
    const uncorrected = possible.find(([pairs]) => pairs === 0);
    assert.ok(
      q.pitfalls.some(([v]) => v === uncorrected[2]),
      id,
    );
  }
  if (area === 4 * count) assert.equal(large, 0);
  if (area === 8 * count) assert.equal(small, 0);
});

review("C13-U01/x-translated-length", 64, "个", [29, 74], (q, [sheet, u, v], id) => {
  const [a, b, c, left, right] = values(q.figure).map((s) => parseInt(s, 10));
  assert.deepEqual(q.prompt.match(/\d+/gu).map(Number), [a, b, c, u, v]);
  assert.deepEqual([left, right], [u, v]);
  assert.equal(a + b + c, 210 + 15 * sheet);
  assert.ok(left < a && right < c);
  // Carry a group of three across the joins one paper cell at a time.
  const lengths = [a - left, b, c - right];
  const groups = [],
    pending = [],
    ends = [];
  for (const [piece, len] of lengths.entries()) {
    for (let i = 0; i < len; i++) {
      pending.push(piece);
      if (pending.length === 3) groups.push(pending.splice(0));
    }
    ends.push([groups.flat().length + pending.length, groups.length, pending.length]);
  }
  assert.equal(pending.length, 0, id);
  const crossing = groups.filter((g) => new Set(g).size > 1).length;
  assert.equal(crossing, [0, 1, 2, 1][sheet]);
  const stop = groups.pop();
  assert.deepEqual(stop, [2, 2, 2]);
  const n = groups.length;
  assert.equal(q.answer, n);
  const [parts, joins, proof] = q.stepFigures;
  assert.deepEqual(values(parts), lengths);
  assert.deepEqual(matrix(joins), ends);
  assert.deepEqual(matrix(proof), [
    [1, 3, 1],
    [n - 1, 3 * (n - 1), n - 1],
    [1, 3, 0],
    [n + 1, ends[2][0], n],
  ]);
  assert.deepEqual(equalities(q), [[lengths[0], lengths[2], ends[2][0]], [n + 1], [n]]);
  assert.deepEqual(
    q.guide.map((g) => [g.answer, g.unit]),
    [
      [ends[2][0], "格"],
      [ends[1][2], "格"],
    ],
  );
  assert.ok(q.pitfalls.some(([wrong]) => wrong === n + 1));
  assert.ok(q.pitfalls.some(([wrong]) => wrong === n + (left + right) / 3));
  assert.equal(
    q.pitfalls.some(([wrong]) => wrong === n - crossing),
    crossing > 0,
  );
  if (crossing) assert.ok(q.steps[1].includes("少算 " + crossing + " 组"));
  else assert.match(q.steps[1], /都在组间/u);
});

review("C13-U02/x-inverted-arrows", 16, "对", [0, 6], (q, [layout, left, right], id) => {
  const original = q.prompt.match(/[A-G][→←]/gu);
  const [lo, hi] = ["BC"[left], "DE"[right]].map((s) => "ABCDEFG".indexOf(s));
  assert.deepEqual(
    original.map((s) => s[0]),
    [..."ABCDEFG"],
  );
  assert.ok(q.prompt.includes(original[lo][0] + " 至 " + original[hi][0]));
  assert.deepEqual(
    values(q.figure).map((s) => s.split(" ")),
    [original.slice(0, lo), original.slice(lo, hi + 1), original.slice(hi + 1)],
  );
  // Place each card separately. Count all six neighbouring pairs in the finished row,
  // without using the solution's old-total minus old-boundaries argument.
  const placed = [];
  for (const [i, card] of original.entries()) {
    if (i < lo || i > hi) placed[i] = card;
    else placed[hi - (i - lo)] = card[0] + (card[1] === "←" ? "→" : "←");
  }
  const matches = (cards) => cards.slice(1).map((card, i) => cards[i][1] === card[1]);
  const old = matches(original),
    after = matches(placed);
  const answer = after.filter(Boolean).length;
  const joins = [lo - 1, hi];
  const conserved = after.filter((hit, i) => hit && !joins.includes(i)).length;
  const oldEdges = joins.filter((i) => old[i]).length;
  assert.equal(q.answer, answer, id);
  assert.equal(q.guide[0].answer, conserved);
  const check = q.guide[1];
  assert.equal(check.options[check.answer].startsWith("同"), after[lo - 1]);
  const [initial, turn, edges, proof] = q.stepFigures;
  assert.deepEqual(initial.rows[0][1], original);
  assert.deepEqual(
    initial.rows[1][1],
    old.map((hit, i) => (hit ? "同" : "异") + (joins.includes(i) ? "*" : "")).concat("—"),
  );
  assert.deepEqual(
    turn.rows.map(([, row]) => row.map(clean)),
    [original, placed],
  );
  for (const [, row] of turn.rows)
    assert.deepEqual(
      row.map((v) => v.endsWith("*")),
      row.map((_, i) => i >= lo && i <= hi),
    );
  assert.deepEqual(
    edges.rows.map(([, cells]) => cells),
    joins.map((i) => [placed[i], placed[i + 1], after[i] ? "同向*" : "异向*"]),
  );
  assert.deepEqual(proof.rows[0][1], placed);
  assert.deepEqual(proof.rows[1][1], after.map((hit) => (hit ? "同*" : "异")).concat("—"));
  assert.deepEqual(equalities(q), [[conserved], [], [], [answer]]);
  assert.ok(q.steps[0].includes(oldEdges + " 对同向"));
  assert.ok(q.steps[1].includes(placed.slice(lo, hi + 1).join(" ")));
  assert.ok(q.steps[2].includes(answer - conserved + " 对同向"));
  const withoutTurning = placed.map((c) => original.find((s) => s[0] === c[0]));
  const wrong = matches(withoutTurning).filter(Boolean).length;
  assert.equal(
    q.pitfalls.some(([v]) => v === wrong),
    wrong !== answer,
  );
  if (layout === 2 && left === 1 && right === 0) {
    assert.deepEqual(
      original.map((c) => c[1]),
      placed.map((c) => c[1]),
    );
    assert.notDeepEqual(placed, original);
  }
});

test("原七题顺序不变，两个新专题依次追加，公式能排版且引用本段课件", async () => {
  const { default: katex } = await import("katex");
  assert.equal(genomeReview.length, 9);
  assert.deepEqual(
    genomeReview.map((t) => t.key),
    tested,
  );
  assert.equal(genomeReview[6].key, "C12-U04/x-patch-counts");
  assert.deepEqual(
    genomeReview.slice(7).map((t) => t.key),
    ["C13-U01/x-translated-length", "C13-U02/x-inverted-arrows"],
  );
  const slides = [
    [8, 9, 10],
    [19, 20],
  ];
  for (const [i, t] of genomeReview.slice(7).entries()) {
    assert.ok(t.refs.slides.every((p) => slides[i].includes(p)));
    assert.ok(t.formula);
    katex.renderToString(t.formula, { throwOnError: true, strict: "error", trust: false });
  }
  unique(genomeReview.map((s) => s.title));
  unique(tested);
  unique(tested.slice(0, 7).map((k) => k.split("/")[0]));
  for (const s of genomeReview) {
    texts(s, s.key);
    for (const list of Object.values(s.refs)) {
      unique(list, s.key);
      assert.ok(list.length > 0 && list.every((n) => Number.isSafeInteger(n) && n > 0));
    }
    assert.ok(s.refs.slides && s.refs.zh);
  }
});
