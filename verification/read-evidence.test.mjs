import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evidenceReadings as readings } from "../labs/read-evidence.ts";

const show = (key, ...values) => readings[key].show(Object.freeze(values));
const rows = (key, ...values) => show(key, ...values).graphic.rows.map(([, cells]) => cells);
const sum = (values) => values.reduce((a, b) => a + b, 0);
const widths = (pieces) => pieces.map(([, size]) => size);
const integers = (s) => s.match(/\d+/g)?.map(Number);
const axisValues = (a) =>
  a.labels
    ? a.labels.map((_, i) => i)
    : Array.from({ length: 1 + (a.max - a.min) / a.step }, (_, i) => a.min + i * a.step);

test("第 7 至 10 章每节均有对应讲解段落，按实际节号和从零起算的段序定位", () => {
  const remaining = new Set(Object.keys(readings));
  for (const chapter of ["C07", "C08", "C09", "C10"]) {
    const lessons = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    const kinds = new Set();
    lessons.forEach((lesson, i) => {
      const id = `${chapter}-U${String(i + 1).padStart(2, "0")}`;
      const hits = lesson.blocks.map((_, j) => id + "/" + j).filter((key) => remaining.has(key));
      assert.ok(hits.length >= 1 && hits.length <= 2, id);
      for (const key of hits) {
        remaining.delete(key);
        const model = readings[key];
        kinds.add(show(key, ...model.axes.map((a) => a.start)).graphic.kind);
      }
    });
    assert.ok(kinds.size >= 3, chapter);
  }
  assert.equal(remaining.size, 0);
});

function assertShape(g) {
  if (g.kind === "dots" || g.kind === "field") {
    const n = g.rows[0][1].length;
    for (const [, values] of g.rows) {
      assert.equal(values.length, n);
      assert.ok(values.every((v) => Number.isInteger(v) && v >= 0));
      if (g.kind === "dots") {
        assert.equal(n, g.groups.length);
        assert.ok(sum(values) <= 60);
      } else {
        assert.ok(n <= 12 && values.every((v) => v < g.groups.length));
        for (const [r, c] of g.focus) assert.ok(g.rows[r]?.[1][c] !== undefined);
      }
    }
  } else if (g.kind === "lineage") {
    const levels = [];
    const parents = new Set();
    g.nodes.forEach(([, p], i) => {
      assert.ok(i ? p >= 0 && p < i : p === -1);
      levels.push(p < 0 ? 1 : levels[p] + 1);
      if (p >= 0) parents.add(p);
    });
    assert.ok(Math.max(...levels) <= 4 && g.nodes.length - parents.size <= 6);
  } else if (g.kind === "ribbon") {
    const total = sum(widths(g.rows[0][1]));
    for (const [, pieces] of g.rows) {
      assert.ok(pieces.every(([, n, color]) => n > 0 && color >= 0 && color <= 6));
      assert.equal(sum(widths(pieces)), total);
    }
  } else if (g.kind === "plot") {
    assert.ok(g.labels.length >= 3 && g.labels.length <= 21 && g.labels[g.at]);
    for (const [, values] of g.lines) assert.equal(values.length, g.labels.length);
  } else if (g.kind === "bars") {
    assert.ok(g.items.every(([, v]) => v >= 0));
  } else {
    assert.ok(["flow", "tracks"].includes(g.kind));
    assert.ok(g.rows.every(([, v]) => v.length === g.rows[0][1].length && v.every((s) => s.length > 0)));
  }
}

for (const [key, m] of Object.entries(readings)) {
  test(`${key} 控件全组合不改输入，图中数据随条件改变`, () => {
    assert.match(m.title, /？$/);
    assert.ok(m.axes.length >= 1 && m.axes.length <= 2);
    const levels = m.axes.map((a) => {
      if (a.labels)
        assert.ok(a.labels.length >= 2 && a.labels.length <= 4 && a.labels.every((s) => [...s].length <= 7));
      else assert.ok(a.step > 0 && Number.isInteger((a.max - a.min) / a.step));
      const values = axisValues(a);
      assert.ok(values.every(Number.isSafeInteger) && values.includes(a.start));
      return values;
    });
    const tuples = levels.reduce((all, vs) => all.flatMap((t) => vs.map((v) => [...t, v])), [[]]);
    const allGraphics = new Set();
    for (const tuple of tuples) {
      const frozen = Object.freeze(tuple);
      const observation = m.show(frozen);
      const { graphic, why, outcome } = observation;
      assert.deepEqual(observation, m.show([...tuple]));
      assert.ok(graphic.title && why && outcome);
      assert.doesNotMatch(
        JSON.stringify([m.title, m.axes, observation], (_, v) => {
          if (typeof v === "number") assert.ok(Number.isFinite(v));
          return v;
        }),
        /NaN|Infinity|undefined|null|[；：;]|\d+:\d+/,
      );
      assertShape(graphic);
      const { title, ...data } = graphic;
      const drawing = JSON.stringify(data);
      assert.ok(!allGraphics.has(drawing), `${key} ${tuple} 的图形数据重复`);
      allGraphics.add(drawing);
    }
  });
}

