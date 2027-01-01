import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars as givenBars, pairs } from "./variant-kit.ts";
import { parts, path, table, tracks } from "./frame-kit.ts";
import { amount } from "./guide.ts";

const labelOrders = ["圆方圆", "圆圆方", "圆方方"];

export const traitsCases: Topic[] = [
  numeric({
    key: "C08-U01/x-dna-states",
    title: "从两份统计表拆分 2C 细胞",
    intro:
      "复制前，单倍体和二倍体每个核的 DNA 量分别为 1C 和 2C。复制完成后含量加倍，染色体组数不变。两种状态都可能落在 2C 这一栏。",
    boundary:
      "本题限定同一物种的单倍体和二倍体各占一半。每个细胞只有一个核，处于复制前或复制完成尚未分裂的阶段。N 是细胞总数，下标 1、2、4 指核 DNA 含量。D₂ 是 2C 中未复制的二倍体细胞数。",
    task: "保持 2C 总数不变，对调 1C 和 4C 的细胞数。2C 中的两类细胞数会怎样变化？",
    metric: "2C 中未复制的二倍体细胞数",
    refs: { slides: [10, 11], en: [44, 46, 60] },
    axes: [
      range("1C 细胞", 2, 12, 2, 6, "个"),
      range("2C 细胞", 10, 20, 2, 14, "个"),
      range("4C 细胞", 2, 12, 2, 10, "个"),
    ],
    formula: String.raw`D_2=N_2-(N/2-N_1)=N/2-N_4`,
    solve: ([one, two, four]) => {
      const total = one + two + four;
      const half = total / 2;
      const copied = half - one;
      const answer = two - copied;
      const proof = table(
        "按核 DNA 量与倍性核对细胞数",
        ["单倍体", "二倍体", "合计"],
        [
          ["1C", [one, 0, one]],
          ["2C", [copied, answer + "*", two]],
          ["4C", [0, four, four]],
          ["合计", [half, half, total]],
        ],
      );
      const pitfalls: [number, string][] = [
        [half, "二倍体总数还包括已经复制的细胞。看看它们在哪一栏。"],
        [half - four / 2, "4C 一栏给的是细胞数。复制改变了每个核的 DNA 量，一个细胞仍计一次。"],
      ];
      if (one !== four)
        pitfalls.push([two / 2, "两种倍性在整批中各占一半。先核对 1C 和 4C 的细胞数，再判断 2C 能否平分。"]);
      return {
        prompt: `假设同一物种的一批细胞中，单倍体和二倍体各占一半。每个细胞只有一个核，均在复制前或复制完成后、分裂前。单倍体复制前为 1C。按核 DNA 量统计，1C、2C、4C 各有 ${one}、${two}、${four} 个细胞。2C 中有多少个未复制的二倍体细胞？`,
        figure: givenBars("按每个核的 DNA 量分组", "个", [
          ["1C", one],
          ["2C", two],
          ["4C", four],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "哪两栏只对应一种倍性？对照各自的总数，找出还没归类的细胞。",
        guide: [
          amount(
            "整批中有多少个单倍体细胞？",
            half,
            "个",
            [0, 1, 2],
            "先合并三栏，再按倍性分成等大的两组。",
            `三栏共 ${total} 个细胞。按倍性平分，单倍体有 ${total} ÷ 2 = ${half} 个。`,
          ),
          amount(
            "单倍体中有多少个已完成复制？",
            copied,
            "个",
            [0, 1, 2],
            "从单倍体总数中扣去复制前的那一栏。",
            `1C 的 ${one} 个都是未复制的单倍体。余下 ${half} − ${one} = ${copied} 个单倍体落在 2C 栏。`,
          ),
        ],
        steps: [
          `复制使核 DNA 量加倍。1C 的 ${one} 个只能是未复制的单倍体，4C 的 ${four} 个只能是已复制的二倍体。2C 有两个可能的来源。`,
          `用 N₁、N₂、N₄ 表示三栏细胞数。总数 N = ${one} + ${two} + ${four} = ${total}，所以单倍体和二倍体各有 ${half} 个。`,
          `单倍体中已有 ${one} 个记在 1C 栏。其余 ${half} − ${one} = ${copied} 个已完成复制，计入 2C。`,
          `2C 中未复制的二倍体有 D₂ = ${two} − ${copied} = ${answer} 个。从二倍体总数中扣去 4C 的 ${four} 个，也得到 ${half} − ${four} = ${answer} 个。`,
        ],
        stepFigures: [
          table(
            "两种状态都可能是 2C",
            ["复制前", "复制后"],
            [
              ["单倍体", ["1C", "2C*"]],
              ["二倍体", ["2C*", "4C"]],
            ],
          ),
          parts("全体按倍性平分", "个", [
            ["单倍体", half],
            ["二倍体", half],
          ]),
          parts(
            "只看单倍体",
            "个",
            [
              ["1C 复制前", one],
              ["2C 复制后", copied],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C08-U05/x-folded-distance",
    title: "从首尾直线距离反推纸带第一段长度",
    intro:
      "纸带折回后，两个编号在方格图上可以靠得很近，沿纸带数过的间隔却没有减少。已知两个端点的编号和位置，能推回第一段有多长吗？",
    boundary:
      "纸带在方格线上向右、向下、向左各走一段，终点在起点正下方。首尾编号分别为 i、j，每走一格编号加一，沿链长为 L。两段水平线各长 x，竖直段长 d 正好等于首尾直线距离。",
    task: "从 1 号到 10 号，先让首尾相距 1 格，再改为 3 格。比较第一处转弯的编号和全程步数。",
    metric: "向右走的步数",
    refs: { slides: [61, 64, 65, 66], zh: [342], en: [229, 231] },
    axes: [
      range("起点编号", 1, 3, 2, 1),
      range("终点编号", 10, 14, 2, 10),
      range("首尾直线距离", 1, 5, 2, 1, "格"),
    ],
    formula: String.raw`L=j-i,\qquad 2x+d=L`,
    solve: ([first, last, down]) => {
      const length = last - first;
      const horizontal = length - down;
      const answer = horizontal / 2;
      const bend = first + answer;
      const proof = tracks(
        down === 1 ? "按编号走，两端在同一列" : "按编号沿纸带走，圆点是空位",
        Array.from({ length: down + 1 }, (_, y): [string, string[]] => [
          `第${y + 1}行`,
          Array.from({ length: answer + 1 }, (_, x) => {
            if (y === 0) return String(first + x) + (x === 0 ? "*" : "");
            if (y === down) return String(last - x) + (x === 0 ? "*" : "");
            return x === answer ? String(bend + y) : "·";
          }),
        ]),
      );
      return {
        prompt: `方格纸上的纸带从 ${first} 号出发，向右、向下、向左各走一段，到达 ${last} 号。每跨一格算一步，编号加一。终点在起点正下方，直线相距 ${down} 格。第一次转弯前向右走了多少步？`,
        figure: pairs("同一列上的两个端点", [
          ["起点", first + " 号"],
          ["终点", last + " 号"],
          ["直线距离", down + " 格"],
        ]),
        answer,
        unit: "步",
        tolerance: 0,
        hint: "从编号看沿纸带一共走了几步。再看哪两段的水平位移正好抵消。",
        guide: [
          amount(
            "沿纸带从起点到终点一共走了多少步？",
            length,
            "步",
            [0, 1],
            "相邻两个编号只隔一步。",
            `从 ${first} 号到 ${last} 号有 ${length + 1} 个标记，相邻标记之间共有 ${length} 个间隔。`,
          ),
          amount(
            "向右和向左合起来走了多少步？",
            horizontal,
            "步",
            [0, 1, 2],
            "首尾在同一列，哪一段贡献了全部的高度差？",
            `只向下走过一段，共 ${down} 步。从全程扣去这段，水平方向共走 ${length} − ${down} = ${horizontal} 步。`,
          ),
        ],
        steps: [
          `起点编号 i 为 ${first}，终点编号 j 为 ${last}。沿纸带数的是间隔，全程 L = ${last} − ${first} = ${length} 步。`,
          `终点在起点正下方，直线距离 d 对应向下的 ${down} 步。两段水平路程共 ${length} − ${down} = ${horizontal} 步。`,
          `回到起点这一列，向左和向右就要走同样多的步数。所以向右走了 x = ${horizontal} ÷ 2 = ${answer} 步。`,
          `沿编号从 ${first} 号走到 ${bend} 号向下转，在 ${bend + down} 号向左转，最后到 ${last} 号。全程 ${answer} + ${down} + ${answer} = ${length} 步，首尾只相距 ${down} 格。`,
        ],
        stepFigures: [
          path(
            "用两端编号数间隔",
            [
              ["起点", first + " 号"],
              ["终点", last + " 号"],
              ["沿纸带", length + " 步"],
            ],
            [2],
          ),
          parts(
            "从全程中扣去竖段",
            "步",
            [
              ["竖段", down],
              ["两段水平", horizontal],
            ],
            [1],
          ),
          path(
            "两段水平路程相等",
            [
              ["向右", answer + " 步"],
              ["向下", down + " 步"],
              ["向左", answer + " 步"],
            ],
            [0, 2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [length, "编号差给出的是全程，还包括向下和折回的两段。"],
          [horizontal, "扣除竖段后还剩去程和回程。首尾在同一列，这两段应当怎样分？"],
          [(horizontal + 1) / 2, "如果把首尾两个标记都计入，标记数会比实际步数多一。"],
        ],
      };
    },
  }),
  reason({
    key: "C09-U03/x-unit-count",
    title: "起止记录有缺口，肽链有几种",
    intro:
      "一条转录本可以有多个独立的翻译单位。不同单位也可能对应同一种初译肽链。要判断种数，得看哪些标签一定会出现。",
    boundary:
      "纸卡列全了候选段，段与段不能拼接。起止齐全的一段算一个翻译单位，标签标明该单位对应的初译肽链种类。同标签算同种，异标签算异种。问号只表示缺记，不能凭标签推断该段完整。",
    task: "让乙的起点缺记。只改标签排列，找出一种仍能确定肽链种数的情况和一种无法确定的情况。",
    refs: { slides: [17, 18, 21, 22], en: [499] },
    axes: [
      choose("起止记录", ["全可见", "乙起点不详", "丙终点不详", "两处缺记"], 1),
      choose("甲乙丙的标签", labelOrders),
    ],
    solve: ([mode, pattern]) => {
      const tags = labelOrders[pattern].split("");
      const missingStart = mode === 1 || mode === 3;
      const missingEnd = mode === 2 || mode === 3;
      const status = ["三段的起止标记都齐全", "仅乙的起点缺记", "仅丙的终点缺记", "乙的起点和丙的终点均缺记"][
        mode
      ];
      const names = ["甲", "乙", "丙"];
      const confirmed = [true, !missingStart, !missingEnd];
      const sureNames = names.filter((_, i) => confirmed[i]);
      const unknown = names.filter((_, i) => !confirmed[i]);
      const sureTags = tags.filter((_, i) => confirmed[i]);
      const square = names.filter((_, i) => tags[i] === "方");
      const kinds = new Set(sureTags).size;
      const enough = kinds === 2;
      const why = enough
        ? `已确认的${sureNames.join("、")}中，圆、方都已出现。两张卡上没有第三种标签。`
        : `已确认的段只有圆标。若缺记的段都不完整，只有一种肽链。若它们都完整，方标也会出现，就有两种。`;
      const proof = table(
        "把三种计数分开",
        ["最少", "最多"],
        [
          ["转录本种数", [2, 2]],
          ["翻译单位数", [sureNames.length, 3]],
          ["肽链种数", [kinds + "*", "2*"]],
        ],
      );
      return {
        prompt: `A、B 两张纸卡代表两种转录本。全部候选段彼此独立，甲、乙在 A 卡，丙在 B 卡。${status}。${mode ? "每个问号处都可能有标记，也可能没有。" : ""}甲、乙、丙的标签依次为${tags.join("、")}。只计起止齐全的段，每段算一个翻译单位。初译肽链按标签分种，同标同种，异标异种。`,
        figure: table(
          mode ? "问号表示该处记录缺失" : "两张卡的起止记录和标签",
          ["卡", "起点", "终点", "标签"],
          [
            ["甲", ["A", "有", "有", tags[0]]],
            ["乙", ["A", missingStart ? "?" : "有", "有", tags[1]]],
            ["丙", ["B", "有", missingEnd ? "?" : "有", tags[2]]],
          ],
        ),
        check: {
          ask: "凭这些记录，能断言两张卡合计恰有两种初译肽链吗？",
          options: ["能确定恰有两种", "一种或两种都可能"],
          answer: enough ? 0 : 1,
          why,
        },
        steps: [
          "按卡号数转录本。甲和乙在同一张卡上，丙在另一张卡上。三个候选段只涉及两种转录本。",
          `逐段核对起止标记。${sureNames.join("、")}起止齐全，能确认 ${sureNames.length} 个翻译单位。${unknown.length ? unknown.join("、") + "的记录有缺口，不能直接判为完整或不完整。" : "三段都能单独计数。"}`,
          `只看已确认的段，标签依次为${sureTags.join("、")}，去重后有 ${kinds} 种。${unknown.length ? "再假设缺记的段都完整，三段合计有圆、方两种。" : "其中一个标签重复出现，只计一次。"}`,
          enough
            ? unknown.length
              ? `${unknown[0]}即使完整，也只会多一个翻译单位，标签仍是已有的${tags[names.indexOf(unknown[0])]}标。肽链种数仍为两种。`
              : "三个翻译单位中有两个对应同一种肽链。转录本和肽链恰好都是两种，计数依据却不同。"
            : `方标只在${square.join("、")}。若方标段都不完整，就只有圆标。只要${square[0]}完整，就有两种。两种解释都符合纸卡记录。`,
        ],
        stepFigures: [
          tracks("同一行属于同一种转录本", [
            ["A 卡", ["甲", "乙"]],
            ["B 卡", ["丙", "—"]],
          ]),
          table(
            "只确认起止齐全的段",
            ["起点", "终点", "单位"],
            [
              ["甲", ["有", "有", "确认*"]],
              ["乙", [missingStart ? "?" : "有", "有", missingStart ? "待定" : "确认*"]],
              ["丙", ["有", missingEnd ? "?" : "有", missingEnd ? "待定" : "确认*"]],
            ],
          ),
          table(
            "只数不同的标签",
            ["单位数", "标签", "种数"],
            unknown.length
              ? [
                  ["只计确认段", [sureTags.length, sureTags.join(""), kinds + "*"]],
                  ["全部计入", [3, tags.join(""), "2*"]],
                ]
              : [["全部完整", [3, tags.join(""), "2*"]]],
          ),
          proof,
        ],
        proof,
        result: enough
          ? unknown.length
            ? "翻译单位数还未定，但两种初译肽链都有完整区段支持。"
            : "两种转录本共有三个翻译单位，对应两种初译肽链。"
          : "现有记录只保证圆标这一种，方标是否计入还无法确定。",
      };
    },
  }),
];
