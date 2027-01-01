import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inheritReadings as readings } from "../labs/read-inherit.ts";

const view = (key, ...settings) => readings[key].show(settings);
const sum = (values) => values.reduce((s, v) => s + v, 0);
const count = (array, value) => array.filter((v) => v === value).length;
const cells = (g) => g.rows.map(([, row]) => row);
const span = (n) => Array.from({ length: n }, (_, i) => i);

test("第 1–3 章逐节覆盖，图落在实际讲解段落内", () => {
  const seen = new Set();
  for (const chapter of ["C01", "C02", "C03"]) {
    const lessons = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    const kinds = new Set();
    lessons.forEach(({ blocks, title }, i) => {
      let figures = 0;
      blocks.forEach((_, j) => {
        const key = `${chapter}-U${String(i + 1).padStart(2, "0")}/${j}`;
        const reading = readings[key];
        if (!reading) return;
        seen.add(key);
        figures++;
        kinds.add(reading.show(reading.axes.map((a) => a.start)).graphic.kind);
      });
      assert.ok(figures >= 1 && figures <= 2, title);
    });
    assert.ok(kinds.size >= 3, chapter);
  }
  assert.deepEqual([...seen].sort(), Object.keys(readings).sort());
});

function options(a) {
  if ("labels" in a) {
    assert.ok(a.labels.length >= 2 && a.labels.length <= 4);
    assert.ok(a.labels.every((s) => s.length > 0 && [...s].length <= 7));
    return span(a.labels.length);
  }
  assert.ok([a.min, a.max, a.step].every(Number.isSafeInteger));
  assert.ok(a.min < a.max && a.step > 0 && (a.max - a.min) % a.step === 0);
  return span((a.max - a.min) / a.step + 1).map((i) => a.min + i * a.step);
}

function checkShape(g) {
  assert.ok(g.title);
  if (g.kind === "dots" || g.kind === "field") {
    const rows = cells(g);
    for (const row of rows) {
      assert.ok(row.every((v) => Number.isInteger(v) && v >= 0));
      if (g.kind === "dots") {
        assert.equal(row.length, g.groups.length);
        assert.ok(sum(row) > 0 && sum(row) <= 60);
      } else {
        assert.ok(row.length >= 1 && row.length <= 12);
        assert.equal(row.length, rows[0].length);
        assert.ok(row.every((v) => v < g.groups.length));
      }
    }
    for (const [r, c] of g.focus ?? []) assert.ok(rows[r]?.[c] !== undefined);
  } else if (g.kind === "ribbon") {
    for (const row of cells(g)) {
      assert.ok(row.length);
      for (const [, width, tone] of row) {
        assert.ok(width > 0);
        assert.ok(Number.isInteger(tone) && tone >= 0 && tone <= 6);
      }
    }
  } else if (g.kind === "lineage") {
    const heights = [];
    const parents = new Set();
    g.nodes.forEach(([, p], i) => {
      assert.ok(i === 0 ? p === -1 : Number.isInteger(p) && p >= 0 && p < i);
      if (p >= 0) parents.add(p);
      heights.push(i === 0 ? 1 : heights[p] + 1);
    });
    assert.ok(Math.max(...heights) <= 4);
    assert.ok(g.nodes.length - parents.size <= 6);
  } else if (g.kind === "plot") {
    assert.ok(g.labels.length >= 3 && g.labels.length <= 21);
    assert.ok(Number.isInteger(g.at) && g.at >= 0 && g.at < g.labels.length);
    for (const [, data] of g.lines) assert.equal(data.length, g.labels.length);
  } else if (g.kind === "bars") {
    assert.ok(g.items.every(([, v]) => Number.isFinite(v) && v >= 0));
  } else {
    assert.ok(["flow", "tracks"].includes(g.kind));
    for (const row of cells(g)) assert.ok(row.length > 0 && row.every((s) => s.length > 0));
  }
}

