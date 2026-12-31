import assert from "node:assert/strict";
import { test } from "node:test";
import { topics17 } from "../app/explore-17.ts";
import { axisCount, axisValue, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function topic(slug) {
  const item = topics17.find((t) => t.key.endsWith("/x-" + slug));
  assert.ok(item, slug);
  return item;
}
function* settings({ axes }, i = 0, values = []) {
  if (i === axes.length) {
    yield values;
    return;
  }
  const a = axes[i];
  for (let j = 0; j < axisCount(a); j++) {
    yield* settings({ axes }, i + 1, [...values, axisValue(a, j)]);
  }
}
function each(slug, check) {
  const model = topic(slug);
  for (const x of settings(model)) {
    try {
      check(model.solve(x), x);
    } catch (err) {
      err.message = slug + " " + JSON.stringify(x) + "\n" + err.message;
      throw err;
    }
  }
}
function near(actual, expected, eps = 1e-10) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= eps, actual + " ≠ " + expected);
}

test("双向变化与隐性型贡献降低分别代回递推式，下一代频率不变", () => {
  each("mutation-balance", (s, [count, selection, loss]) => {
    const u = count / 10000,
      k = loss / 100;
    const q = s.answer / 100;
    assert(q > 0 && q < 1);
    const contribution = (1 - q) ** 2 + 2 * q * (1 - q) + q * q * (1 - k);
    const carry = q * (1 - q) + q * q * (1 - k);
    const next = selection ? (carry + u * (contribution - carry)) / contribution : q * (1 - k) + (1 - q) * u;
    near(q, next, 1e-13);
    near(s.guide[0].answer, u);
    assert.equal(s.guide[1].answer, selection);
    near(parseFloat(s.proof.rows[3][1][0]), 100 * next, 0.00000051);
  });
});

test("合表偏离与两地频率的加权方差一致，同频时偏离为零", () => {
  each("pooled-fit", (s, [a, b, n, m]) => {
    const N = n + m,
      p = (a * n + b * m) / (100 * N);
    const variance = ((n * m) / N ** 2) * ((a - b) / 100) ** 2;
    near(s.answer, N * (variance / (p * (1 - p))) ** 2);
    if (a === b) assert.equal(s.answer, 0);
    const obs = s.proof.rows.map((r) => r[1][0]);
    assert.equal(obs[0] + obs[1] + obs[2], N);
    near(obs[1], 2 * N * (p * (1 - p) - variance));
    near(s.guide[0].answer, 2 * N * p);
    assert.equal(s.guide[1].answer, 1);
    assert(s.proof.rows.every((r) => Number(r[1][1]) > 5));
    assert.equal(s.steps.at(-1).includes("拒绝单一群体"), s.answer > 3.841);
  });
});

test("三等位反推还原有序配子对，表型和杂合率都可由九格直接计数", () => {
  each("three-alleles", (s, [i, j, target]) => {
    const blocks = ["A".repeat(3 - j), "B".repeat(5 + j - i), "O".repeat(2 + i)].join("");
    const totals = { AA: 0, AO: 0, BB: 0, BO: 0, AB: 0, OO: 0 };
    for (const a of blocks) for (const b of blocks) totals[[a, b].sort().join("")]++;
    const { AA, AO, BB, BO, AB, OO } = totals;
    assert.equal(s.figure.items[0][1], OO + "%");
    assert.equal(s.figure.items[1][1], BB + BO + "%");
    assert.equal(s.answer, [AB, AA + AO, AO + BO + AB][target]);
    for (const [name, [v]] of s.proof.rows) assert.equal(parseFloat(v), totals[name]);
    assert.equal(s.guide[1].answer, 10 * (blocks.length - blocks.indexOf("B")));
  });
});

test("独立配对按两边可用类型重新归一，九格中只取中间一格", () => {
  each("pairing", (s, [white, restricted]) => {
    const root = Math.sqrt(white);
    const weights = [(10 - root) ** 2, 2 * root * (10 - root), restricted ? 0 : white];
    const all = weights.flatMap((a) => weights.map((b) => a * b));
    near(s.answer, (100 * all[4]) / all.reduce((sum, x) => sum + x));
    near(
      s.guide[0].answer,
      weights.reduce((sum, x) => sum + x),
    );
    near(
      s.proof.rows.flatMap(([, cells]) => cells.map(parseFloat)).reduce((sum, x) => sum + x),
      100,
      0.0052,
    );
    if (restricted) assert(s.answer > topic("pairing").solve([white, 0]).answer);
  });
});

