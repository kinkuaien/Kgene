import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { genomeReadings } from "../labs/read-genome.ts";

const units = Object.fromEntries(
  ["C11", "C12", "C13"].flatMap((ch) => {
    const lessons = JSON.parse(readFileSync(new URL(`../course/${ch}.json`, import.meta.url), "utf8"));
    return lessons.map((u, i) => [ch + "-U" + String(i + 1).padStart(2, "0"), u]);
  }),
);
const sum = (xs) => xs.reduce((s, n) => s + n, 0);
const rowValues = (g) => g.rows.map(([, v]) => v);
const leaves = (nodes) => nodes.filter((_, i) => !nodes.some(([, parent]) => parent === i));
const span = (pieces) => sum(pieces.map(([, width]) => width));

function settings(axes) {
  assert.ok(axes.length === 1 || axes.length === 2);
  return axes.reduce(
    (rows, a) => {
      assert.ok(a.label.trim());
      if (a.labels) {
        assert.ok(a.labels.length >= 2 && a.labels.length <= 4);
        assert.equal(new Set(a.labels).size, a.labels.length);
        assert.ok(a.labels.every((label) => label.trim() && label.replaceAll(" ", "").length <= 7));
      } else {
        assert.ok([a.min, a.max, a.step].every(Number.isInteger));
        assert.ok(a.max > a.min && a.step > 0 && (a.max - a.min) % a.step === 0);
      }
      const values = a.labels
        ? [...a.labels.keys()]
        : Array.from({ length: 1 + (a.max - a.min) / a.step }, (_, i) => a.min + i * a.step);
      assert.ok(values.includes(a.start));
      return rows.flatMap((row) => values.map((v) => row.concat(v)));
    },
    [[]],
  );
}

// Exclude every caption and label. Even the tracks must change their
// highlighted cells or occupied positions when an axis moves.
function shape(g) {
  switch (g.kind) {
    case "bars":
    case "parts": {
      const values = g.items.map(([, v]) => v);
      assert.ok(values.every((v) => v >= 0 && Number.isFinite(v)) && sum(values) > 0);
      return values;
    }
    case "tracks":
    case "flow":
      return rowValues(g).map((row) => row.map((v) => (v === "—" ? -1 : Number(v.endsWith("*")))));
    case "dots":
      for (const row of rowValues(g)) {
        assert.equal(row.length, g.groups.length);
        assert.ok(row.every((v) => Number.isInteger(v) && v >= 0) && sum(row) <= 60);
      }
      return rowValues(g);
    case "field": {
      const rows = rowValues(g);
      assert.ok(rows[0].length > 0 && rows[0].length <= 12);
      assert.ok(rows.every((row) => row.length === rows[0].length));
      assert.ok(rows.flat().every((v) => Number.isInteger(v) && v >= 0 && v < g.groups.length));
      for (const [r, c] of g.focus) assert.ok(rows[r]?.[c] !== undefined);
      return rows;
    }
    case "lineage": {
      const depths = [];
      assert.ok(leaves(g.nodes).length <= 6);
      return g.nodes.map(([, parent, tone, marked], i) => {
        assert.ok(i ? Number.isInteger(parent) && parent >= 0 && parent < i : parent === -1);
        depths.push(i ? depths[parent] + 1 : 1);
        assert.ok(depths[i] <= 4);
        return [parent, tone, !!marked];
      });
    }
    case "plot":
      assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
      return g.lines.map(([, v]) => {
        assert.equal(v.length, g.labels.length);
        assert.ok(v.every((n) => Number.isFinite(n) && n >= 0));
        return v;
      });
    case "ribbon":
      return rowValues(g).map((row) =>
        row.map(([, width, tone]) => {
          assert.ok(width > 0 && Number.isInteger(tone) && tone >= 0 && tone <= 6);
          return [width, tone];
        }),
      );
    default:
      assert.fail(g.kind);
  }
}

