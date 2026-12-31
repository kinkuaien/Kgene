import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { sum } from "../labs/math.ts";
import { baseCounts, chromatinSpan, densityModels } from "../labs/molecular-math.ts";
import { bars, int, pairs, parts, tol, type Diagram, type Variants } from "./variant-kit.ts";

const pct = (n: number, total: number) => Math.round((10000 * n) / total) / 100;
function ratio(title: string, unit: string, label: string, n: number, total: number) {
  return graph.table(
    title + "（" + unit + "）",
    ["分子", "其余", "分母", "占比"],
    [[label, [n, total - n, total, pct(n, total).toFixed(2) + "%*"]]],
  );
}
function count(prompt: string, figure: Diagram, hint: string, steps: string[], unit: string, answer: number) {
  return { prompt: prompt + "填整数。", figure, hint, steps, unit, answer, tolerance: 0 };
}

// 用整数先算到百分数的小数点后两位，避免恰好在舍入中点时受浮点误差影响。
function share(
  prompt: string,
  figure: Diagram,
  hint: string,
  steps: string[],
  numerator: number,
  denominator: number,
) {
  const answer = Math.floor((20000 * numerator + denominator) / (2 * denominator)) / 100;
  return {
    prompt: prompt + "填百分号前的数值，保留两位小数。",
    figure,
    hint,
    unit: "%",
    answer,
    tolerance: tol(2),
    steps: [
      ...steps,
      `所求占比为 ${numerator} ÷ ${denominator} × 100%，保留两位小数得 ${answer.toFixed(2)}%。`,
    ],
  };
}