test("分别追踪每位祖先的两份拷贝，独立求和核对 F", () => {
  each("ancestral-paths", (s, [a, b, k]) => {
    const slots = (k + 1) * 2;
    const throughOneCopy = 1 / 2 ** (a + 1) / 2 ** (b + 1);
    near(s.answer, 100 * slots * throughOneCopy);
    assert.equal(s.stepFigures[0].rows[0][1].length, a + 1);
    assert.equal(s.stepFigures[0].rows[1][1].length, b + 1);
    assert.equal(s.guide[0].answer, a + b);
    assert.equal(s.answer, topic("ancestral-paths").solve([b, a, k]).answer);
  });
  assert.equal(topic("ancestral-paths").solve([2, 2, 1]).answer, 6.25);
  assert.equal(topic("ancestral-paths").solve([1, 1, 0]).answer, 12.5);
});

test("用半合组的标记频率重组 XX 四格，按两性个体数还原全群斑纹率", () => {
  each("sex-specific", (s, [F, dominant, W]) => {
    const m = s.guide[1].answer / 100;
    const females = m * m + (dominant ? 2 * m * (1 - m) : 0);
    near(females, F / 100);
    near(s.answer, W * females + (100 - W) * m);
    assert.equal(s.guide[0].answer, dominant);
    assert.equal(s.answer > F, !dominant);
    const complement = topic("sex-specific").solve([100 - F, 1 - dominant, W]);
    near(complement.answer + s.answer, 100);
  });
});

test("由群体间的频率方差递推群体内平均杂合度，对换 A 和 a 不改变结果", () => {
  each("neutral-diversity", (s, [t, n, P]) => {
    const p = P / 100,
      variation = p * (1 - p);
    let variance = 0;
    for (let i = 0; i < t; i++) variance += (variation - variance) / (2 * n);
    near(s.answer, 200 * (variation - variance));
    near(s.answer, topic("neutral-diversity").solve([t, n, 100 - P]).answer);
    near(s.guide[0].answer, 200 * variation);
    assert(s.answer > 0 && s.answer < s.guide[0].answer);
    assert(s.proof.rows.every(([, cells]) => cells[0] === P));
  });
});

test("按等位基因的边际贡献逐代更新，同时核对零分情形的闭式解", () => {
  each("weighted-generations", (s, [t, Q, mode, low]) => {
    const [AA, Aa, aa] = [
      [10, 10, low],
      [low, low, 10],
      [low, 10, 4],
    ][mode];
    let a = Q / 100;
    for (let i = 0; i < t; i++) {
      const A = 1 - a;
      const carriedA = A * (A * AA + a * Aa);
      const carrieda = a * (A * Aa + a * aa);
      a = carrieda / (carrieda + carriedA);
      near(parseFloat(s.proof.rows[i + 1][1][0]), 100 * a, 0.000051);
      if (mode === 0 && low === 0) near(1 / a, 100 / Q + i + 1);
      if (mode === 1 && low === 0) assert.equal(a, 1);
    }
    near(s.answer, 100 * a * a);
    near(s.guide[0].answer, 1 - low / 10);
  });
});
test("先按三型逐类数 a，再对 2N 份独立相乘，零降幅退化到中性抽样", () => {
  each("selection-drift", (s, [copies, n, S]) => {
    const other = 2 * n - copies;
    const AA = copies ** 2,
      Aa = 2 * copies * other,
      aa = (other ** 2 * (100 - S)) / 100;
    const miss = (2 * aa + Aa) / (2 * (AA + Aa + aa));
    let chance = 100;
    for (let i = 0; i < n; i++) chance *= miss * miss;
    near(s.answer, chance);
    const neutral = 100 * (other / (2 * n)) ** (2 * n);
    if (S === 0) near(s.answer, neutral);
    else assert(s.answer > 0 && s.answer < neutral);
    assert.equal(s.guide[0].answer, other);
  });
});

test("从解得的时间分别沿两支累加，换口径后差异数可原样复现", () => {
  each("molecular-clock", (s, [D, L, r, both]) => {
    const perBranch = r / (both ? 2 : 1);
    const alongOne = (s.answer * L * perBranch) / 1000;
    near(alongOne, D / 2);
    near(s.proof.rows[0][1][1], alongOne);
    near(parseFloat(s.proof.rows[2][1][1]), 2 * alongOne);
    assert.equal(s.guide[1].answer, 1 - both);
    near(topic("molecular-clock").solve([D, L, r, 1 - both]).answer, s.answer * (both ? 0.5 : 2));
  });
});
test("只有相遇和同批合子组成连续记录，才从具体事件复算成体比例", () => {
  each("isolation-units", (s, [groups, foreign, a, b]) => {
    if (!groups && !foreign) {
      const adults = Array.from({ length: a / 10 }, () => b / 10).reduce((v, x) => v + x);
      assert.equal(s.check.answer, 0);
      assert.equal(s.proof.rows.at(-1)[1][1], adults + "%*");
    } else {
      assert.equal(s.check.answer, 1);
      assert.match(s.result, /不能确定/);
      assert.match(s.proof.rows.at(-1)[1][1], /无法确定/);
      if (groups) assert.match(s.check.why, /逐次相遇/);
      if (foreign) assert.match(s.check.why, /另一批/);
    }
  });
});
test("枚举时间窗内所有整数对，包括恰好相接的端点", () => {
  each("coalescence", (s, [split, ancestor, d]) => {
    let possible = false;
    for (let i = split - d; i <= split + d; i++)
      for (let j = ancestor - d; j <= ancestor + d; j++) if (j >= i) possible = true;
    assert.equal(s.check.answer, Number(possible));
    assert.equal(s.result.includes("不能排除"), possible);
    if (ancestor + d === split - d) assert.match(s.check.why, /同一端点/);
    for (const [i, value] of [
      [1, split],
      [2, ancestor],
    ]) {
      const marks = s.figure.rows[i][1].flatMap((x, j) => (x === "●*" ? [j + 1] : []));
      assert.deepEqual(
        marks,
        Array.from({ length: 2 * d + 1 }, (_, k) => value - d + k),
      );
    }
  });
});

