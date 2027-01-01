import { choose, numeric, range, type NumericTopic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const pools = ["余下全部", "排除姐妹", "仅限父源"];
const pairsByFlip = ["Abc/aBC", "AbC/aBc", "ABc/abC"];
const asPercent = "填百分号前的数值，保留两位小数。";
function decimal(value: number) {
  const digits = value.toFixed(2);
  return Number(digits) === value ? digits : "≈ " + digits;
}
function relation(value: number) {
  const label = decimal(value);
  return label.startsWith("≈") ? label : "＝ " + label;
}

export const chromReview: NumericTopic[] = [
  numeric({
    key: "C04-U01/x-chromatid-draw",
    title: "抽到同号的非姐妹单体有多大机会",
    intro:
      "复制后的每条染色体有两条姐妹单体。把单体分别画成卡片，先拿走一张母源 1 号，再按指定范围抽一张。在可抽的 m 张里，数出与第一张同号、但来自另一条同源体的 k 张。",
    boundary:
      "只讨论二倍体复制后、交换前的常染色体。第二张在给定范围内等概率抽取。抽卡用于辨认来源，不模拟细胞中单体的分离概率。",
    task: "保持同源对数不变，从全部余卡改为排除姐妹，再改为只抽父源。核对目标卡的张数和抽取范围各变了几次。",
    metric: "抽到同号非姐妹单体的概率",
    refs: { slides: [9, 10, 11, 16], zh: [66], en: [116] },
    axes: [range("同源染色体对数", 2, 8, 1, 4, "对"), choose("第二张的范围", pools, 1)],
    formula: String.raw`P=\frac{k}{m}`,
    solve([n, mode]) {
      const total = 4 * n;
      const removed = [1, 2, 2 * n][mode];
      const pool = total - removed;
      const answer = 200 / pool;
      const filter = [
        "只去掉已取走的一张。",
        "已取的单体和它的姐妹来自同一条母源 1 号，两张都不再抽。",
        `全部 ${2 * n} 张母源卡都不在范围内，其中已经包括取走的那张。`,
      ][mode];
      const proof = table(
        "按第二张的抽取范围计算",
        ["目标卡", "可抽卡", "概率约为"],
        [[pools[mode], [2, pool, answer.toFixed(2) + "%*"]]],
      );
      return {
        prompt: `只看假想二倍体的 ${n} 对常染色体。复制后、交换前，每条染色单体画一张卡。先取走母源 1 号的一条单体，不放回。${["从全部余卡中", "从余卡中排除第一张的姐妹，再从剩下的卡中", "只从父源卡中"][mode]}等概率抽取第二张。抽到与第一张同号的非姐妹单体的概率为百分之几？${asPercent}`,
        figure: pairs("已抽一张单体卡", [
          ["同源体", n + " 对"],
          ["状态", "复制后"],
          ["第一张", "母源 1 号"],
          ["再抽范围", pools[mode]],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先数允许抽的单体，再逐张核对 1 号单体与第一张的关系。同号和姐妹是两种条件。",
        guide: [
          amount(
            "取第一张以前共有多少张单体卡？",
            total,
            "张",
            [0, 1],
            "每对包括两条同源染色体，复制后每条各有一对姐妹单体。",
            `每对同源体给出 4 张卡，全部有 ${n} × 4 ＝ ${total} 张。`,
          ),
          amount(
            "按本次规则，第二张可从多少张卡中抽？",
            pool,
            "张",
            [0, 2, 3],
            "把取走的卡和不符合范围的卡列在一起，重叠时只扣一次。",
            `${filter}可抽 ${total} − ${removed} ＝ ${pool} 张。`,
          ),
        ],
        steps: [
          `每对同源体有两条染色体，各复制出一对姐妹单体。${n} 对共有 ${n} × 4 ＝ ${total} 张卡。`,
          `${filter}可抽 ${total} − ${removed} ＝ ${pool} 张。1 号中能满足非姐妹条件的是父源的两张。`,
          `每张等可能，目标概率为 2/${pool} ${relation(answer)}%。母源 1 号的另一张即使可以抽到，也不计入分子。`,
        ],
        stepFigures: [
          table(
            "复制后的单体卡",
            ["染色体", "每条单体数", "卡数"],
            [
              ["一对", [2, 2, 4]],
              [n + " 对", [2 * n, 2, total + "*"]],
            ],
          ),
          tracks(`可抽 ${pool} 张，只看 1 号的目标卡`, [
            ["母源", ["已取", mode ? "排除" : "姐妹"]],
            ["父源", ["可选*", "可选*"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [100 / pool, "父源 1 号复制后有两条单体，它们和第一张的关系相同。"],
          [
            200 / (mode ? total - 1 : total),
            mode ? "检查是否只扣掉了第一张，还没按指定范围筛选。" : "第一张不放回，不能再出现在分母里。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C04-U06/x-escape-share",
    title: "从小体分布反推失活 X 的表达比例",
    intro:
      "在 N 个核中，分别有 n₁、n₂ 个核带一个、两个巴氏小体。每核有一条活跃 X，贡献 u，失活 X 每条贡献它的 f 倍。总表达量 T 扣除活跃来源后，剩余量应分给多少条失活 X？",
    boundary:
      "虚构的同类细胞均有两套常染色体，小体清晰可辨。只讨论一个标记，假设各条失活 X 对它的贡献相同，各份表达量相加。结论不能外推到整条 X。",
    task: "固定总表达量，把一部分无小体的核换成有两个小体的核。比较每条失活 X 的贡献。再把总量调到 1600，检查哪些数量仍会变。",
    metric: "每条失活 X 相对一条活跃 X 的表达比例",
    refs: { slides: [66, 67, 68, 69, 70, 73, 74], en: [125, 126, 127] },
    axes: [
      range("一个小体的核", 6, 12, 1, 8, "个"),
      range("两个小体的核", 2, 5, 1, 4, "个"),
      range("标记总表达量", 1600, 2000, 80, 1840, "单位"),
    ],
    formula: String.raw`f=\frac{T-Nu}{(n_1+2n_2)u}`,
    solve([one, two, total]) {
      const zero = 20 - one - two,
        inactive = one + 2 * two,
        base = 80 * 20;
      const extra = total - base,
        scale = 80 * inactive;
      const answer = (100 * extra) / scale;
      const proof = path(
        "把失活来源与同数活跃拷贝相比",
        [
          ["失活来源", extra + " 单位"],
          ["同数活跃", scale + " 单位"],
          ["相对表达", decimal(answer) + "%"],
        ],
        [2],
      );
      return {
        prompt: `一页虚构记录里，分别有 ${zero}、${one}、${two} 个细胞核能清楚看到 0、1、2 个巴氏小体。每核一条活跃 X，其余 X 各形成一个小体。某标记在每条活跃 X 上表达 80 单位。各条失活 X 对它的贡献彼此相同，数值未知。各份相加共 ${total} 单位。每条失活 X 的表达量是一条活跃 X 的百分之几？${asPercent}`,
        figure: pairs("按每核小体数分组", [
          ["零个", zero + " 核"],
          ["一个", one + " 核"],
          ["两个", two + " 核"],
          ["每条活跃 X", "80 单位"],
          ["全部表达", total + " 单位"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先数全部活跃 X 和失活 X。扣去活跃来源后，用同样条数的活跃 X 作比较基准。",
        guide: [
          amount(
            "这些核合计有多少条失活 X？",
            inactive,
            "条",
            [0, 1, 2],
            "每组核数乘每核的小体数，再将各组相加。",
            `失活 X 共 ${zero} × 0 ＋ ${one} × 1 ＋ ${two} × 2 ＝ ${inactive} 条。`,
          ),
          amount(
            "所有活跃 X 合计贡献多少表达量？",
            base,
            "单位",
            [0, 1, 2, 3],
            "不论有没有小体，每个核都要计入一条活跃 X。",
            `三组共 ${zero} ＋ ${one} ＋ ${two} ＝ 20 个核，活跃 X 共贡献 20 × 80 ＝ ${base} 单位。`,
          ),
        ],
        steps: [
          `三组共有 ${zero} ＋ ${one} ＋ ${two} ＝ 20 个核，故有 20 条活跃 X。失活 X 要按小体数加权，合计 ${one} ＋ 2 × ${two} ＝ ${inactive} 条。`,
          `活跃 X 共贡献 20 × 80 ＝ ${base} 单位。失活 X 共同贡献 ${total} − ${base} ＝ ${extra} 单位。`,
          `若这 ${inactive} 条都按活跃水平表达，会有 ${inactive} × 80 ＝ ${scale} 单位。每条的相对表达为 ${extra}/${scale} ${relation(answer)}%。${extra ? "有两个小体的核贡献两份失活来源。" : "本题的总量恰好由活跃 X 全部解释。"}`,
        ],
        stepFigures: [
          table(
            "从核数换成 X 条数",
            ["核数", "活跃 X", "失活 X"],
            [
              ["零个", [zero, zero, 0]],
              ["一个", [one, one, one]],
              ["两个", [two, two, 2 * two + "*"]],
              ["合计", [20, "20*", inactive + "*"]],
            ],
          ),
          parts(
            "总表达量的来源",
            "单位",
            [
              ["活跃 X", base],
              ["失活 X", extra],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: extra
          ? [
              [
                (100 * extra) / (80 * (one + two)),
                "有两个小体的核要计两条失活 X，不能把带小体的核数直接当作条数。",
              ],
              scale === total
                ? [
                    (100 * extra) / (80 * (inactive + 20)),
                    "余量来自失活 X。把它分给全部 X 会低估每条失活 X 的贡献。",
                  ]
                : [(100 * extra) / total, "失活来源占总量的份额和单条拷贝的相对表达使用不同分母。"],
            ]
          : [[100, "总表达量已由活跃拷贝解释。再检查失活拷贝还分到多少。"]],
      };
    },
  }),

  numeric({
    key: "C05-U04/x-order-bias",
    title: "把记录列序当成图序会多算多少图距",
    intro:
      "在 N 个后代中，双交换型有 D 个。它们和最接近的亲本型只差中间标记。若照记录列序把 B 放在中间，算作双交换的就变成只差 B 的那一组，记为 D(B)。",
    boundary:
      "自拟的短区间记录。各类存活与检出机会相同，忽略更高次交换，已知计数最少的互惠组代表双交换。每段用重组百分数估计厘摩数。",
    task: "先把 AbC 和 aBc 的合计调到最少，观察误差。再让另外两组轮流最少，比较哪一组会被计入两次。",
    metric: "按列序计算时多出的图距",
    refs: { slides: [39, 41, 42, 43, 44, 46], zh: [164], en: [162] },
    axes: [
      range("Abc 和 aBC", 5, 85, 20, 45, "个"),
      range("AbC 和 aBc", 10, 90, 20, 70, "个"),
      range("ABc 和 abC", 15, 95, 20, 15, "个"),
    ],
    formula: String.raw`\Delta d=\frac{100(D(B)-D)}{N}\,\mathrm{cM}`,
    solve([a, b, c]) {
      const counts = [a, b, c],
        others = a + b + c;
      const d = Math.min(...counts),
        index = counts.indexOf(d);
      const mid = "ABC"[index],
        order = ["B–A–C", "A–B–C", "A–C–B"][index];
      const assumed = (others + b) / 10,
        corrected = (others + d) / 10;
      const answer = (b - d) / 10;
      const proof = path(
        "比较两段图距之和",
        [
          ["按列序", assumed.toFixed(1) + " cM"],
          ["按双交换型", corrected.toFixed(1) + " cM"],
          ["多算", answer.toFixed(1) + " cM"],
        ],
        [2],
      );
      return {
        prompt: `虚构的三点测交共 1000 个后代，按 A、B、C 三列记录。亲本型 ABC 和 abc 合计 ${1000 - others} 个。三组互惠型 Abc/aBC、AbC/aBc、ABc/abC 各有 ${a}、${b}、${c} 个。各类同等存活，已知最少组是双交换型。两段均短，忽略更高次交换，按各段重组百分数估计厘摩数。直接把 B 放在中间，比按双交换型定序多算多少 cM？列序正确时填 0，保留一位小数。`,
        figure: bars("按记录列序合并互惠型", "个", [
          ["ABC/abc", 1000 - others],
          [pairsByFlip[0], a],
          [pairsByFlip[1], b],
          [pairsByFlip[2], c],
        ]),
        answer,
        unit: "cM",
        tolerance: tol(1),
        hint: "先把每组都与较接近的亲本型比较。再看两种图序各把哪一组同时计入左右两段。",
        guide: [
          amount(
            "三组非亲本型合计有多少个后代？",
            others,
            "个",
            [1, 2, 3],
            "每组已合并两个互惠型，此处每个后代只数一次。",
            `除亲本型之外共 ${a} ＋ ${b} ＋ ${c} ＝ ${others} 个。`,
          ),
          amount(
            "按双交换型定序后，仅在一个区间显示重组的有多少个后代？",
            others - d,
            "个",
            [1, 2, 3],
            "先找出两个区间都显示重组的那一组，再把它从非亲本型中扣除。",
            `${pairsByFlip[index]} 这组最少，共 ${d} 个。它与最接近的亲本型只差 ${mid}，故 ${mid} 居中。只在一段重组的有 ${others} − ${d} ＝ ${others - d} 个。`,
          ),
        ],
        steps: [
          `按题设，最少的 ${pairsByFlip[index]} 组共 ${d} 个。与各自最接近的亲本型相比，只有 ${mid} 换了来源，图序可写成 ${order}。`,
          `非亲本型共 ${a} ＋ ${b} ＋ ${c} ＝ ${others} 个。单交换记一段，双交换记两段。按列序要再加 ${b} 个，按双交换型定序应再加 ${d} 个。`,
          `每 1000 个后代中每多计 10 次重组，对应 1 cM。两段之和相差 ${assumed.toFixed(1)} − ${corrected.toFixed(1)} ＝ ${answer.toFixed(1)} cM。${index === 1 ? "这里 B 恰好居中，两种算法一致。" : "两种算法的差别只来自第二次计入的那一组。"}`,
        ],
        stepFigures: [
          table(
            "逐组寻找变换来源的标记",
            ["合计", "只差"],
            [
              [pairsByFlip[0], [a, index === 0 ? "A*" : "A"]],
              [pairsByFlip[1], [b, index === 1 ? "B*" : "B"]],
              [pairsByFlip[2], [c, index === 2 ? "C*" : "C"]],
            ],
          ),
          table(
            "两段重组计数相加",
            ["先计", "再加", "总计"],
            [
              ["按列序", [others, b + "*", others + b]],
              ["按双交换型", [others, d + "*", others + d]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [assumed, "你得到了按列序计算的总图距，还要和依据双交换型得到的总图距作差。"],
          [
            answer === 0 ? b / 10 : b - d,
            answer === 0
              ? "检查两种图序是否把同一组计入了两次。"
              : "这是多计的重组次数。要除以后代总数，再乘 100 换成厘摩数。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U06/x-map-boundary",
    title: "两段图距增长快慢不同，分界在哪",
    intro:
      "物理全长为 L，分界距左端 x。每走 1 Mb 增加的图距就是斜率。左、右两段的斜率分别为 h 和 r，两段贡献的图距加起来就是总图距 D。",
    boundary:
      "假想图谱从 0 Mb 起算，左右两段内各自均匀，图距可相加。只在这个分段模型内反推位置，不把 cM 和 Mb 当作能按统一比例换算的单位。",
    task: "保持全长和总图距不变，调高左段斜率。观察分界向哪边移动，再用左右两段图距之和检验。",
    metric: "从左端量起的分界位置",
    refs: { slides: [68, 69, 70, 71, 72, 73], zh: [360], en: [169] },
    axes: [
      range("物理全长", 5, 8, 1, 7, "Mb"),
      range("总图距", 9, 14, 1, 12, "cM"),
      range("左段斜率", 3, 6, 1, 4, "cM/Mb"),
    ],
    formula: String.raw`D=hx+r(L-x)`,
    solve([length, distance, left]) {
      const extra = distance - length,
        gap = left - 1,
        answer = extra / gap;
      const proof = path(
        "多出的图距全来自左段",
        [
          ["多出图距", extra + " cM"],
          ["每 Mb 多出", gap + " cM"],
          ["分界位置", decimal(answer) + " Mb"],
        ],
        [2],
      );
      return {
        prompt: `一张假想图谱从 0 延伸到 ${length} Mb，首尾相距 ${distance} cM。图距连续，左段每 Mb 增加 ${left} cM，右段每 Mb 增加 1 cM，两段内各自均匀。分界在距左端多少 Mb 处？保留两位小数。`,
        figure: pairs("同一段的两把标尺", [
          ["物理全长", length + " Mb"],
          ["总图距", distance + " cM"],
          ["左段每 Mb", left + " cM"],
          ["右段每 Mb", "1 cM"],
        ]),
        answer,
        unit: "Mb",
        tolerance: tol(2),
        hint: "假想全段都按右段斜率累加。每改用 1 Mb 的左段斜率，图距比刚才多多少？",
        guide: [
          amount(
            "实际总图距比全按右段斜率计算多多少？",
            extra,
            "cM",
            [0, 1, 3],
            "用全长乘右段斜率，再与实际总图距比较。",
            `全按右段计算有 ${length} × 1 ＝ ${length} cM，实际多出 ${distance} − ${length} ＝ ${extra} cM。`,
          ),
          amount(
            "每 1 Mb 左段比等长右段多贡献多少图距？",
            gap,
            "cM",
            [2, 3],
            "用同一段物理长度比较两边的图距增量。",
            `每 1 Mb 从右段换成左段，图距多 ${left} − 1 ＝ ${gap} cM。`,
          ),
        ],
        steps: [
          `全长 ${length} Mb 若都按右段的 1 cM/Mb 计算，只有 ${length} cM。实际总图距为 ${distance} cM，超出 ${distance} − ${length} ＝ ${extra} cM。`,
          `左段每 1 Mb 贡献 ${left} cM，基准中已计入 1 cM，所以每 1 Mb 只多出 ${left} − 1 ＝ ${gap} cM。`,
          `从左端量起，分界位置 x ＝ ${extra}/${gap} ${relation(answer)} Mb。两段图距相加为 ${left}x ＋ (${length} − x) ＝ ${distance} cM。`,
        ],
        stepFigures: [
          parts(
            "总图距分成基准和超出量",
            "cM",
            [
              ["全按右段", length],
              ["超出", extra],
            ],
            [1],
          ),
          table(
            "只比较 1 Mb",
            ["已计入", "多出", "图距"],
            [
              ["右段", [1, 0, "1 cM"]],
              ["左段", [1, gap + "*", left + " cM"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [distance / left, "把整段图距都分给了左段。右段也贡献图距，需要先扣除基准。"],
          [extra / left, "分子已扣除基准。分母也只能用每 Mb 超出基准的部分。"],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U02/x-repeat-sources",
    title: "同有四份区段，三加一的占多少",
    intro:
      "两条同源染色体合起来有四份 R，可能是三份和一份，也可能各有两份。甲组 A 和乙组 B 的签数分别为 a 和 b。只看合计四份的后代 F，两组的权重都要乘上各自产生这类后代的概率。",
    boundary:
      "自拟的常染色体区段模型。双亲独立、等概率传递各自的一条同源体，R 份数随整条同源体传递，后代同等可见。只比较份数的分配，不从总数推断表型。",
    task: "先给两组各 8 张签，比较限定四份前后的甲组比例。再改变甲组签数，使四份后代中两种排列各占一半。",
    metric: "总计四份的后代中三加一所占比例",
    refs: { slides: [17, 18, 19, 20, 21], zh: [246] },
    axes: [range("甲组签数", 4, 24, 4, 12, "张"), range("乙组签数", 4, 24, 4, 8, "张")],
    formula: String.raw`P(A\mid F)=\frac{aP(F\mid A)}{aP(F\mid A)+bP(F\mid B)}`,
    solve([a, b]) {
      const kept = a / 2,
        total = kept + b,
        answer = (100 * kept) / total;
      const proof = path(
        "只在总数为四份的后代中比较",
        [
          ["三加一", kept + " 单位"],
          ["二加二", b + " 单位"],
          ["三加一占比", decimal(answer) + "%"],
        ],
        [2],
      );
      return {
        prompt: `在虚构家系中，甲组双亲各有一对同源体，分别带 3 份和 1 份 R。乙组双亲的两条同源体各带 2 份。甲有 ${a} 张签，乙有 ${b} 张签。等概率抽一张签选组，再随机看该组一个后代。双亲各自独立等概率传递一条同源体，R 份数不变，后代同等可见。已知后代共有 4 份 R，不分亲本方向，两条同源体上分别有 3 份和 1 份的概率为百分之几？${asPercent}`,
        figure: pairs("先抽组，再看后代", [
          ["甲每位亲本", "3 ＋ 1"],
          ["乙每位亲本", "2 ＋ 2"],
          ["甲签数", a + " 张"],
          ["乙签数", b + " 张"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "分别画出各组的传递组合。只保留总计四份的格子，再把两组的签数纳入比较。",
        guide: [
          amount(
            "甲组四个等可能的传递组合中，有几个合计四份？",
            2,
            "个",
            [0],
            "把两位亲本给出的份数分开记，亲本方向互换也占一个格子。",
            "甲组的四格是 3 ＋ 3、3 ＋ 1、1 ＋ 3、1 ＋ 1。中间两格都符合条件。",
          ),
          amount(
            "每张签算 1 单位权重，只看四份后代时两组共保留多少权重？",
            total,
            "单位",
            [0, 1, 2, 3],
            "每组的签数乘该组出现四份的概率，再把两项相加。",
            `甲保留一半，乙全部保留。合计 ${a} ÷ 2 ＋ ${b} ＝ ${total} 单位。`,
          ),
        ],
        steps: [
          `每张签算 1 单位权重。甲组每格占 ${a}/4 ＝ ${a / 4} 单位权重。3 ＋ 1 和 1 ＋ 3 都合计四份，保留两格，共 ${kept} 单位。`,
          `乙组无论哪两条同源体相遇都是 2 ＋ 2，保留全部 ${b} 单位。总计四份的后代共占 ${kept} ＋ ${b} ＝ ${total} 单位权重。`,
          `三加一只来自甲组。限定总计四份后，它的概率为 ${kept}/${total} ${relation(answer)}%。直接按两组签数分配会把甲组的两份和六份后代也算进来。`,
        ],
        stepFigures: [
          table(
            `甲组后代总份数，每格权重 ${a / 4}`,
            ["给 3 份", "给 1 份"],
            [
              ["给 3 份", [6, "4*"]],
              ["给 1 份", ["4*", 2]],
            ],
          ),
          tree("按组计算保留的权重", a + b + " 张签", [
            ["甲 " + a + " 张", "保留一半", kept + " 单位"],
            ["乙 " + b + " 张", "全部保留", b + " 单位"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [(100 * a) / (a + b), "这是先抽到甲组的概率。甲组还要排除不满足四份的两种组合。"],
          [(100 * kept) / (a + b), "分子已限定四份，分母也要只保留总数为四份的后代。"],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U07/x-division-mixture",
    title: "从多一条的产物数反推减Ⅰ不分离的占比",
    intro:
      "一次减数分裂留下四个产物。把 E 个异常组按不分离时期分为减Ⅰ和减Ⅱ两类，组数分别记为 MⅠ、MⅡ。两类对多一条的产物总数 H 贡献不同。",
    boundary:
      "只跟踪一对同源染色体。每组四个产物全部入表，异常组只有一次不分离，其他分离均正常。虚构记录只能说明这批异常组的构成。",
    task: "将总组数调到 24，正常组调到 6，观察只有 18 个多一条的产物时能否有减Ⅰ异常。再用总计 20 组、正常 8 组和 24 个多一条的产物检验另一端。",
    metric: "异常组中减Ⅰ不分离所占比例",
    refs: { slides: [99, 100, 101], zh: [267], en: [143, 144] },
    axes: [
      range("总组数", 20, 24, 1, 22, "组"),
      range("正常组数", 6, 8, 1, 7, "组"),
      range("多一条的产物", 18, 24, 1, 21, "个"),
    ],
    formula: String.raw`H=2M_{\mathrm{I}}+M_{\mathrm{II}},\qquad E=M_{\mathrm{I}}+M_{\mathrm{II}}`,
    solve([groups, normal, high]) {
      const abnormal = groups - normal,
        first = high - abnormal,
        second = abnormal - first;
      const answer = (100 * first) / abnormal;
      const pitfalls: [number, string][] = [];
      if (first > 0) pitfalls.push([(100 * first) / groups, "减Ⅰ组数应与异常组数比较，先排除完全正常的组。"]);
      if (first > 0 && second > 0)
        pitfalls.push([
          (200 * first) / high,
          "这是多一条的产物中来自减Ⅰ异常的份额。每组贡献的这类产物数并不相同。",
        ]);
      else
        pitfalls.push([
          (100 * high) / (4 * groups),
          "这是全部产物中多一条的比例。所求比例要按发生异常的组数计算。",
        ]);
      const proof = table(
        "以异常组为分母",
        ["组数", "n ＋ 1", "组数占比"],
        [
          ["减Ⅰ", [first, 2 * first, answer.toFixed(2) + "%*"]],
          ["减Ⅱ", [second, second, ((100 * second) / abnormal).toFixed(2) + "%"]],
          ["合计", [abnormal + "*", high, "100%"]],
        ],
      );
      return {
        prompt: `虚构记录共有 ${groups} 组减数分裂，每组四个产物全部计入，其中 ${normal} 组完全正常。只看一对同源染色体。每个异常组仅发生一次不分离，或在减Ⅰ，或在减Ⅱ的其中一支。其余分离都正常。全部产物中有 ${high} 个比正常单倍数 n 多一条。异常组中有百分之几发生了减Ⅰ不分离？${asPercent}`,
        figure: pairs("完整的四产物记录", [
          ["全部", groups + " 组"],
          ["正常", normal + " 组"],
          ["每组产物", "4 个"],
          ["n ＋ 1", high + " 个"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先数异常组，再分别画出两种不分离的四个产物。把所有异常暂按减Ⅱ单支不分离计算，和记录比较。",
        guide: [
          decide(
            "哪一类异常组中仍有两个染色体数为 n 的产物？",
            ["减Ⅰ不分离", "减Ⅱ单支不分离"],
            1,
            [2],
            "想一想减Ⅰ结束后，哪种情况下还有一支能完全正常地分开。",
            "减Ⅱ只有一支不分离，另一支仍产生两个普通产物。减Ⅰ不分离时两支都受影响。",
          ),
          amount(
            "若异常组全是减Ⅱ单支不分离，会有多少个 n ＋ 1 产物？",
            abnormal,
            "个",
            [0, 1, 2],
            "先扣除正常组，每个异常组只有一支出现一多一少。",
            `异常共 ${groups} − ${normal} ＝ ${abnormal} 组，每组贡献一个多一条的产物，合计 ${abnormal} 个。`,
          ),
        ],
        steps: [
          `正常的 ${normal} 组不贡献 n ＋ 1 产物。异常共有 ${groups} − ${normal} ＝ ${abnormal} 组，最后只在这些组中计算比例。`,
          "减Ⅰ不分离使两条同源体去向相同，形成两个多一条和两个少一条的产物。减Ⅱ单支不分离只给出一个多一条、一个少一条，另两个正常。",
          `若全是减Ⅱ异常，应有 ${abnormal} 个多一条的产物。每改记一组为减Ⅰ异常就多一个，故减Ⅰ异常有 ${high} − ${abnormal} ＝ ${first} 组，减Ⅱ异常有 ${second} 组。`,
          `减Ⅰ占异常组的 ${first}/${abnormal} ${relation(answer)}%。核对产物数，2 × ${first} ＋ ${second} ＝ ${high} 个，与记录一致。`,
        ],
        stepFigures: [
          parts(
            "把正常组与异常组分开",
            "组",
            [
              ["正常", normal],
              ["异常", abnormal],
            ],
            [1],
          ),
          tracks("每组四个产物，标出多一条的", [
            ["减Ⅰ", ["n+1*", "n+1*", "n−1", "n−1"]],
            ["减Ⅱ", ["n+1*", "n−1", "n", "n"]],
          ]),
          path(
            "从多出的产物数推组数",
            [
              ["全按减Ⅱ", abnormal + " 个"],
              ["实际", high + " 个"],
              ["减Ⅰ异常", first + " 组"],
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
    key: "C04-U01/x-triple-heterozygotes",
    title: "三个位点都杂合的豌豆预计有多少株",
    intro:
      "高茎既可能是 TT，也可能是 Tt。只看高茎时，Tt 在保留下来的格子里占多大比例？把三个位点的配子组合列成等可能的格子，记统计范围内有 m 格，其中全杂合的有 h 格，再按范围内的株数 n 估算。",
    boundary:
      "自拟的豌豆分离模型。三个位点独立，每对等位基因等概率分离，大写版本完全显性，各型等存活。给定株数指符合统计范围的子代数，期望株数可以有小数。",
    task: "先在全部 640 株子代中估算全杂合株数，再分别统计 640 株高茎和 640 株高茎紫花子代。留意符合范围的格数与全杂合的格数怎样变化。",
    metric: "三个位点全杂合的期望株数",
    refs: { slides: [2, 3, 4, 5, 6], zh: [66], en: [116] },
    axes: [
      range("范围内的株数", 320, 960, 80, 640, "株"),
      choose("统计范围", ["全部子代", "高茎", "高茎紫花", "高茎紫花饱满荚"]),
    ],
    formula: String.raw`E(X)=n\frac{h}{m}`,
    solve([n, k]) {
      const traits = ["高茎", "紫花", "饱满荚"];
      const group = k ? traits.slice(0, k).join("") + "子代" : "全部子代";
      const slots = traits.map((_, i) => (i < k ? 3 : 4));
      const pool = slots.reduce((a, b) => a * b, 1),
        hits = 2 ** 3;
      const answer = (n * hits) / pool;
      const proof = path(
        "从格数换算成期望株数",
        [
          ["范围内", n + " 株"],
          ["全杂合比例", hits + "/" + pool],
          ["预计全杂合", decimal(answer) + " 株"],
        ],
        [2],
      );
      return {
        prompt: `假想豌豆 TtVvIi 自交，三个位点独立、正常分离，配子随机结合，各型等存活。T、V、I 分别决定高茎、紫花、饱满荚，均完全显性。从${group}中随机统计 ${n} 株，不再按其他性状筛选。其中恰为 TtVvIi 的期望株数是多少？保留两位小数。`,
        figure: pairs("先看这批子代从哪里选出", [
          ["自交亲本", "TtVvIi"],
          ["茎高", k >= 1 ? traits[0] : "不限"],
          ["花色", k >= 2 ? traits[1] : "不限"],
          ["荚形", k >= 3 ? traits[2] : "不限"],
          ["范围内", n + " 株"],
        ]),
        answer,
        unit: "株",
        tolerance: tol(2),
        hint: "先分别列出每个位点的四个等可能组合。只在符合统计范围的格子里找全杂合型，再乘这批的株数。",
        guide: [
          amount(
            "三个位点各画四个等可能的格子。把三处的格子组合后，有多少格符合统计范围？",
            pool,
            "格",
            [0, 1, 2, 3],
            "性状不限就保留四格。限定显性时，去掉隐性纯合的格子。",
            `按茎高、花色、荚形依次保留 ${slots.join("、")} 格。独立分配，合计 ${slots.join(" × ")} ＝ ${pool} 格。`,
          ),
          amount(
            "在保留的等可能组合里，TtVvIi 占几格？",
            hits,
            "格",
            [0, 1, 2, 3],
            "杂合时大写版本可能来自任一方。核对统计范围会不会排除其中一个方向。",
            "每个位点的两种杂合组合都表现显性，全部保留。三个位点同时杂合占 2 × 2 × 2 ＝ 8 格。",
          ),
        ],
        steps: [
          `单看 Tt 自交，T 与 t 结合有 T × t 和 t × T 两种方向，四个等可能的格子中有两个是杂合型。其余两处同理。统计${group}时，三个座位分别保留 ${slots.join("、")} 格。`,
          `把三处保留的格数相乘得到 ${slots.join(" × ")} ＝ ${pool} 格。三处各有两格杂合，合起来 TtVvIi 占 2 × 2 × 2 ＝ ${hits} 格。`,
          `在${group}中，全杂合比例为 ${hits}/${pool}。预计 ${n} × ${hits}/${pool} ${relation(answer)} 株。${k ? "这里给的是限定范围内的株数，无须再乘这些表型出现的概率。" : "实际株数会有抽样波动。"}`,
        ],
        stepFigures: [
          table(
            "每个座位分别数四格",
            ["要求", "保留", "其中杂合"],
            [
              ["T 位点", [k >= 1 ? traits[0] : "不限", slots[0] + "*", 2]],
              ["V 位点", [k >= 2 ? traits[1] : "不限", slots[1] + "*", 2]],
              ["I 位点", [k >= 3 ? traits[2] : "不限", slots[2] + "*", 2]],
            ],
          ),
          parts(
            "统计范围内的等可能组合",
            "格",
            [
              ["三处杂合", hits],
              ["其余", pool - hits],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [n / pool, "同一杂合型可以由两个方向的配子组合产生。三个座位都要保留这两种方向。"],
          [
            k ? n / 8 : (n * 27) / 64,
            k
              ? "只有统计全部子代时才直接用八分之一。先按指定表型重新确定分母。"
              : "三项都显性还包括一些纯合型。题目限定三处都杂合。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U07/x-maize-map",
    title: "从玉米三点测交的八类计数求并发系数",
    intro:
      "先把三列都互补的行配成一对，比较亲本型和双交换型来定图序。N 株中，双交换 D 株同时计入左、右两段的重组数 L 和 R。把实测双交换数与两段独立时的期望数相比，就得到并发系数 C。",
    boundary:
      "沿用课上玉米标记，计数为自拟数据。各类均可辨、等存活，每段至多发生一次交换。题设保证最多和最少的互惠组分别为亲本型和双交换型。图距按分段重组百分数近似估算。",
    task: "固定 ++y 和 b+y 的株数，调高 +++ 的株数。观察实测双交换数和独立期望怎样变化。再把前两项调到最小，找出两数相同的情形。",
    metric: "并发系数 C",
    refs: { slides: [41, 42, 48, 49, 50, 87, 92, 93, 94], zh: [164, 168], en: [162, 166] },
    axes: [
      range("++y 类", 66, 98, 4, 74, "株"),
      range("b+y 类", 108, 144, 6, 126, "株"),
      range("+++ 类", 10, 22, 2, 20, "株"),
    ],
    formula: String.raw`E_D=\frac{LR}{N},\qquad C=\frac{D}{E_D}`,
    solve([x, y, z]) {
      // 三组非亲本型的互惠差固定，亲本型均分剩余计数后分别加减 12。
      const n = 1000;
      const otherLeft = x - 6,
        otherRight = y - 8,
        otherDouble = z - 2;
      const sl = x + otherLeft,
        sr = y + otherRight,
        d = z + otherDouble,
        p = n - sl - sr - d;
      const parent = p / 2 + 12,
        complement = p - parent;
      const rows: [string, number][] = [
        ["++y", x],
        ["b++", complement],
        ["b+y", y],
        ["+++", z],
        ["bv+", otherLeft],
        ["+v+", otherRight],
        ["bvy", otherDouble],
        ["+vy", parent],
      ];
      const left = sl + d,
        right = sr + d,
        outer = sl + sr;
      const expected = (left * right) / n,
        answer = (d * n) / (left * right);
      const rounded = answer.toFixed(3),
        interference = (1 - answer).toFixed(3);
      const sign = Number(rounded) === answer ? "＝" : "≈";
      const proof = path(
        "用双交换实测数除以独立期望",
        [
          ["实测", d + " 株"],
          ["独立期望", expected + " 株"],
          ["并发系数 C", rounded],
          ["干涉 I", interference],
        ],
        [2],
      );
      return {
        prompt: `一份自拟玉米三点测交记录按 b、v、y 排列，+ 表示相应的野生型。八类株数为${rows.map(([name, count]) => name + " " + count).join("、")}。各类均可辨且等存活，每段至多交换一次。已知合计最多的互惠组是亲本型，最少的是双交换型。先定图序，再求并发系数 C。无量纲，保留三位小数。`,
        figure: bars("玉米八类计数，列序 b、v、y", "株", rows),
        answer,
        unit: "无量纲",
        tolerance: tol(3),
        hint: "先把每行与三个标记都相反的行配对。找出中间位后，分别数两个区间中的重组型，再求独立期望。",
        guide: [
          amount(
            "按互惠组的合计判断，双交换型共有多少株？",
            d,
            "株",
            [0, 1, 2, 3, 4, 5, 6, 7],
            "每一对都要用两行的实际计数相加，再比较四对的大小。",
            `最少的 +++ 和 bvy 共 ${z} ＋ ${otherDouble} ＝ ${d} 株。它们与亲本型 b++ 和 +vy 分别只差 b，故 b 居中。`,
          ),
          amount(
            "按 v—b—y 读图，v 与 b 之间共有多少株显示重组？",
            left,
            "株",
            [0, 3, 4, 6],
            "只比较 v 和 b 的来源。两段都切换来源的后代，在这一段也要计入。",
            `左单交 ++y 与 bv+ 共 ${x} ＋ ${otherLeft} ＝ ${sl} 株。再加 ${d} 株双交，左段共 ${left} 株重组。`,
          ),
        ],
        steps: [
          `逐位互补的两行配成一对。四对合计 ${p} ＋ ${sl} ＋ ${sr} ＋ ${d} ＝ ${n} 株。最多的 +vy 和 b++ 是亲本型，最少的 +++ 和 bvy 是双交换型。`,
          `+++ 与 b++ 只差 b，bvy 与 +vy 也只差 b，图序为 v—b—y。按原表 b、v、y 的列序读，++y 与 bv+ 为左单交，共 ${sl} 株。b+y 与 +v+ 为右单交，共 ${sr} 株。`,
          `双交 ${d} 株两段都计。左段重组 ${sl} ＋ ${d} ＝ ${left} 株，右段 ${sr} ＋ ${d} ＝ ${right} 株。近似图距为 v—${left / 10} cM—b—${right / 10} cM—y。仅看两端，重组率为 ${outer}/${n} ＝ ${outer / 10}%。`,
          `独立期望为 ${left} × ${right} ÷ ${n} ＝ ${expected} 株。C ＝ ${d}/${expected} ${sign} ${rounded}。用未舍入的 C 计算干涉，I ＝ 1 − C ${sign} ${interference}。`,
        ],
        stepFigures: [
          table(
            "按原列序配对",
            ["第一行", "互惠行", "合计"],
            [
              ["+vy / b++", [parent, complement, p + "*"]],
              ["++y / bv+", [x, otherLeft, sl]],
              ["b+y / +v+", [y, otherRight, sr]],
              ["+++ / bvy", [z, otherDouble, d + "*"]],
            ],
          ),
          tracks("重排为 v、b、y，比较中间位", [
            ["亲本 " + complement, ["+", "b*", "+"]],
            ["双交 " + z, ["+", "+*", "+"]],
            ["亲本 " + parent, ["v", "+*", "y"]],
            ["双交 " + otherDouble, ["v", "b*", "y"]],
          ]),
          table(
            "双交影响两段，外侧恢复亲本组合",
            ["重组数", "重组率"],
            [
              ["v—b", [left + "*", left / 10 + "%"]],
              ["b—y", [right + "*", right / 10 + "%"]],
              ["v—y", [outer, outer / 10 + "%"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [d / n, "这是实测双交换频率。还要除以两段独立时的双交换频率。"],
          [(d * n) / (sl * sr), "独立期望要用每段的全部重组数。只用单交会漏掉两段都重组的后代。"],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U02/x-tetrad-retained",
    title: "混合四分体中有多少产物保留原拷贝数",
    intro:
      "先看一组四分体。若两条单体发生一次不等交换，参与的两条改变了 R 的份数，另两条仍保留原数。把这种记录和未交换组放在一起时，要按各组贡献的产物数计算比例。",
    boundary:
      "自拟的四分体记录。每组四个产物均可判读，原来每条单体都有两份 R。只有题设中的不等交换会改变份数，组内总数守恒。N 组共有 M 个产物，其中 K 个仍带两份 R。",
    task: "先看 12 组都发生一次不等交换的情形。保持交换组数不变，增加未交换组。观察仍带两份 R 的产物比例怎样变化。",
    metric: "仍带两份 R 的产物比例",
    refs: { slides: [14, 16, 19, 20, 21], zh: [246] },
    axes: [range("四分体总数", 12, 26, 2, 18, "组"), range("不等交换组数", 0, 12, 2, 8, "组")],
    formula: String.raw`p=\frac{K}{M},\qquad M=4N`,
    solve([n, u]) {
      const ordinary = n - u,
        unchanged = 4 * ordinary,
        retained = 2 * u;
      const total = 4 * n,
        kept = unchanged + retained,
        answer = (100 * kept) / total;
      const proof = path(
        "用产物数计算比例",
        [
          ["仍有两份", kept + " 个"],
          ["全部产物", total + " 个"],
          ["保留比例", decimal(answer) + "%"],
        ],
        [2],
      );
      return {
        prompt: `虚构记录共有 ${n} 组四分体，原来每条单体都带 2 份 R。${u === 0 ? "所有组均未发生交换。" : ordinary === 0 ? "每组都发生一次不等交换。" : "其中 " + u + " 组各发生一次不等交换，其余未交换。"}若发生交换，只有两条单体参与，其中一条变为 3 份，组内 R 总数不变。没有其他变化，每组四个产物全部计入。合并各组后，仍带 2 份 R 的产物占百分之几？${asPercent}`,
        figure: pairs("从四分体组数换算产物数", [
          ["全部", n + " 组"],
          ["不等交换", u + " 组"],
          ["每组产物", "4 个"],
          ["原来每条", "2 份"],
          ["若交换", "一条变 3 份"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先列出两类四分体各自的四个产物，只数仍有两份 R 的格子。混合时每一类都要乘本类组数。",
        guide: [
          amount(
            "若发生题设中的一次不等交换，参与的另一条单体会带几份 R？",
            1,
            "份",
            [3, 4],
            "先只看参与交换的两条，合计的份数在交换前后保持不变。",
            "参与的两条原有 2 ＋ 2 ＝ 4 份。一条变为 3 份，另一条只剩 4 − 3 ＝ 1 份。",
          ),
          amount(
            "这批记录里，R 份数发生改变的产物共有几个？",
            2 * u,
            "个",
            [1, 2, 3, 4],
            "每个发生交换的组中，份数增加和减少的产物都算发生改变。",
            `每个交换组各有一个多一份和一个少一份的产物。改变份数的共 ${u} × 2 ＝ ${2 * u} 个。`,
          ),
        ],
        steps: [
          "未交换组的四个产物各有 2 份 R。若发生一次不等交换，参与的两条原有 4 份，一条变为 3 份，另一条为 1 份。未参与的两条都仍有 2 份。",
          `未交换的有 ${n} − ${u} ＝ ${ordinary} 组，其中仍带两份 R 的产物有 ${ordinary} × 4 ＝ ${unchanged} 个。不等交换的 ${u} 组中还有 ${u} × 2 ＝ ${retained} 个。`,
          `全部有 ${n} × 4 ＝ ${total} 个产物，其中 ${unchanged} ＋ ${retained} ＝ ${kept} 个仍带两份 R，比例为 ${kept}/${total} ${relation(answer)}%。${u === 0 ? "没有发生交换，所有产物都保留原数。" : ordinary === 0 ? "每组都有两条未参与交换，恰好保留一半。" : "未交换组的四个产物全部保留原数，使总体比例高于一半。"}`,
        ],
        stepFigures: [
          tracks("两类组的示意，标出仍为两份的产物", [
            ["未交换 " + ordinary + " 组", ["2*", "2*", "2*", "2*"]],
            ["交换 " + u + " 组", ["3", "1", "2*", "2*"]],
          ]),
          table(
            "分别合计仍带两份 R 的产物",
            ["组数", "每组保留", "合计"],
            [
              ["未交换", [ordinary, 4, unchanged + "*"]],
              ["不等交换", [u, 2, retained + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: u
          ? [
              [(100 * ordinary) / n, "交换组中仍有两条单体未参与交换。只统计未交换组会少算这部分产物。"],
              [(100 * (total - u)) / total, "每次不等交换既有一条增加，也有一条减少，两条都偏离了原拷贝数。"],
            ]
          : [[50, "一半是发生一次不等交换时单组的比例。这批记录里没有这样的组。"]],
      };
    },
  }),

  numeric({
    key: "C05-U03/x-third-distance",
    title: "用第三条线索区分两种图序",
    intro:
      "已知 A 和 C 各自离 B 多远，还不知道它们在 B 的同侧还是两侧。把 B 固定，再把 A 放在右边，移动 C 就能画出两种图序。用 A 到 C 的距离范围排除其中一种。",
    boundary:
      "虚构直线图上的三处标记位置不同，给定图距精确，沿同一方向相邻图距可加。整图左右翻转等价。实测的两点重组率不能直接照此相加。",
    task: "保持两条已知图距不变，只换 A 到 C 的范围。再让 A 到 B 的图距超过 B 到 C 的图距，看同侧时哪个标记居中。",
    metric: "A 到 C 的图距",
    refs: { slides: [32, 33, 34, 35], zh: [169], en: [162] },
    axes: [
      range("A 到 B", 1, 3, 1, 2, "cM"),
      choose("B 到 C", ["1.5 cM", "2.5 cM"], 1),
      choose("A 到 C 的范围", ["小于 2 cM", "大于 2 cM"], 1),
    ],
    formula: String.raw`d_{AC}\in\{d_{AB}+d_{BC},\,|d_{AB}-d_{BC}|\}`,
    solve([ab, index, far]) {
      // 同侧距离至多 1.5 cM，异侧距离至少 2.5 cM，2 cM 能唯一筛出图序。
      const bc = 1.5 + index;
      const clue = far ? "大于 2 cM" : "小于 2 cM";
      const nearA = ab < bc;
      const sameOrder = nearA ? "B—A—C" : "B—C—A";
      const longer = Math.max(ab, bc),
        shorter = Math.min(ab, bc);
      const same = longer - shorter,
        opposite = ab + bc;
      const answer = far ? opposite : same;
      const order = far ? "C—B—A" : sameOrder;
      const nearer = nearA ? "A" : "C";
      // B 固定在第六格，左右都能容下 C 的最大偏移。
      const strip = (direction: number) =>
        Array.from({ length: 12 }, (_, i) => {
          const x = (i - 5) / 2;
          return x === 0 ? "B" : x === ab ? "A" : x === direction * bc ? "C*" : "·";
        });
      const proof = path(
        "用第三条线索筛选图序",
        [
          ["A 到 C", clue],
          ["排除", far ? sameOrder : "C—B—A"],
          ["保留", order],
          ["图距", answer + " cM"],
        ],
        [2, 3],
      );
      return {
        prompt: `一张虚构的直线遗传图上，A、B、C 位于三处不同位置。图距精确，相邻图距可加。A 到 B 为 ${ab} cM，B 到 C 为 ${bc} cM，另知 A 到 C 的图距${clue}。先判断哪个标记居中，再求 A 到 C 的图距，单位 cM，保留一位小数。`,
        figure: pairs("已知两条图距和一个范围", [
          ["A 到 B", ab + " cM"],
          ["B 到 C", bc + " cM"],
          ["A 到 C", clue],
          ["相邻格距", "0.5 cM"],
        ]),
        unit: "cM",
        answer,
        tolerance: tol(1),
        hint: "固定 B 和 A，试着把 C 分别放到 B 的左边和右边。逐一核对 A 到 C 的距离是否符合范围。",
        guide: [
          amount(
            "按图中刻度，从 B 走到 C 要跨几个间隔？",
            2 * bc,
            "个",
            [1, 3],
            "用图距除以相邻两格的距离，起点不算一次移动。",
            `每跨一格走 0.5 cM。从 B 向左或向右走 ${bc} ÷ 0.5 ＝ ${2 * bc} 个间隔，都符合已知图距。`,
          ),
          decide(
            "假如 A 和 C 都在 B 的右侧，哪个标记居中？",
            ["A", "C"],
            nearA ? 0 : 1,
            [0, 1],
            "从 B 向右走，先遇到的那个标记离 B 更近。",
            `两条图距中较短的是 ${shorter} cM，同侧时从左到右为 ${sameOrder}。`,
          ),
        ],
        steps: [
          `整图翻转不改变图距。固定 B，把 A 放在 B 右侧，相隔 ${ab} ÷ 0.5 ＝ ${2 * ab} 个间隔。C 离 B 有 ${2 * bc} 个间隔，可以在左边，也可以在右边。`,
          `异侧时 B 居中，A 到 C 为 ${ab} ＋ ${bc} ＝ ${opposite} cM。同侧时 ${nearer} 居中，较长的一段包含较短的一段，A 到 C 为 ${longer} − ${shorter} ＝ ${same} cM。`,
          `两种图序都符合最初的两条图距。只有 ${order} 满足 A 到 C ${clue}，所以 ${far ? "B" : nearer} 居中，A 到 C 相距 ${answer} cM。`,
        ],
        stepFigures: [
          tracks("相邻两格相距 0.5 cM，标出 C 的两个位置", [
            ["异侧", strip(-1)],
            ["同侧", strip(1)],
          ]),
          table(
            "两种图序分别计算",
            ["图序", "运算", "AC（cM）"],
            [
              ["异侧", ["C—B—A", ab + " ＋ " + bc, opposite + "*"]],
              ["同侧", [sameOrder, longer + " − " + shorter, same + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [far ? same : opposite, `这个数符合${far ? "同侧" : "异侧"}排列。再检查它是否${clue}。`],
          [answer + 0.5, "从一个标记数到另一个标记，间隔数比含两端的格数少一。"],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U04/x-inverted-centromere",
    title: "纸带倒位后，着丝粒落在哪一格",
    intro:
      "纸带上每个符号各占一格，● 代表着丝粒。倒位时只把指定的一段倒读。若 ● 随这段一起翻转，它原来离区段右端有多远，翻转后就离区段左端有多远。",
    boundary:
      "只讨论虚构纸带的格号。L 和 R 为倒读区段的首末格，两个端格都包括在内。● 的原格号记作 p。判断臂间倒位要看区段是否包含 ●，居中的 ● 可以翻转后仍在原格。",
    task: "固定翻转区为 2 号至 8 号，比较 ● 原在 4 号和 5 号时的结果。再把首格改为 4 号，比较 ● 原在 3 号和 4 号时的结果。",
    metric: "倒位后着丝粒的格号",
    refs: { slides: [36, 37, 44], zh: [250] },
    axes: [
      range("翻转首格 L", 2, 4, 1, 2, "号"),
      range("翻转末格 R", 6, 8, 1, 7, "号"),
      range("● 的原格号", 2, 8, 1, 4, "号"),
    ],
    formula: String.raw`p'=\begin{cases}L+(R-p)&L\le p\le R\\p&p\notin[L,R]\end{cases}`,
    solve([left, right, p]) {
      const slots = Array.from({ length: 9 }, (_, i) => i + 1);
      const before = [..."ABCDEFGH"];
      before.splice(p - 1, 0, "●");
      const inside = (i: number) => left <= i && i <= right;
      const included = inside(p);
      const length = right - left + 1;
      const source = slots.map((i) => (inside(i) ? left + right - i : i));
      const after = source.map((i) => before[i - 1]);
      const answer = included ? left + (right - p) : p;
      const mark = (v: string) => (v === "●" ? v + "*" : v);
      const kind = included ? "臂间倒位" : "臂内倒位";
      const proof = tracks(`${kind}，● 落在 ${answer} 号格`, [
        ["格号", slots.map((i) => (i === answer ? i + "*" : String(i)))],
        ["倒位前", before.map(mark)],
        ["倒位后", after.map(mark)],
      ]);
      const pitfalls: [number, string][] = [];
      if (included) {
        const rank = right - p + 1;
        pitfalls.push([
          rank,
          rank === p
            ? "原格号恰好等于倒读后圆点在区段内的位次。圆点偏离正中，还要把区段左边的格子算进去。"
            : "这是从翻转区首格起算的位次。换成纸带格号时，还要计入区段左边的格子。",
        ]);
        if (p === answer) pitfalls.push([p + 1, "圆点到两端的间隔数相同。计算间隔时，起点本身不算一步。"]);
        else if (rank !== p) pitfalls.push([p, "圆点落在翻转区内且偏离正中。把它与另一端等距的格子配对。"]);
      } else {
        pitfalls.push(
          [10 - p, "这是把整张纸带倒读的位置。先看圆点是否属于指定区段。"],
          [p - 1, "左端第一格标为 1 号。圆点左边的格数和它的格号相差一。"],
        );
      }
      return {
        prompt: `纸带从左到右固定编号 1 至 9。着丝粒 ● 原占 ${p} 号格，其余各格依次写 A 至 H。把 ${left} 号至 ${right} 号格的符号整段倒读，包含两端，区段外不动。先判断 ● 是否移位，再求倒位后它所在的格号。填整数。`,
        figure: pairs("除 ● 外，从左到右依次为 A 至 H", [
          ["整条纸带", "9 格"],
          ["首格", left + " 号"],
          ["末格", right + " 号"],
          ["● 原位置", p + " 号"],
        ]),
        unit: "号",
        answer,
        tolerance: 0,
        hint: "先把首末格连同中间各格圈起来。圈内的首尾两格互换，再逐对向中间看。",
        guide: [
          amount(
            "首末两格都算，翻转区一共占几格？",
            length,
            "格",
            [1, 2],
            "格号相减得到间隔数。试着在两端都放一个符号，再数符号的个数。",
            `从 ${left} 号走到 ${right} 号跨过 ${right - left} 个间隔，连起点共有 ${right} − ${left} ＋ 1 ＝ ${length} 格。`,
          ),
          decide(
            "只看原格号，● 在翻转区内还是区外？",
            ["区外", "区内"],
            included ? 1 : 0,
            [1, 2, 3],
            "把圆点的原格号和两端分别比较。恰好在端格也算在范围内。",
            `${p} 号格${included ? "属于" : "不属于"} ${left} 号至 ${right} 号这一段，按是否包含着丝粒判断为${kind}。`,
          ),
        ],
        steps: [
          `固定纸带的格号，只圈出 ${left} 号至 ${right} 号。首末两格都计入，共 ${right} − ${left} ＋ 1 ＝ ${length} 格，原顺序为 ${before.slice(left - 1, right).join("")}。`,
          included
            ? `● 在这段里，属于臂间倒位。原来的 ${right} 号格翻到 ${left} 号格。● 原本距末格 ${right} − ${p} ＝ ${right - p} 个间隔，倒位后就距首格这么远。`
            : `● 位于这段的${p < left ? "左" : "右"}侧，属于臂内倒位。${left} 号与 ${right} 号这两格互换，区段外的格子仍取原处的符号。`,
          included
            ? `从首格向右数，● 在 ${left} ＋ ${right - p} ＝ ${answer} 号格。${p === answer ? "它恰在翻转区正中，位置没变，两侧的符号仍倒转了。" : "它向" + (answer > p ? "右" : "左") + "移动了 " + Math.abs(answer - p) + " 格。"}`
            : `翻转区变为 ${after.slice(left - 1, right).join("")}。区段长度仍是 ${length} 格，区外的 ● 没有移位，仍在 ${answer} 号格。`,
        ],
        stepFigures: [
          tracks("标出倒读范围和圆点的原位置", [
            ["格号", slots.map((i) => (inside(i) ? i + "*" : String(i)))],
            ["原纸带", before.map(mark)],
          ]),
          tracks("倒位后各格的符号取自哪一格", [
            ["现格号", slots.map(String)],
            ["原格号", source.map((i) => (i === left || i === right ? i + "*" : String(i)))],
          ]),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
];