test("所有合法组合都保持输入不变，任一控件单独改变都会改变图形", () => {
  for (const [key, reading] of Object.entries(readings)) {
    assert.match(reading.title, /？$/);
    assert.ok(reading.axes.length === 1 || reading.axes.length === 2);
    const domains = reading.axes.map(options);
    domains.forEach((domain, i) => assert.ok(domain.includes(reading.axes[i].start)));
    const settings = domains.reduce(
      (prev, values) => prev.flatMap((old) => values.map((v) => [...old, v])),
      [[]],
    );
    const graphs = settings.map((values) => {
      const arg = Object.freeze([...values]);
      const result = reading.show(arg);
      assert.deepEqual(arg, values);
      assert.deepEqual(result, reading.show([...values]));
      assert.ok(result.outcome && result.why);
      const text = JSON.stringify(result, (_, v) => {
        if (typeof v === "number") assert.ok(Number.isFinite(v), key);
        if (typeof v === "string") assert.doesNotMatch(v, /[；;：:]|NaN|Infinity|undefined|null/, key);
        return v;
      });
      assert.ok(text.length > 0);
      checkShape(result.graphic);
      const { title, ...payload } = result.graphic;
      return structuredClone(payload);
    });
    settings.forEach((a, i) => {
      for (let j = 0; j < i; j++) {
        if (a.filter((x, k) => settings[j][k] !== x).length !== 1) continue;
        assert.notDeepEqual(graphs[i], graphs[j], `${key} [${a}] 与 [${settings[j]}] 的图相同`);
      }
    });
  }
});

test("1.1 控制品系或光照时有差距，同时改变时可同高", () => {
  const comparisons = [
    ["甲系背阴", 12, /背阴组矮 6/],
    ["乙系向阳", 24, /乙系高 6/],
    ["乙系背阴", 18, /品系却不同/],
  ];
  comparisons.forEach(([name, h, conclusion], i) => {
    const { graphic, outcome } = view("C01-U01/3", i);
    assert.deepEqual(graphic.items, [
      ["甲系向阳", 18],
      [name, h],
    ]);
    assert.match(outcome, conclusion);
  });
});

test("1.2 从每个亲本贡献的个体数重建子代，包含甲无后代及等贡献", () => {
  for (let k = 0; k <= 4; k++) {
    const { graphic, outcome } = view("C01-U02/1", k);
    assert.deepEqual(cells(graphic), [
      [4, 4],
      [4 * k, 8],
    ]);
    assert.ok(outcome.includes(`${4 * k}/${8 + 4 * k}`));
    assert.match(outcome, k === 2 ? /仍为/ : k === 0 || k === 1 ? /低于/ : /高于/);
  }
});

test("1.3 相位互换时四种配子的亲本型和重组型身份全部互换", () => {
  for (const phase of [0, 1]) {
    const original = phase ? ["Ab", "aB"] : ["AB", "ab"];
    ["AB", "Ab", "aB", "ab"].forEach((gamete, i) => {
      const { graphic, outcome } = view("C01-U03/2", phase, i);
      const rows = cells(graphic);
      assert.deepEqual(
        rows.map((row) => row.map((p) => p[0]).join("")),
        [...original, gamete],
      );
      rows[2].forEach(([letter, , tone], j) => {
        assert.equal(original[tone][j], letter);
        assert.equal(rows[tone][j][3], true);
        assert.equal(rows[1 - tone][j][3], false);
      });
      assert.match(outcome, original.includes(gamete) ? /亲本型/ : /重组型/);
    });
  }
});

test("1.4 两类碱基对合计 100%，纯 AT 或纯 GC 时不留下零宽小段", () => {
  for (let a = 0; a <= 50; a += 5) {
    const { graphic, outcome } = view("C01-U04/1", a);
    const [pairs, bases] = cells(graphic);
    assert.equal(sum(pairs.map((p) => p[1])), 100);
    const amounts = Object.fromEntries(bases.map(([name, width]) => [name, width]));
    assert.deepEqual(
      ["A", "T", "G", "C"].map((v) => amounts[v] ?? 0),
      [a, a, (100 - 2 * a) / 2, (100 - 2 * a) / 2],
    );
    assert.ok(outcome.includes(`G 和 C 各占 ${50 - a}%`));
    for (const [name, width] of pairs) {
      const [x, y] = name.split("＋");
      assert.equal(width, amounts[x] + amounts[y]);
    }
  }
});