const checked = new Set();
function check(key, block, verify) {
  checked.add(key);
  test(`${key} ${block}`, () => {
    const [unit, index] = key.split("/");
    assert.equal(units[unit].blocks[index]?.title, block);
    const model = genomeReadings[key];
    assert.match(model.title, /？$/);
    const seen = new Set();
    for (const input of settings(model.axes)) {
      const copy = [...input];
      const result = model.show(Object.freeze(input));
      const { graphic: g, outcome, why } = result;
      assert.deepEqual(input, copy);
      assert.deepEqual(result, model.show(copy));
      assert.ok(g.title.trim() && outcome.trim() && why.trim());
      const json = JSON.stringify(result, (_, value) => {
        if (typeof value === "number") assert.ok(Number.isFinite(value));
        return value;
      });
      assert.doesNotMatch(json, /undefined|NaN|Infinity|\[object Object\]|[；：]/);
      const drawing = JSON.stringify(shape(g));
      assert.ok(!seen.has(drawing), `${key} ${input} 与其他档位同图`);
      seen.add(drawing);
      verify(g, outcome, why, ...input);
    }
  });
}

check("C11-U01/0", "把两种判断分开", (g, out, _, activator, binds) => {
  assert.deepEqual(
    g.items.map(([, n]) => n),
    [
      [5, 1, 5],
      [5, 5, 1],
      [5, 9, 5],
      [5, 5, 9],
    ][2 * activator + binds],
  );
  assert.match(out, activator ? /正调控/ : /负调控/);
  assert.ok(out.endsWith(activator === binds ? "诱导" : "阻遏"));
});

check("C11-U02/4", "配对也能控制翻译入口", (g, out, _, upstream) => {
  const [, before, after] = rowValues(g);
  assert.deepEqual([before[2], after[2]], upstream ? ["少起始", "多起始"] : ["多起始", "少起始"]);
  assert.match(after[1], upstream ? /露出/ : /被占/);
  assert.ok(out.endsWith(upstream ? "增加" : "减少"));
});

check("C11-U03/2", "空间边界限制增强子作用", (g, out, why, side, n) => {
  const pair = rowValues(g);
  assert.deepEqual(pair[side], [n, 20 - n]);
  assert.deepEqual(pair[1 - side], [12, 8]);
  assert.ok(out.endsWith((n / 20) * 100 + "%"));
  if (!n) assert.match(why, /样本有限/);
});

check("C11-U03/4", "占据量与完成量分别衡量", (g, out, _, peak, rest) => {
  const [[, a], [, b]] = g.lines;
  assert.equal(sum(a), 42);
  assert.equal(sum(b), 42);
  assert.equal(b.indexOf(Math.max(...b)) + 1, peak);
  assert.equal(g.at, peak - 1);
  assert.equal(b.filter((n) => n === rest).length, 6);
  assert.ok(out.includes(`${Math.max(...b)} 个足迹`));
});

check("C11-U04/3", "沉默可以向上影响转录", (g, out, why, pattern) => {
  const [[, mature], [, newRNA]] = g.lines;
  assert.equal(mature.at(-1) / mature[0], 0.5);
  assert.equal(
    newRNA.findIndex((n) => n < 100),
    pattern ? 1 : -1,
  );
  assert.equal(newRNA.at(-1), pattern === 1 ? 50 : 100);
  assert.ok(out.endsWith(newRNA.at(-1) + "%"));
  assert.match(why, [/稳定性/, /转录减少/, /漏掉/][pattern]);
});

check("C11-U05/1", "把重排与斑块分开解释", (g, out, _, pattern) => {
  const tips = leaves(g.nodes);
  assert.equal(tips.map(([name]) => name).join(""), ["白白红红", "白红白红", "白白白白"][pattern]);
  const origins = g.nodes.filter((n) => n[3]);
  assert.equal(origins.length, [1, 2, 1][pattern]);
  for (const [, parent, tone] of g.nodes) if (parent >= 0 && g.nodes[parent][2] === 5) assert.equal(tone, 5);
  assert.ok(out.includes(`${origins.length} 处`));
});

check("C11-U06/1", "复制后怎样填回标记", (g, out, _, full) => {
  const [a, b] = rowValues(g);
  const sites = a.map((v, i) => v + b[i]);
  assert.equal(sum(sites), 8);
  assert.equal(sites.filter((n) => n === 2).length, full);
  assert.equal(sites.filter(Boolean).length, [8, 7, 6, 5, 4][full]);
  assert.ok(out.endsWith([100, 87.5, 75, 62.5, 50][full] + "%"));
});

