import test from "node:test";
import assert from "node:assert/strict";
import { evolutionReview } from "../app/explore-review-evolution.ts";
import { axisCount, axisValue, defaults, replaceValue, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";
import { grade } from "../app/grading.ts";
import { checkText, verifyFrame } from "./frame.mjs";

const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const values = (frame) => frame.items.map(([, v]) => v);
const cells = (frame) => frame.rows.map(([, row]) => row.map((v) => String(v).replace(/\*$/, "")));
const near = (v, expected) => assert.ok(Math.abs(v - expected) < 1e-10, v + " ≠ " + expected);
const keyOf = (topic) => topic.key.split("/")[0];

function percent(q, part, total, proofCell) {
  assert.equal(q.unit, "%");
  near(q.answer / 100, part / total);
  // Round the exact ratio with integer arithmetic, independently of toFixed on the model answer.
  const cents = Math.floor((20000 * part + total) / (2 * total));
  const label = (cents / 100).toFixed(2) + "%";
  assert.equal(proofCell, label);
  const sign = cents * total === part * 10000 ? "＝" : "≈";
  assert.ok(q.steps.at(-1).includes(sign + " " + label));
  assert.match(q.prompt, /百分号.*两位小数/);
}
function wrong(q, value, concept) {
  const mistake = q.pitfalls.find(([v]) => Math.abs(v - value) < 1e-9);
  assert.ok(mistake, "缺少对 " + value + " 的提示");
  assert.match(mistake[1], concept);
}
function permutations(members) {
  if (!members.length) return [""];
  return [...members].flatMap((x) => permutations(members.replace(x, "")).map((tail) => x + tail));
}
const checks = {
  "C16-U05"([m, n, ordered], q) {
    const front = "甲乙丙丁".slice(0, m),
      rear = "戊己庚辛".slice(0, n);
    const candidates = permutations(front);
    const allowed = candidates.filter((s) => !ordered || s.indexOf("甲") < s.indexOf("乙"));
    const endings = permutations(rear);
    const legal = new Set(allowed.flatMap((a) => endings.map((b) => a + b)));
    assert.equal(q.answer, legal.size);
    assert.equal(q.unit, "种");
    assert.equal(values(q.figure)[0].split("，")[0], front);
    assert.equal(values(q.figure)[1].split("，")[0], rear);
    assert.equal(values(q.figure)[2].includes("甲"), Boolean(ordered));
    const [partition, filter, proof] = q.stepFigures;
    assert.deepEqual(
      cells(partition)[1],
      [...legal.values().next().value].map((v) => (front.includes(v) ? "前格" : "后格")),
    );
    const counts = cells(filter)[0];
    assert.deepEqual([+counts[0], +counts[2]], [candidates.length, allowed.length]);
    assert.deepEqual(
      values(proof).map((v) => parseInt(v, 10)),
      [allowed.length, endings.length, legal.size],
    );
    assert.match(q.guide[0].options[q.guide[0].answer], /不能/);
    assert.equal(q.guide[1].answer, allowed.length);
    assert.ok(q.steps[1].includes(allowed.length + " 种"));
    wrong(q, ordered ? candidates.length * endings.length : legal.size / 2, /甲/);
    assert.match(q.pitfalls[0][1], /穿插/);
  },
  "C16-U06"([flowers, sepals, petals], q) {
    // Catalogue all compositions from the four whorl identities, without inverting the totals.
    const shapes = [
      ["萼片", "花瓣", "雄蕊", "心皮"],
      ["萼片", "萼片", "心皮", "心皮"],
      ["萼片", "花瓣", "花瓣", "萼片"],
    ];
    const solutions = [];
    for (let f = 0; f <= flowers; f++)
      for (let b = 0; b <= flowers - f; b++) {
        const counts = [f, b, flowers - f - b];
        const tally = (name) =>
          shapes.reduce((sum, row, i) => sum + counts[i] * row.filter((v) => v === name).length, 0);
        if (tally("萼片") === sepals && tally("花瓣") === petals) solutions.push(counts);
      }
    assert.equal(solutions.length, 1);
    const [full, b, c] = solutions[0];
    const [organs, split, petalTable, proof] = q.stepFigures;
    assert.deepEqual(values(q.figure), [flowers + " 朵", sepals + " 轮", petals + " 轮"]);
    assert.deepEqual(cells(organs), shapes);
    assert.deepEqual(values(split), [sepals, flowers, b + c, full]);
    assert.deepEqual(cells(petalTable)[1].map(Number), [2, 2 * c, c]);
    assert.deepEqual(
      cells(proof).map((row) => +row[0]),
      [full, b, c, b + c],
    );
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [b + c, c],
    );
    assert.ok(q.steps[2].includes(c + " 朵"));
    percent(q, b, b + c, cells(proof)[1][1]);
    if (full) wrong(q, (100 * b) / flowers, /分母/);
    wrong(q, (100 * (sepals - petals)) / (b + c), /两轮/);
  },
  "C16-U07"([left, right, rate], q) {
    // Mark individual cards in blocks of four before counting the primary positions.
    const cards = [
      ...each(left, () => [5, true]),
      ...each(12, () => [6, true]),
      ...each(right, (i) => [7, i % 4 < rate / 25]),
    ];
    const selected = cards.filter(([primary, responds]) => Math.abs(primary - 6) === 1 && responds);
    const kept = [5, 6, 7].map((pos) => selected.filter(([p]) => p === pos).length);
    const [map, filter, proof] = q.stepFigures;
    assert.deepEqual(values(q.figure), [left + " 张", "12 张", right + " 张", "100%", rate + "%"]);
    assert.deepEqual(
      cells(map)
        .slice(1)
        .map((row) => row.indexOf("初级")),
      [0, 1, 2],
    );
    assert.deepEqual(
      cells(filter).map((row) => +row[2]),
      [...kept, selected.length],
    );
    assert.deepEqual(
      cells(proof).map((row) => +row[1]),
      [kept[0], kept[2], selected.length],
    );
    assert.match(q.guide[0].options[q.guide[0].answer], /P6\.p/);
    assert.equal(q.guide[1].answer, kept[2]);
    assert.ok(q.steps[1].includes(selected.length + " 张"));
    percent(q, kept[0], selected.length, cells(proof)[0][2]);
    wrong(q, (100 * kept[0]) / cards.length, /初级/);
    if (kept[2] < right) wrong(q, (100 * left) / (left + right), /次级/);
  },
  "C16-U08"([s, e], q) {
    // Reconstruct every feasible 2×2 table and minimise across the two independent groups.
    function tables(signals, eyes) {
      const possible = [];
      for (let both = 0; both <= 12; both++) {
        const row = [both, signals - both, eyes - both, 12 - signals - eyes + both];
        if (row.every((n) => n >= 0)) possible.push(row);
      }
      return possible;
    }
    const a = tables(s, e),
      b = tables(12 - s, 12 - e);
    const misses = a.flatMap((x) => b.map((y) => x[1] + y[1]));
    assert.equal(q.answer, Math.min(...misses));
    assert.equal(q.unit, "处");
    if (s === e) {
      assert.ok(Math.max(...misses) > 0);
      assert.match(q.steps.at(-1), /逐处/);
      wrong(q, 12, /重合/);
    } else {
      assert.ok(q.steps.at(-1).includes((s > e ? "甲" : "乙") + "组必有反例"));
      wrong(q, 0, /各自/);
      wrong(q, q.answer * 2, /反过来/);
    }
    assert.deepEqual(values(q.figure), [s, e, 12 - s, 12 - e]);
    for (const [i, group] of [a, b].entries()) {
      const best = group.at(-1);
      assert.deepEqual(values(q.stepFigures[i]), best);
      assert.equal(q.guide[i].answer, best[0]);
      assert.deepEqual(cells(q.proof)[i].map(Number), [best[0] + best[1], best[0], best[1]]);
    }
    assert.deepEqual(cells(q.proof)[2].map(Number), [12, 12 - q.answer, q.answer]);
  },
  "C17-U07"([zygotes, survival, fertility], q) {
    // Every twenty records contain all 4 × 5 pairs exactly once.
    const outcomes = each(100, (i) => {
      if (i >= zygotes) return "early";
      if (i % 4 >= survival / 25) return "immature";
      return i % 5 < fertility / 20 ? "fertile" : "sterile";
    });
    const count = (tag) => outcomes.filter((x) => x === tag).length;
    const failed = outcomes.filter((x) => x !== "fertile").length;
    const late = failed - count("early");
    const [passed, after, proof] = q.stepFigures;
    assert.deepEqual(values(q.figure), ["100 次", zygotes + " 次", survival + "%", fertility + "%"]);
    assert.deepEqual(
      values(passed).map((x) => parseInt(x, 10)),
      [zygotes, count("sterile") + count("fertile"), count("fertile")],
    );
    assert.deepEqual(values(after), ["immature", "sterile", "fertile"].map(count));
    assert.deepEqual(
      cells(proof).map((row) => +row[0]),
      [count("early"), late, failed],
    );
    assert.deepEqual(
      q.guide.map((g) => g.answer),
      [count("fertile"), failed],
    );
    assert.ok(q.steps[1].includes(late + " 次"));
    percent(q, late, failed, cells(proof)[1][1]);
    wrong(q, late, /成功/);
    wrong(q, (100 * late) / zygotes, /全部合子/);
  },
  "C17-U08"([percent, covered], q) {
    const choices = [];
    for (let two = 0; two <= 100; two++)
      for (let one = 0; one <= 100 - two; one++) {
        if (one + two === covered && (one + 2 * two) / 200 === percent / 100)
          choices.push([100 - one - two, one, two]);
      }
    assert.equal(choices.length, 1);
    const [zero, one, two] = choices[0];
    const marked = one + 2 * two;
    assert.equal(q.answer, two);
    assert.equal(q.unit, "列");
    assert.deepEqual(values(q.figure), ["2 条", "100 格", percent + "%", covered + " 列"]);
    assert.deepEqual(values(q.stepFigures[0]), [marked, 2 * zero + one]);
    assert.deepEqual(
      cells(q.stepFigures[1]).map((row) => row.map(Number)),
      [
        [1, 1, 0],
        [2, 1, 1],
      ],
    );
    assert.ok(q.stepFigures[1].title.includes(covered + " 列"));
    assert.deepEqual(values(q.proof), choices[0]);
    assert.equal(q.guide[0].answer, marked);
    assert.match(q.guide[1].options[q.guide[1].answer], /一列/);
    assert.ok(q.steps.at(-1).includes(one + " 列"));
    wrong(q, marked, /格/);
    if (one) wrong(q, covered, /只有一格/);
  },
  "C17-U05": checkBalanceFitness,
  "C16-U04": checkSegmentBoundaries,
  "C17-U03": checkJointHeterozygosity,
};

