import { test } from "node:test";
import assert from "node:assert/strict";
import { topics18 } from "../app/explore-18.ts";
import { axisCount, axisValue } from "../app/explore-kit.ts";
import { checkDrill } from "../app/drills.ts";

const byName = (key) => topics18.find((t) => t.key.endsWith("/x-" + key));
function grid(t) {
  return t.axes.reduce(
    (prior, axis) =>
      prior.flatMap((args) => Array.from({ length: axisCount(axis) }, (_, i) => [...args, axisValue(axis, i)])),
    [[]],
  );
}

test("整百分比的上下界用逐个整数试填，含上界恰好是整数的情形", () => {
  const t = byName("rounded-count");
  for (const args of grid(t)) {
    const [n, p, upper] = args,
      size = parseInt(t.axes[0].labels[n]),
      reading = parseInt(t.axes[1].labels[p]);
    const candidates = Array.from({ length: size + 1 }, (_, k) => k).filter(
      (k) => Math.round((100 * k) / size) === reading,
    );
    const q = t.solve(args);
    assert.ok(candidates.length >= 2);
    assert.equal(q.answer, upper ? candidates.at(-1) : candidates[0]);
    assert.ok(checkDrill(q, String(q.answer)));
    assert.ok(!checkDrill(q, String(q.answer + (upper ? 1 : -1))));
  }
  assert.equal(t.solve([5, 7, 0]).answer, 1189);
  assert.equal(t.solve([5, 7, 1]).answer, 1207);
  assert.ok(!checkDrill(t.solve([5, 7, 0]), "1186"));
});

test("未知结局逐人补齐，枚举所有可能的登记组占比", () => {
  const t = byName("unobserved");
  for (const args of grid(t)) {
    const [n, observed, missing, upper] = args;
    const values = Array.from({ length: missing + 1 }, (_, i) => (100 * (observed + i)) / n);
    const low = Math.min(...values),
      high = Math.max(...values);
    const q = t.solve(args);
    assert.ok(Math.abs(high - low - (100 * missing) / n) < 1e-10);
    assert.equal(q.answer, upper ? high : low);
    assert.equal(q.guide[0].answer, n - observed - missing);
    assert.equal(q.guide[1].answer, upper);
    assert.ok(q.pitfalls.every(([x]) => !checkDrill(q, String(x))));
  }
});

test("逆推权重逐项代回，允许一类权重为零。零次概率与至少一次互补", () => {
  const wt = byName("infer-weight");
  for (const args of grid(wt)) {
    const [r, l, m] = args,
      q = wt.solve(args),
      w = q.answer / 100;
    assert.ok(w >= 0 && w <= 1);
    assert.ok(Math.abs(w * r + (1 - w) * l - m) < 1e-10);
    assert.ok(q.pitfalls.every(([x]) => !checkDrill(q, String(x))));
  }
  const t = byName("empty-sample");
  let allDark = 1;
  for (let n = 1; n <= 20; n++) {
    allDark = (allDark * 3) / 4;
    if (n < 4) continue;
    const zero = t.solve([n, 0]),
      other = t.solve([n, 1]);
    assert.equal(zero.answer, 100 * allDark);
    assert.ok(Math.abs(100 - zero.answer - other.answer) < 1e-10);
  }
});

test("两个标记每型的反例与四类证据的判别", () => {
  const member = byName("shared-type");
  for (const [i, j] of grid(member)) {
    const q = member.solve([i, j]);
    assert.equal(q.check.answer, i);
    assert.equal(
      q.stepFigures[0].rows.reduce((s, [, x]) => s + x[0], 0),
      [
        [3, 3, 5],
        [5, 1, 5],
      ][i][j],
    );
  }
  const e = byName("evidence-level");
  assert.deepEqual(
    grid(e).map((x) => {
      const { check: c } = e.solve(x);
      return c.options[c.answer];
    }),
    ["登记项目的构成", "转录本的组成", "个案的观察结局", "资料的完整程度"],
  );
});
