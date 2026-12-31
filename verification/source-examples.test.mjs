import { test } from "node:test";
import assert from "node:assert/strict";
import { studyByKey, topicsIn, investigations } from "../app/explorations.ts";
import { axisCount, axisValue, defaults, trace, traceBounds } from "../app/explore-kit.ts";
import { annotations, companionExamples, readingNotes } from "../app/source-notes.ts";
import { answerLabel, drillTip } from "../app/drills.ts";
import { getContent, sources } from "../bin/content.mjs";
import { uid, pid } from "../bin/map.mjs";

const near = (a, b, delta = 1e-10) => assert.ok(Number.isFinite(a) && Math.abs(a - b) < delta, a + " ≠ " + b);
const get = (s) => {
  const t = studyByKey.get(s);
  assert.ok(t, s);
  return t;
};
const sample = (key, values) => {
  const topic = get(key);
  return topic.solve(values ?? defaults(topic));
};
function each(key, check) {
  const t = get(key);
  for (const x of t.axes.reduce(
    (as, a) => as.flatMap((xs) => Array.from({ length: axisCount(a) }, (_, j) => [...xs, axisValue(a, j)])),
    [[]],
  )) {
    try {
      check(t.solve(x), x);
    } catch (e) {
      e.message = key + " " + x + " " + e.message;
      throw e;
    }
  }
}

test("每节都有本节专题。对照提示和跨章回跳均指向真实页与原例", () => {
  const atlas = getContent(),
    pages = new Set(),
    lessons = new Map();
  for (const ch of sources) {
    for (let n = 1; n <= ch.count; n++) pages.add(pid(ch.id, n));
    atlas[ch.id].forEach((u, i) => {
      const id = uid(ch.id, i);
      lessons.set(id, u);
      assert.ok(topicsIn(id).length > 0, id);
    });
  }
  for (const [id, note] of Object.entries(annotations)) {
    assert.ok(pages.has(id) && note.trim().length > 15, id);
  }
  for (const [id, jump] of Object.entries(companionExamples)) {
    assert.ok(pages.has(id) && lessons.get(jump)?.worked.steps.length, jump);
  }
  assert.equal(companionExamples["C01-P048"], "C05-U01");
  const fixed = [30, 10, 12, 31];
  const e = fixed.reduce((a, v) => a + v, 0) / 4;
  const chi = fixed.reduce((a, v) => a + (v - e) ** 2 / e, 0);
  near(chi, 1531 / 83);
  assert.ok(annotations["C05-P098"].includes(chi.toFixed(2)));
  assert.ok(JSON.stringify(lessons.get("C05-U07")).includes(chi.toFixed(2)));
  assert.doesNotMatch(JSON.stringify(lessons.get("C05-U07")), /118\.44/);
  assert.match(JSON.stringify(lessons.get("C06-U02")), /ABCDE 变为 ABCDDCBE/);
  assert.match(lessons.get("C14-U03").worked.answer, /53\.8 英寸/);
  assert.equal(52 + 0.2 * (61 - 52), 53.8);
  assert.match(JSON.stringify(lessons.get("C16-U01")), /分层（delamination）.*外包（epiboly）/i);
  assert.match(annotations["C17-P016"], /0\.0836/);
});

test("图距按泊松奇数项独立求和，倒算从零至 48% 均可回代", () => {
  const forward = "C05-U06/x-map-rate",
    inverse = "C05-U06/x-map-length";
  each(forward, (q, [a, b]) => {
    const m = (a + b) / 100;
    let mass = Math.exp(-m),
      odd = 0;
    for (let k = 1; k <= 40; k++) {
      mass *= m / k;
      if (k % 2) odd += mass;
    }
    near(q.answer, 100 * odd);
    assert.ok(q.answer >= 0 && q.answer < 50);
    near(q.guide[0].answer, a + b);
    assert.equal(q.guide[1].ask.includes("为零"), a === 0 || b === 0);
  });
  each(inverse, (q, [p]) => {
    near(sample(forward, [q.answer, 0]).answer, p);
    assert.ok(q.answer >= p);
    assert.ok(!Object.is(q.answer, -0));
  });
  assert.equal(answerLabel(sample(inverse, [0])), "0.00");
  assert.match(get(inverse).boundary, /50%.*不能/);
});