test("7.1 附加分子从零增至四个不增加目标位点的份数", () => {
  for (const [mode, n] of [
    [0, 1],
    [1, 2],
  ]) {
    for (const added of [0, 4]) {
      const [molecules, locus] = rows("C07-U01/0", mode, added);
      assert.equal(sum(molecules), n + added);
      assert.equal(sum(locus), n);
      assert.deepEqual(integers(show("C07-U01/0", mode, added).outcome), [n + added, n]);
    }
  }
});

test("7.2 只计祖先获得后的传递，末端才获得时没有下游证据", () => {
  for (const [start, index, leaves, links] of [
    [0, 0, 4, 6],
    [1, 1, 2, 2],
    [2, 3, 1, 0],
  ]) {
    const {
      graphic: { nodes },
      outcome,
    } = show("C07-U02/1", start);
    assert.deepEqual(
      nodes.flatMap(([s], i) => (s.endsWith("★") ? [i] : [])),
      [index],
    );
    assert.equal(nodes.slice(3).filter(([s]) => !s.endsWith("−")).length, leaves);
    const inherited = nodes.filter(([s]) => s.endsWith("＋"));
    assert.equal(inherited.length, links);
    assert.ok(inherited.every(([, p]) => !nodes[p][0].endsWith("−")));
    assert.deepEqual(integers(outcome), [leaves, links]);
  }
});

test("7.3 相同的甲乙丙末端能由一次丢失或两次独立获得解释", () => {
  for (const mode of [0, 1]) {
    const {
      graphic: { nodes },
      outcome,
    } = show("C07-U03/0", mode);
    assert.deepEqual(
      nodes.slice(2).map(([s]) => s),
      ["丙＋", "甲＋", "乙−"],
    );
    assert.deepEqual(
      nodes.filter(([s, p]) => p >= 0 && s.at(-1) !== nodes[p][0].at(-1)).map(([s]) => s),
      mode ? ["丙＋", "甲＋"] : ["乙−"],
    );
    assert.match(outcome, mode ? /各获得/ : /乙支丢失/);
  }
});

test("7.4 局部短条移到两端仍逐列对齐，合计与标记清单一致", () => {
  for (const [start, n, expected] of [
    [0, 1, "21111"],
    [1, 2, "12211"],
    [2, 3, "11222"],
  ]) {
    const [main, extra, totals] = rows("C07-U04/2", start, n);
    assert.equal(main.map(([name]) => name).join(""), "ABCDE");
    const expanded = extra.map(([s, len]) => s || " ".repeat(len)).join("");
    assert.equal(expanded, ["A    ", " BC  ", "  CDE"][start]);
    assert.equal(totals.map(([s]) => s).join(""), expected);
    assert.match(show("C07-U04/2", start, n).outcome, new RegExp("合计 " + (5 + n) + " 份"));
  }
});

test("7.5 只要有一条远处记录就和指定的局限范围冲突", () => {
  for (const n of [0, 1, 2]) {
    const [seen, local, broad] = rows("C07-U05/1", n);
    assert.equal(seen.filter((v, i) => v && !local[i]).length, n);
    assert.ok(seen.every((v, i) => !v || broad[i]));
    assert.match(show("C07-U05/1", n).outcome, n ? /容不下/ : /都容得下/);
  }
});

test("7.5 空分母、零交集、全交集与循环小数得到不同的结论", () => {
  for (const [a, b, result] of [
    [0, 0, /无定义/],
    [8, 0, /占 0%/],
    [0, 8, /占 100%/],
    [4, 2, /33\.3%/],
    [8, 8, /占 50%/],
  ]) {
    const { graphic, outcome } = show("C07-U05/2", a, b);
    assert.match(outcome, result);
    assert.deepEqual(graphic.rows[1][1], [b, a, 20 - a - b]);
    if (a + b === 0) assert.doesNotMatch(outcome, /%/);
  }
});

