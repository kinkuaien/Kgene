import assert from "node:assert/strict";
import { test } from "node:test";
import { topics07 } from "../app/explore-07.ts";
const sample = (suffix, ...x) => topics07.find((t) => t.key.endsWith("/x-" + suffix)).solve(x);
test("共有、并集和未观察分开。读记号与判断延续状态各需相应证据", () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => sample("intersection", i).check.answer),
    [0, 0, 1, 0],
  );
  assert.match(sample("intersection", 2).result, /1 至 2/);
  for (let i = 0; i < 5; i++) {
    const q = sample("legend", i);
    assert.equal(q.check.answer, Number(i === 3));
    assert.equal(q.proof.items.at(-1)[1], ["F⁺", "Hfr", "F′", "F⁺ 或 F′", "F⁻"][i]);
  }
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => sample("state", i).check.answer),
    [0, 0, 1, 1],
  );
});
test("七类记录按两栏独立归并，去掉的是未选中栏的单标行", () => {
  for (let a = 44; a <= 84; a += 4)
    for (let b = 4; b <= 20; b += 2)
      for (let c = 1; c <= 5; c++) {
        const n = a + b + c + 2 + 12 + 4 + 3;
        const examples = [
          [2 + 12 + 4 + 3, n - c],
          [b + 12 + 4 + c, n - 3],
          [b + 2 + 3 + c, n - 4],
        ];
        examples.forEach(([v, d], i) => {
          const q = sample("seven", i, a, b, c);
          assert.equal(q.answer, (100 * v) / d);
          assert.equal(q.guide[1].answer, d);
        });
      }
});
test("双误记期望保留非整数，改变条件时按同一比例变化", () => {
  for (let n = 1000; n <= 15000; n += 1000)
    for (let a = 1; a <= 10; a++)
      for (let b = 1; b <= 10; b++) {
        const q = sample("independent-errors", n, a, b);
        const none = (n * (100 - a) * (100 - b)) / 10000;
        const one = (n * (100 - a) * b) / 10000 + (n * a * (100 - b)) / 10000;
        assert.ok(Math.abs(q.answer - (n - one - none)) < 1e-9);
      }
});
test("离散首次记录只能给出连续时间差的开区间，最紧上界可逼近", () => {
  for (let start = 1; start <= 6; start++)
    for (let d = 1; d <= 4; d++)
      for (let g = 0; g <= 6; g++)
        for (let h = 1; h <= 4; h++) {
          const q = sample("time-window", start, d, g, h);
          assert.equal(q.answer, d + g + h);
          const [[a, b], [c, e]] = q.sketch.windows;
          const eps = 0.00001;
          for (const u of [a + eps, b]) for (const v of [c + eps, e]) assert.ok(v - u > g && v - u < q.answer);
          assert.ok(q.answer - (e - a - eps) < eps * 2);
        }
});
test("闭合环允许旋转和镜像。冲突的额外邻接不能靠更换起点消除", () => {
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const q = sample("ring-order", i, j);
      const order = q.sketch.nodes.join("");
      const extended = order + order;
      const expected = ["ABCD", "FEDC", "EFA", ["", "AC", "AF"][j]].every(
        (s) => extended.includes(s) || extended.includes(Array.from(s).reverse().join("")),
      );
      assert.equal(q.check.answer, Number(!expected));
    }
});
test("局部覆盖要逐项检查，至少缺一项和仍待查明是不同判断", () => {
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 2; b++) {
      const q = sample("local-copy", a, b);
      assert.equal(q.check.answer, Number(a !== 0 || b !== 0));
      assert.match(q.result, b ? /至少缺一项/ : [/两项齐备/, /至少缺一项/, /至少缺一项/, /资料不足/][a]);
    }
});
test("补全六格环的所有缺记，独立找出最小值并核对每段着色", () => {
  const changes = (s) => Array.from(s, (_, i) => i).filter((i) => s[i] !== s[(i + 1) % s.length]);
  for (let p = 0; p < 8; p++)
    for (let i = 0; i < 7; i++) {
      const q = sample("ring-changes", p, i);
      const text = q.figure.items.map((e) => e[1]).join("");
      const candidates = ["甲", "乙"].map((v) => text.replace("?", v));
      assert.equal(q.answer, Math.min(...candidates.map((x) => changes(x).length)));
      assert.equal(q.answer % 2, 0);
      assert.ok(candidates.includes(q.sketch.nodes.join("")));
      assert.deepEqual(q.sketch.marked, changes(q.sketch.nodes));
      assert.equal(q.sketch.marked.length, q.answer);
    }
});
test("边际固定不代表联合表唯一，例外以丙列合计为分母", () => {
  for (let b = 40; b <= 65; b += 5)
    for (let c = 20; c <= 35; c += 5)
      for (let u = 10; u <= 20; u++) {
        const q = sample("nested", b, c, u);
        const [[, [both, onlyB]], [, [onlyC, none]]] = q.proof.rows;
        assert.equal(both + onlyB, b);
        assert.equal(both + parseInt(onlyC), c);
        assert.equal(none + onlyB + c, 100);
        assert.ok(Math.abs(q.answer + (100 * both) / c - 100) < 1e-8);
      }
});
test("原点的距离没有方向，补上两个间距才得到唯一排列", () => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const q = sample("side", i, j);
      assert.equal(q.check.answer, i && j ? 0 : 1);
      assert.equal(q.proof.rows.length, (i ? 1 : 2) * (j ? 1 : 2));
      for (const [, [a, b, c]] of q.proof.rows) {
        if (i) assert.equal(Math.abs(b - c), i === 1 ? 5 : 9);
        if (j) assert.equal(Math.abs(a - b), j === 1 ? 5 : 19);
      }
    }
});
test("只切换一次才改变首尾，两个区间之和多计两次双变", () => {
  for (let n = 800; n <= 2000; n += 100)
    for (let l = 75; l <= 150; l += 25)
      for (let r = 60; r <= 120; r += 15)
        for (let d = 0; d <= 30; d += 5) {
          const q = sample("two-counts", n, l, r, d);
          assert.ok(Math.abs(q.answer - 100 * ((l + d) / n + (r + d) / n - (l + r) / n)) < 1e-10);
          assert.equal(
            q.figure.items.reduce((v, x) => v + x[1], 0),
            n,
          );
        }
});