function checkFigure(f) {
  assert.ok(f.title.trim());
  const rows = f.rows ?? f.items;
  assert(rows.length >= 1 && rows.length <= 8);
  if (f.kind === "tree") {
    assert(f.root && rows.length >= 2 && rows.length <= 4);
    assert(rows.every((r) => r.length === 3 && r.every((x) => x.trim())));
  } else if (f.kind === "table") {
    assert(f.headers.length >= 1 && f.headers.length <= 4);
    assert(rows.every(([, r]) => r.length === f.headers.length));
  } else if (f.kind === "tracks") {
    assert(rows.every(([, r]) => r.length >= 2 && r.length <= 12));
  } else {
    assert(rows.length >= 2);
    if (f.focus) assert(f.focus.every((i) => rows[i]));
    if (["parts", "bars"].includes(f.kind)) assert(rows.every(([, v]) => Number.isFinite(v) && v >= 0));
    if (f.kind === "parts") assert(rows.some(([, v]) => v > 0));
  }
  for (const v of rows.flat(Infinity)) assert(typeof v === "number" ? Number.isFinite(v) : v.trim());
}
test("全量核对控件、逐步图、分步作答、错值提示和判分边界", () => {
  const keys = new Set();
  for (const t of topics17) {
    assert.match(t.key, /^C17-U0[1-8]\/x-[a-z]+(-[a-z]+)*$/);
    assert(!keys.has(t.key));
    keys.add(t.key);
    assert(t.axes.length >= 1 && t.axes.length <= 4);
    assert(
      validSettings(
        t,
        t.axes.map((a) => a.start),
      ),
    );
    assert(t.refs.en || t.refs.zh || t.refs.guide);
    for (const a of t.axes) {
      assert(axisCount(a) >= 2 && axisCount(a) <= 31);
      if ("step" in a) assert(a.step > 0 && axisValue(a, axisCount(a) - 1) === a.max);
    }
    const prompts = new Set(),
      answers = new Set();
    let count = 0;
    each(t.key.split("/x-")[1], (s, x) => {
      count++;
      assert(validSettings(t, x));
      prompts.add(s.prompt);
      assert(s.steps.length >= 3 && s.steps.length === s.stepFigures.length);
      for (const f of [s.figure, ...s.stepFigures, s.proof]) checkFigure(f);
      const displayed = [
        s.prompt,
        s.figure,
        s.steps,
        s.stepFigures,
        s.proof,
        s.result,
        s.check,
        s.guide?.map((g) => g.why),
      ];
      assert.doesNotMatch(JSON.stringify(displayed), /undefined|NaN|Infinity|\d\.\d{10,}/);
      if (t.kind === "reason") {
        assert(s.check.ask && s.check.why && s.result);
        assert.equal(new Set(s.check.options).size, 2);
        assert(s.check.options[s.check.answer]);
        answers.add(s.check.answer);
        return;
      }
      assert(Number.isFinite(s.answer) && s.tolerance >= 0);
      const digits = s.tolerance ? Math.round(-Math.log10(2 * s.tolerance)) : 0;
      const formatted = s.answer.toFixed(digits);
      assert(Math.abs(+formatted - s.answer) <= s.tolerance);
      assert(Math.abs(((s.answer * 10 ** digits) % 1) - 0.5) > 1e-8, "舍入中点");
      answers.add(formatted);
      assert(s.guide.length >= 1 && s.guide.length <= 2);
      for (const p of s.guide) {
        assert(p.rows.length && p.rows.every((i) => s.figure.items[i]));
        if (p.kind === "number" && p.unit === s.unit) assert(Math.abs(p.answer - s.answer) > s.tolerance);
        assert(checkPoint(p, p.kind === "choice" ? String(p.answer) : p.answer.toFixed(p.digits)));
      }
      assert(s.pitfalls.length);
      for (const [wrong, why] of s.pitfalls)
        assert(Number.isFinite(wrong) && Math.abs(wrong - s.answer) > s.tolerance && why);
    });
    assert(count <= 2000 && answers.size >= 2, t.key);
    if (t.kind === "numeric") assert(prompts.size >= 6);
  }
});
