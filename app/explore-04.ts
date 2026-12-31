import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, parts, round, tol } from "./variant-kit.ts";
import { table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const stages = [
  [
    "同源染色体开始沿长度方向配对，仍有未联会区段",
    "偶线期",
    "联会刚开始",
    "不能用配对起点代替交换完成的时点。",
  ],
  ["同源染色体全长紧密联会，联会复合体完整", "粗线期", "联会完整", "按课堂模型在这一阶段讨论非姐妹单体交换。"],
  [
    "同源染色体沿大段解联会，在局部交叉处仍保持联系",
    "双线期",
    "交叉可辨",
    "交叉显现提供了先前交换的形态证据。",
  ],
  [
    "二价体列在赤道面，成对同源体分别朝向两极",
    "减Ⅰ中期",
    "二价体排列",
    "下一步分开同源体，每条的两条姐妹仍相连。",
  ],
  [
    "单条复制过的染色体列在赤道面，姐妹动粒朝向两极",
    "减Ⅱ中期",
    "姐妹分向两极",
    "两轮分裂之间没有再复制，下一步分开姐妹。",
  ],
  [
    "只知道一段图像里有四条染色单体，未说明来自几条同源体，也看不见联会状态",
    "信息不足",
    "只给局部条数",
    "局部的四条单体不能证明它们构成了一个二价体。",
  ],
];

export const topics04: Topic[] = [
  numeric({
    key: "C04-U02/x-assortment",
    title: "一次分裂的四份产物有几种来源",
    intro:
      "每对同源染色体都能朝两个方向排列。一次减数分裂中，走向两极的是两套互补的组合。把很多次独立分裂放在一起，才有机会见到全部可能的组合。",
    boundary:
      "每对只看一个能辨别母方或父方来源的标记。忽略交换和异常分离，各对独立取向，四个核产物等权。图中一次分裂的四份产物彼此相关。",
    task: "改变甲极的取向，跟着读出乙极和四份产物。再增加同源对数，比较一次分裂里看见的比例与多次汇总的概率。",
    metric: "多次汇总时符合目标的概率",
    refs: { slides: [26, 27, 28, 45, 46], zh: [67, 68, 69], en: [53, 117] },
    axes: [
      range("同源对数", 1, 6, 1, 4, "对"),
      choose("甲极取向", ["全部母源", "首对父源", "父母交替"], 1),
      choose("目标来源", ["全部母源", "全来自同一方"], 1),
    ],
    formula: String.raw`P(\text{全母源})=2^{-k},\qquad P(\text{全来自同一方})=2^{1-k}`,
    solve: ([k, layout, either]) => {
      const first = Array.from({ length: k }, (_, i) =>
        layout === 0 || (layout === 1 && i > 0) || (layout === 2 && i % 2 === 1) ? "母" : "父",
      );
      const second = first.map((x) => (x === "母" ? "父" : "母"));
      const target = either ? "所有标记都来自同一方，母方或父方均可" : "所有标记都来自母方";
      const matches = (x: string[]) => x.every((v) => v === "母") || (!!either && x.every((v) => v === "父"));
      const inOne = 2 * (+matches(first) + +matches(second));
      const total = 2 ** k,
        wanted = either ? 2 : 1,
        answer = (100 * wanted) / total;
      const strip = (x: string[]) => x.map((v, i) => v + (i + 1) + (matches(x) ? "*" : ""));
      const proof = table(
        "一次与多次须分开计",
        ["符合", "分母", "占比"],
        [
          ["这次产物", [inOne, 4, 25 * inOne + "%"]],
          ["全部组合", [wanted, total, answer.toFixed(4) + "%*"]],
        ],
      );
      return {
        prompt: `一个二倍体有 ${k} 对同源染色体，每对有一个可辨亲本来源的标记。忽略交换，各对独立且等概率取向，正常完成两轮分裂。某一次甲极依次为 ${first.join("、")}。若从大量独立分裂的全部等权核产物中随机取一份，${target}的概率为百分之几？填百分号前的数，保留四位小数。`,
        figure: pairs("一次取向和总体问题", [
          ["同源对数", k],
          ["本次甲极", first.join("")],
          ["取样", "多次汇总"],
          ["目标", either ? "同一方" : "全母源"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(4),
        hint: "先看一次分裂的两个极，再重新考虑一个随机产物在每一对上有多少种来源。",
        guide: [
          amount(
            "本次四份核产物共有几种不同来源组合？",
            2,
            "种",
            [0, 1],
            "甲乙两极的来源互补，减Ⅱ只把相同来源的姐妹分开。",
            "甲极与乙极各给两份产物，各极内部的两份相同。",
          ),
          amount(
            "多次分裂中，一个核产物最多有多少种来源组合？",
            total,
            "种",
            [0, 2],
            "每对提供两个来源选择，各对独立。",
            `2 的 ${k} 次方等于 ${total}。`,
          ),
        ],
        steps: [
          `减Ⅰ把每对同源体分开。甲极为 ${first.join("")}，乙极逐对互补，为 ${second.join("")}。若不区分两极名称，全部 ${total} 种甲极排法可合成 ${total / 2} 对互补排法。`,
          `减Ⅱ不再复制，姐妹分开。图中这次的两种组合各有两份，符合目标的有 ${inOne} 份，占 ${25 * inOne}%。这只描述本次分裂。`,
          `多次独立分裂中，每对的两个来源等可能。全部 ${total} 种组合里，${either ? "全母源、全父源各一种" : "只有全母源一种"}符合要求，故概率为 ${wanted}/${total} = ${answer.toFixed(4)}%。`,
        ],
        stepFigures: [
          tracks("减Ⅰ两极逐对互补", [
            ["甲极", ["甲", ...first]],
            ["乙极", ["乙", ...second]],
          ]),
          tracks("减Ⅱ形成四份核产物", [
            ["甲一", ["甲", ...strip(first)]],
            ["甲二", ["甲", ...strip(first)]],
            ["乙一", ["乙", ...strip(second)]],
            ["乙二", ["乙", ...strip(second)]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [
            (100 * (either ? 1 : 2)) / total,
            either ? "同一方包括全母源和全父源两种。" : "只问全母源，全父源虽也来自同一方，却不满足指定来源。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C04-U02/x-double-fertilization",
    title: "一粒种子里的三种来源",
    intro:
      "典型单孢子型胚囊的卵核与两个极核来自同一个功能大孢子。同一花粉的两个精核在这个标记上也相同。胚和胚乳共同记录了一次母方选择与一次父方选择，种皮来自母体本身。",
    boundary:
      "双亲为二倍体，等位标记等概率分离，两方独立结合，无新变化。按双受精后、下一次复制前的胚核与初生胚乳核计数。胚囊里的多个核不能合算为一个核。",
    task: "互换 Aa 和 aa 的亲本来源，先看杂合胚出现的机会，再查看与它同粒的胚乳有几份 A。最后将双亲都改成 Aa。",
    metric: "同时符合两项条件的期望粒数",
    refs: { zh: [63, 64, 65, 69], en: [56, 61] },
    axes: [
      choose("母方与父方", ["Aa × aa", "aa × Aa", "Aa × Aa"]),
      choose("目标胚乳", ["AAa", "Aaa"]),
      range("种子数", 40, 240, 20, 120, "粒"),
      range("单倍数 n", 4, 10, 1, 7, "条"),
    ],
    formula: String.raw`P(Aa,AAa)=P(A_{\rm m})P(a_{\rm p}),\qquad P(Aa,Aaa)=P(a_{\rm m})P(A_{\rm p})`,
    solve: ([pair, goal, n, k]) => {
      const mother = pair === 1 ? "aa" : "Aa",
        father = pair === 0 ? "aa" : "Aa",
        target = goal ? "Aaa" : "AAa";
      const maternal = goal ? "a" : "A",
        paternal = goal ? "A" : "a";
      const matches = (s: string, t: string) => [...s].filter((x) => x === t).length;
      const m = matches(mother, maternal),
        f = matches(father, paternal),
        answer = (n * m * f) / 4;
      const grid = [...mother].flatMap((x, i) =>
        [...father].map((y, j) => {
          const embryo = [x, y].sort().join(""),
            endo = [x, x, y].sort().join("");
          return { id: `${i + 1} × ${j + 1}`, x, y, embryo, endo };
        }),
      );
      const proof = table(
        "四个等权格，共用亲本来源",
        ["母", "父", "胚", "胚乳"],
        grid.map(({ id, x, y, embryo, endo }) => [
          id,
          [x, y, embryo, endo + (endo === target && embryo === "Aa" ? "*" : "")],
        ]),
      );
      return {
        prompt: `虚构二倍体植物的单倍数 n = ${k}，母方 ${mother}，父方 ${father}。等概率分离，双亲独立。卵核和两个极核的标记相同，同一花粉的两个精核也相同。卵核与一精核组成胚，两个极核与另一精核组成胚乳。${n} 粒种子中，胚为 Aa 且同粒胚乳为 ${target} 的期望粒数是多少？填整数。`,
        figure: pairs("亲本与同粒目标", [
          ["母方", mother],
          ["父方", father],
          ["单倍数", k],
          ["种子数", n],
          ["目标", "Aa 与 " + target],
        ]),
        answer,
        unit: "粒",
        tolerance: 0,
        hint: "把胚乳中的三个标记按来源拆成两份母源和一份父源。母方的两份必相同。",
        guide: [
          amount(
            "初生胚乳核有多少条染色体？",
            3 * k,
            "条",
            [2, 4],
            "分别清点两个极核和一个精核。",
            `2 × ${k} + ${k} = ${3 * k} 条。`,
          ),
          decide(
            "要出现目标胚乳，卵核应带哪个标记？",
            ["A", "a"],
            goal ? 1 : 0,
            [0, 4],
            "卵核与两个极核的标记来自同一个大孢子。",
            `${target} 中两份 ${maternal} 必须来自母方，因此卵核也要带 ${maternal}。`,
          ),
        ],
        steps: [
          `每个卵核、极核或精核有 ${k} 条。按单核计，胚有 ${2 * k} 条，初生胚乳有 ${3 * k} 条，种皮的体细胞有 ${2 * k} 条，种皮基因型为母方的 ${mother}。`,
          `胚乳 ${target} 必须由两个 ${maternal} 极核与一个 ${paternal} 精核组成。同粒的卵核也带 ${maternal}，另一精核带 ${paternal}，若能形成这种胚乳，胚就一定是 Aa。`,
          `母方 ${mother} 给 ${maternal} 的概率是 ${m}/2，父方 ${father} 给 ${paternal} 的概率是 ${f}/2。四格中有 ${m * f} 格符合，期望 ${n} × ${m}/2 × ${f}/2 = ${answer} 粒。${answer === 0 ? "当前双亲无法给出所需的来源组合。" : ""}不能把胚和胚乳再当成两次独立事件。`,
        ],
        stepFigures: [
          table(
            "每核的染色体来源",
            ["母方", "父方", "合计"],
            [
              ["胚", [k, k, 2 * k]],
              ["胚乳", [2 * k, k, 3 * k + "*"]],
              ["种皮", [2 * k, 0, 2 * k]],
            ],
          ),
          tracks("同粒中共用的标记来源", [
            ["胚", [maternal + " 母", paternal + " 父"]],
            ["胚乳", [maternal + " 母*", maternal + " 母*", paternal + " 父"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [
            answer === n / 2 ? n / 4 : n / 2,
            answer === n / 2
              ? "已知目标胚乳便能推出胚的两个来源，不能再乘一次杂合胚的概率。"
              : "只算杂合胚还没有区分哪一个标记来自母方。检查两枚极核的标记。",
          ],
        ],
      };
    },
  }),

  reason({
    key: "C04-U02/x-synapsis",
    title: "联会、交换和可见交叉在同一时刻吗",
    intro:
      "减Ⅰ前期里，同源体先开始配对，再沿全长联会。按典型图示，非姐妹单体在粗线期发生交换，双线期解联会后才清楚看见交叉。到了两次中期，还要看朝向两极的是同源体还是姐妹。",
    boundary:
      "只按正常分裂的典型形态判读。这里的二价体是一对联会的同源染色体，包含四条染色单体。局部恰好有四条单体，未必来自同一个二价体。",
    task: "比较联会完整和已经解联会的两张卡。再看两个中期，每个细胞有几条染色体，每个朝极单位包含什么。",
    refs: { slides: [26, 27, 28, 29], zh: [58, 59, 60, 69], en: [50, 52, 53] },
    axes: [
      choose("观察卡", ["甲", "乙", "丙", "丁", "戊", "只给局部"]),
      range("正常同源对数", 2, 6, 1, 2, "对"),
    ],
    solve: ([card, k]) => {
      const [evidence, stage, feature, why] = stages[card];
      const unknown = card === 5,
        second = card === 4;
      const chr = second ? k : 2 * k,
        units = card === 3 ? `${k} 个二价体` : second ? `${k} 条复制过的染色体` : feature;
      const proof = table(
        "按一个当期细胞计数",
        ["染色体", "单体", "线索或时期"],
        [
          ["减Ⅰ中期", [2 * k, 4 * k, "同源体"]],
          ["减Ⅱ中期", [k, 2 * k, "姐妹单体"]],
          ["本卡", [unknown ? "?" : chr, unknown ? "?" : 2 * chr, unknown ? "未定" : stage + "*"]],
        ],
      );
      const explanation = unknown
        ? "题目只给局部信息。四条单体可能属于一个完整二价体，也可能只是两个尚未分开的复制染色体。"
        : `观察到${feature}，与${stage}相符。${why}`;
      return {
        prompt: `一种虚构生物的体细胞 2n = ${2 * k}。另观察该生物正在正常减数分裂的一个细胞。观察卡写着“${evidence}”。这些信息足以把本图认定为减数第一次分裂吗？若能细分，判别具体时期，并说明一个当期细胞能数到多少条染色体。`,
        figure: pairs("给定的局部观察", [
          ["正常 2n", 2 * k],
          ["线索", ["开始配对", "全长联会", "解联会有交叉", "二价体列队", "姐妹朝两极", "局部四条单体"][card]],
        ]),
        check: {
          ask: "证据足以认定属于减Ⅰ吗？",
          options: ["足以", "不足以"],
          answer: card < 4 ? 0 : 1,
          why: explanation,
        },
        steps: [
          `从 2n = ${2 * k} 得 n = ${k}。复制结束到减Ⅰ分开同源体之前，一个细胞有 ${2 * k} 条染色体、${4 * k} 条单体。减Ⅰ中期能组成 ${k} 个二价体。`,
          `依次辨认联会开始、联会完整、解联会后交叉可辨。${explanation}`,
          unknown
            ? `只给局部四条单体，不能推出整个细胞有多少条。减Ⅰ中期可有 ${k} 个二价体，减Ⅱ中期每个细胞则有 ${k} 条双单体染色体。还需知道全局排列。`
            : `本卡对应${stage}，可据${units}判读。按一个细胞计有 ${chr} 条染色体、${2 * chr} 条单体。${second ? "减Ⅰ已使每个细胞的同源体数减半，减Ⅱ前没有再复制。" : "姐妹还连在一起，每条染色体含两条单体。"}`,
        ],
        stepFigures: [
          tracks("一对同源体，复制后仍为两条", [
            ["母源", ["姐妹 1", "姐妹 2"]],
            ["父源", ["姐妹 1", "姐妹 2"]],
          ]),
          table(
            "把证据放回时序",
            ["形态", "所见"],
            stages.slice(0, 5).map((row, i) => [row[1], [row[2], card === i ? "符合*" : "—"]]),
          ),
          proof,
        ],
        proof,
        result: unknown ? explanation : `${stage}，每个细胞 ${chr} 条染色体。${why}`,
      };
    },
  }),
  numeric({
    key: "C04-U02/x-pole-counts",
    title: "从后期一极的读数反推二倍体数",
    intro:
      "后期的染色体正在两极之间分配，胞质尚未分开。先查给的是一极还是整个细胞，再看姐妹是否已经分开。连在一起的两条姐妹算一条染色体，却各有一个 DNA 双链分子。",
    boundary:
      "只统计染色体上的核 DNA，忽略细胞器。每条单体对应一个双链分子。减Ⅱ的整个细胞指一个次级细胞，不能把两个次级细胞相加。后期按朝向某一极的份额说话，不假设已重建两个核。",
    task: "保持 DNA 分子读数不变，将统计范围从一极换成整个细胞。再比较减Ⅰ与减Ⅱ，找出为什么同一个读数能反推出不同的 2n。",
    metric: "原二倍体的染色体数",
    refs: { slides: [21, 22, 26, 27, 28, 30], zh: [58, 60, 69], en: [50, 51, 60] },
    axes: [
      choose("后期类型", ["有丝分裂", "减Ⅰ", "减Ⅱ"], 1),
      choose("计数范围", ["朝向一极", "整个细胞"]),
      range("核 DNA 双链读数", 8, 48, 4, 16, "个"),
    ],
    formula: String.raw`D_{\rm cell}=2D_{\rm pole},\qquad D_{\rm cell}=4n\ (\text{有丝或减 I}),\quad 2n\ (\text{减 II})`,
    solve: ([phase, whole, dna]) => {
      const label = ["有丝分裂", "减Ⅰ", "减Ⅱ"][phase],
        scope = whole ? "整个细胞两极合计" : "朝向其中一极的部分";
      const pole = whole ? dna / 2 : dna,
        chr = phase === 1 ? pole / 2 : pole,
        answer = phase === 2 ? 2 * pole : pole;
      const reason =
        phase === 1 ? "姐妹仍连在一起，两份 DNA 才对应一条染色体。" : "姐妹已分开，一份 DNA 对应一条子染色体。";
      const proof = table(
        "同一后期的两个范围",
        ["染色体条数", "DNA 分子数"],
        [
          ["朝一极", [chr, pole]],
          ["整个细胞", [2 * chr, 2 * pole]],
          ["原体细胞 G₁", [answer + "*", answer]],
        ],
      );
      return {
        prompt: `虚构二倍体正常分裂，图示${label}后期，${phase === 1 ? "同源体已分开，姐妹仍相连" : "姐妹已分开"}，胞质尚未分裂。${scope}有 ${dna} 个染色体 DNA 双链分子。每条单体有一个双链分子，两次减数分裂之间不再复制。原体细胞的 2n 是多少条？填整数。`,
        figure: pairs("图上标注的计数范围", [
          ["时期", label + "后期"],
          ["所计", whole ? "一个细胞" : "一极"],
          ["双链分子", dna + " 个"],
        ]),
        answer,
        unit: "条",
        tolerance: 0,
        hint: "把读数换到一极，再数朝这一极移动的染色体。最后才回到原来的体细胞。",
        guide: [
          amount(
            "朝一极移动的每条染色体含几个 DNA 双链分子？",
            phase === 1 ? 2 : 1,
            "个",
            [0],
            "留意分开的单位是同源体还是姐妹。",
            reason,
          ),
          decide(
            "这一极将得到一套还是两套染色体？",
            ["一套", "两套"],
            phase === 0 ? 1 : 0,
            [0, 1],
            "有丝分裂保持倍性，减Ⅰ已使每极只分得同源体中的一条。",
            phase === 0 ? "有丝分裂每极有原来的两套。" : "不论减Ⅰ还是减Ⅱ，每极各有一套。",
          ),
        ],
        steps: [
          `本图统计${scope}。${whole ? `两极对称，朝一极的分子数为 ${dna} ÷ 2 = ${pole} 个。` : `一极已给出 ${pole} 个分子，整个细胞则有 ${2 * pole} 个。`}`,
          `${label}后期，${reason}一极有 ${phase === 1 ? pole + " ÷ 2 = " : ""}${chr} 条染色体，两极共 ${2 * chr} 条。`,
          `${phase === 0 ? `有丝分裂的一极得到两套，原体细胞 2n = ${answer}。` : `减数分裂的每极只含一套，n = ${chr}，所以原体细胞 2n = 2 × ${chr} = ${answer}。`}${phase === 2 ? "这里的两极属于同一个次级细胞。" : ""}`,
        ],
        stepFigures: [
          tree("两极都在一个细胞内", 2 * pole + " 个双链分子", [
            ["左极", "一半", pole + " 个"],
            ["右极", "一半", pole + " 个"],
          ]),
          table(
            "把分子数换成染色体条数",
            ["每条所含分子", "一极条数"],
            [[label, [phase === 1 ? 2 : 1, chr + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            whole ? 2 * answer : answer / 2,
            whole ? "给的是两极合计，先按两极均分。" : "一极的读数已经是全细胞的一半，不要再对半分。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C04-U02/x-cycle-clock",
    title: "在周期图上定位核 DNA 的变化",
    intro:
      "从 G₁ 起点开始读时钟。只有 S 期内核 DNA 量从 2C 增至 4C，G₂ 保持 4C。在姐妹单体分开前，DNA 量增加并不会让染色体条数翻倍。",
    boundary:
      "按给定的单细胞时钟，阶段交界算下一期的起点。只在明确匀速的 S 期做线性插值。群体的一次快照不能直接换算阶段时长，单凭 4C 也不能排除有丝分裂早期。",
    task: "先设 G₁ 为 4 小时、S 为 8 小时。依次观察第 4、8、12 小时的读数。再改变 G₁ 时长，看看同一时刻落在哪个区间。",
    metric: "本时刻每核 DNA 量",
    refs: { slides: [17, 18, 19, 20], zh: [56], en: [45, 60] },
    axes: [
      range("G₁ 时长", 4, 8, 1, 6, "小时"),
      range("S 时长", 6, 10, 2, 8, "小时"),
      range("已经过", 3, 13, 1, 10, "小时"),
      range("起始每核 DNA", 8, 16, 2, 12, "pg"),
    ],
    formula: String.raw`D(t)=D_0(1+u),\qquad u=\min\!\left(1,\max\!\left(0,\frac{t-G_1}{S}\right)\right)`,
    solve: ([g, s, t, m]) => {
      const end = g + s,
        length = end + 6,
        elapsed = Math.min(s, Math.max(0, t - g)),
        stage = t < g ? "G₁" : t < end ? "S" : "G₂";
      const answer = (m * (s + elapsed)) / s;
      const proof = table(
        "同一细胞核的读数",
        ["时刻（时）", "DNA（pg）", "染色体"],
        [
          ["起点", [0, m, "10 条"]],
          ["S 起点", [g, m, "10 条"]],
          ["S 终点", [end, 2 * m, "10 条"]],
          [stage + " 期当前", [t, answer.toFixed(2) + "*", "10 条"]],
        ],
      );
      return {
        prompt: `虚构细胞 2n = 10，G₁ 开始时每核 DNA 为 ${m} pg（2C）。G₁、S、G₂、M 依次持续 ${g}、${s}、4、2 小时。仅在 S 期匀速复制，完成后为 4C。从 G₁ 起点经过 ${t} 小时，每核 DNA 是多少 pg？阶段交界按下一期计，保留两位小数。`,
        figure: pairs("单细胞时钟", [
          ["G₁", g + " 小时"],
          ["S", s + " 小时"],
          ["G₂ 与 M", "4 与 2 小时"],
          ["已过", t + " 小时"],
          ["2C", m + " pg"],
        ]),
        unit: "pg",
        answer,
        tolerance: tol(2),
        hint: "用已经过的时间减去 G₁ 时长，再把真正落在 S 期的小时数限制在零与完整 S 期之间。",
        guide: [
          amount(
            "S 期终点是周期开始后第几小时？",
            end,
            "小时",
            [0, 1],
            "先经过整个 G₁，再走完整个 S 期。",
            `${g} + ${s} = ${end} 小时。`,
          ),
          amount(
            "截至题定时刻，累计用于复制的时间是多少小时？",
            elapsed,
            "小时",
            [0, 1, 3],
            "若还没到 S 期就用 0，已经走完则只计 S 期本身。",
            `从第 ${g} 小时到第 ${end} 小时才复制，截止第 ${t} 小时已复制 ${elapsed} 小时。`,
          ),
        ],
        steps: [
          `周期总长 ${length} 小时，S 期占 ${s}/${length} ≈ ${((100 * s) / length).toFixed(2)}%。第 ${g} 小时起进入 S，第 ${end} 小时起进入 G₂。`,
          `第 ${t} 小时位于 ${stage} 期，已用于复制的时间是 ${elapsed} 小时，完成比例 ${elapsed}/${s}。这一比例乘的是需要新增的一份 2C。`,
          `保留原有的 ${m} pg，再加 ${m} × ${elapsed}/${s} pg，每核约 ${answer.toFixed(2)} pg，即约 ${((2 * answer) / m).toFixed(3)}C。姐妹尚未分开，仍有 10 条染色体。`,
        ],
        stepFigures: [
          parts("一个周期的时长", "小时", [
            ["G₁", g],
            ["S", s],
            ["G₂", 4],
            ["M", 2],
          ]),
          bars("S 期已经走过的时间", "小时", [
            ["已复制", elapsed],
            ["尚需", s - elapsed],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[round((m * elapsed) / s, 6), "这里只算了新增的 DNA 量。起点已有的 2C 仍要计入每核总量。"]],
      };
    },
  }),

  numeric({
    key: "C04-U03/x-secondary",
    title: "从次级例外倒推配对分支",
    intro:
      "在 XXY 母方的经典课堂模型中，若 X 与 Y 配对，另一条 X 可以走向任一极。只有这一路的一半会形成 XX 卵或 Y 卵，而由这些卵产生的组合又只有一半作为次级例外计入。",
    boundary:
      "给定 XX 卵和 Y 卵等频。父方给 X、Y 的概率各半，与母方卵的类别独立。XXX 与 YY 在本题中不计，其余都计。两方的 X 有可区分的来源标记。题给的是精确期望份额，不把可见比例直接当作异常卵频率。",
    task: "固定可见总数，提高次级例外数。逐步补回未计的组合，再对照异常卵与替代配对分支分别占多少。",
    refs: { slides: [41, 42, 43, 44], zh: [143, 144, 145], en: [114, 115] },
    metric: "母方 X 与 Y 配对分支的比例",
    axes: [range("计入总数", 900, 2100, 100, 1900, "份"), range("计入的次级例外", 20, 300, 20, 100, "份")],
    formula: String.raw`f=\frac{q/4}{1-q/4},\qquad q=\frac{4f}{1+f}`,
    solve: ([kept, e]) => {
      const n = kept + e,
        q = 4 * e,
        answer = (100 * q) / n;
      const proof = table(
        "从全部组合到可见例外",
        ["份数", "分母", "占比"],
        [
          ["替代配对", [q, n, answer.toFixed(2) + "%*"]],
          ["异常卵", [2 * e, n, ((200 * e) / n).toFixed(2) + "%"]],
          ["可见例外", [e, kept, ((100 * e) / kept).toFixed(2) + "%"]],
        ],
      );
      return {
        prompt: `虚构次级例外表中，母方 XXY，父方 XY。只有母方 X 与 Y 配对的分支会形成异常卵，该支一半为异常卵，其中 XX 与 Y 各半。父方给 X、Y 的概率各半，与母方卵的类别独立。异常卵中仅 XX 遇父方 Y、Y 遇父方 X 计为可辨的次级例外，XXX 与 YY 不计，其余都计。按精确期望，计入 ${kept} 份中次级例外有 ${e} 份。求母方 X 与 Y 配对分支占原来全部的百分之几，填百分号前的数，保留两位小数。`,
        figure: pairs("可见计数与条件份额", [
          ["计入总数", kept + " 份"],
          ["次级例外", e + " 份"],
          ["该支异常卵", "1/2"],
          ["异常卵中计入", "1/2"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "从例外记录倒着走。每保留一份例外，有几份来自同一类异常卵的组合没有计入？",
        guide: [
          amount(
            "补回未计入者，原始组合总数是多少？",
            n,
            "份",
            [0, 1, 3],
            "异常卵的两类结局等多。可见总数里已经含有例外。",
            `补回 ${e} 份，原总数为 ${kept} + ${e} = ${n} 份。`,
          ),
          amount(
            "原始组合中有多少份来自异常卵？",
            2 * e,
            "份",
            [1, 3],
            "将计入和未计入的异常卵结局加在一起。",
            `${e} × 2 = ${2 * e} 份。`,
          ),
        ],
        steps: [
          `XX 卵遇父方 Y 得 XXY，Y 卵遇父方 X 得 XY。两种例外各 ${e / 2} 份，后一种的 Y 来自母方。另外两格 XXX 与 YY 各 ${e / 2} 份，都未计入。`,
          `由异常卵形成的共有 2 × ${e} = ${2 * e} 份。原始总数只需补回未计的 ${e} 份，得到 ${kept} + ${e} = ${n} 份。`,
          `异常卵占 X 与 Y 配对分支的一半，所以该支共有 2 × ${2 * e} = ${q} 份，占 ${q}/${n} ≈ ${answer.toFixed(2)}%。用这个分支数连续减半两次，恰好回到 ${e} 份次级例外。`,
        ],
        stepFigures: [
          table(
            "异常卵的四个等权格",
            ["父方 X", "父方 Y"],
            [
              ["母方 XX", ["XXX 不计", "XXY " + e / 2 + "*"]],
              ["母方 Y", ["XY " + e / 2 + "*", "YY 不计"]],
            ],
          ),
          parts("补回原始分母", "份", [
            ["常规", kept - e],
            ["次级例外", e],
            ["未计入", e],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [round((400 * e) / kept, 6), "连续加倍恢复了分子，还要把未计入的组合补回总数。"],
          [round((200 * e) / n, 6), "这是异常卵占原总数的比例。替代配对分支还有一半形成常规卵。"],
        ],
      };
    },
  }),
  numeric({
    key: "C04-U04/x-sex-index",
    title: "性指数的分母是几套常染色体",
    intro:
      "在经典果蝇课堂模型里，性指数用 X 的条数除以常染色体的套数。Y 不计入这个比值。固定 X 数，只改变常染色体组数，就可能跨过常见的判别界线。",
    boundary:
      "仅讨论虚构的经典模型记录。指数概括常见核型的发育方向，不保证个体存活或可育。单一核型的中间型与不同核型细胞并存的嵌合不同，也不能用这个模型推断人的性别。",
    task: "先固定两条 X，比较 6、9、12 条常染色体。随后只改变 Y 的条数，核对性指数为何不变。",
    refs: { slides: [50, 51, 55], zh: [151, 152, 156], en: [123, 124, 130] },
    metric: "性指数 X/A",
    axes: [
      range("X 条数", 1, 4, 1, 2, "条"),
      range("常染色体总数", 6, 12, 3, 9, "条"),
      choose("Y", ["没有", "一条"]),
    ],
    formula: String.raw`A=\frac{N_{\rm auto}}{3},\qquad I=\frac{N_X}{A}`,
    solve: ([x, total, y]) => {
      const a = total / 3,
        index = x / a;
      const type =
        x === a
          ? "典型雌型"
          : 2 * x === a
            ? "典型雄型"
            : x > a
              ? "高于雌型界值"
              : 2 * x < a
                ? "低于雄型界值"
                : "中间型";
      const comparison =
        x === a
          ? "比值恰为 1"
          : 2 * x === a
            ? "比值恰为 1/2"
            : x > a
              ? "比值高于 1"
              : 2 * x < a
                ? "比值低于 1/2"
                : "比值介于 1/2 与 1 之间";
      const proof = table(
        "只改变 Y 作对照",
        ["X 条数", "常染色体套数", "X/A"],
        [
          ["无 Y", [x, a, index.toFixed(3) + (y ? "" : "*")]],
          ["有 Y", [x, a, index.toFixed(3) + (y ? "*" : "")]],
        ],
      );
      return {
        prompt: `一张虚构果蝇模型卡有 ${x} 条 X、${y} 条 Y 和 ${total} 条常染色体。常染色体每完整一套有 3 条。用 X 条数与常染色体套数之比求性指数，不带单位，保留三位小数。按 1/2 和 1 两个典型比值解释所在区间。`,
        figure: bars("卡片上的染色体条数", "条", [
          ["X", x],
          ["Y", y],
          ["常染色体", total],
          ["常染色体每套", 3],
        ]),
        unit: "",
        answer: index,
        tolerance: tol(3),
        hint: "先把常染色体总条数换成完整的套数。分子只用 X。",
        guide: [
          amount("常染色体共有几套？", a, "套", [2, 3], "每 3 条是一套。", `${total} ÷ 3 = ${a} 套。`),
          decide(
            "Y 是否也要计入分子？",
            ["要", "不要"],
            1,
            [0, 1],
            "比值记为 X/A。",
            "分子只数 X。Y 在经典模型中的其他作用不由这个比值描述。",
          ),
        ],
        steps: [
          `常染色体有 ${total} 条，每 3 条组成一套，得到 A = ${total} ÷ 3 = ${a} 套。`,
          `分子为 ${x} 条 X，${y} 条 Y 另列。X/A = ${x}/${a} ≈ ${index.toFixed(3)}。${comparison}，在本模型中归为${type}。`,
          `只将 Y 的数目从 ${y} 改为 ${1 - y}，分子和分母仍是 ${x} 和 ${a}。${index === 0.5 ? "经典模型中缺少 Y 可能影响雄型的育性，不能据指数相同推出育性相同。" : "该比值描述一种核型。不同细胞各有不同的 X 数时，要分开判读，不能对 X 数取平均再分类。"}`,
        ],
        stepFigures: [
          tracks(
            "每个编号在各套中出现一次",
            Array.from({ length: a }, (_, i) => ["第 " + (i + 1) + " 套", ["甲", "乙", "丙"]]),
          ),
          table("按精确比值判读", ["X", "A", "区间"], [["本卡", [x, a, type + "*"]]]),
          proof,
        ],
        proof,
        pitfalls: [[round(x / total, 6), "分母用了常染色体条数。先除以每套的 3 条，再与 X 条数相比。"]],
      };
    },
  }),

  numeric({
    key: "C04-U05/x-two-systems",
    title: "伴 X 与常染色体标记同时出现",
    intro:
      "父方把 X 传给女儿，把 Y 传给儿子。先按子代类别分别计算伴 X 标记的表现机会。另一个标记在常染色体上，在每一类内部与 X 的传递独立。",
    boundary:
      "虚构 XY 模型，两个隐性表型都完全外显，彼此不遮盖，雌雄等可能。题目若只统计某一类，就以该类总数作分母。只在汇总全体时乘入各类权重。",
    task: "固定母方为杂合型，先改父方的 X。比较雄性与雌性两行，然后切换到全体，检查性别权重加在哪一步。",
    metric: "所问范围内双隐性表型的比例",
    refs: { slides: [39, 45, 46, 58, 59], zh: [155], guide: [58], en: [118, 129] },
    axes: [
      choose("母方 X", ["X⁺Xᵐ", "XᵐXᵐ"]),
      choose("父方 X", ["X⁺Y", "XᵐY"]),
      choose("常染色体", ["Aa × Aa", "Aa × aa", "aa × aa"]),
      choose("统计范围", ["全体", "仅雄性", "仅雌性"]),
    ],
    formula: String.raw`P(m\ \text{且}\ aa\mid S)=P(m\mid S)P(aa)`,
    solve: ([mother, father, aut, scope]) => {
      const mx = mother ? "XᵐXᵐ" : "X⁺Xᵐ",
        fx = father ? "XᵐY" : "X⁺Y";
      const genes = ["Aa × Aa", "Aa × aa", "aa × aa"][aut],
        aa = [25, 50, 100][aut];
      const son = mother ? 100 : 50,
        daughter = father ? son : 0;
      const male = (son * aa) / 100,
        female = (daughter * aa) / 100,
        answer = [(male + female) / 2, male, female][scope];
      const pool = ["全部子代", "雄性子代", "雌性子代"][scope];
      const proof = table(
        "每行使用自己的分母（%）",
        ["伴 X 表型", "aa", "两者都有"],
        [
          ["全体", [(son + daughter) / 2, aa, (male + female) / 2 + (scope === 0 ? "*" : "")]],
          ["雄性", [son, aa, male + (scope === 1 ? "*" : "")]],
          ["雌性", [daughter, aa, female + (scope === 2 ? "*" : "")]],
        ],
      );
      return {
        prompt: `虚构 XY 模型中母方为 ${mx}，父方为 ${fx}，m 在 X 特有区，雌性需要两份 m、雄性只需一份 m 才表现。独立的常染色体标记为 ${genes}，只有 aa 表现另一性状。分离无偏，雌雄等可能，两性状互不遮盖。以${pool}为分母，两性状同时表现的百分比是多少？填百分号前的数，保留两位小数。`,
        figure: pairs("两种传递与统计范围", [
          ["母方", mx],
          ["父方", fx],
          ["独立标记", genes],
          ["分母", pool],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先求各性别内部的两个表型概率，再看是否需要合并两行。",
        guide: [
          decide(
            "在雄性这一行，哪一方贡献 X？",
            ["母方", "父方"],
            0,
            [0, 1],
            "先标出 Y 的来源。",
            "父方给 Y，雄性的 X 来自母方。",
          ),
          answer === aa
            ? decide(
                "在指定范围内，统计两种性状同时出现应当怎样合并独立概率？",
                ["相加", "相乘"],
                1,
                [2, 3],
                "把常染色体上的要求看成第二道筛选。",
                "两个条件都要满足。常染色体标记与性别、有关的 X 标记独立，所以取概率的乘积。",
              )
            : amount(
                "只看常染色体，aa 在子代中占百分之几？",
                aa,
                "%",
                [2],
                "双方都要给 a。",
                `${genes} 中，双方给 a 的概率分别是 ${aut === 2 ? "1" : "1/2"} 和 ${aut ? "1" : "1/2"}，相乘得 ${aa}%。`,
              ),
        ],
        steps: [
          `母方给 Xᵐ 的概率为 ${son}%。雄性直接表现该标记的概率为 ${son}%。雌性还要看父方给的 X，父方给 ${father ? "Xᵐ" : "X⁺"}，故雌性表现概率为 ${daughter}%。`,
          `${genes} 给出 aa 的概率为 ${aa}%。独立分离，因此雄性中两性状都有的占 ${son}% × ${aa}% = ${male}%，雌性中占 ${daughter}% × ${aa}% = ${female}%。`,
          scope === 0
            ? `雌雄各占一半，对两行加权求和得 (${male}% + ${female}%) ÷ 2 = ${answer.toFixed(2)}%。`
            : `题目限定${pool}，直接取这一行的 ${answer.toFixed(2)}%。若再乘 1/2，便改成了这一类且双隐性占全体的比例。`,
        ],
        stepFigures: [
          table(
            "先只看 X 的来源",
            ["父方给出", "母方给 m", "表现"],
            [
              ["雄性", ["Y", son + "%", son + "%"]],
              ["雌性", [father ? "Xᵐ" : "X⁺", son + "%", daughter + "%"]],
            ],
          ),
          tree("逐行乘常染色体概率", "aa 占 " + aa + "%", [
            ["雄性", son + "% × " + aa + "%", male + "%"],
            ["雌性", daughter + "% × " + aa + "%", female + "%"],
          ]),
          proof,
        ],
        proof,
        pitfalls:
          answer === aa
            ? [[aa / 2, "当前统计范围内伴 X 标记全表现。检查是否又额外乘了性别权重。"]]
            : [[aa, "这是只看常染色体的结果，还需核对伴 X 条件以及所问分母。"]],
      };
    },
  }),
  numeric({
    key: "C04-U05/x-z-masking",
    title: "Z 连锁正反交遇到白色遮盖",
    intro:
      "在雌性 ZW、雄性 ZZ 的模型里，雌性子代只从父方得 Z，雄性子代从两方各得一条。再加一个独立的显色条件，先分清本来有纹的机会，再看有多少能显色。",
    boundary:
      "B 在 Z 特有区，对 b 完全显性。cc 使有纹与无纹都呈白色，C 与 Z 独立传递。初代只给出 Z 上的来源，第一代的显色标记另行给定，不从亲本颜色猜测。",
    task: "先比较两种交配方向下第一代雄性的 Z 组合，再看第一代雌性把哪条 Z 给了下一代雄性。打开白色遮盖后，比较全体和显色者的比例。",
    metric: "所问范围内显色且有纹的比例",
    refs: { slides: [52, 55], zh: [142, 155], en: [124, 130], guide: [57, 58] },
    axes: [
      choose("初代母方与父方", ["ZᴮW × ZᵇZᵇ", "ZᵇW × ZᴮZᴮ"]),
      choose("第一代显色标记", ["Cc × Cc", "CC × CC"]),
      choose("第二代范围", ["全部", "仅雄性", "仅雌性"]),
    ],
    formula: String.raw`P(\text{显色有纹}\mid S)=P(B\text{ 存在}\mid S)\,[1-P(cc)]`,
    solve: ([direction, mask, scope]) => {
      const cross = direction ? "ZᵇW × ZᴮZᴮ" : "ZᴮW × ZᵇZᵇ",
        mom = direction ? "ZᴮW" : "ZᵇW",
        auto = mask ? "CC × CC" : "Cc × Cc";
      const color = mask ? 100 : 75,
        sons = direction ? 100 : 50,
        daughters = 50;
      const stripe = [(sons + daughters) / 2, sons, daughters],
        pool = ["全体", "雄性", "雌性"],
        answer = (stripe[scope] * color) / 100;
      const proof = table(
        "第二代三种表型（%）",
        ["显色有纹", "显色无纹", "白色"],
        pool.map((s, i) => [
          s,
          [
            (stripe[i] * color) / 100 + (scope === i ? "*" : ""),
            ((100 - stripe[i]) * color) / 100,
            100 - color,
          ],
        ]),
      );
      return {
        prompt: `虚构物种雌性 ZW、雄性 ZZ。初代按母方在前记为 ${cross}，Z 上有 B 就有纹。第一代雌雄互配，独立的显色标记为 ${auto}，cc 全部白色，其他能显色。各类等机会记录，雌雄各半。第二代${pool[scope]}中，显色且有纹占百分之几？白色也在分母内。填百分号前的数，保留两位小数。`,
        figure: pairs("两代条件分开读", [
          ["初代母方", direction ? "ZᵇW" : "ZᴮW"],
          ["初代父方", direction ? "ZᴮZᴮ" : "ZᵇZᵇ"],
          ["第一代显色位点", auto],
          ["第二代分母", pool[scope]],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "第一代雌性只从初代父方拿到 Z。确定她的标记，再列出第二代的四种 Z、W 组合。",
        guide: [
          decide(
            "第一代雌性是哪一种？",
            ["ZᴮW", "ZᵇW"],
            direction ? 0 : 1,
            [0, 1],
            "第一代雌性的 W 来自初代母方。",
            `初代父方两条 Z 都相同，因此第一代雌性为 ${mom}。`,
          ),
          amount(
            "第二代中白色占百分之几？",
            100 - color,
            "%",
            [2],
            "只有 cc 使条纹无法从颜色判读。",
            `${auto} 产生 cc 的概率为 ${100 - color}%。`,
          ),
        ],
        steps: [
          `第一代雄性从初代两方各拿到一条 Z，组合为 ZᴮZᵇ。第一代雌性从父方拿到唯一的 Z，因此是 ${mom}。`,
          `下一代父方等机会给 Zᴮ 或 Zᵇ。雌性只看父方，带 B 的占 50%。雄性还从母方得到 ${direction ? "Zᴮ" : "Zᵇ"}，因此带 B 的占 ${sons}%。按题目范围，带 B 的占 ${stripe[scope]}%。`,
          `${auto} 中 cc 占 ${100 - color}%，显色占 ${color}%。显色标记独立，故显色且有纹占 ${stripe[scope]}% × ${color}% = ${answer.toFixed(2)}%。若只看显色者，有纹比例则为 ${stripe[scope]}%。`,
        ],
        stepFigures: [
          tracks("第一代分别从双亲拿到什么", [
            ["来源", ["初代母", "初代父"]],
            ["雄性", [direction ? "Zᵇ" : "Zᴮ", direction ? "Zᴮ" : "Zᵇ"]],
            ["雌性", ["W", direction ? "Zᴮ*" : "Zᵇ*"]],
          ]),
          table(
            "第二代尚未考虑显色",
            ["父给 Zᴮ", "父给 Zᵇ"],
            [
              ["雄性", ["带 B", direction ? "带 B" : "无 B"]],
              ["雌性", ["带 B", "无 B"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: mask
          ? [[answer / 2, "所有个体都显色。若题目已限定性别，不再乘一半。若看全体，两行都要加权。"]]
          : [[stripe[scope], "这是仅看 Z 标记或只看显色者时的比例。题目还把白色计入分母。"]],
      };
    },
  }),

  reason({
    key: "C04-U05/x-shared-xy",
    title: "父方 Y 上的一份能改变结果吗",
    intro:
      "若标记只在 X 上，雄性在该处只有一份。若标记在 X 和 Y 的共有区，雄性也有两份。两种模型都能出现由母方向儿子传递的表型，却未必给出相同的比例。",
    boundary:
      "这里比较两种明确给定的虚构模型。忽略 X 与 Y 之间的交换。a 只在没有 A 遮盖时表现。实际物种的共有区、交换和表达规律需另有证据，不能仅由相同比例认定位置。",
    task: "让父方 Y 从带 a 改成带 A，保持父方 X 不变。先比较雄性行，再看雌性行是否跟着变化。",
    refs: { slides: [40, 58, 62], zh: [155, 156], en: [121, 129] },
    axes: [
      choose("母方", ["XᴬXᵃ", "XᵃXᵃ", "XᴬXᴬ"]),
      choose("父方 X", ["Xᴬ", "Xᵃ"]),
      choose("共有区模型的 Y", ["Yᵃ", "Yᴬ"], 1),
    ],
    solve: ([m, x, y]) => {
      const mother = ["XᴬXᵃ", "XᵃXᵃ", "XᴬXᴬ"][m],
        father = x ? "Xᵃ" : "Xᴬ",
        other = y ? "Yᴬ" : "Yᵃ";
      const p = [50, 100, 0][m],
        daughters = x ? p : 0,
        sons = y ? 0 : p;
      const changed = p !== sons;
      const why = !p
        ? "母方不提供 a。即使 Y 上的标记不同，两种模型的雄性也都不表现。"
        : y
          ? "共有区的 Y 给出 A，能遮盖来自母方的 a。X 特有区没有这份 A。"
          : "共有区的 Y 给出 a，没有 A 遮盖母源 a，结果与只有母方一份 X 时相同。";
      const proof = table(
        "各性别内表现率（%）",
        ["X 特有区", "共有区"],
        [
          ["雄性", [p, sons + "*"]],
          ["雌性", [daughters, daughters]],
        ],
      );
      return {
        prompt: `虚构 XY 模型中，母方 ${mother}，父方 X 为 ${father}。甲模型的 a 位于 X 特有区，父方 Y 没有这一标记。乙模型的标记在共有区，父方 Y 为 ${other}。忽略交换，无偏分离，只有带 a 且不带 A 才表现。只看雄性中的理论表现率，能区分这两种模型吗？`,
        figure: table(
          "两种模型的父母来源",
          ["母方", "父方 X", "父方 Y"],
          [
            ["甲", [mother, father, "无此位点"]],
            ["乙", [mother, father, other]],
          ],
        ),
        check: { ask: "雄性中的理论表现率是否不同？", options: ["相同", "不同"], answer: changed ? 1 : 0, why },
        steps: [
          `母方 ${mother} 给 Xᵃ 的概率为 ${p}%。在甲模型里，雄性只读这一条 X，因此表现率为 ${p}%。`,
          `乙模型的雄性还从父方得到 ${other}。${why}雄性中的表现率为 ${sons}%。`,
          `雌性总是得到父方 ${father}，不从父方得到 Y。两模型的雌性表现率同为 ${daughters}%。所以只看雄性比例${changed ? "可以区分这两个指定模型" : "不能把两个模型区分开"}。`,
        ],
        stepFigures: [
          tracks("父方的 Y 是否也有该位点", [
            ["甲雄性", ["母 X", "Y 无位点"]],
            ["乙雄性", ["母 X", other + "*"]],
          ]),
          table(
            "母方给 a 时看有无 A 遮盖",
            ["父方给出", "能否遮盖"],
            [
              ["甲雄性", ["Y", "不能"]],
              ["乙雄性", [other, y ? "能*" : "不能*"]],
            ],
          ),
          proof,
        ],
        proof,
        result: `雄性表现率从 ${p}% 到 ${sons}%，雌性均为 ${daughters}%。${why}`,
      };
    },
  }),
  numeric({
    key: "C04-U05/x-sex-expression",
    title: "已知雌性无斑，还可能是杂合子吗",
    intro:
      "常染色体标记能由两性传递，表现规则却可能随性别而变。从性模型让杂合型在两性中表现不同，限性模型则让某一性别的所有基因型都不表现。由表型反推基因型，要先限定观察范围。",
    boundary:
      "只讨论给定的虚构甲虫规则。雌雄传递 A、a 的机会不受斑纹影响，性别与常染色体独立。某性状只在雄性显现，并不足以推出它由 Y 连锁决定。",
    task: "先固定 Aa 与 Aa，改变雌性中 AA 的表现规则。观察分母里哪些基因型重新出现，再换一方的基因型。",
    metric: "无斑雌性中 Aa 的比例",
    refs: { slides: [62, 63, 64], guide: [52, 53, 59, 60] },
    axes: [
      choose("双亲", ["Aa × Aa", "AA × Aa", "Aa × aa", "AA × aa", "aa × aa"]),
      choose("表现规则", ["从性", "限雄表现"]),
    ],
    formula: String.raw`P(Aa\mid F,\text{无斑})=\frac{P(Aa,\text{无斑}\mid F)}{P(\text{无斑}\mid F)}`,
    solve: ([pair, limited]) => {
      const cross = ["Aa × Aa", "AA × Aa", "Aa × aa", "AA × aa", "aa × aa"][pair];
      const [p, q] = cross.split(" × ");
      const cells = [...p].flatMap((x) => [...q].map((y) => [x, y].sort().join("")));
      const names = ["AA", "Aa", "aa"],
        counts = names.map((g) => cells.filter((x) => x === g).length);
      const denominator = 4 - (limited ? 0 : counts[0]),
        answer = (100 * counts[1]) / denominator;
      const rule = limited ? "雌性一律无斑" : "雌性只有 AA 有斑";
      const proof = table(
        "只看雌性时的四个等权格",
        ["全部", "无斑", "目标"],
        names.map((g, i) => [g, [counts[i], i || limited ? counts[i] : 0, i === 1 ? counts[i] + "*" : 0]]),
      );
      return {
        prompt: `虚构甲虫的常染色体标记按 ${cross} 无偏分离，性别独立。雄性有一份 A 就有斑，${rule}。已知一只雌性没有斑纹，它是 Aa 的条件概率为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("亲本与观察条件", [
          ["亲本", cross],
          ["有斑雄性", "AA 和 Aa"],
          ["有斑雌性", limited ? "无" : "仅 AA"],
          ["已知", "雌性无斑"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "把双亲的每一份等位标记分开写成四格。只留下雌性无斑的格子，再在里面找 Aa。",
        guide: [
          amount(
            "四个等权格中有几个是 Aa？",
            counts[1],
            "格",
            [0],
            "父母来源对调时仍要分别计格。",
            `四格是 ${cells.join("、")}，Aa 有 ${counts[1]} 格。`,
          ),
          decide(
            "若有 AA 雌性，应计入无斑分母吗？",
            ["应计入", "应排除"],
            limited ? 0 : 1,
            [2, 3],
            "判断雌性中的表现，不能借用雄性规则。",
            `${rule}，因此 AA 雌性${limited ? "也属于无斑" : "不属于无斑"}。`,
          ),
        ],
        steps: [
          `性别与这一位点独立。把 ${cross} 的四个等概率组合只在雌性中展开，AA、Aa、aa 依次有 ${counts.join("、")} 格。`,
          `${rule}，无斑分母有 ${denominator} 格，其中 Aa 有 ${counts[1]} 格。不能再扣掉在雄性里有斑的 Aa。`,
          `在无斑雌性中求条件概率，${counts[1]} ÷ ${denominator} × 100% ≈ ${answer.toFixed(2)}%。因为已经限定雌性，分子和分母中相同的性别权重相消。`,
        ],
        stepFigures: [
          table(
            "四格分别保留来源",
            [q[0] + " ①", q[1] + " ②"],
            [
              [p[0] + " ①", cells.slice(0, 2)],
              [p[1] + " ②", cells.slice(2)],
            ],
          ),
          table("同一基因型的不同表现", names, [
            ["雄性", ["有", "有", "无"]],
            ["雌性", [limited ? "无" : "有", "无*", "无"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: answer
          ? [[round(answer / 2, 6), "这里已经给定雌性。如果只在分子中再乘一次雌性概率，结果会减半。"]]
          : [[50, "先从亲本重新列四格。双方只能给 a，就没有携带 A 的杂合子。"]],
      };
    },
  }),

  reason({
    key: "C04-U06/x-expression-scale",
    title: "两份表达总量相同，细胞内也相同吗",
    intro:
      "同一组织里，一部分细胞主要表达母源版本，另一部分主要表达父源版本。若两类细胞等多，汇总读数可能正好各半。另一种解释是每个细胞都由两个版本平分表达量。",
    boundary:
      "只比较这两个已给定的理想模型。每个细胞等权，失活 X 上的标记仍可保留部分表达。看见微弱的第二份表达不能直接断定两条 X 完全同等活跃，也不能据一个标记推断整条 X。",
    task: "先只读合计数，再看逐个细胞的两种来源。提高低表达版本的份额，检查两个模型的合计数是否还能相同。",
    refs: { slides: [69, 70, 71, 72, 73], en: [125, 126, 127], guide: [53, 60] },
    axes: [
      choose("观察资料", ["仅有合计", "逐细胞甲", "逐细胞乙"]),
      range("主要版本", 60, 120, 20, 100, "单位"),
      range("低表达占主要版本", 0, 30, 10, 10, "%"),
    ],
    solve: ([view, high, escape]) => {
      const low = (high * escape) / 100,
        half = (high + low) / 2,
        total = 4 * half;
      const mosaic = [
          [high, low],
          [high, low],
          [low, high],
          [low, high],
        ],
        both = Array.from({ length: 4 }, () => [half, half]);
      const data = view === 1 ? mosaic : both;
      const readout =
        view === 0
          ? `只知母源合计 ${total}、父源合计 ${total} 单位`
          : `四个细胞的母源与父源读数依次为 ${data.map(([a, b]) => "(" + a + "，" + b + ")").join("、")} 单位`;
      const why =
        view === 0
          ? "两种分布都能给出这份合计，汇总后失去了同一细胞内两种来源如何搭配的信息。"
          : view === 1
            ? "单个细胞有一高一低，两类细胞的主要来源刚好相反，符合分区表达。"
            : "每个细胞的两种来源都相等，符合逐细胞平分。";
      const proof = table(
        "合计相同，来源搭配不同",
        ["分区 母", "分区 父", "平分 母", "平分 父"],
        [
          ...mosaic.map(([a, b], i): [string, number[]] => ["细胞 " + (i + 1), [a, b, half, half]]),
          ["合计", [total + "*", total + "*", total + "*", total + "*"]],
        ],
      );
      return {
        prompt: `虚构组织有四个等权细胞，比较两个模型。分区模型有两个细胞以母源为主、两个以父源为主，主要版本表达 ${high} 单位，另一版本为其 ${escape}%。平分模型中每个细胞总量与分区模型相同，母源和父源各占一半。当前${readout}。忽略读数误差，现有证据能区分两个模型吗？`,
        figure:
          view === 0
            ? bars("组织汇总表达量", "单位", [
                ["母源", total],
                ["父源", total],
              ])
            : table(
                "逐细胞的读数（单位）",
                ["母源", "父源"],
                data.map((v, i) => ["细胞 " + (i + 1), v]),
              ),
        check: {
          ask: "根据现有读数能在两个候选模型之间作出选择吗？",
          options: ["不能", "能"],
          answer: view === 0 ? 0 : 1,
          why,
        },
        steps: [
          `分区模型中低表达版本为 ${high} × ${escape}% = ${low} 单位，每个细胞合计 ${high + low}。两个细胞以母源为主，另两个方向相反，母源总量为 2 × ${high} + 2 × ${low} = ${total} 单位。父源同样多。`,
          `平分模型每种来源每细胞贡献 ${high + low} ÷ 2 = ${half} 单位。四个细胞合计各为 4 × ${half} = ${total} 单位。`,
          `${why}${low ? "在分区模型中，次要来源仍有 " + low + " 单位，不能把非零读数直接等同于平分。" : "这里低表达设为零，逐细胞可直接区分单一来源与两种来源共同表达。"}`,
        ],
        stepFigures: [
          table(
            "分区模型中各有两个细胞",
            ["母源", "父源"],
            [
              ["母源为主", [high + "*", low]],
              ["父源为主", [low, high + "*"]],
            ],
          ),
          table(
            "比较一个细胞的两种分配",
            ["母源", "父源", "合计"],
            [
              ["母源为主", [high, low, high + low]],
              ["均分", [half, half, 2 * half]],
            ],
          ),
          proof,
        ],
        proof,
        result: `两模型的两种来源各合计 ${total} 单位。${why}`,
      };
    },
  }),
];
