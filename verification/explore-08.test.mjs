import assert from "node:assert/strict";
import test from "node:test";
import { topics08 } from "../app/explore-08.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function topic(name) {
  const item = topics08.find((t) => t.key === "C08-" + name);
  assert.ok(item, name);
  return item;
}
function* cases(item, pos = 0, values = []) {
  if (pos === item.axes.length) {
    yield values;
    return;
  }
  const a = item.axes[pos];
  for (let i = 0; i < axisCount(a); i++) {
    yield* cases(item, pos + 1, [...values, axisValue(a, i)]);
  }
}
function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} 与独立复算值 ${expected} 不符`);
}
test("8.1 枚举所有未定位信号的去向，核实两端界限和过半结论", () => {
  const item = topic("U01/x-signal-bounds");
  for (const [c, e, u, upper] of cases(item)) {
    const q = item.solve([c, e, u, upper]);
    const shares = Array.from({ length: u + 1 }, (_, i) => ((c + i) / (c + e + u)) * 100);
    close(q.answer, upper ? Math.max(...shares) : Math.min(...shares));
    assert.equal(q.guide[0].answer, c + e + u);
    assert.equal(q.guide[1].answer, upper);
    assert.equal(
      q.steps[2].includes("仍过半"),
      shares.every((x) => x > 50),
    );
    assert.equal(q.proof.rows[1 - upper][1][2].endsWith("*"), false);
    assert.equal(q.proof.rows[upper][1][2], q.answer.toFixed(2) + "%*");
  }
  const boundary = item.solve([100, 70, 30, 0]);
  assert.equal(boundary.answer, 50);
  assert.match(boundary.steps[2], /不能肯定/);
});

test("8.2 形态未分开保持或次序未核对时，不能把两项证据合并", () => {
  const item = topic("U02/x-fold-history");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const rows = q.figure.rows.map(([, row]) => row);
    const supported =
      rows.every(([first, last, seq]) => first === last && seq === "相同") && rows[0][0] !== rows[1][0];
    assert.equal(q.check.answer, supported ? 0 : 1);
    assert.match(
      q.result,
      supported ? /支持同一次序/ : settings[0] ? /无法/ : settings[1] === 1 ? /没有分别保持/ : /尚不清楚/,
    );
    if (settings[1] === 2) assert.match(q.check.why, /缺少后续/);
  }
});

test("8.3 嘌呤与嘧啶相等时仍要逐对核对，并先确认统计的是哪一条链", () => {
  const item = topic("U03/x-pair-test");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const [a, t, g, c] = q.figure.rows[0][1];
    assert.equal(a + g, 50);
    assert.equal(t + c, 50);
    assert.equal(q.check.answer, settings[0] || (a === t && g === c) ? 1 : 0);
    if (settings[0]) {
      assert.deepEqual(q.proof.rows[2][1], [a + t, a + t, g + c, g + c]);
      assert.match(q.result, /互补链/);
    } else if (a === t) {
      assert.match(q.result, /也可能/);
    }
  }
});

test("8.3 从整段总数扣去第一链，独立还原第二链并核对倒数关系", () => {
  const item = topic("U03/x-opposite-ratio");
  for (const [gc, a, g] of cases(item)) {
    const q = item.solve([gc, a, g]);
    const secondA = 100 - gc - a,
      secondC = g,
      secondT = a,
      secondG = gc - g;
    assert.equal(secondA + secondT + secondG + secondC, 100);
    assert.ok(Math.min(secondA, secondC, secondT, secondG) > 0);
    assert.equal(q.guide[0].answer, secondG);
    assert.equal(q.guide[1].answer, secondT + secondG);
    close(q.answer, (secondA + secondC) / (secondT + secondG));
    close(q.answer * q.pitfalls[0][0], 1);
    assert.equal(q.proof.rows[1][1][2], q.answer.toFixed(3) + "*");
  }
});

test("8.3 逐格数轴向间隔，核实完整圈的上下界与端点跨圈的情形", () => {
  const item = topic("U03/x-helix-turns");
  let endpointChanges = 0;
  for (const [length, centres, average] of cases(item)) {
    const q = item.solve([length, centres, average]);
    let n = centres;
    for (let x = 34; x <= length * 10; x += 34) n++;
    const cost = average ? 104 : 100;
    assert.equal(q.guide[0].answer, n - centres);
    assert.equal(q.guide[1].answer, centres);
    assert.ok(q.answer * cost <= n * 10 && (q.answer + 1) * cost > n * 10);
    assert.equal(q.proof.rows[2][1][1], n + "*");
    if (centres && item.solve([length, 0, average]).answer !== q.answer) endpointChanges++;
  }
  assert.ok(endpointChanges > 0);
  assert.equal(item.solve([306, 0, 0]).answer, 9);
  assert.equal(item.solve([714, 1, 1]).answer, 20);
});

test("8.3 用读点反推半程信号，两端的剩余变化量应相等", () => {
  const item = topic("U03/x-curve-midpoint");
  for (const [base, plateau, left, span] of cases(item)) {
    const q = item.solve([base, plateau, left, span]);
    assert.ok(base < 20 && plateau > 80);
    assert.ok(q.answer > left && q.answer < left + span);
    const signal = 80 - ((left + span - q.answer) * 60) / span;
    close(signal - base, plateau - signal);
    close(signal, q.guide[0].answer);
    assert.equal(q.guide[1].answer, Number(q.answer > left + span / 2));
    close(q.answer * 10, Math.round(q.answer * 10));
    assert.equal(q.proof.rows[1][1][0], q.answer.toFixed(1) + "*");
  }
});

test("8.4 在摊开的图上逐段数相邻格，换成两条链恰少一处连接", () => {
  const item = topic("U04/x-backbone-links");
  for (const [pairs, free, two] of cases(item)) {
    const q = item.solve([pairs, free, two]);
    const rows = q.stepFigures[0].rows.map(([, row]) => row);
    const cells = rows.flat();
    assert.equal(rows.length, two + 1);
    assert.equal(cells.filter((s) => s === "散").length, free);
    for (let i = 1; i <= pairs; i++) assert.equal(cells.filter((s) => s === "对" + i).length, 2);
    assert.equal(q.guide[0].answer, cells.length - free);
    const edges = rows.flatMap((row) => row.slice(1).map((x, i) => [row[i], x]));
    assert.equal(q.answer, edges.length);
    assert.equal(item.solve([pairs, free, 0]).answer - item.solve([pairs, free, 1]).answer, 1);
  }
});

test("8.5 由总质量换算全部碱基对，核实复制前后每核质量和核数", () => {
  const item = topic("U05/x-genome-mass");
  for (const [size, total, stage] of cases(item)) {
    const q = item.solve([size, total, stage]);
    const allPairs = ((total * 1e-12) / 660) * 6e23;
    const perNucleus = allPairs / q.answer / 1e8;
    close(perNucleus, size * 2 ** stage);
    close(Number(q.proof.rows[0][1][2]) * q.answer, total);
    close((q.guide[0].answer * allPairs) / (size * 1e8), total);
    assert.ok(Number.isSafeInteger(q.answer));
    if (stage === 2) assert.equal(q.answer * 2, item.solve([size, total, 1]).answer);
  }
});

test("8.5 从两行纸带和端点图独立判断转动约束，正负号不代表局部手性", () => {
  const item = topic("U05/x-axis-writhe");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const [natural, observed, ends] = q.figure.rows.map(([, row]) => row);
    const diff = observed.length - natural.length;
    const remain = ends.includes("自由") ? 0 : diff;
    assert.equal(q.check.answer, remain ? 0 : 1);
    assert.equal(Number(q.proof.rows[0][1].split(" ")[0]), diff);
    assert.equal(q.proof.rows[1][2], remain ? "保留偏差" : "无额外约束");
    if (remain) assert.match(q.result, remain > 0 ? /正偏差/ : /负偏差/);
    else if (!diff) assert.match(q.result, /一致/);
    else assert.match(q.result, /自由端/);
  }
});

test("8.5 从终长反求题设中的倍数，切换参照后两种终长之比恰好为首层倍数", () => {
  const item = topic("U05/x-compaction");
  for (const [length, first, second, cumulative] of cases(item)) {
    const q = item.solve([length, first, second, cumulative]);
    const l1 = q.guide[0].answer;
    close(l1 * first, length);
    close(q.answer * second, cumulative ? length : l1);
    close(length / q.answer, q.proof.rows[2][1][1].slice(0, -1));
    assert.ok(q.answer < l1);
    const alt = item.solve([length, first, second, 1 - cumulative]);
    close(cumulative ? q.answer / alt.answer : alt.answer / q.answer, first);
    close(q.pitfalls[0][0], alt.answer);
  }
});

test("8.6 从每个区域允许的停止位置出发，枚举能同时出现的所有边际总数", () => {
  const item = topic("U06/x-silencing-front");
  const outcomes = new Map();
  for (const [reverse, barrier, a, b] of cases(item)) {
    const q = item.solve([reverse, barrier, a, b]);
    const route = q.stepFigures[0].rows[0][1].map((v) => v.replace("*", ""));
    const id = route.join();
    if (!outcomes.has(id)) {
      const states = route
        .slice(0, route.indexOf("屏障"))
        .map((_, i) => ["甲", "乙"].map((name) => Number(route.indexOf(name) <= i)));
      let totals = new Set(["0,0"]);
      for (let i = 0; i < 40; i++) {
        const next = new Set();
        for (const pair of totals) {
          const [x, y] = pair.split(",").map(Number);
          for (const [dx, dy] of states) next.add([x + dx, y + dy].join());
        }
        totals = next;
      }
      outcomes.set(id, totals);
    }
    const possible = outcomes.get(id).has([a, b].join());
    assert.equal(q.check.answer, possible ? 0 : 1);
    assert.equal(route[1], reverse ? "乙" : "甲");
    assert.equal(route.indexOf("屏障"), barrier ? 2 : 3);
    const row = q.proof.rows[0][1].map((x) => Number(String(x).replace("*", "")));
    if (possible) {
      const [neither, near, far, both] = row;
      assert.equal(near + both, reverse ? b : a);
      assert.equal(far + both, reverse ? a : b);
      assert.equal(far, 0);
      assert.equal(neither + near + far + both, 40);
      if (barrier) assert.equal(both, 0);
    } else {
      assert.ok(row[2] > 0);
      assert.equal(row[0] - row[1], row[2]);
    }
  }
});

test("8.6 分开核对净损失和保护线索，先短后恢复与缺少记录各有不同的含义", () => {
  const item = topic("U06/x-end-protection");
  for (const [shape, record, claim] of cases(item)) {
    const q = item.solve([shape, record, claim]);
    const [initial, middle, final, joins] = q.figure.rows[0][1];
    const net = final - middle + (middle - initial);
    assert.equal(q.check.answer, Number(claim ? joins !== "图中可见" : net >= 0));
    if (shape === 2) assert.ok(net === 0 && middle < initial);
    if (record === 2) assert.match(q.steps[1], /没有记录/);
    if (record === 1) assert.match(q.steps[1], /没有看到/);
    const swap = item.solve(claim ? [(shape + 1) % 3, record, claim] : [shape, (record + 1) % 3, claim]);
    assert.equal(swap.check.answer, q.check.answer);
    assert.equal(swap.result, q.result);
  }
});

test("第 08 章所有条件下的图示、判分精度、换数和分步提示相符", () => {
  const keys = new Set();
  for (const item of topics08) {
    assert.match(item.key, /^C08-U\d{2}\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.ok(!keys.has(item.key), item.key);
    keys.add(item.key);
    assert.ok(item.axes.length >= 1 && item.axes.length <= 4);
    assert.ok(item.refs.zh?.length || item.refs.en?.length || item.refs.guide?.length);
    const start = defaults(item);
    assert.ok(validSettings(item, start));
    for (const [i, axis] of item.axes.entries()) {
      assert.ok(axisCount(axis) >= 2 && axisCount(axis) <= 31);
      if ("step" in axis) {
        assert.ok(Number.isSafeInteger(axis.step) && axis.step > 0);
        assert.equal(axisValue(axis, axisCount(axis) - 1), axis.max);
      }
      if (item.kind === "numeric") {
        for (const point of trace(item, start, i)) {
          const v = start.slice();
          v[i] = point.value;
          assert.equal(point.result, item.solve(v).answer);
        }
      }
    }
    const prompts = new Set(),
      answers = new Set();
    for (const values of cases(item)) {
      const q = item.solve(values);
      const id = item.key + " " + values.join();
      assert.ok(validSettings(item, values), id);
      prompts.add(q.prompt);
      assert.ok(q.steps.length >= 3, id);
      assert.equal(q.steps.length, q.stepFigures.length, id);
      for (const f of [q.figure, ...q.stepFigures, q.proof]) {
        if (f.kind === "table" || f.kind === "tracks") {
          assert.ok(f.rows.length >= 1 && f.rows.length <= 8, id);
          for (const [, cells] of f.rows) {
            if (f.kind === "tracks") assert.ok(cells.length >= 2 && cells.length <= 12, id);
            else assert.ok(cells.length === f.headers.length && cells.length > 0 && cells.length <= 4, id);
          }
        } else if (f.kind === "tree") {
          assert.ok(f.rows.length >= 2 && f.rows.length <= 4 && f.rows.every((r) => r.length === 3), id);
        } else {
          assert.ok(f.items.length >= 2 && f.items.length <= 8, id);
          if (f.kind === "parts" || f.kind === "bars")
            assert.ok(
              f.items.every(([, v]) => Number.isFinite(v) && v >= 0),
              id,
            );
        }
      }
      if (item.kind === "reason") {
        answers.add(q.check.answer);
        assert.ok(q.check.options[q.check.answer] && q.check.why && q.result, id);
        continue;
      }
      const digits = q.tolerance ? Math.round(-Math.log10(2 * q.tolerance)) : 0;
      const printed = q.answer.toFixed(digits);
      answers.add(printed);
      assert.ok(Number.isFinite(q.answer) && Math.abs(+printed - q.answer) <= q.tolerance, id);
      assert.ok(Math.abs(+printed - q.answer) * 10 ** digits < 0.5 - 1e-9, id);
      if (!digits) assert.equal(q.tolerance, 0, id);
      assert.ok(q.guide.length >= 1 && q.guide.length <= 2, id);
      for (const point of q.guide) {
        assert.ok(point.rows.length && point.rows.every((i) => Number.isInteger(i) && q.figure.items[i]), id);
        const text = point.kind === "choice" ? String(point.answer) : point.answer.toFixed(point.digits);
        assert.ok(checkPoint(point, text), id);
        if (point.kind === "number") assert.notEqual(point.answer, q.answer, id);
      }
      assert.ok(q.pitfalls.length, id);
      for (const [i, [v, why]] of q.pitfalls.entries()) {
        assert.ok(why && Number.isFinite(v) && Math.abs(v - q.answer) > 2 * q.tolerance, id);
        assert.ok(
          q.pitfalls.slice(0, i).every(([u]) => Math.abs(v - u) > 2 * q.tolerance),
          id,
        );
      }
    }
    assert.ok(prompts.size >= (item.kind === "numeric" ? 6 : 2), item.key);
    assert.ok(answers.size >= 2, item.key);
  }
});