test("7.6 亲本搭配互换时四项归类全部翻转", () => {
  for (const [phase, expected] of [
    [0, ["Ab", "aB"]],
    [1, ["AB", "ab"]],
  ]) {
    const [pairs, types] = rows("C07-U06/2", phase);
    assert.deepEqual(
      pairs.filter((_, i) => types[i] === "重*").map((s) => s.slice(0, -1)),
      expected,
    );
    assert.match(show("C07-U06/2", phase).outcome, phase ? /AB 为重组型/ : /AB 为亲本型/);
  }
});

test("8.1 单倍体复制后与二倍体复制前同为 2 C，同期比较才总是两倍", () => {
  for (const [h, d, expected] of [
    [0, 0, [1, 2]],
    [1, 0, [2, 2]],
    [0, 1, [1, 4]],
    [1, 1, [2, 4]],
  ]) {
    const { graphic, outcome } = show("C08-U01/1", h, d);
    assert.deepEqual(
      graphic.items.map(([, n]) => n),
      expected,
    );
    assert.deepEqual(integers(outcome), expected);
    assert.equal(graphic.unit, "C");
  }
});

test("8.2 同型记录与缺项不算反例，完整异型记录各排除一个预测", () => {
  for (const [a, b, misses] of [
    [0, 1, [2, 0, 2]],
    [1, 0, [2, 2, 0]],
    [0, 0, [2, 1, 1]],
    [2, 2, [0, 0, 0]],
    [2, 1, [1, 0, 1]],
  ]) {
    const { graphic, outcome } = show("C08-U02/1", a, b);
    assert.deepEqual(integers(outcome), misses);
    assert.equal(graphic.focus.length, misses[0]);
    for (const [r, c] of graphic.focus) {
      assert.ok(c >= 2);
      assert.notEqual(graphic.rows[2][1][c], 2);
      assert.notEqual(graphic.rows[r][1][c], graphic.rows[2][1][c]);
    }
  }
});

test("8.3 两条链从相反的 5′ 端编号，首尾和内部位置对齐", () => {
  for (const [upper, lower] of [
    [1, 6],
    [2, 5],
    [6, 1],
  ])
    for (const side of [0, 1]) {
      const [top, bottom] = rows("C08-U03/1", upper, side);
      assert.equal(top.indexOf("5′"), bottom.indexOf("3′"));
      assert.equal(top.indexOf(upper + "*"), bottom.indexOf(lower + "*"));
      assert.deepEqual(integers(show("C08-U03/1", upper, side).outcome), [upper, lower]);
    }
});

test("8.3 单链成分可偏到极端，互补后的整段仍守恒", () => {
  for (const [a, g] of [
    [0, 0],
    [10, 0],
    [0, 10],
    [10, 10],
    [5, 5],
    [8, 3],
  ]) {
    const [first, second, total] = rows("C08-U03/2", a, g);
    assert.deepEqual(second, [first[1], first[0], first[3], first[2]]);
    assert.equal(first[0], a);
    assert.equal(first[2], g);
    assert.deepEqual(
      first.map((n, i) => n + second[i]),
      [10, 10, 10, 10],
    );
    assert.equal(sum(total), 40);
    assert.deepEqual(integers(show("C08-U03/2", a, g).outcome), [a, 10 - a, 10]);
  }
});

test("8.4 两段互不重叠的茎，每对占两格，两个环和间隔都计入未配对", () => {
  for (const [a, b, unpaired] of [
    [2, 2, 24],
    [2, 5, 18],
    [5, 5, 12],
  ]) {
    const [arms, total] = rows("C08-U04/2", a, b);
    const w = widths(arms);
    assert.deepEqual(w, [a, 4, a, unpaired - 8, b, 4, b]);
    assert.deepEqual(widths(total), [32 - unpaired, unpaired]);
    assert.deepEqual(integers(show("C08-U04/2", a, b).outcome), [a + b, 32 - unpaired, unpaired]);
  }
});

