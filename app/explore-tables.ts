// Numerical reconstructions use only the counts needed to check the arithmetic.
// Labels, prompts and variations belong to this course. PDF indices start at one.
import { choose, numeric, range, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { table, parts, path } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const parentPairs = [
  [17, 21],
  [18, 18],
  [17, 22],
  [19, 23],
];
const firstGen = [16, 18, 20, 22, 24];
const secondGen = [18, 19, 20, 21, 24, 30, 38, 41, 44, 50];
const fixed = (x: number) => (x / 10).toFixed(1);
const stages = ["合子中 aa", "合子中 a", "计入者中 a"];

export const tableTopics: Topic[] = [
  numeric({
    key: "C14-U02/x-variance-estimate",
    title: "换一组环境方差估计，遗传方差差多少",
    intro:
      "两个纯系和 F₁ 各组内部的遗传组成相同。若三组环境方差相近，可以把三个组内方差的平均数当作环境方差的估计。也可以按题意只用 F₁ 作对照。两者都会有抽样误差。",
    task: "保留默认读数，比较两种对照。再把 F₂ 方差降到 1.8。负的差值提示应该检查哪些前提？",
    boundary:
      "按引导书第 7 题的四个读数设置默认值。性状用分数表示。假定环境可比且无其他方差分量，等权平均不涉及不同样本量的合并。这里允许原始估计为负，实际方差不可能为负。",
    refs: { slides: [15, 16, 17, 20], zh: [219, 220, 221], guide: [70, 71] },
    metric: "遗传方差的原始差值",
    formula:
      "\\widehat V_G=V_{F_2}-\\widehat V_E,\\quad\\widehat V_E=\\frac{V_{P_1}+V_{P_2}+V_{F_1}}{3}\\;\\text{或}\\;V_{F_1}",
    axes: [
      choose("环境方差的依据", ["三组等权", "只用 F₁"]),
      choose(
        "两亲本组内方差",
        parentPairs.map(([a, b]) => fixed(a) + "、" + fixed(b)),
      ),
      choose("F₁ 方差", firstGen.map(fixed), 2),
      choose("F₂ 方差", secondGen.map(fixed), 7),
    ],
    solve: ([mode, p, f, s]) => {
      const [x, y] = parentPairs[p],
        u = firstGen[f],
        v = secondGen[s],
        total = x + y + u;
      const pooled = (3 * v - total) / 30,
        one = (v - u) / 10,
        ans = mode ? one : pooled;
      const proof = table(
        "用同一组 F₂ 逐项相减（分²）",
        ["对照方差", "F₂ 方差", "原始差值"],
        [
          ["三组等权", [(total / 30).toFixed(6), fixed(v), pooled.toFixed(2) + (!mode ? "*" : "")]],
          ["只用 F₁", [fixed(u), fixed(v), one.toFixed(2) + (mode ? "*" : "")]],
        ],
      );
      return {
        prompt:
          "某性状的组内方差都以分²为单位。两纯系分别为 " +
          fixed(x) +
          "、" +
          fixed(y) +
          "，F₁ 为 " +
          fixed(u) +
          "，F₂ 为 " +
          fixed(v) +
          "。纯系与 F₁ 的各组内部遗传组成一致，视为环境可比。" +
          (mode ? "只取 F₁ 的组内方差" : "取两个亲本和 F₁ 三组方差的等权平均") +
          "估计环境方差。F₂ 方差减去该估计的原始差值是多少？保留两位小数，即使为负也按原值填。",
        figure: pairs("各组内部的方差（分²）", [
          ["亲本一", fixed(x)],
          ["亲本二", fixed(y)],
          ["F₁", fixed(u)],
          ["F₂", fixed(v)],
        ]),
        answer: ans,
        unit: "分²",
        tolerance: tol(2),
        hint: "先核对给出的是方差还是标准差。这些数已是方差。平均数保留分数形式，最后再做舍入。",
        guide: [
          decide(
            "F₂ 的组内方差也放进估计环境方差的平均数吗？",
            ["放入", "不放入"],
            1,
            [0, 1, 2, 3],
            "哪一组内部会出现遗传分离？",
            "F₂ 的表型差异还可能包含遗传分离造成的变异。",
          ),
          amount(
            "两个亲本和 F₁ 三个组内方差合计多少？保留一位小数。",
            total / 10,
            "分²",
            [0, 1, 2],
            "本步算三组的和，以便同时复核两种口径。",
            fixed(x) + " + " + fixed(y) + " + " + fixed(u) + " = " + fixed(total) + "。",
            1,
          ),
        ],
        steps: [
          "先保留方差单位。两亲本与 F₁ 三组的方差合计 " +
            fixed(total) +
            " 分²。F₂ 的 " +
            fixed(v) +
            " 分²单独留作被减数。",
          "等权平均为 " +
            fixed(total) +
            " ÷ 3 ≈ " +
            (total / 30).toFixed(6) +
            " 分²。若只用 F₁，环境方差估计为 " +
            fixed(u) +
            " 分²。",
          fixed(v) +
            " − " +
            (mode ? fixed(u) : "(" + fixed(total) + " ÷ 3)") +
            " ≈ " +
            ans.toFixed(2) +
            " 分²。" +
            (ans < 0
              ? "负的是估计差值。应检查抽样波动与环境可比性，不能解释成负的真实方差。"
              : "两种口径相差 " +
                Math.abs(one - pooled).toFixed(2) +
                " 分²。两组对照的估计是否接近，要结合抽样误差看。"),
        ],
        stepFigures: [
          path("三组不分离材料的方差之和", [
            ["双亲合计", fixed(x + y)],
            ["再加 F₁", fixed(u)],
            ["三组合计", fixed(total)],
          ]),
          table(
            "环境对照的分母",
            ["合计", "除数"],
            [
              ["三组等权", [fixed(total), 3]],
              ["只用 F₁", [fixed(u), 1]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          ...(!mode && p === 0 && u === 20 && v === 41
            ? [
                [2.18, "核对引导书第 7 题的减法。先把三个方差的和保留为除以 3 的形式，再从 4.1 中减去。"] as [
                  number,
                  string,
                ],
              ]
            : []),
          [mode ? pooled : one, "核对题目指定的环境对照，是三组等权还是只用 F₁。"],
          [v / 10, "这里还包含环境方差。"],
          [-ans, "检查相减的方向，用 F₂ 减去对照方差。"],
        ],
      };
    },
  }),
  numeric({
    key: "C17-U02/x-sample-fit",
    title: "从三型计数重算平衡检验",
    intro:
      "观察数是个体数，估计等位基因频率时要换成拷贝数。检验哈迪–温伯格平衡时再换回个体数。若频率也从这张表估计，拟合时就多用掉一个自由度。",
    task: "用默认三型计数复算引导书第 3 题。再把 A 的频率改为事先指定的 0.75，比较两次的期望、自由度和结论。",
    boundary:
      "采用虚构标记。默认计数取自学习引导的数表，所有档位的三格期望数均大于 5。按同一二倍体群体独立抽样、单个常染色体双等位位点计算。拒绝带指定频率的模型，不能直接归因于非随机交配。",
    refs: { slides: [10, 11, 12, 13], zh: [493, 494], en: [566, 569], guide: [272, 273] },
    metric: "三格 Pearson χ²",
    formula:
      "\\hat p=\\frac{2n_{AA}+n_{Aa}}{2N},\\quad E=N(p^2,2pq,q^2),\\quad \\chi^2=\\sum_i\\frac{(O_i-E_i)^2}{E_i}",
    axes: [
      choose("A 的频率", ["从本表估计", "预先指定 0.75"]),
      range("AA", 140, 196, 4, 168, "个"),
      range("Aa", 70, 90, 5, 80, "个"),
      range("aa", 2, 18, 2, 2, "个"),
    ],
    solve: ([mode, a, h, b]) => {
      const n = a + h + b,
        k = 2 * a + h,
        den = mode ? 4 : 2 * n,
        num = mode ? 3 : k;
      const alt = den - num;
      const o = [a, h, b],
        names = ["AA", "Aa", "aa"];
      const e = [num * num, 2 * num * alt, alt * alt].map((x) => (n * x) / (den * den));
      const contribution = (v: number, i: number) => (v - o[i]) ** 2 / v;
      const pieces = e.map(contribution);
      const ans = pieces.reduce((s, v) => s + v, 0);
      const crit = mode ? 5.991 : 3.841,
        df = mode ? 2 : 1;
      const proof = table(
        "先用完整期望计算，再显示近似值",
        ["观察", "期望", "贡献"],
        names.map((s, i) => [s, [o[i], e[i].toFixed(6), pieces[i].toFixed(8) + "*"]]),
      );
      return {
        prompt:
          "从一个二倍体群体独立抽样，常染色体位点 AA、Aa、aa 三型观察数依次为 " +
          o.join("、") +
          "。" +
          (mode ? "检验事先指定 A 频率为 0.75 的平衡模型。" : "从本表估计 A 的频率，检验哈迪–温伯格平衡。") +
          "三格均用未舍入期望数，未校正的 Pearson χ² 是多少？保留四位小数。",
        figure: pairs("三型计数与频率的来源", [
          ["AA", a],
          ["Aa", h],
          ["aa", b],
          ["p", mode ? "固定 0.75" : "由样本估计"],
        ]),
        answer: ans,
        tolerance: tol(4),
        unit: "",
        hint: "若需估计 p，用 A 拷贝数除以 2N。再把三型概率分别乘以个体数 N。计算中保留原分数，不要把期望数取整。",
        guide: [
          amount(
            "观察到多少份 A 拷贝？",
            k,
            "份",
            [0, 1, 2],
            "AA 各给两份，Aa 各给一份。",
            "2 × " +
              a +
              " + " +
              h +
              " = " +
              k +
              " 份。" +
              (mode ? "本题仍按预先指定的频率算期望。" : "用它除以总拷贝数来估计频率。"),
          ),
          decide(
            "扣除总数和需要估计的独立参数后，还有几个自由度？",
            ["1 个", "2 个"],
            mode ? 1 : 0,
            [0, 1, 2, 3],
            "先看 p 是从表里估出来，还是事先给定。",
            "三类计数受总数约束，" + (mode ? "没有另估参数，余 2 个。" : "又估计一个 p，余 1 个。"),
          ),
        ],
        steps: [
          "样本合计 " +
            n +
            " 个，共 " +
            2 * n +
            " 份拷贝。A 有 " +
            k +
            " 份，样本频率为 " +
            k +
            "/" +
            2 * n +
            " ≈ " +
            (k / (2 * n)).toFixed(6) +
            "。",
          (mode
            ? "本次用事先给定的 0.75 和 0.25"
            : "保留样本频率 " + num + "/" + den + " 及其补数 " + alt + "/" + den) +
            "。把 p²、2pq、q² 分别乘 " +
            n +
            "，三格期望数约为 " +
            e.map((x) => x.toFixed(6)).join("、") +
            "。",
          "每格用 (观察 − 期望)² 除以期望。三项约为 " +
            pieces.map((v) => v.toFixed(8)).join("、") +
            "，按完整精度相加得 χ² ≈ " +
            ans.toFixed(4) +
            "。",
          "自由度为 3 − 1 − " +
            (mode ? 0 : 1) +
            " = " +
            df +
            "。与 5% 临界值 " +
            crit +
            " 比，" +
            (ans > crit ? "拒绝" : "暂不拒绝") +
            (mode ? "预先规定频率为 0.75 的平衡比例。" : "用本样本估计频率的平衡模型。") +
            "中间步骤提前取整可能改变各格贡献。",
        ],
        stepFigures: [
          parts("观察到的两种拷贝", "份", [
            ["A", k],
            ["a", 2 * n - k],
          ]),
          table(
            "由三型频率还原期望数",
            ["概率", "期望个数"],
            names.map((s, i) => [s, [(e[i] / n).toFixed(6), e[i].toFixed(6)]]),
          ),
          proof,
          path("核对自由度和临界值", [
            ["自由度", df],
            ["5% 临界", crit],
            ["实算", ans.toFixed(4)],
          ]),
        ],
        proof,
        pitfalls: [
          ...(!mode && a === 168 && h === 80 && b === 2
            ? [
                [5.14, "书表先取整了期望数，又对各项贡献作了近似。请保留原频率和各格的完整精度。"] as [
                  number,
                  string,
                ],
              ]
            : []),
          [ans / n, "若用频率计算各项偏差，还要乘回个体总数。"],
          [
            e
              .map(Math.round)
              .map(contribution)
              .reduce((s, x) => s + x, 0),
            "不要把三格期望数取成整数。用未舍入的频率计算。",
          ],
          [pieces[0], "只算一格还不够。三型贡献都计入。"],
          [df, "自由度用于选参照分布，题目要的是统计量。"],
        ],
      };
    },
  }),
  numeric({
    key: "C17-U05/x-after-filter",
    title: "追两代，分清 a 频率与 aa 比例",
    intro:
      "当 aa 不进入下一轮时，杂合子仍保留一份 a。下一代随机结合后，aa 会再次出现。记录全体合子和只记录其中一部分，使用的分母不同。",
    task: "从 18% AA 和 82% Aa 出发。先看第 2 代合子中的 aa 比例，再看这一代的 a 频率，最后只统计计入下一轮的组。",
    boundary:
      "按中文课本第 19 章习题 8 的起始比例。第 0 代已按条件限定过，只含 AA 和 Aa。无限大群体、随机结合、正常分离。AA 与 Aa 等权，aa 不进入下一轮，其他因素不变。",
    refs: { slides: [29, 30, 31], zh: [495, 496, 513], en: [571, 572] },
    metric: "所选阶段的比例",
    formula: "q_0=\\frac{f_0(Aa)}{2},\\qquad q_{i+1}=\\frac{q_i(1-q_i)}{1-q_i^2}=\\frac{q_i}{1+q_i}",
    axes: [
      range("第 0 代 Aa", 12, 92, 10, 82, "%"),
      range("第几代", 2, 6, 1, 2, "代"),
      choose("所求比例", stages),
    ],
    solve: ([h, t, mode]) => {
      const q0 = h / 200;
      let q = q0;
      const lines: [string, string[]][] = [];
      for (let i = 1; i <= t; i++) {
        const row = [q * q, q, q / (1 + q)];
        lines.push([
          "第 " + i + " 代",
          row.map((v, j) => (100 * v).toFixed(6) + (i === t && j === mode ? "*" : "")),
        ]);
        q = row[2];
      }
      const start = q0 / (1 + (t - 1) * q0),
        ans = 100 * [start * start, start, q][mode];
      const proof = table("同一代三个不同的百分数", ["合子 aa", "合子 a", "计入者 a"], lines);
      const question = [
        "全体合子中 aa 基因型的比例",
        "全体合子中 a 等位基因的频率",
        "去掉 aa 后，计入者中 a 等位基因的频率",
      ][mode];
      return {
        prompt:
          "虚构群体的第 0 代有 " +
          (100 - h) +
          "% AA、" +
          h +
          "% Aa，没有 aa。各代按计入者随机结合，正常分离。新合子中 AA 与 Aa 等权进入下一轮，aa 不计。按理论比例计算，第 " +
          t +
          " 代" +
          question +
          "是百分之几？填百分号前的数，保留三位小数。",
        figure: pairs("第 0 代与所求阶段", [
          ["AA", 100 - h + "%"],
          ["Aa", h + "%"],
          ["第几代", t],
          ["求", stages[mode]],
        ]),
        answer: ans,
        unit: "%",
        tolerance: tol(3),
        hint: "先把每个杂合子只含的一份 a 分到总拷贝数里。随机结合后 aa 占 q²，去掉这一类时别忘了重算总量。",
        guide: [
          amount(
            "第 0 代每 100 份拷贝里有多少份 a？",
            h / 2,
            "份",
            [0, 1],
            "每个 Aa 贡献一份 a，二倍体个体共有两份。",
            "100 个个体中有 " + h + " 份 a，共 200 份，折为每 100 份有 " + h / 2 + " 份。",
          ),
          decide(
            "全体合子中 aa 占 q²，去掉它后留下的个体占原来的多少？",
            ["1 − q", "1 − q²"],
            1,
            [3],
            "去掉的是一种基因型。",
            "aa 整组不计，留下 AA 与 Aa，总比例为 1 − q²。",
          ),
        ],
        steps: [
          "第 0 代 a 频率为 " +
            h +
            "/200 = " +
            q0 +
            "。第 1 代全体合子中，a 频率仍为 " +
            q0 +
            "，aa 比例则为 " +
            (q0 * q0).toFixed(4) +
            "。",
          "计入者中只有 Aa 携带 a。所以上代频率为 q 时，新合子去掉 aa 后的 a 频率为 q(1 − q)/(1 − q²) = q/(1 + q)。第 1 代有 " +
            (100 * (1 - q0 * q0)).toFixed(2) +
            "% 的合子计入下一轮，计入者中 a 的频率约为 " +
            ((100 * q0) / (1 + q0)).toFixed(6) +
            "%。",
          "逐代更新，保留未舍入值。第 " +
            t +
            " 代全部合子中的 a 频率约为 " +
            (100 * start).toFixed(6) +
            "%。" +
            (mode === 0
              ? "这代 aa 比例取这个频率的平方。"
              : mode === 1
                ? "题目只问全体合子，至此不再平方或归一。"
                : "再去掉这一代 aa，除以新的总量。") +
            "所求约为 " +
            ans.toFixed(3) +
            "%。",
        ],
        stepFigures: [
          table(
            "第 1 代全体合子",
            ["AA", "Aa", "aa"],
            [["比例", [(1 - q0) ** 2, 2 * q0 * (1 - q0), q0 * q0].map((v) => v.toFixed(4))]],
          ),
          path("第 1 代去掉 aa 后", [
            ["相对份额", (q0 * (1 - q0)).toFixed(4)],
            ["保留个体", (1 - q0 * q0).toFixed(4)],
            ["a 的频率", (q0 / (1 + q0)).toFixed(6)],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [100 * start, "这是第 " + t + " 代合子中的 a 频率。重新确认要找的基因型和所求阶段。"],
          [100 * start * start, "这是本代 aa 合子所占比例。个体和拷贝分别计数。"],
          [100 * q, "这是本代去掉 aa 后更新的 a 频率，检查题目给的是哪个阶段。"],
          [100 * q0, "这是起始时的等位基因频率。"],
        ],
      };
    },
  }),
];
