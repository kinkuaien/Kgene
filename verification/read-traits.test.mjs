import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traitsReadings } from "../labs/read-traits.ts";

const view = (key, ...args) => traitsReadings[key].show(args);
const series = (rows) => rows.map(([, data]) => data);
const total = (values) => values.reduce((a, b) => a + b, 0);
const indices = (n) => Array.from({ length: n }, (_, i) => i);
const numbers = (text) => text.match(/-?\d+(?:\.\d+)?/g).map(Number);

function axisValues(axis) {
  if ("labels" in axis) {
    assert.ok(axis.labels.length >= 2 && axis.labels.length <= 4);
    assert.equal(new Set(axis.labels).size, axis.labels.length);
    assert.ok(axis.labels.every((label) => label.length > 0 && label.length <= 7));
    return indices(axis.labels.length);
  }
  assert.ok([axis.min, axis.max, axis.step].every(Number.isInteger));
  assert.ok(axis.step > 0 && axis.max > axis.min);
  assert.equal((axis.max - axis.min) % axis.step, 0);
  return indices((axis.max - axis.min) / axis.step + 1).map((i) => axis.min + i * axis.step);
}

function checkShape(g) {
  switch (g.kind) {
    case "dots":
      for (const counts of series(g.rows)) {
        assert.equal(counts.length, g.groups.length);
        assert.ok(counts.every((n) => Number.isInteger(n) && n >= 0));
        assert.ok(total(counts) > 0 && total(counts) <= 60);
      }
      break;
    case "field": {
      const width = g.rows[0][1].length;
      assert.ok(width > 0 && width <= 12);
      for (const row of series(g.rows)) {
        assert.equal(row.length, width);
        assert.ok(row.every((n) => Number.isInteger(n) && n >= 0 && n < g.groups.length));
      }
      for (const [r, c] of g.focus) assert.ok(g.rows[r]?.[1][c] != null);
      break;
    }
    case "lineage": {
      const depth = [];
      const leaves = new Set(indices(g.nodes.length));
      for (const [i, [label, parent]] of g.nodes.entries()) {
        assert.ok(label.length > 0);
        if (i === 0) assert.equal(parent, -1);
        else assert.ok(Number.isInteger(parent) && parent >= 0 && parent < i);
        leaves.delete(parent);
        depth.push(i ? depth[parent] + 1 : 1);
      }
      assert.ok(leaves.size <= 6 && Math.max(...depth) <= 4);
      break;
    }
    case "plot":
      assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
      assert.ok(g.lines.every(([, v]) => v.length === g.labels.length && v.every(Number.isFinite)));
      break;
    case "ribbon":
      for (const parts of series(g.rows)) {
        assert.ok(parts.length > 0);
        for (const [label, span, tone] of parts) {
          assert.ok(span > 0);
          assert.ok(Number.isInteger(tone) && tone >= 0 && tone <= 6);
          assert.equal(!label, tone === 6);
        }
      }
      break;
    case "tracks":
    case "flow":
      assert.ok(g.rows.every(([, v]) => v.length === g.rows[0][1].length && v.every(Boolean)));
      break;
    case "bars":
      assert.ok(g.items.every(([, v]) => v >= 0));
      assert.ok(g.focus.every((i) => g.items[i]));
      break;
    default:
      assert.fail(g.kind);
  }
}

test("第 14、15 章每节至少一图，逐段核对课程锚点", () => {
  for (const c of [14, 15]) {
    const course = JSON.parse(readFileSync(new URL(`../course/C${c}.json`, import.meta.url), "utf8"));
    const kinds = new Set();
    for (const [i, u] of course.entries()) {
      const prefix = `C${c}-U${String(i + 1).padStart(2, "0")}/`;
      const keys = Object.keys(traitsReadings).filter((k) => k.startsWith(prefix));
      assert.ok(keys.length >= 1 && keys.length <= 2, prefix);
      for (const k of keys) {
        assert.ok(u.blocks[Number(k.slice(prefix.length))]?.body, k);
        kinds.add(view(k, ...traitsReadings[k].axes.map((a) => a.start)).graphic.kind);
      }
    }
    assert.ok(kinds.size >= 3);
  }
  assert.equal(Object.keys(traitsReadings).length, 21);
});