test("8.5 逐格清点十个标记，按两端坐标独立量出直线格距", () => {
  for (const [mode, distance] of [
    [0, 9],
    [1, 3],
    [2, 1],
  ]) {
    const { graphic, outcome } = show("C08-U05/4", mode);
    const grid = graphic.rows.flatMap(([, v]) => v);
    assert.equal(grid.filter(Boolean).length, 10);
    const start = grid.indexOf(4),
      end = grid.indexOf(5);
    assert.equal(
      Math.hypot(Math.floor(end / 10) - Math.floor(start / 10), (end % 10) - (start % 10)),
      distance,
    );
    assert.deepEqual(integers(outcome), [9, distance]);
  }
});

test("8.6 沉默能覆盖边界所在格，不能跨过边界", () => {
  for (const [gene, edge, n] of [
    [1, 0, 4],
    [2, 0, 3],
    [3, 0, 0],
    [3, 1, 3],
    [6, 2, 1],
    [7, 2, 0],
    [7, 3, 1],
    [8, 3, 0],
  ]) {
    const { graphic, outcome } = show("C08-U06/0", gene, edge);
    assert.equal(graphic.rows.filter(([, values]) => values[gene - 1] === 2).length, n);
    assert.deepEqual(integers(outcome), [gene, n, 4 - n]);
    assert.ok(graphic.focus.every(([, c]) => c === gene - 1));
  }
});

test("8.6 同样乙得零份，分裂前的总数区分复制与分配问题", () => {
  for (const [mode, copies, diagnosis] of [
    [0, [1, 1], /平均分配/],
    [1, [2, 0], /异常出在分配/],
    [2, [1, 0], /没有增加/],
  ]) {
    const {
      graphic: { nodes },
      outcome,
    } = show("C08-U06/2", mode);
    assert.deepEqual(
      nodes.map(([s]) => integers(s)[0]),
      [1, sum(copies), ...copies],
    );
    assert.match(outcome, diagnosis);
  }
});

test("9.1 逐轮按双链类型分支计数，首轮混合型占满，重链只占一半", () => {
  for (const end of [2, 3, 4, 5]) {
    const { graphic, outcome } = show("C09-U01/3", end);
    let hh = 1,
      hl = 0,
      ll = 0;
    for (let i = 0; i <= end; i++) {
      const n = hh + hl + ll;
      assert.equal(graphic.lines[0][1][i], (100 * hl) / n);
      assert.equal(graphic.lines[1][1][i], (100 * (2 * hh + hl)) / (2 * n));
      [hh, hl, ll] = [0, 2 * hh + hl, hl + 2 * ll];
    }
    assert.equal(graphic.at, end);
    assert.ok(outcome.includes(100 / 2 ** end + "%"));
    assert.ok(outcome.includes(200 / 2 ** end + "%"));
  }
});

test("9.2 三个起点的四次快照依次到端、相遇并覆盖全部 20 格", () => {
  const snapshots = [
    [6, 6],
    [5, 12],
    [3, 17],
    [0, 20],
  ];
  for (const [i, [active, covered]] of snapshots.entries()) {
    const { graphic, outcome } = show("C09-U02/0", i + 1);
    const sites = [];
    for (const [, pieces] of graphic.rows) {
      let x = 0;
      for (const [name, w] of pieces) {
        if (name) for (let k = 0; k < w; k++) sites.push(x + k);
        x += w;
      }
    }
    assert.equal(sites.length, covered);
    assert.equal(new Set(sites).size, covered);
    assert.equal(graphic.rows.flatMap(([, p]) => p).filter(([s]) => s === "←" || s === "→").length, active);
    assert.equal(integers(outcome).at(-1), active);
  }
});

test("9.3 转向同时翻转上游和模板身份，−1 与 ＋1 之间没有零", () => {
  for (const dir of [0, 1]) {
    const [top, bottom, coords] = rows("C09-U03/0", dir);
    const template = dir ? top : bottom;
    assert.equal(template[dir ? 4 : 0], "3′*");
    assert.equal(template[dir ? 0 : 4], "5′*");
    assert.equal(coords[dir ? 3 : 1], "−1");
    assert.equal(coords[2], "＋1*");
    assert.ok(coords.every((c) => !c.includes("0")));
    assert.match(show("C09-U03/0", dir).outcome, dir ? /上链.*右侧/ : /下链.*左侧/);
  }
});

