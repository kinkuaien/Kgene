import assert from "node:assert/strict";
import { test } from "node:test";
import { topics11 } from "../app/explore-11.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

const models = new Map(topics11.map((t) => [t.key.split("/x-")[1], t]));
const cases = (t) =>
  t.axes.reduce(
    (all, axis) =>
      all.flatMap((row) => Array.from({ length: axisCount(axis) }, (_, i) => row.concat(axisValue(axis, i)))),
    [[]],
  );
const close = (left, right) => assert.ok(Math.abs(left - right) < 1e-9, `${left} ≠ ${right}`);

function check(name, verify) {
  const model = models.get(name);
  assert.ok(model, name);
  for (const x of cases(model)) verify(model.solve(x), ...x);
}

test("第 11 章各专题的控件、题图、精度与逐步推演逐档一致", () => {
  const ends = [0, 12, 18, 38, 51, 67, 82, 96, 110, 131];
  assert.equal(models.size, 12);
  assert.equal(topics11.length, models.size);
  for (const t of topics11) {
    const [, id] = t.key.match(/^C11-U(\d\d)\/x-[a-z]+(?:-[a-z]+)*$/);
    const u = Number(id);
    assert.ok(ends[u] && t.refs.slides?.every((p) => Number.isInteger(p) && p > ends[u - 1] && p <= ends[u]));
    assert.ok(t.refs.zh?.length || t.refs.en?.length || t.refs.guide?.length);
    assert.ok(validSettings(t, defaults(t)) && t.axes.length >= 1 && t.axes.length <= 4);
    for (const axis of t.axes) {
      assert.ok(axisCount(axis) >= 2 && axisCount(axis) <= 31);
      if ("step" in axis)
        assert.ok(
          axis.step > 0 &&
            [axis.step, axis.min, axis.max, (axis.max - axis.min) / axis.step].every(Number.isInteger),
        );
    }
    const all = cases(t),
      answers = new Set(),
      questions = new Set();
    assert.ok(all.length <= 2000);
    for (const x of all) {
      const q = t.solve(x);
      assert.deepEqual(q, t.solve([...x]));
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\[object Object\]/);
      questions.add(q.prompt);
      assert.ok(q.steps.length >= 3 && q.steps.every((v) => v.trim()));
      assert.equal(q.stepFigures.length, q.steps.length);
      assert.notDeepEqual(q.figure, q.proof);
      for (const f of [q.figure, ...q.stepFigures, q.proof]) {
        assert.ok(f.title.trim());
        const rows = f.items ?? f.rows;
        assert.ok(rows.length > 0 && rows.length <= 8);
        if (f.kind === "table") {
          assert.ok(f.headers.length > 0 && f.headers.length <= 4);
          assert.ok(rows.every(([, vs]) => vs.length === f.headers.length));
        } else if (f.kind === "tracks") {
          assert.ok(rows.every(([, vs]) => vs.length >= 2 && vs.length <= 12));
        } else if (f.kind === "tree") {
          assert.ok(f.root && rows.length >= 2 && rows.length <= 4 && rows.every((r) => r.length === 3));
        } else {
          assert.ok(f.items.length >= 2);
          if (["parts", "bars"].includes(f.kind))
            assert.ok(rows.every(([, v]) => Number.isFinite(v) && v >= 0));
          if (f.kind === "parts") assert.ok(rows.some(([, v]) => v > 0));
          if (f.focus) assert.ok(f.focus.every((i) => Number.isInteger(i) && rows[i]));
        }
        for (const value of rows.flat(2))
          assert.ok(typeof value === "string" ? value.trim() : Number.isFinite(value));
      }
      if (t.kind === "reason") {
        assert.ok(q.result && q.check.why && [0, 1].includes(q.check.answer));
        assert.equal(new Set(q.check.options).size, 2);
        answers.add(q.check.answer);
        continue;
      }
      answers.add(q.answer);
      assert.ok(Number.isFinite(q.answer) && q.unit);
      if (q.tolerance === 0) assert.ok(Number.isInteger(q.answer));
      else {
        const digits = Math.round(-Math.log10(2 * q.tolerance));
        const scaled = Math.abs(q.answer) * 10 ** digits;
        assert.ok(Math.abs((scaled % 1) - 0.5) > 1e-8, t.key);
        assert.ok(Math.abs(q.answer - Number(q.answer.toFixed(digits))) <= q.tolerance);
      }
      assert.ok(q.guide.length > 0 && q.guide.length <= 2);
      for (const p of q.guide) {
        assert.ok(p.rows.length && p.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
        assert.ok(checkPoint(p, String(p.answer)));
        if (p.kind === "number" && p.unit === q.unit) assert.notEqual(p.answer, q.answer);
      }
      assert.ok(q.pitfalls.length);
      for (const [wrong, tip] of q.pitfalls)
        assert.ok(tip && Number.isFinite(wrong) && Math.abs(wrong - q.answer) > 2 * q.tolerance);
    }
    assert.ok(answers.size >= 2, t.key);
    if (t.kind === "numeric") {
      assert.ok(questions.size >= 6);
      const start = defaults(t);
      for (const [i, axis] of t.axes.entries()) {
        const points = trace(t, start, i);
        assert.equal(points.length, axisCount(axis));
        assert.equal(points.find((p) => p.value === start[i]).result, t.solve(start).answer);
      }
    }
  }
});

