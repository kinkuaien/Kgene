import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import type { Bridges } from "./bridge-kit.ts";
import { int, pick, pairs, parts, round, tol, type Variant } from "./variant-kit.ts";
import { unequal, segregation } from "../labs/chromosome-math.ts";
import { intervalCandidates, linkedGametes } from "../labs/linkage-math.ts";

function bands(excludeLeft: boolean): Variant {
  return {
    title: excludeLeft ? "从标记表现定位带区" : "用缺失交集定位带区",
    make(r) {
      const lo = int(r, 3, 10),
        hi = lo + int(r, 1, 4);
      const a = lo - int(r, 1, 2),
        b = hi + int(r, 1, 3);
      const [c, d] = excludeLeft ? [a, hi - 1] : [lo + 1, b];
      const [answer] = intervalCandidates(
        [
          [a, hi, true],
          [lo, b, true],
          [c, d, false],
        ],
        b,
      );
      return {
        prompt: `带区从 1 编到 ${b}，端点均计入。对侧缺失 ${a}–${hi} 或 ${lo}–${b} 时隐性标记均显出，缺失 ${c}–${d} 时不显出。缺失本身不产生该表型，一份正常拷贝足以遮盖标记。标记位于哪一带？填整数。`,
        figure: pairs("对侧缺失范围", [
          ["显出甲", `${a}–${hi}`],
          ["显出乙", `${lo}–${b}`],
          ["不显出", `${c}–${d}`],
        ]),
        unit: "带",
        answer,
        tolerance: 0,
        guide: [
          amount(
            "先只看标记显出的两种情况，两个缺失段共同覆盖几个带？",
            hi - lo + 1,
            "个带",
            [0, 1],
            "取两个起点中较大的和两个终点中较小的，数带时两端都算。",
            `${a}–${hi} 与 ${lo}–${b} 的重叠范围是 ${lo}–${hi}，共有 ${hi} − ${lo} + 1 = ${hi - lo + 1} 个候选带。`,
          ),
        ],
        proof: graph.path(
          "逐段排除候选带",
          [
            ["共同缺失", lo + "–" + hi],
            ["排除交集内", hi - lo === 1 ? String(Math.max(lo, c)) : Math.max(lo, c) + "–" + Math.min(hi, d)],
            ["唯一保留", "第 " + answer + " 带"],
          ],
          [2],
        ),
        pitfalls: [[excludeLeft ? lo : hi, "检查交集的这个端点是否也落在不显出标记的缺失段内。"]],
        hint: "标记显出时，缺失必须覆盖对应位置。",
        steps: [
          `两段都缺少的范围是 ${lo}–${hi}。`,
          `第三种组合仍能遮盖标记，排除 ${c}–${d} 内的候选带。`,
          `只剩第 ${answer} 带，它落在前两段内且在第三段外。`,
        ],
      };
    },
  };
}