function checkDraw(q, id) {
  assert.ok([3, 4].includes(q.steps.length), id);
  assert.equal(q.stepFigures.length, q.steps.length, id);
  assert.deepEqual(q.stepFigures.at(-1), q.proof, id);
  assert.notDeepEqual(q.figure, q.proof, id);
  for (const frame of [q.figure, ...q.stepFigures]) verifyFrame(frame, id);
  const prose = [q.prompt, q.hint, ...q.steps];
  const accepts = (text) => grade({ ...q, kind: "number" }, text);
  const digits = q.unit === "%" || q.unit === "个百分点" ? 2 : 0;
  if (!digits) assert.ok(Number.isSafeInteger(q.answer) && q.tolerance === 0, id);
  const label = q.answer.toFixed(digits);
  assert.ok(accepts(label), id);
  for (const dir of [-1, 1]) assert.ok(!accepts((+label + dir * 10 ** -digits).toFixed(digits)), id);
  for (const bad of ["", "1/0", "NaN"]) assert.ok(!accepts(bad), id);
  assert.ok([1, 2].includes(q.guide.length), id);
  for (const g of q.guide) {
    prose.push(g.ask, g.hint, g.why);
    assert.ok(g.rows.length > 0 && g.rows.every((r) => Number.isInteger(r) && q.figure.items[r]), id);
    assert.equal(new Set(g.rows).size, g.rows.length, id);
    assert.ok(!checkPoint(g, "") && checkPoint(g, String(g.answer)), id);
    if (g.kind === "number") {
      assert.ok(Number.isSafeInteger(g.answer) && g.digits === 0, id);
      for (const dir of [-1, 1]) assert.ok(!checkPoint(g, String(g.answer + dir)), id);
    } else {
      assert.equal(new Set(g.options).size, 2, id);
      assert.ok(!checkPoint(g, String(1 - g.answer)), id);
    }
  }
  assert.ok(q.pitfalls.length, id);
  assert.equal(new Set(q.pitfalls.map(([value]) => value.toFixed(digits))).size, q.pitfalls.length, id);
  for (const [value, why] of q.pitfalls) {
    assert.ok(Number.isFinite(value) && !accepts(value.toFixed(digits)), id);
    prose.push(why);
  }
  for (const line of prose) {
    checkText(line, id);
    assert.doesNotMatch(line, /[；：;:]|\$\{|\d+\.\d{8,}/, id);
  }
}

test("九个数值专题各归一节，标识和标题唯一", () => {
  assert.deepEqual(evolutionReview.map(keyOf).sort(), Object.keys(checks).sort());
  assert.equal(new Set(evolutionReview.map((t) => t.title)).size, 9);
  for (const t of evolutionReview) {
    assert.match(t.key, /^C\d\d-U\d\d\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.equal(t.kind, "numeric");
    assert.ok(t.refs.slides.length && Object.keys(t.refs).length >= 2);
    for (const pages of Object.values(t.refs))
      assert.ok(pages.length && pages.every((n) => Number.isSafeInteger(n) && n > 0));
    for (const text of [t.title, t.intro, t.boundary, t.task, t.metric]) checkText(text, t.key);
  }
});

for (const t of evolutionReview) {
  const states = t.axes.reduce(
    (all, a) => all.flatMap((x) => each(axisCount(a), (i) => [...x, axisValue(a, i)])),
    [[]],
  );
  test(t.key + " 复核 " + states.length + " 组题面、逐步证据和判分", () => {
    assert.ok([2, 3].includes(t.axes.length) && validSettings(t, defaults(t)));
    assert.ok(states.length >= 12 && states.length <= 600);
    const prompts = new Set();
    for (const x of states) {
      const id = t.key + " " + x;
      assert.ok(validSettings(t, x), id);
      const q = t.solve(Object.freeze(x));
      assert.deepEqual(t.solve([...x]), q, id);
      checkDraw(q, id);
      checks[keyOf(t)](x, q);
      prompts.add(q.prompt);
      for (const [j, axis] of t.axes.entries()) {
        const next = replaceValue(x, j, x[j] + (axis.step ?? 1));
        if (!validSettings(t, next)) continue;
        const other = t.solve(next);
        assert.notDeepEqual(q.figure.items, other.figure.items, id);
        assert.notDeepEqual(q.stepFigures, other.stepFigures, id);
        assert.notEqual(q.answer, other.answer, id);
      }
    }
    assert.equal(prompts.size, states.length);
  });
}

test("保留可比较的边界条件，区分零下限、无重合和全部重合", () => {
  const byUnit = Object.fromEntries(evolutionReview.map((t) => [keyOf(t), t]));
  function at(key, ...settings) {
    const t = byUnit[key];
    assert.ok(validSettings(t, settings), key);
    return t.solve(settings);
  }
  const unconstrained = at("C16-U05", 4, 4, 0);
  assert.equal(unconstrained.answer, 2 * at("C16-U05", 4, 4, 1).answer);
  assert.equal(cells(at("C16-U06", 13, 26, 12).proof)[0][0], "0");
  assert.equal(at("C16-U06", 17, 22, 12).answer, 100);
  const shares = [25, 50, 100].map((rate) => at("C16-U07", 8, 16, rate).answer);
  assert.ok(shares[0] > 50 && shares[1] === 50 && shares[2] < 50);
  assert.equal(at("C16-U08", 6, 6).answer, 0);
  const a = at("C16-U08", 10, 2),
    b = at("C16-U08", 2, 10);
  assert.equal(a.answer, b.answer);
  assert.deepEqual(values(a.stepFigures[0]), values(b.stepFigures[1]));
  const allAdults = at("C17-U07", 80, 100, 80);
  assert.equal(values(allAdults.stepFigures[1])[0], 0);
  assert.ok(allAdults.answer > 0 && allAdults.answer < at("C17-U07", 80, 75, 80).answer);
  assert.deepEqual(values(at("C17-U08", 25, 50).proof), [50, 50, 0]);
  assert.deepEqual(values(at("C17-U08", 40, 40).proof), [60, 0, 40]);
});

function checkBalanceFitness([freq, mean], q) {
  // Independently rebuild a generation of 10,000 zygote equivalents. At equilibrium
  // the weighted pool must send the given share of its total through a copies.
  const count_AA = (100 - freq) ** 2,
    count_aa = freq ** 2;
  const mixed = 10000 - count_AA - count_aa;
  const all = 10000 * mean;
  const viaAa = (mixed * 100) / 2;
  const contribution_aa = (all * freq) / 100 - viaAa;
  const contribution_AA = all - contribution_aa - 2 * viaAa;
  const fitnessAA = contribution_AA / count_AA;
  assert.ok(fitnessAA >= 0 && fitnessAA < 100 && q.answer >= 0 && q.answer < 100);
  const weighted = count_AA * fitnessAA + mixed * 100 + count_aa * q.answer;
  near(weighted / 10000, mean);
  near((viaAa + count_aa * q.answer) / weighted, freq / 100);

  const [marginal, partners, totals, proof] = q.stepFigures;
  assert.deepEqual(values(q.figure), [freq + "%", "100 分", mean + " 分"]);
  assert.deepEqual(
    values(marginal).map((v) => parseInt(v, 10)),
    [mean, mean, 100 * mean],
  );
  const aCopies = mixed + 2 * count_aa;
  assert.deepEqual(values(partners), [(100 * mixed) / aCopies, (200 * count_aa) / aCopies]);
  assert.match(q.guide[0].options[q.guide[0].answer], /群体平均/);
  assert.equal(q.guide[1].answer, (10000 * mixed) / aCopies);
  assert.equal(q.guide[1].unit, "分");
  for (const [i, count, contribution] of [
    [0, count_AA, contribution_AA],
    [1, count_aa, contribution_aa],
  ]) {
    const copies = 2 * count + mixed;
    const homoPoints = (200 * contribution) / copies;
    const mixedPoints = (10000 * mixed) / copies;
    assert.deepEqual(cells(totals)[i].map(Number), [homoPoints + mixedPoints, mixedPoints, homoPoints]);
    const [actual, baseline, label] = cells(proof)[i];
    assert.equal(+actual, homoPoints);
    assert.equal(+baseline, (20000 * count) / copies);
    assert.equal(label, (contribution / count).toFixed(2) + "%");
    assert.ok(q.steps[2].includes(homoPoints + " 分"));
  }
  percent(q, contribution_aa, count_aa * 100, cells(proof)[1][2]);
  wrong(q, mean, /均分/);
  if (fitnessAA === q.answer) {
    assert.equal(freq, 50);
    assert.match(proof.title, /相等/);
  } else {
    wrong(q, fitnessAA, /AA/);
    const greaterLoss = fitnessAA < q.answer ? "AA" : "aa";
    assert.ok(proof.title.startsWith(greaterLoss));
    assert.ok(q.steps.at(-1).includes(greaterLoss + " 的损失更大"));
  }
}

test("杂合优势下交换等位基因标签，两种纯合子的损失互换，均分保持不变", () => {
  const model = evolutionReview.find((t) => keyOf(t) === "C17-U05");
  const at = (freq, mean) => {
    assert.ok(validSettings(model, [freq, mean]));
    return model.solve([freq, mean]);
  };
  for (const mean of [80, 84, 88, 92, 96]) {
    const middle = at(50, mean);
    assert.equal(middle.answer, 2 * mean - 100);
    for (const freq of [20, 30, 40]) {
      const low = at(freq, mean),
        high = at(100 - freq, mean);
      assert.ok(low.answer < middle.answer && middle.answer < high.answer);
      assert.deepEqual(cells(low.proof), cells(high.proof).reverse());
    }
  }
  assert.equal(at(20, 80).answer, 0);
  assert.equal(at(80, 80).answer, 75);
  assert.equal(at(50, 88).answer, 76);
});

function checkSegmentBoundaries([left, right, gap], q) {
  // Paint the individual half-segments, then regroup the 16 cells in unshifted pairs.
  const colours = [...Array(left).fill("甲"), ...Array(gap).fill("空"), ...Array(right).fill("乙")];
  const paper = Array(16).fill("空");
  for (const [i, colour] of colours.entries()) {
    paper[2 * i + 1] = colour;
    paper[2 * i + 2] = colour;
  }
  const occupied = each(8, (i) => paper.slice(2 * i, 2 * i + 2).filter((c) => c !== "空").length);
  const totals = [2, 1, 0].map((n) => occupied.filter((v) => v === n).length);
  const [complete, partial, empty] = totals;
  assert.equal(q.answer, complete);
  assert.equal(q.unit, "个");
  assert.deepEqual(values(q.figure), ["第 1 个", left + " 个", gap + " 个", right + " 个"]);
  assert.deepEqual(
    q.guide.map((g) => [g.answer, g.unit]),
    [
      [paper.filter((c) => c !== "空").length, "格"],
      [partial, "个"],
    ],
  );
  const [band, map, proof] = q.stepFigures;
  assert.deepEqual(
    cells(band)[1],
    each(7, (i) => paper[2 * i + 1]),
  );
  assert.deepEqual(
    cells(map)[0],
    each(8, (i) => String(i + 1)),
  );
  assert.deepEqual(
    map.rows.slice(1).map(([, row]) => row),
    [0, 1].map((offset) =>
      each(8, (i) => {
        const colour = paper[2 * i + offset];
        return colour + (colour !== "空" && occupied[i] === 1 ? "*" : "");
      }),
    ),
  );
  assert.deepEqual(values(proof), totals);
  assert.deepEqual(proof.focus, [0]);
  assert.ok(q.steps[2].includes("＝ " + complete + " 个"));
  assert.equal(occupied[left], gap ? 1 : 2);
  const other = complete + (gap ? 1 : -1);
  wrong(q, other, gap ? /隔|不同体节/ : /相接/);
  assert.match(q.steps[1], gap ? /隔开/ : /拼成/);
  wrong(q, 8 - empty, /至少有一格/);
  wrong(q, colours.filter((c) => c !== "空").length, /单格/);
}

function checkJointHeterozygosity([a, abPair], q) {
  // Enumerate the ordered offspring grid from the displayed gamete pool.
  const pool = q.figure.items.flatMap(([name, frequency]) => {
    assert.ok(Number.isInteger(frequency) && frequency > 0);

    return Array(frequency).fill(name);
  });
  const slots = pool.length;
  assert.deepEqual(
    [...q.prompt.matchAll(/(\d+)%/g)].map((m) => Number(m[1])),
    values(q.figure),
  );
  assert.equal(slots, 100);
  assert.equal(q.figure.unit, "%");
  assert.equal(pool.filter((g) => g[0] === "A").length, a);
  assert.equal(pool.filter((g) => g[1] === "B").length, 30);
  assert.equal(pool.filter((g) => g === "AB").length, abPair);
  const genotypes = each(3, () => [0, 0, 0]);
  const byFirst = { AB: 0, ab: 0, Ab: 0, aB: 0 };
  for (const one of pool)
    for (const two of pool) {
      const nA = Number(one[0] === "A") + Number(two[0] === "A");
      const nB = Number(one[1] === "B") + Number(two[1] === "B");
      genotypes[nA][nB]++;
      if (nA === 1 && nB === 1) byFirst[one]++;
    }
  const sum = (xs) => xs.reduce((v, x) => v + x, 0);
  const locusA = genotypes.map(sum);
  const locusB = each(3, (i) => sum(genotypes.map((row) => row[i])));
  for (const marginal of [locusA, locusB]) {
    assert.equal(sum(marginal), slots ** 2);
    assert.equal(marginal[1] ** 2, 4 * marginal[0] * marginal[2]);
  }
  const actual = genotypes[1][1];
  const expected = (locusA[1] * locusB[1]) / slots ** 2;
  const diff = (actual - expected) / 100;
  assert.equal(q.answer, diff);
  assert.equal(q.unit, "个百分点");
  assert.equal(q.answer, Number(q.answer.toFixed(2)));
  assert.match(q.prompt, /低于取负.*两位小数/);
  const [single, independent, routes, proof] = q.stepFigures;
  assert.deepEqual(
    cells(single),
    [locusA, locusB].map(([lowerHomo, het, upperHomo]) => [
      Math.sqrt(upperHomo) + "%",
      Math.sqrt(lowerHomo) + "%",
      het / 100 + "%",
    ]),
  );
  const pct = (n) => (n / 100).toFixed(2) + "%";
  assert.deepEqual(values(independent), [locusA[1] / 100 + "%", locusB[1] / 100 + "%", pct(expected)]);
  assert.deepEqual(
    cells(routes).map((row) => row.map(Number)),
    [
      [byFirst.AB, byFirst.ab, byFirst.AB + byFirst.ab],
      [byFirst.Ab, byFirst.aB, byFirst.Ab + byFirst.aB],
      [byFirst.AB + byFirst.Ab, byFirst.ab + byFirst.aB, actual],
    ],
  );
  const delta = diff.toFixed(2).replace("-", "−");
  assert.deepEqual(cells(proof)[0].map(Number), [actual, expected, actual - expected]);
  assert.deepEqual(cells(proof)[1], [pct(actual), pct(expected), delta]);
  assert.ok(q.steps[1].includes(pct(expected)));
  assert.ok(q.steps[2].includes(pct(actual)));
  assert.ok(q.steps[3].includes(delta + " 个百分点"));
  assert.deepEqual(
    q.guide.map((g) => [g.answer, g.unit]),
    [
      [locusA[1] / 100, "%"],
      [byFirst.AB + byFirst.ab, "格"],
    ],
  );
  wrong(q, actual / 100, /减去/);
  wrong(q, (byFirst.AB + byFirst.Ab - expected) / 100, /次序/);
  if (diff < 0) wrong(q, -diff, /方向/);
  if (diff !== 0) wrong(q, 0, /独立/);
  const [AB, Ab, aB, ab] = values(q.figure);
  if (AB * ab === Ab * aB) {
    assert.equal(diff, 0);
    assert.match(q.steps.at(-1), /两处独立/);
  } else if (diff === 0) assert.match(q.steps.at(-1), /仍有连锁不平衡/);
}

test("副体节首尾相接能拼满一节，隔开时有四个只涂一格的体节", () => {
  const t = evolutionReview.find((topic) => topic.key === "C16-U04/x-segment-boundaries");
  for (const [left, right] of [
    [1, 1],
    [1, 3],
    [2, 2],
    [3, 3],
  ]) {
    const meet = t.solve([left, right, 0]);
    const apart = t.solve([left, right, 1]);
    assert.equal(meet.answer - apart.answer, 1);
    assert.equal(meet.guide[0].answer, apart.guide[0].answer);
    assert.deepEqual([meet.guide[1].answer, apart.guide[1].answer], [2, 4]);
  }
  assert.deepEqual(values(t.solve([1, 1, 1]).proof), [0, 4, 4]);
  assert.deepEqual(values(t.solve([3, 3, 1]).proof), [4, 4, 0]);
});

test("两处各自平衡时差值有正负，零差值也不能单独证明独立", () => {
  const t = evolutionReview.find((topic) => topic.key === "C17-U03/x-joint-heterozygosity");
  const cases = [1, 5, 9, 19].map((ab) => t.solve([30, ab]));
  assert.equal(cases[0].answer, 0);
  assert.ok(cases[1].answer < 0);
  assert.equal(cases[2].answer, 0);
  assert.ok(cases[3].answer > 0);
  assert.deepEqual(cells(cases[0].proof), cells(cases[2].proof));
  assert.notDeepEqual(cells(cases[0].stepFigures[2]), cells(cases[2].stepFigures[2]));
  assert.notEqual(cases[0].steps.at(-1), cases[2].steps.at(-1));
});

test("两个补充专题只追加到原列表末尾，公式可渲染", async () => {
  const { default: katex } = await import("katex");
  const added = evolutionReview.slice(-2);
  assert.deepEqual(
    added.map((t) => t.key),
    ["C16-U04/x-segment-boundaries", "C17-U03/x-joint-heterozygosity"],
  );
  for (const t of added) {
    assert.ok(t.formula);
    katex.renderToString(t.formula, { throwOnError: true, strict: "error", trust: false });
  }
});
