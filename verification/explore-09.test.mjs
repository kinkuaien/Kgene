import assert from "node:assert/strict";
import test from "node:test";
import { topics09 } from "../app/explore-09.ts";
import { axisCount, axisValue, defaults, trace, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function topic(name) {
  const item = topics09.find((t) => t.key === "C09-" + name);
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
test("9.1 逐格追踪所有深浅标记，逐轮复核三类双链及姐妹分配", () => {
  const item = topic("U01/x-color-history");
  for (const [n, ...colors] of cases(item)) {
    const q = item.solve([n, ...colors]);
    let copies = Array.from({ length: n }, () => [0, 0]);
    colors.forEach((color, i) => {
      copies = copies.flatMap(([a, b]) => [
        [a, color],
        [b, color],
      ]);
      const groups = [0, 0, 0];
      for (const [a, b] of copies) groups[a + b]++;
      const shown = q.proof.rows[i][1].map((v) => Number(String(v).replace("*", "")));
      assert.deepEqual(shown, [...groups, copies.length]);
      if (i === 1) {
        const sisters = copies.slice(0, 2);
        assert.equal(q.guide[0].answer, Number(!sisters.every((row) => row.includes(1))));
        assert.deepEqual(
          q.stepFigures[0].rows.map(([, row]) => row.map((c) => Number(c.includes("深")))),
          sisters,
        );
      }
    });
    assert.equal(q.answer, copies.filter(([a, b]) => a !== b).length);
    assert.equal(q.guide[1].answer, 1 - colors[2]);
  }
});

test("9.1 从每轮新格逐项相加，区分末轮、累计及终局存量", () => {
  const item = topic("U01/x-new-counts");
  for (const [m, t, n, scope] of cases(item)) {
    const q = item.solve([m, t, n, scope]);
    const initial = ((240 - 2 * t) / 2) * m;
    const increments = [];
    let total = initial;
    for (let i = 0; i < n; i++) {
      increments.push(total);
      total += increments[i];
      assert.equal(q.stepFigures[1].rows[i + 1][1][1] * q.guide[0].answer, increments[i]);
    }
    const added = increments.reduce((x, y) => x + y);
    assert.equal(q.answer, [increments.at(-1), added, total][scope]);
    assert.equal(q.guide[1].answer * q.guide[0].answer, q.answer);
    assert.equal(total - added, initial);
    assert.equal(q.pitfalls[0][0] + q.pitfalls[1][0] + q.answer, total + added + increments.at(-1));
  }
});

test("9.2 半格采样每个坐标，按两种图形的最短路确认最先全覆盖的整拍", () => {
  const item = topic("U02/x-last-point");
  for (const settings of cases(item)) {
    const [a, b, v, ring] = settings;
    const q = item.solve(settings);
    const dist = (x, origin) => {
      const direct = Math.abs(origin - x);
      return ring ? Math.min(direct, 100 - direct) : direct;
    };
    const times = Array.from({ length: 201 }, (_, i) => Math.min(dist(i / 2, a), dist(i / 2, b)) / v);
    assert.ok(times.every((t) => t <= q.answer));
    assert.ok(times.some((t) => t > q.answer - 1));
    assert.equal(q.guide[1].answer, Number(times[a + b] !== Math.max(...times)));
    const needed = q.guide[0].answer;
    assert.ok((needed - 1) * 10 * v < 100 && needed * 10 * v >= 100);
    if (needed > 2) assert.ok(q.answer > 5);
  }
});

test("9.2 分别用短片逐段覆盖两轨，检验整除、余片和是否计入连续轨道", () => {
  const item = topic("U02/x-separate-runs");
  function pieces(size, limit) {
    const counts = [0];
    for (let k = 1; k <= size; k++) counts.push(1 + Math.min(...counts.slice(-limit)));
    return counts[size];
  }
  for (const settings of cases(item)) {
    const [a, b, max, all] = settings;
    const q = item.solve(settings);
    const need = pieces(a, max) + pieces(b, max);
    assert.equal(q.answer, need + (all ? 2 : 0));
    assert.equal(q.guide[1].answer, Number(pieces(a + b, max) === need));
    q.stepFigures[0].rows.forEach(([, row], i) => {
      const [prior, span, tail] = row;
      const last = Number(tail.slice(0, -1));
      assert.ok(last >= 1 && last <= max);
      assert.equal(span, prior * max);
      assert.equal(span + last, i ? b : a);
    });
  }
});

test("9.3 用来源块对齐图复核整块缺失、同位变化和尾段，等长也能排除仅剪接", () => {
  const item = topic("U03/x-aligned-blocks");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const [before, after] = q.figure.rows.map(([, r]) => r);
    const hasTail = after.at(-1) === "尾";
    const lost = before
      .slice(0, 5)
      .reduce((sum, _, i) => sum + (after[i] === "—" ? [16, 11, 20, 9, 14][i] : 0), 0);
    const final = parseInt(q.stepFigures[1].rows[0][1].at(-1));
    assert.equal(final, hasTail ? 70 : 70 - lost);
    const altered = after.some(
      (block, i) => i < 5 && block !== "—" && !block.includes("?") && block !== before[i],
    );
    const conflict = altered || (hasTail && !settings[3]);
    assert.equal(q.check.answer, conflict ? 0 : 1);
    if (after[2] === "3?") assert.match(q.check.why, /未核对/);
    if (altered) assert.match(q.check.why, /编辑/);
    if (hasTail && !settings[3]) assert.equal(q.check.answer, 0);
  }
});

test("9.3 用产物长度重新拼回成熟本，用图上箭头识别方向相反的模板链", () => {
  const item = topic("U03/x-reading-span");
  for (const settings of cases(item)) {
    const [length, tail, end, flip] = settings;
    const q = item.solve(settings);
    const arrows = q.stepFigures[0].rows.map(([, row]) => row[1].replace("*", ""));
    const template = arrows.findIndex((x) => x !== arrows[2]);
    assert.equal(q.guide[0].answer, template);
    assert.equal(arrows[2], flip ? "←" : "→");
    const prefix = arrows[2] === "←" ? 33 : 18;
    assert.equal(prefix + q.answer * 3 + 3 + end + tail, length);
    assert.equal(q.guide[1].answer, 3 * q.answer + 3);
    assert.equal(q.pitfalls[1][0], item.solve([length, tail, end, 1 - flip]).answer);
    assert.equal(
      q.proof.rows[0][1].reduce((x, y) => x + y),
      length,
    );
  }
});

test("9.4 枚举各组长度的写法数，用最大公约数复核图案周期", () => {
  const item = topic("U04/x-phase-cycle");
  function gcd(a, b) {
    return b ? gcd(b, a % b) : a;
  }
  for (const settings of cases(item)) {
    const [symbols, meanings, start, period] = settings;
    const q = item.solve(settings);
    const need = meanings + (start ? 2 : 1);
    const widths = [1, 2, 3, 4, 5];
    const k = widths.find((width) => symbols ** width >= need);
    assert.equal(q.guide[0].answer, need);
    assert.equal(q.guide[1].answer, Number(symbols ** 3 < need));
    assert.equal(q.stepFigures[1].rows.length, k);
    assert.equal(q.answer, period / gcd(period, k));
    const positions = q.proof.rows[2][1].map((v) => parseInt(v));
    assert.deepEqual(
      positions,
      Array.from({ length: q.answer + 1 }, (_, i) => (i * k) % period),
    );
    assert.equal(new Set(positions).size, q.answer);
  }
  assert.equal(item.solve([3, 26, 0, 4]).answer, 4);
  assert.equal(item.solve([3, 26, 1, 4]).answer, 1);
});

test("9.4 独立列举各编号可能带回的类别，覆盖和正确性分开判定", () => {
  const item = topic("U04/x-reader-coverage");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const cards = q.figure.rows.map(([, row]) => row).filter(([ids]) => ids !== "—");
    const loads = [1, 2, 3, 4].map((i) =>
      cards.filter(([ids]) => ids.split("、").includes(String(i))).map(([, v]) => v),
    );
    const ok = loads.every((row) => row.length && (!settings[3] || row.every((v) => v === "圆")));
    assert.equal(q.check.answer, Number(!ok));
    assert.deepEqual(
      q.proof.rows[0][1].map((v) => parseInt(v)),
      loads.map((r) => r.length),
    );
    if (!settings[3])
      assert.equal(item.solve([...settings.slice(0, 2), 1 - settings[2], 0]).check.answer, q.check.answer);
    if (loads.some((row) => !row.length)) assert.match(q.result, /无人/);
  }
  const overlap = item.solve([0, 0, 1, 1]);
  assert.equal(overlap.proof.rows[1][1][1], "圆或方*");
  assert.equal(overlap.check.answer, 1);
});

