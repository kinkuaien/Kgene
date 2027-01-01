import { fmt, percent, seq } from "./math.ts";
import { normalDensity, normalTail, twinIndex } from "./quantitative-math.ts";
import { bars, choose, dots, field, plot, range, ribbon, see, type Piece, type Readings } from "./read-kit.ts";

// Keep a common centre and scale even when comparing two pinned samples.
function aroundMean(distance: number): Piece[] {
  return [
    ["", 6 - distance, 6],
    ["−" + fmt(distance), distance, 0],
    ["+" + fmt(distance), distance, 1],
    ["", 6 - distance, 6],
  ];
}

export const traitsFormulas: Readings = {
  "C14-U02/1": {
    title: "样本增大，标准差和标准误都会变小吗？",
    axes: [
      choose("独立样本量", ["3 株", "5 株", "9 株", "17 株"], 2),
      range("两侧各偏离均值", 2, 5, 1, 3, "克"),
    ],
    show([size, d]) {
      const m = 2 ** (size + 1) + 1;
      const ss = (m - 1) * d ** 2;
      const se = d / Math.sqrt(m);
      return see(
        ribbon("以 10 克为中心，两侧各量一个标准差或标准误", [
          ["个体 s", aroundMean(d)],
          ["均值 SE", aroundMean(se)],
        ]),
        `样本标准差为 ${d} 克，均值的标准误为 ${d}/√${m} ${Number.isInteger(se) ? "=" : "≈"} ${fmt(se)} 克`,
        `假设独立同分布，每株一果。10 克有 1 个，${10 - d} 克和 ${10 + d} 克各 ${(m - 1) / 2} 个。样本方差为 ${ss} ÷ ${m - 1} = ${d ** 2} 平方克。只增加株数时，图中 s 不变，SE 变小。`,
      );
    },
  },
  "C14-U03/2": {
    title: "遗传方差不变，狭义遗传率会变吗？",
    axes: [
      range("加性方差", 0, 4, 2, 2, "份"),
      choose("其余遗传方差", ["全为显性", "两者各半", "全为上位性"], 1),
    ],
    show([a, split]) {
      const dominant = ((6 - a) * (2 - split)) / 2;
      const row = seq(10).map((i) => (i < a ? 0 : i < a + dominant ? 1 : i < 6 ? 2 : 3));
      const focus: [number, number][] = [
        ...seq(6).map((i): [number, number] => [0, i]),
        ...seq(a).map((i): [number, number] => [1, i]),
      ];
      return see(
        field(
          "表型方差分成十等份，圈出计入分子的格子",
          ["加性", "显性", "上位性", "环境"],
          [
            ["广义 H²", row],
            ["狭义 h²", [...row]],
          ],
          focus,
        ),
        `H² = 60%，h² = ${a * 10}%，相差 ${(6 - a) * 10} 个百分点`,
        `假设各分量正交，忽略基因型与环境互作。显性占 ${dominant} 份，上位性占 ${6 - a - dominant} 份，都只计入广义的分子。${a ? "狭义只计加性部分。" : "没有加性方差，第二行没有圈出的格子。"}`,
      );
    },
  },
  "C14-U03/3": {
    title: "入选均值偏高或偏低，子代均值会移动多少？",
    axes: [range("入选亲本均值", 22, 38, 2, 24, "克"), range("狭义遗传率", 0, 100, 25, 50, "%")],
    show([parent, h]) {
      const at = (parent - 22) / 2;
      const selection = seq(9).map((i) => 2 * i - 8);
      const response = selection.map((s) => (h ? (h * s) / 100 : 0));
      const r = response[at];
      const direction = r === 0 ? "不变" : r > 0 ? `升高 ${r} 克` : `降低 ${-r} 克`;
      const reason = !selection[at]
        ? "亲本均值恰好等于原均值，选择差为零。"
        : !h
          ? "加性方差为零，模型预测没有响应。"
          : h === 100
            ? "两条线重合，模型预测响应等于选择差。"
            : "响应与选择差同向，子代均值落在原均值与入选均值之间。";
      return see(
        plot(
          "假想果重，横轴为入选均值，虚线标出响应",
          selection.map((s) => s + 30 + "克"),
          [
            ["选择差 S", selection],
            ["响应 R", response],
          ],
          at,
          "克",
          r,
        ),
        `预计子代均值为 ${30 + r} 克，较原群体${direction}`,
        `假设世代环境可比，亲子关系近似线性。原均值为 30 克，选择差为 ${selection[at]} 克，取其中的 ${h}% 得到响应。${reason}`,
      );
    },
  },
  "C14-U04/0": {
    title: "给出右尾面积，怎样反查阈值的位置？",
    axes: [range("阈值离差 X", -3, 3, 1, 1, "个标准差")],
    show([x]) {
      const z = seq(13).map((i) => (i - 6) / 2);
      const at = 2 * x + 6;
      const right = z.map((t) => +(100 * normalTail(t)).toFixed(3));
      const left = right.slice().reverse();
      const side = x === 0 ? "恰在均值处" : `在均值${x > 0 ? "右" : "左"}侧 ${Math.abs(x)} 个标准差处`;
      return see(
        plot(
          "标准正态曲线两侧的面积随界点 X 怎样变化",
          z.map(String),
          [
            ["左侧 Φ", left],
            ["右尾 q", right],
          ],
          at,
          "%",
          right[at],
        ),
        `右尾约占 ${right[at]}%，阈值${side}`,
        `假设显斑倾向服从标准正态分布。左侧约占 ${left[at]}%，与右尾合计 100%。从虚线和右尾曲线的交点向下读，横坐标就是 Φ⁻¹(1−q)。`,
      );
    },
  },
  "C14-U04/1": {
    title: "计算回归系数，分母要量到阈值还是阈上均值？",
    axes: [
      choose("总体阈值离差 Xɡ", ["1", "1.5", "2", "2.5"], 1),
      choose("亲属均值右移", ["0", "0.2", "0.4", "0.6"], 2),
    ],
    show([cut, move]) {
      const x = 1 + cut / 2,
        shift = move / 5;
      const q = normalTail(x);
      const a = normalDensity(x) / q;
      const relative = x - shift;
      return see(
        ribbon("假想显斑倾向，从总体均值起量（标准差）", [
          [
            "总体",
            [
              [`至阈 ${x}`, x, 0],
              [`超出 ${fmt(a - x, 3)}`, a - x, 2, true],
            ],
          ],
          [
            "亲属",
            [
              [`右移 ${shift}`, shift, 1, true],
              [`至阈 ${fmt(relative, 1)}`, relative, 0],
            ],
          ],
        ]),
        `阈上平均离差 aɡ ≈ ${fmt(a, 3)}，回归系数 b ${shift ? "≈" : "="} ${fmt(shift / a, 3)}`,
        `假设两组正态、等方差且共用阈值。两段“至阈”相差 ${shift}，即亲属均值位移。用它除以总体右尾的平均离差 φ(${x})/qɡ，得到 b。`,
      );
    },
  },
  "C14-U05/1": {
    title: "同现率差一样大，Holzinger 指数也一样吗？",
    axes: [range("乙组异卵同现率", 40, 80, 10, 60, "%"), range("同卵减异卵", 0, 20, 10, 20, "个百分点")],
    show([base, gain]) {
      const first = 20;
      const counts = (d: number) => [d / 10, gain / 10, (100 - d - gain) / 10];
      const score = (d: number) => {
        const index = twinIndex((d + gain) / 100, d / 100);
        return index === null
          ? "无定义"
          : ((10000 * gain) % (100 - d) === 0 ? "为 " : "约为 ") + percent(index, 2);
      };
      return see(
        dots(
          "两份假想双生子资料，每点代表 10 个百分点",
          ["异卵同现", "两率之差", "同卵未同现"],
          [
            ["甲组", counts(first)],
            ["乙组", counts(base)],
          ],
        ),
        `甲组指数${score(first)}，乙组${score(base)}`,
        `假设按对入组，每对至少一人有星斑。异卵同现率分别为 20% 和 ${base}%，到完全一致还差 80 和 ${100 - base} 个百分点。${gain ? "同样的增量在乙组占的份额更大。" : "同卵与异卵同现率相等，两组分子都为零。"}`,
      );
    },
  },
  "C14-U05/2": {
    title: "群体频率变为四倍，平方根估计也会变为四倍吗？",
    axes: [range("乙群体每万株显斑数", 10, 100, 5, 40, "株")],
    show([n]) {
      const q = n / 10000;
      const multiple = n / 10;
      const estimated = (v: number) => +(100 * Math.sqrt(v)).toFixed(2);
      return see(
        bars(
          "假想多因子星斑，比较两群体及一级亲属",
          "%",
          [
            ["甲群体", 0.1],
            ["甲亲属估计", estimated(0.001)],
            ["乙群体", n / 100],
            ["乙亲属估计", estimated(q)],
          ],
          [1, 3],
        ),
        `乙的群体频率为甲的 ${multiple} 倍，亲属粗估值约为甲的 ${fmt(Math.sqrt(multiple))} 倍`,
        `假设家系聚集明显，遗传率约为 75%，群体频率在 0.1% 至 1% 内。按 Edwards 近似，先把乙的 ${n / 100}% 写成 ${q} 再开平方，两组的频率比也随之开平方。`,
      );
    },
  },
  "C14-U07/2": {
    title: "做多次检验，校正线要升高多少？",
    axes: [
      choose("总错误率上限 α", ["0.1", "0.05", "0.01"], 1),
      choose("检验总数 m", ["1", "10", "50", "100"], 2),
    ],
    show([level, size]) {
      const alpha = [0.1, 0.05, 0.01][level],
        m = [1, 10, 50, 100][size];
      const base = -Math.log10(alpha),
        extra = Math.log10(m);
      const cutoff = alpha / m;
      const comparison = cutoff === 0.001 ? "恰好达到" : cutoff > 0.001 ? "超过" : "低于";
      return see(
        ribbon("条带长度表示负对数高度 −log₁₀(P)", [
          [
            "校正线",
            [
              [`原高 ${fmt(base, 3)}`, base, 0],
              [`增加 ${fmt(extra, 3)}`, extra, 1, true],
            ],
          ],
          ["标记", [["高度 3", 3, 2]]],
        ]),
        `单次阈值为 ${fmt(cutoff, 5)}，标记高度${comparison}校正线`,
        `假想标记 P = 0.001，高度为 3。Bonferroni 法将 α 除以 ${m}，在负对数轴上相当于加上 log₁₀(${m})。校正线高约 ${fmt(base + extra, 3)}，等高也算达到标准。`,
      );
    },
  },
};