check("C11-U07/0", "把一个核心颗粒拆开数", (g, out, why, n, gap) => {
  const [packed, array] = rowValues(g);
  assert.equal(span(packed), 147 * n);
  assert.equal(array.length, 2 * n - 1);
  assert.ok(array.every(([, size], i) => size === (i % 2 ? gap : 147)));
  const length = (147 + gap) * n - gap;
  assert.equal(span(array), length);
  assert.ok(out.endsWith(length + " bp") && why.includes(147 + gap + " bp"));
});

check("C11-U08/2", "长 RNA 可把因子留在局部", (g, out, _, i) => {
  const path = [];
  for (let j = 3; j >= 0; j = g.nodes[j][1]) path.unshift(g.nodes[j][0]);
  assert.deepEqual(
    path,
    [
      ["增强子", "邻基因↑"],
      ["增强子", "局部转录", "邻基因↑"],
      ["增强子", "局部转录", "长 RNA↑", "邻基因↑"],
    ][i],
  );
  assert.match(out, [/共同上游/, /转录过程/, /长 RNA/][i]);
});

check("C11-U09/0", "原来的伙伴分离后怎样", (g, out, _, state) => {
  const final = rowValues(g).map((row) => row.at(-1));
  assert.deepEqual(
    final,
    [
      ["分离后高", "仍高"],
      ["分离后低*", "仍高"],
      ["分离后低*", "转低*"],
    ][state],
  );
  assert.match(out, [/没有保留/, /未见继续传递/, /使新伙伴转低/][state]);
});

check("C11-U09/3", "把代次和暴露对象画清楚", (g, out, _, start) => {
  const [generation, role] = rowValues(g);
  assert.deepEqual(role.slice(start, start + 3), ["孕体", "胎儿", "生殖细胞"]);
  const first = generation[role.indexOf("未接触*")];
  assert.equal(first, start ? "F₄" : "F₃");
  assert.ok(out.startsWith(first));
});

check("C12-U01/3", "用覆盖长度衡量积累", (g, out, _, coverage, share) => {
  const [whole, fragments, other] = g.items.map(([, v]) => v);
  assert.equal(whole + fragments, coverage);
  assert.equal(other, 100 - coverage);
  assert.equal(whole * 100, share * (100 - other));
  assert.ok(out.endsWith(whole + " Mb"));
  if (share === 0) assert.equal(whole, 0);
  if (share === 100) assert.equal(fragments, 0);
});

check("C12-U02/2", "逆转座元件按两条线索归类", (g, out, _, byFunction) => {
  const groups = [1, 2].map((branch) =>
    leaves(g.nodes)
      .filter(([, p]) => p === branch)
      .map(([k]) => k),
  );
  assert.deepEqual(
    groups,
    byFunction
      ? [
          ["甲", "L1"],
          ["乙", "Alu"],
        ]
      : [
          ["甲", "乙"],
          ["L1", "Alu"],
        ],
  );
  assert.match(out, byFunction ? /乙和 Alu 非自主/ : /甲和乙有 LTR/);
});

check("C12-U03/2", "复合与复杂看边界", (g, out, _, type) => {
  const [whole, regions] = rowValues(g);
  assert.equal(span(whole), span(regions));
  assert.equal(regions.filter(([name]) => name === "IS").length, type === 1 ? 2 : 0);
  const ends = regions.filter((p) => p[3]).map(([name]) => name);
  assert.deepEqual(ends, type === 1 ? ["IS", "IS"] : ["→", "←"]);
  assert.equal(regions.length, type === 2 ? 4 : 3);
  assert.match(out, [/一份 IS/, /两份完整 IS/, /短反向重复/][type]);
});

check("C12-U04/2", "切出与可见恢复有差距", (g, out, _, visible, missed) => {
  const [seen, records] = rowValues(g);
  assert.equal(sum(records), 20);
  assert.equal(records[0], visible);
  assert.equal(seen[1], records[2] + records[3]);
  assert.equal(records[2], missed);
  assert.ok(out.endsWith(20 - records[3] + " 次切出"));
  if (visible === 8 && missed === 12) assert.equal(records[3], 0);
  if (!visible && !missed) assert.equal(records[3], 20);
});