test("9.3 一条未截断的转录本可包含一到三段彼此隔开的翻译区", () => {
  for (const n of [1, 2, 3]) {
    const [RNA, regions] = rows("C09-U03/2", n - 1);
    assert.equal(RNA.length, 1);
    assert.equal(regions.filter(([name]) => name).length, n);
    assert.ok(regions.every(([name], i) => Boolean(name) === (i % 2 === 1)));
    assert.deepEqual(integers(show("C09-U03/2", n - 1).outcome), [n, n]);
  }
});

test("9.4 识别者可以共用，四列指定的氨基酸始终相同", () => {
  for (const [mode, sizes] of [
    [0, [2, 2]],
    [1, [2, 1, 1]],
    [2, [1, 1, 1, 1]],
  ]) {
    const [carriers, products] = rows("C09-U04/4", mode);
    assert.deepEqual(
      sizes.map((_, i) => carriers.filter((v) => v === i).length),
      sizes,
    );
    assert.equal(new Set(products).size, 1);
    assert.deepEqual(integers(show("C09-U04/4", mode).outcome), [sizes.length]);
  }
});

test("9.5 终止组不计残基，只有一个残基时肽键为零", () => {
  for (const [stop, expected, bonds] of [
    [2, 1, 0],
    [4, 3, 2],
    [7, 6, 5],
  ]) {
    const [, signals, residues] = rows("C09-U05/3", stop);
    assert.equal(signals.indexOf("停*"), stop - 1);
    assert.equal(residues.filter((v) => v !== "—").length, expected);
    assert.deepEqual(integers(show("C09-U05/3", stop).outcome), [stop, expected, bonds]);
  }
});

test("9.6 活动并集逐列去重，独立表型依据数不随活动重叠改变", () => {
  for (const [overlap, n] of [
    [0, 9],
    [2, 7],
    [4, 5],
  ])
    for (const evidence of [0, 1, 2]) {
      const [transcript, binding, phenotype] = rows("C09-U06/4", overlap, evidence);
      assert.equal(transcript.filter((v, i) => v || binding[i]).length, n);
      assert.equal(phenotype.filter(Boolean).length, evidence);
      assert.deepEqual(integers(show("C09-U06/4", overlap, evidence).outcome), [n, evidence]);
    }
});

test("10.1 子代只从参与受精的配子取得所示变异，表皮状态不能代替配子状态", () => {
  for (const [location, gamete, skin, child] of [
    [0, 0, true, false],
    [0, 1, true, false],
    [1, 0, false, true],
    [1, 1, false, false],
    [2, 0, true, true],
    [2, 1, true, false],
  ]) {
    const {
      graphic: { nodes },
      outcome,
    } = show("C10-U01/0", location, gamete);
    const parent = nodes.at(-1)[1];
    assert.ok(nodes[parent][0].includes(gamete ? "乙" : "甲"));
    assert.equal(nodes[parent][0].endsWith("＋"), child);
    assert.equal(nodes[3][0].endsWith("＋"), skin);
    assert.equal(nodes.at(-1)[0].endsWith("＋"), child);
    assert.match(outcome, child ? /子代个体带有/ : /子代个体不带/);
  }
});

test("10.1 结实差在三组记录中分别为正、负、零", () => {
  for (const [record, diff, phrase] of [
    [0, 16, /多结实 16/],
    [1, -15, /少结实 15/],
    [2, 0, /相同/],
  ]) {
    const { graphic, outcome } = show("C10-U01/3", record);
    assert.equal(graphic.items[0][1] - graphic.items[1][1], diff);
    assert.match(outcome, phrase);
  }
});

test("10.2 颜色相同仍可为原位回复、第二处补偿或缺少足够记录", () => {
  for (const [record, expected, term] of [
    [0, ["原*", "原"], /真正回复/],
    [1, ["变", "补*"], /补偿/],
    [2, ["?", "?"], /无法区分/],
  ]) {
    const [, original, , recovered] = rows("C10-U02/0", record);
    assert.deepEqual(recovered.slice(0, 2), expected);
    assert.equal(recovered[2], original[2] + "*");
    assert.match(show("C10-U02/0", record).outcome, term);
  }
});