test("穷举所有设置，冻结输入，逐轴排除仅改标题或解释的变化", () => {
  let count = 0;
  for (const [key, model] of Object.entries(traitsReadings)) {
    assert.match(key, /^C1[45]-U0[1-8]\/\d+$/);
    assert.match(model.title, /？$/);
    assert.ok(model.axes.length >= 1 && model.axes.length <= 2);
    const choices = model.axes.map(axisValues);
    const seen = new Set();
    model.axes.forEach((a, i) => assert.ok(choices[i].includes(a.start), key));
    const all = choices.reduce(
      (prefixes, possible) => prefixes.flatMap((p) => possible.map((value) => [...p, value])),
      [[]],
    );
    for (const values of all) {
      const context = key + " " + values.join(",");
      const original = [...values];
      const obs = model.show(Object.freeze(values));
      assert.deepEqual(values, original, context);
      assert.deepEqual(obs, model.show([...original]), context);
      assert.ok(obs.outcome && obs.why && obs.graphic.title, context);
      const json = JSON.stringify(obs, (_k, v) => {
        if (typeof v === "number") assert.ok(Number.isFinite(v), context);
        return v;
      });
      assert.doesNotMatch(json, /NaN|Infinity|undefined|null|[：；;]/, context);
      checkShape(obs.graphic);
      // Only the actual plotted data count. Ignore title, explanatory text and legend.
      const g = obs.graphic;
      const shape = JSON.stringify(g.nodes ?? g.items ?? series(g.lines ?? g.rows));
      assert.ok(!seen.has(shape), context);
      seen.add(shape);
      count++;
    }
  }
  assert.equal(count, 152);
});

test("14.1 以四次独立传递复核五个高度等级及中间级的三种基因型", () => {
  const gametes = ["AB", "Ab", "aB", "ab"];
  for (const [k, n] of [1, 4, 6, 4, 1].entries()) {
    const { graphic: g, outcome, why } = view("C14-U01/2", k);
    assert.deepEqual(
      g.rows.map(([name]) => name),
      gametes,
    );
    const doses = [2, 1, 1, 0];
    assert.deepEqual(
      series(g.rows),
      doses.map((x) => doses.map((y) => (x + y === k ? 1 : x + y < k ? 0 : 2))),
    );
    assert.equal(
      series(g.rows)
        .flat()
        .filter((v) => v === 1).length,
      n,
    );
    assert.deepEqual(numbers(outcome), [k, n, 16, n * 6.25]);
    if (k === 2)
      for (const term of ["AaBb 占 4 格", "AAbb 占 1 格", "aaBB 占 1 格"]) assert.ok(why.includes(term));
  }
});

test("14.2 按每株落空的概率逐株递推，独立检查各组重亲本型零计数的概率", () => {
  for (const n of [2, 3, 4, 5]) {
    const { graphic: g, outcome } = view("C14-U02/2", n);
    let p = 100;
    for (let size = 1; size <= 128; size++) {
      p -= p / (1 << (2 * n));
      if (size % 16 === 0) {
        const i = size / 16 - 1;
        assert.equal(+g.labels[i], size);
        assert.equal(g.lines[0][1][i], Math.round(p * 100) / 100);
      }
    }
    assert.deepEqual(numbers(outcome), [64, g.lines[0][1][3]]);
    assert.equal(g.labels[g.at], "64");
  }
});

test("14.2 用原始配对和积计算 Pearson 相关，区分零相关与毛重方差为零", () => {
  for (const [group, expected] of [1, -1, 0, null].entries()) {
    const { graphic: g, outcome } = view("C14-U02/3", group);
    const x = g.labels.map(Number),
      y = g.lines[0][1];
    const products = (a, b) => a.length * total(a.map((v, i) => v * b[i])) - total(a) * total(b);
    const d = products(x, x) * products(y, y);
    assert.equal(d ? products(x, y) / Math.sqrt(d) : null, expected);
    assert.equal(total(y) / y.length, g.reference);
    if (expected === null) assert.match(outcome, /无定义/);
    else assert.deepEqual(numbers(outcome), [products(x, y) / x.length, expected]);
    if (!group || group === 1) assert.equal(new Set(y).size, 5);
    if (group === 2) assert.ok(y[2] < y[0] && y[0] === y.at(-1));
  }
});

test("14.3 反应规范包括平行、不交叉的互作、并列与反转", () => {
  for (const lead of [1, 2, 3])
    for (const gain of [0, 1, 2, 3]) {
      const { graphic: g, outcome, why } = view("C14-U03/1", lead, gain);
      const [a, b] = series(g.lines);
      assert.equal(b[0] - a[0], lead);
      assert.equal(b[2] - b[0], 2 * gain);
      assert.equal(b[2] + b[0], 2 * b[1]);
      const gaps = b.map((v, i) => v - a[i]);
      assert.equal(why.includes("未见互作"), new Set(gaps).size === 1);
      assert.equal(outcome.includes("并列"), gaps[2] === 0);
      assert.equal(outcome.includes("反转"), gaps[2] < 0);
      assert.equal(outcome.includes("乙领先"), gaps[2] > 0);
    }
});

