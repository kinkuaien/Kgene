import assert from "node:assert/strict";
import { test } from "node:test";
import { topics16 } from "../app/explore-16.ts";
import { axisCount, axisValue, validSettings } from "../app/explore-kit.ts";
import { checkPoint } from "../app/guide.ts";

function topic(slug) {
  const item = topics16.find((t) => t.key.endsWith("/x-" + slug));
  assert.ok(item, slug);
  return item;
}
function* settings({ axes }, i = 0, values = []) {
  if (i === axes.length) {
    yield values;
    return;
  }
  const a = axes[i];
  for (let j = 0; j < axisCount(a); j++) {
    yield* settings({ axes }, i + 1, [...values, axisValue(a, j)]);
  }
}
function each(slug, check) {
  const model = topic(slug);
  for (const x of settings(model)) {
    try {
      check(model.solve(x), x);
    } catch (err) {
      err.message = slug + " " + JSON.stringify(x) + "\n" + err.message;
      throw err;
    }
  }
}
function near(actual, expected, eps = 1e-10) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= eps, actual + " ≠ " + expected);
}

test("核对剖面的连通性和三胚层谱系，明确区分分层与外包", () => {
  each("gastrulation", (s, [i, j, origin]) => {
    const rows = s.figure.rows.map(([, cells]) => cells.map((x) => (x === "●*" ? "●" : ".")).join(""));
    const spanning = rows.slice(1).filter((r) => r === "●●●●●●●").length;
    const motion =
      spanning === 2
        ? "分层"
        : rows[0] !== rows[1] && rows[1].startsWith("●●●●")
          ? "外包"
          : rows[2].endsWith("●")
            ? "内卷"
            : rows[2].split("●").length === 3
              ? "内陷"
              : "内移";
    const layer = ["外胚层", "外胚层", "中胚层", "中胚层", "内胚层", "内胚层"][j];
    assert.equal(s.check.options[s.check.answer], origin ? layer : motion);
    assert(s.proof.title.includes(motion) && s.proof.title.includes(layer));
    assert.deepEqual(s.proof.rows, origin ? s.stepFigures[2].rows : s.figure.rows);
    if (origin)
      assert.equal(
        s.proof.rows[Math.floor(j / 2)][1][j % 2],
        s.proof.rows.flatMap((row) => row[1]).find((v) => v.endsWith("*")),
      );
    assert.equal(i === 3, spanning === 2);
  });
});
test("跨三胚层、完整发育与自我更新分别查证，分化核不能代表原细胞", () => {
  each("potency-evidence", (s, [record, claim]) => {
    const supported = [[1, 2, 3], [3], [1]][claim].includes(record);
    assert.equal(s.check.answer === 0, supported);
    assert.equal(s.proof.rows[claim][1][1], supported ? "支持*" : "待定*");
    if (record === 4) assert.match(s.check.why, /分化核/);
  });
});
const permutations = ["甲乙丙", "甲丙乙", "乙甲丙", "乙丙甲", "丙甲乙", "丙乙甲"];
test("不借助给定次序，穷举所有链逐行验证双缺失读数和抑制方向", () => {
  each("death-pathway", (s, [, view]) => {
    const rows = s.figure.rows.map(([, cells]) => cells);
    const single = Object.fromEntries(rows.slice(1, 4));
    const possible = permutations.filter((order) =>
      rows.slice(4).every(([pair, value]) => {
        const downstream = [...order].reverse().find((v) => pair.includes(v));
        return single[downstream] === value;
      }),
    );
    assert.equal(possible.length, [1, 3, 6][view]);
    assert.equal(s.check.answer === 0, possible.length === 1);
    if (possible.length === 1) {
      const names = s.proof.rows.map(([v]) => v);
      assert.equal(names.join(""), possible[0]);
      for (const [name, [next, sign, net]] of s.proof.rows) {
        const left = single[name] === "低" ? 1 : -1;
        const right = next === "凋亡" ? 1 : single[next] === "低" ? 1 : -1;
        assert.equal(net, left === 1 ? "促进" : "抑制");
        assert.equal(sign, left === right ? "促进*" : "抑制*");
      }
    } else {
      const shown = s.proof.rows.map(([, cells]) => cells.join(""));
      assert.equal(new Set(shown).size, 2);
      assert(shown.every((order) => possible.includes(order)));
    }
  });
});
test("按三期原始计数做交叉乘法，区别相对保留率和末期构成比", () => {
  each("stage-retention", (s, [R, late, multiple, composition]) => {
    const [a, b, c, d, e, f] = s.figure.items.map(([, v]) => v);
    assert([a, b, c, d, e, f].every(Number.isSafeInteger));
    assert(a >= c && c >= e && b >= d && d >= f);
    assert.equal(a, multiple * b);
    const early = a * d !== b * c;
    assert.equal(early, !late);
    assert.equal(early, c * f === d * e);
    near(early ? (100 * d) / b : (100 * f) / d, R);
    const relative = early ? (a * d) / (b * c) : (c * f) / (d * e);
    near(s.answer, 100 * (composition ? 1 / (1 + e / f) : relative));
    assert.equal(s.guide[1].answer, composition ? 1 : late);
    assert.equal(s.steps[1].includes("起始到中期"), early);
  });
});

