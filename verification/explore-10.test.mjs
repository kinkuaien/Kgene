import assert from "node:assert/strict";
import { test } from "node:test";
import { topics10 } from "../app/explore-10.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function topic(name) {
  const t = topics10.find((x) => x.key.endsWith("/x-" + name));
  assert.ok(t, name);
  return t;
}

function settings(t) {
  return t.axes.reduce(
    (rows, axis) =>
      rows.flatMap((x) => Array.from({ length: axisCount(axis) }, (_, i) => [...x, axisValue(axis, i)])),
    [[]],
  );
}

function verifyFrame(f) {
  assert.ok(f.title.trim());
  if (f.items) {
    assert.ok(["pairs", "parts", "path", "bars"].includes(f.kind));
    assert.ok(f.items.length >= 2 && f.items.length <= 8);
    if (f.kind === "parts" || f.kind === "bars") {
      assert.ok(f.items.every(([, v]) => Number.isFinite(v) && v >= 0));
      if (f.kind === "parts") assert.ok(f.items.some(([, v]) => v > 0));
    }
  } else if (f.kind === "tree") {
    assert.ok(f.root && f.rows.length >= 2 && f.rows.length <= 4);
    assert.ok(f.rows.every((row) => row.length === 3 && row.every(Boolean)));
  } else {
    assert.ok(f.rows.length > 0 && f.rows.length <= 8);
    if (f.kind === "table") assert.ok(f.headers.length > 0 && f.headers.length <= 4);
    else assert.equal(f.kind, "tracks");
    for (const [key, values] of f.rows) {
      assert.ok(key.trim());
      if (f.kind === "table") assert.equal(values.length, f.headers.length);
      else assert.ok(values.length >= 2 && values.length <= 12);
      for (const value of values) assert.ok(typeof value === "string" ? value.trim() : Number.isFinite(value));
    }
  }
}

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} 与 ${expected} 不符`);
}

function each(name, verify) {
  const t = topic(name);
  for (const x of settings(t)) verify(t.solve(x), ...x);
}

test("第 10 章各档位的题面、图、引导、错值与舍入一致", () => {
  const bounds = [
    [1, 10],
    [11, 19],
    [20, 26],
    [27, 37],
    [38, 47],
    [48, 57],
    [58, 64],
  ];
  assert.equal(topics10.length, 12);
  assert.equal(new Set(topics10.map((t) => t.key)).size, topics10.length);
  for (const t of topics10) {
    const [, u] = t.key.match(/^C10-U0([1-7])\/x-[a-z]+(?:-[a-z]+)*$/);
    const [lo, hi] = bounds[u - 1];
    assert.ok(t.refs.slides.length && t.refs.slides.every((p) => p >= lo && p <= hi && Number.isInteger(p)));
    assert.ok(t.refs.zh?.length || t.refs.en?.length || t.refs.guide?.length);
    assert.ok(t.axes.length >= 1 && t.axes.length <= 4 && validSettings(t, defaults(t)));
    for (const a of t.axes) {
      assert.ok(axisCount(a) >= 2 && axisCount(a) <= 31);
      if ("step" in a)
        assert.ok(
          [a.min, a.step, a.max, a.start].every(Number.isInteger) &&
            a.step > 0 &&
            (a.max - a.min) % a.step === 0,
        );
    }
    const all = settings(t);
    const answers = new Set(),
      prompts = new Set();
    assert.ok(all.length <= 2000);
    for (const x of all) {
      const q = t.solve(x);
      assert.deepEqual(t.solve([...x]), q);
      assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\[object Object\]/);
      prompts.add(q.prompt);
      assert.ok(q.prompt && q.steps.length >= 3 && q.steps.every((s) => s.trim()));
      assert.equal(q.stepFigures.length, q.steps.length);
      for (const frame of [q.figure, ...q.stepFigures, q.proof]) verifyFrame(frame);
      assert.notDeepEqual(q.figure, q.proof);
      if (t.kind === "reason") {
        answers.add(q.check.answer);
        assert.ok(q.result && q.check.why && [0, 1].includes(q.check.answer));
        assert.equal(new Set(q.check.options).size, 2);
        continue;
      }
      answers.add(q.answer);
      assert.ok(Number.isFinite(q.answer) && q.answer >= 0);
      const digits = q.tolerance ? Math.round(-Math.log10(2 * q.tolerance)) : 0;
      if (digits) {
        const scaled = q.answer * 10 ** digits;
        assert.ok(Math.abs((scaled % 1) - 0.5) > 1e-8);
        assert.ok(Math.abs(q.answer - Number(q.answer.toFixed(digits))) <= q.tolerance);
      } else assert.ok(Number.isInteger(q.answer) && q.tolerance === 0);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2);
      for (const g of q.guide) {
        assert.ok(g.rows.length && g.rows.every((i) => Number.isInteger(i) && q.figure.items[i]));
        assert.ok(checkPoint(g, String(g.answer)));
      }
      assert.ok(q.pitfalls.length);
      for (const [wrong, tip] of q.pitfalls)
        assert.ok(tip.trim() && Number.isFinite(wrong) && Math.abs(wrong - q.answer) > 2 * q.tolerance);
    }
    assert.ok(answers.size >= 2, t.key);
    if (t.kind === "numeric") {
      assert.ok(prompts.size >= 6);
      for (const [i, a] of t.axes.entries()) assert.equal(trace(t, defaults(t), i).length, axisCount(a));
    }
  }
});

test("缺失假说同时受剩余拷贝颜色与独立份数约束", () => {
  each("patch", (q, background, color, record) => {
    const remaining = [["浅色"], []][background];
    const expectedColor = remaining[0] ?? "无色";
    const observedCount = [null, 2 - background, 1 - background][record];
    const compatible =
      ["浅色", "无色"][color] === expectedColor &&
      (observedCount === null || observedCount === remaining.length);
    assert.equal(q.check.answer === 0, compatible);
    assert.equal(q.proof.rows[0][1][0], expectedColor);
    assert.equal(q.proof.rows[1][1][0], remaining.length);
  });
});

test("事件率反算回本代事件，单侧换双侧时每百万次的值减半", () => {
  each("event-rate", (q, n, e, mode, k) => {
    const exposure = q.guide[1].answer;
    assert.equal(exposure, n - e + (mode ? n - e : 0));
    close((q.answer / 1e6) * exposure + 2, k);
    assert.equal(q.guide[0].answer, k - 2);
    assert.equal(q.proof.rows[0][1][2], q.answer.toFixed(2) + "*");
  });
  const solve = (mode) => topic("event-rate").solve([15000, 2000, mode, 10]).answer;
  close(solve(0), solve(1) * 2);
});

test("列举 16 种配子组合，只有两个 as 同时出现才分离出缺陷", () => {
  each("suppression", (q, phase, r, n) => {
    const gametes = ["AS", "As", "aS", "as"];
    const parental = phase ? ["AS", "as"] : ["aS", "As"];
    const weight = (g) => (parental.includes(g) ? 100 - r : r);
    let normal = 0;
    for (const g of gametes) for (const h of gametes) if (/[AS]/.test(g + h)) normal += weight(g) * weight(h);
    assert.equal(q.answer, ((40000 - normal) * n) / 40000);
    assert.equal(q.proof.rows[1][1][1], n - q.answer);
    if (r === 50) assert.equal(q.answer, n / 16);
    if (!r) assert.equal(q.answer, phase ? n / 4 : 0);
  });
});

test("逐条核对四种中间站组合，汇合时不丢失来路", () => {
  each("state-paths", (q, first, middle, last) => {
    const edges = [
      ["13", "24"],
      ["14", "23"],
      ["13", "14", "24"],
      ["13", "23", "24"],
    ][middle];
    const paths = edges.filter(
      ([i, j]) => ["1", "2", "12"][first].includes(i) && ["3", "4", "34"][last].includes(j),
    );
    assert.equal(q.answer, paths.length);
    assert.equal(q.proof.rows[0][1][2], paths.filter((p) => p.endsWith("3")).length);
    assert.equal(q.proof.rows[1][1][2], paths.filter((p) => p.endsWith("4")).length);
  });
});

test("逐层展开等可能类别，六个合子与六个存活者的分母不同", () => {
  each("no-sons", (q, live, n) => {
    const cohort = live ? ["雌甲", "雌乙", "雄乙"] : ["雌甲", "雌乙", "雄甲", "雄乙"];
    let without = 1,
      total = 1;
    for (let i = 0; i < n; i++) {
      without = cohort.reduce((k, c) => k + (c === "雄乙" ? 0 : without), 0);
      total *= cohort.length;
    }
    close(q.answer, (100 * without) / total);
    assert.equal(q.guide[0].answer, cohort.length);
    assert.equal(q.proof.rows[live][1][2], q.answer.toFixed(2) + "*");
  });
  assert.deepEqual(
    [0, 1].map((m) => topic("no-sons").solve([m, 6]).answer.toFixed(2)),
    ["17.80", "8.78"],
  );
});

test("逐份展开两条信息，按型计数并核对双链守恒", () => {
  each("mismatch", (q, old, changed, open) => {
    const copies = "原原".repeat(old) + "改改".repeat(changed) + "原改".repeat(open);
    const ancestral = copies.split("原").length - 1;
    close(q.answer, 100 - (100 * ancestral) / copies.length);
    assert.deepEqual(q.proof.rows[3][1], [ancestral, copies.length - ancestral + "*", copies.length]);
    if (old === changed) assert.equal(q.answer, 50);
  });
});

test("克隆树区分严格祖先、不可排序与不相容的交叉", () => {
  each("lineage", (q) => {
    const observed = new Set(q.figure.rows.map(([, row]) => row.join("")));
    const shared = observed.has("有有"),
      a = observed.has("有无"),
      b = observed.has("无有");
    assert.equal(q.check.answer === 0, shared && a && !b);
    if (!shared) assert.match(q.result, /不同分支/);
    else if (a && b) assert.match(q.result, /无法解释/);
    else if (!a && !b) assert.match(q.result, /甲先或乙先/);
    else if (b) assert.match(q.result, /乙必先/);
  });
});

test("按左右两条继承路径分别扣除失活的拷贝，同份重复只扣一次", () => {
  each("two-copies", (q, branchA, branchB, copy) => {
    const functional = [new Set([0, 1]), new Set([0, 1])];
    for (const i of [[0, 1], [0], [1]][branchA]) functional[i].delete(0);
    functional[branchB].delete(copy);
    assert.equal(
      q.check.answer === 0,
      functional.some((f) => f.size === 0),
    );
    assert.deepEqual(
      q.proof.rows.map(([, r]) => r[2]),
      functional.map((f) => f.size + "*"),
    );
  });
});

test("八分体从四行重数两种中标记，单独读侧翼与姐妹差异", () => {
  each("octad", (q) => {
    const pairs = q.figure.rows.map(([, row]) => row);
    const middle = pairs.flatMap((row) => row.slice(1, 3));
    const a = middle.filter((s) => s === "甲").length;
    const flanks = new Set(pairs.map(([l, , , r]) => l + r));
    const split = pairs.filter(([, x, y]) => x !== y).length;
    assert.equal(q.check.answer === 0, a !== 4 && flanks.has("Lr") && flanks.has("lR"));
    assert.equal(q.proof.rows[0][1][0], `${a}∶${8 - a}*`);
    assert.equal(q.proof.rows[1][1][0], split + " 对");
    if (split === 2) {
      assert.equal(a, 4);
      assert.match(q.result, /分离/);
    }
    if (split === 1) assert.ok(a === 3 || a === 5);
  });
});

test("用三个功能组标签枚举所有归属，顺式异常时不接受反式分组", () => {
  each("complement", (q, ab, bc, ac, control) => {
    let matches = 0;
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++) {
          if (Number(i !== j) === ab && Number(j !== k) === bc && Number(i !== k) === ac) matches++;
        }
    assert.equal(q.check.answer === 0, !control && matches > 0);
    if (control) assert.match(q.result, /顺式/);
    if (!matches) assert.match(q.steps[2], /同组/);
  });
});

test("全体数反算互惠型，合计相同时漏列双标记会使分母增大", () => {
  each("reciprocal", (q, n, w, missing) => {
    const parental = n - w - (missing ? 0 : w);
    const total = parental + w + w;
    close(q.answer, 100 * (1 - parental / total));
    close((total * q.answer) / 200, w);
    assert.deepEqual(
      q.proof.rows.slice(0, 3).map(([, v]) => v[0]),
      [parental, w, w],
    );
    assert.equal(q.guide[1].answer, missing ? 0 : 1);
  });
  for (const w of [1, 4, 16]) {
    const t = topic("reciprocal");
    assert.ok(t.solve([2000, w, 0]).answer > t.solve([2000, w, 1]).answer);
  }
});

test("恢复表逐行尝试四个阻断位置，交叉核对所有相容顺序", () => {
  const sizes = new Set();
  each("missing-order", (q) => {
    let valid = 0;
    assert.equal(new Set(q.proof.rows.map(([s]) => s)).size, 6);
    for (const [label, [verdict]] of q.proof.rows) {
      const order = label.split("→").map((s) => q.figure.headers.indexOf(s));
      assert.deepEqual([...order].sort(), [0, 1, 2]);
      const fits = q.figure.rows.every(([, row]) =>
        [0, 1, 2, 3].some((cut) =>
          order.every((col, i) => row[col] === "?" || row[col] === (i < cut ? "×" : "○")),
        ),
      );
      assert.equal(verdict === "相容*", fits);
      if (fits) valid++;
    }
    sizes.add(valid);
    assert.equal(q.check.answer === 0, valid === 1);
    if (valid === 0) assert.match(q.result, /矛盾/);
    if (valid > 1) assert.match(q.result, /尚未/);
  });
  assert.deepEqual(sizes, new Set([0, 1, 2]));
});
