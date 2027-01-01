import { choose, numeric, range, type NumericTopic } from "./explore-kit.ts";
import { pairs, bars as givenBars, tol } from "./variant-kit.ts";
import { bars, parts, path, table, tracks } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const genomeReview: NumericTopic[] = [
  numeric({
    key: "C11-U02/x-pooled-readthrough",
    title: "两份记录的读穿率能直接平均吗？",
    intro:
      "衰减发生在转录起始之后。两份记录的起始次数可能不同。要知道所有已起始的转录中有多少读过前导区，先从各自的读穿率还原次数。",
    boundary:
      "假设两份记录互不重叠，每次起始只计一次，读穿率都以本组起始次数为分母。合并结果只描述这批记录。n₁、n₂ 是两份记录的起始次数，r₁、r₂ 是相应的读穿率。按起始次数加权得到合并读穿率 r。",
    formula: String.raw`r=\frac{n_1r_1+n_2r_2}{n_1+n_2}`,
    task: "固定两组读穿率，把乙组起始次数从 40 调到 120，再调到 200。合并值怎样越过两率的算术平均数？",
    metric: "合并读穿率",
    refs: { slides: [15, 16], zh: [386, 387], en: [497, 498] },
    axes: [
      range("甲组读穿率", 60, 100, 10, 80, "%"),
      range("乙组起始", 40, 200, 40, 80, "次"),
      range("乙组读穿率", 0, 40, 10, 20, "%"),
    ],
    solve: ([p, n, r]) => {
      const a = (120 * p) / 100,
        b = (n * r) / 100;
      const total = 120 + n,
        through = a + b;
      const answer = (100 * through) / total,
        mean = (p + r) / 2;
      const comparison =
        n === 120
          ? "两组起始次数相等，合并值等于"
          : n < 120
            ? "读穿率高的甲组起始次数更多，合并值高于"
            : "读穿率低的乙组起始次数更多，合并值低于";
      const proof = table(
        "比较两种平均的权重",
        ["等权对象", "读穿率"],
        [
          ["直接平均", ["每组", mean + "%"]],
          ["合并记录", ["每次起始", answer.toFixed(2) + "%*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [(100 * b) / total, "分母用了两组的起始次数，分子也要包括甲组的读穿次数。"],
      ];
      if (n !== 120)
        pitfalls.push([mean, "直接平均给两组相同权重。比较两组的起始次数，再给每次起始相同权重。"]);
      return {
        prompt: `两份互不重叠的虚构转录记录中，甲组起始 120 次，读过前导区的占 ${p}%。乙组起始 ${n} 次，读过前导区的占 ${r}%。合并所有起始记录后，读穿率是多少？填百分号前的数，保留两位小数。`,
        figure: pairs("各组按自己的起始次数统计", [
          ["甲起始", "120 次"],
          ["甲读穿率", p + "%"],
          ["乙起始", n + " 次"],
          ["乙读穿率", r + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "设想每次起始都对应一张卡片。先数两组各有多少张标了读穿，再统计全部卡片。",
        guide: [
          amount(
            "乙组有多少次转录读过了前导区？",
            b,
            "次",
            [2, 3],
            "只用乙组自己的起始次数和比例。",
            `乙组读穿 ${n} × ${r}% = ${b} 次。合并时要把这部分次数加到甲组。`,
          ),
          decide(
            "直接平均两组读穿率，能否让每次起始的权重相等？",
            ["能", "不能"],
            n === 120 ? 0 : 1,
            [0, 2],
            "给每组一半的权重，再在组内平分。",
            `甲组有 120 次起始，乙组有 ${n} 次。${n === 120 ? "两组平分权重时，每次起始也等权。" : "组内次数较少的一组，每次起始会分到更多权重。"}`,
          ),
        ],
        steps: [
          `甲组读穿 120 × ${p}% = ${a} 次，乙组读穿 ${n} × ${r}% = ${b} 次。`,
          `合并后共起始 120 + ${n} = ${total} 次，其中读穿 ${a} + ${b} = ${through} 次。`,
          `读穿比例为 ${through}/${total}，换成百分数并保留两位小数得 ${answer.toFixed(2)}%。${comparison}两率的算术平均数 ${mean}%。`,
        ],
        stepFigures: [
          table(
            "把百分数还原为次数",
            ["起始", "读穿率", "读穿"],
            [
              ["甲", [120, p + "%", a + "*"]],
              ["乙", [n, r + "%", b + "*"]],
            ],
          ),
          parts(
            `共起始 ${total} 次`,
            "次",
            [
              ["读穿", through],
              ["未读穿", total - through],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C11-U07/x-variant-pairs",
    title: "多少个核小体恰含一份 H2A.Z？",
    intro:
      "一个核小体核心有两个 H2A 类位置。两个变体分子可能分属两个核心，也可能在同一核心。结合完全不含变体的核心数，可以区分这两种分布。",
    boundary:
      "假设 40 个完整核心的每个 H2A 类位置都由常规 H2A 或 H2A.Z 占据。只统计分子和颗粒，不据此推断表达量。N 是核心总数，N₀ 是不含 H2A.Z 的核心数，Z 是 H2A.Z 的总份数。N₁ 表示恰含一份的核心数。",
    formula: String.raw`N_1=2(N-N_0)-Z`,
    task: "固定 H2A.Z 分子总数，逐渐增加不含变体的核心数。为什么恰含一份的核心数每次少两个？",
    metric: "恰含一份 H2A.Z 的核心数",
    refs: { slides: [83, 90, 91, 93], zh: [404], en: [521] },
    axes: [range("不含变体的核心", 10, 20, 1, 15, "个"), range("H2A.Z 总数", 30, 40, 1, 36, "份")],
    solve: ([empty, copies]) => {
      const occupied = 40 - empty,
        double = copies - occupied,
        answer = occupied - double;
      const proof = table(
        "按每个核心中的 H2A.Z 份数核对",
        ["核心数", "变体总份数"],
        [
          ["零份", [empty, 0]],
          ["一份", [answer + "*", answer]],
          ["两份", [double, 2 * double]],
          ["合计", [40, copies]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (copies !== answer)
        pitfalls.push([copies, "先区分分子总数和颗粒数。含两份的核心贡献两份变体，却不属于只含一份的那组。"]);
      if (double !== answer)
        pitfalls.push([double, "多出的份数对应含两份的核心数，还要在含变体的核心中扣除这些核心。"]);
      return {
        prompt: `虚构记录中有 40 个完整核小体核心，每个有两个 H2A 类位置，均由常规 H2A 或变体 H2A.Z 占据。${empty} 个核心完全没有 H2A.Z，全部核心共有 ${copies} 份 H2A.Z。恰含一份 H2A.Z 的核心有多少个？填整数。`,
        figure: pairs("完整核心与变体清点记录", [
          ["全部核心", "40 个"],
          ["每个核心", "2 个位置"],
          ["无变体", empty + " 个核心"],
          ["变体合计", copies + " 份"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先把含有变体的每个核心都按一份计。再想想还有哪些核心要多计一份。",
        guide: [
          amount(
            "至少含一份变体的核心有多少个？",
            occupied,
            "个",
            [0, 2],
            "把核心按有无变体分成互斥的两组。",
            `从 40 个核心中去掉 ${empty} 个无变体的，余下 ${occupied} 个都含有变体。`,
          ),
          decide(
            "每个含变体的核心都先记了一份。哪一类核心还要再记一份？",
            ["恰含一份", "含两份"],
            1,
            [1, 3],
            "一个核心最多有几个位置可以计入？",
            "每个核心最多含两份。只有含两份的核心需要再记一次，且恰好再记一次。",
          ),
        ],
        steps: [
          `40 − ${empty} = ${occupied} 个核心含有 H2A.Z。先给每个这样的核心记一份。`,
          `还剩 ${copies} − ${occupied} = ${double} 份。每个核心至多含两份，所以有 ${double} 个核心含两份。`,
          `恰含一份的核心有 ${occupied} − ${double} = ${answer} 个。按分子数复核，${answer} + 2 × ${double} = ${copies} 份。`,
        ],
        stepFigures: [
          parts(
            "40 个核心按有无变体分组",
            "个",
            [
              ["无变体", empty],
              ["有变体", occupied],
            ],
            [1],
          ),
          path(
            "第二份来自哪些核心？",
            [
              ["变体合计", copies + " 份"],
              ["每个先记一份", occupied + " 份"],
              ["含两份", double + " 个核心"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C12-U02/x-ltr-subset",
    title: "非自主元件中，有 LTR 的占多少？",
    intro:
      "长末端重复（LTR）是结构特征，自主性取决于自身能否提供所需的蛋白。两种分类交叉时，可以先补齐无 LTR 的一列，再沿非自主这一行求比例。",
    boundary:
      "虚构卡片每张代表一条记录。结构和自主性各有明确标注，全部记录恰好分成四类，不假设两个特征在统计上独立。N 是卡片总数，L 是有 LTR 的卡数，A₀ 是无 LTR 的自主卡数。U 是非自主卡总数，p 是其中有 LTR 的比例。",
    formula: String.raw`p=\frac{U-(N-L-A_0)}{U}`,
    task: "先把两个计数都调到 20，再都调到 40。非自主元件总数没变，为什么其中有 LTR 的比例能从一个极端变到另一个极端？",
    metric: "非自主元件中有 LTR 的比例",
    refs: { slides: [13, 15, 16], zh: [310, 311], en: [412] },
    axes: [range("有 LTR 的总数", 20, 40, 2, 32, "张"), range("无 LTR 且自主", 20, 40, 2, 26, "张")],
    solve: ([ltr, autonomousWithout]) => {
      const without = 80 - ltr,
        borrowedWithout = without - autonomousWithout;
      const borrowedWith = 40 - borrowedWithout,
        autonomousWith = ltr - borrowedWith;
      const answer = (100 * borrowedWith) / 40;
      const proof = path(
        "只看非自主这一行",
        [
          ["有 LTR", borrowedWith + " 张"],
          ["全行合计", "40 张"],
          ["所占比例", answer + "%"],
        ],
        [2],
      );
      const pitfalls: [number, string][] = [];
      if (answer !== 50) pitfalls.push([100 - answer, "这是非自主元件中无 LTR 的比例。核对分子取的是哪一列。"]);
      if (borrowedWith > 0)
        pitfalls.push([
          (100 * borrowedWith) / 80,
          "用 80 张作分母得到两项条件同时成立的总体比例。题目只问非自主元件内部的比例。",
        ]);
      return {
        prompt: `80 张虚构逆转座元件卡片都标明有无长末端重复（LTR）及能否自主转座。其中 40 张为非自主元件。共有 ${ltr} 张有 LTR，另知无 LTR 且自主的有 ${autonomousWithout} 张。非自主元件中，有 LTR 的占百分之几？填百分号前的整数。`,
        figure: pairs("两种分类的已知计数", [
          ["全部", "80 张"],
          ["非自主", "40 张"],
          ["有 LTR", ltr + " 张"],
          ["无 LTR 且自主", autonomousWithout + " 张"],
        ]),
        answer,
        unit: "%",
        tolerance: 0,
        hint: "先合计所有无 LTR 的卡片。把其中自主的一组扣掉，剩下的属于哪一行？",
        guide: [
          amount(
            "无 LTR 的卡片共有多少张？",
            without,
            "张",
            [0, 2],
            "先只按结构特征分组。",
            `80 − ${ltr} = ${without} 张无 LTR，里面还包括自主元件。`,
          ),
          amount(
            "无 LTR 的卡片中有多少张属于非自主元件？",
            borrowedWithout,
            "张",
            [0, 2, 3],
            "在无 LTR 的卡片中按自主性再分一次。",
            `无 LTR 的 ${without} 张中有 ${autonomousWithout} 张自主，余下 ${borrowedWithout} 张落在非自主这一行。`,
          ),
        ],
        steps: [
          `先按结构划分，80 − ${ltr} = ${without} 张无 LTR。`,
          `只看无 LTR 的一列，扣除自主的 ${autonomousWithout} 张，非自主的有 ${without} − ${autonomousWithout} = ${borrowedWithout} 张。`,
          `非自主这一行共有 40 张。带 LTR 的有 40 − ${borrowedWithout} = ${borrowedWith} 张。带 LTR 的自主元件有 ${ltr} − ${borrowedWith} = ${autonomousWith} 张。`,
          `分母只含非自主元件。所求比例是 ${borrowedWith}/40 = ${answer}%。`,
        ],
        stepFigures: [
          parts(
            "先分有无 LTR",
            "张",
            [
              ["有 LTR", ltr],
              ["无 LTR", without],
            ],
            [1],
          ),
          parts(
            `无 LTR 的 ${without} 张`,
            "张",
            [
              ["自主", autonomousWithout],
              ["非自主", borrowedWithout],
            ],
            [1],
          ),
          table(
            "沿非自主一行补齐计数",
            ["有 LTR", "无 LTR", "总数"],
            [
              ["非自主", [borrowedWith + "*", borrowedWithout, "40*"]],
              ["自主", [autonomousWith, autonomousWithout, 40]],
              ["总数", [ltr, without, 80]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C12-U05/x-reciprocal-span",
    title: "从一长一短两条图带反推中段长度",
    intro:
      "两条等长图带上各有两份同向重复 R，中间隔着一段。一次不等交换后，长带多出的部分恰好等于短带少掉的部分。用两条带的长度差能反推原图的间隔。",
    boundary:
      "纸面模型只考虑一对互补的交换结果。两带外侧不变，重复等长，没有其他长度变化。这里的长度只用于读图。L、S 是长带和短带的长度，r 是一份重复的长度。两条原带等长，且增减量相同，才可以这样求中段长度 d。",
    formula: String.raw`d=\frac{L-S}{2}-r`,
    task: "固定长带和短带的长度，把每份 R 的长度加 1 kb。原带的总长和中段长度分别怎样变化？",
    metric: "原图两份重复之间的中段长度",
    refs: { slides: [48, 49], zh: [312], en: [360], guide: [214] },
    axes: [
      range("短带", 8, 14, 2, 10, "kb"),
      range("长带", 24, 34, 2, 30, "kb"),
      range("每份 R", 1, 4, 1, 2, "kb"),
    ],
    solve: ([short, long, r]) => {
      const original = (short + long) / 2,
        shift = original - short;
      const outer = short - r,
        answer = shift - r;
      const proof = table(
        `两端共 ${outer} kb，核对各带长度（kb）`,
        ["R 合计", "中段合计", "全长"],
        [
          ["短带", [r, 0, short]],
          ["原带", [2 * r, answer + "*", original]],
          ["长带", [3 * r, 2 * answer, long]],
        ],
      );
      return {
        prompt: `纸面图中两条原带相同，两端之间依次是同向重复 R、中段、同向重复 R。一次不等交换后，短带的两端之间仅剩一份 R，全长 ${short} kb。长带含三份 R、两份中段，全长 ${long} kb。两带的左右两端各自不变，每份 R 长 ${r} kb。原带上两份 R 之间的中段长多少 kb？填整数。`,
        figure: givenBars("图带全长与单份重复长度", "kb", [
          ["短带", short],
          ["长带", long],
          ["一份 R", r],
        ]),
        answer,
        unit: "kb",
        tolerance: 0,
        hint: "把长带和短带合起来，数一数共有几份 R、几份中段。与原来的两条带相比，总长变了吗？",
        guide: [
          amount(
            "一条原带的全长是多少？",
            original,
            "kb",
            [0, 1],
            "两条原带等长，长带多出的部分正好由短带少掉。",
            `两带合计 ${short + long} kb 不变，原来每条长 ${short + long} ÷ 2 = ${original} kb。`,
          ),
          amount(
            "长带比一条原带多出多少长度？",
            shift,
            "kb",
            [0, 1],
            "从长带全长中减去一条原带的全长。",
            `${long} − ${original} = ${shift} kb，多出的是一份 R 和一份中段。`,
          ),
        ],
        steps: [
          `两份结果共含四份 R 和两份中段，两端也都保留。两条原带等长，每条长 (${short} + ${long}) ÷ 2 = ${original} kb。`,
          `短带少了 ${original} − ${short} = ${shift} kb，长带也恰好多了 ${long} − ${original} = ${shift} kb。变化的部分包含一份 R 和一份中段。`,
          `扣除一份 R，中段长 ${shift} − ${r} = ${answer} kb。两端合计长 ${short} − ${r} = ${outer} kb，加上三份 R 和两份中段可还原长带的 ${long} kb。`,
        ],
        stepFigures: [
          bars(
            "原带全长在两者正中",
            "kb",
            [
              ["短带", short],
              ["原带", original],
              ["长带", long],
            ],
            [1],
          ),
          tracks(`一份 R（${r} kb）和一份中段共 ${shift} kb`, [
            ["短带", ["左", "R", "右"]],
            ["原带", ["左", "R", "中段*", "R*", "右"]],
            ["长带", ["左", "R", "中段", "R", "中段*", "R*", "右"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [shift, "这是长带比原带多出的全长。其中还有一份重复 R。"],
          [long - short - r, "长带比短带多两份 R 和两份中段。先求一条带相对于原带的长度变化。"],
        ],
      };
    },
  }),
  numeric({
    key: "C13-U01/x-retained-position",
    title: "拼接后怎样找回原图编号？",
    intro:
      "成熟转录本与基因组的对应关系可以画成几段编号纸条。拼接后按转录方向连续计数，原图上的间隔不占格。先找到目标所在的段，再从这一段的起点数过去。",
    boundary:
      "只用虚构的编号格。原图编号从左向右递增，保留三段且两端都计入。拼接后从第 1 格计数，不考虑其他加工。拼接图从 1 起数。找到第 j 格所在的段，P 是此前各段的总格数，a 是该段起读的原图编号。递增时 s 取 1，递减时取 −1，x 是目标原图编号。",
    formula: String.raw`x=a+s(j-P-1),\quad s\in\{1,-1\}`,
    task: "先按递增方向找第 6、7 格，再按递减方向找第 7、8 格。为什么拼接后只走一格，原图编号却跳了一段？",
    metric: "对应的原图编号",
    refs: { slides: [7, 8], zh: [343], en: [292] },
    axes: [choose("转录方向", ["正链递增", "负链递减"]), range("拼接后的位置", 1, 16, 1, 7, "格")],
    solve: ([reverse, index]) => {
      const direction = reverse
        ? "按负链转录本的方向，从大编号往小编号读"
        : "按正链转录本的方向，从小编号往大编号读";
      const strips: [string, number, number][] = [
        ["甲", 11, 16],
        ["乙", 31, 33],
        ["丙", 51, 57],
      ];
      if (reverse) strips.reverse();
      const lengths = strips.map(([, lo, hi]) => hi - lo + 1);
      let end = 0;
      const ends = lengths.map((len) => (end += len));
      const which = ends.findIndex((end) => index <= end);
      const [name, lo, hi] = strips[which];
      const start = reverse ? hi : lo,
        sign = reverse ? -1 : 1;
      const previous = which === 0 ? 0 : ends[which - 1],
        local = index - previous;
      const answer = start + sign * (local - 1);
      const proof = path(
        `${name}段内按编号${reverse ? "递减" : "递增"}`,
        [
          ["段首编号", start],
          ["段内第几格", local],
          ["移动格数", local - 1],
          ["原图编号", answer],
        ],
        [3],
      );
      const pitfalls: [number, string][] = [
        [answer + sign, "段首本身就是这段的第 1 格。从段首到第几格，移动次数就比这个序号少一。"],
      ];
      if (which > 0)
        pitfalls.push([
          (reverse ? 57 : 11) + sign * (index - 1),
          "原图的间隔已被跳过。到达下一段后，要从新段的起点继续数。",
        ]);
      return {
        prompt: `虚构原图从左向右编号，保留甲 11–16、乙 31–33、丙 51–57 三段，各含两端。${direction}，跳过所有间隔。拼接后从第 1 格起数，第 ${index} 格对应原图的几号格？填整数编号。`,
        figure: pairs("原图保留的闭区间", [
          ["甲", "11–16"],
          ["乙", "31–33"],
          ["丙", "51–57"],
          ["方向", reverse ? "递减" : "递增"],
          ["目标", "第 " + index + " 格"],
        ]),
        answer,
        unit: "号",
        tolerance: 0,
        hint: "先按转录方向排好三段，累计保留格数。目标落入哪一段，就从那一段的第一个编号重新数。",
        guide: [
          amount(
            "沿题设方向读完前两段，累计保留多少格？",
            ends[1],
            "格",
            [reverse ? 2 : 0, 1, 3],
            "闭区间的两端都要数，先确定最先读哪一段。",
            `先读${strips[0][0]}段的 ${lengths[0]} 格，再读乙段的 ${lengths[1]} 格，共 ${ends[1]} 格。`,
          ),
          amount(
            "目标格与它所在段的第一格之间要走几步？",
            local - 1,
            "步",
            [0, 1, 2, 3, 4],
            "先扣掉已经读完的整段，再区分段内序号与移动步数。",
            `目标前面有 ${previous} 格属于别的段。它是${name}段的第 ${local} 格，从段首走 ${local - 1} 步即可。`,
          ),
        ],
        steps: [
          `每段都用较大编号减去较小编号，再加 1。按${reverse ? "递减" : "递增"}方向，依次读${strips.map(([label]) => label).join("、")}三段，分别有 ${lengths.join("、")} 格。`,
          `各段的末格在拼接图上依次是第 ${ends.join("、")} 格。第 ${index} 格落在${name}段，扣去前面整段的 ${previous} 格，是段内第 ${local} 格。`,
          `${name}段从原图 ${start} 号起读。首格本身就计 1，移动 ${local} − 1 = ${local - 1} 步，原图编号为 ${start} ${reverse ? "−" : "+"} ${local - 1} = ${answer}。`,
        ],
        stepFigures: [
          tracks("按转录方向排列保留段", [
            [
              "原图",
              strips.map(
                ([label, first, last]) => `${label} ${reverse ? last : first}→${reverse ? first : last}`,
              ),
            ],
            ["段长", lengths.map((len) => len + " 格*")],
          ]),
          table(
            `定位拼接后的第 ${index} 格`,
            ["首格", "末格", "段内序号"],
            strips.map(([label], i) => [
              label,
              [i === 0 ? 1 : ends[i - 1] + 1, ends[i], i === which ? local + "*" : "—"],
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C13-U06/x-anchor-pairs",
    title: "只看接触图的几行，能读到多少对区段？",
    intro:
      "对称接触图中，甲行乙列和乙行甲列表示同一对区段。只看部分行时，有些区段对还保留两个格，有些只保留一个。去重时要分开数。",
    boundary:
      "假设整张图的行列使用相同的区段和顺序，每格都有记录。排除自身配对，零值格也计入可读的区段对。这里不统计接触发生次数。n 是区段总数，k 是选中的行数。P 只计由不同区段组成的无序对。两端所在的行都入选时需要扣去一个镜像格。",
    formula: String.raw`P=k(n-1)-\binom{k}{2}`,
    task: "固定 7 个区段，把选中的行从 1 行加到 6 行。为什么最后只差一行，却已能读到全部不同区段对？",
    metric: "可读的不同区段对数",
    refs: { slides: [48, 50], zh: [364], en: [229] },
    axes: [range("全图区段数", 7, 13, 1, 9, "个"), range("选中前几行", 1, 6, 1, 3, "行")],
    solve: ([n, a]) => {
      const cells = n * a,
        raw = cells - a;
      const twice = (a * (a - 1)) / 2,
        once = a * (n - a),
        answer = raw - twice;
      const proof = table(
        "按入选的区段数核对",
        ["可见格数", "区段对数"],
        [
          ["两端入选", [2 * twice, twice]],
          ["一端入选", [once, once]],
          ["合计", [raw, answer + "*"]],
        ],
      );
      return {
        prompt: `一张虚构的对称接触图按相同顺序列出 ${n} 个区段，行列齐全。只看前 ${a} 行的全部列。排除自身配对，甲乙与乙甲只计一对，数值为零的格也保留。能读到多少对不同区段？填整数。`,
        figure: pairs("对称图的可见范围", [
          ["全图", n + " × " + n],
          ["可见行", "前 " + a + " 行"],
          ["可见列", n + " 列"],
          ["自身配对", "排除"],
        ]),
        answer,
        unit: "对",
        tolerance: 0,
        hint: "只选几行时，某个格的镜像未必落在选区内。看这对区段的两个行号是否都被选中。",
        guide: [
          amount(
            "暂时保留自身配对，选区里有多少格？",
            cells,
            "格",
            [1, 2],
            "把可见区域当成一个长方形。",
            `选区有 ${a} 行、${n} 列，共 ${cells} 格。下一步要去掉每行的对角格。`,
          ),
          decide(
            "一对区段中只有一端的行号入选，这对区段在选区内出现几次？",
            ["一次", "两次"],
            0,
            [0, 1, 2],
            "交换这一对区段的行号和列号，看新行号是否还在选区内。",
            "镜像格的行号属于未选区段，所以只看得到原来那一格。",
          ),
        ],
        steps: [
          `选区共有 ${a} × ${n} = ${cells} 格。每行扣除一个自身配对格，还能读到 ${cells} − ${a} = ${raw} 格。`,
          `只有两端的行号都入选时，才能同时看到镜像格。这样的区段对有 ${a} × (${a} − 1) ÷ 2 = ${twice} 对，每对多记了一次。`,
          `扣掉多记的 ${twice} 格，得到 ${raw} − ${twice} = ${answer} 对。也可把只出现一次的 ${a} × ${n - a} = ${once} 对与出现两次的 ${twice} 对相加。`,
        ],
        stepFigures: [
          parts(
            `可见区域共 ${cells} 格`,
            "格",
            [
              ["自身配对", a],
              ["其他格", raw],
            ],
            [1],
          ),
          path(
            "只在选区内寻找镜像",
            [
              ["选中区段", a + " 个"],
              ["内部非对角格", 2 * twice + " 格"],
              ["出现两次", twice + " 对"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [raw / 2, "把全部非对角格减半，会漏掉只有一端入选的区段对。它们的镜像在选区外。"],
          a > 1
            ? [raw, "两端都入选的区段对会出现两次。每对只扣掉其中一个格。"]
            : [cells, "这一行仍含一个自身配对格，需要先去掉。"],
        ],
      };
    },
  }),
  numeric({
    key: "C12-U04/x-patch-counts",
    title: "从总面积和连片数能反推大小斑各有几块吗？",
    intro:
      "两块各占 4 格的小斑相接，和一块占 8 格的大斑都能形成一片 8 格的颜色。先查独立记录，分清每片包含几块斑，再用总面积区分大小斑。",
    boundary:
      "虚构方格图只计有色斑块。相接的斑块不重叠，每片至多含两块。记录能区分相接的两块，但不标大小。不能据此推算未显色的事件数。连成 C 片，其中 P 片各有两块，其余每片一块。N 是独立斑块总数，A 是有色总格数，L 是大斑块数。",
    formula: String.raw`N=C+P,\quad L=\frac{A-4N}{8-4}`,
    task: "固定 10 片、60 格，把两块相接的片数从 0 调到 2。每多一片由两块组成，大斑和小斑各变化几块？",
    metric: "大斑块数",
    refs: { slides: [36, 37], zh: [306, 307], guide: [217] },
    axes: [
      range("连片总数", 8, 12, 1, 10, "片"),
      range("两块相接", 0, 2, 1, 1, "片"),
      range("有色总面积", 56, 64, 4, 60, "格"),
    ],
    solve: ([regions, paired, area]) => {
      const single = regions - paired,
        count = single + 2 * paired;
      const minimum = 4 * count,
        maximum = 8 * count,
        excess = area - minimum;
      const answer = excess / (8 - 4),
        small = count - answer;
      // A second allocation with the same area and number of connected regions.
      const otherPairs = paired === 0 ? 1 : paired - 1;
      const otherLarge = answer + paired - otherPairs,
        otherSmall = regions + otherPairs - otherLarge;
      const proof = table(
        `同为 ${regions} 片、${area} 格`,
        ["相接片数", "小斑数", "大斑数"],
        [
          ["本题记录", [paired, small + "*", answer + "*"]],
          ["另一个假设", [otherPairs, otherSmall, otherLarge]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (paired > 0) {
        const uncorrected = answer + paired;
        pitfalls.push([
          uncorrected,
          uncorrected === small
            ? "检查相接的一片里有几块斑，再核对所填的是大斑数还是小斑数。"
            : "若把每片都算作一块，就会低估独立斑块总数。每片含两块的区域都要再补计一块。",
        ]);
      } else if (excess !== answer) {
        pitfalls.push([excess, "比全是小斑时多出的面积以格计。换成块数时，还要除以每块大斑多占的格数。"]);
      }
      if (small !== answer && !pitfalls.some(([v]) => v === small))
        pitfalls.push([small, "两类斑块的数量相加才是总块数。检查题目要求填哪一类。"]);
      return {
        prompt: `虚构方格图中，小斑每块占 4 格，大斑每块占 8 格。斑块可相接但不重叠。按相连的有色格计，共有 ${regions} 片，合计 ${area} 格。独立记录显示，其中 ${paired} 片各由两块斑相接而成，其余每片各一块。大小斑各有几块？允许某类为零，只填大斑的块数（整数）。`,
        figure: pairs("方格图与独立记录", [
          ["连片总数", regions + " 片"],
          ["两块相接", paired + " 片"],
          ["每块小斑", "4 格"],
          ["每块大斑", "8 格"],
          ["总面积", area + " 格"],
        ]),
        answer,
        unit: "块",
        tolerance: 0,
        hint: "先用相接记录还原独立斑块数。设想全部是小斑，再看每把一块小斑换成大斑，面积会增加几格。",
        guide: [
          decide(
            "只沿轮廓数，每片都算作一块，会怎样？",
            ["块数恰好正确", "少算了斑块"],
            paired === 0 ? 0 : 1,
            [0, 1],
            "看独立记录中有没有一片含两块的情况。",
            paired === 0
              ? "没有相接的斑块，每片都恰好对应一块。"
              : `有 ${paired} 片各含两块。每片只计一块会少算 ${paired} 块。`,
          ),
          amount(
            "假设所有独立斑块都是小斑，共占多少格？",
            minimum,
            "格",
            [0, 1, 2],
            "把单独成片的块数和相接的块数加起来，再乘每块小斑的面积。",
            `独立斑块有 ${regions} + ${paired} = ${count} 块。每块按 4 格计，合计 ${minimum} 格。`,
          ),
        ],
        steps: [
          `单独成片的有 ${regions} − ${paired} = ${single} 块。相接的每片要算两块，独立斑块共 ${single} + 2 × ${paired} = ${count} 块。`,
          `全是小斑时占 ${count} × 4 = ${minimum} 格，全是大斑时占 ${count} × 8 = ${maximum} 格。实际面积比下限多 ${area} − ${minimum} = ${excess} 格。`,
          `每把一块小斑换成大斑，面积多 8 − 4 = 4 格。多出的格数必须能被 4 整除。大斑有 ${excess} ÷ 4 = ${answer} 块，小斑有 ${count} − ${answer} = ${small} 块。`,
          `核对面积，${small} × 4 + ${answer} × 8 = ${area} 格。若缺少独立记录，假设有 ${otherPairs} 片由两块相接，${otherSmall} 块小斑和 ${otherLarge} 块大斑也符合总面积和连片数。`,
        ],
        stepFigures: [
          path(
            "由片数还原块数",
            [
              ["单独成片", single + " 块"],
              ["相接成片", 2 * paired + " 块"],
              ["独立斑块", count + " 块"],
            ],
            [2],
          ),
          bars(
            "同样块数下的面积范围",
            "格",
            [
              ["全为小斑", minimum],
              ["实际面积", area],
              ["全为大斑", maximum],
            ],
            [0, 1],
          ),
          parts(
            `共 ${count} 块独立斑块`,
            "块",
            [
              ["小斑", small],
              ["大斑", answer],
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
    key: "C13-U01/x-translated-length",
    title: "读框跨过拼接处，能逐段数残基吗？",
    intro:
      "纸上三段的长度依次为 a、b、c 格。首段开头 u 格和末段结尾 v 格不参与翻译。余下部分连成一个读框，一组的三格可以分属前后两段。",
    boundary:
      "只读虚构长度表。一个完整读框从起始组延续到唯一的终止组。起始组贡献一个残基，终止组占三格但不贡献残基。只计一次完整初译，不考虑后续加工。",
    task: "固定两个非翻译区，比较甲表与丙表。分别在每段末尾舍去余格，会漏算几组？",
    metric: "初译产物的残基总数",
    refs: { slides: [8, 9], zh: [343, 392, 393], en: [292, 333] },
    axes: [
      choose("三段长度表", ["甲 210 格", "乙 225 格", "丙 240 格", "丁 255 格"], 2),
      range("5′ 非翻译区", 15, 60, 15, 45, "格"),
      range("3′ 非翻译区", 15, 60, 15, 30, "格"),
    ],
    formula: String.raw`N=\frac{(a-u)+b+(c-v)}{3}-1`,
    solve: ([sheet, u, v]) => {
      // The joins split zero, one or two triplets across the four examples.
      const [a, b, c] = [
        [72, 66, 72],
        [73, 68, 84],
        [80, 80, 80],
        [90, 74, 91],
      ][sheet];
      const first = a - u,
        last = c - v,
        secondEnd = first + b,
        span = secondEnd + last;
      const groups = span / 3,
        answer = groups - 1;
      const carry1 = first % 3,
        carry2 = secondEnd % 3;
      const separate = [first, b, last].reduce((sum, n) => sum + Math.floor(n / 3), 0);
      const proof = table(
        "按读框内的作用核对",
        ["组数", "格数", "残基数"],
        [
          ["起始", [1, 3, 1]],
          ["其余有义", [groups - 2, 3 * (groups - 2), groups - 2]],
          ["终止", [1, 3, "0*"]],
          ["合计", [groups, span, answer + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [groups, "核对最后一组。它占满三格，但只表示终止。"],
        [(a + b + c) / 3 - 1, "先核对读框范围。记录中的首尾两段都含有不翻译的部分。"],
      ];
      if (separate !== groups)
        pitfalls.push([
          separate - 1,
          `逐段取整会漏掉 ${groups - separate} 组。检查接缝两边的格子能否合成一组，也别漏掉起始组。`,
        ]);
      return {
        prompt: `虚构长度表中，三段按顺序拼接，分别长 ${a}、${b}、${c} 格。首段开头 ${u} 格和末段结尾 ${v} 格是非翻译区。其余格子连续构成一个完整读框，每三格一组。起始组计一个残基，只有末尾的终止组不计残基。一次完整初译共得到多少个残基？填整数。`,
        figure: pairs("三段全长及其中的非翻译部分", [
          ["首段", a + " 格"],
          ["中段", b + " 格"],
          ["末段", c + " 格"],
          ["首段内不计", u + " 格"],
          ["末段内不计", v + " 格"],
        ]),
        unit: "个",
        answer,
        tolerance: 0,
        hint: "拼接处可以落在三格组内。先按格数合计，再按每组的作用清点残基。",
        guide: [
          amount(
            "从起始组到终止组末尾，读框一共占多少格？",
            span,
            "格",
            [0, 1, 2, 3, 4],
            "两端的非翻译部分已经包含在三段全长里。",
            `三段共 ${a + b + c} 格，扣除两端的 ${u + v} 格，余下 ${span} 格，终止组仍在其中。`,
          ),
          amount(
            "从读框起点数到中段末尾，还有几格没凑满一组？",
            carry2,
            "格",
            [0, 1, 3],
            "把首段参与翻译的部分和整个中段连起来，求除以 3 的余数。",
            `前两段计入 ${secondEnd} 格，可分成 ${Math.floor(secondEnd / 3)} 个完整组，余 ${carry2} 格。${carry2 ? "余下的格子要和末段开头合成一组。" : "末段正好从下一组的第一格开始。"}`,
          ),
        ],
        steps: [
          `首段计入 ${a} − ${u} = ${first} 格，末段计入 ${c} − ${v} = ${last} 格。加上中段，读框共 ${first} + ${b} + ${last} = ${span} 格。`,
          `从读框起点累计，首段末余 ${carry1} 格，中段末余 ${carry2} 格。${separate === groups ? "两处接缝恰好都在组间。" : `余格接到下一段继续数。逐段取整会少算 ${groups - separate} 组。`}连续计数得到 ${span} ÷ 3 = ${groups} 组。`,
          `起始组照常计入，只扣除末尾的一组终止信号。残基总数为 ${groups} − 1 = ${answer} 个。`,
        ],
        stepFigures: [
          parts(
            `读框共 ${span} 格`,
            "格",
            [
              ["首段计入", first],
              ["中段", b],
              ["末段计入", last],
            ],
            [0, 2],
          ),
          table(
            "从读框起点连续数到各段末",
            ["累计格数", "完整组", "余格"],
            [
              ["首段末", [first, Math.floor(first / 3), carry1 + "*"]],
              ["中段末", [secondEnd, Math.floor(secondEnd / 3), carry2 + "*"]],
              ["末段末", [span, groups + "*", 0]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
  numeric({
    key: "C13-U02/x-inverted-arrows",
    title: "一段纸卡倒转后，有几对相邻箭头同向？",
    intro:
      "用带箭头的纸卡表示顺序和方向。整段倒转时，段内卡序和每个箭头一起反转。原图共有 N₀ 对同向邻卡，两处接缝在翻转前后分别贡献 B₀ 和 B₁ 对。",
    boundary:
      "只看七张纸卡的一次整段翻转，范围含两端。第一张和最后一张不相邻。每对左右邻卡只数一次，中间一张可以同时和两侧组成相邻对。",
    task: "选丙图，先翻 C 至 D，再回到原图翻 B 至 D。为什么第一种情况下卡号换了位置，整排箭头看起来却没变？",
    metric: "翻转后的同向相邻对数",
    refs: { slides: [19, 20], zh: [250], en: [430] },
    axes: [
      choose("原图", ["甲图", "乙图", "丙图", "丁图"], 1),
      choose("翻转左端", ["B", "C"]),
      choose("翻转右端", ["D", "E"]),
    ],
    formula: String.raw`N=N_0-B_0+B_1`,
    solve: ([layout, left, right]) => {
      const arrows = ["→→←←→→→", "→←→→←→←", "→←→←→←→", "→←←←←→←"][layout];
      const original = Array.from(arrows, (arrow, i) => "ABCDEFG"[i] + arrow);
      const lo = left + 1,
        hi = right + 3;
      const before = original.slice(0, lo),
        block = original.slice(lo, hi + 1),
        after = original.slice(hi + 1);
      const reversed = block
        .slice()
        .reverse()
        .map((c) => c[0] + (c[1] === "→" ? "←" : "→"));
      const flipped = [...before, ...reversed, ...after];
      const same = (row: string[], i: number) => row[i][1] === row[i + 1][1];
      const oldCount = original.slice(1).filter((_, i) => same(original, i)).length;
      const oldEdges = Number(same(original, lo - 1)) + Number(same(original, hi));
      const fixed = oldCount - oldEdges;
      const sameLeft = same(flipped, lo - 1),
        sameRight = same(flipped, hi);
      const newEdges = Number(sameLeft) + Number(sameRight);
      const answer = fixed + newEdges;
      const markBlock = (row: string[]) => row.map((c, i) => (i >= lo && i <= hi ? c + "*" : c));
      const relations = (row: string[], seams: boolean) =>
        row.map((_, i) => {
          if (i === row.length - 1) return "—";
          const match = same(row, i);
          const mark = seams ? i === lo - 1 || i === hi : match;
          return (match ? "同" : "异") + (mark ? "*" : "");
        });
      const proof = tracks(`翻后逐对核对，共 ${answer} 对同向`, [
        ["卡片", flipped],
        ["与右邻", relations(flipped, false)],
      ]);
      const edgeText = (i: number) => `${flipped[i]} 与 ${flipped[i + 1]}${same(flipped, i) ? "同向" : "异向"}`;
      const pitfalls: [number, string][] = [];
      if (newEdges !== 1) {
        pitfalls.push([
          fixed + 2 - newEdges,
          "核对两处接缝。只倒排卡号而忘了把箭头反向，会把两处同向判断都弄反。",
        ]);
      } else {
        pitfalls.push(
          [fixed, "段内和两侧都数完后，还需检查两处新接缝。"],
          [fixed + 2, "新接缝不一定都同向。把接缝两边的箭头逐一比较。"],
        );
      }
      return {
        prompt: `七张纸卡从左到右是 ${original.join(" ")}。把原图中 ${original[lo][0]} 至 ${original[hi][0]} 整段翻转，含两端。段内卡序倒排，箭头全部反向，段外不变。翻后从左到右逐对比较相邻卡，连续三张同向算两对，首尾不相邻。共有几对同向？填整数。`,
        figure: pairs("原图从左到右的三段", [
          ["左侧", before.join(" ")],
          ["翻转段", block.join(" ")],
          ["右侧", after.join(" ")],
        ]),
        unit: "对",
        answer,
        tolerance: 0,
        hint: "段内相邻的两张卡一起改变方向，同向关系仍保留。单独核对翻转段和两侧接上的位置。",
        guide: [
          amount(
            "原图中不跨两处接缝的同向相邻对有几对？",
            fixed,
            "对",
            [0, 1, 2],
            "分别在三段内部数，单张卡不能独自成对。",
            `原图有 ${oldCount} 对同向，其中 ${oldEdges} 对跨接缝，余下 ${fixed} 对在翻转后仍同向。`,
          ),
          decide(
            "翻转后，左侧新接缝两边的箭头同向吗？",
            ["同向", "异向"],
            sameLeft ? 0 : 1,
            [0, 1],
            "先找翻转段原来最右边的卡，把它的箭头反向后再比较。",
            `${original[hi]} 移到翻转段左端，变成 ${flipped[lo]}。新接缝上，${edgeText(lo - 1)}。`,
          ),
        ],
        steps: [
          `原图有 ${oldCount} 对同向，两处接缝中有 ${oldEdges} 对同向。先扣除它们，三段内部共 ${oldCount} − ${oldEdges} = ${fixed} 对同向。`,
          `${block.join(" ")} 翻成 ${reversed.join(" ")}。段内相邻卡仍然相邻，两支箭头同时反向，同向与否不变。`,
          `左侧接缝的 ${edgeText(lo - 1)}，右侧接缝的 ${edgeText(hi)}。两处共贡献 ${newEdges} 对同向。`,
          `把三段内部和两处新接缝合起来，共 ${fixed} + ${newEdges} = ${answer} 对同向。逐列与右邻核对，最右一张没有右邻。`,
        ],
        stepFigures: [
          tracks("原图逐对比较，框出两处接缝", [
            ["卡片", original],
            ["与右邻", relations(original, true)],
          ]),
          tracks("框内卡序倒转，箭头也反向", [
            ["原图", markBlock(original)],
            ["翻后", markBlock(flipped)],
          ]),
          table(
            "核对两处新接缝",
            ["左卡", "右卡", "方向"],
            [
              ["左缝", [flipped[lo - 1], flipped[lo], sameLeft ? "同向*" : "异向*"]],
              ["右缝", [flipped[hi], flipped[hi + 1], sameRight ? "同向*" : "异向*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
];