test("独立改变后期补偿记录不会改变早期特化判断", () => {
  each("specification", (s, [src, later, query]) => {
    const result = s.check.options[s.check.answer];
    const mode = ["自主特化", "条件特化", "合胞体特化", "来源待定"][src];
    assert.equal(result, query ? (later ? "不能确认" : "有证据") : mode);
    assert.equal(s.proof.rows[0][1][1], mode + "*");
    assert.equal(s.stepFigures[0].rows[0][1].includes("│"), src !== 2);
    if (later === 2) assert.match(s.result, /不能判断/);
  });
});
test("由两份分型记录逐列检验隐性预测，异常部位不决定效应来源", () => {
  each("axis-origin", (s, [, region]) => {
    const rows = s.figure.rows.map(([, cells]) => cells);
    const matches = [0, 1].map((i) => rows.every((r) => (r[i] === "aa") === (r[2] !== "正常")));
    assert(matches.some(Boolean));
    assert.deepEqual(
      s.proof.rows.slice(1).map(([, v]) => v[2] === "是*"),
      matches,
    );
    const result = s.check.options[s.check.answer];
    assert.equal(
      result,
      matches.every(Boolean) ? "两个模型都符合" : matches[0] ? "只有母源模型符合" : "只有合子模型符合",
    );
    assert(s.result.includes(["前部", "后部", "末端"][region] + "系统"));
  });
});
test("按格扫描三条输入独立复算带宽，包括单格、无激活、相接和重叠", () => {
  const widths = new Set();
  each("expression-band", (s, [i, l, r, d]) => {
    const [first, last] = [
      [2, 9],
      [1, 7],
      [4, 10],
      [1, 10],
      [1, 0],
    ][i];
    let width = 0;
    for (let k = 1; k <= 10; k++) {
      const active = k >= first && k <= last && k > l && k < r;
      if (active) width += d;
      assert.equal(s.proof.rows.at(-1)[1][k - 1], active ? "显*" : "·");
    }
    assert.equal(s.answer, width);
    assert.equal(s.guide[0].answer, l + 1);
    if (i === 4 || r <= l + 1) assert.equal(width, 0);
    widths.add(width / d);
  });
  assert(widths.has(0) && widths.has(1) && widths.has(8));
});