test("两行活性逐项枚举，只有给出指定 Y 读数的局部分配可行", () => {
  check("shared-factor", (q, row, high, a, b) => {
    const records = [
      [30, 2],
      [2, 30],
    ].map(([yA, yB]) => ({ y: [yA, yB][row], z: [yA === 30 ? a : 2, yB === 30 ? b : 2] }));
    const matches = records.filter((record) => record.y === (high ? 30 : 2));
    assert.equal(matches.length, 1);
    assert.equal(
      q.answer,
      matches[0].z.reduce((sum, n) => sum + n),
    );
    assert.deepEqual(
      q.proof.rows.slice(0, 2).map(([, v]) => v[0]),
      matches[0].z,
    );
    assert.equal(q.guide[1].answer, a + b);
    if (a === b) assert.equal(q.answer, a + 2);
  });
});

test("四格表的三级与二级口径只在指定行合并解释", () => {
  const expected = ["0012", "1212", "0022", "0011", "0000"];
  check("sugar-table", (q, card, coarse) => {
    const cells = q.figure.rows.flatMap(([, vs]) => vs);
    assert.deepEqual(
      cells,
      [...expected[card]].map((v) => (coarse ? ["关", "关", "开"] : ["极低", "弱", "强"])[v]),
    );
    const n = coarse ? [1, 1, 1, 3, 3][card] : [1, 1, 1, 1, 2][card];
    assert.equal(q.proof.rows.filter(([, v]) => v[2] === "是*").length, n);
    assert.equal(q.check.answer === 0, n === 1);
  });
});

test("游离信号与停顿可以分离，零起始不记作低读穿", () => {
  check("sensing", (q, free, leader, readout) => {
    const observed = [16, 2, null][readout];
    const predictions = [leader ? 2 : 16, free ? 2 : 16];
    assert.equal(q.check.answer === 0, observed === predictions[0] && observed !== predictions[1]);
    for (const [i, n] of predictions.entries())
      assert.equal(q.proof.rows[i][1][2], observed === null ? "未定" : n === observed ? "相符" : "不符");
    if (!observed) assert.match(q.result, /无定义/);
  });
});

test("枚举十二个信息格，正负记录逐条比对，未知行不加约束", () => {
  check("nested-bars", (q, x, y, z, pattern) => {
    const labels = ["++--", "+++-", "+---", "++?-", "+?--"][pattern];
    const valid = Array.from({ length: 12 }, (_, j) => j + 1).filter((i) =>
      [1, x, y, z].every((l, j) => labels[j] === "?" || i >= l === (labels[j] === "+")),
    );
    assert.equal(q.answer, valid.length);
    assert.deepEqual(
      q.proof.rows.at(-1)[1].filter((v) => v.endsWith("*")),
      valid.map((v) => v + "*"),
    );
  });
});

test("从图中逐格读边界，区分基础表达与沉默覆盖", () => {
  check("boundary", (q, gap, silent) => {
    const map = q.figure.rows[0][1];
    assert.equal(map.indexOf("界"), gap + 1);
    const source = map.indexOf(silent ? "沉默源" : "增强");
    const outcome = ["甲", "乙"].map((name) => {
      const target = map.indexOf(name);
      const blocked = map.slice(Math.min(source, target), Math.max(source, target)).includes("界");
      return silent ? (blocked ? "未被覆盖" : "沉默") : blocked ? "仅基础" : "有增强";
    });
    const hit = silent ? "沉默" : "仅基础";
    assert.equal(q.check.answer === 0, outcome[0] === hit && outcome[1] !== hit);
    assert.deepEqual(
      q.proof.rows.map(([, v]) => v[1]),
      outcome.map((v) => v + "*"),
    );
  });
});