export const evidence: Variants = {
  "C07-U01/q1": {
    title: "按末端个体统计标记比例",
    make(r) {
      const a = int(r, 12, 24),
        b = int(r, 8, 18),
        c = int(r, 9, 21);
      const total = sum([a, b, c]);
      const drill = share(
        `班级的谱系拼图中，甲、乙、丙三支各有 ${a}、${b}、${c} 张末端个体卡。甲和丙的卡全带星标，乙的卡均不带星标。随机等概率抽一张末端卡，抽到星标的概率是多少？`,
        parts("各支末端卡", "张", [
          ["甲支", a],
          ["乙支", b],
          ["丙支", c],
        ]),
        "每张卡被抽到的机会相同，先数卡片，再看哪些支带星标。",
        [
          `三支共有 ${a} + ${b} + ${c} = ${total} 张末端卡。`,
          `星标来自甲和丙，共 ${a} + ${c} = ${a + c} 张，不能用带标分支数代替。`,
        ],
        a + c,
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "三支中共有多少张末端卡带星标？",
            a + c,
            "张",
            [0, 2],
            "抽取单位是卡片，找出带星标的两支。",
            `甲、丙两支的卡都带星标，共 ${a} + ${c} = ${a + c} 张。`,
          ),
        ],
        proof: ratio("星标末端占比", "张", "甲丙合计", a + c, total),
        pitfalls: [
          [pct(2, 3), "检查是否按分支数等分了概率，每张末端卡才是抽取单位。"],
          [pct(b, total), "检查是否选成了无星标的乙支。"],
        ],
      };
    },
  },
  "C07-U02/q2": {
    title: "从甲标记中找出双标比例",
    make(r) {
      const all = int(r, 150, 190),
        a = int(r, 105, 136),
        only = int(r, 12, 32);
      const drill = share(
        `小林整理了 ${all} 张虚拟标记卡，其中 ${a} 张有甲标记。带甲的卡里有 ${only} 张没有乙标记。只看带甲的卡，同时带乙的占百分之几？`,
        bars("逐层筛选的卡数", "张", [
          ["全部", all],
          ["带甲", a],
          ["有甲无乙", only],
        ]),
        "圈定带甲的卡片，再从中扣掉不带乙的卡片。",
        [
          `题目已限定带甲，分母用 ${a} 张，全部 ${all} 张只用于核对范围。`,
          `带甲的卡中有 ${only} 张不带乙，双标卡有 ${a} − ${only} = ${a - only} 张。`,
        ],
        a - only,
        a,
      );
      return {
        ...drill,
        guide: [
          amount(
            "同时带甲、乙标记的卡有多少张？",
            a - only,
            "张",
            [1, 2],
            "只在带甲的卡里排除没有乙的那一组。",
            `从带甲的 ${a} 张中扣除有甲无乙的 ${only} 张，剩 ${a} − ${only} = ${a - only} 张双标卡。`,
          ),
        ],
        proof: ratio("带甲卡中的双标占比", "张", "双标", a - only, a),
        pitfalls: [
          [pct(a - only, all), "检查分母是否限于带甲的卡。"],
          [pct(only, a), "检查是否算成了有甲无乙的比例。"],
        ],
      };
    },
  },
  "C07-U03/q2": {
    title: "合并两页记录算标记相似度",
    make(r) {
      const a = int(r, 14, 28),
        x = int(r, 2, 8),
        b = int(r, 9, 18),
        y = int(r, 3, 9);
      const same = a + b,
        total = sum([a, x, b, y]);
      const drill = share(
        `两份虚拟标记档案按栏比对，首页有 ${a} 栏相同、${x} 栏不同，次页有 ${b} 栏相同、${y} 栏不同。各栏不重复，权重相同。以相同栏占总栏数的百分比计，两份档案的相似度是多少？`,
        parts("两页比对结果", "栏", [
          ["首页同", a],
          ["首页异", x],
          ["次页同", b],
          ["次页异", y],
        ]),
        "每栏计一次。两页栏数可能不同，先合并计数。",
        [
          `两页相同的共有 ${a} + ${b} = ${same} 栏。`,
          `再计入不同的栏，合计 ${same} + ${x} + ${y} = ${total} 栏。相似度只描述这批记录。`,
        ],
        same,
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "按栏计算相似度时，分子应计入多少栏？",
            same,
            "栏",
            [0, 2],
            "每栏权重相同，分别找出两页上相同的栏。",
            `两页没有重复的栏，相同栏共有 ${a} + ${b} = ${same} 栏。`,
          ),
        ],
        proof: ratio("两页合并后的相似度", "栏", "相同", same, total),
        pitfalls: [
          [pct(x + y, total), "检查分子是否用了不同栏数。"],
          [pct(a, a + x), "检查是否漏计了次页的栏。"],
        ],
      };
    },
  },
  "C07-U04/q1": {
    title: "数清长短纸条上的标记拷贝",
    make(r) {
      const full = int(r, 9, 16),
        copies = int(r, 2, 5),
        short = int(r, 3, 7);
      const extra = copies * short,
        total = full + extra;
      const drill = count(
        `黑板上的标记图有一张长条，列出 ${full} 种标记，每种一份。旁边另贴 ${copies} 张相同的短条，每张都列出长条中的 ${short} 种标记，每种也各一份。所有纸条合计有多少份标记拷贝？`,
        pairs("纸条上的标记", [
          ["长条", `${full} 份`],
          ["短条数", `${copies} 张`],
          ["每张短条", `${short} 份`],
        ]),
        "同一种标记出现在不同纸条上，每次出现都计一份。",
        [
          `长条上每种一份，共 ${full} 份。`,
          `短条额外给出 ${copies} × ${short} = ${extra} 份。`,
          `合计 ${full} + ${extra} = ${total} 份拷贝。`,
        ],
        "份",
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "所有短条一共增加了多少份标记拷贝？",
            extra,
            "份",
            [1, 2],
            "同一种标记在几张短条上出现，就计几份。",
            `每张短条有 ${short} 份，${copies} 张共有 ${copies} × ${short} = ${extra} 份。`,
          ),
        ],
        proof: graph.table(
          "各类纸条的拷贝数",
          ["张数", "每张份数", "总份数"],
          [
            ["长条", [1, full, full]],
            ["短条", [copies, short, extra]],
            ["合计", [copies + 1, "—", total + "*"]],
          ],
        ),
        pitfalls: [
          [full + short, "检查是否只计了一张短条。"],
          [full, "检查题目要数标记种类还是所有纸条上的拷贝。"],
        ],
      };
    },
  },
  "C07-U05/q1": {
    title: "求带乙记录中的甲标记比例",
    make(r) {
      const a = int(r, 6, 16),
        b = int(r, 11, 24),
        both = int(r, 17, 30),
        neither = int(r, 2, 12);
      const drill = share(
        `同学给图鉴中的虚拟记录贴甲、乙两种标签。仅甲 ${a} 条，仅乙 ${b} 条，双标 ${both} 条，无标签 ${neither} 条。带乙的记录中，有百分之几也带甲？`,
        parts("标签组合", "条", [
          ["仅甲", a],
          ["仅乙", b],
          ["双标", both],
          ["无标签", neither],
        ]),
        "仅乙和双标都符合带乙的条件。注意所问的条件方向。",
        [
          `带乙的共有 ${b} + ${both} = ${b + both} 条。`,
          `其中符合带甲条件的只有双标的 ${both} 条。仅甲的 ${a} 条不在带乙组内。`,
        ],
        both,
        b + both,
      );
      return {
        ...drill,
        guide: [
          amount(
            "只看带乙的记录，分母里共有多少条？",
            b + both,
            "条",
            [1, 2],
            "带乙的记录中，有些还带甲。",
            `仅乙和双标都带乙，分母为 ${b} + ${both} = ${b + both} 条。`,
          ),
        ],
        proof: ratio("带乙记录中的双标占比", "条", "双标", both, b + both),
        pitfalls: [
          [pct(both, a + both), "检查是否把参照组换成了带甲记录。"],
          [pct(both, a + b + both + neither), "检查是否把无乙记录也放进了分母。"],
        ],
      };
    },
  },
  "C07-U06/q2": {
    title: "统计只改变一个区间的记录",
    make(r) {
      const n = int(r, 110, 160),
        l = int(r, 28, 45),
        right = int(r, 24, 37),
        both = int(r, 0, 10);
      const one = l + right - 2 * both;
      const drill = count(
        `课堂的三标记图有 ${n} 行。左区间变色的有 ${l} 行，右区间变色的有 ${right} 行，两边都变色的有 ${both} 行，已计入左右两栏。恰好一个区间变色的有多少行？`,
        bars("区间变色记录", "行", [
          ["总行数", n],
          ["左区间", l],
          ["右区间", right],
          ["两边", both],
        ]),
        "把两边都变色的行分别从左栏和右栏中划掉。",
        [
          `只有左边变色的有 ${l} − ${both} = ${l - both} 行。`,
          `只有右边变色的有 ${right} − ${both} = ${right - both} 行。`,
          `这两组互斥，合计 ${l - both} + ${right - both} = ${one} 行。`,
        ],
        "行",
        one,
      );
      return {
        ...drill,
        guide: [
          amount(
            "只有左区间变色的有多少行？",
            l - both,
            "行",
            [1, 3],
            "左栏已经包含两边都变色的行。",
            `从左栏扣除两边都变色的行，只剩 ${l} − ${both} = ${l - both} 行。`,
          ),
        ],
        proof: graph.path(
          "合并两组互斥记录",
          [
            ["仅左", l - both + " 行"],
            ["仅右", right - both + " 行"],
            ["恰有一侧", one + " 行"],
          ],
          [2],
        ),
        pitfalls: [
          [l + right - both, "检查是否只扣了一次重叠，双侧变色的行不能保留。"],
          [both, "检查是否把两边同时变色当成了恰好一边变色。"],
        ],
      };
    },
  },

  "C08-U01/q1": {
    title: "按同一示踪标记计算信号占比",
    make(r) {
      const inside = int(r, 125, 210),
        outside = int(r, 25, 55),
        other = int(r, 220, 310);
      const drill = share(
        `展板用色格表示虚拟示踪结果。蓝标在细胞图标内有 ${inside} 格，图标外有 ${outside} 格，另有橙标共 ${other} 格。蓝标信号全部记入这两处。蓝标中落在图标内的占百分之几？`,
        bars("展板信号", "格", [
          ["内侧蓝标", inside],
          ["外侧蓝标", outside],
          ["全部橙标", other],
        ]),
        "分子与分母应取同一种颜色，先合计这种颜色的全部信号。",
        [
          `蓝标合计 ${inside} + ${outside} = ${inside + outside} 格，排除橙标的 ${other} 格。`,
          `所问位置是图标内，取其中的 ${inside} 格。这个比例描述蓝标的分布。`,
        ],
        inside,
        inside + outside,
      );
      return {
        ...drill,
        guide: [
          amount(
            "计算蓝标的内侧占比，分母应有多少格？",
            inside + outside,
            "格",
            [0, 1],
            "先按颜色筛选，再合并图标内外的信号。",
            `蓝标分布在内外两处，共 ${inside} + ${outside} = ${inside + outside} 格。`,
          ),
        ],
        proof: ratio("蓝标内部的分布", "格", "内侧", inside, inside + outside),
        pitfalls: [
          [pct(inside, inside + outside + other), "检查分母中是否混入了橙标。"],
          [pct(outside, inside + outside), "检查是否把外侧当成了目标区域。"],
        ],
      };
    },
  },
  "C08-U02/q2": {
    title: "筛出能区分两种预测的记录",
    make(r) {
      const all = int(r, 125, 180),
        same = int(r, 26, 44),
        missing = int(r, 0, 14);
      const mixed = all - same;
      const drill = share(
        `读书会有 ${all} 张虚拟亲子卡。一种假说预测子代类型随亲代 RNA，另一种预测随亲代外壳。亲代两项同型的有 ${same} 张，其余均异型。异型卡中有 ${missing} 张缺子代类型，其他记录完整。能用子代记录区分两种预测的卡占全部卡的百分之几？`,
        bars("亲子卡清点", "张", [
          ["全部", all],
          ["同型", same],
          ["异型缺项", missing],
        ]),
        "先判断两种预测何时不同，再检查是否有子代记录可核对。",
        [
          `同型时两种预测一致，异型卡有 ${all} − ${same} = ${mixed} 张。`,
          `缺子代记录的卡无法核对，能比较的有 ${mixed} − ${missing} = ${mixed - missing} 张。分母仍是全部 ${all} 张。`,
        ],
        mixed - missing,
        all,
      );
      return {
        ...drill,
        guide: [
          amount(
            "亲代两项异型且有子代记录的卡有多少张？",
            mixed - missing,
            "张",
            [0, 1, 2],
            "先筛出两种预测不同的卡，再检查能否核对预测。",
            `先排除同型卡，再扣掉异型缺项卡，剩 ${all} − ${same} − ${missing} = ${mixed - missing} 张。`,
          ),
        ],
        proof: ratio("完整异型卡占全部的比例", "张", "完整异型", mixed - missing, all),
        pitfalls: [
          [pct(mixed, all), "检查异型卡中是否还有缺项记录。"],
          [pct(mixed - missing, mixed), "检查分母是否应包含同型卡。"],
        ],
      };
    },
  },
  "C08-U03/q1": {
    title: "由两段碱基对数估算螺旋轴长",
    make(r) {
      const a = int(r, 180, 250),
        b = int(r, 600, 750),
        bp = a + b;
      const answer = (bp * 34) / 100;
      const frontNm = (a * 34) / 100;
      return {
        guide: [
          amount(
            "只看前段，它沿螺旋轴占多少纳米？",
            frontNm,
            "nm",
            [0, 2],
            "一对碱基在轴上只占一个位置。",
            `前段有 ${a} 对，轴长约为 ${a} × 0.34 = ${frontNm} nm。`,
            Number.isInteger(frontNm) ? undefined : 2,
          ),
        ],
        proof: graph.path(
          "两段合并换算轴长",
          [
            ["合计", bp + " bp"],
            ["每对", "0.34 nm"],
            ["轴长", answer.toFixed(2) + " nm"],
          ],
          [2],
        ),
        pitfalls: [
          [(bp * 68) / 100, "检查是否把双链两侧的位置重复计入了轴长。"],
          [(b * 34) / 100, "检查是否只换算了后段的长度。"],
        ],
        prompt: `模型课上，一段笔直的 B 型 DNA 在图上分成相邻且不重叠的两段，分别为 ${a} bp 和 ${b} bp。按每对碱基沿轴占 0.34 nm 估算，整段轴长是多少纳米？保留两位小数。`,
        figure: pairs("轴长换算条件", [
          ["前段", `${a} bp`],
          ["后段", `${b} bp`],
          ["轴向间距", "0.34 nm/bp"],
        ]),
        unit: "nm",
        answer,
        tolerance: tol(2),
        hint: "一对碱基在轴上只占一个位置。先把两段的碱基对数相加。",
        steps: [
          `两段首尾相接，共 ${a} + ${b} = ${bp} bp。`,
          `两条链并排，每对只计一次轴向间距，换算系数为 0.34 nm/bp。`,
          `整段轴长约为 ${bp} × 0.34 = ${answer.toFixed(2)} nm。`,
        ],
      };
    },
  },
  "C08-U03/q2": {
    title: "由单链计数推算双链中的 G 占比",
    make(r) {
      const bp = 200,
        a = 2 * int(r, 19, 36),
        t = 2 * int(r, 17, 32);
      const { gc, total } = baseCounts(bp, (100 * (bp - a - t)) / bp);
      const drill = share(
        `课堂配对图有 ${bp} bp，只含标准的 A 与 T、G 与 C 配对。上链有 ${a} 个 A 和 ${t} 个 T。双链中 G 占全部核苷酸的百分之几？`,
        pairs("配对图读数", [
          ["双链长度", `${bp} bp`],
          ["上链 A", `${a} 个`],
          ["上链 T", `${t} 个`],
        ]),
        "上链的每个 A 或 T 都对应一对 AT。每对 GC 恰好贡献一个 G。",
        [
          `上链的 A 和 T 共对应 ${a} + ${t} = ${a + t} 对 AT。`,
          `其余 ${bp} − ${a + t} = ${gc} 对为 GC，双链共有 ${gc} 个 G。`,
          `两条链共有 2 × ${bp} = ${total} 个核苷酸。`,
        ],
        gc,
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "图中有多少对 GC？",
            gc,
            "对",
            [0, 1, 2],
            "上链的每个 A 或 T 都能确定一对 AT。",
            `上链的 A 和 T 对应 ${a} + ${t} = ${a + t} 对 AT。其余 ${bp} − ${a + t} = ${gc} 对都是 GC。`,
          ),
        ],
        proof: ratio("双链中 G 的占比", "个", "G", gc, total),
        pitfalls: [
          [pct(gc, bp), "检查分母是否只数了一条链。"],
          [pct(a + t, total), "检查是否把 AT 对数当成了 G 的个数。"],
        ],
      };
    },
  },
  "C08-U04/q0": {
    title: "从茎区配对数求未配对位置",
    make(r) {
      const n = int(r, 81, 120),
        a = int(r, 5, 11),
        b = int(r, 4, 9),
        c = int(r, 3, 7);
      const stems = a + b + c,
        free = n - 2 * stems;
      const drill = count(
        `一张虚拟单链 RNA 折叠图有 ${n} 个核苷酸。三段茎分别有 ${a}、${b}、${c} 对碱基，各对不共用位置，图中没有其他配对。未配对的核苷酸有多少个？`,
        pairs("折叠图标注", [
          ["全链", `${n} 个`],
          ["甲茎", `${a} 对`],
          ["乙茎", `${b} 对`],
          ["丙茎", `${c} 对`],
        ]),
        "这是一条链内部的配对，配对数要换成被占用的位置数。",
        [
          `三段茎共有 ${a} + ${b} + ${c} = ${stems} 对。`,
          `每对占两个位置，已配对的有 2 × ${stems} = ${2 * stems} 个。`,
          `未配对的还有 ${n} − ${2 * stems} = ${free} 个。`,
        ],
        "个",
        free,
      );
      return {
        ...drill,
        guide: [
          amount(
            "三段茎的配对共占用了多少个核苷酸？",
            2 * stems,
            "个",
            [1, 2, 3],
            "每对碱基占用同一条链上的两个位置。",
            `三段茎的配对互不重叠，共占 2 × (${a} + ${b} + ${c}) = ${2 * stems} 个核苷酸。`,
          ),
        ],
        proof: graph.path(
          "从配对数换算占用位置",
          [
            ["三段合计", stems + " 对"],
            ["已占", 2 * stems + " 个"],
            ["未配对", free + " 个"],
          ],
          [2],
        ),
        pitfalls: [
          [n - stems, "检查每对是否只扣掉了一个位置。"],
          n === 3 * stems
            ? [stems, "检查是否只合计了三段茎的配对数。"]
            : [2 * stems, "检查所求是已配对还是未配对的位置。"],
        ],
      };
    },
  },
  "C08-U05/q1": {
    title: "清点两排核小体核心中的 H3",
    make(r) {
      const a = int(r, 8, 21),
        b = int(r, 6, 18),
        cores = a + b;
      const total = chromatinSpan(cores, 0).histones;
      const drill = count(
        `模型架上两排完整的核小体核心分别有 ${a} 个和 ${b} 个。每个核心含四种核心组蛋白，每种各两份，H3 是其中一种。两排共代表多少个 H3 分子？`,
        parts("两排完整核心", "个", [
          ["上排", a],
          ["下排", b],
        ]),
        "先合并两排核心数。H3 只占四种等量核心组蛋白中的一种。",
        [
          `两排合计 ${a} + ${b} = ${cores} 个核心。`,
          `每个核心有 4 × 2 = 8 个核心组蛋白分子，两排共有 ${cores} × 8 = ${total} 个。`,
          `四种等量，其中 H3 有 ${total} ÷ 4 = ${total / 4} 个。`,
        ],
        "个",
        total / 4,
      );
      return {
        ...drill,
        guide: [
          amount(
            "四种核心组蛋白一起算，两排共有多少个分子？",
            total,
            "个",
            [0, 1],
            "先看一个核心里四种蛋白各有几份，再按核心数计算。",
            `每个核心有 4 × 2 = 8 个分子，两排共有 (${a} + ${b}) × 8 = ${total} 个。`,
          ),
        ],
        proof: graph.path(
          "从核心总数分到 H3",
          [
            ["两排合计", cores + " 个核心"],
            ["四种合计", total + " 个"],
            ["H3", total / 4 + " 个"],
          ],
          [2],
        ),
        pitfalls: [
          [total, "检查是否把四种蛋白都计入了 H3。"],
          [cores, "检查每个核心中同一种蛋白有几份。"],
        ],
      };
    },
  },
  "C08-U05/q2": {
    title: "扣除核心区求平均连接长度",
    make(r) {
      const n = 2 * int(r, 5, 14) + 1,
        gaps = n - 1,
        avg = int(r, 32, 65) + int(r, 0, 1) / 2;
      const { wrapped, free, bp } = chromatinSpan(n, avg);
      return {
        guide: [
          amount(
            "扣除所有核心区，连接 DNA 共占多少 bp？",
            free,
            "bp",
            [0, 1, 2],
            "从全长中扣除每个核心占用的长度。",
            `核心区共占 ${n} × 147 = ${wrapped} bp，连接区共占 ${bp} − ${wrapped} = ${free} bp。`,
          ),
          amount(
            "相邻核心之间共有几段连接 DNA？",
            gaps,
            "段",
            [1],
            "在直线上从第一个核心走到最后一个，数一数跨过几处间隔。",
            `从第二个核心起，每个核心前有一段连接 DNA，共 ${n} − 1 = ${gaps} 段。`,
          ),
        ],
        proof: graph.path(
          "按间隔数分摊连接长度",
          [
            ["核心占用", wrapped + " bp"],
            ["连接总长", free + " bp"],
            ["间隔数", gaps + " 段"],
            ["每段", avg.toFixed(1) + " bp"],
          ],
          [3],
        ),
        pitfalls: [
          [Math.round((10 * free) / n) / 10, "检查是否在末个核心之后多算了一个间隔。"],
          [free, "检查连接区总长是否还要按段数平均。"],
        ],
        prompt: `展板上的直线片段全长 ${bp} bp，含 ${n} 个完整核心区，每个占 147 bp。相邻核心区之间各有一段连接 DNA，首尾两端没有额外连接段。每段连接 DNA 平均多长？以 bp 计，保留一位小数。`,
        figure: pairs("片段标注", [
          ["全长", `${bp} bp`],
          ["核心区", `${n} 个`],
          ["每个核心", "147 bp"],
        ]),
        hint: "把核心区看成一排珠子，只数相邻珠子之间的空隙。",
        unit: "bp",
        answer: avg,
        tolerance: tol(1),
        steps: [
          `核心区共占 ${n} × 147 = ${wrapped} bp。`,
          `连接段合计 ${bp} − ${wrapped} = ${free} bp。`,
          `两端没有连接段，中间只有 ${n} − 1 = ${gaps} 段。`,
          `平均每段长 ${free} ÷ ${gaps} = ${avg.toFixed(1)} bp。`,
        ],
      };
    },
  },
  "C08-U06/q1": {
    title: "合计两幅染色体图的端粒数",
    make(r) {
      const a = 2 * int(r, 3, 9),
        b = 2 * int(r, 4, 12),
        strands = a + 2 * b;
      const drill = count(
        `两张细胞示意图中，甲图有 ${a} 条未复制的染色体，每条含一条染色单体。乙图有 ${b} 条已复制的染色体，每条含两条尚未分开的姐妹染色单体。每条染色单体均为线性，两端各有一个端粒。两图合计画了多少个端粒？`,
        bars("各图染色体数", "条", [
          ["甲图", a],
          ["乙图", b],
        ]),
        "按线性染色单体数末端，先把两图的染色体数分别换算。",
        [
          `甲图有 ${a} 条染色单体，乙图有 2 × ${b} = ${2 * b} 条。`,
          `两图合计 ${a} + ${2 * b} = ${strands} 条线性染色单体。`,
          `每条有两个端粒，共 ${strands} × 2 = ${2 * strands} 个。`,
        ],
        "个",
        2 * strands,
      );
      return {
        ...drill,
        guide: [
          amount(
            "乙图中的染色体共含多少条染色单体？",
            2 * b,
            "条",
            [1],
            "乙图里的姐妹染色单体还连在一起，计数时要分别数。",
            `乙图每条染色体含两条姐妹染色单体，共 ${b} × 2 = ${2 * b} 条。`,
          ),
        ],
        proof: graph.table(
          "按染色单体数清点端粒",
          ["染色单体数", "端粒数"],
          [
            ["甲图", [a, 2 * a]],
            ["乙图", [2 * b, 4 * b]],
            ["合计", [strands, 2 * strands + "*"]],
          ],
        ),
        pitfalls: [
          [2 * (a + b), "检查乙图每条染色体是否按两条单体计算。"],
          [strands, "检查每条线性单体是否计入了两端。"],
        ],
      };
    },
  },

  "C09-U01/q1": {
    title: "由旧链数推算全轻双链数",
    make(r) {
      const n = int(r, 7, 16),
        rounds = int(r, 1, 6);
      const model = densityModels(rounds),
        total = n * model.total,
        mixed = n * model.mixed,
        light = n * model.light;
      const drill = count(
        `课堂用深浅两色纸带表示半保留复制。最初有 ${n} 个全重双链，每轮所有双链同步加倍，旧链完整保留，新链全轻。经过 ${rounds} 轮后，全轻双链有多少个？`,
        pairs("纸带模型起点", [
          ["全重双链", `${n} 个`],
          ["已过轮数", `${rounds} 轮`],
        ]),
        "从首轮起，原有重链分居不同双链。先数所有双链，再扣除含重链的双链。",
        [
          `每轮加倍，双链共有 ${n} × 2^${rounds} = ${total} 个。`,
          `最初有 ${n} × 2 = ${mixed} 条重链，首轮后它们分别留在 ${mixed} 个一重一轻双链中。`,
          `其余 ${total} − ${mixed} = ${light} 个双链全轻。`,
        ],
        "个",
        light,
      );
      return {
        ...drill,
        guide: [
          amount(
            "末轮结束时，所有类型的双链共有多少个？",
            total,
            "个",
            [0, 1],
            "每过一轮，图中全部双链的数量都翻倍。",
            `从 ${n} 个双链开始，经过 ${rounds} 轮共有 ${n} × 2^${rounds} = ${total} 个双链。`,
          ),
          amount(
            "末轮有多少个双链仍带重链？",
            mixed,
            "个",
            [0, 1],
            "沿原来的每条重链追踪。首轮之后，同一双链里还能有两条重链吗？",
            `最初有 ${n} × 2 = ${mixed} 条重链。首轮起每条重链各配一条轻链，末轮仍分布在 ${mixed} 个双链中。`,
          ),
        ],
        proof: graph.path(
          "末轮双链中扣除混合型",
          [
            ["双链总数", total + " 个"],
            ["一重一轻", mixed + " 个"],
            ["全轻", light + " 个"],
          ],
          [2],
        ),
        pitfalls: [
          [total - n, "检查起始双链中的两条重链是否分别计数。"],
          [total, "检查末轮是否还含有一重一轻的双链。"],
        ],
      };
    },
  },
  "C09-U01/q2": {
    title: "由轻重双链分布反推复制轮数",
    make(r) {
      const n = int(r, 8, 22),
        rounds = int(r, 2, 7),
        { mixed, light } = densityModels(rounds);
      const hybrid = n * mixed,
        pure = n * light,
        total = hybrid + pure;
      const drill = count(
        `一张纸带模型的终局图中有 ${hybrid} 个一重一轻双链和 ${pure} 个全轻双链，没有其他类型。第零轮全部为全重双链，以后同步半保留复制，新链全轻，旧链不丢失。终局图对应第几轮？`,
        parts("终局双链分布", "个", [
          ["一重一轻", hybrid],
          ["全轻", pure],
        ]),
        "每个混合双链保留一条重链。由重链总数可以还原第零轮的双链数。",
        [
          `每个起始双链含两条重链，起始双链有 ${hybrid} ÷ 2 = ${n} 个。`,
          `终局共有 ${hybrid} + ${pure} = ${total} 个双链。`,
          `终局是起始的 ${total} ÷ ${n} = ${total / n} 倍。`,
          `每轮翻倍，2^${rounds} = ${total / n}，对应第 ${rounds} 轮。`,
        ],
        "轮",
        rounds,
      );
      return {
        ...drill,
        guide: [
          amount(
            "第零轮有多少个全重双链？",
            n,
            "个",
            [0],
            "终局每个混合双链保留一条重链，起点每个双链含两条重链。",
            `终局保存的 ${hybrid} 条重链在第零轮两两配对，对应 ${hybrid} ÷ 2 = ${n} 个全重双链。`,
          ),
          amount(
            "终局双链总数是第零轮的多少倍？",
            total / n,
            "倍",
            [0, 1],
            "把终局两类双链合起来，再与还原出的起始数量比较。",
            `终局共 ${hybrid} + ${pure} = ${total} 个双链，是起始的 ${total} ÷ ${n} = ${total / n} 倍。`,
          ),
        ],
        proof: graph.path(
          "从首尾双链数找翻倍次数",
          [
            ["起始", n + " 个"],
            ["终局", total + " 个"],
            ["倍数", total / n + " 倍"],
            ["翻倍次数", rounds + " 轮"],
          ],
          [3],
        ),
        pitfalls: [
          [rounds - 1, "检查是否直接把混合双链数当作起始双链数。"],
          [total / n, "检查是否把增长倍数当成了翻倍次数。"],
        ],
      };
    },
  },
  "C09-U02/q1": {
    title: "按两端距离判断完成时间",
    make(r) {
      const speed = int(r, 3, 6),
        left = speed * int(r, 16, 36),
        right = speed * int(r, 16, 36);
      const a = left / speed,
        b = right / speed,
        time = Math.max(a, b);
      const drill = count(
        `棋盘模拟线段上的双向复制。起点到左端 ${left} 格，到右端 ${right} 格。两枚代表复制叉的棋子同时向两端出发，每枚每拍走 ${speed} 格，到端点就停。两枚都到达端点共需多少拍？`,
        pairs("棋盘距离与速度", [
          ["向左", `${left} 格`],
          ["向右", `${right} 格`],
          ["每枚速度", `${speed} 格/拍`],
        ]),
        "分别算出到达两个端点的时刻，两枚棋子在同一段时间内移动。",
        [
          `左行棋子用时 ${left} ÷ ${speed} = ${a} 拍。`,
          `右行棋子用时 ${right} ÷ ${speed} = ${b} 拍。`,
          `两枚同时出发，取 ${a} 和 ${b} 中的最大值，共需 ${time} 拍。`,
        ],
        "拍",
        time,
      );
      return {
        ...drill,
        guide: [
          decide(
            "分别求出两枚棋子到达端点的用时后，该怎样确定全部完成的时刻？",
            ["将两段用时相加", "取两段用时的最大值"],
            1,
            [0, 1, 2],
            "两枚棋子共用同一个起始时刻。想一想它们的移动时间是否重叠。",
            left === right
              ? "两边距离相等，速度相同，两枚棋子同时出发、同时到达，这段时间只计一次。"
              : `两枚棋子同时出发且速度相同，向${left < right ? "左" : "右"}的棋子先到。它的用时已经包含在另一枚的用时内。`,
          ),
        ],
        proof: graph.bars(
          "两端到达时间与总用时",
          "拍",
          [
            ["向左", a],
            ["向右", b],
            ["全部完成", time],
          ],
          [2],
        ),
        pitfalls: [
          [a + b, "检查两枚棋子是否同时出发。"],
          [Math.min(a, b), "检查先到一端时另一枚是否也已到达。"],
        ],
      };
    },
  },
  "C09-U02/q2": {
    title: "扣除相遇和到端的复制叉",
    make(r) {
      const n = int(r, 11, 18),
        meetings = int(r, 1, 4),
        ends = int(r, 1, 2);
      const active = 2 * n - 2 * meetings - ends;
      const drill = count(
        `纸面动画中，一条线段上有 ${n} 个双向起点，每处同时出现两只复制叉。暂停时已有 ${meetings} 处相邻复制泡汇合，每处停下两只叉。另有 ${ends} 只叉到达线段端点而停止，其余仍在移动。活跃的叉还有多少只？`,
        pairs("暂停画面记录", [
          ["双向起点", `${n} 个`],
          ["汇合", `${meetings} 处`],
          ["到端", `${ends} 只`],
        ]),
        "一次汇合涉及相向的两只叉，到端的叉按只计。",
        [
          `起初有 2 × ${n} = ${2 * n} 只叉。`,
          `汇合停下 2 × ${meetings} = ${2 * meetings} 只，另有 ${ends} 只到端。`,
          `仍活跃的有 ${2 * n} − ${2 * meetings} − ${ends} = ${active} 只。`,
        ],
        "只",
        active,
      );
      return {
        ...drill,
        guide: [
          amount(
            "汇合和到端合计让多少只复制叉停下？",
            2 * meetings + ends,
            "只",
            [1, 2],
            "汇合按处记录，到端已经按只记录。",
            `每处汇合停下两只叉，再计入到端的叉，共 2 × ${meetings} + ${ends} = ${2 * meetings + ends} 只。`,
          ),
        ],
        proof: graph.path(
          "从起点总叉数扣除停止数",
          [
            ["初始", 2 * n + " 只"],
            ["汇合停止", 2 * meetings + " 只"],
            ["到端停止", ends + " 只"],
            ["活跃", active + " 只"],
          ],
          [3],
        ),
        pitfalls: [
          [2 * n - meetings - ends, "检查每次汇合是否有两只叉停止。"],
          meetings === ends
            ? [2 * n, "检查是否扣除了汇合和到端停止的叉。"]
            : [active + ends, "检查是否漏扣了到达端点的叉。"],
        ],
      };
    },
  },
  "C09-U03/q1": {
    title: "按保留的外显子计算转录本长度",
    make(r) {
      const a = int(r, 72, 98),
        b = int(r, 40, 65),
        c = int(r, 52, 80),
        d = int(r, 86, 121),
        introns = int(r, 310, 460);
      const exons = sum([a, b, c, d]),
        retained = exons - b;
      const drill = count(
        `教室墙图把一条前体 mRNA 的外显子依次标为甲、乙、丙、丁，长度依次为 ${a}、${b}、${c}、${d} 个核苷酸。内含子共 ${introns} 个核苷酸。图中成熟转录本跳过乙，保留其余外显子，所有内含子均已去除。不计帽和尾，共保留多少个核苷酸？`,
        parts("前体各部分长度", "个核苷酸", [
          ["甲", a],
          ["乙", b],
          ["丙", c],
          ["丁", d],
          ["内含子", introns],
        ]),
        "把内含子与被跳过的外显子分开标记，避免重复扣除。",
        [
          `四段外显子共 ${a} + ${b} + ${c} + ${d} = ${exons} 个核苷酸。`,
          `前体总长 ${exons} + ${introns} = ${exons + introns} 个，去掉全部内含子后剩下 ${exons} 个。`,
          `再扣去乙段，成熟转录本保留 ${exons} − ${b} = ${retained} 个核苷酸。`,
        ],
        "个",
        retained,
      );
      return {
        ...drill,
        guide: [
          amount(
            "只扣除内含子，暂时保留乙段，还剩多少个核苷酸？",
            exons,
            "个",
            [0, 1, 2, 3],
            "找出前体中属于外显子的所有区段。",
            `乙段也属于外显子，四段共 ${a} + ${b} + ${c} + ${d} = ${exons} 个核苷酸。`,
          ),
        ],
        proof: graph.path(
          "逐步扣除未保留的核苷酸",
          [
            ["前体", exons + introns + " 个"],
            ["去内含子后", exons + " 个"],
            ["再去乙段", retained + " 个"],
          ],
          [2],
        ),
        pitfalls: [
          [exons, "检查保留区段中是否仍包含乙段。"],
          [retained + introns, "检查内含子是否全部扣除。"],
        ],
      };
    },
  },
  "C09-U04/q1": {
    title: "清点尚未归档的同义密码子",
    make(r) {
      const first = int(r, 3, 7),
        second = int(r, 4, 12),
        filed = first + second,
        left = 64 - 3 - 20 - filed;
      const drill = count(
        `同学把标准遗传密码表的 64 种三联体各做成一张卡。先把 3 张终止卡放到一旁，再为 20 种常见氨基酸各选一张代表卡。从剩下的有义卡中分两批归档，第一批 ${first} 张，第二批 ${second} 张，互不重复。还有多少张有义卡未归档且未选作代表？`,
        bars("卡片清点记录", "张", [
          ["全部", 64],
          ["终止", 3],
          ["代表", 20],
          ["首批归档", first],
          ["次批归档", second],
        ]),
        "先区分终止与有义，再按氨基酸种类扣掉代表卡。每种氨基酸的同义卡数可以不同。",
        [
          `去掉终止卡，有义卡共有 64 − 3 = 61 张。`,
          `每种氨基酸选一张后，剩 61 − 20 = 41 张同义卡。`,
          `两批共归档 ${first} + ${second} = ${filed} 张，还剩 41 − ${filed} = ${left} 张。`,
        ],
        "张",
        left,
      );
      return {
        ...drill,
        guide: [
          amount(
            "第一批归档后，尚未归档且没有选作代表的有义卡还有多少张？",
            64 - 3 - 20 - first,
            "张",
            [0, 1, 2, 3],
            "把终止卡、代表卡和第一批归档卡分开扣除。",
            `从全部卡中依次扣除这三组，还剩 64 − 3 − 20 − ${first} = ${64 - 3 - 20 - first} 张。`,
          ),
        ],
        proof: graph.path(
          "逐项扣除已分配的卡片",
          [
            ["有义卡", "61 张"],
            ["扣除代表后", "41 张"],
            ["两批归档", filed + " 张"],
            ["剩余", left + " 张"],
          ],
          [3],
        ),
        pitfalls: [
          [left + 3, "检查是否混入了终止卡。"],
          [left + 20, "检查是否扣除了每种氨基酸的代表卡。"],
        ],
      };
    },
  },
  "C09-U05/q1": {
    title: "由两段翻译记录合计肽键数",
    make(r) {
      const a = 3 * int(r, 45, 60),
        b = 3 * int(r, 64, 82),
        codons = (a + b) / 3,
        bonds = codons - 4;
      const drill = count(
        `两张独立的翻译示意卡从起始密码子首位到终止密码子末位分别长 ${a} 和 ${b} 个核苷酸。每三个核苷酸为一个密码子，每张仅末尾一个终止信号，各对应一条未加工的线性多肽。两条多肽合计有多少个肽键？`,
        bars("两段翻译范围", "个核苷酸", [
          ["甲卡", a],
          ["乙卡", b],
        ]),
        "两张卡各有一个终止信号。每条链的肽键数分别比残基数少一个。",
        [
          `两段合计有 (${a} + ${b}) ÷ 3 = ${codons} 个密码子。`,
          `两处终止信号都不贡献残基，共有 ${codons} − 2 = ${codons - 2} 个残基。`,
          `两条链之间没有肽键，合计 ${codons - 2} − 2 = ${bonds} 个肽键。`,
        ],
        "个",
        bonds,
      );
      return {
        ...drill,
        guide: [
          amount(
            "两条多肽合计有多少个氨基酸残基？",
            codons - 2,
            "个",
            [0, 1],
            "每三个核苷酸对应一个密码子。两张卡的终止信号都不贡献残基。",
            `两张卡共有 (${a} + ${b}) ÷ 3 = ${codons} 个密码子，去掉两个终止信号，得到 ${codons} − 2 = ${codons - 2} 个残基。`,
          ),
        ],
        proof: graph.table(
          "分链清点残基和肽键",
          ["密码子", "残基", "肽键"],
          [
            ["甲", [a / 3, a / 3 - 1, a / 3 - 2]],
            ["乙", [b / 3, b / 3 - 1, b / 3 - 2]],
            ["合计", [codons, codons - 2, bonds + "*"]],
          ],
        ),
        pitfalls: [
          [codons - 2, "检查是否停在了残基总数，还需逐链数相邻连接。"],
          [codons - 3, "检查是否把两条独立的链当成一条连续的链。"],
        ],
      };
    },
  },
  "C09-U05/q2": {
    title: "从延伸次数合计新生链残基",
    make(r) {
      const a = int(r, 9, 27),
        b = int(r, 12, 35),
        total = a + b + 2;
      const drill = count(
        `课堂动画并排展示两个核糖体。每个起始时 P 位已有一个残基，之后甲完成 ${a} 次、乙完成 ${b} 次延伸，每次延伸都增加一个残基并移位。两者均未终止，两条新生链上共有多少个残基？`,
        bars("已完成的延伸循环", "次", [
          ["甲", a],
          ["乙", b],
        ]),
        "把每条链的起始残基算进去，移位不额外增加残基。",
        [
          `甲链有 1 + ${a} = ${a + 1} 个残基。`,
          `乙链有 1 + ${b} = ${b + 1} 个残基。`,
          `两条链合计 ${a + 1} + ${b + 1} = ${total} 个残基。`,
        ],
        "个",
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "完成图中的延伸后，仅甲链上有多少个残基？",
            a + 1,
            "个",
            [0],
            "从第一次延伸前 P 位已有的残基开始数。",
            `甲链起始时已有一个残基，每轮延伸再增加一个，共 1 + ${a} = ${a + 1} 个。`,
          ),
        ],
        proof: graph.table(
          "起始与延伸分别计数",
          ["起始残基", "增加残基", "残基总数"],
          [
            ["甲", [1, a, a + 1]],
            ["乙", [1, b, b + 1]],
            ["合计", [2, a + b, total + "*"]],
          ],
        ),
        pitfalls: [
          [a + b, "检查是否漏计了起始时已有的残基。"],
          [a + b + 1, "检查两条链是否各自都有起始残基。"],
        ],
      };
    },
  },
  "C09-U06/q2": {
    title: "合并两类活动记录并去重",
    make(r) {
      const all = int(r, 241, 320),
        a = int(r, 105, 125),
        b = int(r, 103, 115),
        both = int(r, 0, 42);
      const union = a + b - both;
      const drill = share(
        `小组读一张虚拟图谱，共有 ${all} 个区域，其中 ${a} 个有转录记录，${b} 个有蛋白质结合记录，${both} 个同时出现在两份记录里。至少有一种活动记录的区域占全部区域的百分之几？`,
        bars("图谱区域数", "个", [
          ["全部", all],
          ["转录", a],
          ["结合", b],
          ["两者兼有", both],
        ]),
        "至少一种包括两者兼有。先合计两栏，再找被重复计算的部分。",
        [
          `直接相加得到 ${a} + ${b} = ${a + b} 次记录。`,
          `兼有两种记录的区域各多计了一次，去重后为 ${a + b} − ${both} = ${union} 个区域。`,
        ],
        union,
        all,
      );
      return {
        ...drill,
        guide: [
          amount(
            "合并两份记录并去重后，涉及多少个不同区域？",
            union,
            "个",
            [1, 2, 3],
            "两份记录里都有的区域在合并后要保留一次。",
            `两栏相加会重复计入兼有两种记录的区域，去重后有 ${a} + ${b} − ${both} = ${union} 个区域。`,
          ),
        ],
        proof: ratio("有活动记录的区域占比", "个", "去重后", union, all),
        pitfalls: [
          [pct(a + b, all), "检查同时出现的区域是否重复计数。"],
          [pct(both, all), "检查是否把至少有一项理解成了两项兼有。"],
        ],
      };
    },
  },

  "C10-U01/q1": {
    title: "按每格拷贝数计算变异比例",
    make(r) {
      const zero = int(r, 145, 230),
        one = int(r, 62, 96),
        two = int(r, 5, 10);
      const total = zero + one + two,
        variant = one + 2 * two;
      const drill = share(
        `虚拟组织拼图每格代表一个二倍体细胞，所看位点每格都有两份拷贝。无变异拷贝的有 ${zero} 格，恰有一份变异的有 ${one} 格，两份均为变异的有 ${two} 格。变异拷贝占全部拷贝的百分之几？`,
        parts("按变异份数分格", "格", [
          ["无变异", zero],
          ["一份", one],
          ["两份", two],
        ]),
        "先数所有格里的拷贝，再按每组一格能贡献的变异份数加权。",
        [
          `拼图共 ${zero} + ${one} + ${two} = ${total} 格，拷贝总数为 2 × ${total} = ${2 * total} 份。`,
          `无变异组贡献零份，其余两组合计 ${one} + 2 × ${two} = ${variant} 份变异拷贝。`,
        ],
        variant,
        2 * total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "拼图里共有多少份变异拷贝？",
            variant,
            "份",
            [1, 2],
            "每格按其中的变异份数计，注意两份都变异的那一组。",
            `一份变异的每格计一份，两份都变异的每格计两份，共 ${one} + 2 × ${two} = ${variant} 份。`,
          ),
          amount(
            "计算占比时，分母应有多少份拷贝？",
            2 * total,
            "份",
            [0, 1, 2],
            "没有变异的格子也含有这个位点的两份拷贝。",
            `每格两份，三组共有 2 × (${zero} + ${one} + ${two}) = ${2 * total} 份拷贝。`,
          ),
        ],
        proof: ratio("按拷贝数计算变异占比", "份", "变异", variant, 2 * total),
        pitfalls: [
          [pct(one + two, total), "检查是否算成了带变异的细胞比例。"],
          [pct(one + two, 2 * total), "检查两份都变异的格子是否只贡献了一份。"],
        ],
      };
    },
  },
  "C10-U02/q1": {
    title: "由重复次数求编码区长度差",
    make(r) {
      const before = int(r, 5, 13),
        after = before + int(r, 8, 17),
        diff = after - before;
      const drill = count(
        `两张虚拟编码区长度图中，短版有 ${before} 个完整重复单位，长版有 ${after} 个。每个单位恰好对应一个有义密码子，含三个核苷酸，其余部分完全相同。长版多出多少个核苷酸？`,
        bars("两版重复单位数", "个", [
          ["短版", before],
          ["长版", after],
        ]),
        "其余区段相同，可以只比较重复单位。注意题目问的是长度差。",
        [
          `长版多出 ${after} − ${before} = ${diff} 个完整单位。`,
          `每个单位对应一个密码子，新增的 ${diff} 个密码子各占 3 个核苷酸。`,
          `总长度增加 ${diff} × 3 = ${diff * 3} 个核苷酸，增量是三的整倍数。`,
        ],
        "个",
        diff * 3,
      );
      return {
        ...drill,
        guide: [
          amount(
            "只看长版的重复区，它含多少个核苷酸？",
            3 * after,
            "个",
            [1],
            "每个重复单位对应一个完整的有义密码子。",
            `长版有 ${after} 个单位，重复区共有 ${after} × 3 = ${3 * after} 个核苷酸。两版共有的部分还要扣除。`,
          ),
        ],
        proof: graph.table(
          "两版长度与增量",
          ["重复数", "核苷酸数"],
          [
            ["短版", [before, 3 * before]],
            ["长版", [after, 3 * after]],
            ["增加", [diff, 3 * diff + "*"]],
          ],
        ),
        pitfalls: [
          [diff, "检查增加的重复数是否已换成核苷酸数。"],
          [3 * after, "检查所求是长版总长还是两版长度差。"],
        ],
      };
    },
  },
  "C10-U03/q1": {
    title: "按滑移图计算缩短后的重复区长度",
    make(r) {
      const n = int(r, 16, 29),
        skipped = int(r, 1, 6),
        size = int(r, 3, 7),
        left = n - skipped;
      const drill = count(
        `纸面滑移示意图中，原重复区有 ${n} 个相同单位，每个长 ${size} bp。图中有 ${skipped} 个完整单位被跳过，较短版本已固定，其余单位长度不变。短版重复区共长多少 bp？`,
        pairs("示意图中的重复区", [
          ["原有", `${n} 个`],
          ["每单位", `${size} bp`],
          ["跳过", `${skipped} 个`],
        ]),
        "问的是余下的总长度。先把跳过的完整单位从原有单位中扣除。",
        [
          `原重复区长 ${n} × ${size} = ${n * size} bp。`,
          `跳过的部分长 ${skipped} × ${size} = ${skipped * size} bp。`,
          `短版重复区长 ${n * size} − ${skipped * size} = ${left * size} bp。`,
        ],
        "bp",
        left * size,
      );
      return {
        ...drill,
        guide: [
          amount(
            "被跳过的重复单位共占多少 bp？",
            skipped * size,
            "bp",
            [1, 2],
            "每个被跳过的单位都要按完整长度计算。",
            `跳过 ${skipped} 个单位，每个长 ${size} bp，共跳过 ${skipped} × ${size} = ${skipped * size} bp。`,
          ),
        ],
        proof: graph.table(
          "重复单位数与跨度",
          ["单位数", "长度 bp"],
          [
            ["原有", [n, n * size]],
            ["跳过", [skipped, skipped * size]],
            ["余下", [left, left * size + "*"]],
          ],
        ),
        pitfalls: [
          [skipped * size, "检查是否求成了被跳过的长度。"],
          [n * size - skipped, "检查扣除的单位数是否先换成了 bp。"],
        ],
      };
    },
  },
  "C10-U04/q1": {
    title: "区分已跨过和已清除的损伤",
    make(r) {
      const all = int(r, 115, 165),
        unpassed = int(r, 16, 35),
        cleared = int(r, 6, 19);
      const passed = all - unpassed,
        persistent = passed - cleared;
      const drill = count(
        `复习卡上有 ${all} 处虚拟模板损伤，${unpassed} 处标作尚未跨过，其余均已完成跨损伤合成。已跨过的记录中，${cleared} 处原损伤已清除，其余原损伤仍在。已跨过但原损伤仍在的有多少处？`,
        bars("损伤记录清点", "处", [
          ["全部", all],
          ["未跨过", unpassed],
          ["跨过已清", cleared],
        ]),
        "跨过与清除是两个不同标记。先划定已经跨过的范围。",
        [
          `扣除未跨过的，已跨过的有 ${all} − ${unpassed} = ${passed} 处。`,
          `这 ${passed} 处中有 ${cleared} 处已清除原损伤，需要排除。`,
          `符合两项条件的有 ${passed} − ${cleared} = ${persistent} 处。`,
        ],
        "处",
        persistent,
      );
      return {
        ...drill,
        guide: [
          amount(
            "暂不区分是否已清除，完成跨损伤合成的有多少处？",
            passed,
            "处",
            [0, 1],
            "先按是否跨过来分组，已清除的记录也属于已跨过组。",
            `只扣除尚未跨过的记录，已跨过的共有 ${all} − ${unpassed} = ${passed} 处。`,
          ),
        ],
        proof: graph.path(
          "在已跨过记录中排除已清除项",
          [
            ["已跨过", passed + " 处"],
            ["其中已清除", cleared + " 处"],
            ["仍在", persistent + " 处"],
          ],
          [2],
        ),
        pitfalls: [
          [passed, "检查已跨过的记录中是否还有已清除项。"],
          unpassed === cleared
            ? [cleared, "检查是否把已经清除和仍有损伤的记录对调了。"]
            : [all - cleared, "检查是否混入了尚未跨过的记录。"],
        ],
      };
    },
  },
  "C10-U05/q1": {
    title: "按两组数量变化重算标记占比",
    make(r) {
      const marked = int(r, 14, 28),
        plain = int(r, 104, 121),
        factor = int(r, 6, 8),
        other = int(r, 2, 3);
      const a = marked * factor,
        b = plain * other;
      const drill = share(
        `虚拟谱系动画首帧有 ${marked} 个带标记的细胞，${plain} 个无标记的细胞。末帧两组数量分别为各自原来的 ${factor} 倍和 ${other} 倍，标记状态沿各自谱系保持不变。末帧带标记的细胞占百分之几？`,
        pairs("首帧数量与末帧倍数", [
          ["带标记", `${marked} 个`],
          ["无标记", `${plain} 个`],
          ["带标倍数", `${factor} 倍`],
          ["无标倍数", `${other} 倍`],
        ]),
        "两组的倍数不同。分子和分母都要用末帧的数量。",
        [
          `末帧带标记的有 ${marked} × ${factor} = ${a} 个。`,
          `无标记的有 ${plain} × ${other} = ${b} 个。`,
          `两组合计 ${a} + ${b} = ${a + b} 个，比例变化无需假设出现新标记。`,
        ],
        a,
        a + b,
      );
      return {
        ...drill,
        guide: [
          amount(
            "末帧计算占比时，分母应有多少个细胞？",
            a + b,
            "个",
            [0, 1, 2, 3],
            "两组增长倍数不同，先把每一组分别推到末帧。",
            `末帧带标记的有 ${marked} × ${factor} = ${a} 个，无标记的有 ${plain} × ${other} = ${b} 个，共 ${a} + ${b} = ${a + b} 个。`,
          ),
        ],
        proof: ratio("末帧带标记细胞占比", "个", "末帧带标", a, a + b),
        pitfalls: [
          [pct(marked, marked + plain), "检查是否用了首帧比例。"],
          [pct(a, a + plain), "检查无标记组的数量是否也更新到了末帧。"],
        ],
      };
    },
  },
  "C10-U06/q1": {
    title: "从重组记录中统计侧翼交换",
    make(r) {
      const local = int(r, 110, 170),
        both = int(r, 20, 35),
        swap = int(r, 100, 140);
      const total = local + both + swap;
      const drill = share(
        `同学将虚拟重组事件卡分成三堆，每张只放一堆。仅有局部改变的 ${local} 张，局部改变与侧翼交换兼有的 ${both} 张，仅有侧翼交换的 ${swap} 张。所有卡中出现侧翼交换的占百分之几？`,
        parts("三类重组事件", "张", [
          ["仅局部", local],
          ["两者兼有", both],
          ["仅交换", swap],
        ]),
        "有局部改变的卡也可能有交换。确认哪些堆符合所问条件。",
        [
          `三堆互斥，卡片共 ${local} + ${both} + ${swap} = ${total} 张。`,
          `兼有两者和仅有交换的都计入，合计 ${both} + ${swap} = ${both + swap} 张。`,
        ],
        both + swap,
        total,
      );
      return {
        ...drill,
        guide: [
          amount(
            "出现过侧翼交换的卡片共有多少张？",
            both + swap,
            "张",
            [1, 2],
            "一张卡即使还有局部改变，也可能符合条件。",
            `两者兼有和仅有侧翼交换的两堆都符合，共 ${both} + ${swap} = ${both + swap} 张。`,
          ),
        ],
        proof: ratio("出现侧翼交换的卡片占比", "张", "交换合计", both + swap, total),
        pitfalls: [
          [pct(swap, total), "检查兼有局部改变的交换卡是否也应计入。"],
          [pct(both, total), "检查是否漏掉了只有侧翼交换的卡。"],
        ],
      };
    },
  },
  "C10-U07/q1": {
    title: "由不能互补的关系划分互补群",
    make(r) {
      const pairsCount = int(r, 1, 4),
        total = int(r, 15, 24),
        singles = total - 3 - 2 * pairsCount;
      const groups = 1 + pairsCount + singles;
      const drill = count(
        `课堂有 ${total} 张隐性失功能突变卡，所有两两比较都有结果。其中 3 张卡彼此均不能互补。其余卡中另有 ${pairsCount} 对不能互补，各对互不共用卡片。除此以外任意两张均能互补。假定同群当且仅当不能互补，共有多少个互补群？`,
        pairs("互补关系清点", [
          ["全部卡", `${total} 张`],
          ["三卡组", "3 张"],
          ["独立配对", `${pairsCount} 对`],
        ]),
        "先把彼此不能互补的卡归在一起，剩下与所有其他卡都能互补的各自成群。",
        [
          `彼此不能互补的 3 张只构成 1 群。`,
          `另有 ${pairsCount} 对独立配对，占 2 × ${pairsCount} = ${2 * pairsCount} 张，构成 ${pairsCount} 群。`,
          `剩余 ${total} − 3 − ${2 * pairsCount} = ${singles} 张，每张单列一群。`,
          `合计 1 + ${pairsCount} + ${singles} = ${groups} 群。`,
        ],
        "群",
        groups,
      );
      return {
        ...drill,
        guide: [
          amount(
            "与其他每一张卡都能互补的单卡有多少张？",
            singles,
            "张",
            [0, 1, 2],
            "先标出三卡组和每对不能互补的卡，数清这些组各占几张。",
            `三卡组占 3 张，独立配对占 2 × ${pairsCount} 张，余下 ${total} − 3 − 2 × ${pairsCount} = ${singles} 张单卡。`,
          ),
        ],
        proof: graph.table(
          "各类卡片折算群数",
          ["卡片数", "群数"],
          [
            ["三卡组", [3, 1]],
            ["独立配对", [2 * pairsCount, pairsCount]],
            ["单卡", [singles, singles]],
            ["合计", [total, groups + "*"]],
          ],
        ),
        pitfalls: [
          [groups + 1, "检查三卡归为一群时，群数比卡数少多少。"],
          [1 + pairsCount, "检查剩余的单卡是否分别成群。"],
        ],
      };
    },
  },
};
