import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evolutionReadings as readings } from "../labs/read-evolution.ts";

const read = (key, ...args) => readings[key].show(Object.freeze(args));
const values = (g) => g.rows.map(([, v]) => v);
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
const count = (xs, value) => xs.filter((x) => x === value).length;
const strip = (row) => row.map((s) => s.replace(/\*$/, ""));

// Ignore prose, labels, and even the cursor position on curves. On flow and
// track diagrams retain only the geometry of missing and highlighted cells.
function drawing(g) {
  switch (g.kind) {
    case "dots":
    case "field":
      return values(g);
    case "flow":
    case "tracks":
      return values(g).map((row) => row.map((s) => [s === "—", s.endsWith("*")]));
    case "ribbon":
      return values(g).map((row) => row.map(([, ...piece]) => piece));
    case "lineage":
      return g.nodes.map(([, ...node]) => node);
    case "plot":
      return g.lines.map(([, line]) => line);
    case "bars":
      return g.items.map(([, n]) => n);
    default:
      assert.fail(g.kind);
  }
}

function choices(axis) {
  if (axis.labels) {
    assert.ok(axis.labels.length >= 2 && axis.labels.length <= 4);
    return axis.labels.map((_, i) => i);
  }
  const { min, max, step } = axis;
  assert.ok(min < max && step > 0 && (max - min) % step === 0);
  return Array.from({ length: 1 + (max - min) / step }, (_, i) => min + i * step);
}

test("16、17 章的图都落在实际讲解段，每节一至两幅", () => {
  const keys = Object.keys(readings);
  for (const key of keys) assert.match(key, /^C1[67]-U0[1-8]\/\d+$/);
  for (const c of [16, 17]) {
    const lessons = JSON.parse(readFileSync(new URL(`../course/C${c}.json`, import.meta.url), "utf8"));
    const kinds = new Set();
    lessons.forEach((lesson, i) => {
      const prefix = `C${c}-U${String(i + 1).padStart(2, "0")}/`;
      const here = keys.filter((k) => k.startsWith(prefix));
      assert.ok(here.length >= 1 && here.length <= 2, lesson.title);
      for (const k of here) {
        assert.ok(lesson.blocks[Number(k.slice(prefix.length))]?.body, k);
        kinds.add(read(k, ...readings[k].axes.map((a) => a.start)).graphic.kind);
      }
    });
    assert.ok(kinds.size >= 3);
  }
});

for (const [key, model] of Object.entries(readings)) {
  test(`${key} 全部设置都可复现，且去掉文字后图形仍可区分`, () => {
    assert.match(model.title, /？$/);
    assert.ok([1, 2].includes(model.axes.length));
    let combinations = [[]];
    for (const axis of model.axes) {
      const domain = choices(axis);
      assert.ok(domain.includes(axis.start) && domain.every(Number.isSafeInteger));
      combinations = combinations.flatMap((prev) => domain.map((v) => [...prev, v]));
    }
    const seen = new Set();
    for (const args of combinations) {
      const before = [...args];
      const observation = model.show(Object.freeze(args));
      assert.deepEqual(args, before);
      assert.deepEqual(observation, model.show([...before]));
      const { graphic: g, outcome, why } = observation;
      assert.ok(g.title && outcome && why);
      JSON.stringify(observation, (_, value) => {
        if (typeof value === "number") assert.ok(Number.isFinite(value));
        if (typeof value === "string") assert.doesNotMatch(value, /NaN|Infinity|undefined|null|[；;：:]/);
        return value;
      });
      if (g.kind === "dots") {
        for (const row of values(g)) {
          assert.equal(row.length, g.groups.length);
          assert.ok(sum(row) <= 60 && row.every((n) => Number.isInteger(n) && n >= 0));
        }
      }
      if (g.kind === "field") {
        for (const row of values(g)) {
          assert.ok(row.length <= 12 && row.every((n) => g.groups[n]));
          assert.equal(row.length, g.rows[0][1].length);
        }
        for (const [r, c] of g.focus) assert.ok(g.groups[g.rows[r][1][c]]);
      }
      if (g.kind === "lineage") {
        const depths = [];
        const parents = new Set();
        g.nodes.forEach(([, parent], i) => {
          if (i === 0) assert.equal(parent, -1);
          else {
            assert.ok(parent >= 0 && parent < i);
            parents.add(parent);
          }
          depths.push(i ? depths[parent] + 1 : 1);
        });
        assert.ok(Math.max(...depths) <= 4 && depths.length - parents.size <= 6);
      }
      if (g.kind === "ribbon") {
        const widths = values(g).map((row) => sum(row.map(([, w]) => w)));
        assert.ok(widths.every((w) => w === widths[0] && w > 0));
        assert.ok(
          values(g)
            .flat()
            .every(([, w, t]) => w > 0 && t >= 0 && t <= 6),
        );
      }
      if (g.kind === "plot") {
        assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
        for (const [, line] of g.lines) assert.equal(line.length, g.labels.length);
      }
      if (g.kind === "bars") assert.ok(g.items.every(([, n]) => n >= 0));
      const mark = JSON.stringify(drawing(g));
      assert.ok(!seen.has(mark), key + " " + args);
      seen.add(mark);
    }
  });
}

