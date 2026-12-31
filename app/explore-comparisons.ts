import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol, round } from "./variant-kit.ts";
import { bars, path, table, tracks } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const leftCounts = [100, 120, 151, 180, 200];
// Each label describes the features visible on a schematic karyotype.
const specimens = [
  ["长偏一", "长中一", "短中二", "长中一", "短中二", "长偏一"],
  ["长偏一", "短偏二", "长偏二", "长偏一", "长偏二", "短偏二"],
  ["长中一", "长中一", "长中二", "长中一", "长中二", "长中一"],
  ["长偏一", "短中二", "长偏一", "短中一", "长偏二", "长偏二"],
];
const channels = ["只看长度", "再看着丝粒", "再看带纹"];
const names = Array.from("ABCDEF");

export const comparisonTopics: Topic[] = [
  reason({
    key: "C04-U01/x-karyotype",
    title: "只看长度就能把染色体配成对吗",
    intro:
      "核型图按大小、着丝粒位置和带纹等形态特征整理染色体。两条等长的染色体未必互为同源，增加一条判断依据可能拆开原先的一组，也可能暴露记录中的不一致。",
    boundary:
      "这是一张假想的二倍体常染色体图，每条短臂都朝上。只按可见特征完全相同来配对，每条恰用一次。没有唯一分组不等于缺少同源体。即使形态一致，也看不出两个等位基因是否相同。",
    task: "在图 2 上依次打开三组线索，找到能分开两对长染色体的特征。再看图 4，为什么增加一条线索反而没有完整配对？",
    refs: { slides: [9, 10, 11, 12, 13, 14], zh: [52, 54, 59], en: [134, 135] },
    axes: [choose("六条染色体", ["图 1", "图 2", "图 3", "图 4"], 1), choose("可用线索", channels, 1)],
    solve: ([card, mode]) => {
      const visible = specimens[card].map((v) => v.slice(0, mode + 1));
      const groups = Array.from(new Set(visible)).map((label) => ({
        label,
        letters: names.filter((_, j) => visible[j] === label),
      }));
      const possible = groups.every((g) => g.letters.length % 2 === 0);
      const single = possible && groups.every((g) => g.letters.length === 2);
      const evidence = groups.map(({ label, letters }) => label + "组 " + letters.join("、")).join("，");
      const verdict = single
        ? "每组恰有两条，只能这样分成三对。"
        : possible
          ? "至少一组有四条或更多，互换其中两条的搭档仍然符合记录，不能唯一配对。"
          : "至少一组有奇数条。若要求组内两两配对，总会有染色体落单，应核查记录和模型。";
      const proof = table(
        "按目前能看见的特征分组",
        ["编号", "条数", "组内配对"],
        groups.map((g) => [
          g.label,
          [
            g.letters.join(" "),
            g.letters.length,
            g.letters.length % 2 ? "有落单*" : g.letters.length === 2 ? "一对" : "多种*",
          ],
        ]),
      );
      const description = visible.map((v, i) => names[i] + " " + v).join("，");
      return {
        prompt:
          "用六条常染色体卡片模拟核型。长、短记长度，中、偏记着丝粒居中或偏向一端，一、二记带纹条数。现有记录为 " +
          description +
          "。只要求每对的已知特征完全相同，每条用一次，忽略各对先后和对内次序。能唯一分成三对吗？",
        figure: tracks("同列属于同一条染色体", [
          ["编号", names],
          ["长度", visible.map((v) => v[0])],
          ["着丝粒", visible.map((v) => v[1] ?? "?")],
          ["带纹", visible.map((v) => v[2] ?? "?")],
        ]),
        check: {
          ask: "可见线索是否足够给出唯一的完整配对？",
          options: ["能唯一配对", "不能唯一配对"],
          answer: single ? 0 : 1,
          why: verdict,
        },
        steps: [
          "先分长短。长组是 " +
            names.filter((_, i) => visible[i][0] === "长").join("、") +
            "，" +
            (visible.every((v) => v[0] === "长") ? "没有短组。" : "其余是短组。"),
          (mode === 0
            ? "只知道长度，不能擅自补出其余特征。"
            : mode === 1
              ? "同长度的再按着丝粒位置分。"
              : "同长度、同着丝粒位置的还要核对带纹。") +
            "得到 " +
            evidence +
            "。",
          verdict + "形态只说明图中怎样归组，不能直接读出具体基因型。",
        ],
        stepFigures: [
          tracks("沿同一编号先看长度", [
            ["编号", names],
            ["长短", visible.map((v) => v[0])],
          ]),
          table(
            "每条的可见信息",
            ["长短", "着丝粒", "带纹"],
            names.map((id, i) => [id, [visible[i][0], visible[i][1] ?? "?", visible[i][2] ?? "?"]]),
          ),
          proof,
        ],
        proof,
        result: verdict,
        sketch: {
          kind: "karyotype",
          title: "六条染色体的形态记录",
          labels: visible,
          caption:
            "长短按图比较。" +
            (mode >= 1 ? "细腰表示着丝粒。" : "尚未标出着丝粒。") +
            (mode === 2 ? "深色横带表示带纹。" : "带纹信息未显示。"),
        },
      };
    },
  }),
  numeric({
    key: "C05-U05/x-outer-counts",
    title: "从三对标记的重组数反推干涉",
    intro:
      "只知道甲乙、乙丙、甲丙三对标记各有多少次重组，也能还原同时在两个区间发生重组的条数。分段和重复计入这些记录，而首尾比较一次也看不到它们。",
    boundary:
      "三对都来自同一批完整记录，图序已知。假定每段至多交换一次，各类同等可见。这里用计数估算干涉，未检验与零的差异。短段的解释不能直接推广到多次交换的长区间。",
    task: "先核对课件第 53 至 55 页的分段读数和两端读数。保持两段不变，增大分段和超出两端的条次，观察干涉怎样由正变负。",
    refs: { slides: [48, 49, 53, 54, 55, 64], zh: [167, 168, 169], en: [165, 166, 167] },
    axes: [
      choose(
        "甲乙重组数",
        leftCounts.map((x) => x + " 条"),
        2,
      ),
      range("乙丙重组数", 100, 240, 20, 200, "条"),
      range("分段和超出两端", 0, 112, 8, 16, "条次"),
    ],
    metric: "干涉 I",
    formula: "D=\\frac{L+R-O}{2},\\quad E_D=\\frac{LR}{N},\\quad I=1-\\frac{D}{E_D}",
    solve: ([i, r, extra]) => {
      const n = 1000,
        l = leftCounts[i],
        outer = l + r - extra,
        d = extra / 2,
        e = (l * r) / n,
        c = d / e,
        ans = 1 - c;
      const proof = table(
        "按是否在左右两段重组还原原表",
        ["右段否", "右段是", "合计"],
        [
          ["左段否", [n - outer - d, r - d, n - l]],
          ["左段是", [l - d, d + "*", l]],
          ["合计", [n - r, r, n]],
        ],
      );
      return {
        prompt:
          "虚构三点测交，图序为甲—乙—丙。每段至多交换一次，各类同等可见。同一批 1000 条记录中，甲乙、乙丙、甲丙的重组数分别为 " +
          l +
          "、" +
          r +
          "、" +
          outer +
          "。按两段独立时的双交换期望数为基准，估算干涉 I。填 1 减并发系数的结果，不乘 100，保留三位小数。",
        figure: pairs("对同一批记录的三种计数", [
          ["总计", n],
          ["甲乙", l],
          ["乙丙", r],
          ["甲丙", outer],
        ]),
        answer: ans,
        tolerance: tol(3),
        unit: "",
        hint: "一次双交换对分段和贡献两次，对首尾差异贡献零次。先还原双交换数，再求独立期望。",
        guide: [
          amount(
            "两段同时重组的记录有多少条？",
            d,
            "条",
            [1, 2, 3],
            "从两段合计中减掉两端的计数，再看每条多算了几次。",
            "(" + l + " + " + r + " − " + outer + ") ÷ 2 = " + d + "。",
          ),
          amount(
            "若两段独立，预计同时重组多少条？保留两位小数。",
            e,
            "条",
            [0, 1, 2],
            "把两段重组率相乘，再乘同一个总数。",
            l + " × " + r + " ÷ 1000 = " + e + "。",
            2,
          ),
        ],
        steps: [
          "设仅左、仅右和两段都重组的记录分别为 a、b、D。两段合计为 a + b + 2D，两端只有 a + b。因此 D = (" +
            l +
            " + " +
            r +
            " − " +
            outer +
            ") ÷ 2 = " +
            d +
            "。",
          "独立预期为 1000 × (" +
            l +
            "/1000) × (" +
            r +
            "/1000) = " +
            e +
            " 条。比较实测与期望，得到并发系数 C = " +
            d +
            " ÷ " +
            e +
            " ≈ " +
            c.toFixed(5) +
            "。",
          "按未舍入的比值计算，I = 1 − C ≈ " +
            ans.toFixed(3) +
            "。" +
            (ans > 0
              ? "实测少于独立期望，为正干涉。"
              : ans < 0
                ? "实测多于独立期望，为负干涉。"
                : "实测与独立期望相等。") +
            "复核两端只计两格，" +
            (l - d) +
            " + " +
            (r - d) +
            " = " +
            outer +
            "。",
        ],
        stepFigures: [
          bars(
            "分段合计与两端的差",
            "条次",
            [
              ["分段和", l + r],
              ["两端", outer],
              ["多计", extra],
            ],
            [2],
          ),
          bars(
            "同时重组有多少条",
            "条",
            [
              ["独立期望", e],
              ["实际还原", d],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [c, "这个比值是并发系数，干涉还要用 1 减它。"],
          [1 - 2 * c, "检查两段的合计。两段都重组的每条会多出两次。"],
          [d, "这是还原出的记录数，还要与独立期望比较。"],
          [100 * ans, "这里填无量纲的干涉系数，不用乘 100。"],
        ],
      };
    },
  }),
  numeric({
    key: "C11-U05/x-lineage-gap",
    title: "从高、低两种起点出发，差异能保持几代",
    intro:
      "把谱系记录分成高、低两种表达状态。每代有一部分由高变低，也有一部分由低变高。分别追踪从高状态、低状态出发的两组，比较同一代的高状态占比，才能看出起点留下多少差异。",
    boundary:
      "只读虚构的二状态记录。每一条后代支系权重相同，两组每代的转移概率相同且恒定。这个概率模型不能单独证明表观遗传机制或排除其他影响。",
    task: "固定经过代数，让两种转移概率的和不变，比较两组的高状态占比和组间差距。再把两项都调至 50%，观察起点的信息何时消失。",
    refs: { slides: [59, 60, 63, 65, 67], zh: [404, 405], en: [519, 520] },
    axes: [
      range("由高转低 u", 0, 50, 10, 20, "%"),
      range("由低转高 v", 0, 50, 10, 10, "%"),
      range("经过代数", 2, 6, 1, 3, "代"),
    ],
    metric: "高状态占比相差的百分点",
    formula: "p'=p(1-u)+(1-p)v,\\qquad \\Delta_t=(1-u-v)^t\\Delta_0",
    solve: ([u, v, t]) => {
      const delta = 100 - u - v;
      const hi = [100],
        lo = [0];
      const next = (p: number) => round((p * (100 - u) + (100 - p) * v) / 100, 6);
      for (let j = 0; j < t; j++) {
        hi.push(next(hi[j]));
        lo.push(next(lo[j]));
      }
      // All controls are tenths. Differences through six steps are exact in ten-thousandths.
      const ans = (delta / 10) ** t / 10 ** (t - 2);
      const proof = table(
        "同代高状态比例与差距",
        ["甲（%）", "乙（%）", "差（百分点）"],
        hi.map((p, j) => ["第 " + j + " 代", [p, lo[j], round(p - lo[j], 4) + (j === t ? "*" : "")]]),
      );
      return {
        prompt:
          "两组虚构细胞谱系，起始时甲全为高状态，乙全为低状态。每条谱系等权。每代由高转低的概率为 " +
          u +
          "%，由低转高的概率为 " +
          v +
          "%，两组相同且各代不变。第 " +
          t +
          " 代时，甲的高状态理论比例减去乙的高状态理论比例，相差多少个百分点？保留四位小数。",
        figure: pairs("同样的转移规则", [
          ["甲起始高", "100%"],
          ["乙起始高", "0%"],
          ["高转低", u + "%"],
          ["低转高", v + "%"],
          ["经过", t + " 代"],
        ]),
        answer: ans,
        tolerance: tol(4),
        unit: "个百分点",
        hint: "把本代高状态比例记作 p。下一代既有继续保持高状态的，也有从低状态转过来的。把两组的递推式相减。",
        guide: [
          amount(
            "第 1 代甲组为高的比例是百分之几？",
            100 - u,
            "%",
            [0, 2],
            "甲组起初全高。",
            "100 − " + u + " = " + (100 - u) + "。",
          ),
          decide(
            "两组的下一代比例相减，哪一项会抵消？",
            ["相同的常数项 v", "每组上一代的比例"],
            0,
            [2, 3],
            "把 p(1 − u) + (1 − p)v 按常数和含 p 的项分开。",
            "展开为 v + (1 − u − v)p，两个 v 相减为零。",
          ),
        ],
        steps: [
          "第一代，甲组高状态占 " + (100 - u) + "%，乙组占 " + v + "%。两组相差 " + delta + " 个百分点。",
          "把本代比例 p 代入 p′ = p(1 − u) + (1 − p)v = v + (1 − u − v)p。两个起点用同一式子，相减后差距每代乘 " +
            delta / 100 +
            "。",
          "最初相差 100 个百分点。经过 " +
            t +
            " 代，差距为 100 × (" +
            delta / 100 +
            ") 的 " +
            t +
            " 次方，即 " +
            ans.toFixed(4) +
            " 个百分点。" +
            (delta === 100
              ? "两类都不变，差距保持。"
              : delta === 0
                ? "从第 1 代起，观察高低已无法区分起点。"
                : "差距逐代缩小。"),
        ],
        stepFigures: [
          bars("第 1 代高状态占比", "%", [
            ["甲", hi[1]],
            ["乙", lo[1]],
          ]),
          path("差距（百分点），每代乘 " + delta / 100, [
            ["第 0 代", 100],
            ["第 1 代", round(hi[1] - lo[1], 4)],
            ["第 2 代", round(hi[2] - lo[2], 4)],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [hi[t], "这里只算出甲组的高状态占比。比较时还要扣除乙组。"],
          [100 * (1 - u / 100) ** t, "只算一直保持高状态的路径，会遗漏重新变高的记录。"],
          [delta, "这是经过一代后的差距，核对还需递推几次。"],
          [ans / 100, "题目要求填百分点。"],
        ],
      };
    },
  }),
];
