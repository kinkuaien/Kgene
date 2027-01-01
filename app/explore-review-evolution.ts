import { choose, numeric, range, type NumericTopic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { floralWhorls, type FlowerState } from "../labs/development-math.ts";
import { seq } from "../labs/math.ts";

const orders = (n: number) => seq(n).reduce((count, i) => count * (i + 1), 1);
const factors = (n: number) =>
  seq(n)
    .map((i) => n - i)
    .join(" × ");
const precision = "只填百分号前的数，保留两位小数。";

// Keep full precision for grading. Display an approximation only if the
// integer count ratio has to be rounded at the requested decimal place.
function percentage(count: number, total: number) {
  const answer = (100 * count) / total;
  const label = answer.toFixed(2) + "%";
  const sign = (count * 10000) % total === 0 ? "＝" : "≈";
  return { answer, label, calculation: `${count} ÷ ${total} × 100% ${sign} ${label}` };
}

const flowerRow = (type: FlowerState): [string, string[]] => [
  type,
  floralWhorls(type).map(({ organ }) => organ + (organ === "萼片" || organ === "花瓣" ? "*" : "")),
];

export const evolutionReview: NumericTopic[] = [
  numeric({
    key: "C16-U05/x-hox-ties",
    title: "Hox 前界同格时有几种可能次序",
    intro:
      "假设同一 Hox 簇符合典型空间共线性。从头到尾的表达前界顺序对应簇内从 3′ 到 5′ 的顺序。图中只标出前界所在的格子。同一格内的先后尚不清楚，跨格的先后已经确定。",
    boundary:
      "只比较同一组织、同一时期的假想图。各成员可以区分，真实前界各不相同。未被记录排除的格内次序都计入，不据此推算成员之间的距离。a、b 是前后两格的不同成员数。格内没有额外顺序限制时 c 取 1，指定前格中甲乙的相对先后时取 2。N 是相容的次序数。",
    formula: String.raw`N=\frac{a!\,b!}{c}`,
    task: "固定两格的成员数，比较有无甲乙先后记录的两次计数。再给前格多加一个成员，看看总数变成原来的几倍。",
    metric: "相容的簇内次序数",
    refs: { slides: [28, 29, 30], zh: [444, 445, 446], en: [515] },
    axes: [
      range("前格成员数", 2, 4, 1, 3, "个"),
      range("后格成员数", 2, 4, 1, 2, "个"),
      choose("甲乙前界的补充记录", ["无", "甲比乙靠前"], 1),
    ],
    solve([m, n, ordered]) {
      const front = "甲乙丙丁".slice(0, m),
        rear = "戊己庚辛".slice(0, n);
      const extra = ordered ? "甲比乙靠前" : "无";
      const raw = orders(m),
        left = ordered ? raw / 2 : raw,
        right = orders(n);
      const answer = left * right;
      const constraint = ordered
        ? `每个排法交换甲乙后都得到另一个排法。每对只有一个符合甲在乙前，故保留 ${raw} ÷ 2 ＝ ${left} 种。`
        : `没有额外的先后信息，前格的 ${raw} 种排法全部保留。`;
      const proof = path(
        "前格每种排法都可接上后格各排法",
        [
          ["前格可用", left + " 种"],
          ["后格可用", right + " 种"],
          ["整簇", answer + " 种"],
        ],
        [2],
      );
      return {
        prompt: `假想 Hox 簇只有 ${m + n} 个不同成员，符合典型空间共线性，表达前界越靠头的成员越靠近 3′ 端。同一时期和组织的前界图分前后两格，前格有 ${m} 个成员（${front}），后格有 ${n} 个（${rear}）。各前界实际不同，括号只列成员，不表示顺序。${ordered ? "另知甲的前界比乙靠前。" : "没有格内先后资料。"}符合全部记录的簇内次序有多少种？填整数。`,
        figure: pairs("从头向尾记录前界所在格", [
          ["前格", front + "，" + m + " 个"],
          ["后格", rear + "，" + n + " 个"],
          ["补充记录", extra],
        ]),
        answer,
        unit: "种",
        tolerance: 0,
        hint: "先确定哪一格的成员整体排在前面。再数每格内部的排法，检查补充记录能排除哪些。",
        guide: [
          decide(
            "从 3′ 端开始排列，能把后格成员插入前格成员之间吗？",
            ["能，格内次序未定", "不能，两格先后已定"],
            1,
            [0, 1],
            "从头到尾比较两格中任意一对前界。",
            `前格的 ${m} 个成员都比后格的 ${n} 个靠前。只有各自格内的次序需要推断。`,
          ),
          amount(
            "考虑全部记录后，只排前格成员，有多少种可用次序？",
            left,
            "种",
            [0, 2],
            "逐个位置数还有几个成员可选。若甲乙的先后已知，试把交换甲乙得到的两种排法配成一对。",
            `前格原有 ${factors(m)} ＝ ${raw} 种排法。${constraint}`,
          ),
        ],
        steps: [
          `前格成员的表达前界都比后格靠前。按共线性，前 ${m} 个位置由${front}占据，后 ${n} 个位置留给${rear}。`,
          `前格逐位少一个可选成员，共有 ${factors(m)} ＝ ${raw} 种排法。${constraint}`,
          `后格没有内部限制，排法有 ${factors(n)} ＝ ${right} 种。前格每种都可接上后格任一种，共 ${left} × ${right} ＝ ${answer} 种。`,
        ],
        stepFigures: [
          tracks("先划定两组位置，格内顺序待定", [
            ["位置", seq(m + n).map((i) => String(i + 1))],
            ["前界", seq(m + n).map((i) => (i < m ? "前格*" : "后格"))],
          ]),
          table("只在前格核查甲乙", ["原排法", "先后记录", "可用"], [[front, [raw, extra, left + "*"]]]),
          proof,
        ],
        proof,
        pitfalls: [
          [orders(m + n) / (ordered ? 2 : 1), "直接排列所有成员会让不同格的成员穿插。先按前界所在格分组。"],
          [
            ordered ? raw * right : (raw * right) / 2,
            ordered ? "检查是否已经排除乙在甲前的排法。" : "甲乙都在前格，题设没有限制两者的先后。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C16-U06/x-flower-mixture",
    title: "从花轮总数反推缺 B 型的比例",
    intro:
      "一叠花图只保留总数和两种器官各占的轮数。经典 ABC 模型中，完整型的前四轮依次为萼片、花瓣、雄蕊、心皮。缺 B 时中间两轮各失去 B，缺 C 时 A 向内扩展。",
    boundary:
      "假设只有完整型、缺 B 型和缺 C 型，其他必要功能齐全。每朵只读前四轮，一轮只记一种身份。轮数不表示这轮有几片花瓣，也不能据此定位某个基因。N 是花的总数，S、P 是萼片轮与花瓣轮总数。D 是两种缺失型合计，C 是其中缺 C 型的花数。所求比例的分母只含缺失型。",
    formula: String.raw`D=S-N,\quad C=\frac{P-(N-D)}2,\quad f_B=\frac{D-C}{D}`,
    task: "保持花的总数和萼片轮数不变，多记两轮花瓣。缺失型总数和其中两类花的数量各怎样变化？",
    metric: "缺失型中缺 B 型占比",
    refs: { slides: [33, 34], zh: [450, 451, 452] },
    axes: [
      range("花的总数", 13, 17, 2, 15, "朵"),
      range("萼片轮合计", 22, 26, 2, 24, "轮"),
      range("花瓣轮合计", 12, 20, 2, 16, "轮"),
    ],
    solve([n, sepals, petals]) {
      const deficient = sepals - n,
        full = n - deficient;
      const noC = (petals - full) / 2,
        noB = deficient - noC;
      const { answer, label, calculation } = percentage(noB, deficient);
      const proof = table(
        "分母只收两种缺失型",
        ["朵数", "占缺失型"],
        [
          ["完整型", [full, "—"]],
          ["缺 B", [noB, label + "*"]],
          ["缺 C", [noC, noC + "/" + deficient]],
          ["两种缺失型", [deficient + "*", "100%"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [2 * answer, "若用萼片轮数减去花瓣轮数，注意每朵缺 B 型会留下两轮的差额。"],
      ];
      if (full > 0) pitfalls.push([(100 * noB) / n, "只在两类缺失型中求占比，分母要排除完整型。"]);
      return {
        prompt: `假想图册有 ${n} 朵花，只可能是完整型、缺 B 型或缺 C 型。经典模型四轮功能依次为 A、AB、BC、C，对应萼片、花瓣、雄蕊、心皮。缺 B 时只去掉 B，缺 C 时 A 扩展到内侧。每朵只看前四轮，共有 ${sepals} 轮萼片和 ${petals} 轮花瓣。在所有缺失型中，缺 B 型占百分之几？${precision}`,
        figure: pairs("图册中的花数与轮数", [
          ["全部花", n + " 朵"],
          ["萼片", sepals + " 轮"],
          ["花瓣", petals + " 轮"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先列每型各有几轮萼片和花瓣。用萼片数分出完整型和缺失型，再用花瓣数区分两种缺失型。",
        guide: [
          amount(
            "两种缺失型合计有多少朵？",
            deficient,
            "朵",
            [0, 1],
            "先给每朵花记一轮萼片，再查哪些类型还有一轮萼片。",
            `完整型一轮萼片，两个缺失型各有两轮。多出的 ${sepals} − ${n} ＝ ${deficient} 轮，对应 ${deficient} 朵缺失型。`,
          ),
          amount(
            "这些花中有多少朵缺 C 型？",
            noC,
            "朵",
            [0, 1, 2],
            "扣除完整型的花瓣轮数，剩下的花瓣轮数要按每朵缺 C 型的贡献换算。",
            `完整型有 ${n} − ${deficient} ＝ ${full} 朵，各有一轮花瓣。缺 B 型没有花瓣，缺 C 型有两轮，故缺 C 型有（${petals} − ${full}）÷ 2 ＝ ${noC} 朵。`,
          ),
        ],
        steps: [
          "缺 B 时第二轮只剩 A，第三轮只剩 C。缺 C 时第三轮为 AB，第四轮只有 A。两类都各有两轮萼片，但前者没有花瓣，后者有两轮花瓣。",
          `每朵先计一轮萼片。额外的 ${sepals} − ${n} ＝ ${deficient} 轮各来自一朵缺失型。于是完整型有 ${n} − ${deficient} ＝ ${full} 朵。`,
          `完整型贡献 ${full} 轮花瓣，余下 ${petals} − ${full} ＝ ${petals - full} 轮都来自缺 C 型。每朵两轮，缺 C 型有 ${noC} 朵。`,
          `缺 B 型有 ${deficient} − ${noC} ＝ ${noB} 朵。以两种缺失型合计的 ${deficient} 朵为分母，所求比例为 ${calculation}。`,
        ],
        stepFigures: [
          tracks(`对照 ${sepals} 轮萼片和 ${petals} 轮花瓣的来源`, [
            flowerRow("完整"),
            flowerRow("缺 B"),
            flowerRow("缺 C"),
          ]),
          path(
            "用萼片轮数分出两组",
            [
              ["萼片总轮数", sepals],
              ["每朵先计一轮", n],
              ["额外轮数", deficient],
              ["完整型朵数", full],
            ],
            [2, 3],
          ),
          table(
            "从花瓣轮数还原花数",
            ["每朵轮数", "总轮数", "朵数"],
            [
              ["完整型", [1, full, full]],
              ["缺 C", [2, petals - full, noC + "*"]],
              ["缺 B", [0, 0, "?"]],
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
    key: "C16-U07/x-secondary-origin",
    title: "P6.p 为次级时，初级在左的占多少",
    intro:
      "把六个前体按 P3.p 到 P8.p 排成一行。初级前体可向紧邻的两侧发送信号，邻居还需有响应能力才可能呈次级命运。若只收集 P6.p 已呈次级的记录，就要从左右两组分别挑出符合条件的记录。",
    boundary:
      "位置变化只用于读假想图，不代表线虫中的实际频率。每张图只有一个初级前体。两侧的次级记录均已给全，不推断其余前体的具体命运。n 是图数，r 是 P6.p 呈次级的比例。下标 L、R 表示初级分别位于左邻和右邻。所求比例只在已呈次级的记录中计算。",
    formula: String.raw`f_L=\frac{n_Lr_L}{n_Lr_L+n_Rr_R}`,
    task: "左邻组取 8 张，右邻组取 16 张。逐步提高右邻组的次级记录比例，找出两侧入选图数相等时的比例。",
    metric: "P6.p 为次级时初级在左的比例",
    refs: { slides: [40, 41, 44], guide: [259, 260, 262] },
    axes: [
      range("P5.p 为初级", 4, 16, 2, 8, "张"),
      range("P7.p 为初级", 4, 20, 4, 16, "张"),
      range("右邻组中 P6.p 为次级", 25, 100, 25, 50, "%"),
    ],
    solve([left, right, rate]) {
      const center = 12,
        keep = (right * rate) / 100,
        eligible = left + keep;
      const { answer, label, calculation } = percentage(left, eligible);
      const proof = table(
        "只看 P6.p 呈次级的图",
        ["初级位置", "入选图数", "占比"],
        [
          ["左邻", ["P5.p", left + "*", label + "*"]],
          ["右邻", ["P7.p", keep, keep + "/" + eligible]],
          ["合计", ["两侧", eligible, "100%"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [(100 * left) / (left + right + center), "检查分母中是否混入了 P6.p 自己就是初级的图。"],
      ];
      if (rate !== 100)
        pitfalls.push([(100 * left) / (left + right), "只有紧邻还不够。右邻组中有些图的 P6.p 没有呈次级。"]);
      return {
        prompt: `虚构图册中，前体从左到右依次为 P3.p 至 P8.p，每图只有一个初级前体，全部图分成三组。初级在 P5.p 的有 ${left} 张，P6.p 都呈次级。初级在 P6.p 的有 ${center} 张。初级在 P7.p 的有 ${right} 张，其中 ${rate}% 的图上 P6.p 呈次级。只看 P6.p 为次级的图，初级前体在它左边的占百分之几？${precision}`,
        figure: pairs("按初级位置分组，次级率只看 P6.p", [
          ["P5.p 组", left + " 张"],
          ["P6.p 组", center + " 张"],
          ["P7.p 组", right + " 张"],
          ["左组次级率", "100%"],
          ["右组次级率", rate + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先按 P6.p 的命运选图，再按初级前体的位置分左右。原有组别大小和能入选的图数可能不同。",
        guide: [
          decide(
            "按 P6.p 呈次级筛选，哪一组一定整组排除？",
            ["P6.p 为初级的一组", "P7.p 为初级的一组"],
            0,
            [1, 2, 4],
            "同一前体在一张图中只记录一种命运。",
            `初级在 P6.p 的 ${center} 张图中，P6.p 本身不可能同时是次级。P7.p 为初级时，P6.p 是它的左邻。`,
          ),
          amount(
            "初级在 P7.p 的图中，有多少张能通过筛选？",
            keep,
            "张",
            [2, 4],
            "题中右邻组的百分数只适用于这一组。",
            `从右邻组的 ${right} 张图中取 ${rate}%，得到 ${right} × ${rate}% ＝ ${keep} 张。`,
          ),
        ],
        steps: [
          `P5.p 和 P7.p 分别在 P6.p 左右。初级位于 P6.p 自身的 ${center} 张图要排除，只有初级在两侧的图才可能入选。`,
          `左邻组 ${left} 张全部入选。右邻组入选 ${right} × ${rate}% ＝ ${keep} 张。两组合计 ${left} ＋ ${keep} ＝ ${eligible} 张。`,
          `在这 ${eligible} 张图中，初级在左的有 ${left} 张，所占比例为 ${calculation}。这个分母只含 P6.p 已呈次级的图。`,
        ],
        stepFigures: [
          tracks("只看中间三处，标出 P6.p 的位置", [
            ["前体", ["P5.p", "P6.p", "P7.p"]],
            [`左 ${left} 张`, ["初级", "邻居*", "远处"]],
            [`中 ${center} 张`, ["邻居", "初级*", "邻居"]],
            [`右 ${right} 张`, ["远处", "邻居*", "初级"]],
          ]),
          table(
            "按 P6.p 的命运筛选",
            ["原图数", "次级率", "入选"],
            [
              ["左邻", [left, "100%", left + "*"]],
              ["中心", [center, "0%", 0]],
              ["右邻", [right, rate + "%", keep + "*"]],
              ["合计", [left + center + right, "—", eligible + "*"]],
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
    key: "C16-U08/x-eye-counterexamples",
    title: "有信号却无小眼的区域至少有几处",
    intro:
      "若早期信号在任何背景下都足以形成小眼，每处有信号的区域都应有小眼。记录仅给出各组两项总数，丢失了逐区域的对应关系。把每组两项尽量配在同一处，就能找出仍然无法解释的最少反例数。",
    boundary:
      "两组各有 12 个不同区域，每项均已完整记录。同一区域可以同时有两项，也可以两项都没有。只讨论外形证据。下限为零只表示现有汇总表允许没有反例。Sᵢ、Eᵢ 分别是第 i 组有信号、有小眼的区域数。只有同组区域才能配对。K 是有信号却无小眼的区域数。",
    formula: String.raw`K_{\min}=\sum_i\max(0,S_i-E_i)`,
    task: "先把甲组的两项都调到六处，再把其中一项增加两处。两组合计的信号数和小眼数都没变，哪一组却必定出现反例？",
    metric: "有信号却无小眼的最少区域数",
    refs: { slides: [46, 47, 50], zh: [449, 450] },
    axes: [range("甲组有早期信号", 2, 10, 1, 8, "处"), range("甲组有小眼", 2, 10, 1, 5, "处")],
    solve([signal, eyes]) {
      const sB = 12 - signal,
        eB = 12 - eyes;
      const pairedA = Math.min(signal, eyes),
        pairedB = Math.min(sB, eB);
      const missA = signal - pairedA,
        missB = sB - pairedB,
        answer = missA + missB;
      const regionParts = (group: string, signals: number, eyes: number, paired: number) =>
        parts(
          group + "组两项尽量重合时的 12 处区域",
          "处",
          [
            ["两项都有", paired],
            ["仅有信号", signals - paired],
            ["仅有小眼", eyes - paired],
            ["两项都无", 12 - signals - eyes + paired],
          ],
          [0, 1],
        );
      const limit =
        answer === 0
          ? "两组都能让有信号的区域恰好都有小眼，实际是否如此仍需逐处记录。"
          : `${missA ? "甲" : "乙"}组必有反例，另一组多出的小眼不能配到这一组。`;
      const proof = table(
        "让各组两项尽量重合",
        ["有信号", "最多重合", "最少反例"],
        [
          ["甲", [signal, pairedA, missA + "*"]],
          ["乙", [sB, pairedB, missB + "*"]],
          ["合计", [12, pairedA + pairedB, answer + "*"]],
        ],
      );
      const pitfalls: [number, string][] = answer
        ? [
            [0, "两组总数相等也要各自配对。一个区域不能同时属于甲、乙两组。"],
            [2 * answer, "只数有信号却无小眼的区域。反过来，有小眼却无信号的区域不在所问范围内。"],
          ]
        : [[12, "这是有信号的区域总数。求最少反例时，应让两项记录在各组尽量重合。"]];
      return {
        prompt: `两组虚构的眼发育记录各有 12 个区域。甲组 ${signal} 处有早期信号，${eyes} 处有小眼。乙组 ${sB} 处有早期信号，${eB} 处有小眼。每处两项都查过，但只保留各组总数，两项可以出现在同一处。两组合计，至少有几处有早期信号却没有小眼？填整数。`,
        figure: bars("同组两项可能重合", "处", [
          ["甲有信号", signal],
          ["甲有小眼", eyes],
          ["乙有信号", sB],
          ["乙有小眼", eB],
        ]),
        answer,
        unit: "处",
        tolerance: 0,
        hint: "让有信号的区域尽可能与有小眼的区域重合。每组的重合数同时受两项总数限制。",
        guide: [
          amount(
            "甲组有信号又有小眼的区域最多有几处？",
            pairedA,
            "处",
            [0, 1],
            "一个同时具有两项的区域要分别占去两边的一个名额。",
            `甲组两项分别有 ${signal}、${eyes} 处。让数量较少的一项全部落在另一项中，最多重合 ${pairedA} 处。`,
          ),
          amount(
            "乙组两项记录最多能在几处重合？",
            pairedB,
            "处",
            [2, 3],
            "只看乙组的两根柱，甲组的记录不能借给乙组。",
            `乙组分别有 ${sB}、${eB} 处，两项最多重合 ${pairedB} 处。`,
          ),
        ],
        steps: [
          `甲组最多有 ${pairedA} 处同时有信号和小眼。即使这样配，也至少有 ${signal} − ${pairedA} ＝ ${missA} 处有信号却无小眼。`,
          `乙组单独核对，两项最多重合 ${pairedB} 处。至少有 ${sB} − ${pairedB} ＝ ${missB} 处有信号却无小眼。`,
          `两组各自把较少的一项全放在另一项内，就能同时达到两个下限。合计最少 ${missA} ＋ ${missB} ＝ ${answer} 处。${limit}`,
        ],
        stepFigures: [regionParts("甲", signal, eyes, pairedA), regionParts("乙", sB, eB, pairedB), proof],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C17-U07/x-barrier-share",
    title: "合子后受阻占全部失败的百分之几",
    intro:
      "同一批相遇记录中，最终成功的标志是得到可育成体。受精失败、合子未发育成年和成体不育是三个不同的结局。只在没有得到可育成体的记录里比较，就能看出合子前和合子后各占多少。",
    boundary:
      "虚构记录完整，每次相遇至多形成一个合子。只按最先受阻的环节记一次。得到可育成体不代表实际发生了后续基因交流。N 是相遇总数，Z 是形成合子的次数，F 是得到可育成体的次数。每次只计一个结局。f 的分母是全部失败记录。",
    formula: String.raw`f=\frac{Z-F}{N-F}`,
    task: "固定合子数和成体可育率，提高合子成年率。对照发育损失和不育数量，看看合子后受阻在全部失败中所占份额怎样变化。",
    metric: "失败中合子后受阻的比例",
    refs: { slides: [42, 43, 44, 45], zh: [504, 505, 506] },
    axes: [
      range("形成合子的相遇", 20, 80, 20, 60, "次"),
      range("合子发育至成年", 25, 100, 25, 75, "%"),
      range("成体可育率", 20, 80, 20, 60, "%"),
    ],
    solve([zygotes, survival, fertility]) {
      const adults = (zygotes * survival) / 100,
        fertile = (adults * fertility) / 100;
      const early = 100 - zygotes,
        immature = zygotes - adults,
        sterile = adults - fertile;
      const late = immature + sterile,
        failed = early + late;
      const { answer, label, calculation } = percentage(late, failed);
      const proof = table(
        "只按首次受阻的阶段计数",
        ["次数", "占全部失败"],
        [
          ["合子前", [early, early + "/" + failed]],
          ["合子后", [late, label + "*"]],
          ["全部失败", [failed + "*", "100%"]],
        ],
      );
      return {
        prompt: `同一批虚构记录共有 100 次相遇，其中 ${zygotes} 次各形成一个合子，其余未受精。合子中 ${survival}% 发育为成体，成体中 ${fertility}% 可育。记录完整，比例精确。在所有没能得到可育成体的相遇中，有百分之几是在形成合子以后受阻的？${precision}`,
        figure: pairs("同一批相遇的三道关口", [
          ["相遇", "100 次"],
          ["形成合子", zygotes + " 次"],
          ["合子成年率", survival + "%"],
          ["成体可育率", fertility + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先数可育成体，再分别从已形成合子的次数和全部相遇次数中扣除成功次数。",
        guide: [
          amount(
            "这一批记录中共有多少个可育成体？",
            fertile,
            "个",
            [1, 2, 3],
            "先以合子数乘成年率，再在成体中取可育的部分。",
            `有 ${zygotes} × ${survival}% ＝ ${adults} 个成体，其中 ${adults} × ${fertility}% ＝ ${fertile} 个可育。`,
          ),
          amount(
            "没有得到可育成体的相遇共有多少次？",
            failed,
            "次",
            [0, 1, 2, 3],
            "从最初的相遇中扣除成功的次数，别漏掉未受精的记录。",
            `每个可育成体对应一次成功。失败共有 100 − ${fertile} ＝ ${failed} 次。`,
          ),
        ],
        steps: [
          `先算相继通过各关的数量。成年有 ${zygotes} × ${survival}% ＝ ${adults} 个，可育有 ${adults} × ${fertility}% ＝ ${fertile} 个。`,
          `合子中有 ${zygotes} − ${adults} ＝ ${immature} 个没能成年。成体中有 ${adults} − ${fertile} ＝ ${sterile} 个不育。两类合子后受阻合计 ${late} 次。`,
          `另有 100 − ${zygotes} ＝ ${early} 次未受精。失败共 ${early} ＋ ${late} ＝ ${failed} 次，合子后受阻在其中占 ${calculation}。`,
        ],
        stepFigures: [
          path(
            "每一关都从上一关的通过数起算",
            [
              ["形成合子", zygotes + " 个"],
              ["成年", adults + " 个"],
              ["可育", fertile + " 个"],
            ],
            [1, 2],
          ),
          parts(
            "形成合子后的三种结局",
            "个",
            [
              ["未能成年", immature],
              ["成体不育", sterile],
              ["成体可育", fertile],
            ],
            [0, 1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [late, "用最初 100 次相遇作分母会把成功记录也算进去。题目只在失败中比较。"],
          [
            (100 * late) / zygotes,
            "分母若取全部合子，得到的是形成合子后的失败率。这里要反过来，在失败中找出已经形成合子的部分。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C17-U08/x-paired-ancestry",
    title: "两条纸带的外来标记有几列重合",
    intro:
      "用两条对齐的纸带表示一对同源染色体的等长区段。按长度估计外来来源时，两条纸带都计入。改为统计有外来标记的位置时，同一列即使上下两格都有标记也只数一次。",
    boundary:
      "来源标签由虚构模型给出，每格等长且只归入一个来源。只核对标签的计数，不能凭重合列数判定渐渗发生的时间，也不能把来源份额当成两支的相似度。每条纸带有 n 格，p 是全部 2n 格中外来格的比例，U 是至少含一个外来格的列数。B 是两个格都为外来的列数。",
    formula: String.raw`B=2np-U`,
    task: "固定外来格占比，增加有标记的列数。观察双格重合的列数和只有一格带标记的列数各怎样变化。",
    metric: "两格均为外来来源的列数",
    refs: { slides: [47, 49, 50, 53], en: [431, 432] },
    axes: [range("全部格中的外来格占比", 25, 40, 5, 30, "%"), range("至少一格外来的列数", 40, 50, 2, 44, "列")],
    solve([percent, covered]) {
      const marked = 2 * percent,
        both = marked - covered;
      const single = covered - both,
        neither = 100 - covered;
      const proof = parts(
        "按每列外来格数分成三类",
        "列",
        [
          ["没有", neither],
          ["只有一格", single],
          ["两格都有", both],
        ],
        [2],
      );
      const pitfalls: [number, string][] = [
        [
          marked,
          both === 0
            ? "外来格数恰好等于有标记的列数。这些列中每列只有一格带标记，检查还能否多出第二格。"
            : "这是外来格的总数。每个有标记的列先占一格，余下的格才对应重合。",
        ],
      ];
      if (single > 0 && both > 0)
        pitfalls.push([covered, "至少一格外来的列还可能只有一格带标记，不能全部算成两格重合。"]);
      return {
        prompt: `两条纸带代表一对同源染色体，每条分为 100 个等长格，上下对齐成 100 列。虚构模型给每格标明来源。按两条纸带总长计算，外来来源占 ${percent}%。另按列清点，${covered} 列至少有一格来自外支。上下两格都来自外支的有多少列？填整数。`,
        figure: pairs("两份来源记录按列对齐", [
          ["纸带数", "2 条"],
          ["每条长度", "100 格"],
          ["外来格占比", percent + "%"],
          ["有标记的列", covered + " 列"],
        ]),
        answer: both,
        unit: "列",
        tolerance: 0,
        hint: "先把长度份额换成外来格数，再给每个有标记的列分配一格。一个位置最多有上下两格。",
        guide: [
          amount(
            "合计两条纸带，有多少格标为外来来源？",
            marked,
            "格",
            [0, 1, 2],
            "长度份额的分母包括两条纸带上的所有格子。",
            `每格等长，合计 2 × 100 ＝ 200 格，其中 200 × ${percent}% ＝ ${marked} 格来自外支。`,
          ),
          decide(
            "若某列上下两格都有外来标记，按有标记的列数清点时计多少列？",
            ["两列", "一列"],
            1,
            [1, 3],
            "沿着同一个位置从上往下看，分清纸带条数和位置数。",
            "上下两格对应同一位置，合计只记一列。格数比列数多的部分就来自这种重合。",
          ),
        ],
        steps: [
          `两条纸带共 2 × 100 ＝ 200 个等长格。外来来源占 ${percent}%，所以有 200 × ${percent}% ＝ ${marked} 个外来格。`,
          `先给这 ${covered} 列各记一个外来格。每列最多再有一个，任何多出来的外来格都对应一列上下重合。`,
          `重合的有 ${marked} − ${covered} ＝ ${both} 列。只有一格外来的有 ${covered} − ${both} ＝ ${single} 列。回算外来格数为 ${single} ＋ 2 × ${both} ＝ ${marked} 格。`,
        ],
        stepFigures: [
          parts(
            "先按两条纸带的总长度计数",
            "格",
            [
              ["外来", marked],
              ["其余", 200 - marked],
            ],
            [0],
          ),
          table(
            `${marked} 个外来格中先给 ${covered} 列各记一格`,
            ["外来格", "计入列数", "多出格数"],
            [
              ["一格外来", [1, 1, 0]],
              ["两格外来", [2, 1, "1*"]],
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
    key: "C17-U05/x-balance-fitness",
    title: "从杂合优势的平衡点反推纯合子适合度",
    intro:
      "杂合子占优时，两种等位基因可在群体中长期共存。内部平衡时，A 和 a 的边际适合度相同，都等于群体平均适合度。知道各自有多大机会进入杂合子，就能从均分中分出纯合子的贡献。",
    boundary:
      "假设无限大群体随机结合，常染色体位点只有 A 和 a。正常分离，两性选择相同，无其他进化作用。仅凭平衡频率只能确定两种纯合子的损失之比，还需要群体均分才能确定各自的分数。令 q 为 a 的内部平衡频率，介于 0 和 1 之间。a 的边际适合度等于群体平均适合度，可将 Aa 和 aa 的适合度分别按 1−q 和 q 加权。上式给出比值，填百分数时再乘 100。",
    formula: String.raw`\frac{w_{aa}}{w_{Aa}}=\frac{\bar w/w_{Aa}-(1-q)}{q}`,
    task: "保持群体均分为 88 分，把 a 的频率依次调到 20%、50% 和 80%。哪种纯合子损失较大？两边何时相等？",
    metric: "aa 适合度相对于 Aa 的百分比",
    refs: { slides: [29, 30, 31], zh: [495], en: [577] },
    axes: [range("平衡时 a 的频率", 20, 80, 10, 30, "%"), range("群体平均适合度", 80, 96, 4, 88, "分")],
    solve([q, mean]) {
      const p = 100 - q;
      // Score each copy by the fitness of its genotype. Normalise each allele separately to 100 copies.
      const total = 100 * mean;
      const homozygote = (copies: number) => {
        const baseline = copies * 100;
        const points = total - (100 - copies) * 100;
        return { points, baseline, ...percentage(points, baseline) };
      };
      const AA = homozygote(p),
        aa = homozygote(q);
      const comparison = p === q ? "两种纯合子的损失相等" : (p > q ? "aa" : "AA") + " 的损失更大";
      const why =
        p === q
          ? "两种拷贝遇到同类的机会相同。"
          : "较少见的拷贝遇到同类的机会小，每次纯合时损失更多，平均损失才会相同。";
      const proof = table(
        comparison,
        ["纯合得分", "按 Aa 计分", "相对 Aa"],
        [
          ["AA", [AA.points, AA.baseline, AA.label]],
          ["aa", [aa.points, aa.baseline, aa.label + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [mean, "群体均分也是 a 的边际适合度，其中还包含处在 Aa 中的拷贝。先扣掉这部分贡献。"],
      ];
      if (p !== q)
        pitfalls.push([
          AA.answer,
          "检查是否算成了 AA 的适合度。对一份 a 而言，遇到 a 才形成 aa，遇到 A 就得到杂合子的分数。",
        ]);
      return {
        prompt: `在假设群体无限大的模型中，一个常染色体位点只有 A 和 a。随机结合、正常分离，两性选择相同且无其他进化作用。Aa 的适合度为 100 分，高于两种纯合子。两种等位基因已达内部平衡，a 的频率为 ${q}%，群体平均适合度为 ${mean} 分。数值均精确。aa 的适合度是 Aa 的百分之几？${precision}`,
        figure: pairs("杂合优势下的平衡记录", [
          ["a 的频率", q + "%"],
          ["Aa 适合度", "100 分"],
          ["群体均分", mean + " 分"],
        ]),
        answer: aa.answer,
        unit: "%",
        tolerance: tol(2),
        hint: "把每份 a 按所在基因型计分。先确定这些拷贝的均分，再把它们分成处在 Aa 和 aa 中的两部分。",
        guide: [
          decide(
            "在内部平衡点，a 的边际适合度等于哪一项？",
            ["杂合子的适合度", "群体平均适合度"],
            1,
            [1, 2],
            "两种等位基因的边际适合度相等。想想把两个相同的分数加权平均会得到什么。",
            `群体均分是两种边际适合度按频率加权的平均值。两者相等时，每份 a 的平均得分也是 ${mean} 分。`,
          ),
          amount(
            "按 100 份 a 折算，其中处在 Aa 中的拷贝合计得多少分？",
            p * 100,
            "分",
            [0, 1],
            "固定一份 a，先求另一份是 A 的概率，再按杂合子的分数计算。",
            `随机结合时遇到 A 的概率为 100% − ${q}% ＝ ${p}%。每 100 份 a 中有 ${p} 份处在 Aa 中，合计得 ${p} × 100 ＝ ${p * 100} 分。`,
          ),
        ],
        steps: [
          `内部平衡时 A 和 a 的边际适合度相同，都等于群体均分 ${mean} 分。分别按 100 份 A 和 100 份 a 折算，两组各得 100 × ${mean} ＝ ${total} 分。`,
          `随机结合时，每份 a 遇到 A 的概率为 ${p}%，遇到 a 的概率为 ${q}%。每 100 份 a 中有 ${p} 份在 Aa 中，${q} 份在 aa 中。同理，每 100 份 A 中有 ${p} 份在 AA 中。`,
          `扣去杂合部分，aa 中的 ${q} 份 a 共得 ${total} − ${p} × 100 ＝ ${aa.points} 分。对照来看，AA 中的 ${p} 份 A 共得 ${total} − ${q} × 100 ＝ ${AA.points} 分。`,
          `同样的 ${q} 份拷贝按 Aa 计有 ${q} × 100 ＝ ${q * 100} 分。aa 相对于 Aa 的适合度为 ${aa.calculation}。${comparison}。${why}`,
        ],
        stepFigures: [
          path(
            "两种拷贝在平衡点均分相同",
            [
              ["群体均分", mean + " 分"],
              ["每份 a 平均", mean + " 分"],
              ["100 份 a", total + " 分"],
            ],
            [1, 2],
          ),
          parts(
            "每 100 份 a 的配对结果",
            "份",
            [
              ["在 Aa 中", p],
              ["在 aa 中", q],
            ],
            [1],
          ),
          table(
            "两组各扣除杂合部分的分数",
            ["总分", "杂合部分", "纯合部分"],
            [
              ["100 份 A", [total, q * 100, AA.points + "*"]],
              ["100 份 a", [total, p * 100, aa.points + "*"]],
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
    key: "C16-U04/x-segment-boundaries",
    title: "两段副体节能涂满几个体节",
    intro:
      "把每个体节画成前后两格。一个副体节跨过一条体节边界，覆盖前一节的后格和后一节的前格。甲、乙两段分别涂 L、R 个副体节。按体节重新计数，F 表示两格都涂满的体节数，P 表示只涂一格的体节数。",
    boundary:
      "虚构示意图的前端在左，格子等宽只为对齐。八个体节之间只画七个完整副体节。甲乙两段不重叠，不同颜色涂到同一体节的前后格也算完整覆盖。",
    task: "把甲、乙都调到两个副体节。先让两段紧挨，再空出一个副体节。涂色总格数没变，哪些体节从完整覆盖变为部分覆盖？",
    metric: "完整覆盖的体节数",
    refs: { slides: [22, 26], zh: [443, 444] },
    formula: "2(L+R)=2F+P",
    axes: [
      range("甲段副体节数", 1, 3, 1, 2, "个"),
      range("乙段副体节数", 1, 3, 1, 2, "个"),
      choose("两段之间", ["紧挨", "空一个"], 1),
    ],
    solve([left, right, gap]) {
      const start = left + gap + 1;
      const end = start + right - 1;
      const joined = gap === 0;
      const position = joined ? "紧接着" : "空出一个副体节后，";
      const span = (from: number, to: number) => (from === to ? `第 ${from} 个` : `第 ${from} 至 ${to} 个`);
      const mark = seq(7).map((i) => (i < left ? "甲" : i + 1 >= start && i + 1 <= end ? "乙" : "空"));
      const front = ["空", ...mark],
        back = [...mark, "空"];
      const single = seq(8).map((i) => (front[i] === "空") !== (back[i] === "空"));
      const partial = single.filter(Boolean).length;
      const painted = 2 * (left + right);
      const answer = (painted - partial) / 2;
      const touched = answer + partial;
      const explain = joined
        ? `甲末和乙首各涂了第 ${left + 1} 体节的一格，正好拼成一整节。只有第 1 和第 ${end + 1} 体节各涂一格。`
        : `空出的第 ${left + 1} 个副体节隔开了两段。第 1、${left + 1}、${start}、${end + 1} 体节各涂一格。`;
      const highlight = (row: string[]) =>
        row.map((label, i) => (single[i] && label !== "空" ? label + "*" : label));
      const proof = parts(
        "按覆盖程度清点八个体节",
        "个",
        [
          ["两格都涂", answer],
          ["只涂一格", partial],
          ["两格都空", 8 - touched],
        ],
        [0],
      );
      return {
        prompt: `虚构图上从左到右有 8 个体节，每节分前、后两格。第 i 个副体节由第 i 体节的后格和下一体节的前格组成。从第 1 个副体节起用甲色涂 ${left} 个连续副体节。${position}用乙色涂 ${right} 个连续副体节。其余格留空。先找出只涂一格的体节。前后两格都有颜色的体节共有几个？两格可以不同色，填整数。`,
        figure: pairs("按副体节编号涂色", [
          ["甲段起点", "第 1 个"],
          ["甲段长度", left + " 个"],
          ["间隔", gap + " 个"],
          ["乙段长度", right + " 个"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "把每个副体节的颜色移到相邻两节的后格和前格，再按同一体节的两格一起读。",
        guide: [
          amount(
            "甲、乙两段一共涂了多少格？",
            painted,
            "格",
            [1, 3],
            "一个副体节贡献两格，空出的副体节不计。",
            `两段合计 ${left} ＋ ${right} ＝ ${left + right} 个副体节，共涂了 ${painted} 格。`,
          ),
          amount(
            "只涂到前格或只涂到后格的体节有几个？",
            partial,
            "个",
            [0, 1, 2, 3],
            "检查两段最外侧和交界处。相邻两种颜色可能恰好填满同一节。",
            explain + `合计 ${partial} 个体节只涂一格。`,
          ),
        ],
        steps: [
          `按副体节编号，甲段涂${span(1, left)}，乙段涂${span(start, end)}。共涂 2 ×（${left} ＋ ${right}）＝ ${painted} 格。`,
          `每个副体节跨过一条体节边界。对照同列的前格和后格。${explain}`,
          `只涂一格的 ${partial} 个体节共占 ${partial} 格。其余涂色格两两组成完整体节，完整覆盖（${painted} − ${partial}）÷ 2 ＝ ${answer} 个。两类合计涉及 ${touched} 个体节。`,
        ],
        stepFigures: [
          tracks("先排七个副体节", [
            ["副体节", seq(7).map((i) => String(i + 1))],
            ["颜色", mark.map((v) => (v === "空" ? v : v + "*"))],
          ]),
          tracks("每列一个体节，突出只涂一格的位置", [
            ["体节", seq(8).map((i) => String(i + 1))],
            ["前格", highlight(front)],
            ["后格", highlight(back)],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [left + right, "把涂色总格数直接除以二，会把不同体节的单格凑成一节。"],
          [touched, "这是至少有一格涂色的体节数。逐列排除只有一格涂色的体节。"],
          [
            left + right - (joined ? 2 : 1),
            joined
              ? "两段紧挨。检查甲末和乙首是否在同一体节相接。"
              : "中间空出了一个副体节。甲末和乙首落在不同体节，不能拼在一起。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C17-U03/x-joint-heterozygosity",
    title: "双杂合率和两个杂合率的乘积差多少",
    intro:
      "两性配子的组成相同且随机结合，合子在每个位点上都符合哈迪–温伯格预期。同一配子内的 A 和 B 却可能相关，这叫连锁不平衡。用 f 表示配子频率，下标表示标记组合。双杂合率记作 H，两处各自的杂合率记作 H₁、H₂。比较 H 与两处杂合率的乘积，差值 Δ 用百分点表示。",
    boundary:
      "只用虚构的常染色体双位点模型，每处各有两种等位基因。固定含 B 的配子占 30%。只看本轮合子的理论比例，不据此推断位点间的物理距离。",
    task: "保持 A 占 30%，依次把 AB 调到 1%、5%、9%。比较两种算法的差值。哪一次差值为零，配子中的 A 和 B 却仍有关联？",
    refs: { slides: [20], zh: [429], en: [565, 566] },
    metric: "双杂合率减去独立预期",
    formula: "H=2(f_{AB}f_{ab}+f_{Ab}f_{aB}),\\quad \\Delta=100(H-H_1H_2)",
    axes: [range("含 A 的配子", 20, 70, 10, 30, "%"), range("AB 配子", 1, 19, 1, 5, "%")],
    solve([a, AB]) {
      const b = 30;
      const Ab = a - AB,
        aB = b - AB,
        ab = 100 - AB - Ab - aB;
      // Each pool has 100 equally likely slots. Counts below stay exact to one ordered pair in 10,000.
      const ha = (2 * a * (100 - a)) / 100,
        hb = (2 * b * (100 - b)) / 100;
      const independent = ha * hb;
      const first = AB * ab,
        second = Ab * aB;
      const actual = 2 * (first + second);
      const answer = (actual - independent) / 100;
      const pct = (count: number) => (count / 100).toFixed(2) + "%";
      const signed = answer.toFixed(2).replace("-", "−");
      const expectedAB = (a * b) / 100;
      const conclusion =
        AB === expectedAB
          ? `配子中 AB 占 ${AB}%，恰等于 ${a}% × ${b}%。本例两处独立。`
          : `配子中 AB 占 ${AB}%，不同于独立时的 ${expectedAB}%。` +
            (answer === 0
              ? "双杂合率碰巧等于乘积，仍有连锁不平衡。"
              : "两个位点分别符合平衡预期，双杂合率仍会偏离乘积。");
      const proof = table(
        "给定值减去独立值，比例差用百分点表示",
        ["给定配子", "独立预期", "差值"],
        [
          ["配对格数", [actual, independent, actual - independent]],
          ["双杂合率", [pct(actual), pct(independent), signed + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [actual / 100, "检查是否只算了双杂合率。题目还要减去两处杂合率相乘得到的基准。"],
        [
          (first + second - independent) / 100,
          "每一对互补的配子都能交换双方来源。只列一种次序，会漏掉另一半配对。",
        ],
      ];
      if (answer < 0) pitfalls.push([-answer, "要用给定配子算出的双杂合率减去独立预期，保留差值的方向。"]);
      if (answer !== 0 && first + second !== independent)
        pitfalls.push([0, "两方配子随机结合，并不保证同一配子内两处标记独立。检查所有能配成 AaBb 的组合。"]);
      return {
        prompt: `虚构群体有两个常染色体位点 A/a 和 B/b。两性配子中 AB、Ab、aB、ab 依次占 ${AB}%、${Ab}%、${aB}%、${ab}%，每组字母表示同一配子带的两种标记。从双方各自的配子库中独立抽取一份，结合成合子。AaBb 表示两处都杂合。以 Aa 比例与 Bb 比例的乘积为独立预期。按给定配子频率算出的 AaBb 比例减去独立预期是多少个百分点？高于取正，低于取负，保留两位小数。`,
        figure: bars("双方配子组成相同", "%", [
          ["AB", AB],
          ["Ab", Ab],
          ["aB", aB],
          ["ab", ab],
        ]),
        answer,
        unit: "个百分点",
        tolerance: tol(2),
        hint: "先分别求 Aa 和 Bb 的比例。再找能同时在两处互补的配子组合，注意双方来源能交换。",
        guide: [
          amount(
            "只看第一处，合子中 Aa 占百分之几？",
            ha,
            "%",
            [0, 1, 2, 3],
            "把带 A 的两类配子合起来。A 和 a 可分别来自任意一方。",
            `A 占 ${AB}% ＋ ${Ab}% ＝ ${a}%，a 占 ${100 - a}%。Aa 的两种来路合计 2 × ${a}% × ${100 - a}% ＝ ${ha}%。`,
          ),
          amount(
            "双方各列 100 份配子，交叉成 10000 格。只看 AB 与 ab 相配，两种次序合计几格？",
            2 * first,
            "格",
            [0, 3],
            "先数一方给 AB、另一方给 ab 的格子，再交换双方。",
            `两个方向各有 ${AB} × ${ab} ＝ ${first} 格，共 ${2 * first} 格。还需另找一对能组成 AaBb 的配子。`,
          ),
        ],
        steps: [
          `A 占 ${AB}% ＋ ${Ab}% ＝ ${a}%，B 占 ${AB}% ＋ ${aB}% ＝ ${b}%。两性配子随机结合，Aa 占 2 × ${a}% × ${100 - a}% ＝ ${ha}%，Bb 占 2 × ${b}% × ${100 - b}% ＝ ${hb}%。`,
          `若两处是否杂合彼此独立，双杂合率应为 ${ha}% × ${hb}% ＝ ${pct(independent)}。把双方配子各列成 100 份，交叉成 10000 个等可能的格子。按同样的分母折算，独立预期对应 ${independent} 格。`,
          `按题给配子，AB 与 ab、Ab 与 aB 各能配成 AaBb。两对都要算两种次序，共有 2 ×（${AB} × ${ab} ＋ ${Ab} × ${aB}）＝ ${actual} 格，占 ${pct(actual)}。`,
          `用两个百分号前的数相减，差值为 ${(actual / 100).toFixed(2)} − ${(independent / 100).toFixed(2)} ＝ ${signed} 个百分点。${conclusion}`,
        ],
        stepFigures: [
          table(
            "先分开看两处",
            ["大写标记", "小写标记", "杂合率"],
            [
              ["A/a", [a + "%", 100 - a + "%", ha + "%*"]],
              ["B/b", [b + "%", 100 - b + "%", hb + "%*"]],
            ],
          ),
          path(
            "假设两处杂合相互独立",
            [
              ["Aa", ha + "%"],
              ["Bb", hb + "%"],
              ["预期双杂合", pct(independent)],
            ],
            [2],
          ),
          table(
            "两种次序分开计格",
            ["所列次序", "交换双方", "合计"],
            [
              ["AB 与 ab", [first, first, 2 * first + "*"]],
              ["Ab 与 aB", [second, second, 2 * second + "*"]],
              ["全部", [first + second, first + second, actual + "*"]],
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