test("16.1 全裂看分割范围，胚盘的比例要折回全卵", () => {
  for (const partial of [0, 1])
    for (const share of [25, 50, 75]) {
      const { graphic, outcome } = read("C16-U01/1", partial, share);
      const spans = values(graphic)[1].map(([, n]) => n);
      assert.deepEqual(spans, partial ? [share * 0.4, (100 - share) * 0.4, 60] : [share, 100 - share]);
      assert.ok(outcome.includes(partial ? "偏裂" : share === 50 ? "均等全裂" : "不等全裂"));
      assert.ok(outcome.includes(`${spans[0]}% 和 ${spans[1]}%`));
    }
});

test("16.2 相同的清除量，指端连续区域可以是一片或三片", () => {
  for (const depth of [1, 2, 3])
    for (const outer of [0, 1]) {
      const { graphic, outcome } = read("C16-U02/2", outer, depth);
      const rows = values(graphic);
      assert.equal(count(rows.flat(), 1), 2 * depth);
      assert.ok(outcome.includes(`剩 ${count(rows.flat(), 0)} 个`));
      rows.forEach((row, i) => assert.equal(row.join("").match(/0+/g).length, outer || i >= depth ? 1 : 3));
    }
});

test("16.3 包含等于阈值的点，抑制可消去整个表达区", () => {
  for (const [threshold, block, active] of [
    [100, 0, [1]],
    [100, 1, []],
    [60, 2, [5]],
    [50, 1, [3, 4, 5, 6]],
    [20, 2, [5, 6, 7, 8, 9]],
  ]) {
    const { graphic, outcome } = read("C16-U03/3", threshold, block);
    const result = values(graphic)[2];
    assert.deepEqual(
      result.flatMap((v, i) => (v ? [i + 1] : [])),
      active,
    );
    assert.ok(outcome.includes(active.length ? `共 ${active.length} 处` : "没有一处"));
  }
});

test("16.4 副体节由上一节后部与下一节前部组成", () => {
  for (const [i, pair] of [
    ["甲后", "乙前"],
    ["乙后", "丙前"],
    ["丙后", "丁前"],
  ].entries()) {
    const { graphic, outcome } = read("C16-U04/2", i);
    const [normal, shifted, selected] = values(graphic);
    const expand = (row) => row.flatMap(([name, w, , mark]) => Array(w).fill(mark ? name : ""));
    assert.deepEqual(
      expand(normal).filter(Boolean),
      pair.flatMap((s) => [s[0], s[0]]),
    );
    assert.deepEqual(
      selected.slice(1, 3).map((p) => p[0]),
      pair,
    );
    const start = expand(shifted).findIndex(Boolean);
    assert.equal(start, 2 * i + 1);
    assert.equal(selected[0][1], start);
    assert.ok(outcome.includes(pair.map((x) => x[0]).join("、")));
  }
});

test("16.5 三个前界依次向后，框选处恰是三个表达域的交集", () => {
  for (const end of [4, 5, 6, 7, 8, 9])
    for (const start of [5, 6, 7, 8]) {
      const { graphic, outcome } = read("C16-U05/2", end, start);
      const rows = values(graphic);
      assert.deepEqual(
        rows.map((r) => r.findIndex(Boolean) + 1),
        [1, 3, start],
      );
      assert.deepEqual(
        rows.map((r) => r.findLastIndex(Boolean) + 1),
        [end, 9, 10],
      );
      const common = rows[0].flatMap((_, j) =>
        rows.every((r) => r[j])
          ? [
              [0, j],
              [1, j],
              [2, j],
            ]
          : [],
      );
      assert.deepEqual(graphic.focus, common);
      assert.ok(outcome.includes(common.length ? `${common.length / 3} 处` : "没有"));
    }
});