test("1.4 由功能 RNA 到两种不同的多肽，核对每条路径的终点", () => {
  const expected = [["功能 RNA*"], ["多肽甲*"], ["多肽甲*", "多肽乙*"]];
  expected.forEach((ends, i) => {
    const { graphic, outcome } = view("C01-U04/2", i);
    const rows = cells(graphic);
    assert.deepEqual(
      rows.flat().filter((s) => s.endsWith("*")),
      ends,
    );
    assert.equal(rows[0].at(-1) === "—", i === 0);
    assert.match(outcome, [/是 RNA/, /一种多肽/, /两种不同的多肽/][i]);
  });
});

test("1.5 后期花瓣读数相同，补上其余组织或时期才区分三组", () => {
  for (let i = 0; i < 3; i++) {
    const { graphic, outcome } = view("C01-U05/0", i);
    const [p, l] = graphic.lines.map(([, a]) => a);
    assert.equal(p[graphic.at], 8);
    assert.equal(l[2] === 8, i === 1);
    assert.equal(p[0] === p[2], i === 2);
    assert.match(outcome, [/只有后期花瓣/, /叶片在后期/, /三个时期/][i]);
  }
});

test("1.5 逐株按两份拷贝还原花色，十份 A 可集中在五株或分散到十株", () => {
  for (let k = 0; k <= 5; k++) {
    const { graphic, outcome } = view("C01-U05/2", k);
    const [a, b, color] = cells(graphic);
    assert.equal(count([...a, ...b], 0), 10);
    assert.equal(count([...a, ...b], 1), 10);
    assert.deepEqual(
      color,
      a.map((v, i) => (v === 0 || b[i] === 0 ? 2 : 3)),
    );
    assert.equal(count(color, 2), 10 - k);
    assert.ok(outcome.includes(`紫花占 ${100 - 10 * k}%`));
  }
});

test("2.1 只按上下对齐的两个版本判断纯合与杂合", () => {
  ["aBC", "Abc", "abc"].forEach((p, i) => {
    for (const j of [0, 1, 2]) {
      const { graphic, outcome } = view("C02-U01/0", i, j);
      const [m, f] = cells(graphic);
      assert.deepEqual(
        m.map((s, k) => s === "ABC"[k] + "*"),
        span(3).map((k) => k === j),
      );
      assert.equal(f[j], p[j] + "*");
      assert.ok(outcome.includes("ABC"[j] + p[j]));
      assert.match(outcome, p[j] === p[j].toLowerCase() ? /杂合/ : /纯合/);
    }
  });
});

test("2.2 混入全黄上一代只增大分母，F₂ 绿粒比保持四分之一", () => {
  for (const n of [4, 8, 12, 16, 20, 24]) {
    const { graphic, outcome } = view("C02-U02/3", n);
    const [f2, combined] = cells(graphic);
    assert.equal(f2[1] / sum(f2), 0.25);
    assert.deepEqual(combined, [18, 6, n]);
    assert.ok(combined[1] / sum(combined) < 0.25);
    assert.ok(outcome.includes(`${+(600 / (24 + n)).toFixed(2)}%`));
  }
});

test("2.3 分别数有皱粒的行和出现的皱粒，涵盖四行全无、四行都有", () => {
  for (const n of [4, 8, 12])
    for (let k = 0; k <= 4; k++) {
      const { graphic, outcome } = view("C02-U03/4", k, n);
      const rows = cells(graphic);
      assert.equal(rows.length, 4);
      assert.ok(rows.every((row) => sum(row) === n));
      assert.equal(rows.filter(([, r]) => r > 0).length, k);
      assert.equal(sum(rows.map(([, r]) => r)), k);
      assert.ok(outcome.includes(`${k}/4，皱粒占 ${k}/${4 * n}`));
    }
});

