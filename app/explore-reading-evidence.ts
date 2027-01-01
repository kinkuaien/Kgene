import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { parts, table, tracks, tree } from "./frame-kit.ts";
import { amount } from "./guide.ts";
import { seq } from "../labs/math.ts";

// 页码对应正文原理，卡片、纸带和数量均为自拟。
export const evidenceCases: Topic[] = [
  numeric({
    key: "C07-U01/x-tag-dosage",
    title: "每格都有 A，带 A 的卡占多少",
    intro:
      "甲格有一张 A 卡，乙格有两张。每格还有不带 A 的附卡。记甲、乙两类的格数分别为 m、n，每格有 k 张附卡。要算整本图册的占比，先把各格的纸卡数加起来。",
    boundary:
      "每张 A 卡有一份 A，附卡没有 A。每张卡都计一次，即使格数相同，两类的卡片总数也可能不同。书页只作背景，图册数据为自拟。",
    task: "固定乙格数，增加每格的附卡。再固定附卡数，将两个甲格换成乙格。哪种变化会增加 A 的总份数？",
    refs: { slides: [2, 3, 4, 5, 6, 9, 10, 11, 12], zh: [188] },
    formula: String.raw`p=\frac{m+2n}{m+2n+k(m+n)}\times 100\%`,
    axes: [range("20 格中的乙格", 3, 17, 2, 9, "格"), range("每格的附卡", 1, 3, 1, 2, "张")],
    metric: "带 A 的卡片占比",
    solve: ([doubles, k]) => {
      const singles = 20 - doubles;
      const marked = singles + 2 * doubles,
        extra = 20 * k,
        total = marked + extra;
      const answer = (100 * marked) / total;
      const shown = answer.toFixed(2);
      const proof = table(
        "同一批纸卡，逐类核对",
        ["A 卡", "附卡", "全部"],
        [
          ["甲格", [singles, singles * k, singles * (1 + k)]],
          ["乙格", [2 * doubles, doubles * k, doubles * (2 + k)]],
          ["合计", [marked + "*", extra, total + "*"]],
          ["占比", [shown + "%*", "—", "100%"]],
        ],
      );
      return {
        prompt: `一本图册有 20 格，其中 ${doubles} 格为乙格，其余为甲格。每个甲格有 1 张 A 卡，每个乙格有 2 张 A 卡。每格另有 ${k} 张不带 A 的附卡，没有其他卡。全部纸卡中，带 A 的卡占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("按格记录的纸卡清单", [
          ["总格数", "20 格"],
          ["乙格", `${doubles} 格，各 2 张 A 卡`],
          ["其余甲格", "各 1 张 A 卡"],
          ["每格另有", `${k} 张附卡`],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先按甲、乙两类分别数 A 卡，再把每格的附卡计入总卡数。",
        guide: [
          amount(
            "图册中共有多少张 A 卡？",
            marked,
            "张",
            [0, 1, 2],
            "先给每格计一张，再检查哪些格还少计了一张。",
            `每格至少一张，${doubles} 个乙格各多一张，共 20 + ${doubles} = ${marked} 张。`,
          ),
          amount(
            "两类格中的附卡合起来有多少张？",
            extra,
            "张",
            [0, 3],
            "附卡按格计数。一个乙格里有两张 A 卡，也只算一个格子。",
            `两类都是每格 ${k} 张附卡，共 20 × ${k} = ${extra} 张。`,
          ),
        ],
        steps: [
          `甲格有 20 − ${doubles} = ${singles} 格。两类分别贡献 ${singles} 张和 ${doubles} × 2 = ${2 * doubles} 张 A 卡，合计 ${marked} 张。`,
          `附卡共 20 × ${k} = ${extra} 张。它们不带 A，但也属于所问的全部纸卡，分母为 ${marked} + ${extra} = ${total}。`,
          `带 A 的卡占 ${marked}/${total}${(marked * 10000) % total === 0 ? " = " : " ≈ "}${shown}%。每格都有 A，只能说明按格统计会得到 100%。`,
        ],
        stepFigures: [
          table(
            "甲、乙两类分别清点 A 卡",
            ["格数", "每格", "A 卡数"],
            [
              ["甲", [singles, 1, singles]],
              ["乙", [doubles, 2, 2 * doubles + "*"]],
              ["合计", [20, "—", marked + "*"]],
            ],
          ),
          parts(
            "附卡也要进分母",
            "张",
            [
              ["A 卡", marked],
              ["附卡", extra],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [100, "每格都能找到 A，但问的是所有卡片中带 A 的占比。附卡也在分母中。"],
          [(100 * extra) / total, "这个比例数的是不带 A 的附卡。检查分子用的是哪一类卡。"],
          [
            50 * (1 / (1 + k) + 2 / (2 + k)),
            "直接平均两类的百分比，给了两类相同的权重。合并时应按各类的纸卡总数加权。",
          ],
        ],
      };
    },
  }),

  reason({
    key: "C07-U02/x-mark-history",
    title: "两条末端记录能锁定星标的来路吗",
    intro:
      "一张纸卡上的星标可能从这里开始，也可能沿用了上层卡的标记。另一张末端卡片的记录能排除一部分来路，关键要看两张卡从哪里分支。",
    boundary:
      "只读虚构的家谱卡。图中恰有一张卡最先带星，沿它向下的所有分支都有星，其他卡均无星。问号表示没有记录，不能当作无星。",
    task: "甲一有星。分别看甲二有星和乙一有星两种情况。哪种记录能锁定起点？",
    refs: { slides: [33, 34, 35, 36, 37, 38], zh: [95], en: [193] },
    axes: [choose("另一张有记录的卡", ["甲二", "乙一"]), choose("该卡的记录", ["有星", "无星"])],
    solve: ([branch, state]) => {
      const other = branch ? "乙一" : "甲二",
        parent = branch ? "乙" : "甲";
      const present = state === 0;
      const status = (yes: boolean) => (yes ? "有星" : "无星");
      const observed = status(present);
      const origins = ["总卡", "甲", "甲一"];
      const predicted = [true, branch === 0, false];
      const possible = origins.filter((_, i) => predicted[i] === present);
      const unique = possible.length === 1;
      const paths = possible.map((name) => origins.slice(origins.indexOf(name)).join(" → "));
      const middle = branch ? "乙一在另一支，若从甲开始，乙一无星。" : "甲二也在甲支，若从甲开始，甲二有星。";
      const why = `${other}${observed}，符合记录的起点${unique ? "只有" : "有"}${possible.join("和")}。${middle}`;
      const result = unique
        ? possible[0] === "甲一"
          ? "星标首次出现在甲一，图中没有更早的带星卡。"
          : "只有一条来路，星标从总卡经甲到甲一。"
        : `从${possible[0]}或${possible[1]}开始都符合这两条记录，来路还不能确定。`;
      const proof = table(
        "每行是一种可能，首表示首次带星",
        ["总卡", "甲", "甲一"],
        possible.map((name): [string, string[]] => {
          const start = origins.indexOf(name);
          return [name + "起", origins.map((_, i) => (i < start ? "无" : i === start ? "首*" : "沿用"))];
        }),
      );
      return {
        prompt: `纸卡家谱中，总卡下分甲、乙两支，甲下有甲一、甲二，乙下有乙一、乙二。只有一张卡首次带星，从这张卡往下的各支都带星，其余卡无星。已知甲一有星，${other}${observed}，其他卡未记录。能否唯一确定甲一的星标最早出现在哪张卡上？`,
        figure: tree("末端记录，问号表示未知", "总卡", [
          ["甲", "甲一", "有星"],
          ["甲", "甲二", branch ? "?" : observed],
          ["乙", "乙一", branch ? observed : "?"],
          ["乙", "乙二", "?"],
        ]),
        check: {
          ask: "甲一的星标来路能确定到唯一的起点吗？",
          options: ["能确定唯一的起点", "仍有不止一个起点可选"],
          answer: unique ? 0 : 1,
          why,
        },
        steps: [
          `沿甲一向上看，星标只能先出现在甲一、甲或总卡。再看${other}，它的上一级是${parent}。`,
          `若从总卡开始，${other}一定有星。若从甲一开始，${other}一定无星。${middle}`,
          unique
            ? `与“${other}${observed}”相符的起点只有${possible[0]}。${possible[0] === "甲一" ? "星标就在甲一上首次出现，没有经过上层连线。" : "完整来路是总卡 → 甲 → 甲一。"}`
            : `与“${other}${observed}”相符的来路有两种，分别是“${paths.join("”和“")}”。其余卡未记录，不能排除其中任何一种。`,
        ],
        stepFigures: [
          tracks("沿两张末端卡片回看上层分支", [
            ["甲一", ["总卡", "甲*", "甲一"]],
            [other, ["总卡", parent + "*", other]],
          ]),
          table(
            `分别假设起点，核对${other}的状态`,
            ["甲一预测", other + "预测", other + "实记"],
            origins.map((name, i): [string, string[]] => [
              name + "起",
              ["有星", status(predicted[i]), observed],
            ]),
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),

  reason({
    key: "C07-U05/x-range-evidence",
    title: "三处记录能落在同一个窄段内吗",
    intro:
      "相邻两格有记录时，可能有好几个窄段都能容下它们。补记一个点后，原来选定的一段也许不再合适。要排除窄段的解释，还得看换个起点能否容下全部记录。",
    boundary:
      "虚构纸带只有 10 格，首尾不相接。所有记录来自同一个固定范围。范围内不要求每格都有记录，范围外不可能出现记录。只比较给出的两种解释。",
    task: "把窄段设为 4 格，先看补记第 3 格，再看补记第 9 格。比较两次记录要跨几格，两端都要算。",
    refs: { slides: [70, 71, 73, 74, 75], zh: [205] },
    axes: [
      range("窄段宽度", 3, 5, 1, 4, "格"),
      choose("补记位置", ["第 1 格", "第 3 格", "第 7 格", "第 9 格"], 1),
    ],
    solve: ([width, index]) => {
      const point = [1, 3, 7, 9][index];
      const hits = [5, 6, point];
      const left = Math.min(5, point),
        right = Math.max(6, point);
      const span = right - left + 1;
      const fits = span <= width;
      const positions = seq(10).map((i) => i + 1);
      const starts = positions.filter((s) => s <= 5 && s + width - 1 >= 6 && s + width - 1 <= 10);
      const inWindow = (s: number, v: number) => s <= v && v < s + width;
      const start = right - width + 1;
      const reasonText = fits
        ? `第 ${start} 至 ${right} 格就是一个可行的窄段，整条纸带也容得下三点。`
        : `即使把窄段右端对准第 ${right} 格，左端也只能到第 ${start} 格，漏掉了第 ${left} 格。`;
      const result = fits
        ? `第 ${start} 至 ${right} 格和全带都能容下三点，范围仍不确定。`
        : `三点至少跨 ${span} 格，宽 ${width} 格的窄段无法容下，只剩全带。`;
      const proof = tracks("窄段右端对齐最右记录，逐列核对", [
        ["编号", positions.map(String)],
        ["记录", positions.map((v) => (hits.includes(v) ? "●*" : "·"))],
        ["窄段", positions.map((v) => (inWindow(start, v) ? "内" : "—"))],
        ["全带", positions.map(() => "内")],
      ]);
      return {
        prompt: `纸带从左到右编号为 1 至 10，首尾不相接。记录都出自同一范围，可能是起点未知的连续 ${width} 格，也可能是整条纸带。范围内可以有空格，范围外不会有记录。原来只见第 5、6 格有记录，另一张卡记下第 ${point} 格。三点合看，窄段的说法还能成立吗？`,
        figure: pairs("两种候选范围与三处记录", [
          ["窄段", `连续 ${width} 格`],
          ["全带", "第 1 至 10 格"],
          ["原记录", "第 5、6 格"],
          ["补记", `第 ${point} 格`],
        ]),
        check: {
          ask: "有没有一个窄段能同时容下三点？",
          options: ["所有窄段都不够", "至少有一段能容下"],
          answer: fits ? 1 : 0,
          why: `最左和最右记录之间连同两端要占 ${span} 格。${reasonText}`,
        },
        steps: [
          `只看第 5、6 格，宽度为 ${width} 格的窄段可以从第 ${starts.join("、")} 格开始，共 ${starts.length} 种位置。不能先把起点固定在一处。`,
          `补记第 ${point} 格后，最左和最右的记录在第 ${left}、${right} 格。两端都计入，至少需要 ${right} − ${left} + 1 = ${span} 格，空着的格子也占位置。`,
          `${reasonText}${fits ? "范围内可以有空格，三点无法把这两种解释分开。" : "再向左移就会漏掉最右记录，向右移也补不上左端。两种解释中只剩全带。"}`,
        ],
        stepFigures: [
          tracks("只看原记录，列出窄段的所有位置", [
            ["编号", positions.map((v) => (v === 5 || v === 6 ? v + "*" : String(v)))],
            ...starts.map((s): [string, string[]] => [
              s + " 起",
              positions.map((v) => (inWindow(s, v) ? "内" : "—")),
            ]),
          ]),
          tracks("两端之间的空格也占宽度", [
            ["编号", positions.map(String)],
            ["三点", positions.map((v) => (hits.includes(v) ? "●" : "·"))],
            ["最短段", positions.map((v) => (v >= left && v <= right ? String(v - left + 1) + "*" : "—"))],
          ]),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
];
