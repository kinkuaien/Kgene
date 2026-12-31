import assert from "node:assert/strict";
import { test } from "node:test";
import { topics12 } from "../app/explore-12.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

const models = new Map(topics12.map((t) => [t.key.split("/x-")[1], t]));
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

test("第 12 章各专题的控件、题图、精度与逐步推演逐档一致", () => {
  const ends = [0, 8, 16, 31, 46, 60];
  assert.equal(models.size, 12);
  assert.equal(topics12.length, models.size);
  for (const t of topics12) {
    const [, id] = t.key.match(/^C12-U(\d\d)\/x-[a-z]+(?:-[a-z]+)*$/);
    const u = Number(id);
    if (t.key === "C12-U03/x-polarity") assert.deepEqual(t.refs, { guide: [210] });
    else
      assert.ok(
        ends[u] &&
          t.refs.slides?.length &&
          t.refs.slides.every((p) => Number.isInteger(p) && p > ends[u - 1] && p <= ends[u]),
      );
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
      assert.ok(t.metric.trim());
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

test("把甲乙的整百分比两两配对，核对极端差值与恰好等长的边界", () => {
  const signs = new Set();
  check("coverage", (q, a, b, band, upper) => {
    const differences = [];
    for (let i = 20 + 5 * band; i <= 30 + 5 * band; i++)
      for (let j = 22; j <= 25; j++) differences.push((i * a - j * b) / 100);
    const min = Math.min(...differences),
      max = Math.max(...differences);
    assert.equal(q.answer, upper ? max : min);
    assert.equal(parseInt(q.proof.rows[0][1][2], 10), min);
    assert.equal(parseInt(q.proof.rows[1][1][2], 10), max);
    signs.add(Math.sign(q.answer));
    if (!min || !max) assert.match(q.steps[2], /可能等长/);
    if (min < 0 && max > 0) assert.match(q.steps[2], /无法严格排序/);
  });
  assert.deepEqual(signs, new Set([-1, 0, 1]));
});

test("区分结构占比、自主性和四类历史证据，覆盖率相同不算更高", () => {
  const byStructure = [
    [40, 5],
    [8, 28],
    [14, 14],
  ];
  const byFunction = [
    [36, 9],
    [23, 13],
    [19, 9],
  ];
  check("distribution", (q, panel, source, hypothesis) => {
    const [ltr, non] = byStructure[panel];
    assert.equal(q.check.answer === 0, ltr > non && [null, 0, 1, 2, 3][source] === hypothesis);
    const [a, b] = q.stepFigures;
    assert.deepEqual(
      a.items.map(([, v]) => v),
      byStructure[panel],
    );
    assert.deepEqual(
      b.items.map(([, v]) => v),
      byFunction[panel],
    );
    if (!source) assert.match(q.result, /没有覆盖率以外/);
    if (panel === 2) assert.match(q.result, /等于/);
  });
});

test("从表中对照母源记录和生殖系表现，体细胞与生殖系差别本身不判方向", () => {
  check("maternal", (q, phenotype, maternal) => {
    const rows = q.figure.rows.map(([, r]) => r);
    assert.ok(rows.every(([s, g]) => s === "短型" && g === "长型"));
    const expected =
      rows.some((r) => r[2] === "异常" && r[3] === "少") && rows.some((r) => r[2] === "常规" && r[3] === "多");
    assert.equal(q.check.answer === 0, expected);
    if (phenotype < 2 && maternal === 3) assert.match(q.result, /缺少/);
    if (phenotype >= 2) assert.match(q.result, /没有表现出方向差/);
  });
});

test("用整臂记号相对次序核验方向，只有短端或缺记录不能认定双臂", () => {
  check("nested-marks", (q, panel, claim) => {
    const [left, , right] = q.figure.rows[0][1];
    const complete = [left, right].every((v) => v.includes("●") && v.includes("□"));
    const opposite = complete && left === right.split("").reverse().join("");
    assert.equal(q.check.answer === 0, claim ? opposite : complete);
    if (complete) assert.equal(q.figure.rows[1][1][0], q.figure.rows[1][1][2]);
    if (panel === 3) assert.match(q.result, /未知|未记录/);
  });
});

test("极性效应逐项核对共同转录、下游完整和读数降低", () => {
  check("polarity", (q) => {
    const [func, structure, unit] = q.figure.rows.map(([, v]) => v);
    assert.equal(
      q.check.answer === 0,
      unit[1] === unit[2] && structure[2] === "完整" && parseInt(func[2], 10) < 100,
    );
    if (func[2] === "未知") assert.equal(q.proof.rows[2][1][1], "未定");
  });
});

test("枚举所有非负三元组，两项总数确定唯一分配，覆盖全分开和零分开", () => {
  const extremes = new Set();
  check("double-total", (q, n, m, c) => {
    const possible = [];
    for (let start = 0; start <= n; start++)
      for (let held = 0; held <= n - start; held++) {
        const done = n - start - held;
        if (2 * start + held + 2 * done === m && start + 2 * held + 2 * done === c)
          possible.push([start, held, done]);
      }
    assert.equal(possible.length, 1);
    assert.deepEqual(
      q.proof.rows.slice(0, 3).map(([, v]) => parseInt(v[0], 10)),
      possible[0],
    );
    assert.equal(q.answer, possible[0][2]);
    if (!q.answer || q.answer === n) extremes.add(q.answer / n);
  });
  assert.deepEqual(extremes, new Set([0, 1]));
});

test("对有根树的根与外群状态穷举，明确未知外群的平局", () => {
  check("history", (q, tips, out, claim) => {
    const groups = [0, 1];
    const changes = (a, b) => Number(a !== b);
    const scores = groups.map((ancestor) =>
      Math.min(
        ...groups.flatMap((root) =>
          (out ? [out - 1] : groups).map(
            (external) =>
              changes(root, ancestor) +
              changes(root, external) +
              changes(ancestor, tips) +
              changes(ancestor, 1 - tips),
          ),
        ),
      ),
    );
    assert.deepEqual(
      q.proof.rows.map(([, v]) => parseInt(v[3], 10)),
      scores,
    );
    assert.equal(q.check.answer === 0, scores[claim] < scores[1 - claim]);
    if (!out) assert.deepEqual(scores, [1, 1]);
  });
});

test("有抑制先判无色，逐项比较斑色和邻标，未知不当作丢失", () => {
  const color = (suppress, purple) => (suppress ? "无色" : purple ? "紫色" : "褐色");
  check("kernel-evidence", (q, sample, model) => {
    const [inhib, purple] = q.figure.rows[2][1];
    assert.equal(color(inhib === "有", purple === "有效"), q.proof.rows[0][1][0]);
    const [spot, values] = q.figure.rows[3];
    const outcome = model ? color(inhib === "有", true) : color(false, false);
    const marker = model ? "保留" : "丢失";
    assert.equal(
      q.check.answer === 0,
      spot === outcome + "斑" && (values[2] === "未知" || values[2] === marker),
    );
    if (!model && sample === 3) assert.match(q.result, /佐证/);
    if (!model && sample === 4) assert.match(q.result, /矛盾/);
  });
});

test("按互斥的未见斑原因扣除粒数，联合比例只应用一次", () => {
  check("visible-spots", (q, n, profile, r, v) => {
    const missingMarkers = n * [0.75, 0.6, 0.9][profile];
    const eligible = n - missingMarkers;
    const unchanged = (eligible * (100 - r)) / 100;
    const invisible = ((eligible - unchanged) * (100 - v)) / 100;
    assert.equal(q.answer, n - (missingMarkers + unchanged + invisible));
    assert.equal(q.guide[1].answer, eligible);
    if (v === 100) assert.equal(q.answer, q.proof.rows[1][1][2]);
  });
});

test("从杏色图减去中段和另一端，与回复图长度一致", () => {
  check("residual", (q, initial, extra, center) => {
    const end = q.answer - initial;
    assert.ok(end > 0);
    assert.equal(q.answer, initial + extra - center - end);
    assert.equal(q.proof.rows[0][1][2], end);
    assert.equal(q.guide[1].answer, end);
    assert.equal(q.proof.rows[2][1][2], "再现");
  });
});

test("同为成熟连接，缺少 DNA 记录时不能认定为仅加工层变化", () => {
  check("block-origin", (q, sample, claim) => {
    const [original, normal, genome, rna] = q.figure.rows.map(([, values]) => values.join(""));
    const matching = [
      genome === original && genome.includes("旁"),
      genome === normal && genome !== original,
      genome === "未见新连接" && rna !== normal,
      genome === "未见新连接" && rna === normal && q.proof.rows[1][1][2] === "增加",
    ];
    assert.equal(q.check.answer === 0, matching[claim]);
    if (sample === 4) {
      assert.equal(q.check.answer, 1);
      assert.match(q.result, /无记录/);
    }
  });
});

test("按首次重组位置累积补事件，空样本无信息，零重组率为必然", () => {
  check("zero-recombinants", (q, total, miss, p) => {
    const r = p / 100,
      n = total - miss;
    let atLeastOne = 0;
    for (let i = 0; i < n; i++) atLeastOne += (1 - r) ** i * r;
    close(q.answer, 100 - 100 * atLeastOne);
    assert.equal(q.guide[0].answer, n);
    if (!n || !p) assert.equal(q.answer, 100);
    if (!n) assert.match(q.steps[2], /没有提供连锁信息/);
    assert.equal(q.proof.rows[0][1][1], q.answer.toFixed(2) + "%*");
  });
  assert.equal(models.get("zero-recombinants").solve([25, 5, 5]).answer.toFixed(2), "35.85");
});