test("16.6 逐轮复核缺 A、B、C 时的扩展与器官身份", () => {
  const expected = [
    ["— B BC C", "C BC BC C", "心皮 雄蕊 雄蕊 心皮"],
    ["A A C C", "A A C C", "萼片 萼片 心皮 心皮"],
    ["A AB B —", "A AB AB A", "萼片 花瓣 花瓣 萼片"],
  ];
  expected.forEach((rows, i) => {
    const { graphic } = read("C16-U06/1", i);
    assert.deepEqual(
      values(graphic)
        .slice(1)
        .map((r) => strip(r).join(" ")),
      rows,
    );
  });
});

test("16.6 维持、早变、晚变的末端分别有 0、2、1 个偏离", () => {
  for (const initial of [0, 1])
    for (const time of [0, 1, 2]) {
      const { graphic, outcome } = read("C16-U06/2", initial, time);
      const changed = [[], ["甲", "甲一", "甲二"], ["甲一"]][time];
      const labels = graphic.nodes.map(([s]) => s.slice(0, -1));
      const paths = graphic.nodes.slice(1).map(([, p], i) => labels[p] + "→" + labels[i + 1]);
      assert.deepEqual(paths, ["祖→甲", "祖→乙", "甲→甲一", "甲→甲二", "乙→乙一", "乙→乙二"]);
      for (const [s, , , mark] of graphic.nodes) {
        const switched = changed.includes(s.slice(0, -1));
        assert.equal(mark, switched);
        assert.equal(s.at(-1), Boolean(initial) !== switched ? "开" : "关");
      }
      assert.ok(outcome.includes(`${[0, 2, 1][time]} 个偏离`));
    }
});

test("16.7 两个独立选择的联合结果与互补分配的边际概率相同", () => {
  for (const p of [25, 50, 75]) {
    const { graphic, outcome } = read("C16-U07/1", p);
    const [independent, coordinated] = values(graphic);
    const expected = [0, 0, 0, 0];
    for (const i of [0, 25, 50, 75])
      for (const j of [0, 25, 50, 75]) {
        const a = i < p,
          b = j < 100 - p;
        expected[a ? (b ? 2 : 0) : b ? 1 : 3]++;
      }
    assert.deepEqual(independent, expected);
    assert.ok(outcome.includes(`${(expected[0] + expected[1]) * 6.25}%`));
    assert.deepEqual(coordinated, [expected[0] + expected[2], expected[1] + expected[2], 0, 0]);
  }
});

test("16.7 仅有一侧响应或都不能响应时，不擅自判为三级", () => {
  ["次级 初级 次级", "次级 初级 待定", "待定 初级 次级", "待定 初级 待定"].forEach((result, i) => {
    const { graphic, outcome } = read("C16-U07/3", i);
    assert.deepEqual(
      values(graphic).map((r) => strip(r)[2]),
      result.split(" "),
    );
    assert.ok(outcome.includes(`${count(result.split(" "), "次级")} 个`));
  });
});

test("16.8 未查、未见和可见有各自的分母，不由外观判断功能", () => {
  for (const eyes of [4, 8, 12]) {
    const rows = [
      [0, 0, 12],
      [0, eyes, 12 - eyes],
      [eyes / 2, eyes / 2, 12 - eyes],
      [eyes, 0, 12 - eyes],
    ];
    rows.forEach((row, i) => {
      const { graphic, outcome, why } = read("C16-U08/1", eyes, i);
      assert.deepEqual(values(graphic), [[eyes, 12 - eyes, 0], row]);
      assert.ok(outcome.includes(i ? `${row[0]} 处可见` : "未知"));
      assert.match(why, /功能证据/);
    });
  }
});

