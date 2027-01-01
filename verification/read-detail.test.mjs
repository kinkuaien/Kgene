import assert from "node:assert/strict";
import { test } from "node:test";
import { detailReadings } from "../labs/read-detail.ts";
const read = (key, ...x) => detailReadings[key].show(x);
const grid = (key, ...x) => read(key, ...x).graphic.entries;
const distinct = (items) => new Set(items).size;

test("两方的传递方向与按表型筛选的分母分别计数", () => {
  for (const i of [0, 1])
    for (const j of [0, 1]) {
      const entries = grid("C01-U01/1", i, j);
      assert.equal(entries.filter((c) => c.icon === "白花").length, i * j);
      assert.equal(
        entries.reduce((n, c) => n + c.g.split("a").length - 1, 0),
        2 * (i + j),
      );
      const blood = grid("C03-U02/2", i, j);
      assert.equal(blood.filter((c) => c.g === "ii" && c.label === "O 型").length, i * j);
      assert.equal(distinct(blood.map((c) => c.label)), (1 + i) * (1 + j));
    }
  for (const s of [0, 1, 2])
    for (const t of [0, 1, 2]) {
      const cells = grid("C02-U03/2", s, t);
      assert.equal(cells.filter((c) => !c.excluded).length, [4, 3, 1][s]);
      assert.equal(
        cells.filter((c) => c.selected).length,
        [
          [1, 2, 1],
          [1, 2, 0],
          [0, 0, 1],
        ][s][t],
      );
    }
});
test("两性状筛选既能取交集，也能保留边际。表型合并不改原组合", () => {
  for (const i of [0, 1, 2])
    for (const j of [0, 1, 2]) {
      const cells = grid("C02-U04/2", i, j);
      assert.equal(
        cells.filter((c) => c.selected).length,
        [
          [16, 12, 4],
          [12, 9, 3],
          [4, 3, 1],
        ][i][j],
      );
      assert.equal(distinct(cells.map((c) => c.g)), 9);
    }
  for (const rule of [0, 1])
    for (const index of [0, 1, 2, 3]) {
      const cells = grid("C03-U03/1", rule, index);
      const counts = Object.fromEntries(
        Object.entries(Object.groupBy(cells, (c) => c.label)).map(([s, v]) => [s, v.length]),
      );
      assert.deepEqual(counts, rule ? { 盘形: 9, 球形: 6, 长形: 1 } : { 紫花: 9, 白花: 7 });
      assert.equal(cells.filter((c) => c.selected).length, [9, 3, 3, 1][index]);
    }
});
test("减数分裂逐时点核对每细胞与全部细胞，复制仅一次", () => {
  for (let i = 0; i < 4; i++)
    for (const all of [0, 1]) {
      const { graphic: g, outcome } = read("C04-U02/3", i, all);
      assert.equal(g.cells.length, [1, 1, 2, 4][i]);
      assert.equal(g.replicated, i === 1 || i === 2);
      const count = [4, 4, 2, 2][i] * (all ? g.cells.length : 1);
      assert(outcome.includes(count + " 条染色体、" + (all ? [4, 8, 8, 8] : [4, 8, 4, 2])[i] + " 个"));
    }
});
test("三点图序、倒位边界与环的每个读图起点", () => {
  for (const m of [0, 1, 2])
    for (const seq of [0, 1, 2]) {
      const { graphic: g } = read("C05-U04/1", m, seq);
      for (const j of [0, 2]) {
        const changes = g.rows[j][1].filter((s, i) => s !== g.rows[j + 1][1][i].replace("*", ""));
        assert.deepEqual(
          changes.map((x) => x.toUpperCase()),
          ["ABC"[m]],
        );
      }
    }
  for (const [i, s] of ["ABC●DFEG", "AED●CBFG", "ABD●CEFG"].entries()) {
    const { graphic: g, outcome } = read("C06-U04/0", i);
    assert.equal(g.rows[1][1].map(([a]) => a).join(""), s);
    assert(outcome.includes(i ? "臂间" : "臂内"));
  }
  for (let i = 0; i < 6; i++)
    for (const s of [0, 1]) {
      const labels = read("C07-U04/0", i, s).outcome.match(/[A-F]/g);
      assert.equal(labels[0], "ABCDEF"[i]);
      assert.equal(distinct(labels), 6);
      for (let j = 0; j < 6; j++)
        assert.equal((labels[(j + 1) % 6].charCodeAt(0) - labels[j].charCodeAt(0) + 6) % 6, s ? 5 : 1);
    }
});
test("连接段边界、半保留模型的带位和重材料总比例", () => {
  for (let n = 1; n <= 5; n++)
    for (const t of [0, 1]) {
      const r = read("C08-U05/3", n, t).graphic.rows[0][1];
      assert.equal(r.length, 2 * n - 1 + t);
      assert.equal(
        r.reduce((a, b) => a + b[1], 0),
        192 * n - 45 * (1 - t),
      );
    }
  for (let n = 0; n <= 4; n++)
    for (const t of [0, 1]) {
      const { lanes } = read("C09-U01/2", n, t).graphic;
      assert.equal(lanes[0][1].length, n <= 1 ? 1 : 2);
      assert.equal(lanes[1][1].length, t || !n ? 1 : 2);
      for (const [, series] of lanes)
        assert.equal(
          series.reduce((a, b) => a + b.fraction * b.density, 0),
          1 / 2 ** n,
        );
    }
});
test("远端标记、母源表达及肉眼所见连片不能互相代替", () => {
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const { rows } = read("C10-U06/2", i, j).graphic;
      assert.equal(rows[2][1][2], i ? "b*" : "B*");
      assert.equal(rows[3][1][1], j ? "Y" : "y");
      const x = read("C11-U09/2", i, j);
      assert(x.outcome.includes(i ? "没有正常母源功能" : "有正常母源功能"));
      assert(x.outcome.includes(2 - i - j + " 份"));
    }
  for (let n = 0; n < 3; n++) {
    const rows = read("C12-U04/1", n, 1).graphic.rows;
    const cells = rows.flatMap(([, row]) => row).filter(Boolean);
    assert.equal(cells.length, 8);
    assert.equal(distinct(cells), 2 ** n);
    assert.deepEqual(read("C12-U04/1", n, 0).graphic, read("C12-U04/1", 0, 0).graphic);
  }
});
test("基因树、增效拷贝、母源效应、阈值、频率与旋转分支", () => {
  for (const i of [0, 1])
    for (const j of [0, 1, 2]) {
      const x = read("C13-U02/1", i, j);
      assert.equal(x.graphic.nodes.filter((node) => node[3]).length, 2);
      assert.equal(x.outcome.includes("属于直系同源"), j === 0 || (!!i && j === 1));
      const cells = grid("C15-U07/2", i, j);
      assert(cells.every((c) => c.icon === (j === 2 || (j === 0 && i) ? "左旋" : "右旋")));
      assert.equal(cells.filter((c) => c.g === "Dd").length, [4, 2, 0][j]);
    }
  for (let n = 1; n <= 4; n++) {
    const items = read("C14-U01/1", n).graphic.items;
    assert.equal(items.length, 2 * n + 1);
    assert.equal(
      items.reduce((a, [, b]) => a + b, 0),
      4 ** n,
    );
    assert.equal(items[n][1], [2, 6, 20, 70][n - 1]);
  }
  for (let t = 10; t < 100; t += 10) {
    const g = read("C16-U03/2", t).graphic;
    assert.equal(g.lines[0][1][g.at], g.reference);
    assert.equal(g.labels[g.at], 100 - t + "%");
  }
  for (const i of [0, 1, 2]) {
    const g = read("C17-U02/3", i, 0).graphic.rows.flatMap(([, v]) => v);
    assert.equal(g.filter((c) => c === 0).length, 16);
    assert.equal(
      g.reduce((n, c) => n + 2 - c, 0),
      [80, 56, 96][i],
    );
  }
  const orders = [];
  for (const i of [0, 1])
    for (const j of [0, 1]) {
      const nodes = read("C17-U08/0", i, j).graphic.nodes;
      const leaves = nodes.filter(([s]) => !s.endsWith("祖先"));
      orders.push(leaves.map(([s]) => s).join("/"));
      assert.equal(leaves.find(([s]) => s === "腔棘鱼")[1], 0);
      assert.equal(distinct(leaves.filter(([s]) => s !== "腔棘鱼").map((v) => v[1])), 1);
    }
  assert.equal(distinct(orders), 4);
});