test("2.4 两个边际数不变时，黄圆范围从容斥下界到完全重合", () => {
  for (let n = 12 + 12 - 16; n <= 12; n++) {
    const { graphic, outcome } = view("C02-U04/0", n);
    const rows = cells(graphic);
    const yellow = rows.slice(0, 3).flat(),
      green = rows[3];
    assert.equal(yellow.length, 12);
    assert.equal(count(rows.flat(), 0), 12);
    assert.equal(count(yellow, 0), n);
    assert.deepEqual(outcome.match(/\d+/g).map(Number), [
      n,
      count(yellow, 1),
      count(green, 0),
      count(green, 1),
    ]);
  }
});

test("2.5 两个单位点分别按 3∶1 或 1∶1 相乘，核对两层互斥事件", () => {
  [
    [9, 3, 3, 1],
    [6, 6, 2, 2],
    [4, 4, 4, 4],
  ].forEach((weights, i) => {
    const { graphic, outcome } = view("C02-U05/1", i);
    const nodes = graphic.nodes;
    const value = (index) => Number(nodes[index][0].split(" ")[1]);
    assert.deepEqual([2, 3, 5, 6].map(value), weights);
    assert.equal(value(1), weights[0] + weights[1]);
    assert.equal(value(4), weights[2] + weights[3]);
    assert.deepEqual(
      nodes.flatMap((n, j) => (n[3] ? [j] : [])),
      [3, 5],
    );
    assert.ok(outcome.includes(`合计 ${weights[1] + weights[2]}/16`));
  });
});

test("2.5 从四次四格棋盘的 256 条等可能路径独立复核各个顺序", () => {
  let paths = [""];
  for (let i = 0; i < 4; i++)
    paths = paths.flatMap((p) => ["AA", "Aa", "aA", "aa"].map((g) => p + (g === "aa" ? "1" : "0")));
  for (let k = 0; k <= 4; k++) {
    const matches = paths.filter((p) => count([...p], "1") === k);
    const { graphic, outcome } = view("C02-U05/3", k);
    const orders = cells(graphic).map((row) => row.join(""));
    assert.deepEqual(orders.sort(), [...new Set(matches)].sort());
    assert.ok(outcome.includes(`${matches.length}/256`));
  }
});

// Integrate the density of the radius of one or three independent standard
// normals, so the check does not use the model's incomplete gamma calculation.
function rightTail(x, df) {
  const end = Math.sqrt(x),
    intervals = 1024,
    step = end / intervals;
  const density = (z) => Math.sqrt(2 / Math.PI) * z ** (df - 1) * Math.exp((-z * z) / 2);
  let area = density(0) + density(end);
  for (let i = 1; i < intervals; i++) area += (i % 2 ? 4 : 2) * density(i * step);
  return 1 - (area * step) / 3;
}

test("2.6 右尾用独立数值积分核对，零点为 100%，在各自临界值两侧改变判断", () => {
  for (const df of [1, 3]) {
    const tail = span(11).map((x) => +(100 * rightTail(x, df)).toFixed(3));
    for (const x of span(11)) {
      const { graphic, outcome } = view("C02-U06/3", df === 1 ? 0 : 1, x);
      assert.equal(graphic.reference, 5);
      assert.equal(graphic.unit, "%");
      assert.equal(graphic.at, x);
      assert.deepEqual(graphic.lines[0][1], tail);
      assert.ok(outcome.includes(tail[x] + "%"));
      assert.equal(outcome.includes("不拒绝"), x < (df === 1 ? 3.841 : 7.815));
    }
  }
});

