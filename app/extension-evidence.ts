import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { bars, int, pairs, pick, tol, type Variants } from "./variant-kit.ts";

const count = (answer: number, unit: string) => ({ answer, unit, tolerance: 0 });
const percentInput = "填百分号前的数，四舍五入保留两位小数。";
function share(n: number, total: number) {
  const answer = Math.round((10000 * n) / total) / 100;
  return {
    answer,
    unit: "%",
    tolerance: tol(),
    result: `${n} ÷ ${total} × 100%，保留两位小数得 ${answer.toFixed(2)}%。`,
  };
}

export const evidenceExtras: Variants = {
  "C07-U01": {
    title: "从末端数反推祖先支数",
    make(r) {
      const marked = int(r, 2, 7),
        other = int(r, 2, 6),
        m = int(r, 2, 4),
        n = int(r, 5, 9),
        a = marked * m,
        b = other * n;
      return {
        guide: [
          amount(
            "图中无星的祖先支有多少条？",
            other,
            "条",
            [0, 1, 3],
            "先排除带星末端，再按每条无星支的末端数分组。",
            `无星末端有 ${a + b} − ${a} = ${b} 个，每支有 ${n} 个，对应 ${b} ÷ ${n} = ${other} 条无星支。`,
          ),
        ],
        proof: graph.table(
          "按末端规模还原支数",
          ["末端数", "每支个数", "支数"],
          [
            ["带星", [a, m, marked]],
            ["无星", [b, n, other]],
            ["合计", [a + b, "—", marked + other + "*"]],
          ],
        ),
        pitfalls: [
          [marked, "检查是否漏掉了无星分支。"],
          [a + b, "检查是否把末端个数当作了祖先支数。"],
        ],
        prompt: `谱系图上每条祖先支的末端都沿用该支的标记状态。带星支每支有 ${m} 个末端，无星支每支有 ${n} 个末端。全图共 ${a + b} 个末端，其中 ${a} 个带星。图中共有多少条祖先支？填整数。`,
        figure: pairs("两类分支的规模", [
          ["末端总数", a + b],
          ["带星末端", a],
          ["带星每支", m],
          ["无星每支", n],
        ]),
        ...count(marked + other, "条"),
        hint: "两类分支的大小不同，先按标记把末端分开。",
        steps: [
          `带星支有 ${a} ÷ ${m} = ${marked} 条。`,
          `无星末端有 ${a + b} − ${a} = ${b} 个，对应 ${b} ÷ ${n} = ${other} 条无星支。`,
          `合计 ${marked} + ${other} = ${marked + other} 条祖先支。`,
        ],
      };
    },
  },
  "C07-U02": {
    title: "从未标记数还原双标数",
    make(r) {
      const both = int(r, 1, 16),
        a = int(r, 12, 25) + both,
        b = int(r, 15, 30) + both,
        none = int(r, 4, 15),
        union = a + b - both,
        total = union + none;
      return {
        guide: [
          amount(
            "至少带一种标记的档案卡有多少张？",
            union,
            "张",
            [0, 3],
            "先从全部卡中排除两种标记都没有的卡。",
            `只去掉均不带的卡，双标卡也恰好保留一次，共 ${total} − ${none} = ${union} 张。`,
          ),
        ],
        proof: graph.path(
          "由重复计入的卡数还原交集",
          [
            ["两项相加", a + b + " 张"],
            ["至少一标", union + " 张"],
            ["多计的双标", both + " 张"],
          ],
          [2],
        ),
        pitfalls: [
          [union, "检查是否把至少带一标当作了双标。"],
          [a + b, "检查两组直接相加时，双标卡是否会重复出现。"],
        ],
        prompt: `共 ${total} 张档案卡，带甲的有 ${a} 张，带乙的有 ${b} 张，甲乙都不带的有 ${none} 张。双标卡在甲、乙两项中都计入。双标卡有多少张？填整数。`,
        figure: bars("档案卡清点", "张", [
          ["全部", total],
          ["带甲", a],
          ["带乙", b],
          ["均不带", none],
        ]),
        ...count(both, "张"),
        hint: "先求至少带一种标记的卡数，再看哪类卡被算了两次。",
        steps: [
          `至少带一种标记的有 ${total} − ${none} = ${union} 张。`,
          `两项相加时，每张双标卡多算一次，故双标卡有 ${a} + ${b} − ${union} = ${both} 张。`,
        ],
      };
    },
  },
  "C07-U04": {
    title: "比较环上两条弧的长度",
    make(r) {
      const size = int(r, 12, 30),
        a = int(r, 0, size - 2),
        b = int(r, a + 1, size - 1),
        span = b - a;
      return {
        guide: [
          decide(
            "算出一条弧的格数后，怎样求两点之间另一条弧的格数？",
            ["用末号减去已知弧的格数", "用全周格数减去已知弧的格数"],
            1,
            [0, 1, 2],
            "沿一条弧去，沿另一条弧回来，留意末号格线与 0 号格线之间的间隔。",
            `两条弧合成一整圈。${size - 1} 号到 0 号还隔一格，全周应计 ${size - 1} + 1 = ${size} 格。`,
          ),
        ],
        proof: graph.bars(
          "两个方向的路程",
          "格",
          [
            ["顺时针", span],
            ["逆时针", size - span],
            ["最短", Math.min(span, size - span)],
          ],
          [2],
        ),
        pitfalls: [
          [Math.max(span, size - span), "检查沿另一个方向走是否更短。"],
          [Math.min(span, size - span) - 1, "检查是否只数了两端之间的格线，遗漏了一个间隔。"],
        ],
        prompt: `一圈纸带分成 ${size} 个等长小格，沿顺时针给格线依次编号 0 到 ${size - 1}，末号格线与 0 号格线相隔一格。从 ${a} 号格线沿纸带到 ${b} 号格线，方向任选，最少走几格？填整数。`,
        figure: pairs("环形纸带", [
          ["全周", `${size} 格`],
          ["起点编号", a],
          ["终点编号", b],
        ]),
        ...count(Math.min(span, size - span), "格"),
        hint: "数格线之间的间隔。两个方向的路程合起来正好一周。",
        steps: [
          `顺时针走 ${b} − ${a} = ${span} 格。`,
          `逆时针走 ${size} − ${span} = ${size - span} 格，最短路程为 ${Math.min(span, size - span)} 格。`,
        ],
      };
    },
  },
  "C07-U05": {
    title: "交换条件反推参照组大小",
    make(r) {
      const ratios = [20, 25, 40, 50, 75] as const;
      const p = pick(r, ratios),
        q = pick(
          r,
          ratios.filter((x) => x !== p),
        ),
        both = 6 * int(r, 2, 6),
        a = (100 * both) / p,
        b = (100 * both) / q;
      return {
        guide: [
          amount(
            "带甲的卡中有多少张也带乙？",
            both,
            "张",
            [0, 1],
            "把带甲卡的张数和以带甲卡为分母的百分比配在一起。",
            `在 ${a} 张带甲卡中，有 ${p}% 也带乙，双标卡有 ${a} × ${p}% = ${both} 张。`,
          ),
        ],
        proof: graph.table(
          "同一双标数对应两个分母",
          ["双标张数", "条件比例", "组内张数"],
          [
            ["带甲", [both, p + "%", a]],
            ["带乙", [both, q + "%", b + "*"]],
          ],
        ),
        pitfalls: [[both, "检查是否还需由双标数反推带乙总数。"]],
        prompt: `同一批卡中有 ${a} 张带甲。带甲的卡中有 ${p}% 也带乙，带乙的卡中有 ${q}% 也带甲。两项比例均为精确值。带乙的卡共有多少张？填整数。`,
        figure: pairs("同一交集的两种比例", [
          ["带甲", `${a} 张`],
          ["甲中有乙", `${p}%`],
          ["乙中有甲", `${q}%`],
        ]),
        ...count(b, "张"),
        hint: "两个比例的分子相同。先从已知的那一组求出分子。",
        steps: [
          `双标卡有 ${a} × ${p}% = ${both} 张。`,
          `这占带乙卡的 ${q}%，所以带乙的有 ${both} ÷ ${q}% = ${b} 张。`,
        ],
      };
    },
  },
  "C07-U06": {
    title: "求两端不变时中间标记的变化比例",
    make(r) {
      const same = int(r, 12, 36),
        mid = int(r, 3, 15),
        outer = int(r, 5, 24),
        base = same + mid,
        total = base + outer;
      const { result, ...grade } = share(mid, base);
      return {
        guide: [
          amount(
            "两端都没变的牌有多少张？",
            base,
            "张",
            [0, 1],
            "先按两端的状态筛选，暂不考虑中间标记。",
            `扣除至少一端改变的牌，两端都没变的有 ${total} − ${outer} = ${base} 张。`,
          ),
          amount(
            "只改变了中间标记的牌有多少张？",
            mid,
            "张",
            [0, 1, 2],
            "在两端都没变的牌里，排除三枚标记都没变的牌。",
            `符合两端不变条件的 ${base} 张中，有 ${same} 张完全没变，仅中间改变的有 ${base} − ${same} = ${mid} 张。`,
          ),
        ],
        proof: graph.table(
          "以两端都没变的牌为分母",
          ["仅中间变", "两端不变", "占比"],
          [["牌（张）", [mid, base, grade.answer.toFixed(2) + "%*"]]],
        ),
        pitfalls: [
          [Math.round((10000 * mid) / total) / 100, "检查分母中是否还有外侧发生变化的牌。"],
          [Math.round((10000 * same) / base) / 100, "检查分子是否用了三枚都不变的牌。"],
        ],
        prompt: `每张牌有左、中、右三枚标记。与各自原牌比较，${total} 张牌中有 ${outer} 张至少一端改变，另有 ${same} 张三枚标记都没变。只看两端都没变的牌，中间标记改变的占百分之几？${percentInput}`,
        figure: bars("与原牌比较", "张", [
          ["全部", total],
          ["至少一端改变", outer],
          ["三枚均不变", same],
        ]),
        ...grade,
        hint: "先排除两端中有变化的牌，再看剩下的牌里哪些完全没变。",
        steps: [
          `两端都没变的有 ${total} − ${outer} = ${base} 张。`,
          `其中仅中间改变的有 ${base} − ${same} = ${mid} 张。`,
          `所求比例为 ${result}`,
        ],
      };
    },
  },
  "C08-U03": {
    title: "由氢键总数反推 GC 对数",
    make(r) {
      const n = 10 * int(r, 8, 24),
        gc = int(r, 10, n - 10),
        bonds = 2 * n + gc;
      return {
        guide: [
          amount(
            "若每对都先按 AT 对计数，一共能计入多少条氢键？",
            2 * n,
            "条",
            [0, 2],
            "先给每对记相同的基础条数，暂不计 GC 对多出的部分。",
            `每对先计两条，${n} 对共计 ${n} × 2 = ${2 * n} 条氢键。`,
          ),
        ],
        proof: graph.path(
          "按每对两条的基准反推",
          [
            ["基准", 2 * n + " 条"],
            ["额外氢键", bonds - 2 * n + " 条"],
            ["GC 对数", gc + " 对"],
          ],
          [2],
        ),
        pitfalls: [
          [n - gc, "检查是否算成了 AT 对数。"],
          [n, "检查是否把所有配对都计成了 GC 对。"],
        ],
        prompt: `课堂配对图有 ${n} 对，只分 AT 对和 GC 对。每个 AT 对计 2 条氢键，每个 GC 对计 3 条。全图共有 ${bonds} 条氢键，GC 对有多少对？填整数。`,
        figure: pairs("配对图统计", [
          ["总对数", n],
          ["氢键总数", bonds],
          ["AT 每对", "2 条"],
          ["GC 每对", "3 条"],
        ]),
        ...count(gc, "对"),
        hint: "先假想所有配对都按较小的数值计分。",
        steps: [
          `每对先计 2 条，共计 ${n} × 2 = ${2 * n} 条。`,
          `每个 GC 对还应多计 1 条，故 GC 对有 ${bonds} − ${2 * n} = ${gc} 对。`,
        ],
      };
    },
  },
  "C08-U05": {
    title: "从线性片段总长反推核心数",
    make(r) {
      const n = int(r, 3, 12),
        gap = pick(r, [23, 33, 43, 53]),
        total = 147 * n + gap * (n - 1);
      return {
        guide: [
          amount(
            "若让每个核心后都跟一段连接区，补齐后的图长多少 bp？",
            total + gap,
            "bp",
            [0, 2, 3],
            "原图止于最后一个核心的边缘，检查哪一个核心后还缺连接区。",
            `只需在末个核心后补一段，补齐后全长为 ${total} + ${gap} = ${total + gap} bp。`,
          ),
        ],
        proof: graph.path(
          "补齐末段后按整组计数",
          [
            ["补齐后", total + gap + " bp"],
            ["每组", 147 + gap + " bp"],
            ["核心数", n + " 个"],
          ],
          [2],
        ),
        pitfalls: [[n - 1, "检查是否只数了两个核心之间的间隔。"]],
        prompt: `直线串珠图全长 ${total} bp，每个核心占 147 bp。相邻核心之间各有一段 ${gap} bp 的连接区，首尾恰好止于核心边缘。图中共有多少个核心？填整数。`,
        figure: pairs("串珠图的长度", [
          ["全长", `${total} bp`],
          ["每个核心", "147 bp"],
          ["每处间隔", `${gap} bp`],
          ["端外间隔", "无"],
        ]),
        ...count(n, "个"),
        hint: "想象在最后一个核心后补一个间隔，使每个核心都配有一个间隔。",
        steps: [
          `补齐后总长为 ${total} + ${gap} = ${total + gap} bp。`,
          `每组长 147 + ${gap} = ${147 + gap} bp，核心数为 ${total + gap} ÷ ${147 + gap} = ${n} 个。`,
        ],
      };
    },
  },
  "C09-U01": {
    title: "按单链统计重链占比",
    make(r) {
      const heavy = int(r, 2, 6),
        mixed = int(r, 1, 7),
        light = int(r, 1, 5),
        rounds = int(r, 1, 4),
        num = 2 * heavy + mixed,
        den = 2 * (heavy + mixed + light) * 2 ** rounds;
      const { result, ...grade } = share(num, den);
      return {
        guide: [
          amount(
            "复制结束时还保留了多少条重链？",
            num,
            "条",
            [0, 1, 2],
            "按每种双链含有的重链条数计。新合成的链全轻。",
            `全重双链各贡献两条，混合双链各贡献一条，全轻双链不贡献重链，共保留 2 × ${heavy} + ${mixed} = ${num} 条。`,
          ),
          amount(
            "末轮所有双链合计有多少条单链？",
            den,
            "条",
            [0, 1, 2, 3],
            "先算每轮翻倍后的双链总数，再按每个双链含两条单链计数。",
            `经过 ${rounds} 轮，共有 (${heavy} + ${mixed} + ${light}) × 2^${rounds} = ${den / 2} 个双链，合 ${den / 2} × 2 = ${den} 条单链。`,
          ),
        ],
        proof: graph.table(
          "按单链数比较首尾",
          ["重链数", "单链总数", "重链占比"],
          [
            ["起始", [num, 2 * (heavy + mixed + light), "—"]],
            ["末轮", [num, den, grade.answer.toFixed(2) + "%*"]],
          ],
        ),
        pitfalls: [
          [Math.round((20000 * num) / den) / 100, "检查分母是否仍在按双链计数。"],
          [Math.round((20000 * heavy) / den) / 100, "检查起点一重一轻的双链是否也贡献了重链。"],
        ],
        prompt: `纸带图起初有 ${heavy} 个全重双链、${mixed} 个一重一轻双链和 ${light} 个全轻双链。按半保留模型同步复制 ${rounds} 轮，每轮双链数加倍，旧链完整保留，新链全轻。末轮结束时，重链占全部单链的百分之几？${percentInput}`,
        figure: pairs("纸带图的起点和轮数", [
          ["全重双链", heavy],
          ["一重一轻", mixed],
          ["全轻双链", light],
          ["复制轮数", rounds],
        ]),
        ...grade,
        hint: "先按起点的三类双链分别数重链，再将末轮双链数换成单链数。",
        steps: [
          `重链一直有 2 × ${heavy} + ${mixed} = ${num} 条。`,
          `末轮的单链数为 (${heavy} + ${mixed} + ${light}) × 2^${rounds} × 2 = ${den} 条。`,
          `重链占比为 ${result}`,
        ],
      };
    },
  },
  "C09-U04": {
    title: "求恢复三格分组的最小补格数",
    make(r) {
      const plus = int(r, 1, 10),
        minus = int(r, 1, 10),
        delta = plus - minus,
        answer = (3 - (delta % 3)) % 3;
      return {
        guide: [
          amount(
            "补格前，分界线左侧的格数净变化是多少？减少用负数表示。",
            delta,
            "格",
            [1, 2],
            "添格与去格的方向相反，保留净变化的正负号。",
            `添 ${plus} 格，去掉 ${minus} 格，净变化为 ${plus} − ${minus} = ${delta} 格。`,
          ),
        ],
        proof: graph.path(
          "将净变化补到三的倍数",
          [
            ["净变化", delta + " 格"],
            ["目标净变化", delta + answer + " 格"],
            ["最少补", answer + " 格"],
          ],
          [2],
        ),
        pitfalls: [
          [answer + 3, "检查是否已经可以少补一整组而保持对齐。"],
          [Math.abs(delta) % 3, "检查是否把余数直接当作了还需补的格数。"],
        ],
        prompt: `一条长纸带从固定左端起每三格分一组。某条原分界线左侧先添了 ${plus} 格，再去掉 ${minus} 格，右侧未动。还需在该线左侧最少添几格，才能让这条线重新落在三格分界处？若已对齐填 0。填整数。`,
        figure: pairs("分界线左侧的变化", [
          ["每组", "3 格"],
          ["已添", `${plus} 格`],
          ["已去掉", `${minus} 格`],
        ]),
        ...count(answer, "格"),
        hint: "净变化可以为负。依次试添 0、1、2 格，看哪一次净变化能被 3 整除。",
        steps: [
          `左侧格数的净变化为 ${plus} − ${minus} = ${delta} 格。`,
          `从 ${delta} 起向上找到的第一个 3 的倍数为 ${delta + answer}，因此最少还要添 ${answer} 格。`,
        ],
      };
    },
  },
  "C10-U01": {
    title: "按谱系贡献加权求细胞占比",
    make(r) {
      const a = int(r, 1, 5),
        b = int(r, 2, 6),
        weight = int(r, 2, 5),
        larger = r() < 0.5,
        x = larger ? weight : 1,
        y = larger ? 1 : weight;
      const { result, ...grade } = share(a * x, a * x + b * y);
      return {
        guide: [
          amount(
            "带星和无星两类谱系共贡献了多少份细胞？",
            a * x + b * y,
            "份",
            [0, 1, 2, 3],
            "先分别按每条谱系的贡献折算份数，每份的细胞数相同。",
            `带星谱系贡献 ${a} × ${x} = ${a * x} 份，无星谱系贡献 ${b} × ${y} = ${b * y} 份，共 ${a * x} + ${b * y} = ${a * x + b * y} 份。`,
          ),
        ],
        proof: graph.table(
          "按细胞份数加权",
          ["谱系数", "贡献份数", "占比"],
          [
            ["带星", [a, a * x, grade.answer.toFixed(2) + "%*"]],
            ["无星", [b, b * y, "—"]],
            ["合计", [a + b, a * x + b * y, "100%"]],
          ],
        ),
        pitfalls: [[Math.round((10000 * a) / (a + b)) / 100, "检查是否给每条谱系分配了同样的权重。"]],
        prompt: `组织示意图中，${a} 条带星谱系每条贡献 ${x} 份细胞，${b} 条无星谱系每条贡献 ${y} 份细胞。每份细胞数相同，所有细胞各属一条谱系且沿用其标记。带星细胞占这块组织细胞总数的百分之几？${percentInput}`,
        figure: pairs("谱系数和每条的贡献", [
          ["带星谱系", `${a} 条`],
          ["带星每条", `${x} 份`],
          ["无星谱系", `${b} 条`],
          ["无星每条", `${y} 份`],
        ]),
        ...grade,
        hint: "等量的是每份细胞。先把两类谱系的贡献都换成份数。",
        steps: [
          `带星谱系贡献 ${a} × ${x} = ${a * x} 份，无星谱系贡献 ${b} × ${y} = ${b * y} 份。`,
          `全部共有 ${a * x + b * y} 份，带星细胞占比为 ${result}`,
        ],
      };
    },
  },
  "C10-U05": {
    title: "找出所有后代都改变的列",
    make(r) {
      const n = int(r, 0, 3);
      const order = [1, 2, 3, 4, 5, 6];
      for (let i = order.length - 1; i > 0; i--) {
        const j = int(r, 0, i);
        [order[i], order[j]] = [order[j], order[i]];
      }
      // 每个非共有列至少从一份清单中去掉。
      const lists = [0, 1, 2].map((i) =>
        order.filter((_, j) => j < n || (j % 3 !== i && (j < n + 3 || r() < 0.7))).sort((a, b) => a - b),
      );
      const [a, b, c] = lists.map((row) => row.join("、"));
      const ab = lists[0].filter((x) => lists[1].includes(x)),
        all = ab.filter((x) => lists[2].includes(x));
      return {
        guide: [
          amount(
            "暂不看丙，甲和乙都发生变化的列有几列？",
            ab.length,
            "列",
            [0, 1],
            "逐个检查甲的列号，只留下也出现在乙清单中的编号。",
            `甲乙两份清单共有的列号为 ${ab.join("、")}，共 ${ab.length} 列。`,
          ),
        ],
        proof: graph.path(
          "逐份求共同变化列",
          [
            ["甲乙共有", ab.join("、") + " 号"],
            ["再与丙比", all.length ? all.join("、") + " 号" : "无"],
            ["共同变化", all.length + " 列"],
          ],
          [2],
        ),
        pitfalls: [
          [ab.length, "检查甲乙共同变化的列是否也都在丙的清单中。"],
          [new Set(lists.flat()).size, "检查是否把任意一行改变的列都算进来了。"],
        ],
        prompt: `读数表共有六列，编号为 1 至 6。与同一祖先行相比，后代甲的变化列为 ${a}，乙为 ${b}，丙为 ${c}。未列出的列均未变。三个后代都发生变化的列有几列？变化方向不限。填整数。`,
        figure: pairs("变化列的编号", [
          ["甲", a],
          ["乙", b],
          ["丙", c],
        ]),
        ...count(all.length, "列"),
        hint: "先找两份清单共有的编号，再用第三份清单逐个核对。",
        steps: [
          `甲和乙都改变的列号为 ${ab.join("、")}。`,
          all.length
            ? `再与丙核对，留下列号 ${all.join("、")}，共 ${n} 列。`
            : "丙的清单中没有上述编号，三者共有的变化列为 0 列。",
        ],
      };
    },
  },
};
