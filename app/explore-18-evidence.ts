import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, parts, path, table } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { pairs, parts as givenParts, tol } from "./variant-kit.ts";

const genetics = [
  {
    known: "叶缘有锯齿",
    ask: "相关基因",
    question: "已知叶缘有锯齿，问哪个基因与这种叶缘形态有关",
  },
  {
    known: "基因甲的两种版本",
    ask: "叶缘形态",
    question: "已知基因甲有两个版本，问它们对应的叶缘形态有何不同",
  },
];
const chemical = [
  {
    known: "花瓣有色环",
    ask: "分子靶标",
    question: "已知与某化合物相关的表型是花瓣出现色环，问该化合物的分子靶标是什么",
  },
  {
    known: "靶标为蛋白乙",
    ask: "花瓣表型",
    question: "已知某化合物的分子靶标是蛋白乙，问与之相关的花瓣表型是什么",
  },
];
const directions = ["正向", "反向"];
const groupNames = ["甲组", "乙组", "丙组", "丁组"];
const pairCount = (n: number) => (n * (n - 1)) / 2;

const pages = [
  {
    site: "谷地",
    traits: ["白圆", "白圆", "紫圆"],
    observation: "“仅甲”和“仅乙”两行都是白花、圆瓣。只有“甲和乙”这一行出现紫花，这与功能冗余相符。",
  },
  {
    site: "坡地",
    traits: ["紫尖", "白圆", "紫尖"],
    observation: "“仅甲”这一行就出现了紫花和尖瓣。甲的版本差异同时伴随两项性状差异，提示甲可能有多效性。",
  },
  {
    site: "河岸",
    traits: ["白圆", "白圆", "白圆"],
    observation: "三行都和参照一样，开白花、花瓣圆。这里只能说在这一环境下，两项性状均未见差异。",
  },
  {
    site: "草甸",
    traits: ["紫圆", "白尖", "紫尖"],
    observation:
      "“仅甲”这一行只有花色不同，“仅乙”这一行只有瓣形不同。紫花和尖瓣一起出现的那一行，两个基因的版本都与参照不同。",
  },
];
const versions = ["仅甲", "仅乙", "甲和乙"];
const claims = ["有功能冗余的线索", "有一因多效的线索", "三行均未见性状差异"];
const criteria = [
  "只有‘甲和乙’一行出现性状差异",
  "‘仅甲’或‘仅乙’一行就有两项性状与参照不同",
  "三行的两项性状都与参照相同",
];

