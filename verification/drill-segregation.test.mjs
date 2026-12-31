import assert from "node:assert/strict";
import test from "node:test";
import { segregation } from "../app/drill-segregation.ts";
import { grade } from "../app/grading.ts";
import { seeded } from "../labs/math.ts";

const units = {
  "C01-U01": "株",
  "C02-U03": "%",
  "C02-U04": "粒",
  "C02-U05": "%",
  "C02-U06": "",
  "C02-U07": "%",
  "C03-U01": "粒",
  "C03-U02": "种",
  "C03-U03": "株",
  "C04-U02": "条",
  "C04-U05": "个",
  "C06-U06": "条",
  "C06-U07": "条",
};

const high = 1 - Number.EPSILON / 2;

function draw(id, ...values) {
  let i = 0;
  return segregation[id](() => {
    assert.ok(i < values.length, `${id} 随机取数超出样例范围`);
    return values[i++];
  });
}

function check(id, values, pattern, expected) {
  const drill = draw(id, ...values);
  assert.match(drill.prompt, pattern);
  assert.ok(Math.abs(drill.answer - expected) < 1e-10, `${id} 计算得到 ${drill.answer}，预期 ${expected}`);
  return drill;
}

test("只覆盖指定的 13 节，边界取数可复现，每节至少有 10 种题面和答案", () => {
  assert.deepEqual(Object.keys(segregation).sort(), Object.keys(units).sort());
  for (const [id, unit] of Object.entries(units)) {
    const prompts = new Set();
    const answers = new Set();
    const random = seeded(20261230);
    const samples = [
      [0, 0, 0],
      [high, high, high],
      [0, high, 0],
      [high, 0, high],
      [0.5, 0.5, 0.5],
    ];
    for (let i = 0; i < 256; i++) samples.push([random(), random(), random()]);
    for (const values of samples) {
      const drill = draw(id, ...values);
      assert.deepEqual(drill, draw(id, ...values), id);
      const { prompt, answer, tolerance, hint, steps } = drill;
      assert.equal(drill.unit, unit, id);
      assert.ok(Number.isFinite(answer) && answer >= 0, id);
      assert.ok(steps.length >= 2 && steps.length <= 4, id);
      assert.match(hint, /^[^。！？\n]+。$/u, id);
      for (const line of [prompt, hint, ...steps]) {
        assert.ok(line.trim(), id);
        assert.doesNotMatch(line, /NaN|Infinity|undefined|null|\d+\.\d{5}|[<>$\n]/u, id);
      }
      if (unit === "%") {
        assert.ok(answer <= 100, id);
        assert.match(prompt, /百分号前的数/, id);
      }
      const decimal = unit === "%" || unit === "";
      assert.match(prompt, decimal ? /保留两位小数/ : /填整数/, id);
      if (!decimal) assert.ok(Number.isSafeInteger(answer), id);
      const input = decimal ? answer.toFixed(2) : String(answer);
      assert.equal(tolerance, answer === Number(input) ? 0 : 0.00500001, id);
      assert.ok(steps.at(-1).includes(input), id);
      const question = { kind: "number", ...drill };
      assert.ok(grade(question, input), id);
      assert.ok(!grade(question, String(Number(input) + (decimal ? 0.01 : 1))), id);
      prompts.add(prompt);
      answers.add(input);
    }
    assert.ok(prompts.size >= 10 && answers.size >= 10, id);
  }
});

test("C01-U01 从白花反推两株亲本，再按本次交配求期望", () => {
  check("C01-U01", [0, 0, 0], /与一株白花豌豆杂交.*32 株子代中，开白花/, 16);
  check("C01-U01", [high, 0, 0.5], /仍用这两株.*112 株子代中，开白花/, 28);
  check("C01-U01", [high, high, high], /仍用这两株.*192 株子代中，开紫花/, 144);
});

test("C02-U03 亲本只抽一次，两个互补事件的概率之和为 100%", () => {
  check("C02-U03", [0, 0], /2 粒 F₃ 种子，至少/, (7 / 24) * 100);
  check("C02-U03", [high, 0], /2 粒 F₃ 种子，全部平滑/, (17 / 24) * 100);
  for (let i = 0; i < 13; i++) {
    const x = (i + 0.5) / 13;
    const n = i + 2;
    const all = draw("C02-U03", high, x);
    const some = draw("C02-U03", 0, x);
    // 平滑 F₂ 的三个等权来源中，一个必全平滑，另两个各有 3^n 种全平滑路径。
    const expected = (4 ** n + 2 * 3 ** n) / (3 * 4 ** n);
    assert.ok(Math.abs(all.answer - 100 * expected) < 1e-10);
    assert.ok(Math.abs(all.answer + some.answer - 100) < 1e-10);
  }
});

test("C02-U04 三种交配在 96 粒中分别满足四类独立分配的期望数", () => {
  const targets = ["黄圆", "黄皱", "绿圆", "绿皱"];
  for (const [value, partner, expected] of [
    [0, "YyRr", [54, 18, 18, 6]],
    [0.5, "Yyrr", [36, 36, 12, 12]],
    [high, "yyrr", [24, 24, 24, 24]],
  ]) {
    targets.forEach((target, i) => {
      check("C02-U04", [value, i / 4, 0], new RegExp(`与 ${partner} 杂交.*96 粒.*${target}粒`), expected[i]);
    });
  }
});