test("中亲与超亲均按各自参照还原子代，默认的增幅符号不同", () => {
  const key = "C14-U03/x-reference-mean";
  each(key, (q, [useBest, a, b, f]) => {
    const base = useBest ? Math.max(a, b) : (a + b) / 2;
    near((1 + q.answer / 100) * base, f);
    near(q.guide[1].answer, f - base);
  });
  assert.equal(sample(key).answer, 10);
  assert.equal(sample(key, [1, 80, 100, 99]).answer, -1);
});

test("用交叉积复算第 14 章四格表及所有权重，换算前后行列合计一致缩放", () => {
  const key = "C14-U07/x-copy-counts";
  each(key, (q, [a, i]) => {
    const w = [0.5, 1, 2][i];
    const [aa, b, c, d] = q.figure.items.map(([, n]) => n * w);
    assert.deepEqual(
      [aa, aa + b, aa + c, c + d, b + d],
      [a, 4805, 3848, 4915, 5872].map((v) => v * w),
    );
    const shown = q.stepFigures[1].rows.flatMap(([, row]) => row.map((x) => parseFloat(x)));
    assert.equal(q.guide[1].digits, 5);
    const shownScore = shown.reduce((sum, e, j) => sum + ([aa, b, c, d][j] - w * e) ** 2 / (w * e), 0);
    assert.equal(shownScore.toFixed(2), q.answer.toFixed(2));
    near(q.answer, ((aa + b + c + d) * (aa * d - b * c) ** 2) / ((aa + b) * (c + d) * (aa + c) * (b + d)));
  });
  assert.deepEqual(
    sample(key).figure.items.map((r) => r[1]),
    [1716, 3089, 2132, 2783],
  );
  assert.equal(answerLabel(sample(key)), "59.68");
  for (const page of [47, 48]) assert.match(annotations[pid("C14", page)], /59\.68/);
});

test("逐格统计 ABO 九种有序组合，核对课件 AB 项和四类合计", () => {
  const key = "C17-U02/x-abo";
  each(key, (q, [p, b, selected]) => {
    const weights = [p, b, 100 - p - b];
    const cells = [
        [0, 2, 0],
        [2, 1, 1],
        [0, 1, 3],
      ],
      expect = [0, 0, 0, 0],
      counts = [0, 0, 0, 0];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        expect[cells[i][j]] += weights[i] * weights[j];
        counts[cells[i][j]]++;
      }
    assert.equal(
      expect.reduce((s, v) => s + v, 0),
      10000,
    );
    near(q.answer, expect[selected] / 100);
    assert.equal(q.guide[1].answer, counts[selected]);
    assert.deepEqual(
      q.proof.items.map(([, v]) => v),
      expect.map((v) => v / 100),
    );
  });
  assert.deepEqual(
    sample(key).proof.items.map((r) => r[1]),
    [53.2, 12.43, 8.36, 26.01],
  );
});

test("按祖辈 X 拷贝编号枚举传递与随机抽取，覆盖两支系与四种性别组合", () => {
  // 0,1 = grandmother. 2 = grandfather. 3,4 = unrelated branches.
  function inherit(father, son, other) {
    const copies = [];
    for (const gm of [0, 1]) {
      const related = father ? [gm] : [gm, 2];
      for (const gift of related) {
        const maternal = father ? other : gift,
          paternal = father ? gift : other;
        copies.push(maternal);
        if (!son) copies.push(paternal);
      }
    }
    return copies;
  }
  each("C17-U03/x-shared-x", (q, [a, b, x, y]) => {
    const first = inherit(a, x, 3),
      second = inherit(b, y, 4);
    const pairs = first.flatMap((l) => second.map((r) => l === r));
    near(q.answer, (100 * pairs.filter(Boolean).length) / pairs.length);
    if ((x && a) || (y && b)) assert.equal(q.answer, 0);
    assert.deepEqual(
      q.sketch.weights,
      q.guide.map((pt) => pt.answer / 100),
    );
  });
});