test("2.7 六种双亲组合中女儿继承父方 X，儿子表现与否只由母方的 X 决定", () => {
  for (const father of [0, 1])
    for (const mother of [0, 1, 2]) {
      const { graphic, outcome } = view("C02-U07/2", father, mother);
      const [root, d, d1, d2, s, s1, s2] = graphic.nodes;
      const maternal = [
        ["X⁺", "X⁺"],
        ["X⁺", "Xᵐ"],
        ["Xᵐ", "Xᵐ"],
      ][mother];
      const paternal = father ? "Xᵐ" : "X⁺";
      assert.equal(root[0], paternal + "Y");
      assert.equal(d[1], 0);
      assert.equal(s[1], 0);
      assert.deepEqual(
        [d1, d2, s1, s2].map((n) => n[1]),
        [1, 1, 4, 4],
      );
      assert.deepEqual(
        [d1[0], d2[0]],
        maternal.map((m) => m + paternal),
      );
      assert.deepEqual(
        [s1[0], s2[0]],
        maternal.map((m) => m + "Y"),
      );
      for (const [g, , , marked] of [d1, d2, s1, s2]) assert.equal(marked, ["XᵐXᵐ", "XᵐY"].includes(g));
      assert.deepEqual(outcome.match(/\d(?=\/2)/g).map(Number), [father ? mother : 0, mother]);
    }
});

test("2.8 四株待定重新归类后总数不变，检查两端和中间比值", () => {
  [1.5, 1.86, 2.33, 3, 4].forEach((ratio, i) => {
    const { graphic, outcome } = view("C02-U08/1", i);
    const [base, assigned] = cells(graphic);
    assert.deepEqual(base, [12, 4, 4]);
    assert.equal(sum(assigned), sum(base));
    assert.deepEqual(assigned, [12 + i, 4 + (4 - i), 0]);
    assert.ok(outcome.includes(`${ratio}∶1`));
  });
});

test("3.1 边缘与中央各 24 格，均匀浅色和分区花瓣的色素总量相同", () => {
  for (let i = 0; i < 3; i++) {
    const { graphic, outcome } = view("C03-U01/1", i);
    const rows = cells(graphic),
      flat = rows.flat();
    const center = rows.slice(1, -1).flatMap((row) => row.slice(1, -1));
    assert.equal(center.length, 24);
    assert.equal(flat.length, 48);
    assert.equal(sum(flat.map((n) => [2, 1, 0][n])), 48);
    assert.ok(center.every((v) => v === [1, 2, 0][i]));
    assert.equal(count(flat, 1), i === 0 ? 48 : 0);
    assert.match(outcome, /1 单位/);
  }
});

test("3.2 YY 从全不存活到全部存活时，Yy 不变，分母只计存活个体", () => {
  for (let n = 0; n <= 8; n++) {
    const { graphic, outcome } = view("C03-U02/0", n);
    const [before, after] = cells(graphic);
    assert.deepEqual(before, [8, 16, 8]);
    assert.deepEqual(after, [n, 16, 8]);
    assert.ok(outcome.includes(`16/${32 - (8 - n)}`));
    if (n === 0) assert.match(outcome, /2\/3/);
    else if (n === 8) assert.match(outcome, /1\/2/);
    else assert.ok(outcome.includes(+(1600 / sum(after)).toFixed(2) + "%"));
  }
});

test("3.2 用无序集合去重两份等位基因，逐格核对新增的杂合型", () => {
  for (let n = 1; n <= 6; n++) {
    const { graphic, outcome } = view("C03-U02/1", n);
    const rows = cells(graphic),
      known = new Set();
    rows.forEach((row, i) =>
      row.forEach((v, j) => {
        const key = [i, j].sort().join("/");
        assert.equal(v, i === j ? 0 : known.has(key) ? 2 : 1);
        known.add(key);
      }),
    );
    assert.equal(known.size, [1, 3, 6, 10, 15, 21][n - 1]);
    assert.deepEqual(
      graphic.focus,
      span(n - 1).map((r) => [r, n - 1]),
    );
    assert.deepEqual(outcome.match(/\d+/g).map(Number), [n, known.size - n, known.size]);
  }
});

test("3.3 对调遮盖位点后图形转置，四格合并的比例不变", () => {
  for (const d of [0, 1]) {
    const { graphic: a, outcome } = view("C03-U03/3", 0, d);
    const b = view("C03-U03/3", 1, d).graphic;
    const mask = [0, 0, 0, 0],
      clear = [1, 1, 1, 2];
    assert.deepEqual(cells(a), d ? [mask, mask, mask, clear] : [clear, clear, clear, mask]);
    assert.deepEqual(
      cells(b),
      span(4).map((c) => cells(a).map((row) => row[c])),
    );
    const expected = d ? [12, 3, 1] : [9, 3, 4];
    assert.deepEqual(outcome.match(/\d+/g).map(Number), expected);
    assert.deepEqual(
      (d ? [0, 1, 2] : [1, 2, 0]).map((v) => count(cells(b).flat(), v)),
      expected,
    );
  }
});