test("9.5 每增加一个残基逐项记账，核对游离均值、均摊均值及终止组", () => {
  const item = topic("U05/x-mass-basis");
  for (const [mass, shared, stop] of cases(item)) {
    const q = item.solve([mass, shared, stop]);
    let measured = 0,
      n = 0;
    while (measured < mass) {
      measured += 126;
      if (n > 0 && !shared) measured -= 18;
      n++;
    }
    assert.equal(measured, mass);
    assert.equal(q.guide[1].answer, n);
    assert.equal(q.answer, 3 * n + 3 * stop);
    assert.equal(item.solve([mass, shared, 1]).answer - item.solve([mass, shared, 0]).answer, 3);
    assert.equal(item.solve([mass, 1 - shared, stop]).answer, q.pitfalls[0][0]);
    for (const [, row] of q.stepFigures[1].rows) assert.equal(row[1] - row[2], mass);
  }
});

test("9.5 按读向逐格数到标记，独立核对整粒读数，起点缺失时保留不确定性", () => {
  const item = topic("U05/x-ribosome-progress");
  for (const settings of cases(item)) {
    const q = item.solve(settings);
    const rows = q.figure.rows.map(([, r]) => r);
    const correct = rows[0][3] === ["70S", "80S"][settings[0]];
    const lengths = rows.map(([start, end, arrow]) => {
      if (start === "?") return null;
      const step = arrow === "→" ? 1 : -1;
      assert.ok((end - start) * step > 0);
      let read = 1;
      for (let i = start; i !== end; i += step) read++;
      return read;
    });
    if (settings[2] === 2) {
      assert.deepEqual(lengths, [null, null]);
      assert.match(q.result, /缺少依据/);
      assert.equal(q.check.answer, 1);
    } else {
      assert.equal(q.check.answer, Number(!(correct && lengths[1] > lengths[0])));
      assert.deepEqual(
        q.stepFigures[1].rows.map(([, r]) => parseInt(r[2])),
        lengths,
      );
    }
    assert.equal(q.proof.rows[0][1][2], correct ? "是*" : "否*");
  }
});