export const chromBridges: Bridges = {
  "C04-U01": {
    ask: "高茎这一条件允许哪些基因型？",
    options: ["TT 和 Tt", "只有 TT"],
    answer: 0,
    why: "T 完全显性，杂合株也高。白花和缢缩荚各自要求隐性纯合。",
    practice: {
      title: "三性状指定组合的株数",
      make(r) {
        const n = int(r, 3, 24) * 64,
          purple = pick(r, [true, false]);
        const flower = purple ? "紫花" : "白花",
          p = purple ? 3 : 1,
          answer = (n * 3 * p) / 64;
        return {
          prompt: `TtVvIi 自交，三个位点独立，T、V、I 分别决定高茎、紫花、饱满荚，均完全显性，隐性性状依次为矮茎、白花、缢缩荚。配子随机结合，各型等存活。${n} 株子代中预计有多少株高茎${flower}缢缩荚？填整数。`,
          figure: pairs("自交与筛选条件", [
            ["亲本", "TtVvIi"],
            ["子代株数", n],
            ["目标", `高茎${flower}缢缩荚`],
          ]),
          unit: "株",
          answer,
          tolerance: 0,
          guide: [
            amount(
              `暂不看荚形，预计有多少株同时满足高茎和${flower}？`,
              (n * 3 * p) / 16,
              "株",
              [0, 1, 2],
              "分别判断 Tt 和 Vv 自交时，目标表型能否由杂合子表现。",
              `高茎包括 TT 和 Tt，${flower}${purple ? "包括 VV 和 Vv" : "只允许 vv"}。两性状独立，预计有 ${n} × 3/4 × ${p}/4 = ${(n * 3 * p) / 16} 株。`,
            ),
          ],
          proof: graph.path(
            "三次筛选的期望株数",
            [
              ["高茎", (n * 3) / 4 + " 株"],
              ["再限" + flower, (n * 3 * p) / 16 + " 株"],
              ["再限缢缩荚", answer + " 株"],
            ],
            [2],
          ),
          pitfalls: [
            [4 * answer, "检查是否还要同时满足隐性荚形。"],
            [answer / 3, "检查高茎是否也包括杂合株。"],
          ],
          hint: "逐项列出能表现目标性状的基因型。",
          steps: [
            `高茎占 3/4，${flower}占 ${p}/4，缢缩荚占 1/4。`,
            `三项同时满足的概率为 3/4 × ${p}/4 × 1/4 ＝ ${3 * p}/64。`,
            `预计 ${n} × ${3 * p}/64 ＝ ${answer} 株。`,
          ],
        };
      },
    },
  },
  "C04-U02": {
    ask: "减Ⅰ中期按什么关系数二价体？",
    options: ["姐妹单体配成对", "同源染色体配成对"],
    answer: 1,
    why: "复制产生的姐妹单体仍连在一起。一个二价体包含来自两条同源染色体的单体。",
    practice: {
      title: "减Ⅱ后每份核DNA分子数",
      make(r) {
        const n = int(r, 3, 28);
        return {
          prompt: `某二倍体 2n ＝ ${2 * n}。一个初级细胞刚复制完核 DNA，正常完成两轮减数分裂。每个最终产物有多少个核 DNA 双链分子？填整数。`,
          figure: pairs("初级细胞状态", [
            ["染色体条数", 2 * n],
            ["核 DNA", "已复制"],
            ["计数范围", "单个最终产物"],
          ]),
          unit: "个",
          answer: n,
          tolerance: 0,
          guide: [
            amount(
              "刚复制完、还没开始减Ⅰ时，整个初级细胞有多少个核 DNA 双链分子？",
              4 * n,
              "个",
              [0, 1],
              "复制后染色体条数不变，但每条上已有两条姐妹单体。",
              `每条姐妹单体含一个双链分子。初级细胞共有 ${2 * n} × 2 = ${4 * n} 个核 DNA 双链分子。`,
            ),
          ],
          proof: graph.table(
            "每核 DNA 双链分子数",
            ["染色体（条）", "每条分子数", "合计（个）"],
            [
              ["复制后", [2 * n, 2, 4 * n]],
              ["减Ⅰ后", [n, 2, 2 * n]],
              ["减Ⅱ后", [n, 1, n + "*"]],
            ],
          ),
          pitfalls: [
            [2 * n, "检查最终产物中的姐妹单体是否已经分开。"],
            [4 * n, "检查所求是单个产物还是四个产物合计。"],
          ],
          hint: "减Ⅰ分开同源体，减Ⅱ分开姐妹单体。",
          steps: [
            `${2 * n} 条染色体配成 ${n} 个二价体，复制后共有 ${4 * n} 个核 DNA 分子。`,
            `减Ⅰ后每个细胞有 ${n} 条染色体，仍有 ${2 * n} 个核 DNA 分子。`,
            `两轮之间不再复制，减Ⅱ后每个产物有 ${2 * n} ÷ 2 ＝ ${n} 个核 DNA 分子。`,
          ],
        };
      },
    },
  },
  "C04-U03": {
    ask: "两只红眼雄蝇的 X⁺ 能来自哪一方？",
    options: ["只能来自母方", "只能来自父方"],
    answer: 1,
    why: "两位母亲的 X 都只带白眼版本。追踪红眼标记时，要把母方是否另有 Y 分开考虑。",
  },
  "C04-U04": {
    ask: "雄体的单条 X 算在那 22 条里吗？",
    options: ["另计性染色体", "已计入这 22 条"],
    answer: 0,
    why: "22 条只统计常染色体。配子分得其中一半后，还要看是否带 X。",
    practice: {
      title: "按染色体条数统计子代",
      make(r) {
        const a = int(r, 5, 18),
          n = int(r, 35, 290) * 2;
        return {
          prompt: `蝗虫模型中雌雄各有 ${2 * a} 条常染色体，雌体 XX，雄体 XO。正常卵都带 X，两类精子等多，受精及存活机会相同。${n} 个子代中预计有多少个共含 ${2 * a + 1} 条染色体？填整数。`,
          figure: pairs("双亲与子代", [
            ["雌体", `${2 * a} 条常染色体＋XX`],
            ["雄体", `${2 * a} 条常染色体＋XO`],
            ["子代总数", n],
            ["目标条数", 2 * a + 1],
          ]),
          unit: "个",
          answer: n / 2,
          tolerance: 0,
          guide: [
            amount(
              `要使合子恰有 ${2 * a + 1} 条染色体，精子应带多少条染色体？`,
              a,
              "条",
              [0, 1, 3],
              "先算正常卵带的常染色体和 X 的总条数，再从目标条数中扣除。",
              `卵带 ${2 * a} ÷ 2 + 1 = ${a + 1} 条，精子应带 ${2 * a + 1} − ${a + 1} = ${a} 条，恰好是没有 X 的那一类。`,
            ),
          ],
          proof: graph.table(
            "按精子类型拆分子代",
            ["卵（条）", "精子（条）", "合子（条）", "预计（个）"],
            [
              ["XO", [a + 1, a, 2 * a + 1, n / 2 + "*"]],
              ["XX", [a + 1, a + 1, 2 * a + 2, n / 2]],
            ],
          ),
          pitfalls: [[n / 4, "检查卵是否都带 X，是否需要给卵再乘一半。"]],
          hint: "O 表示没有另一条性染色体。",
          steps: [
            `卵有 ${a} 条常染色体和一条 X，共 ${a + 1} 条。`,
            `两类精子各有 ${a + 1} 条或 ${a} 条，只有后者与卵合计 ${2 * a + 1} 条。`,
            `两类机会相等，预计 ${n} ÷ 2 ＝ ${n / 2} 个。`,
          ],
        };
      },
    },
  },
  "C04-U05": {
    ask: "已知是儿子时，分母包括谁？",
    options: ["所有孩子", "仅限儿子"],
    answer: 1,
    why: "限定性别后，只比较儿子收到的两种母源 X。把女儿也算进去会改变所求概率。",
    practice: {
      title: "从全体比例换到雄性比例",
      make(r) {
        const male = int(r, 3, 7) * 10,
          rate = int(r, 5, 24) * 2,
          joint = (male * rate) / 100;
        return {
          prompt: `虚拟家系中，伴 X 隐性标记完全外显，父方均为 X⁺Y。随机子代为雄性的概率为 ${male}%，既是雄性又显出标记的概率为 ${joint}%。已知是雄性，显出标记的概率为百分之几？填百分号前的整数。`,
          figure: pairs("以全部子代为分母", [
            ["雄性", male + "%"],
            ["显标记的雄性", joint + "%"],
          ]),
          unit: "%",
          answer: rate,
          tolerance: 0,
          guide: [
            decide(
              `显出标记的雄性占全部子代的 ${joint}%。已知子代是雄性，该怎样换算？`,
              [`除以雄性占比 ${male}%`, `再乘雄性占比 ${male}%`],
              0,
              [0, 1],
              "两个百分数都以全部子代为分母。想想限定性别后，哪些子代还在抽取范围内。",
              `${joint}% 已经同时满足雄性和显出标记两个条件。除以雄性所占的 ${male}%，才能得到雄性中的比例。`,
            ),
          ],
          proof: graph.path(
            "每千个子代中的条件比例",
            [
              ["雄性", male * 10 + " 个"],
              ["其中显标记", Math.round(joint * 10) + " 个"],
              ["占雄性", rate + "%"],
            ],
            [2],
          ),
          pitfalls: [[joint, "检查分母是否已从全部子代换成雄性。"]],
          hint: "两个已知百分数的分母相同，题目要求换成雄性总数。",
          steps: [
            `每 1000 个子代预计有 ${male * 10} 个雄性。`,
            `其中显出标记的预计有 ${Math.round(joint * 10)} 个。`,
            `在雄性中所占比例为 ${Math.round(joint * 10)} ÷ ${male * 10} ＝ ${rate}%。`,
          ],
        };
      },
    },
  },
  "C04-U06": {
    ask: "估计巴氏小体数时要数哪些染色体？",
    options: ["只数 X", "合计 X 和 Y"],
    answer: 0,
    why: "巴氏小体对应凝缩的失活 X。Y 的有无不能从小体数直接读出。",
    practice: "C04-U06",
  },
  "C05-U01": {
    ask: "自交后白圆株的频率对应哪一项？",
    options: ["两方 pl 频率的乘积", "单方 pl 的频率"],
    answer: 0,
    why: "白圆必须从双方各得到一个 pl。自交子代的一株同时记录了两个配子的贡献。",
    practice: {
      title: "从双隐性频率反推重组率",
      make(r) {
        const trans = pick(r, [true, false]),
          phase = trans ? "Ab/aB" : "AB/ab",
          n = int(r, 20, 60) * 100,
          f = linkedGametes(trans, int(r, 3, 23) / 50)[1];
        const k = Math.round(n * f * f),
          q = Math.sqrt(k / n),
          answer = round(100 * (trans ? 2 * q : 1 - 2 * q));
        return {
          prompt: `${phase} 自交，两位点均完全显性，雌雄配子分布相同，互惠类等频，随机结合且各型等存活。${n} 株中有 ${k} 株双隐性。用双隐性频率估计重组率，填百分号前的数值，保留两位小数。`,
          figure: parts(`${phase} 自交子代`, "株", [
            ["双隐性", k],
            ["其余", n - k],
          ]),
          unit: "%",
          answer,
          tolerance: tol(),
          guide: [
            amount(
              "由双隐性株数反推，单方传出 ab 的概率是多少？用 0 到 1 的数表示。",
              q,
              "概率",
              [0, 1],
              "双隐性子代要从双方各得到一个 ab。两方频率相同且随机结合。",
              `单方概率的平方为 ${k}/${n}，所以 q = √(${k}/${n}) ≈ ${q.toFixed(6)}。后续计算用未舍入的平方根。`,
              6,
            ),
            decide(
              `形成双隐性株的 ab 和它的互惠配子 AB，在 ${phase} 中属于哪一类？`,
              ["亲本型", "重组型"],
              trans ? 1 : 0,
              [0],
              "看斜线两侧各自写出的组合，判断 ab 是否原本就在其中。",
              `亲本组合为 ${trans ? "Ab 和 aB" : "AB 和 ab"}，所以 ab 和 AB 是${trans ? "重组" : "亲本"}型。`,
            ),
          ],
          proof: graph.path(
            "由双隐性株反推配子比例",
            [
              ["双隐性频率", k + "/" + n],
              ["单方 q", "≈" + q.toFixed(5)],
              ["重组率公式", trans ? "2q" : "1 − 2q"],
              ["按未舍入值", "≈" + answer.toFixed(2) + "%"],
            ],
            [3],
          ),
          pitfalls: [
            [round(100 * q), "检查单方 ab 是亲本型还是重组型，并考虑另一互惠类。"],
            [round(100 * (trans ? 1 - 2 * q : 2 * q)), "检查 ab 在本题连锁相中属于哪一类。"],
          ],
          hint: "从两个 ab 结合的概率反推单方频率，再看 ab 属于哪一类。",
          steps: [
            `双隐性频率为 ${k}/${n}。`,
            `单方 ab 频率 q ＝ √(${k}/${n}) ≈ ${q.toFixed(5)}。`,
            `ab 属于${trans ? "重组" : "亲本"}型，互惠两类合计 2q。`,
            `用未取整的 q 得重组率 ${trans ? "2q" : "1 − 2q"} ≈ ${answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C05-U02": {
    ask: "沿所得单体向左追踪 c，应对照哪条？",
    options: ["甲的左段", "乙的左段"],
    answer: 1,
    why: "甲在这个座位带 C，乙带 c。还要核对 wx 的来源，才能限定交换位置。",
  },
  "C05-U03": {
    ask: "测交亲本 aabb 能给出哪些组合？",
    options: ["只有 ab", "四种组合等多"],
    answer: 0,
    why: "测交亲本在两处都纯合。扣除固定的一份后，子代就能显示杂合方传来的组合。",
    practice: "C05-U03",
  },
  "C05-U04": {
    ask: "核对原表总数时，哪些行要计入？",
    options: ["仅亲本和单交行", "八行全部计入"],
    answer: 1,
    why: "双交也来自这批子代。计算总数时每个子代只计一次，分段统计才要分别判断。",
    practice: "C05-U04",
  },
  "C05-U05": {
    ask: "估计左区重组率时，双交型如何计数？",
    options: ["左区不计", "左区每个计一次"],
    answer: 1,
    why: "双交型在左右两段都换过来源。只看外侧标记时，这两次切换会互相抵消。",
    practice: "C05-U05",
  },
  "C05-U06": {
    ask: "两段缺失都显出异常，应保留哪部分？",
    options: ["两段重叠处", "两段全部范围"],
    answer: 0,
    why: "每个异常组合都缺少对应的正常拷贝。只落在一段内的位置解释不了另一个组合。",
    practice: bands(false),
  },
  "C05-U07": {
    ask: "与 + v y 互补的是哪一行？",
    options: ["b v +", "b + +"],
    answer: 1,
    why: "互补行在三个座位都取另一种版本。配对时按原表列序逐位核对，图序还要另行推断。",
    practice: "C05-U07/x-maize-map",
  },
  "C06-U01": {
    ask: "判断乙是否保留近端应看哪个信号？",
    options: ["看 5p12", "看 5p15"],
    answer: 0,
    why: "图中从着丝粒向外编号，较小的编号靠近着丝粒。两个信号分别检验不同区段。",
  },
  "C06-U02": {
    ask: "哪项在两条单体交换前后保持不变？",
    options: ["每条各自的份数", "两条合计的份数"],
    answer: 1,
    why: "不等交换会重新分配重复单元。没有额外复制或丢失时，一条增加的份数来自另一条。",
    practice: {
      title: "推回互惠产物的拷贝数",
      make(r) {
        const n = int(r, 2, 12),
          { larger, smaller } = unequal(n, int(r, 1, n - 1));
        return {
          prompt: `一个四分体的四条单体原来各有 ${n} 份 R。仅甲乙发生不等交换，未额外复制或丢失。甲现有 ${larger} 份 R，乙现有几份？填整数。`,
          figure: pairs("重复单元 R 的份数", [
            ["原来每条", n],
            ["交换后甲", larger],
            ["丙和丁", "未参与"],
          ]),
          unit: "份",
          answer: smaller,
          tolerance: 0,
          guide: [
            amount(
              "交换后，甲和乙两条单体合计仍有多少份 R？",
              2 * n,
              "份",
              [0, 2],
              "丙和丁未参与。只追踪交换双方原来的拷贝总数。",
              `甲乙之间只重新分配 R，合计保持为 ${n} × 2 = ${2 * n} 份。`,
            ),
          ],
          proof: graph.table(
            "四条单体的 R 份数",
            ["甲", "乙", "丙、丁各", "合计"],
            [
              ["原有", [n, n, n, 4 * n]],
              ["重新分配", [larger, smaller + "*", n, larger + smaller + 2 * n]],
            ],
          ),
          pitfalls: [[4 * n - larger, "检查未参与的两条单体是否仍保留原有份数。"]],
          hint: "只在参与交换的两条之间分配原有单元。",
          steps: [
            `甲乙原来共 ${2 * n} 份。`,
            `乙现有 ${2 * n} − ${larger} ＝ ${smaller} 份。`,
            `四个产物分别有 ${larger}、${smaller}、${n}、${n} 份，合计仍为 ${4 * n} 份。`,
          ],
        };
      },
    },
  },
  "C06-U03": {
    ask: "第三种组合不显出 m，如何处理其缺失段？",
    options: ["排除这一段", "只保留这一段"],
    answer: 0,
    why: "标记受到遮盖，说明对应正常拷贝仍在。第三段删去的位置都不符合这项观察。",
    practice: bands(true),
  },
  "C06-U04": {
    ask: "四类等可能的比例适用于哪个阶段？",
    options: ["形成合子时", "统计存活者时"],
    answer: 0,
    why: "四种组合形成的机会相等，各类能否留下还取决于题设的存活条件。",
    practice: {
      title: "按雌雄分类统计存活数",
      make(r) {
        const n = int(r, 35, 240) * 4,
          lethal = pick(r, [true, false]),
          male = lethal ? 0 : n / 4,
          answer = n / 2 + male;
        return {
          prompt: `虚拟家系有 ${n} 个合子，母方 ClB/Xᵀ，父方 X⁺/Y。四类组合等可能，忽略重组。雌性全存活，ClB/Y 不存活，Xᵀ/Y ${lethal ? "不存活" : "可存活"}。预计雌雄共存活多少只？填整数。`,
          figure: pairs("四类等可能的合子", [
            ["总数", n],
            ["雌性", "全存活"],
            ["ClB/Y", "不存活"],
            ["Xᵀ/Y", lethal ? "不存活" : "可存活"],
          ]),
          unit: "只",
          answer,
          tolerance: 0,
          guide: [
            amount(
              "按本题的存活条件，雄性中预计有多少只存活？",
              male,
              "只",
              [0, 2, 3],
              "先求四类合子各自的期望数，再逐一核对两类带 Y 的组合。",
              `每类预计有 ${n} ÷ 4 = ${n / 4} 只。ClB/Y 不存活，Xᵀ/Y ${lethal ? "也不存活" : "可存活"}，雄性存活数为 0 + ${male} = ${male} 只。`,
            ),
          ],
          proof: graph.table(
            "按性别核对存活数（只）",
            ["合子", "未存活", "存活"],
            [
              ["雌性", [n / 2, 0, n / 2]],
              ["雄性", [n / 2, n / 2 - male, male]],
              ["合计", [n, n - answer, answer + "*"]],
            ],
          ),
          pitfalls: [
            [lethal ? (3 * n) / 4 : n / 2, "检查 Xᵀ/Y 的存活条件是否与本次题设一致。"],
            [n, "检查四类等可能是否也意味着四类都存活。"],
          ],
          hint: "先按父源 X 和 Y 分组，再逐类检查存活条件。",
          steps: [
            `每类预计 ${n} ÷ 4 ＝ ${n / 4} 只。`,
            `两类雌性共存活 ${n / 2} 只。`,
            `雄性中${lethal ? "两类均不存活" : "只有 Xᵀ/Y 存活"}，留下 ${male} 只。`,
            `合计 ${n / 2} ＋ ${male} ＝ ${answer} 只。`,
          ],
        };
      },
    },
  },
  "C06-U05": {
    ask: "判断配子平衡要核对哪项条件？",
    options: ["共含两条染色体", "每段恰好各一份"],
    answer: 1,
    why: "二对二分离只保证条数相同。同一个字母可能出现两次，另一个字母也可能缺席。",
    practice: {
      title: "合子中指定区段的剂量",
      make(r) {
        const { segments, doses } = segregation(int(r, 0, 2), int(r, 0, 1), true),
          i = int(r, 0, 3),
          label = "ABCD"[i],
          answer = doses[i],
          source = segments.join("、");
        return {
          prompt: `易位模型中每个字母代表一个区段。一个配子带 ${source}，另一个正常配子带 AB、CD。两者结合后，合子中 ${label} 段共有几份？填整数。`,
          figure: pairs("两方配子的区段", [
            ["甲", source],
            ["乙", "AB、CD"],
            ["目标段", label],
          ]),
          unit: "份",
          answer,
          tolerance: 0,
          guide: [
            amount(
              `只看甲配子，它带了几份 ${label} 段？`,
              doses[i] - 1,
              "份",
              [0, 2],
              "逐条检查甲配子的两串字母，每出现一次目标字母就记一份。",
              `${segments[0]} 和 ${segments[1]} 中的 ${label} 段合计 ${Number(segments[0].includes(label))} + ${Number(segments[1].includes(label))} = ${answer - 1} 份。`,
            ),
          ],
          proof: graph.table(
            "合子各段份数",
            ["A", "B", "C", "D"],
            [
              ["甲", doses.map((v) => v - 1)],
              ["乙", [1, 1, 1, 1]],
              ["合子", doses.map((v, j) => (j === i ? v + "*" : v))],
            ],
          ),
          pitfalls: [[answer - 1, "检查是否已计入正常配子提供的目标段。"]],
          hint: "在两方各自的字母串中逐个查找目标字母。",
          steps: [
            `甲的 ${source} 中有 ${answer - 1} 份 ${label}。`,
            `乙的 AB、CD 中有 1 份 ${label}。`,
            `合子共有 ${answer - 1} ＋ 1 ＝ ${answer} 份 ${label}。`,
          ],
        };
      },
    },
  },
  "C06-U06": {
    ask: "求 x 时，AABBDD 中重复字母怎么数？",
    options: ["每个字母各算一组", "同字母只算一组"],
    answer: 0,
    why: "字母种类表示来源，同一字母出现两次说明该来源有两个基本组。",
    practice: "C06-U06",
  },
  "C06-U07": {
    ask: "核对合子长臂剂量时，母方提供什么？",
    options: ["仅一份 21q", "两种长臂各一份"],
    answer: 1,
    why: "正常卵带一条 14 号和一条 21 号。逐项加上父方贡献，才能判断两种长臂是否平衡。",
  },
};