check("C12-U05/1", "旧拷贝能引导错误配对", (g, out, _, offset, middle) => {
  const [source, a, b] = rowValues(g);
  assert.equal(span(source), 2 + 1 + middle + 1 + 2);
  assert.equal(span(a) + span(b), 2 * span(source));
  const names = [a, b].map((row) => row.map(([s]) => s).join(""));
  assert.deepEqual(names, offset ? ["左R右", "左R中R中R右"] : ["左R中R右", "左R中R右"]);
  assert.equal(span(a), offset ? 5 : span(source));
  assert.ok(out.includes(`甲长 ${span(a)} kb，乙长 ${span(b)} kb`));
});

check("C12-U05/3", "把插入当作遗传线索", (g, out, why, x, y) => {
  const [[both, onlyMarker], [onlyTrait, neither]] = rowValues(g);
  assert.deepEqual([onlyMarker, onlyTrait], [x, y]);
  const recombinants = 40 - both - neither;
  assert.equal(recombinants, x + y);
  assert.ok(out.endsWith((recombinants * 100) / 40 + "%"));
  if (!recombinants) assert.match(why, /紧密连锁/);
});

check("C13-U01/3", "长读框与保守性各说明什么", (g, out, _, five, three) => {
  const [exons, uses] = rowValues(g);
  assert.deepEqual(
    exons.map((p) => p[1]),
    [80, 80, 80],
  );
  assert.equal(span(uses), span(exons));
  const [left, orf, right] = uses.map((p) => p[1]);
  assert.equal(left, five);
  assert.equal(right, three);
  assert.ok(left < 80 && right < 80);
  const residues = (237 - five - three) / 3;
  assert.equal(orf, 3 * residues + 3);
  assert.ok(out.includes(`${residues} 个氨基酸`));
});

check("C13-U02/3", "从保守区块看染色体变动", (g, out, _, left, right) => {
  const [, after] = rowValues(g);
  const expected = ["A→ D← C→ B← E← F→", "A→ E→ D← C→ B← F→", "A→ B→ D← C→ E← F→", "A→ B→ E→ D← C→ F→"][
    2 * left + right
  ];
  assert.equal(after.join(" ").replaceAll("*", ""), expected);
  assert.ok(out.startsWith(after.filter((s) => s.endsWith("*")).length + " 个基因"));
});

check("C13-U03/1", "同一个模板有多个起点", (g, out, _, coding, modified) => {
  const forms = leaves(g.nodes).map(([name]) => name);
  assert.deepEqual(forms, [["A"], ["A", "A′"], ["A", "B"], ["A", "A′", "B", "B′"]][2 * coding + modified]);
  const types = new Set(forms.map((name) => name[0])).size;
  assert.ok(out.includes(`${types} 种主肽序列，${forms.length} 种蛋白形式`));
});

check("C13-U04/3", "多位点指纹为何更有区分力", (g, out, why, both) => {
  const [[a, b], [c, d]] = rowValues(g);
  assert.equal(a, both);
  assert.equal(a + b, 10);
  assert.equal(a + c, 6);
  assert.equal(a + b + c + d, 20);
  assert.equal(why.includes("恰好满足独立条件"), a * d === b * c);
  assert.ok(out.endsWith((both * 100) / 20 + "%"));
});

check("C13-U05/0", "先看记录覆盖什么", (g, out, _, region, poor) => {
  const [truth, exome, genome] = rowValues(g);
  assert.equal(sum(truth), 1);
  assert.deepEqual(exome.map((n, i) => (n === 2 ? 0 : i + 1)).filter(Boolean), [3, 4, 7, 8]);
  const col = truth.indexOf(1);
  assert.equal(col, [3, 5, 0][region]);
  assert.deepEqual(g.focus, [
    [0, col],
    [1, col],
    [2, col],
  ]);
  assert.equal(exome[col], region ? 2 : 1);
  assert.equal(genome[col], poor ? 3 : 1);
  assert.ok(out.includes(poor ? "质量不足" : "全基因组为“见差异”"));
});