test("逐项去掉已配的两条，区分核型无解、多解、唯一解", () => {
  const outcomes = new Set();
  const ways = ([first, ...rest]) =>
    first === undefined
      ? 1
      : rest.reduce((n, v, i) => n + (v === first ? ways(rest.filter((_, j) => j !== i)) : 0), 0);
  each("C04-U01/x-karyotype", (q, [, mode]) => {
    const marks = Array.from({ length: 6 }, (_, i) =>
      q.figure.rows
        .slice(1, mode + 2)
        .map(([, row]) => row[i])
        .join(""),
    );
    assert.deepEqual(q.sketch.labels, marks);
    const n = ways(marks);
    outcomes.add(n);
    assert.equal(q.check.answer, Number(n !== 1));
    assert.match(q.result, n === 0 ? /落单/ : n === 1 ? /恰有两条/ : /互换/);
  });
  assert.deepEqual(
    [...outcomes].sort((a, b) => a - b),
    [0, 1, 3, 15],
  );
});

test("从同一批三对重组数复原非负四格，干涉有正、有负也有零", () => {
  const states = new Set();
  each("C05-U05/x-outer-counts", (q) => {
    const [n, l, r, o] = q.figure.items.map((row) => row[1]);
    const [[none, right], [left, both]] = q.proof.rows.map(([, row]) => row.map(parseFloat));
    assert.ok([none, left, right, both].every((x) => Number.isInteger(x) && x >= 0));
    assert.deepEqual([left + right, left + both, right + both, none + left + right + both], [o, l, r, n]);
    near(q.answer, 1 - (n * both) / (l * r));
    states.add(Math.sign(q.answer));
  });
  const v = sample("C05-U05/x-outer-counts");
  assert.deepEqual(
    v.figure.items.map((row) => row[1]),
    [1000, 151, 200, 335],
  );
  near(v.answer, 1 - 8 / 30.2);
  assert.equal(states.size, 3);
});

test("两状态逐轮转移用整数权重枚举每条路径，验证差距和零边界", () => {
  each("C11-U05/x-lineage-gap", (q, [u, v, t]) => {
    function count(high, remaining) {
      if (!remaining) return Number(high);
      const h = high ? 100 - u : v;
      return h * count(true, remaining - 1) + (100 - h) * count(false, remaining - 1);
    }
    near(q.answer, (count(true, t) - count(false, t)) / 100 ** (t - 1));
    const [a, b] = q.proof.rows.at(-1)[1];
    near(q.answer, a - b);
    for (const [j, [label, value]] of q.stepFigures[1].items.entries()) {
      assert.equal(label, "第 " + j + " 代");
      near(value, 100 * (1 - (u + v) / 100) ** j, 0.000051);
    }
    if (u + v === 100) assert.equal(q.answer, 0);
    if (u + v === 0) assert.equal(q.answer, 100);
  });
});

test("更换长度单位后相关系数保持水平，浮点数末位噪声不会占满纵轴", () => {
  const t = get("C14-U02/x-paired-correlation");
  const xy = trace(t, defaults(t), 2);
  assert.equal(xy[0].result, xy[1].result);
  const level = traceBounds([{ result: 0.3 }, { result: 0.1 + 0.2 }]);
  assert.equal(level.max, level.min);
  const trend = traceBounds([{ result: 1 }, { result: 1.000001 }]);
  assert(trend.max > trend.min);
});

test("边界提示和题目判据能单独读懂，按图复算的精度足够", () => {
  assert.match(drillTip(sample("C17-U02/x-inbreeding", [40, 100]), "48"), /同祖/);
  assert.match(drillTip(sample("C17-U02/x-pooled-fit", [20, 30, 100, 100]), "0"), /合表/);
  assert.doesNotMatch(sample("C17-U02/x-pooled-fit").prompt, /自由度为/);
  assert.match(sample("C17-U04/x-neutral-diversity").steps[1], /新一代.*位置/);
  assert.match(sample("C09-U02/x-last-point", [14, 63, 3, 1]).guide[1].ask, /取整前.*严格晚于/);
  assert.match(sample("C11-U03/x-nested-bars").guide[0].ask, /阳性条带之外/);
  assert.equal(sample("C12-U05/x-block-origin", [2, 2]).figure.rows[2][1][0], "未见新连接");
  assert.deepEqual(sample("C12-U05/x-block-origin", [2, 2]).stepFigures[1].rows[1][1], ["甲", "—", "丙"]);
  assert.equal(sample("C12-U03/x-history").figure.rows.length, 2);
  assert.match(sample("C16-U04/x-expression-band").prompt, /都表达，其余格都不表达/);
  each("C17-U02/x-pooled-fit", (q) => {
    const total = q.proof.rows.reduce((n, [, row]) => n + parseFloat(row[2]), 0);
    assert.equal(total.toFixed(3), answerLabel(q));
  });
  each("C17-U05/x-weighted-generations", (q) => {
    const a = parseFloat(q.proof.rows.at(-1)[1][0]);
    assert.equal(((a * a) / 100).toFixed(2), answerLabel(q));
  });
  each("C17-U05/x-selection-drift", (q, [, n]) => {
    const p = parseFloat(q.proof.rows[1][1][0]) / 100;
    assert.equal((100 * (1 - p) ** (2 * n)).toFixed(2), answerLabel(q));
  });
});

