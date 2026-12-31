import * as graph from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { sum } from "../labs/math.ts";
import {
  cointegrates,
  intersection,
  methylation,
  steadyState,
  transposition,
} from "../labs/regulation-math.ts";
import { bars, int, pairs, parts, pick, round, tol, type Variants } from "./variant-kit.ts";

const integer = "填整数。";
const percent = "填百分号前的数值，保留两位小数。";
// 分子为非负整数，分母为正整数，先按百分位取整，避免恰好半分时的浮点舍入偏差。
const quotient = (n: number, d: number) => Math.floor((200 * n + d) / (2 * d)) / 100;

export const genome: Variants = {
  "C11-U01/q1": {
    title: "计算能表达的拷贝数",
    make(r) {
      const total = int(r, 38, 55);
      const normal = int(r, 12, 17);
      const answer = total - normal;
      return {
        proof: graph.parts(
          `全部 ${total} 份的表达状态`,
          "份",
          [
            ["受阻遏", normal],
            ["能表达", answer],
          ],
          [1],
        ),
        pitfalls: [
          [normal, "检查是否选中了受阻遏的那组。"],
          [total, "检查是否所有拷贝都不受阻遏。"],
        ],
        prompt: `黑板上画着一个细胞，共有 ${total} 份 Z⁺，其中 ${normal} 份紧邻 O⁺，其余紧邻 Oᶜ。启动子均正常，正调控充分，忽略漏表达。图中有诱导物，也有充足的 Iˢ 产物。能表达的 Z⁺ 有多少份？${integer}`,
        unit: "份",
        answer,
        tolerance: 0,
        figure: bars("同一细胞的 Z⁺", "份", [
          ["全部", total],
          ["邻接 O⁺", normal],
        ]),
        guide: [
          decide(
            "有诱导物时，紧邻 O⁺ 的 Z⁺ 还受 Iˢ 产物阻遏吗？",
            ["诱导物已解除阻遏", "Iˢ 产物仍能阻遏"],
            1,
            [1],
            "能结合 O⁺ 和能响应诱导物是两件事。留意 Iˢ 的上标。",
            `诱导物不能解除 Iˢ 产物对 O⁺ 的阻遏。图中紧邻 O⁺ 的 ${normal} 份仍受阻遏。`,
          ),
        ],
        hint: "先判断诱导物能否解除 Iˢ 的作用，再看每份 Z⁺ 旁边的操纵位点。",
        steps: [
          `Iˢ 产物在有诱导物时仍能发挥作用，图中 ${total} 份 Z⁺ 共享这批阻遏蛋白。`,
          `它能结合 O⁺，所以邻接 O⁺ 的 ${normal} 份都被阻遏。`,
          `Oᶜ 不受这种阻遏，能表达的有 ${total} − ${normal} = ${answer} 份。`,
        ],
      };
    },
  },
  "C11-U02/q1": {
    title: "反推前导区读穿率",
    make(r) {
      const base = 500 * int(r, 1, 5);
      const retained = pick(r, [40, 60, 80]);
      const starts = (base * retained) / 100;
      const through = (starts * int(r, 11, 29)) / 100;
      const answer = quotient(100 * through, starts);
      return {
        proof: graph.parts(
          `乙起始 ${starts} 次，读穿 ${answer.toFixed(2)}%`,
          "次",
          [
            ["读穿", through],
            ["早停", starts - through],
          ],
          [0],
        ),
        pitfalls: [
          [quotient(100 * through, base), "检查分母是否用了乙栏的起始数。"],
          [100 - answer, "检查算的是早停率还是读穿率。"],
        ],
        prompt: `课堂上的 trp 操纵子示意图把起始和衰减分开记。甲栏有 ${base} 次起始，乙栏起始数为甲栏的 ${retained}%，乙栏有 ${through} 次越过前导区。乙栏已起始的记录中，读穿率是多少？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: pairs("两栏记录", [
          ["甲起始", `${base} 次`],
          ["乙相对起始", `${retained}%`],
          ["乙读穿", `${through} 次`],
        ]),
        guide: [
          amount(
            "乙栏有多少次起始？",
            starts,
            "次",
            [0, 1],
            "图中的百分数比较的是两栏的起始次数，先找出它以哪栏为基准。",
            `乙栏起始 ${base} × ${retained}% = ${starts} 次。读穿的记录就来自这些起始。`,
          ),
        ],
        hint: "读穿率的分母只包括乙栏中已经起始的记录。",
        steps: [
          `乙栏起始数为 ${base} × ${retained}% = ${starts} 次。`,
          `其中 ${through} 次读穿，其余 ${starts} − ${through} = ${starts - through} 次提前终止。`,
          `乙栏读穿率为 ${through} ÷ ${starts} × 100% = ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C11-U03/q1": {
    title: "从主读框记录找出重新起始数",
    make(r) {
      const scans = int(r, 140, 200);
      const upstream = int(r, 60, 90);
      const direct = scans - upstream;
      const main = direct + int(r, 8, 32);
      const answer = main - direct;
      return {
        proof: graph.parts(
          `主读框共起始 ${main} 次`,
          "次",
          [
            ["直接起始", direct],
            ["重新起始", answer],
          ],
          [1],
        ),
        pitfalls: [
          [direct, "检查是否还需要从主读框总数中扣除直接起始。"],
          [main, "检查主读框的全部起始中是否还包含直接起始。"],
        ],
        prompt: `读图课上，${scans} 个扫描核糖体中有 ${upstream} 个先翻译上游读框，其余都直接在主读框起始。主读框共记录到 ${main} 次起始，每个核糖体在这里至多起始一次。其中有多少次是翻译上游读框后重新起始的？${integer}`,
        unit: "次",
        answer,
        tolerance: 0,
        figure: pairs("扫描与起始记录", [
          ["扫描", `${scans} 个`],
          ["先读上游", `${upstream} 个`],
          ["主读框起始", `${main} 次`],
        ]),
        guide: [
          amount(
            "扫描核糖体在主读框直接起始了多少次？",
            direct,
            "次",
            [0, 1],
            "按是否先翻译上游读框，把扫描核糖体分成两组。",
            `扣除先翻译上游读框的核糖体，其余各直接起始一次，共 ${scans} − ${upstream} = ${direct} 次。`,
          ),
        ],
        hint: "先从扫描总数中减去先读上游的部分。",
        steps: [
          `直接到达主读框的有 ${scans} − ${upstream} = ${direct} 个。`,
          `这 ${direct} 个各贡献一次起始，已包含在主读框的 ${main} 次记录中。`,
          `余下 ${main} − ${direct} = ${answer} 次来自重新起始。`,
        ],
      };
    },
  },
  "C11-U04/q1": {
    title: "比较每份靶 RNA 的蛋白产出",
    make(r) {
      const a = int(r, 90, 120),
        b = int(r, 130, 160);
      const pa = a * int(r, 7, 12),
        pb = b * int(r, 2, 5);
      const answer = quotient(100 * pb * a, pa * b);
      return {
        proof: graph.table(
          `每份产出，乙为甲的 ${answer.toFixed(2)}%`,
          ["蛋白数", "RNA 份数", "个/份"],
          [
            ["甲", [pa, a, `${pa / a}*`]],
            ["乙", [pb, b, `${pb / b}*`]],
          ],
        ),
        pitfalls: [
          [quotient(100 * pb, pa), "检查比较总产量前是否已按各组模板数折算。"],
          [quotient(100 * pa * b, pb * a), "检查用作基准的是甲组还是乙组的每份产出。"],
        ],
        prompt: `小 RNA 沉默专题的两张虚拟记录卡覆盖相同时长。甲有成熟靶 RNA ${a} 份，新合成对应蛋白 ${pa} 个。乙有成熟靶 RNA ${b} 份，新合成对应蛋白 ${pb} 个。各卡内 RNA 数量稳定，乙每份 RNA 的产出是甲的百分之几？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: pairs("等时段记录", [
          ["甲 RNA", `${a} 份`],
          ["甲蛋白", `${pa} 个`],
          ["乙 RNA", `${b} 份`],
          ["乙蛋白", `${pb} 个`],
        ]),
        guide: [
          amount(
            "甲卡上每份成熟靶 RNA 平均产出多少个新蛋白？",
            pa / a,
            "个/份",
            [0, 1],
            "先在甲卡内把新蛋白总数平摊到成熟靶 RNA 上。",
            `甲卡每份产出 ${pa} ÷ ${a} = ${pa / a} 个新蛋白。比较两卡时用它作基准。`,
          ),
        ],
        hint: "先在每张卡内求平均，再用乙的平均数除以甲的平均数。",
        steps: [
          `甲每份 RNA 的产出为 ${pa} ÷ ${a} = ${pa / a} 个。`,
          `乙每份 RNA 的产出为 ${pb} ÷ ${b} = ${pb / b} 个。`,
          `乙相当于甲的 ${pb / b} ÷ ${pa / a} × 100%，保留两位小数为 ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C11-U05/q1": {
    title: "计算持续沉默的谱系比例",
    make(r) {
      const total = int(r, 160, 220),
        early = int(r, 10, 22),
        late = int(r, 24, 32);
      const kept = total - early - late;
      const answer = quotient(100 * kept, total);
      return {
        proof: graph.parts(
          `最初 ${total} 个，持续沉默 ${answer.toFixed(2)}%`,
          "个",
          [
            ["当时恢复", early],
            ["后来恢复", late],
            ["持续沉默", kept],
          ],
          [2],
        ),
        pitfalls: [
          [quotient(100 * kept, total - early), "检查分母是否包括最初的全部谱系。"],
          [quotient(100 * (total - early), total), "检查是否还要扣除后来恢复的谱系。"],
        ],
        prompt: `班级展板追踪了 ${total} 个起初沉默的独立谱系。信号消失时有 ${early} 个恢复表达，在余下的谱系中，又有 ${late} 个在后续分裂中恢复表达。记录完整，到最后一直沉默的占最初全部谱系的百分之几？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("谱系追踪记录", "个", [
          ["最初", total],
          ["当时恢复", early],
          ["后来恢复", late],
        ]),
        guide: [
          amount(
            "到记录结束时，有多少个谱系一直沉默？",
            kept,
            "个",
            [0, 1, 2],
            "后来恢复的谱系来自第一次恢复后仍沉默的那一组。",
            `两次恢复的谱系没有重叠，持续沉默的有 ${total} − ${early} − ${late} = ${kept} 个。`,
          ),
        ],
        hint: "两批恢复表达的谱系互不重叠。留意题目指定的分母。",
        steps: [
          `信号消失时还有 ${total} − ${early} = ${total - early} 个谱系沉默。`,
          `再扣除后来恢复的 ${late} 个，持续沉默的有 ${total - early} − ${late} = ${kept} 个。`,
          `以最初的 ${total} 个为分母，${kept} ÷ ${total} × 100% 约为 ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C11-U06/q0": {
    title: "追踪旧甲基标记的稀释",
    make(r) {
      const start = 4 * int(r, 18, 24),
        cycles = int(r, 2, 4);
      const factor = 2 ** cycles;
      const answer = round(start * methylation(cycles, 0).marked);
      return {
        proof: graph.path(
          "以起初一百个目标为基准",
          [
            ["总数变为", `${factor} 倍`],
            ["旧标记", `${start} 个`],
            ["末轮总数", `${100 * factor} 个`],
            ["带标记", `${answer.toFixed(2)}%`],
          ],
          [2, 3],
        ),
        pitfalls: [
          [start / 2, "检查是否只计算了一轮稀释。"],
          [start, "检查旧标记数不变时分母是否增加。"],
        ],
        prompt: `复制示意图中，起初有 ${start}% 的目标 C 带甲基标记。经过 ${cycles} 轮同步复制，每轮目标 C 总数翻倍，旧标记全部保留，新出现的 C 均无标记。末轮带标记的目标 C 占百分之几？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: pairs("图中初态与轮数", [
          ["起初占比", `${start}%`],
          ["复制", `${cycles} 轮`],
        ]),
        guide: [
          amount(
            "末轮目标 C 的总数是起初的多少倍？",
            factor,
            "倍",
            [1],
            "看每轮翻倍的是目标 C 总数还是旧标记数。",
            `目标 C 总数连续翻倍 ${cycles} 轮，变为起初的 2^${cycles} = ${factor} 倍。旧标记数保持不变。`,
          ),
        ],
        hint: "按单个目标 C 计数。旧标记的数量与目标 C 的总数分别怎样变化？",
        steps: [
          `按起初每 100 个目标 C 折算，带标记的有 ${start} 个。`,
          `${cycles} 轮后总数增至 100 × 2^${cycles} = ${100 * factor} 个，带标记的仍有 ${start} 个。`,
          `末轮比例为 ${start} ÷ ${100 * factor} × 100% = ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C11-U07/q0": {
    title: "从首尾中心距求连接长度",
    make(r) {
      const cores = int(r, 4, 10);
      const span = (cores - 1) * int(r, 165, 210);
      const spacing = span / (cores - 1);
      const answer = spacing - 147;
      return {
        proof: graph.parts(
          `相邻中心距 ${spacing} bp`,
          "bp",
          [
            ["两个半核心", 147],
            ["连接段", answer],
          ],
          [1],
        ),
        pitfalls: [
          [spacing, "检查中心距是否还包含核心覆盖的长度。"],
          [span - 147, "检查首尾中心之间跨过几个相邻间隔。"],
        ],
        prompt: `一条直线形核小体纸带上有 ${cores} 个等距排列的核心。首尾两个核心的中心相距 ${span} bp，每个核心包裹 147 bp。相邻核心间的连接 DNA 长多少 bp？${integer}`,
        unit: "bp",
        answer,
        tolerance: 0,
        figure: pairs("纸带标注", [
          ["核心", `${cores} 个`],
          ["首尾中心距", `${span} bp`],
          ["每个核心", "147 bp"],
        ]),
        guide: [
          amount(
            "从第一个核心的中心到最后一个核心的中心，要跨过几个间隔？",
            cores - 1,
            "个",
            [0],
            "在直线上从第一个中心开始，每到下一个中心才走完一段。",
            `${cores} 个中心排成一列，相邻间隔有 ${cores} − 1 = ${cores - 1} 个。`,
          ),
          amount(
            "两个相邻核心的中心相距多少 bp？",
            spacing,
            "bp",
            [0, 1],
            "把首尾中心距平均分到各个相邻间隔。",
            `每段中心距为 ${span} ÷ ${cores - 1} = ${spacing} bp，包含两侧各半个核心和中间的连接段。`,
          ),
        ],
        hint: "首尾中心之间的间隔数比核心数少一个。",
        steps: [
          `${cores} 个核心之间共有 ${cores} − 1 = ${cores - 1} 个间隔。`,
          `相邻中心距为 ${span} ÷ ${cores - 1} = ${spacing} bp。`,
          `两个半核心合计占 147 bp，所以连接段长 ${spacing} − 147 = ${answer} bp。`,
        ],
      };
    },
  },
  "C11-U07/q1": {
    title: "由常规组蛋白数推算变体数",
    make(r) {
      const cores = int(r, 60, 90),
        regular = int(r, 92, 110);
      const answer = 2 * cores - regular;
      return {
        proof: graph.parts(
          `两类分子共占 ${2 * cores} 个位置`,
          "个",
          [
            ["常规 H2A", regular],
            ["H2A.Z", answer],
          ],
          [1],
        ),
        pitfalls: [
          [2 * cores, "检查是否扣除了常规分子占用的位置。"],
          [regular, "检查清单记录的是常规分子还是变体。"],
        ],
        prompt: `展柜模型里有 ${cores} 个完整核小体，每个核小体有两个可由 H2A 或 H2A.Z 占据的位置，每个位置恰有一个分子。清单列出常规 H2A 共 ${regular} 个，其余位置都是 H2A.Z。模型里有多少个 H2A.Z 分子？${integer}`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: bars("模型清单", "个", [
          ["核小体", cores],
          ["常规 H2A", regular],
        ]),
        guide: [
          amount(
            "H2A 和 H2A.Z 在模型中一共占据多少个位置？",
            2 * cores,
            "个",
            [0],
            "按每个核小体能容纳的分子数计数，先不区分两种分子。",
            `每个核小体有两个位置，合计 ${cores} × 2 = ${2 * cores} 个位置。`,
          ),
        ],
        hint: "先清点全部可用位置，再扣除常规 H2A 占据的位置。",
        steps: [
          `${cores} 个核小体共有 ${cores} × 2 = ${2 * cores} 个相应位置。`,
          `常规 H2A 一共占了 ${regular} 个位置，剩下 ${2 * cores} − ${regular} = ${answer} 个位置。`,
          `每个剩余位置对应一个变体，因此共有 ${answer} 个 H2A.Z 分子。`,
        ],
      };
    },
  },
  "C11-U08/q1": {
    title: "按引导链清点 PIWI 复合物",
    make(r) {
      const total = int(r, 150, 240),
        free = int(r, 11, 29);
      const answer = total - free;
      return {
        proof: graph.path(
          "由引导链折算复合物",
          [
            ["总数减游离", `${total} − ${free}`],
            ["已结合", `${answer} 条`],
            ["复合物", `${answer} 个`],
          ],
          [1, 2],
        ),
        pitfalls: [
          [total, "检查是否把游离的引导链也计入了。"],
          [free, "检查所求对应游离还是已占用的引导链。"],
        ],
        prompt: `课堂拼图用 ${total} 条纸条代表同一类小 RNA，其中 ${free} 条游离，其余都在 PIWI 复合物中充当引导链。每个这样的复合物只有一条引导链。含该类引导链的复合物有多少个？${integer}`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: bars("引导链拼图", "条", [
          ["全部", total],
          ["游离", free],
        ]),
        guide: [
          decide(
            "用纸条清点复合物时，游离的纸条怎样处理？",
            ["从全部纸条里扣除", "也按每条一个复合物计入"],
            0,
            [0, 1],
            "一条纸条要对应一个复合物，需要处于什么状态？",
            `只有已结合的纸条才对应复合物。${total} 条中包含 ${free} 条游离纸条，计数时要扣除。`,
          ),
        ],
        hint: "游离纸条没有对应的复合物。",
        steps: [
          `全部 ${total} 条中，先排除游离的 ${free} 条。`,
          `已在复合物中的引导链有 ${total} − ${free} = ${answer} 条。`,
          `按每个复合物一条计算，共有 ${answer} ÷ 1 = ${answer} 个复合物。`,
        ],
      };
    },
  },
  "C11-U09/q1": {
    title: "按谱系大小计算父源表达比例",
    make(r) {
      const a = int(r, 120, 150),
        b = int(r, 100, 119),
        c = int(r, 180, 240);
      const total = a + b + c;
      const answer = quotient(100 * (a + c), total);
      return {
        proof: graph.parts(
          `共 ${total} 个细胞，父源表达 ${answer.toFixed(2)}%`,
          "个",
          [
            ["父源表达", a + c],
            ["母源表达", b],
          ],
          [0],
        ),
        pitfalls: [
          [quotient(200, 3), "检查是否按各谱系的实际细胞数加权。"],
          [quotient(100 * b, total), "检查父源失活与父源表达是否混淆。"],
        ],
        prompt: `一幅 X 失活镶嵌图只有三个谱系，甲有 ${a} 个细胞，乙有 ${b} 个，丙有 ${c} 个。甲和丙的母源 X 失活，乙的父源 X 失活。图中基因只从活跃的 X 表达。表达父源拷贝的细胞占百分之几？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: parts("各谱系细胞数", "个", [
          ["甲", a],
          ["乙", b],
          ["丙", c],
        ]),
        guide: [
          amount(
            "父源 X 仍然活跃的细胞共有多少个？",
            a + c,
            "个",
            [0, 1, 2],
            "按失活的是哪条 X 判断表达来源，再按各谱系的细胞数计数。",
            `甲和丙的母源 X 失活，父源 X 活跃，两组共有 ${a} + ${c} = ${a + c} 个细胞。`,
          ),
        ],
        hint: "先找出父源 X 活跃的谱系，再按各自的细胞数加权。",
        steps: [
          `甲和丙的父源 X 活跃，共有 ${a} + ${c} = ${a + c} 个细胞。`,
          `计入乙的 ${b} 个细胞，全图共有 ${a} + ${b} + ${c} = ${total} 个。`,
          `表达父源拷贝的比例为 ${a + c} ÷ ${total} × 100%，保留两位小数为 ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C12-U01/q1": {
    title: "从份数变化反推移位次数",
    make(r) {
      const start = int(r, 35, 55),
        events = int(r, 16, 28);
      const end = transposition(start, int(r, 3, 12), 1).total;
      const copies = end - start;
      const answer = events - copies;
      return {
        proof: graph.parts(
          `共 ${events} 次事件`,
          "次",
          [
            ["净增一份", copies],
            ["仅移动", answer],
          ],
          [1],
        ),
        pitfalls: [
          [copies, "检查净增份数对应哪一类事件。"],
          [events, "检查是否应扣除使份数增加的事件。"],
        ],
        prompt: `转座记账游戏中，起初有 ${start} 份元件，记录了 ${events} 次事件，最后有 ${end} 份。每次要么只移动原件，份数不变，要么复制一份，净增一份。没有其他增减。只移动原件的事件有多少次？${integer}`,
        unit: "次",
        answer,
        tolerance: 0,
        figure: pairs("游戏记录", [
          ["起初", `${start} 份`],
          ["事件", `${events} 次`],
          ["最后", `${end} 份`],
        ]),
        guide: [
          amount(
            "记录中有多少次事件复制了元件？",
            copies,
            "次",
            [0, 2],
            "比较起初与最后的份数。只移动原件不会改变份数。",
            `每次复制净增一份，复制事件有 ${end} − ${start} = ${copies} 次。`,
          ),
        ],
        hint: "总份数的变化只能来自复制型事件。",
        steps: [
          `总份数净增 ${end} − ${start} = ${copies} 份。`,
          `每次复制净增一份，因此 ${events} 次中有 ${copies} 次属于复制型。`,
          `其余 ${events} − ${copies} = ${answer} 次只移动了原件。`,
        ],
      };
    },
  },
  "C12-U02/q0": {
    title: "合计两处插入的净增长度",
    make(r) {
      const a = int(r, 32, 65) * 10,
        b = int(r, 70, 98) * 10;
      const x = int(r, 4, 8),
        y = int(r, 9, 13);
      const answer = a + x + b + y;
      return {
        proof: graph.table(
          "逐段核对净增量（bp）",
          ["元件", "新增重复", "净增"],
          [
            ["甲", [a, x, a + x]],
            ["乙", [b, y, b + y]],
            ["合计", [a + b, x + y, `${answer}*`]],
          ],
        ),
        pitfalls: [
          [a + b, "检查是否漏计两处新增的重复长度。"],
          [a + b + 2 * (x + y), "检查每处原有的一份是否又计入了净增量。"],
        ],
        prompt: `两段互不重叠的纸带各标出一处插入。甲的元件长 ${a} bp，靶位点长 ${x} bp。乙的元件长 ${b} bp，靶位点长 ${y} bp。每处原有一份靶位点，插入后元件左右两侧各有一份靶位点。无其他变化，两段合计净增多少 bp？${integer}`,
        unit: "bp",
        answer,
        tolerance: 0,
        figure: bars("纸带标注", "bp", [
          ["甲元件", a],
          ["甲靶位点", x],
          ["乙元件", b],
          ["乙靶位点", y],
        ]),
        guide: [
          amount(
            "甲纸带插入后比原来长多少 bp？",
            a + x,
            "bp",
            [0, 1],
            "把插入后的两份靶位点和插入前已有的那一份对照。",
            `甲新增一个元件和一份靶位点，净增 ${a} + ${x} = ${a + x} bp。`,
          ),
        ],
        hint: "对每一处分别比较前后长度，留意原来已有的那份靶位点。",
        steps: [
          `甲净增 ${a} + 2 × ${x} − ${x} = ${a + x} bp。`,
          `乙同样只多一份靶位点，净增 ${b} + ${y} = ${b + y} bp。`,
          `两处互不重叠，合计净增 ${a + x} + ${b + y} = ${answer} bp。`,
        ],
      };
    },
  },
  "C12-U03/q1": {
    title: "清点部分解离后的元件总份数",
    make(r) {
      const linked = int(r, 3, 14),
        resolved = int(r, 5, 18);
      const total = linked + resolved;
      const answer = cointegrates(total, total, resolved).copies;
      return {
        proof: graph.table(
          "按组核对元件份数",
          ["组数", "每组份数", "总份数"],
          [
            ["仍相连", [linked, 2, 2 * linked]],
            ["已解离", [resolved, 2, 2 * resolved]],
            ["合计", [total, 2, `${answer}*`]],
          ],
        ),
        pitfalls: [
          [linked + 2 * resolved, "检查仍相连的一组含有几份元件。"],
          [total, "检查组数是否已经换算成元件份数。"],
        ],
        prompt: `共整合体示意图中，每组原来都是含两份元件的一个共整合体。现有 ${linked} 组仍连在一起，另有 ${resolved} 组已解离。解离只重新分配原有元件，图中没有其他变化。所有组共含多少份元件？${integer}`,
        unit: "份",
        answer,
        tolerance: 0,
        figure: parts("各组当前状态", "组", [
          ["仍相连", linked],
          ["已解离", resolved],
        ]),
        guide: [
          amount(
            "已经解离的那些组一共保留多少份元件？",
            2 * resolved,
            "份",
            [1],
            "解离改变元件的分布，每组原有的元件仍要全部计入。",
            `解离前每组两份，解离后仍共保留 ${resolved} × 2 = ${2 * resolved} 份。`,
          ),
        ],
        hint: "每组只清点一次，区分组数与解离后图形的个数。",
        steps: [
          `仍相连的 ${linked} 组含 ${linked} × 2 = ${2 * linked} 份。`,
          `解离不改变每组总份数，已解离的 ${resolved} 组仍含 ${resolved} × 2 = ${2 * resolved} 份。`,
          `合计 ${2 * linked} + ${2 * resolved} = ${answer} 份元件。`,
        ],
      };
    },
  },
  "C12-U04/q0": {
    title: "从色斑大小推算恢复轮次差",
    make(r) {
      const small = 2 ** int(r, 4, 7);
      const large = small * 2 ** int(r, 1, 6);
      const ratio = large / small;
      const answer = Math.log2(ratio);
      return {
        proof: graph.table(
          "从单斑大小倒推轮数",
          ["细胞数", "二分轮数"],
          [
            ["甲", [small, Math.log2(small)]],
            ["乙", [large, Math.log2(large)]],
            ["乙比甲多", [large - small, `${answer}*`]],
          ],
        ),
        pitfalls: [
          [ratio, "检查细胞数的倍数需要几轮翻倍才能达到。"],
          [large - small, "检查细胞数的差额是否能直接当作二分轮数之差。"],
        ],
        prompt: `籽粒着色图上，甲斑有 ${small} 个有色细胞，乙斑有 ${large} 个。每个斑都从一个恢复着色的细胞开始，之后每轮同步二分，无细胞丢失。两斑记录于同一终点，乙比甲早恢复多少轮？${integer}`,
        unit: "轮",
        answer,
        tolerance: 0,
        figure: bars("终点有色细胞数", "个", [
          ["甲斑", small],
          ["乙斑", large],
        ]),
        guide: [
          amount(
            "终点时乙斑的有色细胞数是甲斑的多少倍？",
            ratio,
            "倍",
            [0, 1],
            "每轮细胞数翻倍，轮数差要从两个细胞数的比值推算。",
            `用甲斑作基准，乙斑是甲斑的 ${large} ÷ ${small} = ${ratio} 倍。`,
          ),
        ],
        hint: "先求两个色斑的大小之比，再看需要连续翻倍几次。",
        steps: [
          `乙斑是甲斑的 ${large} ÷ ${small} = ${ratio} 倍。`,
          `每多一轮就翻一倍，${ratio} = 2^${answer}。`,
          `乙斑经历了更多轮二分，同一终点下它比甲早恢复 ${answer} 轮。`,
        ],
      };
    },
  },
  "C12-U05/q1": {
    title: "汇总两类重组记录求重组率",
    make(r) {
      const a = int(r, 170, 230),
        b = int(r, 150, 210),
        x = int(r, 15, 23),
        y = int(r, 16, 28);
      const total = a + b + x + y;
      const answer = quotient(100 * (x + y), total);
      return {
        proof: graph.parts(
          `共 ${total} 张，重组率 ${answer.toFixed(2)}%`,
          "张",
          [
            ["亲本型", a + b],
            ["重组型", x + y],
          ],
          [1],
        ),
        pitfalls: [
          [quotient(100 * (x + y), a + b), "检查分母是否包含重组型在内的全部记录。"],
          [quotient(100 * x, total), "检查分子是否包含两类重组型。"],
        ],
        prompt: `课堂卡片按插入标记与性状的组合分成四堆，每张代表一条可判读的后代记录。两堆亲本型分别有 ${a} 张和 ${b} 张，两堆重组型分别有 ${x} 张和 ${y} 张。观察到的重组率是多少？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: parts("四堆记录卡", "张", [
          ["亲本甲", a],
          ["亲本乙", b],
          ["重组甲", x],
          ["重组乙", y],
        ]),
        guide: [
          amount(
            "计算重组率时，分子应计入多少张记录卡？",
            x + y,
            "张",
            [2, 3],
            "两种重组型是两种不同的后代记录，每张都要计入。",
            `两堆重组型合计 ${x} + ${y} = ${x + y} 张。亲本型只计入分母。`,
          ),
        ],
        hint: "两类重组型都要计入分子，分母包括全部四堆。",
        steps: [
          `重组型共有 ${x} + ${y} = ${x + y} 张。`,
          `全部可判读记录有 ${a} + ${b} + ${x} + ${y} = ${total} 张。`,
          `观察重组率为 ${x + y} ÷ ${total} × 100%，保留两位小数为 ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C13-U01/q0": {
    title: "按闭区间计算成熟 RNA 长度",
    make(r) {
      const ranges = [int(r, 101, 130), int(r, 201, 230), int(r, 301, 330)].map((start, i) => [
        start,
        start + int(r, i === 1 ? 0 : 12, 28),
      ]);
      const [a, b, c] = ranges.map(([lo, hi]) => `${lo}–${hi} 位`);
      const lengths = ranges.map(([lo, hi]) => hi - lo + 1);
      const answer = sum(lengths);
      return {
        proof: graph.parts(
          `三段合计 ${answer} nt`,
          "nt",
          [
            ["首段", lengths[0]],
            ["中段", lengths[1]],
            ["末段", lengths[2]],
          ],
          [0, 1, 2],
        ),
        pitfalls: [
          [answer - 3, "检查每段是否都计入了起点。"],
          [ranges[2][1] - ranges[0][0] + 1, "检查首尾跨度内的间隔是否也被计入。"],
        ],
        prompt: `注释课的坐标纸上，成熟 RNA 只保留 ${a}、${b}和 ${c}。每段两端均计入，每个位点对应一个核苷酸，无其他增减。成熟 RNA 长多少 nt？${integer}`,
        unit: "nt",
        answer,
        tolerance: 0,
        figure: bars("保留段的端点坐标", "位", [
          ["首段起点", ranges[0][0]],
          ["首段终点", ranges[0][1]],
          ["中段起点", ranges[1][0]],
          ["中段终点", ranges[1][1]],
          ["末段起点", ranges[2][0]],
          ["末段终点", ranges[2][1]],
        ]),
        guide: [
          amount(
            "只看中段，它为成熟 RNA 提供多少个核苷酸？",
            lengths[1],
            "nt",
            [2, 3],
            "中段的起点也保留。想一想起点与终点重合时有几个位点。",
            `中段两端都计入，长度为 ${ranges[1][1]} − ${ranges[1][0]} + 1 = ${lengths[1]} nt。`,
          ),
        ],
        hint: "按整数位点计数，两端重合时也算一个位点。段间空白不计入。",
        steps: [
          ...ranges.map(([lo, hi], i) => `${["首", "中", "末"][i]}段长 ${hi} − ${lo} + 1 = ${lengths[i]} nt。`),
          `三段相加，成熟 RNA 长 ${lengths.join(" + ")} = ${answer} nt。`,
        ],
      };
    },
  },
  "C13-U02/q1": {
    title: "合并重复注释后求基因座密度",
    make(r) {
      const tenths = int(r, 25, 45),
        length = tenths / 10;
      const entries = int(r, 140, 220),
        duplicate = int(r, 5, 12);
      const loci = entries - duplicate;
      const answer = quotient(10 * loci, tenths);
      return {
        proof: graph.path(
          "按记录数分组计基因座（个）",
          [
            ["单记录基因座", entries - 2 * duplicate],
            ["双记录基因座", duplicate],
            ["基因座合计", loci],
            ["每 Mb", `${answer.toFixed(2)} 个`],
          ],
          [2, 3],
        ),
        pitfalls: [
          [quotient(10 * entries, tenths), "检查同一基因座的两条记录是否合并。"],
          [
            quotient(10 * (entries - 2 * duplicate), tenths),
            "检查合并后是否仍为每个双记录基因座保留了一份计数。",
          ],
        ],
        prompt: `注释地图上一段 ${length} Mb 的区域列有 ${entries} 条转录本记录。其中有 ${duplicate} 个基因座各对应两条记录，其余每条各对应一个不同的基因座。平均每 Mb 有多少个基因座？保留两位小数。`,
        unit: "个/Mb",
        answer,
        tolerance: tol(),
        figure: pairs("区域注释清单", [
          ["区间长度", `${length} Mb`],
          ["转录本", `${entries} 条`],
          ["有两条记录", `${duplicate} 个`],
        ]),
        guide: [
          amount(
            "合并同一基因座的记录后，这段区域有多少个不同的基因座？",
            loci,
            "个",
            [1, 2],
            "每组两条记录合并后仍要留下一个基因座。",
            `每个有两条记录的基因座只需扣掉一条重复计数，共有 ${entries} − ${duplicate} = ${loci} 个基因座。`,
          ),
        ],
        hint: "同一基因座的两条转录本记录只贡献一个基因座。",
        steps: [
          `有两条记录的 ${duplicate} 个基因座共占 ${duplicate} × 2 = ${2 * duplicate} 条。`,
          `合并后有 ${entries} − ${2 * duplicate} + ${duplicate} = ${loci} 个基因座。`,
          `平均密度为 ${loci} ÷ ${length}，保留两位小数为 ${answer.toFixed(2)} 个/Mb。`,
        ],
      };
    },
  },
  "C13-U03/q0": {
    title: "组合互斥与可选外显子",
    make(r) {
      const a = int(r, 2, 6),
        b = int(r, 2, 5),
        optional = int(r, 1, 4);
      const answer = a * b * 2 ** optional;
      return {
        proof: graph.path(
          "互斥配对与独立取舍",
          [
            ["两组配对", `${a * b} 种`],
            ["独立取舍", `${2 ** optional} 种`],
            ["合计", `${answer} 种`],
          ],
          [2],
        ),
        pitfalls: [
          [(a + b) * 2 ** optional, "检查两组是否都要各选一项再配对。"],
          [2 ** optional, "检查算完独立片段的取舍后，是否还需计入两组互斥片段的选择。"],
        ],
        prompt: `转录本拼图有两组互斥外显子，甲组 ${a} 个，乙组 ${b} 个，每组必须各选一个。另有 ${optional} 个外显子可各自保留或跳过。两组的选择和各可选片段的取舍相互独立，片段顺序固定，每种组合都对应一种不同的成熟转录本。最多有多少种？${integer}`,
        unit: "种",
        answer,
        tolerance: 0,
        figure: parts("外显子分组", "个", [
          ["甲组选一", a],
          ["乙组选一", b],
          ["独立可选", optional],
        ]),
        guide: [
          amount(
            "只考虑甲、乙两组，各选一个能组成多少种搭配？",
            a * b,
            "种",
            [0, 1],
            "固定甲组的一种选择，想想它能配上乙组的几种选择。",
            `甲组每一种都能配乙组的任一种，共 ${a} × ${b} = ${a * b} 种搭配。`,
          ),
          amount(
            "固定甲、乙的搭配后，独立可选的片段有多少种取舍方式？",
            2 ** optional,
            "种",
            [2],
            "每多一个可选片段，原来的每种拼法都能分成保留与跳过两种。",
            `${optional} 个片段各有两种选择，取舍方式有 2^${optional} = ${2 ** optional} 种。`,
          ),
        ],
        hint: "分别求每组的选择数，再考虑独立可选片段的保留和跳过。",
        steps: [
          `甲乙各选一个，得到 ${a} × ${b} = ${a * b} 种配对。`,
          `${optional} 个独立可选外显子共有 2^${optional} = ${2 ** optional} 种取舍。`,
          `每种配对都能搭配全部取舍，共 ${a * b} × ${2 ** optional} = ${answer} 种成熟转录本。`,
        ],
      };
    },
  },
  "C13-U04/q1": {
    title: "按拷贝数计算总长度差",
    make(r) {
      const length = int(r, 12, 48),
        a = int(r, 2, 5),
        b = int(r, 2, 6);
      const answer = (a + b - 2) * length;
      return {
        proof: graph.table(
          "对照两图的区段总长",
          ["份数", "长度 kb"],
          [
            ["参照", [2, 2 * length]],
            ["另一图", [a + b, (a + b) * length]],
            ["增加", [a + b - 2, `${answer}*`]],
          ],
        ),
        pitfalls: [
          [(a + b) * length, "检查是否扣除参照图的原有长度。"],
          [(a + b - 1) * length, "检查参照图的两条同源染色体是否各计一份。"],
        ],
        prompt: `拷贝数图册中，每份完整区段长 ${length} kb。参照图的两条同源染色体各有一份，另一张图的两条上分别有 ${a} 份和 ${b} 份。除该区段外长度相同。后一张图的总长度比参照图多多少 kb？${integer}`,
        unit: "kb",
        answer,
        tolerance: 0,
        figure: pairs("区段长度与份数", [
          ["每份", `${length} kb`],
          ["同源甲", `${a} 份`],
          ["同源乙", `${b} 份`],
        ]),
        guide: [
          amount(
            "两条同源染色体一起算，后一张图比参照图多了几份完整区段？",
            a + b - 2,
            "份",
            [1, 2],
            "参照图中两条同源染色体各有一份。逐条比较再合并差额。",
            `每条都扣除参照图中原有的一份，合计多 (${a} − 1) + (${b} − 1) = ${a + b - 2} 份。`,
          ),
        ],
        hint: "两张图都按两条同源染色体的合计份数比较。",
        steps: [
          `参照图有 1 + 1 = 2 份，另一张图有 ${a} + ${b} = ${a + b} 份。`,
          `后一张图多出 ${a + b} − 2 = ${a + b - 2} 份。`,
          `每份 ${length} kb，合计多出 ${a + b - 2} × ${length} = ${answer} kb。`,
        ],
      };
    },
  },
  "C13-U04/q2": {
    title: "计算两个独立标记同时符合的概率",
    make(r) {
      const a = int(r, 11, 35),
        b = int(r, 13, 39);
      const answer = (a * b) / 100;
      return {
        proof: graph.path(
          "按一万张卡等比例折算",
          [
            ["全部", "10000 张"],
            ["符合甲", `${100 * a} 张`],
            ["其中符合乙", `${a * b} 张`],
            ["占全部", `${answer.toFixed(2)}%`],
          ],
          [2, 3],
        ),
        pitfalls: [
          [a + b, "检查同时符合两个独立条件时是否应相乘。"],
          [Math.min(a, b), "检查是否只用了符合比例较低的那一项。"],
        ],
        prompt: `虚拟群体的每张档案卡都记录两个标记。甲标记符合指定基因型的卡占 ${a}%，乙标记符合指定基因型的卡占 ${b}%。两件事相互独立。等概率抽取一张卡，两项都符合的概率是多少？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("各项符合比例", "%", [
          ["甲标记", a],
          ["乙标记", b],
        ]),
        guide: [
          decide(
            "只看甲标记符合的卡，乙标记符合的比例会怎样？",
            ["仍等于乙在全部卡中的符合比例", "还要乘甲在全部卡中的符合比例"],
            0,
            [0, 1],
            "留意这一步以哪一组卡作分母，再用两件事相互独立的条件。",
            `两标记独立。只看甲符合的那 ${a}% 的卡，乙符合的比例仍为 ${b}%。`,
          ),
        ],
        hint: "利用独立性，先把两个百分数分别写成概率。",
        steps: [
          `甲符合的概率为 ${a} ÷ 100 = ${a / 100}。`,
          `由于独立，甲符合的卡中乙也符合的比例仍为 ${b}% = ${b / 100}。`,
          `两项同时符合的概率为 ${a / 100} × ${b / 100} = ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C13-U05/q0": {
    title: "求三段候选区间的共同长度",
    make(r) {
      // 以 0.1 Mb 为整数刻度，连续距离不额外加一个刻度。
      const intervals = [
        [int(r, 100, 130), int(r, 155, 205)],
        [int(r, 132, 169), int(r, 181, 220)],
        [int(r, 114, 154), int(r, 155, 199)],
      ];
      const [a, b, c] = intervals.map(([lo, hi]) => `${lo / 10}–${hi / 10} Mb`);
      const { left, right, length } = intersection(intervals);
      const answer = length / 10;
      return {
        proof: graph.pairs(
          "连续距离取共同部分",
          [
            ["最大左端", `${left / 10} Mb`],
            ["最小右端", `${right / 10} Mb`],
            ["关系", left > right ? "分离" : left === right ? "单点相接" : "重叠"],
            ["共同长度", `${answer.toFixed(2)} Mb`],
          ],
          [2, 3],
        ),
        pitfalls: [
          [
            (Math.max(...intervals.map((x) => x[1])) - Math.min(...intervals.map((x) => x[0]))) / 10,
            "检查是否取成了覆盖全部区间的外跨度。",
          ],
          [
            left > right ? (left - right) / 10 : (length + 1) / 10,
            left > right ? "检查左右端颠倒时是否把间隔当成了重叠长度。" : "检查连续距离是否误加了一个刻度。",
          ],
        ],
        prompt: `同一张坐标图上，三组同学圈出的候选区间分别是 ${a}、${b} 和 ${c}。按连续距离计，三组共同覆盖的长度是多少 Mb？没有重叠或只在一点相接时按零计。保留两位小数。`,
        unit: "Mb",
        answer,
        tolerance: tol(),
        figure: bars("候选区间的端点坐标", "Mb", [
          ["甲左端", intervals[0][0] / 10],
          ["甲右端", intervals[0][1] / 10],
          ["乙左端", intervals[1][0] / 10],
          ["乙右端", intervals[1][1] / 10],
          ["丙左端", intervals[2][0] / 10],
          ["丙右端", intervals[2][1] / 10],
        ]),
        guide: [
          amount(
            "只看三个左端，要满足全部起点限制，坐标至少为多少 Mb？",
            left / 10,
            "Mb",
            [0, 2, 4],
            "只要有一段尚未开始，就还没满足三个起点的限制。",
            `三个起点为 ${intervals[0][0] / 10}、${intervals[1][0] / 10}、${intervals[2][0] / 10} Mb，取最大值得到下限 ${left / 10} Mb。`,
            left % 10 ? 1 : undefined,
          ),
          amount(
            "只看三个右端，要满足全部终点限制，坐标至多为多少 Mb？",
            right / 10,
            "Mb",
            [1, 3, 5],
            "从左向右看，哪段最先结束？",
            `三个终点为 ${intervals[0][1] / 10}、${intervals[1][1] / 10}、${intervals[2][1] / 10} Mb，取最小值得到上限 ${right / 10} Mb。`,
            right % 10 ? 1 : undefined,
          ),
        ],
        hint: "共同部分要同时满足三个左端和三个右端的限制。",
        steps: [
          `取三个左端 ${intervals.map(([lo]) => lo / 10).join("、")} 中最大的 ${left / 10} Mb。`,
          `取三个右端 ${intervals.map(([, hi]) => hi / 10).join("、")} 中最小的 ${right / 10} Mb。`,
          right > left
            ? `共同长度为 ${right / 10} − ${left / 10} = ${answer.toFixed(2)} Mb。`
            : right === left
              ? `两端都在 ${left / 10} Mb，只共用一点，长度为 0.00 Mb。`
              : `${left / 10} 大于 ${right / 10}，没有共同区间，长度为 0.00 Mb。`,
        ],
      };
    },
  },
  "C13-U06/q1": {
    title: "用等距背景估算接触倍数",
    make(r) {
      const observed = int(r, 15, 115),
        a = int(r, 20, 29),
        b = int(r, 30, 39);
      const mean = (a + b) / 2;
      const answer = quotient(2 * observed, a + b);
      return {
        proof: graph.path(
          "等距背景的平均值作分母",
          [
            ["背景合计", `${a + b} 格`],
            ["背景均值", `${mean} 格`],
            ["目标÷均值", `${observed} ÷ ${mean}`],
            ["相对倍数", `${answer.toFixed(2)} 倍`],
          ],
          [1, 3],
        ),
        pitfalls: [
          [quotient(observed, a + b), "检查是否使用了背景的平均值而非总和。"],
          [quotient(observed, a), "检查是否同时使用了两格背景。"],
        ],
        prompt: `三维基因组读图课上，目标区段对的接触信号为 ${observed} 格。两对间距相同、可作背景的区段对分别为 ${a} 格和 ${b} 格。用两个背景信号的算术平均值作期望，目标信号是期望的多少倍？保留两位小数。`,
        unit: "倍",
        answer,
        tolerance: tol(),
        figure: bars("接触信号", "格", [
          ["目标", observed],
          ["背景甲", a],
          ["背景乙", b],
        ]),
        guide: [
          amount(
            "两个等距背景给出的期望信号是多少格？",
            mean,
            "格",
            [1, 2],
            "目标信号留到比较时再用。两个背景各占一半权重。",
            `背景期望为 (${a} + ${b}) ÷ 2 = ${mean} 格。`,
            Number.isInteger(mean) ? undefined : 1,
          ),
        ],
        hint: "先让两个背景各占一半权重，再用目标信号与期望比较。",
        steps: [
          `两个背景信号合计 ${a} + ${b} = ${a + b} 格。`,
          `等权平均得到期望 ${a + b} ÷ 2 = ${mean} 格。`,
          `目标信号是期望的 ${observed} ÷ ${mean} 倍，保留两位小数为 ${answer.toFixed(2)} 倍。`,
        ],
      };
    },
  },
  "C13-U07/q0": {
    title: "计算两类注释都未覆盖的长度",
    make(r) {
      const length = 10 * int(r, 100, 140),
        repeat = int(r, 240, 320),
        gene = int(r, 170, 220);
      const both = int(r, 0, gene);
      const covered = repeat + gene - both;
      const answer = length - covered;
      return {
        proof: graph.table(
          `全区 ${length} kb 的覆盖情况`,
          ["长度 kb"],
          [
            ["仅重复", [repeat - both]],
            ["仅基因跨度", [gene - both]],
            ["两者都有", [both]],
            ["均未覆盖", [`${answer}*`]],
          ],
        ),
        pitfalls: [
          [covered, "检查所求是已覆盖还是未覆盖的长度。"],
          [length - repeat - gene, "检查重叠区是否被扣除了两次。"],
        ],
        prompt: `图册中一段 ${length} kb 的区域叠着两层注释。重复区覆盖 ${repeat} kb，基因跨度覆盖 ${gene} kb，其中 ${both} kb 同属两类。两层都没有覆盖的部分共长多少 kb？${integer}`,
        unit: "kb",
        answer,
        tolerance: 0,
        figure: bars("区域与注释长度", "kb", [
          ["全区", length],
          ["重复区", repeat],
          ["基因跨度", gene],
          ["重叠", both],
        ]),
        guide: [
          amount(
            "至少有一层注释覆盖的部分共长多少 kb？",
            covered,
            "kb",
            [1, 2, 3],
            "直接相加时，重叠部分被计入了几次？",
            `重叠部分只应计一次，覆盖长度为 ${repeat} + ${gene} − ${both} = ${covered} kb。`,
          ),
        ],
        hint: "先求至少有一层覆盖的长度，再从整段中扣除。",
        steps: [
          `两层直接相加为 ${repeat} + ${gene} = ${repeat + gene} kb。`,
          `重叠部分多算了一次，实际覆盖 ${repeat + gene} − ${both} = ${covered} kb。`,
          `两层都未覆盖的长度为 ${length} − ${covered} = ${answer} kb。`,
        ],
      };
    },
  },
  "C13-U08/q0": {
    title: "合并模板量与单份产出的变化",
    make(r) {
      const templates = 5 * int(r, 30, 50),
        yieldPerRNA = int(r, 50, 90);
      const answer = round(steadyState(templates, yieldPerRNA, 100).synthesis);
      return {
        proof: graph.path(
          "两项相对量相乘",
          [
            ["模板倍数", `${templates / 100} 倍`],
            ["每份倍数", `${yieldPerRNA / 100} 倍`],
            ["总量占甲", `${answer.toFixed(2)}%`],
          ],
          [2],
        ),
        pitfalls: [
          [templates + yieldPerRNA - 100, "检查两项相对变化是否应以倍数相乘。"],
          [yieldPerRNA, "检查是否还要考虑模板数量变化。"],
        ],
        prompt: `两张虚拟统计表覆盖相同时长。乙表的平均 mRNA 数量是甲表的 ${templates}%，每份 mRNA 的平均新蛋白产出是甲表的 ${yieldPerRNA}%。按模板数量乘单份产出计算，乙表中新合成的蛋白总量是甲表的百分之几？${percent}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("乙相当于甲的比例", "%", [
          ["模板数量", templates],
          ["单份产出", yieldPerRNA],
        ]),
        guide: [
          decide(
            "要比较两表的总产量，应怎样合并两项变化？",
            ["把两项相对甲的增减百分比相加", "把两项相对甲的倍数相乘"],
            1,
            [0, 1],
            "把乙的总量和甲的总量都写成模板数乘单份产出，再将两式相除。",
            `模板数是甲的 ${templates / 100} 倍，单份产出是甲的 ${yieldPerRNA / 100} 倍。总量之比是两个倍数的乘积。`,
          ),
        ],
        hint: "两项都以甲为基准。把各自的百分数换成倍数后相乘。",
        steps: [
          `模板数量变为甲的 ${templates} ÷ 100 = ${templates / 100} 倍。`,
          `每份模板的产出变为甲的 ${yieldPerRNA} ÷ 100 = ${yieldPerRNA / 100} 倍。`,
          `新合成总量相当于甲的 ${templates / 100} × ${yieldPerRNA / 100} × 100% = ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
};