test("3.4 各自缺 A、缺 B 及两种交叉搭配，按 F₁ 的正常拷贝核对功能", () => {
  for (const m of [0, 1])
    for (const f of [0, 1]) {
      const { graphic, outcome } = view("C03-U04/2", m, f);
      const [a, b, child] = cells(graphic).map((row) => row.map(([name]) => name));
      assert.deepEqual(a, m ? ["A", "b¹"] : ["a¹", "B"]);
      assert.deepEqual(b, f ? ["A", "b²"] : ["a²", "B"]);
      const copies = [...a, ...b];
      assert.deepEqual(
        child,
        ["A", "B"].map((v) => (copies.includes(v) ? "有 " : "缺 ") + v),
      );
      assert.equal(outcome.includes("紫花"), copies.includes("A") && copies.includes("B"));
    }
});

test("3.5 乙组有斑者中大斑从零到全部时，外显率仍等于甲组", () => {
  for (let n = 0; n <= 16; n++) {
    const { graphic, outcome } = view("C03-U05/1", n);
    const [a, b] = cells(graphic);
    for (const row of [a, b]) {
      assert.equal(sum(row), 20);
      assert.equal(row[1] + row[2], 16);
    }
    assert.equal(b[2], n);
    assert.deepEqual(outcome.match(/[\d.]+(?=%)/g).map(Number), [80, 25, n * 6.25]);
  }
});

test("3.5 仅中档光照的均值改变，检验两段差值而非只比端点", () => {
  for (let n = 2; n <= 10; n++) {
    const { graphic, outcome, why } = view("C03-U05/3", n);
    const [a, b] = graphic.lines.map(([, vs]) => vs);
    const gap = b.map((v, i) => v - a[i]);
    assert.deepEqual(gap, [2, n - 4, 2]);
    assert.equal(why.includes("没有显示互作"), new Set(gap).size === 1);
    if (n === 4) assert.match(outcome, /同分/);
    if (n === 2) assert.match(outcome, /甲型高 2/);
    if (n === 10) assert.match(outcome, /乙型高 6/);
  }
});

test("3.6 两个位点的 1∶2∶1 分布按不同间距叠加，核对离散株高", () => {
  const distributions = [
    [1, 4, 6, 4, 1],
    [1, 2, 3, 4, 3, 2, 1],
    [1, 2, 1, 2, 4, 2, 1, 2, 1],
  ];
  distributions.forEach((expected, i) => {
    const { graphic, outcome } = view("C03-U06/0", i + 1);
    assert.deepEqual(
      graphic.items,
      expected.map((v, j) => [`${40 + j} 厘米`, v]),
    );
    assert.ok(outcome.includes(expected.join("∶")));
    assert.equal(sum(expected), 16);
  });
});

test("3.6 追溯叶绿体标记的来源，正反交不改变两种核基因型的份额", () => {
  for (const mother of [0, 1])
    for (const star of [0, 1]) {
      const { graphic, outcome } = view("C03-U06/3", mother, star);
      const parents = new Set(graphic.nodes.map(([, p]) => p));
      const children = graphic.nodes.filter((_, i) => !parents.has(i)).map((v) => v[0]);
      assert.deepEqual(
        children.map((s) => s.replace("★", "")),
        ["Aa", "aa"],
      );
      const marked = mother === star;
      assert.equal(children.filter((s) => s.includes("★")).length, marked ? 2 : 0);
      assert.equal(graphic.nodes.filter(([label]) => label.startsWith("卵")).length, mother === 0 ? 2 : 1);
      assert.match(outcome, marked ? /都带星/ : /都不带星/);
    }
});