test("14.4 从图中回溯两条亲缘路径并核对加性亲缘系数和 h²", () => {
  for (const [kind, r] of [0.5, 0.25, 0.125].entries()) {
    const {
      graphic: { nodes },
      outcome,
    } = view("C14-U04/2", kind);
    const tips = indices(nodes.length).filter((i) => nodes[i][3]);
    assert.equal(tips.length, 2);
    let pathProbability = 1;
    for (let index of tips) {
      while (index > 0) {
        index = nodes[index][1];
        pathProbability /= 2;
      }
    }
    assert.equal(2 * pathProbability, r);
    assert.ok(outcome.includes("1/" + 1 / r + "，"));
    assert.ok(outcome.endsWith(10 / r + "%"));
  }
});

test("14.5 每对至少一人有表型，核对按对与按人两个分母", () => {
  for (const n of indices(9)) {
    const { graphic: g, outcome } = view("C14-U05/0", n);
    const [a, b] = series(g.rows);
    const affected = a.map((v, i) => 2 - v - b[i]);
    assert.ok(affected.every((v) => v === 1 || v === 2));
    assert.equal(affected.filter((v) => v === 2).length, n);
    assert.equal(g.focus.length, 2 * n);
    assert.deepEqual(numbers(outcome), [(100 * n) / 8, (100 * total(affected)) / 16]);
  }
});

test("14.6 同一产地内均值一致，合并差异可变号或消失", () => {
  for (let north = 1; north <= 9; north++) {
    const { graphic: g, outcome } = view("C14-U06/2", north);
    const rows = series(g.rows);
    assert.equal(rows[0][0], north);
    assert.deepEqual(rows.map(total), [10, 10]);
    assert.equal(total(rows.map((r) => r[0])), 10);
    const means = rows.map(([a, b]) => (120 * a + 100 * b) / (a + b));
    assert.deepEqual(numbers(outcome), means);
    assert.equal(Math.sign(means[0] - means[1]), Math.sign(north - 5));
  }
});

test("14.7 按个体与按拷贝独立统计，六名携带者对应六至十二份 A", () => {
  for (const n of indices(7)) {
    const { graphic: g, outcome, why } = view("C14-U07/0", n);
    const [first, second] = series(g.rows);
    const people = first.map((v, i) => g.groups[v] + g.groups[second[i]]);
    const [hom, het, other] = ["AA", "Aa", "aa"].map((s) => people.filter((v) => v === s).length);
    assert.deepEqual([hom, hom + het, other], [n, 6, 6]);
    const copies = 2 * hom + het;
    assert.deepEqual(numbers(outcome), [50, 24, copies]);
    assert.equal(numbers(why).at(-1), Math.round((copies * 10000) / 24) / 100);
  }
});

test("14.7 用行列边际积核对各格期望，小数保留，恰好五人不标小格", () => {
  for (const [index, cases] of [20, 30, 40].entries())
    for (let carriers = 3; carriers <= 30; carriers += 3) {
      const { graphic: g, outcome } = view("C14-U07/1", index, carriers);
      const expected = [cases, 60 - cases].flatMap((row) =>
        [carriers, 60 - carriers].map((col) => (row * col) / 60),
      );
      assert.deepEqual(series(g.items), expected);
      assert.deepEqual(
        g.focus,
        indices(4).filter((i) => expected[i] < 5),
      );
      assert.equal(outcome.includes("低于"), Math.min(...expected) < 5);
    }
  assert.deepEqual(view("C14-U07/1", 0, 15).graphic.focus, []);
  assert.deepEqual(series(view("C14-U07/1", 1, 3).graphic.items), [1.5, 28.5, 1.5, 28.5]);
});

test("14.8 两型与合并行完全对账，核对差值单位为百分点", () => {
  for (const count of [4, 8, 12, 16]) {
    const { graphic: g, outcome } = view("C14-U08/0", count);
    const [a, b, combined, ref] = series(g.rows);
    assert.equal(total(a), count);
    assert.equal(4 * a[0], 3 * total(a));
    assert.equal(4 * b[0], total(b));
    assert.equal(total(combined), 20);
    assert.deepEqual(
      combined,
      a.map((v, i) => v + b[i]),
    );
    assert.deepEqual(ref, [5, 15]);
    assert.deepEqual(numbers(outcome), [count * 2.5 + 25, count * 2.5]);
    assert.match(outcome, /个百分点/);
  }
});