export const evidence18: Topic[] = [
  reason({
    key: "C18-U01/x-question-pair",
    title: "两页档案的提问方向相同吗",
    intro:
      "从表型出发追问相关基因或分子靶标，属于正向提问。从已知基因或靶标出发追问表型，属于反向提问。化学遗传学里两种方向都有，看到化合物的名称还不够。",
    boundary: "只按每页明确写出的已知条件和待答问题分类。题中没有给出研究结论，不能据此认定因果关系。",
    task: "固定第一页，切换第二页的已知条件。两页在哪些情况下可以归到同一类？",
    refs: { slides: [3, 9, 10, 11, 12], zh: [417, 420], en: [464, 465] },
    axes: [
      choose(
        "第一页已知",
        genetics.map((p) => p.known),
      ),
      choose(
        "第二页已知",
        chemical.map((p) => p.known),
        1,
      ),
    ],
    solve: ([i, j]) => {
      const first = genetics[i],
        second = chemical[j];
      const result = `第一页是${directions[i]}提问，第二页是${directions[j]}提问，两页方向${i === j ? "相同" : "相反"}。`;
      const why =
        `第一页从${i ? "基因版本" : "叶缘表型"}出发，第二页从${j ? "已知靶标" : "花瓣表型"}出发。` + result;
      const proof = table(
        "按起点和问题归类",
        ["已知", "追问", "方向"],
        [
          ["一", [i ? "基因" : "表型", i ? "表型" : "基因", directions[i] + "*"]],
          ["二", [j ? "靶标" : "表型", j ? "表型" : "靶标", directions[j] + "*"]],
        ],
      );
      return {
        prompt: `两页虚构档案各记一个问题。第一页是遗传学问题，${first.question}。第二页是化学遗传学问题，${second.question}。按正向和反向归类，两页能放在同一类吗？`,
        figure: table(
          "两页各给了什么",
          ["已知", "待答"],
          [
            ["一", [first.known, first.ask]],
            ["二", [second.known, second.ask]],
          ],
        ),
        check: { ask: "两页的提问方向怎样？", options: ["相同", "相反"], answer: i === j ? 0 : 1, why },
        steps: [
          i
            ? "第一页已区分了基因甲的两个版本，叶缘形态仍待比较。从基因问到表型，属于反向提问。"
            : "第一页先给出锯齿状叶缘。这是可观察的表型，相关基因仍待查明，属于正向提问。",
          j
            ? "第二页已指明靶标为蛋白乙，未知的是花瓣表型。从已知靶标问到表型，属于反向提问。"
            : "第二页先给出花瓣色环。知道是哪种化合物，仍未必知道它的靶标。从表型追问靶标，属于正向提问。",
          result + "两页讨论的性状不同，归类时看的是哪一端已知、哪一端待答。",
        ],
        stepFigures: [
          path(
            "第一页的提问",
            [
              ["已知", first.known],
              ["追问", first.ask],
              ["方向", directions[i]],
            ],
            [2],
          ),
          path(
            "第二页的提问",
            [
              ["已知", second.known],
              ["追问", second.ask],
              ["方向", directions[j]],
            ],
            [2],
          ),
          table(
            "把两页的起点放在一起",
            ["起点", "待答"],
            [
              ["一", [i ? "基因*" : "表型*", first.ask]],
              ["二", [j ? "靶标*" : "表型*", second.ask]],
            ],
          ),
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C18-U01/x-group-pairs",
    title: "互补组大小与同组概率",
    intro:
      "一对记录由两个不同的编号组成。一个组有 n 条记录，从中任选两条就有 n(n − 1)/2 种选法。把四组各自的选法数相加，再除以从全部记录中任选两条的选法数，就得到同组概率。",
    boundary:
      "分组已给定，每条记录只属于一个组。所有记录混在一起等概率抽取，抽后不放回。一个组若只有一条记录，这条记录也有机会被抽到，但配不成同组的一对。",
    task: "甲乙两组合计 10 条，丙丁两组也合计 10 条。固定丙丁两组，比较甲乙均分和相差悬殊时的同组概率。",
    metric: "抽到同组记录的概率",
    refs: { slides: [7, 8], zh: [419], en: [88, 351] },
    formula: String.raw`P(\text{同组})=\frac{\sum_{i=1}^{4}\binom{n_i}{2}}{\binom{N}{2}},\quad N=\sum_{i=1}^{4}n_i`,
    axes: [range("甲组（甲乙共 10 条）", 1, 9, 1, 7, "条"), range("丙组（丙丁共 10 条）", 1, 9, 1, 6, "条")],
    solve: ([a, c]) => {
      const sizes = [a, 10 - a, c, 10 - c];
      const total = sizes.reduce((s, n) => s + n, 0),
        all = pairCount(total);
      const counts = sizes.map(pairCount),
        same = counts.reduce((s, n) => s + n, 0);
      const firstTwo = counts[0] + counts[1],
        even = 2 * pairCount(5);
      const answer = (100 * same) / all;
      const withReplacement = (100 * sizes.reduce((s, n) => s + n * n, 0)) / total ** 2;
      const rows = [0, 1, 2, 3];
      const proof = table(
        "核对所有无序对",
        ["配对数", "占比"],
        [
          ["同组", [same, answer.toFixed(2) + "%*"]],
          ["异组", [all - same, (100 - answer).toFixed(2) + "%"]],
          ["合计", [all, "100%"]],
        ],
      );
      return {
        prompt: `虚构的纸面记录已分为甲、乙、丙、丁四个互补组，依次有 ${sizes.join("、")} 条。每条记录有唯一编号且只属一组。把全部记录混在一起，随机抽两条，不放回。每次抽取时，剩下的每条记录被抽中的机会相同。两条同组的概率为百分之几？填百分号前的数，保留两位小数。`,
        figure: givenParts(
          "四个互补组的记录数",
          "条",
          groupNames.map((name, k) => [name, sizes[k]]),
        ),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "把两条记录的编号写在一起。交换位置仍是同一对，分子和分母都按这个规则计数。",
        guide: [
          amount(
            "不计先后，从全部记录中任选两条，能选出多少对不同的记录？",
            all,
            "对",
            rows,
            "先数有先后的抽法，再看看每一对被计了几次。",
            `共 ${total} 条，首条和次条有 ${total} × ${total - 1} 种抽法。每对计了两次，故有 ${all} 对。`,
          ),
          amount(
            "从同一个组中任选两条，四组合起来有多少对不同的记录？",
            same,
            "对",
            rows,
            "每组都用本组条数计算。来自不同组的记录不能组成同组的一对。",
            `甲、乙、丙、丁四组各自的配对数依次为 ${counts.join("、")}，合计 ${same} 对。`,
          ),
        ],
        steps: [
          `四组合计 ${sizes.join(" + ")} = ${total} 条。每对记录都有两种抽取顺序，各对等可能。一共有 ${total} × ${total - 1} ÷ 2 = ${all} 对。`,
          `在甲组内配对有 ${a} × ${a - 1} ÷ 2 = ${counts[0]} 对。其余各组同理。一对记录不可能同时属于两个组，因此来自同一组的记录对共有 ${counts.join(" + ")} = ${same} 对。`,
          `单看甲乙两组。两组各有 5 条时能在组内选出 10 + 10 = ${even} 对。当前两组有 ${counts[0]} + ${counts[1]} = ${firstTwo} 对，${firstTwo === even ? "恰好是均分的情形" : `比均分时多 ${firstTwo - even} 对`}。总条数不变，全部配对数也不变。`,
          `用同组的配对数除以全部配对数，${same} ÷ ${all} × 100% 约为 ${answer.toFixed(2)}%。其余 ${all - same} 对来自不同组。`,
        ],
        stepFigures: [
          path(
            "每一对只计一次",
            [
              ["首条", total + " 种"],
              ["次条", total - 1 + " 种"],
              ["不计先后", all + " 对"],
            ],
            [2],
          ),
          table(
            "分别数各组的记录对",
            ["条数", "配对数"],
            groupNames.map((name, k) => [name, [sizes[k], counts[k] + "*"]]),
          ),
          bars(
            "甲乙两组的组内配对数",
            "对",
            [
              ["当前分配", firstTwo],
              ["两组均分", even],
            ],
            [0],
          ),
          parts(
            "按两条记录的组别核对",
            "对",
            [
              ["同组", same],
              ["异组", all - same],
            ],
            [0],
          ),
        ],
        proof,
        pitfalls: [
          [withReplacement, "检查是否把同一条记录也和自己配成了一对。抽过的记录不能再抽。"],
          [100 - answer, "检查分子。题目只计两条来自同一个互补组的情形。"],
        ],
      };
    },
  }),
  reason({
    key: "C18-U02/x-trait-evidence",
    title: "花色和瓣形能给出什么线索",
    intro:
      "一个基因影响多种性状，称为一因多效。两个基因的功能有重叠，一个能弥补另一个的部分作用，这叫功能冗余。读图册时，既要看花色和瓣形有几项不同，也要看这些差异对应几个基因。",
    boundary:
      "只比较同一环境下的已有记录。相同的表现可能有不同的成因，本题只判断线索。未见差异只限本页的花色和瓣形，不能据此说基因没有功能。",
    task: "固定一条评语，换一页环境记录。尤其留意两项性状的差异是否出现在同一行，以及这一行有几个基因的版本不同。",
    refs: { slides: [13, 18], zh: [420], en: [464, 465] },
    axes: [
      choose(
        "图册中的环境",
        pages.map((p) => p.site),
      ),
      choose("核对的评语", claims),
    ],
    solve: ([site, claim]) => {
      const { site: place, traits, observation } = pages[site];
      const changes = traits.map((value) => [value[0] !== "白", value[1] !== "圆"]);
      const [a, b, both] = changes.map((row) => row.filter(Boolean).length);
      const clues = [a === 0 && b === 0 && both > 0, a === 2 || b === 2, a + b + both === 0];
      const matches = clues[claim];
      const result = `${place}页${matches ? "符合" : "不符合"}“${claims[claim]}”这条评语。`;
      const criterion = `要采用这条评语，须满足“${criteria[claim]}”。`;
      const proof = table(
        "这页支持哪些说法",
        ["冗余线索", "多效线索", "未见差异"],
        [[place, clues.map((yes, k) => (yes ? "是" : "否") + (k === claim ? "*" : ""))]],
      );
      return {
        prompt: `虚构花卉图册的${place}页以白花、圆瓣为参照。参照下方三行列出版本与参照不同的基因，其他遗传背景和环境相同。两项性状均有完整记录。本题把“${criteria[claim]}”作为判断依据。只看本页，“${claims[claim]}”这条评语是否成立？`,
        figure: table(
          place + "页的性状记录",
          ["花色", "瓣形"],
          [["参照", ["白", "圆"]], ...traits.map((v, k): [string, string[]] => [versions[k], [v[0], v[1]]])],
        ),
        check: {
          ask: "这条评语符合记录吗？",
          options: ["符合", "不符合"],
          answer: matches ? 0 : 1,
          why: criterion + observation,
        },
        steps: [
          `先看只有一个基因的版本不同的两行。逐项对照白色和圆形，“仅甲”一行有 ${a} 项差异，“仅乙”一行有 ${b} 项。不要把两行的差异加在一起归给一个基因。`,
          `“甲和乙”一行有 ${both} 项性状与参照不同。${observation}`,
          criterion + result + "这页的观察不能直接推广到其他环境。",
        ],
        stepFigures: [
          table(
            "只有一个基因的版本不同",
            ["花色", "瓣形", "差异数"],
            [
              ["参照", ["白", "圆", "0 项"]],
              ["仅甲", [traits[0][0], traits[0][1], a + " 项*"]],
              ["仅乙", [traits[1][0], traits[1][1], b + " 项*"]],
            ],
          ),
          table(
            "逐项与参照比",
            ["花色", "瓣形"],
            changes.map((row, k) => [versions[k], row.map((different) => (different ? "不同*" : "相同"))]),
          ),
          bars(
            "各行与参照不同的性状数",
            "项",
            [
              ["仅甲", a],
              ["仅乙", b],
              ["甲和乙", both],
            ],
            claim === 1 ? [0, 1] : [0, 1, 2],
          ),
        ],
        proof,
        result: result + observation,
      };
    },
  }),
  numeric({
    key: "C18-U02/x-exclusive-marks",
    title: "只在一份表中标出的编号",
    intro:
      "两份表按同一套编号记录性状差异。两表都标的编号构成交集，至少一表标的编号构成并集。从并集里去掉交集，剩下的编号就只在其中一份表里有标记。",
    boundary:
      "每个编号在每份表中各出现一次，记录完整。标记仅表示与该环境的参照有可见差异。两表都标了同一编号，也不能推出两种环境下的花色相同。",
    task: "固定两表各自的标记数，让两表都标出的编号多一个。至少一表标出的编号和仅一表标出的编号各减少多少？",
    metric: "仅在一表中有标记的编号数",
    refs: { slides: [18], zh: [420], en: [464, 465] },
    formula: String.raw`|A\setminus B|+|B\setminus A|=|A\cup B|-|A\cap B|`,
    axes: [
      range("甲表标记", 6, 12, 2, 10, "个"),
      range("乙表标记", 6, 12, 2, 8, "个"),
      range("两表都标出的编号", 0, 6, 1, 3, "个"),
    ],
    solve: ([a, b, common]) => {
      const total = 24,
        union = a + b - common,
        neither = total - union;
      const onlyA = a - common,
        onlyB = b - common,
        answer = union - common;
      const proof = table(
        "按编号核对两表（个）",
        ["乙标", "乙未标", "合计"],
        [
          ["甲标", [common, onlyA + "*", a]],
          ["甲未标", [onlyB + "*", neither, total - a]],
          ["合计", [b, total - b, total]],
        ],
      );
      return {
        prompt: `两份虚构的花色记录表分属甲、乙两种环境。每表都有相同的 ${total} 个编号，各出现一次，无缺项。花色与所在环境的参照不同就给该编号做标记。甲表标了 ${a} 个，乙表标了 ${b} 个，${common ? `其中有 ${common} 个编号两表都标了` : "两表没有共同标出的编号"}。恰好在一份表里有标记的编号有多少个？填整数。`,
        figure: pairs("两份表的编号数（个）", [
          ["每表总数", total],
          ["甲表标记", a],
          ["乙表标记", b],
          ["两表都标", common],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先把两份名单合起来，同号只留一次。再想想其中哪些编号还不符合“只在一份表里有标记”。",
        guide: [
          decide(
            "若一个编号两表都标，直接相加时它被计了几次？",
            ["一次", "两次"],
            1,
            [1, 2, 3],
            "同一编号在甲表和乙表中各占一行。",
            "两表各计一次。求至少标过一次的编号数，只需去掉重复的一次。",
          ),
          !common
            ? decide(
                "两表都标的编号数为零。哪些编号恰好只被标过一次？",
                ["两表所有标过的编号", "两表都没有标的编号"],
                0,
                [1, 2, 3],
                "先看两边是否可能重复计同一个编号。",
                "没有同号重叠，标过一次的两组互不相交。",
              )
            : amount(
                "至少在一表中有标记的编号有多少个？",
                union,
                "个",
                [1, 2, 3],
                "重叠部分要在并集中保留一次。",
                `有 ${common} 个编号两表都标了，去重后有 ${a} + ${b} − ${common} = ${union} 个。`,
              ),
        ],
        steps: [
          `至少一表有标记的编号构成并集。两表都标的编号只计一次，因此有 ${a} + ${b} − ${common} = ${union} 个。两表都未标的有 ${total} − ${union} = ${neither} 个。`,
          `把两表各自的标记分开看。从甲表的标记中去掉两表都标的部分，只在甲表标的有 ${a} − ${common} = ${onlyA} 个。同理，只在乙表标的有 ${b} − ${common} = ${onlyB} 个。`,
          `两个差集没有共同编号，可以直接相加，${onlyA} + ${onlyB} = ${answer} 个。也可以从并集去掉交集复核，${union} − ${common} = ${answer} 个。两表各自的标记数固定时，重叠每多一个，两边独有的编号就各少一个。`,
        ],
        stepFigures: [
          parts(
            "先把同号合并",
            "个",
            [
              ["至少一表标", union],
              ["两表未标", neither],
            ],
            [0],
          ),
          table(
            "各自去掉共有标记（个）",
            ["标记", "共有", "独有"],
            [
              ["甲表", [a, common, onlyA + "*"]],
              ["乙表", [b, common, onlyB + "*"]],
            ],
          ),
          parts(
            "四类编号各计一次",
            "个",
            [
              ["仅甲标", onlyA],
              ["仅乙标", onlyB],
              ["两表都标", common],
              ["两表未标", neither],
            ],
            [0, 1],
          ),
        ],
        proof,
        pitfalls: common
          ? [
              [a + b, "直接相加时，两表都标的编号被算了两次。这些编号不属于任何一张表独有的部分。"],
              [union, "并集里还保留着两表都标的编号。再核对一次题目中的“只在一份表里”。"],
            ]
          : [[Math.abs(a - b), "两表没有共有标记，不能用两边标记数之差代替两边独有数之和。"]],
      };
    },
  }),
];