test("C02-U05 指定次数需合并全部排法，百分数按题目要求舍入", () => {
  const small = check("C02-U05", [0.5, 0], /观察 4 粒，恰有 2 粒/, (54 / 256) * 100);
  assert.match(small.steps.at(-1), /21\.09%/);
  check("C02-U05", [high, high], /观察 15 粒，恰有 3 粒/, ((455 * 3 ** 12) / 4 ** 15) * 100);
});

test("C02-U06 两格 Pearson χ² 保留半株期望，涵盖正负偏差和恰好两位的小数", () => {
  // 理论比例 3∶1 时，将两项通分可得 (紫花数 − 3 × 白花数)² / (3 × 总数)。
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 35; j++) {
      const { prompt, answer } = draw("C02-U06", (i + 0.5) / 18, (j + 0.5) / 35);
      const [, p, w] = prompt.match(/紫花 (\d+) 株、白花 (\d+) 株/).map(Number);
      const n = p + w;
      assert.ok(p > 0 && w > 0 && n / 4 >= 5 && n % 4 === 2);
      assert.ok(Math.abs(answer - (p - 3 * w) ** 2 / (3 * n)) < 1e-10);
    }
  }
  check("C02-U06", [0, 0], /紫花 64 株、白花 10 株/, 578 / 111);
  const exact = check("C02-U06", [0.56, 0.55], /紫花 111 株、白花 39 株/, 0.08);
  assert.equal(exact.tolerance, 0);
});

test("C02-U07 连续紫花记录更新亲本权重，再求下一株白花概率", () => {
  check("C02-U07", [high, 0], /2 株子代全开紫花.*入选株为 Aa/, (9 / 17) * 100);
  check("C02-U07", [0, 0], /2 株子代全开紫花.*下一株子代开白花/, (9 / 68) * 100);
  check("C02-U07", [high, 0.16], /4 株子代全开紫花.*入选株为 Aa/, (162 / 418) * 100);
});

test("C03-U01 外形相同的圆粒再按淀粉粒形态拆分", () => {
  check("C03-U01", [0, 0, 0], /检查 60 粒.*皱粒的有 15 粒.*甲型的有 15 粒/, 30);
  check("C03-U01", [high, 0, 0.5], /检查 110 粒.*皱粒的有 40 粒.*甲型的有 15 粒/, 55);
});

test("C03-U02 逐对枚举无序组合，只扣除指定的纯合型", () => {
  for (let a = 4; a <= 16; a++) {
    for (let d = 1; d <= 3; d++) {
      let expected = 0;
      for (let i = 0; i < a; i++) for (let j = i; j < a; j++) if (i !== j || i >= d) expected++;
      const pattern = new RegExp(`位点有 ${a} 种.*其中 ${d} 种`);
      check("C03-U02", [(d - 0.5) / 3, (a - 3.5) / 13], pattern, expected);
    }
  }
});

test("C03-U03 互补模型从总数扣除紫花，自交与测交的分母不同", () => {
  check("C03-U03", [0, 0], /与 aabb 测交.*80 株/, 80 - 20);
  check("C03-U03", [high, 0], /AaBb 自交.*80 株/, 80 - 45);
  check("C03-U03", [high, high], /AaBb 自交.*576 株/, 576 - 324);
});

test("C04-U02 按一轮和两轮分裂后全部产物的染色体数计数", () => {
  check("C04-U02", [0, 0, 0], /2n ＝ 6.*2 个初级细胞.*减Ⅰ/, 12);
  check("C04-U02", [high, 0, 0], /2n ＝ 6.*2 个初级细胞.*减Ⅱ/, 24);
  check("C04-U02", [high, high, high], /2n ＝ 36.*9 个初级细胞.*减Ⅱ/, 648);
});

test("C04-U05 已知 XY 与全部子代使用不同的分母", () => {
  check("C04-U05", [0, 0], /已知有 32 个 XY 子代/, 16);
  check("C04-U05", [high, 0], /全部 32 个子代/, 8);
  check("C04-U05", [high, high], /全部 208 个子代/, 52);
});

test("C06-U06 配子分别含两个或三个基本组", () => {
  check("C06-U06", [0, 0], /AABB。.*每组含 4 条/, 8);
  check("C06-U06", [high, 0.2], /AABBDD。.*每组含 7 条/, 21);
  check("C06-U06", [high, high], /AABBDD。.*每组含 18 条/, 54);
});

test("C06-U07 减Ⅰ不分离时每类异常合子有两个，减Ⅱ单侧不分离时各一个", () => {
  check("C06-U07", [0, 0, 0], /2n ＝ 8.*减Ⅰ.*多一条/, 18);
  check("C06-U07", [0, high, 0], /2n ＝ 8.*减Ⅰ.*少一条/, 14);
  check("C06-U07", [high, 0, 0], /2n ＝ 8.*减Ⅱ.*多一条/, 9);
  check("C06-U07", [high, high, 0], /2n ＝ 8.*减Ⅱ.*少一条/, 7);
  check("C06-U07", [high, high, high], /2n ＝ 38.*减Ⅱ.*少一条/, 37);
});