test("14.8 逐点检验校准，另看风险排序", () => {
  for (const cohort of indices(4)) {
    const { graphic: g, outcome } = view("C14-U08/3", cohort);
    const [pred, obs] = series(g.lines);
    const delta = pred.map((p, i) => p - obs[i]);
    assert.deepEqual(pred, [10, 20, 30]);
    assert.equal(
      outcome.includes("重合"),
      delta.every((v) => v === 0),
    );
    assert.equal(
      outcome.includes("都高估"),
      delta.every((v) => v > 0),
    );
    assert.equal(
      outcome.includes("都低估"),
      delta.every((v) => v < 0),
    );
    assert.equal(outcome.includes("顺序颠倒"), obs[0] > obs[1] && obs[1] > obs[2]);
  }
});

test("15.1 子代均带甲，按孙辈实际所连的母系逐人复核", () => {
  for (const [sons, expected] of [4, 2, 0].entries()) {
    const {
      graphic: { nodes },
      outcome,
    } = view("C15-U01/1", sons);
    const children = nodes.filter(([, parent]) => parent === 0);
    assert.equal(children.length, 2);
    assert.ok(children.every(([name]) => name.includes("甲")));
    const grandchildren = nodes.filter(([, parent]) => parent > 0);
    assert.equal(grandchildren.length, 4);
    for (const [name, parent] of grandchildren)
      assert.equal(name.includes("甲"), nodes[parent][0].includes("女儿"));
    assert.equal(grandchildren.filter(([name]) => name.includes("甲")).length, expected);
    assert.deepEqual(numbers(outcome), [4, expected]);
  }
});

test("15.2 按格清点两类质体，总比例不变时混合细胞可从零到全部", () => {
  for (const [index, expected] of [0, 8, 32].entries()) {
    const { graphic: g, outcome } = view("C15-U02/1", index);
    const cells = series(g.rows).flat();
    assert.equal(cells.length, 32);
    assert.equal(total(cells.map((v) => [2, 1, 0][v])), 32);
    assert.equal(total(cells.map((v) => [0, 1, 2][v])), 32);
    assert.equal(cells.filter((v) => v === 1).length, expected);
    assert.deepEqual(numbers(outcome), [32, expected]);
  }
});

test("15.2 分列比较幼苗与两亲本，同标记时来源不能确定", () => {
  for (const plastid of [0, 1])
    for (const mito of [0, 1]) {
      const { graphic: g, outcome } = view("C15-U02/3", plastid, mito);
      const [, egg, pollen, child] = series(g.rows);
      assert.deepEqual(child, ["乙", "丙"]);
      for (const j of [0, 1]) {
        const both = [egg[j], pollen[j]];
        const matches = both.filter((s) => s.replace("*", "") === child[j]);
        assert.deepEqual(
          matches,
          both.filter((s) => s.endsWith("*")),
        );
        assert.equal(outcome.split("，")[j].includes("未定"), matches.length === 2);
      }
      assert.equal(outcome.includes("花粉方"), plastid === 0);
      assert.equal(outcome.includes("结籽方"), mito === 1);
    }
});

test("15.3 合计相同不能推出组内都是两对两", () => {
  for (const k of indices(5)) {
    const { graphic: g, outcome } = view("C15-U03/1", k);
    const small = series(g.rows).map((row) => row.filter((x) => x === 0).length);
    assert.equal(small[0], k);
    assert.equal(total(small), 8);
    assert.equal(small.filter((n) => n === 2).length, k === 2 ? 4 : 2);
    assert.deepEqual(numbers(outcome), [8, k === 2 ? 4 : 2, 2, 2]);
  }
});

test("15.4 条带同尺度，空白不计入基因组，乙的非编码区可为零", () => {
  for (let kb = 0; kb <= 60; kb += 10) {
    const { graphic: g, outcome } = view("C15-U04/2", kb);
    const [a, b] = series(g.rows);
    const span = (row, t) => total(row.filter((piece) => piece[2] === t).map((piece) => piece[1]));
    assert.equal(total(series(a)), total(series(b)));
    assert.deepEqual([span(a, 0), span(b, 0), span(a, 1), span(b, 1)], [20, 20, 20, kb]);
    assert.equal(numbers(outcome).at(-1), Math.round(20000 / (20 + kb)) / 10);
    assert.equal(
      b.some((p) => p[2] === 1),
      kb > 0,
    );
  }
});