test("17.1 两地的频率不变，合并值随样本构成改变", () => {
  for (const [n, rate] of [
    [2, 30],
    [10, 50],
    [18, 70],
  ]) {
    const { graphic, outcome } = read("C17-U01/0", n);
    const [first, second] = values(graphic);
    assert.deepEqual(first, [15, 5, 5, 15]);
    const [a, b, c, d] = second;
    assert.equal(a + b, 2 * n);
    assert.equal(c + d, 40 - 2 * n);
    assert.equal(a / (a + b), 0.75);
    assert.equal(c / (c + d), 0.25);
    assert.equal(((a + c) * 100) / sum(second), rate);
    assert.ok(outcome.includes(rate + "%"));
  }
});

test("17.2 两类纯合与两条杂合路径拼满 25 格，单态时没有杂合子", () => {
  for (const p of [0, 20, 40, 60, 80, 100]) {
    const { graphic, outcome } = read("C17-U02/0", p);
    const cells = values(graphic).flat();
    const rate = p / 100,
      other = 1 - rate;
    [rate ** 2, rate * other, rate * other, other ** 2].forEach((v, i) => close(count(cells, i) / 25, v));
    assert.ok(outcome.includes(Math.round(200 * rate * other) + "%"));
  }
});

test("17.2 保留 A 的 40 份拷贝也能从全纯合变到全杂合", () => {
  for (let het = 0; het <= 40; het += 2) {
    const { graphic, outcome } = read("C17-U02/2", het);
    const [[a, h, b], expected] = values(graphic);
    assert.equal(2 * a + h, 40);
    assert.equal(2 * b + h, 40);
    assert.equal(h, het);
    assert.deepEqual(expected, [10, 20, 10]);
    assert.ok(outcome.includes(het === 20 ? "符合" : het < 20 ? "少" : "多"));
  }
});

test("17.3 女儿中的 aa 按双亲 X 频率的乘积计算", () => {
  for (const [m, expected] of [0, 9, 16, 21, 24, 25].entries()) {
    const { graphic, outcome } = read("C17-U03/1", m * 10);
    const [female, male, aa, square] = graphic.items.map(([, n]) => n);
    assert.equal((female + male) / 2, 50);
    assert.equal(aa, expected);
    assert.equal(square - aa, (female - male) ** 2 / 400);
    assert.ok(outcome.endsWith(`${aa}%。`));
  }
});

test("17.3 两处的边际都为 1∶2∶1，只有中间一张联合表可逐格相乘", () => {
  for (const k of [0, 1, 2]) {
    const { graphic, outcome } = read("C17-U03/3", k);
    const rows = values(graphic);
    const rowSums = rows.map(sum),
      colSums = rows[0].map((_, c) => sum(rows.map((r) => r[c])));
    assert.deepEqual(rowSums, [4, 8, 4]);
    assert.deepEqual(colSums, [4, 8, 4]);
    assert.equal(
      rows.every((r, i) => r.every((v, j) => v * 16 === rowSums[i] * colSums[j])),
      k === 1,
    );
    assert.equal(rows[1][1], [0, 4, 8][k]);
    assert.ok(outcome.includes(`占 ${(rows[1][1] * 100) / 16}%`));
  }
});

test("17.4 用逐份独立传递复算所有概率、期望与频率方差", () => {
  for (let n = 1; n <= 5; n++)
    for (const percent of [25, 50, 75]) {
      const p = percent / 100;
      const { graphic, outcome } = read("C17-U04/1", n, percent);
      const model = graphic.lines[0][1];
      let expected = [100];
      for (let i = 0; i < 2 * n; i++) {
        const next = Array(expected.length + 1).fill(0);
        expected.forEach((v, k) => {
          next[k] += v * (1 - p);
          next[k + 1] += v * p;
        });
        expected = next;
      }
      assert.equal(model.length, 2 * n + 1);
      model.forEach((v, k) => close(v, expected[k]));
      close(sum(model), 100);
      close(sum(model.map((v, k) => (v * k) / 100)), 2 * n * p);
      close(sum(model.map((v, k) => (v * (k / (2 * n) - p) ** 2) / 100)), (p * (1 - p)) / (2 * n));
      const mode = expected.indexOf(Math.max(...expected));
      assert.equal(graphic.at, mode);
      assert.ok(outcome.includes(`${mode} 份 A`));
      assert.ok(outcome.includes(`平均为 ${2 * n * p} 份`));
    }
});