test("9.5 在原链上逐条检查相邻连接，排除失去的残基以及两侧不再相连的边", () => {
  const item = topic("U05/x-retained-links");
  for (const settings of cases(item)) {
    const [n, drop, mid, mode] = settings;
    const q = item.solve(settings);
    const bar = Array.from({ length: n }, (_, i) => i);
    const left = drop + 22,
      right = left + mid;
    const kept = bar.filter((i) => i >= drop && !(mode === 2 && i >= left && i < right));
    const edges = kept.slice(1).filter((i, k) => kept[k] + 1 === i && !(mode === 1 && i === right));
    assert.equal(q.answer, edges.length);
    assert.equal(q.guide[0].answer, bar.slice(right).length);
    assert.equal(q.proof.rows.length - 1, kept.length - edges.length);
    if (mode === 2) assert.equal(n - 1 - edges.length, drop + mid + 1);
    if (mode === 0 && drop === 0) assert.equal(q.answer, n - 1);
  }
});

test("9.6 分别从酶的产物集合和次序证据核实图注，涵盖分型不足与只有催化记录", () => {
  const item = topic("U06/x-template-evidence");
  const products = [[0, 4], [1], [2, 3, 4]];
  for (const settings of cases(item)) {
    const [product, enzyme, role, arrow] = settings;
    const q = item.solve(settings);
    const origins = products.filter((list) => list.includes(product));
    const member = products[enzyme].includes(product);
    const unique = member && origins.length === 1;
    const template = (arrow === 0 && role === 0) || (arrow === 1 && role === 2);
    assert.equal(q.check.answer, unique && template ? 0 : 1);
    assert.equal(q.proof.rows[0][1][2], unique ? "是*" : member ? "未知*" : "否*");
    assert.equal(q.proof.rows[1][1][2], template ? "是*" : role === 1 ? "未知*" : "否*");
    if (role === 1) assert.match(q.result, /缺少模板/);
    if (product === 4 && enzyme !== 1) assert.match(q.result, /不能唯一/);
  }
});

test("第 09 章所有条件下的图示、判分精度、换数和分步提示相符", () => {
  const keys = new Set();
  for (const item of topics09) {
    assert.match(item.key, /^C09-U\d{2}\/x-[a-z]+(?:-[a-z]+)*$/);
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