test("15.5 固定两项边际，逐株取交集而非默认独立", () => {
  for (const n of indices(5)) {
    const { graphic: g, outcome } = view("C15-U05/2", n);
    const [cyt, nuclear, status] = series(g.rows).map((row) => row.map((i) => g.groups[i]));
    assert.match(g.rows[0][0], /S/);
    assert.match(g.rows[1][0], /rr/);
    assert.match(g.rows[2][0], /不育/);
    assert.equal(cyt.filter((v) => v === "是").length, 4);
    assert.equal(nuclear.filter((v) => v === "是").length, 4);
    const expected = cyt.map((v, i) => (v === "是" && nuclear[i] === "是" ? "是" : "否"));
    assert.deepEqual(status, expected);
    assert.equal(expected.filter((v) => v === "是").length, n);
    assert.deepEqual(numbers(outcome), [8, n, 12.5 * n]);
  }
});

test("15.6 不放回抽取可达两个极端，等倍增加保持本次比例", () => {
  for (const v of indices(5))
    for (const multiple of [2, 3, 4, 5]) {
      const { graphic: g, outcome } = view("C15-U06/1", v, multiple);
      const [pool, sample, last] = series(g.rows);
      assert.deepEqual(pool, [4, 4]);
      assert.deepEqual(sample, [v, 4 - v]);
      assert.ok(sample.every((n, i) => n <= pool[i]));
      assert.equal(total(last), 4 * multiple);
      assert.equal(sample[0] * total(last), last[0] * total(sample));
      assert.deepEqual(numbers(outcome), [50, 25 * v]);
    }
});

test("15.7 按双亲各自传 d 的概率复核本窝旋向与下一窝的类型", () => {
  for (const [egg, maternal] of ["Dd", "dd"].entries())
    for (const [sperm, paternal] of ["DD", "Dd", "dd"].entries()) {
      const { graphic: g, outcome } = view("C15-U07/1", egg, sperm);
      const chance = (egg === 0 ? 0.5 : 1) * [0, 0.5, 1][sperm];
      const paths = series(g.rows);
      assert.equal(paths.length, 4);
      assert.deepEqual(
        paths.map(([alleles]) => alleles),
        Array.from(maternal).flatMap((m) => Array.from(paternal, (p) => m + "＋" + p)),
      );
      for (const [pair, child, brood] of paths) {
        const genotype = pair === "d＋d" ? "dd" : pair === "D＋D" ? "DD" : "Dd";
        assert.equal(child, (egg ? "左旋 " : "右旋 ") + genotype);
        assert.equal(brood, genotype === "dd" ? "全左旋*" : "全右旋");
      }
      assert.equal(paths.filter((row) => row[2].includes("左")).length / 4, chance);
      assert.deepEqual(numbers(outcome), [100 * chance]);
    }
});

test("15.8 分开核对模板数、受抑数和产量，同一梯度可有不同解释", () => {
  const expected = [
    [2, 4, 6, 8, 10],
    [10, 10, 10, 10, 10],
    [6, 7, 8, 9, 10],
  ];
  for (const [kind, templates] of expected.entries()) {
    const { graphic: g, outcome } = view("C15-U08/1", kind);
    const rows = series(g.rows);
    assert.deepEqual(
      rows.map((row) => row.filter((v) => v !== 2).length),
      templates,
    );
    assert.deepEqual(
      rows.map((row) => row.filter((v) => v === 0).length),
      [2, 4, 6, 8, 10],
    );
    assert.deepEqual(numbers(outcome), [templates[0], 2, 10]);
  }
});

test("15.8 两种 RNA 总量各自不变，半数不算占多数，母源降为零时省去该段", () => {
  for (let t = 1; t <= 5; t++) {
    const { graphic: g, outcome, why } = view("C15-U08/2", t);
    const zygotic = [
      [0, 0],
      [4, 2],
      [6, 4],
      [8, 5],
      [10, 7],
    ][t - 1];
    for (const [i, row] of series(g.rows).entries()) {
      assert.equal(total(series(row)), 10);
      assert.equal(row.find(([, , tone]) => tone === 1)?.[1] ?? 0, zygotic[i]);
      assert.equal(
        row.some(([, , , marked]) => marked),
        zygotic[i] > 5,
      );
      assert.equal(row.length, [0, 10].includes(zygotic[i]) ? 1 : 2);
    }
    assert.deepEqual(
      numbers(outcome),
      zygotic.map((v) => v * 10),
    );
    if (t === 4) assert.match(why, /各半/);
    if (t === 5) assert.match(why, /乙仍有母源/);
  }
});