test("17.5 隐性纯合不计入时，检验频率简式与总贡献为零的例外", () => {
  for (const percent of [0, 20, 40, 60, 80, 100]) {
    const { graphic, outcome } = read("C17-U05/1", percent);
    const [before, weighted] = values(graphic);
    const q = percent / 100;
    assert.equal(sum(before), 50);
    assert.equal(sum(weighted), 50);
    assert.equal(before[1] + before[2], 50 * q);
    close(before[2], 50 * q * q);
    assert.deepEqual(weighted, [before[0], before[1], 0, before[2]]);
    const total = weighted[0] + weighted[1];
    if (q === 1) {
      assert.equal(total, 0);
      assert.match(outcome, /总贡献为零.*无定义/);
      assert.doesNotMatch(outcome, /%/);
    } else {
      close(weighted[1] / total, q / (1 + q));
      assert.ok(outcome.includes(Number(((100 * q) / (1 + q)).toFixed(2)) + "%"));
    }
  }
});

test("17.5 用三类合子的贡献独立检验交点和两边的变化方向", () => {
  for (const [i, [AA, aa]] of [
    [90, 70],
    [80, 80],
    [70, 90],
  ].entries()) {
    const { graphic, outcome } = read("C17-U05/2", i);
    const [lossA, lossa] = graphic.lines.map(([, vs]) => vs);
    assert.equal(graphic.labels[graphic.at], ["25%", "50%", "75%"][i]);
    assert.ok(outcome.includes(graphic.labels[graphic.at]));
    graphic.labels.forEach((label, j) => {
      const q = parseInt(label) / 100,
        p = 1 - q;
      const weights = [p * p * AA, 2 * p * q * 100, q * q * aa];
      const next = (weights[1] / 2 + weights[2]) / sum(weights);
      close(lossA[j], 100 - (weights[0] + weights[1] / 2) / p);
      close(lossa[j], 100 - (weights[2] + weights[1] / 2) / q);
      if (j === graphic.at) close(next, q);
      else assert.equal(next > q, j < graphic.at);
    });
  }
});

test("17.6 各条路径都有亲子连接，未传下这段的祖辈仍在家谱中", () => {
  const expected = [
    ["母亲", "父亲", "外祖母", "祖母"],
    ["母亲", "父亲", "外祖父", "祖父"],
    ["母亲", "外祖母"],
    ["父亲", "祖父"],
  ];
  expected.forEach((route, i) => {
    const { graphic, outcome } = read("C17-U06/1", i);
    const nodes = graphic.nodes;
    assert.equal(nodes.length, 7);
    assert.deepEqual(
      nodes.filter((n) => n[3]).map((n) => n[0]),
      ["本人", ...route],
    );
    for (const [label, parent, , marked] of nodes.slice(3)) {
      assert.equal(nodes[parent][0], label.startsWith("外") ? "母亲" : "父亲");
      if (marked) assert.ok(outcome.includes(label));
    }
  });
});

test("17.7 同一终点可来自不同环节，全部受阻后不再重复扣除", () => {
  for (const lost of [5, 10, 15, 20])
    for (const step of [0, 1, 2]) {
      const { graphic, outcome } = read("C17-U07/2", step, lost);
      let entered = 20;
      values(graphic).forEach(([passed, failed, earlier], i) => {
        assert.equal(passed + failed, entered);
        assert.equal(earlier, 20 - entered);
        assert.equal(failed, i === step ? lost : 0);
        entered = passed;
      });
      assert.equal(entered, 20 - lost);
      assert.ok(outcome.includes(`${entered} 次`));
      assert.ok(outcome.includes(step === 0 ? "形成前" : "形成后"));
    }
});

test("17.8 同是四段中的一段，长度权重从一成到四成", () => {
  const rates = [
    [25, 25, 25, 25],
    [10, 20, 30, 40],
    [40, 30, 20, 10],
  ];
  rates.forEach((row, layout) =>
    row.forEach((percent, source) => {
      const { graphic, outcome } = read("C17-U08/2", source, layout);
      const [byCount, byLength] = values(graphic);
      for (const band of [byCount, byLength]) {
        const marked = band.filter((p) => p[3]);
        assert.equal(marked.length, 1);
        assert.equal(marked[0][0], "甲乙丙丁"[source]);
        assert.equal((marked[0][1] * 100) / sum(band.map((p) => p[1])), band === byCount ? 25 : percent);
      }
      assert.ok(outcome.includes(`占总长度的 ${percent}%`));
    }),
  );
});
