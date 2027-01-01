import { fmt, seq } from "./math.ts";
import { alleleFrequency, xPath } from "./population-math.ts";
import { choose, dots, field, plot, range, ribbon, see, type Piece, type Readings } from "./read-kit.ts";

const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
const genotypes = ["AA", "Aa", "aa"];
const versions = ["甲", "乙", "丙"];
const combinations = ["甲甲", "乙乙", "丙丙", "甲乙", "甲丙", "乙丙"];
const targets = ["甲甲", "甲乙", "乙乙", "乙丙"];

export const evolutionFormulas: Readings = {
  "C16-U01/0": {
    title: "还差一个细胞没分裂，平均体积已经减半了吗？",
    axes: [range("已完成同步全裂", 0, 2, 1, 2, "轮"), choose("下一轮进度", ["全部完成", "还差一个"], 1)],
    show([k, pending]) {
      const parents = 2 ** k;
      const volume = 168 / parents;
      const before: Piece[] = [],
        now: Piece[] = [];
      for (let i = 0; i < parents; i++) {
        const last = i === parents - 1;
        before.push([String(volume), volume, i, last]);
        const n = last && pending ? 1 : 2;
        for (let j = 0; j < n; j++) now.push([String(volume / n), volume / n, i, last]);
      }
      return see(
        ribbon("假设每次均等二分，总体积固定为 168，每段一个细胞", [
          ["本轮开始", before],
          ["当前", now],
        ]),
        `当前有 ${now.length} 个细胞，平均体积为 168 ÷ ${now.length} ＝ ${168 / now.length}。`,
        pending
          ? `末段尚未二分，细胞数比翻倍少一个。若第 ${k + 1} 轮完成，平均体积应减半至 ${volume / 2}，现在仍比它大。`
          : `同色的两小段合起来恰好占原来的一段。全部细胞都已二分，完成了 ${k + 1} 轮同步全裂，数目翻倍，平均体积减半。`,
      );
    },
  },

  "C17-U01/1": {
    title: "一个个体占样本的十分之一，能贡献几份 A？",
    axes: [range("前九列中的 AA", 0, 9, 1, 4, "个"), choose("圈出的第十列", genotypes, 1)],
    show([homo, last]) {
      const first = seq(9).map((i) => (i < homo ? 0 : 1));
      const AA = homo + Number(last === 0);
      const Aa = Number(last === 1);
      const p = alleleFrequency(AA, Aa, 10 - AA - Aa)!;
      const count = 2 * AA + Aa;
      return see(
        field(
          "假设每列一个二倍体，前九列中除 AA 外均为 aa",
          ["A", "a"],
          [
            ["第一份", [...first, Number(last === 2)]],
            ["第二份", [...first, Number(last !== 0)]],
          ],
          [
            [0, 9],
            [1, 9],
          ],
        ),
        `20 份拷贝中，A 有 ${count} 份，占 ${fmt(100 * p)}%。a 有 ${20 - count} 份，占 ${fmt(100 * (1 - p))}%。`,
        `末列的 ${genotypes[last]} 贡献 ${2 - last} 份 A。每列有两份常染色体拷贝，改动一份就改变 5 个百分点。直接数格，不需要假定群体平衡。`,
      );
    },
  },

  "C17-U01/3": {
    title: "外来配子能让本地频率移动多远？",
    axes: [range("本地 A 频率", 0, 100, 20, 40, "%"), range("外来配子份额", 0, 100, 25, 50, "%")],
    show([local, m]) {
      const outside = seq(11).map((i) => i * 10);
      const gap = outside.map((p) => p - local);
      const change = gap.map((d) => (m === 0 ? 0 : (d * m) / 100));
      const at = 8;
      return see(
        plot(
          "假设只有基因流，横轴为外来配子中 A 的频率",
          outside.map((p) => p + "%"),
          [
            ["外来减本地", gap],
            ["本地变化", change],
          ],
          at,
          " 个百分点",
        ),
        `外来配子中 A 占 ${outside[at]}% 时，本地 A 频率${change[at] === 0 ? `仍为 ${local}%` : `从 ${local}% 变为 ${local + change[at]}%`}。`,
        m === 0
          ? "没有外来配子参与形成下一代。两地差距再大，本地变化量也始终为零。"
          : m === 100
            ? "下一代配子全部来自外地。新频率等于外来频率，所以变化量与原差值重合。"
            : `外来配子占 ${m}%，本地频率就向外来频率移动两地差距的 ${m}%。零线下方表示下降，两地频率相同时没有变化。`,
      );
    },
  },

  "C17-U03/0": {
    title: "X 上 a 的雌雄频率差为何反号减半？",
    axes: [range("母方 X 上 a 的频率", 0, 100, 20, 20, "%"), range("父方 X 上 a 的频率", 0, 100, 20, 80, "%")],
    show([f, m]) {
      const mother = f / 20,
        father = m / 20;
      const { female, male } = xPath(f, m, 1);
      const before = f - m,
        after = female[1] - male[1];
      return see(
        dots(
          "假设传递无偏，两组各折算成 10 份 X",
          ["母传 a", "父传 a", "母传 A", "父传 A"],
          [
            ["女儿", [mother, father, 5 - mother, 5 - father]],
            ["儿子", [2 * mother, 0, 10 - 2 * mother, 0]],
          ],
        ),
        `女儿和儿子的 X 上，a 分别占 ${female[1]}% 和 ${male[1]}%。` +
          (before === 0 ? "雌雄差值仍为零。" : `雌减雄从 ${signed(before)} 变为 ${signed(after)} 个百分点。`),
        "假设随机交配，只看 X 特有位点。儿子的 X 来自母方，女儿从双亲各取一条。子代雌减雄的差值就是（父方频率 − 母方频率）÷ 2。",
      );
    },
  },

  "C17-U03/2": {
    title: "一个位点有三种等位基因，哪些组合有两条来路？",
    axes: [choose("频率为一半的等位基因", versions), choose("圈出基因型", targets, 1)],
    show([major, which]) {
      const slots = versions.flatMap((v, i) => (i === major ? [v, v] : [v]));
      const target = targets[which];
      const entries = slots.flatMap((row) =>
        slots.map((col) => {
          const g = versions.indexOf(row) <= versions.indexOf(col) ? row + col : col + row;
          return {
            g,
            label: row === col ? "纯合" : "杂合",
            tone: combinations.indexOf(g),
            selected: g === target,
          };
        }),
      );
      const n = entries.filter((cell) => cell.selected).length;
      const count = (v: string) => slots.filter((x) => x === v).length;
      const left = count(target[0]),
        right = count(target[1]);
      return see(
        {
          kind: "square",
          title: "假设常染色体位点随机结合，行列各有四份等可能的配子",
          rows: slots,
          cols: slots,
          entries,
        },
        `${target} 占 ${n}/16，概率为 ${n * 6.25}%。`,
        target[0] === target[1]
          ? `${target[0]} 在行、列各占 ${left}/4。交叉的 ${left} × ${left} 格已计入全部来路，交换相同的两份不会增加新格。`
          : `行取${target[0]}、列取${target[1]}，共有 ${left} × ${right} 格。交换来源还有 ${right} × ${left} 格。两块互不重叠，概率相加。`,
      );
    },
  },

  "C17-U05/0": {
    title: "杂合子的贡献变少，a 的频率一定会下降吗？",
    axes: [range("选择前 a 的频率", 25, 75, 25, 25, "%"), range("Aa 相对适合度", 0, 100, 25, 50, "%")],
    show([start, fitness]) {
      // Sixteen units keep all three random-union weights exact on the quarter grid.
      const q = start / 25,
        p = 4 - q;
      const half = (p * q * fitness) / 100;
      const total = p * p + 2 * half + q * q;
      const carried = half + q * q;
      const next = (100 * carried) / total;
      const spread = (side: number): Piece[] => {
        const pieces: Piece[] = [["AA", p * p, 0]];
        if (side > 0) pieces.push(["Aa→A", side, 1], ["Aa→a", side, 2, true]);
        pieces.push(["aa", q * q, 3, true]);
        return pieces;
      };
      const approx = (10000 * carried) % total === 0 ? "" : "约";
      const effect =
        fitness === 100
          ? "三型权重相同。"
          : start === 50
            ? "原本 a 也占一半，所以频率不变。"
            : `这一半${start < 50 ? "高" : "低"}于原频率，减少 Aa 的权重会拉${start < 50 ? "低" : "高"} a 的频率。`;
      const shift =
        next === start
          ? `仍为 ${start}%`
          : `从 ${start}% ${next > start ? "升" : "降"}至${approx} ${fmt(next)}%`;
      return see(
        ribbon("假设随机结合，AA 和 aa 的适合度均为 1", [
          ["原来 16 份", spread(p * q)],
          ["加权后", spread(half)],
        ]),
        `平均适合度为 ${total / 16}，下一代配子中 a 的频率${shift}。`,
        `假设两性选择相同，正常分离且无其他作用。Aa 的一半贡献归 a。${effect}加框的 ${carried} 份要除以加权后的 ${total} 份。`,
      );
    },
  },
};