test("10.2 同类替换与同义是两次判断，两种跨类替换的翻译结果不同", () => {
  const examples = [
    ["GAG", 2, "转换", "同义"],
    ["GTA", 1, "颠换", "错义"],
    ["TAA", 0, "颠换", "无义"],
  ];
  for (const [i, [variant, position, category, translation]] of examples.entries()) {
    const path = rows("C10-U02/2", i);
    assert.equal(
      path
        .slice(0, 3)
        .map((r) => r[0])
        .join(""),
      "GAA",
    );
    assert.equal(
      path
        .slice(0, 3)
        .map((r) => r[1][0])
        .join(""),
      variant,
    );
    assert.equal(path[position][2], category + "*");
    assert.equal(path[3][2], translation);
    assert.ok(show("C10-U02/2", i).outcome.includes(category + "和" + translation));
  }
});

test("10.3 计数时排除对齐空白，模板凸环和新链凸环的长度变化相反", () => {
  for (const [strand, size, result] of [
    [0, 1, 5],
    [0, 2, 4],
    [1, 1, 7],
    [1, 2, 8],
  ]) {
    const strips = rows("C10-U03/0", strand, size);
    assert.deepEqual(
      strips.map((p) => sum(widths(p.filter(([s]) => s)))),
      [6, result],
    );
    assert.equal(strips[strand][1][1], size);
    assert.equal(integers(show("C10-U03/0", strand, size).outcome)[0], result);
  }
});

test("10.4 G 与 T 的旧链身份决定保留哪条解释路径", () => {
  for (const [condition, expected] of [
    [0, ["原 G · C", "原 A · T"]],
    [1, ["原 G · C"]],
    [2, ["原 A · T"]],
  ]) {
    const {
      graphic: { nodes },
      outcome,
    } = show("C10-U04/2", condition);
    assert.deepEqual(
      nodes.filter(([s]) => s.startsWith("原")).map(([s]) => s),
      expected,
    );
    assert.match(outcome, [/两种/, /G 与 C/, /A 与 T/][condition]);
  }
});

test("10.5 每支两个差异，按列并集而非按格求位点数", () => {
  for (const [mode, n] of [
    [0, 2],
    [1, 4],
    [2, 6],
  ]) {
    const grid = rows("C10-U05/2", mode);
    assert.deepEqual(
      grid.map((r) => r.filter(Boolean).length),
      [2, 2, 2],
    );
    assert.equal(new Set(grid.flatMap((r) => r.flatMap((v, i) => (v ? [i] : [])))).size, n);
    assert.deepEqual(integers(show("C10-U05/2", mode).outcome), [n]);
  }
});

test("10.6 两个同向位点在原线性产物仅余一处，反向时中段倒序且完整", () => {
  for (const [dir, long, expected] of [
    [0, 0, "左→右"],
    [0, 1, "左→右"],
    [1, 0, "左→乙甲←右"],
    [1, 1, "左→丙乙甲←右"],
  ]) {
    const [, linear] = rows("C10-U06/3", dir, long);
    assert.equal(linear.join("").replace(/[—*]/g, ""), expected);
    assert.match(show("C10-U06/3", dir, long).outcome, dir ? /仍在线性分子上/ : /成环/);
  }
});

test("10.7 顺式对照总能提供正常产物，反式还取决于是否跨基因", () => {
  for (const [two, trans, ok] of [
    [0, 0, true],
    [0, 1, false],
    [1, 0, true],
    [1, 1, true],
  ]) {
    const [units, a, b] = rows("C10-U07/0", two, trans);
    assert.equal(units.length, two + 1);
    const missing = [a, b].map((r) => r.filter(([s]) => s === "缺").length);
    assert.deepEqual(missing, trans ? [1, 1] : [2, 0]);
    const restored = two ? [0, 1].every((j) => [a, b].some((r) => r[j][0] === "正")) : missing.includes(0);
    assert.equal(restored, ok);
    assert.match(show("C10-U07/0", two, trans).outcome, ok ? /可恢复/ : /不能恢复/);
  }
});

test("10.7 恢复总数相同也要查逐列包含关系", () => {
  for (const [caseId, losses] of [
    [0, []],
    [1, [[1, 0]]],
    [2, [[2, 1]]],
  ]) {
    const sets = rows("C10-U07/3", caseId);
    assert.deepEqual(sets.map(sum), [1, 2, 3, 4]);
    const disappeared = sets.flatMap((r, i) =>
      r.flatMap((v, j) => (i && !v && sets[i - 1][j] ? [[i, j]] : [])),
    );
    assert.deepEqual(disappeared, losses);
    assert.match(show("C10-U07/3", caseId).outcome, caseId ? /无法/ : /支持/);
  }
});