test("按头端编号读取前界，翻转不改变簇顺序，跨簇或并列时不能唯一排序", () => {
  each("hox-order", (s, [picture, flip, site, separate]) => {
    const [axis, ...rows] = s.figure.rows;
    const positions = axis[1].map(Number);
    assert.equal(positions[0], flip ? 9 : 1);
    const starts = rows.map(([, cells]) => Math.min(...positions.filter((_, j) => cells[j] === "●")));
    const ranks = Object.fromEntries(rows.map(([name], i) => [name, starts[i]]));
    const orders = permutations.filter(([a, b, c]) => ranks[a] <= ranks[b] && ranks[b] <= ranks[c]);
    assert.equal(s.check.answer === 0, !separate && orders.length === 1);
    if (!separate && orders.length === 1) assert(s.result.includes([...orders[0]].join(" → ")));
    rows.forEach(([, cells], j) => {
      assert.equal(parseInt(s.stepFigures[2].rows[j][1][1]), starts[j]);
      assert.equal(s.stepFigures[2].rows[j][1][2] === "有", cells[positions.indexOf(site)] === "●");
    });
    const other = topic("hox-order").solve([picture, 1 - flip, site, separate]);
    assert.deepEqual(s.stepFigures[2], other.stepFigures[2]);
    assert.deepEqual(
      s.proof.rows,
      other.proof.rows.map(([label, line]) => [label, [...line].reverse()]),
    );
    assert.equal(s.proof.rows[0][1][positions.indexOf(site)], site + "*");
  });
});
test("按四种经典花器官表独立核对每个遮盖组合和第一处反例", () => {
  const expected = [
    ["萼片", "花瓣", "雄蕊", "心皮"],
    ["心皮", "雄蕊", "雄蕊", "心皮"],
    ["萼片", "萼片", "心皮", "心皮"],
    ["萼片", "花瓣", "花瓣", "萼片"],
  ];
  each("floral-inference", (s, [model, , gene]) => {
    const shown = s.figure.rows[1][1];
    assert(shown.every((v, j) => v === "?" || v === expected[model][j]));
    const conflicts = expected.map((row) => row.findIndex((v, j) => shown[j] !== "?" && v !== shown[j]));
    const left = conflicts.filter((i) => i === -1);
    assert(left.length > 0);
    assert.equal(s.check.answer === 0, !gene && left.length === 1);
    conflicts.forEach((k, i) => {
      const [action, first, prediction] = s.proof.rows[i][1];
      assert.equal(action === "保留*", k === -1);
      if (k !== -1) {
        assert.equal(first, "第 " + (k + 1) + " 轮");
        assert.equal(prediction, expected[i][k]);
      }
    });
  });
  const model = topic("floral-inference");
  assert.match(model.solve([3, 0, 0]).result, /完整、缺 B、缺 C/);
  assert.match(model.solve([3, 4, 0]).result, /只有缺 C/);
});
test("转录记忆要求先见正确建立且目标未变，末帧相同不等于原因相同", () => {
  each("expression-memory", (s, [side, pattern, limited]) => {
    const expected = side ? "关" : "开",
      timeline = s.figure.rows[1 + side][1];
    const first = timeline.findIndex(
      (v, i) => v !== "?" && v !== (pattern === 3 && i === 2 ? (side ? "开" : "关") : expected),
    );
    const support = timeline[0] === expected && first > 0;
    assert.equal(s.check.answer === 0, support);
    assert.equal(
      s.proof.rows.findIndex(([, r]) => r[2] === "不符*"),
      first,
    );
    if (support) assert(s.result.includes(side ? "PcG" : "TrxG"));
    if (limited) assert.deepEqual(timeline.slice(0, 2), ["?", "?"]);
    if (pattern === 3) assert.equal(first, -1);
  });
  const model = topic("expression-memory");
  const endings = [0, 1, 2, 3].map((v) => model.solve([0, v, 1]).figure);
  assert(endings.every((f) => JSON.stringify(f) === JSON.stringify(endings[0])));
});

test("逐格沿接触面找发送方，不跨格、不把同侧受体视为接收、不中继", () => {
  each("contact-signal", (s, [, , , target]) => {
    const [order, ligand, receptor] = s.figure.rows.map(([, cells]) => cells);
    assert.equal(ligand.filter((x) => x === "有*").length, 1);
    const active = receptor.map((v, i) => v === "有*" && (ligand[i - 1] === "有*" || ligand[i + 1] === "有*"));
    assert.deepEqual(
      s.proof.rows.map(([, r]) => r[2].startsWith("有")),
      active,
    );
    const index = order.indexOf("甲乙丙"[target]);
    assert.equal(s.check.answer === 0, active[index]);
    if (ligand[index] === "有*") assert.equal(s.check.answer, 1);
  });
});
test("不由同源或表达外推功能，区分未测与有记录但未见差异", () => {
  each("eye-evidence", (s, [timing, a, b, question]) => {
    const stages = s.figure.rows.map(([, r]) => r[1]);
    const observed = s.figure.rows.map(([, r]) => r[2]);
    const early = stages.every((v) => v === "早期");
    const evidence = observed.every((v) => v === "眼样结构减少");
    assert.equal(s.check.answer === 0, [early, evidence, early && evidence][question]);
    assert.equal(early, timing === 0);
    for (const [i, k] of [a, b].entries()) {
      assert.equal(s.proof.rows[i][1][2], ["已见", "未见", "未知"][k]);
      assert.equal(s.stepFigures[1].rows[i][1][0], k === 2 ? "否" : "是");
    }
  });
});

