import { binomial, fmt, seq, sum } from "./math.ts";
import {
  bars,
  choose,
  dots,
  field,
  lineage,
  plot,
  range,
  ribbon,
  see,
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

const samples = [80, 100, 160];
const flyPairs = [
  ["XO", "XY"],
  ["XY", "XX"],
  ["XY", "XXY"],
  ["XX", "XXY"],
];

export const chromFormulas: Readings = {
  "C04-U01/0": {
    title: "aabb 的期望数能保证每批至少有一株吗？",
    axes: [range("每批子代", 8, 48, 8, 16, "株")],
    show([n]) {
      const distribution = binomial(n, 1 / 16);
      const chances = [...distribution.slice(0, 5), sum(distribution.slice(5))].map((p) =>
        Number(fmt(p * 100)),
      );
      return see(
        bars(
          "AaBb 自交，每批 aabb 株数的概率分布",
          "%",
          chances.map((chance, i) => [i === 5 ? "至少 5 株" : i + " 株", chance]),
          [0],
        ),
        `每批期望 ${n / 16} 株 aabb，一株也没有的概率约为 ${chances[0]}%。`,
        `假设两位点独立分配，aa 和 bb 各占 1/4，同时出现的概率为 1/16。若子代相互独立，${n} 株都没出现的概率是 ${n} 个 15/16 相乘。`,
      );
    },
  },
  "C04-U04/1": {
    title: "果蝇的性指数要把 X 和 Y 一起数吗？",
    axes: [
      choose(
        "对照核型",
        flyPairs.map((xs) => xs.join("、")),
        2,
      ),
    ],
    show([pair]) {
      const [a, b] = flyPairs[pair];
      const count = (type: string) => [...type].filter((s) => s === "X").length;
      const describe = (type: string) =>
        type + " 的指数为 " + count(type) / 2 + "（" + (count(type) === 1 ? "雄" : "雌") + "）";
      const row = (label: string): [string, Piece[]] => {
        const copies = [...label].filter((s) => s !== "O");
        return [
          label + "　" + count(label) + "/2",
          copies.map((s): Piece => [s, 1, s === "X" ? 0 : 5, s === "X"]),
        ];
      };
      return see(
        ribbon("两套常染色体作分母，圈出分子的每条 X", [
          [
            "常染色体",
            [
              ["一套", 1, 1],
              ["一套", 1, 1],
            ],
          ],
          row(a),
          row(b),
        ]),
        describe(a) + "，" + describe(b) + "。",
        "经典果蝇模型只用 X 条数除以常染色体套数。" +
          [
            "XO 的 O 表示缺少另一条性染色体。缺少 Y 不改变雄性表型，却使 XO 雄蝇不育。",
            "XY 只有一条 X，XX 有两条。若把 Y 也算入分子，就会把雄蝇和雌蝇混在一起。",
            "两行都有 Y，多一条 X 才使比值加倍。Y 不决定这里的雌雄。",
            "两行都有两条 X。增加一条 Y，分子和分母都不变。",
          ][pair],
      );
    },
  },
  "C04-U05/1": {
    title: "只看雄蝇，白眼雄蝇的占比为什么变了？",
    axes: [range("16 只中有雄蝇", 2, 14, 2, 8, "只"), choose("从哪里抽一只", ["全组", "仅雄蝇"])],
    show([males, only]) {
      const white = males / 2,
        females = 16 - males;
      const base = only ? males : 16;
      const nodes: Limb[] = only
        ? [["雄 " + males, -1]]
        : [
            ["全组 16", -1],
            ["雄 " + males, 0, 0],
          ];
      const parent = nodes.length - 1;
      nodes.push(["白眼 " + white, parent, 1, true], ["红眼 " + (males - white), parent, 2]);
      if (!only) {
        const branch = nodes.length;
        nodes.push(["雌 " + females, 0, 3], ["红眼 " + females, branch, 2]);
      }
      return see(
        lineage("假想果蝇记录，数字表示各分支的只数", nodes),
        `抽中白眼雄蝇的概率为 ${white}/${base} ＝ ${(white * 100) / base}%。`,
        "白眼伴 X 隐性。假设这组记录中雌蝇全红眼，雄蝇有一半白眼。等概率抽一只，" +
          (only
            ? `已限定雄蝇，直接用 ${males} 只作分母，不再乘雄蝇比例。`
            : `先落在雄蝇分支，再落在白眼分支，概率为 ${males}/16 × 1/2。`),
      );
    },
  },
  "C04-U06/0": {
    title: "同样有六条 X，分在几个核里会影响小体总数吗？",
    axes: [choose("各核的 X 条数", ["3＋3", "2＋2＋2", "3＋2＋1", "六核各 1"], 1)],
    show([mode]) {
      const nuclei = [
        [3, 3],
        [2, 2, 2],
        [3, 2, 1],
        [1, 1, 1, 1, 1, 1],
      ][mode];
      const count = nuclei.length;
      return see(
        dots(
          "假想间期核，每个符号代表一条 X",
          ["主要活跃", "巴氏小体"],
          nuclei.map((x, i) => ["核 " + (i + 1), [1, x - 1]]),
        ),
        `${count} 个核共保留 ${count} 条主要活跃的 X，预计有 ${6 - count} 个巴氏小体。`,
        `假定每核有两套常染色体，小体都能辨清。每核各留一条活跃 X，所以合计是 6 − ${count}。${mode === 3 ? "每核都只有一条 X，没有多余的 X 凝缩。" : "把六条 X 合起来只减一次，会少扣其他核的活跃 X。"}`,
      );
    },
  },

  "C05-U01/2": {
    title: "重组配子增多，带 A 的配子也会增多吗？",
    axes: [range("重组率 r", 0, 50, 5, 20, "%"), choose("分行依据", ["亲本或重组", "A 或 a"], 1)],
    show([r, byAllele]) {
      // 每两点占 5%，互惠两类各分一点。
      const q = r / 5,
        p = 20 - q;
      return see(
        dots(
          "AB/ab 的配子概率，40 点代表 100%",
          ["AB", "ab", "Ab", "aB"],
          byAllele
            ? [
                ["带 A", [p, 0, q, 0]],
                ["带 a", [0, p, 0, q]],
              ]
            : [
                ["亲本型", [p, p, 0, 0]],
                ["重组型", [0, 0, q, q]],
              ],
        ),
        `亲本型每种占 ${(100 - r) / 2}%，重组型每种占 ${r / 2}%。带 A 的仍占一半。`,
        "假设正常分离、互惠配子等频。" +
          (byAllele
            ? `带 A 的有 AB 和 Ab 两种，合计 ${p} ＋ ${q} ＝ 20 点。AB 少几份，Ab 就多几份。`
            : `亲本型 ${2 * p} 点和重组型 ${2 * q} 点各由两种配子平分。每对中都只有一种带 A。`),
      );
    },
  },
  "C05-U03/1": {
    title: "只把较少的重组型乘二，图距会少算多少？",
    axes: [
      choose(
        "测交后代",
        samples.map((n) => n + " 个"),
        1,
      ),
      range("第一类重组", 0, 12, 1, 4, "个"),
    ],
    show([sample, a]) {
      const n = samples[sample],
        b = 12 - a,
        p = (n - 12) / 2;
      const first = seq(13);
      const full = 1200 / n;
      const shortcut = first.map((i) => (200 * Math.min(i, 12 - i)) / n);
      const loss = full - shortcut[a];
      return see(
        plot(
          "横轴列出两类重组数，纵轴为重组百分数",
          first.map((i) => i + "＋" + (12 - i)),
          [
            ["实际合计", first.map(() => full)],
            ["较少类翻倍", shortcut],
          ],
          a,
          "%",
        ),
        `短区间图距约 ${full} cM。${loss ? "用较少类翻倍会少算 " + loss + " cM。" : "两类各 6 个，翻倍恰好算对。"}`,
        `假设亲本型各 ${p} 个，测交各类同等可见。两类重组实得 ${a} ＋ ${b} ＝ 12 个，分母为 ${n}。互惠类机会相等，样本数也可能不同。`,
      );
    },
  },
  "C05-U04/3": {
    title: "同一批双交后代，为什么算图距时要数两次？",
    axes: [range("仅左区重组", 4, 8, 2, 6, "个"), range("两区都重组", 0, 3, 1, 2, "个")],
    show([left, d]) {
      const right = 6,
        p = 50 - left - right - d;
      const l: Piece = ["左单 " + left, left, 0],
        r: Piece = ["右单 " + right, right, 1];
      const both: Piece[] = d ? [["双交 " + d, d, 4, true]] : [];
      const a = left + d,
        b = right + d;
      return see(
        ribbon("假想测交共 50 个，按列对齐同一组后代", [
          ["全部", [l, ...both, r, ["亲本 " + p, p, 5]]],
          ["左区", [l, ...both, ["", right + p, 6]]],
          ["右区", [["", left, 6], ...both, r, ["", p, 6]]],
        ]),
        `左区重组 ${a}/50，右区 ${b}/50，两段合计约 ${2 * (a + b)} cM。`,
        "假设各类均可判读，忽略更高次交换。" +
          (d
            ? `双交的 ${d} 个后代在总数里只算一次，左右两段却各有一次来源切换，合计贡献 ${2 * d} 次重组。`
            : "没有双交，两行实色区段不重叠。每个单交后代只给一段贡献一次重组。"),
      );
    },
  },
  "C05-U05/0": {
    title: "两区独立时，为什么把两个重组率相乘？",
    axes: [range("左区重组率", 0, 40, 20, 20, "%"), range("右区重组率", 10, 40, 10, 30, "%")],
    show([left, right]) {
      const rows = left / 20,
        cols = right / 10;
      const focus: [number, number][] = [];
      const grid: [string, number[]][] = seq(5).map((i) => [
        "第 " + (i + 1) + " 行",
        seq(10).map((j) => {
          if (i < rows && j < cols) focus.push([i, j]);
          return Number(i < rows) + 2 * Number(j < cols);
        }),
      ]);
      const overlap = rows * cols;
      return see(
        field("独立模型的 50 个等可能格，每格占 2%", ["均无", "仅左", "仅右", "双交"], grid, focus),
        `双交占 ${overlap}/50 ＝ ${overlap * 2}%。按这个模型，25 个后代中预计双交 ${overlap / 2} 个。`,
        `${rows ? "前 " + rows + " 行表示左区重组。" : "左区没有重组，不能出现双交。"}独立时，每行的前 ${cols} 列都表示右区重组。${rows ? "圈出的交叠部分占 " + left + "% × " + right + "%。" : "两区没有交叠。"}`,
      );
    },
  },
  "C05-U05/1": {
    title: "实测双交数相同，干涉怎么会从负变正？",
    axes: [range("实测双交", 3, 8, 1, 6, "个"), range("可判读后代", 50, 250, 25, 150, "个")],
    show([d, n]) {
      const totals = seq(9).map((i) => 50 + 25 * i);
      const c = totals.map((total) => (d * 25) / total),
        i = totals.map((total) => (total - d * 25) / total);
      const at = (n - 50) / 25,
        expected = n / 25;
      const sign = (1000 * d) % expected ? "≈" : "＝";
      return see(
        plot(
          "横轴为后代总数，两区重组率各为 20%",
          totals.map((t) => t + " 个"),
          [
            ["并发系数 C", c],
            ["干涉 I", i],
          ],
          at,
          "",
          1,
        ),
        `独立期望 ${expected} 个，C ${sign} ${fmt(c[at], 3)}，I ${sign} ${fmt(i[at], 3)}。`,
        `假设两区各有五分之一的后代重组，独立期望为 ${n} ÷ 25。实测 ${d} 个，C ＝ ${d} ÷ ${expected}。${d === expected ? "实测等于期望，干涉为零。" : d > expected ? "C 大于 1，所以 1 − C 为负。" : "C 小于 1，所以 1 − C 为正。"}`,
      );
    },
  },
};