test("靶活性落在门槛上不转换，失活与缺少信号的时序不同", () => {
  const trajectories = [
    [8, 5, 2],
    [8, 8, 7],
    [8, 8, 7],
    [0, 0, 0],
  ];
  check("stage", (q, record, cut) => {
    const series = trajectories[record];
    const first = series.findIndex((v) => v < cut);
    assert.equal(q.check.answer === 0, Math.min(series[0], series[1]) < cut);
    assert.deepEqual(
      q.proof.rows[0][1].map((v) => parseInt(v, 10)),
      series,
    );
    assert.equal(q.proof.rows[2][1].indexOf("转换*"), first);
    if (series.includes(cut)) assert.equal(q.proof.rows[1][1][series.indexOf(cut)], "否");
  });
});

test("模板损失和每份额外产出按增减量复算，有净降、持平和净升", () => {
  const seen = new Set();
  check("opposing-effects", (q, m, v) => {
    const lost = (100 - m) * 10;
    const gained = m * (v - 10);
    close(q.answer, 100 + (gained - lost) / 10);
    assert.equal(q.proof.rows[1][1][2], 1000 + gained - lost);
    seen.add(Math.sign(q.answer - 100));
  });
  assert.deepEqual(seen, new Set([-1, 0, 1]));
});

test("两轮维持逐支展开，反算次轮概率并检查零维持与完全维持", () => {
  check("maintenance", (q, f, m1, m2) => {
    const expected = f + (f * m1) / 100 + (f * m2) / 100 + (f * m1 * m2) / 10000;
    close(q.answer * 4, expected);
    close(((2 * q.answer) / q.proof.rows[0][1][3].slice(0, -1) - 1) * 100, m2);
    close(q.answer, models.get("maintenance").solve([f, m2, m1]).answer);
    if (!m1 && !m2) assert.equal(q.answer, f / 4);
    if (m1 === 100 && m2 === 100) assert.equal(q.answer, f);
    assert.ok(q.answer >= f / 4 && q.answer <= f);
  });
});

test("相邻窗口按总占据量加权，甲窗与合并结果分别验证", () => {
  check("occupancy", (q, a, v, offset, pooled) => {
    const b = offset ? 100 + (100 - a) : 100;
    const w = offset ? 40 + (40 - v) : 40;
    const composition = pooled ? ((v / a) * a) / (a + b) + ((w / b) * b) / (a + b) : v / a;
    close((q.answer / 100) * 0.4, composition);
    assert.equal(q.guide[0].answer === 0, pooled ? b + a === 200 : a === 100);
    if (offset && pooled) assert.equal(q.answer, 100);
    if (a === 60 && v === 24) assert.equal(q.answer, 100);
  });
});

test("从分子数占比还原三类质量，包含质量与数量次序翻转的两类例", () => {
  check("rna-share", (q, m, weight, extra) => {
    const counts = q.proof.rows.slice(0, 3).map(([, v]) => v[2]);
    assert.deepEqual(
      counts.map((v, i) => v * [weight, 4, 1][i]),
      [m, extra, 300],
    );
    close((q.answer / (100 - q.answer)) * (300 + extra / 4) * weight, m);
    if (m === 1200 && weight === 20 && !extra) {
      assert.equal(q.proof.rows[0][1][1], "80.00%");
      close(q.answer, 100 / 6);
    }
  });
});

test("两亲本分别枚举低来源、高来源低态和高来源活跃的九种组合", () => {
  check("paramutation", (q, n, p) => {
    const states = [
      ["低", 100],
      ["高低态", p],
      ["高活跃", 100 - p],
    ];
    let weight = 0;
    for (const [u, a] of states)
      for (const [v, b] of states) {
        if (u === "高活跃" || v === "高活跃" || (u === v && u === "低")) continue;
        weight += a * b;
      }
    assert.equal(q.answer, (n * weight) / 40000);
    if (p === 0) assert.equal(q.answer, 0);
    if (p === 100) assert.equal(q.answer, (3 * n) / 4);
    assert.equal(q.proof.rows[2][1][2], "排除");
  });
});

test("对独立样本列出所有可取的整数，核对严格边界和最小差", () => {
  check("generation-bounds", (q, n, m, p, inclusive) => {
    const older = Array.from({ length: n + 1 }, (_, i) => i).filter(
      (i) => 100 * i >= 35 * n && 100 * i <= 45 * n,
    );
    const newer = Array.from({ length: m + 1 }, (_, i) => i).filter((i) =>
      inclusive ? 100 * i <= p * m : 100 * i < p * m,
    );
    assert.equal(q.answer, Math.min(...older) - Math.max(...newer));
    assert.equal(q.proof.rows[0][1][2], Math.max(...older));
    assert.equal(q.proof.rows[1][1][2], Math.max(...newer));
    assert.equal(q.guide[1].answer === 0, newer.includes((p * m) / 100));
  });
  const q = models.get("generation-bounds");
  assert.deepEqual(
    [0, 1].map((i) => q.solve([200, 120, 10, i]).answer),
    [59, 58],
  );
});