function checkFigure(f) {
  assert.ok(f.title.trim());
  const rows = f.rows ?? f.items;
  assert(rows.length >= 1 && rows.length <= 8);
  if (f.kind === "tree") {
    assert(f.root && rows.length >= 2 && rows.length <= 4);
    assert(rows.every((r) => r.length === 3 && r.every((x) => x.trim())));
  } else if (f.kind === "table") {
    assert(f.headers.length >= 1 && f.headers.length <= 4);
    assert(rows.every(([, r]) => r.length === f.headers.length));
  } else if (f.kind === "tracks") {
    assert(rows.every(([, r]) => r.length >= 2 && r.length <= 12));
  } else {
    assert(rows.length >= 2);
    if (f.focus) assert(f.focus.every((i) => rows[i]));
    if (["parts", "bars"].includes(f.kind)) assert(rows.every(([, v]) => Number.isFinite(v) && v >= 0));
    if (f.kind === "parts") assert(rows.some(([, v]) => v > 0));
  }
  for (const v of rows.flat(Infinity)) assert(typeof v === "number" ? Number.isFinite(v) : v.trim());
}
test("全量核对控件、逐步图、分步作答、错值提示和判分边界", () => {
  const keys = new Set();
  for (const t of topics16) {
    assert.match(t.key, /^C16-U0[1-8]\/x-[a-z]+(-[a-z]+)*$/);
    assert(!keys.has(t.key));
    keys.add(t.key);
    assert(t.axes.length >= 1 && t.axes.length <= 4);
    assert(
      validSettings(
        t,
        t.axes.map((a) => a.start),
      ),
    );
    assert(t.refs.en || t.refs.zh || t.refs.guide);
    for (const a of t.axes) {
      assert(axisCount(a) >= 2 && axisCount(a) <= 31);
      if ("step" in a) assert(a.step > 0 && axisValue(a, axisCount(a) - 1) === a.max);
    }
    const prompts = new Set(),
      answers = new Set();
    let count = 0;
    each(t.key.split("/x-")[1], (s, x) => {
      count++;
      assert(validSettings(t, x));
      prompts.add(s.prompt);
      assert(s.steps.length >= 3 && s.steps.length === s.stepFigures.length);
      for (const f of [s.figure, ...s.stepFigures, s.proof]) checkFigure(f);
      const displayed = [
        s.prompt,
        s.figure,
        s.steps,
        s.stepFigures,
        s.proof,
        s.result,
        s.check,
        s.guide?.map((g) => g.why),
      ];
      assert.doesNotMatch(JSON.stringify(displayed), /undefined|NaN|Infinity|\d\.\d{10,}/);
      if (t.kind === "reason") {
        assert(s.check.ask && s.check.why && s.result);
        assert.equal(new Set(s.check.options).size, 2);
        assert(s.check.options[s.check.answer]);
        answers.add(s.check.answer);
        return;
      }
      assert(Number.isFinite(s.answer) && s.tolerance >= 0);
      const digits = s.tolerance ? Math.round(-Math.log10(2 * s.tolerance)) : 0;
      const formatted = s.answer.toFixed(digits);
      assert(Math.abs(+formatted - s.answer) <= s.tolerance);
      assert(Math.abs(((s.answer * 10 ** digits) % 1) - 0.5) > 1e-8, "舍入中点");
      answers.add(formatted);
      assert(s.guide.length >= 1 && s.guide.length <= 2);
      for (const p of s.guide) {
        assert(p.rows.length && p.rows.every((i) => s.figure.items[i]));
        if (p.kind === "number" && p.unit === s.unit) assert(Math.abs(p.answer - s.answer) > s.tolerance);
        assert(checkPoint(p, p.kind === "choice" ? String(p.answer) : p.answer.toFixed(p.digits)));
      }
      assert(s.pitfalls.length);
      for (const [wrong, why] of s.pitfalls)
        assert(Number.isFinite(wrong) && Math.abs(wrong - s.answer) > s.tolerance && why);
    });
    assert(count <= 2000 && answers.size >= 2, t.key);
    if (t.kind === "numeric") assert(prompts.size >= 6);
  }
});