check("C13-U06/2", "选择接触图的观察范围", (g, out, _, scope) => {
  const rows = rowValues(g);
  const pairs = [];
  for (let i = 0; i < 6; i++) {
    assert.equal(rows[i][i], 2);
    for (let j = i + 1; j < 6; j++) {
      assert.equal(rows[i][j], rows[j][i]);
      if (rows[i][j] === 1) pairs.push(g.rows[i][0] + g.rows[j][0]);
    }
  }
  assert.equal(pairs.length, [1, 5, 6, 15][scope]);
  if (scope < 3) assert.equal(pairs.join(" "), ["BD", "AB BC BD BE BF", "BC BD BE CD CE DE"][scope]);
  assert.ok(out.includes(scope ? pairs.length + " 对" : "B 与 D"));
});

check("C13-U07/1", "基因跨度、编码区与重复", (g, out, _, start) => {
  const [a, b, merged] = rowValues(g);
  assert.equal(a.filter(Boolean).length, 4);
  assert.equal(b.filter(Boolean).length, 4);
  assert.equal(b.indexOf(2) + 1, start);
  const overlap = Math.max(0, 5 - start);
  assert.equal(merged.filter((n) => n === 3).length, overlap);
  assert.equal(merged.filter(Boolean).length, 8 - overlap);
  assert.ok(out.endsWith(8 - overlap + " kb"));
});

check("C13-U07/3", "全局重置与局部保留并存", (g, out, _, paternal) => {
  const [a, b] = rowValues(g);
  assert.deepEqual(a.slice(0, 2), [1, 0]);
  assert.deepEqual(b.slice(0, 2), [2, 0]);
  assert.equal(a[2], b[2]);
  assert.equal(g.groups[a[2]], paternal ? "父源印记" : "母源印记");
  const [r, c] = g.focus[0];
  assert.notEqual(g.rows[r][1][0], g.rows[r][1][c]);
  assert.ok(out.endsWith(paternal ? "父源重建" : "母源重建"));
});

check("C13-U08/0", "单细胞快照怎样排成轨迹", (g, out, _, reverse) => {
  const measurements = { 甲: [1, 9], 乙: [2, 7], 丙: [4, 6], 丁: [7, 3], 戊: [8, 1] };
  assert.equal(g.labels[0], reverse ? "戊" : "甲");
  g.labels.forEach((cell, i) =>
    assert.deepEqual(
      g.lines.map(([, line]) => line[i]),
      measurements[cell],
    ),
  );
  const increasing = g.lines.filter(([, v]) => v.every((n, i) => !i || n > v[i - 1]));
  assert.equal(increasing.length, 1);
  assert.ok(out.includes(increasing[0][0]));
});

check("C13-U08/2", "代谢物含量和反应速率", (g, out, why, gain, loss) => {
  const [[, stock], [, added], [, used]] = g.lines;
  assert.deepEqual([stock[0], added[0], used[0]], [16, 0, 0]);
  for (let i = 1; i < 5; i++) {
    assert.equal(added[i] - added[i - 1], gain);
    assert.equal(used[i] - used[i - 1], loss);
    assert.equal(stock[i] + used[i], 16 + added[i]);
  }
  assert.ok(out.endsWith(stock[4] + " 单位"));
  if (gain === loss) assert.match(why, gain ? /抵消/ : /同为零/);
  if (gain === 0 && loss === 4) assert.equal(stock[4], 0);
});

test("第 11–13 章逐节绑定，一节至多两图，所有模型均有独立断言", () => {
  assert.deepEqual(new Set(Object.keys(genomeReadings)), checked);
  const kinds = new Map();
  for (const key of Object.keys(units)) {
    const keys = [...checked].filter((k) => k.startsWith(key + "/"));
    assert.ok([1, 2].includes(keys.length), key);
    const chapter = key.slice(0, 3);
    if (!kinds.has(chapter)) kinds.set(chapter, new Set());
    for (const k of keys) {
      const m = genomeReadings[k];
      kinds.get(chapter).add(m.show(m.axes.map((a) => a.start)).graphic.kind);
    }
  }
  for (const [chapter, set] of kinds) assert.ok(set.size >= 3, chapter);
});