test("书页提示都能从至少一个专题找到，课件分类没有占用课本页码", () => {
  for (const [k, [title, body]] of Object.entries(readingNotes)) {
    const [book, p] = k.split(":");
    assert.ok(["zh", "en", "guide"].includes(book));
    assert.ok(title && body.length > 24);
    assert.ok(
      investigations.some((t) => t.refs[book]?.includes(+p)),
      k,
    );
  }
  near(sample("C02-U06/x-exact-tails", [20, 4]).answer / 100, 0.11531829833984375);
  assert.match(readingNotes["zh:40"][1], /0\.1153183/);
  assert.match(annotations["C04-P054"], /2n = 32/);
  assert.match(annotations["C05-P009"], /黑体.*残翅/);
});
test("学习引导第 7 题的两种环境方差估计都可复算，负差值保留符号", () => {
  const key = "C14-U02/x-variance-estimate";
  let negative = 0;
  each(key, (q, [single]) => {
    const [a, b, f, g] = q.figure.items.map(([, x]) => Number(x));
    near(q.answer, g - (single ? f : (a + b + f) / 3));
    if (q.answer < 0) {
      assert.match(q.steps.at(-1), /负的是估计差值/);
      negative++;
    }
  });
  assert.ok(negative > 0);
  assert.equal(answerLabel(sample(key)), "2.17");
  assert.equal(answerLabel(sample(key, [1, 0, 2, 7])), "2.10");
  assert.match(drillTip(sample(key), "2.18"), /减法/);
});
test("三型平衡检验按独立恒等式复核，两种频率假设分配不同自由度", () => {
  const key = "C17-U02/x-sample-fit";
  each(key, (q, [given, a, h, b]) => {
    const n = a + b + h,
      p = given ? 0.75 : (a + h / 2) / n;
    const e = [n * p ** 2, n * 2 * p * (1 - p), n * (1 - p) ** 2];
    assert.ok(Math.min(...e) > 5);
    near(q.answer, (a * a) / e[0] + (h * h) / e[1] + (b * b) / e[2] - n);
    if (!given) near(q.answer, n * (1 - h / e[1]) ** 2);
    assert.equal(q.guide[1].answer, given);
    assert.equal(q.stepFigures.at(-1).items[0][1], given ? 2 : 1);
  });
  assert.equal(answerLabel(sample(key)), "5.2337");
  assert.match(drillTip(sample(key), "5.14"), /期望数/);
});
test("每代先用配对表还原合子，再剔除 aa 验算更新的等位基因频率", () => {
  const key = "C17-U05/x-after-filter";
  each(key, (q, [h, t, what]) => {
    let alleles = h / 200;
    for (let i = 1; i <= t; i++) {
      const pair = [(1 - alleles) ** 2, 2 * alleles * (1 - alleles), alleles ** 2];
      const next = pair[1] / (2 * (pair[0] + pair[1]));
      const values = [pair[2], pair[2] + pair[1] / 2, next];
      for (const [j, v] of values.entries()) near(parseFloat(q.proof.rows[i - 1][1][j]), v * 100, 0.00000051);
      if (i === t) near(q.answer, 100 * values[what]);
      alleles = next;
    }
  });
  assert.equal(answerLabel(sample(key)), "8.455");
});
