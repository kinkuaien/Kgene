// Focused figures for reasoning that needs the geometry of the original
// object. Reuse the same pure models as the full-size demonstrations.
import { chromatinSpan, densityModels, type Band } from "./molecular-math.ts";
import { division } from "./chromosome-math.ts";
import { cross, dihybrid, seq, choose as combinations } from "./math.ts";
import {
  bars,
  choose,
  field,
  lineage,
  plot,
  range,
  ribbon,
  see,
  tracks,
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

export type OutcomeCell = {
  g: string;
  label: string;
  tone: number;
  selected?: boolean;
  excluded?: boolean;
  icon?: "紫花" | "白花" | "平滑" | "皱粒" | "左旋" | "右旋";
};
export type Square = { kind: "square"; title: string; rows: string[]; cols: string[]; entries: OutcomeCell[] };
export type Division = { kind: "division"; title: string; cells: string[]; replicated: boolean; all: boolean };
export type Wheel = { kind: "wheel"; title: string; symbols: string[]; origin: number; clockwise: boolean };
export type Bands = { kind: "bands"; title: string; lanes: [string, Band[]][]; focus: number };
export type Detail = Square | Division | Wheel | Bands;
function square(title: string, a: string, b: string, f: (g: string, i: number) => OutcomeCell): Square {
  if (a.length === 2)
    return {
      kind: "square",
      title,
      rows: [...a],
      cols: [...b],
      entries: cross(a, b).map(({ g }, i) => f(g, i)),
    };
  const grid = dihybrid(a, b);
  return { kind: "square", title, rows: grid.x, cols: grid.y, entries: grid.cells.flat().map(f) };
}
const classes = (g: string) => Number(g[0] === g[0].toLowerCase()) * 2 + Number(g[2] === g[2].toLowerCase());
const phaseLabels = ["复制前", "复制后", "减Ⅰ结束", "减Ⅱ结束"];
const bands = ["保守", "半保留", "分散"];
const shellLabels = ["亲代杂交", "F₁ 自交", "F₂ 中 dd 自交"];

export const detailReadings: Readings = {
  "C01-U01/1": {
    title: "亲本都开紫花，子代一定都开紫花吗？",
    axes: [choose("母本", ["AA", "Aa"], 1), choose("父本", ["AA", "Aa"], 1)],
    show([i, j]) {
      const a = i ? "Aa" : "AA",
        b = j ? "Aa" : "AA";
      const grid = square("行取母本的一份，列取父本的一份", a, b, (g) => ({
        g,
        label: g === "aa" ? "白花" : "紫花",
        tone: g === "aa" ? 5 : 0,
        icon: g === "aa" ? "白花" : "紫花",
      }));
      const n = grid.entries.filter((x) => x.g === "aa").length;
      return see(
        grid,
        `${a} × ${b} 的四个等可能组合中，${n} 格开白花。`,
        n
          ? "两方都能传出 a。随机结合时，只有 a 与 a 相遇才开白花，每个子代遇到这种组合的机会是 1/4。"
          : "至少一方只传 A。按完全显性模型，每个子代都至少得到一份 A，所以都开紫花。相同的 A 分列两格，代表不同的亲本拷贝。",
      );
    },
  },
  "C02-U03/2": {
    title: "从四格中挑出平滑种子，分母还剩几格？",
    axes: [choose("抽取范围", ["所有种子", "仅平滑", "仅皱粒"], 1), choose("在其中找", ["AA", "Aa", "aa"], 1)],
    show([subset, t]) {
      const target = ["AA", "Aa", "aa"][t];
      const grid = square("Aa 自交 · 实线格计入分母，双线格还计入分子", "Aa", "Aa", (g) => {
        const wrinkled = g === "aa";
        const excluded = subset === 1 ? wrinkled : subset === 2 ? !wrinkled : false;
        return {
          g,
          label: wrinkled ? "皱粒" : "平滑",
          icon: wrinkled ? "皱粒" : "平滑",
          tone: wrinkled ? 2 : 1,
          selected: !excluded && g === target,
          excluded,
        };
      });
      const n = grid.entries.filter((x) => !x.excluded).length,
        k = grid.entries.filter((x) => x.selected).length;
      return see(
        grid,
        `范围内有 ${n} 格，其中 ${k} 格为 ${target}，概率为 ${k}/${n}。`,
        "假定分离正常、随机结合、各型等存活且 A 完全显性。" +
          (subset === 1
            ? "平滑的三格中，Aa 可以由两种方向的配子结合产生，AA 只有一种。"
            : subset === 2
              ? "皱粒只对应 aa，挑过之后分母就只剩这一格。"
              : "四格等可能。合并 Aa 的两种来路时，分子相加，分母仍是四格。"),
      );
    },
  },
  "C02-U04/2": {
    title: "把粒色和粒形叠起来，十六格里要圈哪几格？",
    axes: [choose("粒色", ["不限", "黄", "绿"], 1), choose("粒形", ["不限", "圆", "皱"], 1)],
    show([i, j]) {
      const grid = square("YyRr 自交 · 双线框标出同时满足两项条件的组合", "YyRr", "YyRr", (g) => {
        const t = classes(g),
          label = ["黄圆", "黄皱", "绿圆", "绿皱"][t];
        const selected = (!i || i === 1 + (t >> 1)) && (!j || j === 1 + (t % 2));
        return { g, label, tone: [2, 4, 1, 3][t], selected };
      });
      const k = grid.entries.filter((x) => x.selected).length;
      return see(
        grid,
        `圈出 ${k} 格，占 ${k}/16。`,
        `两个位点独立分配、各型等存活。粒色符合的占 ${[4, 3, 1][i]}/4，粒形符合的占 ${[4, 3, 1][j]}/4。两项同时满足的概率是这两个比例的乘积。`,
      );
    },
  },
  "C03-U02/2": {
    title: "同样是 A 型和 B 型，哪种组合能出现 O 型？",
    axes: [choose("A 型亲本", ["IᴬIᴬ", "Iᴬi"], 1), choose("B 型亲本", ["IᴮIᴮ", "Iᴮi"], 1)],
    show([a, b]) {
      const rows = ["Iᴬ", a ? "i" : "Iᴬ"],
        cols = ["Iᴮ", b ? "i" : "Iᴮ"];
      const entries = rows.flatMap((x) =>
        cols.map((y) => {
          const t = 2 * Number(x === "i") + Number(y === "i");
          return {
            g: x === "i" ? y + x : x + y,
            label: ["AB", "A", "B", "O"][t] + " 型",
            tone: t,
            selected: t === 3,
          };
        }),
      );
      return see(
        { kind: "square", title: "两方各传一份 · 从组合读血型", rows, cols, entries },
        a && b ? "四格各对应一种血型。O 型占 1/4。" : "这组亲本不会产生 ii，O 型占 0/4。",
        "按课堂常见 ABO 模型，H 前体正常。Iᴬ 与 Iᴮ 同时出现时两种抗原都能显示。只有两方都能传 i，才可能得到 ii。",
      );
    },
  },
  "C03-U03/1": {
    title: "相同的十六格，为什么能读出 9∶7 和 9∶6∶1？",
    axes: [choose("表型规则", ["香豌豆", "南瓜"]), choose("标出一类", ["A_B_", "A_bb", "aaB_", "aabb"], 1)],
    show([s, focus]) {
      const grid = square("AaBb 自交 · 同色同表型，双线框标出指定基因型组", "AaBb", "AaBb", (g) => {
        const c = classes(g),
          t = s ? [0, 1, 1, 2][c] : c ? 1 : 0;
        return {
          g,
          label: (s ? ["盘形", "球形", "长形"] : ["紫花", "白花"])[t],
          tone: [0, 1, 2][t],
          selected: focus === c,
        };
      });
      return see(
        grid,
        s ? "盘形 9 格、球形 6 格、长形 1 格。" : "紫花 9 格、白花 7 格。",
        "两对基因独立分配，四组仍是 9、3、3、1 份。" +
          (s
            ? "只具备一项显性功能的两组都呈球形，共 3 + 3 = 6 份。"
            : "合成色素需要两项功能同时具备。少一项或两项都少的三组合计 3 + 3 + 1 = 7 份白花。"),
      );
    },
  },
  "C04-U02/3": {
    title: "减数分裂中，染色体数和 DNA 份数在哪一步减半？",
    axes: [choose("观察时点", phaseLabels, 2), choose("计数范围", ["每个细胞", "全部细胞"])],
    show([stage, all]) {
      const v = division(true, stage, false),
        n = all ? v.cells.length : 1;
      return see(
        {
          kind: "division",
          title: "2n = 4 · 长短代表不同同源对，颜色区分来源",
          cells: v.cells,
          replicated: v.copied,
          all: !!all,
        },
        `${phaseLabels[stage]}，${all ? "全部细胞合计" : "每个细胞"}有 ${n * v.chromosomes} 条染色体、${n * v.dna} 个核 DNA 分子。`,
        [
          "每条染色体各含一个 DNA 分子。图中只按一个二倍体细胞起算。",
          "复制使每条染色体有两条姐妹单体，着丝粒仍相连。染色体条数保持不变。",
          "同源染色体分开，每个细胞各得一长一短，两条姐妹单体仍相连。",
          "两轮之间没有再复制。姐妹单体分开后，每个细胞有两条染色体，各含一个 DNA 分子。",
        ][stage] + (stage >= 2 ? "图中忽略交换，展示一种取向。" : ""),
      );
    },
  },

  "C05-U04/1": {
    title: "把双交换型放回亲本旁边，哪一列单独变了？",
    axes: [
      choose("双交换型", ["aBC 与 Abc", "AbC 与 aBc", "ABc 与 abC"], 1),
      choose("记录列序", ["A B C", "B C A", "C A B"]),
    ],
    show([middle, start]) {
      const cols = seq(3).map((n) => (n + start) % 3),
        base = "ABC",
        mark = base[middle];
      const read = (lower: boolean, flipped: boolean) =>
        cols.map((i) => {
          const flip = i === middle && flipped;
          return (lower !== flip ? base[i].toLowerCase() : base[i]) + (flip ? "*" : "");
        });
      return see(
        tracks("同一对互补亲本 · 按只差一个版本的方式配对", [
          ["亲本甲", read(false, false)],
          ["与甲比", read(false, true)],
          ["亲本乙", read(true, false)],
          ["与乙比", read(true, true)],
        ]),
        `两次都只有第 ${cols.indexOf(middle) + 1} 列不同，${mark} 位于两端之间。`,
        `已知这两类来自双交换。按 ${base
          .split("")
          .filter((c) => c !== mark)
          .join("—" + mark + "—")} 排列，可以看到两端仍同源于一个亲本。改变记录列序只会移动差异所在的列。`,
      );
    },
  },
  "C06-U04/0": {
    title: "把一段翻转后，着丝粒在倒位区里吗？",
    axes: [choose("翻转区段", ["EF", "BC●DE", "C●D"], 1)],
    show([i]) {
      const region = ["EF", "BC●DE", "C●D"][i],
        before = "ABC●DEFG",
        after = before.replace(region, [...region].reverse().join(""));
      const parts = (s: string): Piece[] =>
        [...s].map((x) => [
          x,
          x === "●" ? 0.7 : 1,
          x === "●" ? 2 : region.includes(x) ? 0 : 5,
          region.includes(x),
        ]);
      return see(
        ribbon("圆点是着丝粒，描边圈出翻转范围", [
          ["原顺序", parts(before)],
          ["翻转后", parts(after)],
        ]),
        region.includes("●") ? "翻转区段跨过着丝粒，属于臂间倒位。" : "着丝粒在翻转范围以外，属于臂内倒位。",
        `先找两端断点，再倒读其中的 ${region}。${i ? "即使圆点在纸上的列号没有变化，只要它在翻转区内，就要把它和两侧的字母一起倒读。" : "E、F 都在右臂，只有它们的次序互换。"}`,
      );
    },
  },
  "C07-U04/0": {
    title: "起点和方向换了，环上的相邻关系变了吗？",
    axes: [choose("从哪一点读", ["A", "B", "C", "D", "E", "F"]), choose("方向", ["顺时针", "逆时针"])],
    show([origin, reverse]) {
      const symbols = [..."ABCDEF"];
      const order = seq(6).map((i) => symbols[(origin + (reverse ? -1 : 1) * i + 6) % 6]);
      return see(
        { kind: "wheel", title: "六个等距标记 · 沿圆周读一圈", symbols, origin, clockwise: !reverse },
        "这一圈依次读作 " + order.join(" → ") + "。",
        `首尾也相邻。${order[0]} 的两个邻居仍然是 ${order[1]} 和 ${order[5]}。两份记录即使第一列不同，经过循环移位或反向后也可能是同一张环图。`,
      );
    },
  },
  "C08-U05/3": {
    title: "数了几颗核心，就有几段连接 DNA 吗？",
    axes: [range("完整核心", 1, 5, 1, 3, "个"), choose("截取终点", ["最后一个核心末端", "再含一段连接区"])],
    show([n, tail]) {
      const gap = 45,
        size = 147;
      const links = n - 1 + tail,
        span = chromatinSpan(n, gap).bp + gap * tail;
      const pieces: Piece[] = [];
      for (let i = 0; i < n; i++) {
        pieces.push(["核" + (i + 1), size, 0]);
        if (i < links) pieces.push(["连", gap, 1, i === n - 1]);
      }
      return see(
        ribbon("假设核心区各 147 bp、连接区各 45 bp", [
          ["按截取范围", pieces],
          [
            "按整周期",
            seq(n).flatMap((_, i): Piece[] => [
              ["核" + (i + 1), size, 0],
              ["连", gap, 1],
            ]),
          ],
        ]),
        `${n} 个核心、${links} 段连接 DNA，合计 ${span} bp。`,
        `从首个核心起点算，${n} × 147 + ${links} × 45 = ${span}。${tail ? "此时边界恰好覆盖完整重复单位。" : "最末一个核心之后没有计入连接段，直接乘平均重复长度会多算 45 bp。"}`,
      );
    },
  },
  "C09-U01/2": {
    title: "第一代都在中间，第二代怎样分清两种模型？",
    axes: [range("观察代次", 0, 4, 1, 2, "代"), choose("与半保留比较", ["保守模型", "分散模型"], 1)],
    show([n, s]) {
      const v = densityModels(n);
      const other = s ? 2 : 0;
      return see(
        {
          kind: "bands",
          title: "理想密度分布 · 轻端在上，重端在下",
          lanes: [
            [bands[1], v.lanes[1]],
            [bands[other], v.lanes[other]],
          ],
          focus: n,
        },
        !n
          ? "起点相同，两种假说都只有一条重带。"
          : n === 1
            ? s
              ? "第一代都只有中间带，仅凭这代分不出来。"
              : "出现一条中间带，已经不符合保守模型的两条带。"
            : `半保留模型的中间带仍在原处，占 ${200 / v.total}%。${s ? "分散模型只剩一条更靠近轻端的带。" : "保守模型会保留完全重的分子。"}`,
        !n
          ? "此处每条双链的两股都重。向后调一代，比较相同起点下的预测。"
          : `在这个理想模型中，第 ${n} 代有 ${v.total} 个等长双链分子。半保留复制时两条原始重链各在一个分子中，其余 ${v.light} 个分子全轻。带的位置表示密度，标出的百分数表示分子份额。`,
      );
    },
  },
  "C10-U06/2": {
    title: "中间的版本变了，远端标记也一定互换吗？",
    axes: [choose("远端配对", ["保持", "互换"]), choose("中间记录", ["原样", "两行均为 Y"], 1)],
    show([swap, convert]) {
      return see(
        tracks("比较前后两端的搭配 · 中间一列单独读", [
          ["原甲", ["A", "Y", "B"]],
          ["原乙", ["a", "y", "b"]],
          ["产物甲", ["A*", "Y", swap ? "b*" : "B*"]],
          ["产物乙", ["a*", convert ? "Y" : "y", swap ? "B*" : "b*"]],
        ]),
        swap ? "两端变成 A–b 与 a–B，显示侧翼交换。" : "两端仍是 A–B 和 a–b，没有看到侧翼交换。",
        (convert ? "中间的 y 变成 Y，与局部基因转换相符。" : "中间标记仍各有一份。") +
          "这里只比较两个产物的标记记录，不能单靠中间一列判定两侧是否交换。",
      );
    },
  },
  "C11-U09/2": {
    title: "两粒种子都带一份正常版本，为什么结果会不同？",
    axes: [choose("母源拷贝", ["正常", "失功能"]), choose("父源拷贝", ["正常", "失功能"], 1)],
    show([m, f]) {
      const copies = 2 - m - f;
      return see(
        tracks("简化的亲本印记模型 · 只看关键发育阶段", [
          ["卵传来", [m ? "mea" : "MEA", "表达*", m ? "无正常功能" : "有正常功能"]],
          ["精子传来", [f ? "mea" : "MEA", "沉默", "无贡献"]],
        ]),
        `共有 ${copies} 份正常版本。此时${m ? "没有" : "有"}正常母源功能。`,
        "这里假定关键阶段只有母源拷贝表达。交换两份拷贝的来源，拷贝总数不变，能在这个阶段起作用的版本却可能不同。此规则只用于题设位点和时段。",
      );
    },
  },
  "C12-U04/1": {
    title: "同样八个有色格，能断定有几次独立恢复吗？",
    axes: [
      choose("分支来源", ["一条早期分支", "两条较晚分支", "四条更晚分支"]),
      choose("显示方式", ["只看颜色", "区分分支"], 1),
    ],
    show([step, show]) {
      const count = 2 ** step;
      const rows = seq(4).map((_, i): [string, number[]] => [
        "第 " + (i + 1) + " 行",
        seq(6).map((j) => (j < 2 || j > 3 ? 0 : show ? 1 + Math.floor((i * count) / 4) : 1)),
      ]);
      return see(
        field(
          "假设各格等大，后代留在相邻位置",
          show ? ["无色", ...seq(count).map((i) => "分支" + (i + 1))] : ["无色", "有色"],
          rows,
        ),
        `有色区都连成一片。这里假设来自 ${count} 条分支，每条贡献 ${8 / count} 格。`,
        "一个较早恢复的祖细胞可以有更多后代。几条较晚恢复的分支也可能相邻而连片。切换显示方式，比较看得见的颜色和假定的分支来源。",
      );
    },
  },

  "C13-U02/1": {
    title: "同属两个物种的拷贝，一定是直系同源吗？",
    axes: [
      choose("先发生", ["复制", "物种分化"]),
      choose("比较对象", ["甲₁ 与乙₁", "甲₂ 与乙₁", "甲₁ 与甲₂"], 1),
    ],
    show([first, pair]) {
      const samples = [
        ["甲₁", "乙₁"],
        ["甲₂", "乙₁"],
        ["甲₁", "甲₂"],
      ][pair];
      const ortholog = first ? pair !== 2 : pair === 0;
      const nodes: Limb[] = first
        ? [
            ["分化", -1, 5],
            ["复制", 0, 2],
            ["甲₁", 1, 0],
            ["甲₂", 1, 0],
            ["乙₁", 0, 1],
          ]
        : [
            ["复制", -1, 2],
            ["分化 1", 0, 5],
            ["甲₁", 1, 0],
            ["乙₁", 1, 1],
            ["分化 2", 0, 5],
            ["甲₂", 4, 0],
            ["乙₂", 4, 1],
          ];
      for (const node of nodes) node[3] = samples.includes(node[0]);
      return see(
        lineage("甲、乙是两个物种，下标区分拷贝", nodes),
        samples.join(" 与 ") +
          " 的最近共同分叉是" +
          (ortholog ? "物种分化，属于直系同源。" : "基因复制，属于旁系同源。"),
        first
          ? "物种分开后，只有甲支又发生一次复制。因此乙₁ 分别与甲₁、甲₂ 构成一对多的直系同源关系。"
          : "两份拷贝在物种分化前已经出现。比较跨越早期复制节点的两份拷贝，物种名称不同也可能是旁系同源。",
      );
    },
  },
  "C14-U01/1": {
    title: "每多一个独立位点，F₂ 会多出几个性状等级？",
    axes: [range("独立位点", 1, 4, 1, 2, "个")],
    show([n]) {
      const copies = 2 * n,
        total = 2 ** copies,
        middle = combinations(copies, n);
      return see(
        bars(
          "每类按增效拷贝数分组 · 等可能组合数",
          "份",
          seq(copies + 1).map((k) => [k + " 份增效", combinations(copies, k)]),
          [n],
        ),
        `共有 ${copies + 1} 个等级。中间一档占 ${middle}/${total}，两端各占 1/${total}。`,
        "两纯系在各位点都不同，F₁ 各位点杂合。假设每份增效相等、没有环境影响。F₁ 自交后每个位点能多给零至两份增效拷贝，所以每多一个位点就多两个等级。",
      );
    },
  },
  "C15-U07/2": {
    title: "换谁产卵，壳口方向从哪一代开始不同？",
    axes: [choose("亲代产卵者", ["DD", "dd"], 1), choose("观察来源", shellLabels)],
    show([m, stage]) {
      const egg = stage === 0 ? (m ? "dd" : "DD") : stage === 1 ? "Dd" : "dd",
        sperm = stage === 0 ? (m ? "DD" : "dd") : egg;
      const label = egg === "dd" ? "左旋" : "右旋";
      const grid = square(["F₁", "F₂", "所选一窝 F₃"][stage] + " · 行代表卵，列代表精子", egg, sperm, (g) => ({
        g,
        label,
        tone: label === "左旋" ? 0 : 1,
        icon: label,
      }));
      return see(
        grid,
        `产卵者为 ${egg}，这一窝子代都是${label}。`,
        [
          "两组亲代杂交得到的 F₁ 全是 Dd。早期旋向由产卵者的核基因型决定，亲代角色互换会改变 F₁ 的旋向。",
          "两组 F₁ 的核基因型同为 Dd。它们自交时 F₂ 有三种核基因型，但都右旋。",
          "这里只挑出一只 dd 的 F₂ 产卵。它自己右旋，子代却全左旋。换成 DD 或 Dd 的 F₂ 产卵，后代就全右旋。",
        ][stage],
      );
    },
  },
  "C16-U03/2": {
    title: "门槛提高，表达域的后界会往哪边走？",
    axes: [range("启动阈值", 10, 90, 10, 40, "单位")],
    show([threshold]) {
      const end = 100 - threshold;
      return see(
        plot(
          "假设信号从前端 100 直线降至后端 0",
          seq(11).map((i) => i * 10 + "%"),
          [["信号", seq(11).map((i) => 100 - i * 10)]],
          end / 10,
          "",
          threshold,
        ),
        `从前端起，直到全轴的 ${end}% 处，信号都达到阈值。`,
        `位置每后移全轴的 10%，信号降低 10。图中刚好等于 ${threshold} 的位置也计入表达域。靶基因所需的信号越强，边界就越靠前。`,
      );
    },
  },
  "C17-U02/3": {
    title: "都看见 16 个隐性个体，a 的频率一定是 0.4 吗？",
    axes: [
      choose("100 个个体的组成", ["符合平衡比例", "杂合较少", "杂合较多"]),
      choose("记录方式", ["按基因型", "只记外观"]),
    ],
    show([mode, mask]) {
      const het = [48, 24, 64][mode],
        freq = (het + 32) / 2;
      const rows = seq(10).map((_, i): [string, number[]] => [
        i * 10 + 1 + "–" + (i * 10 + 10),
        seq(10).map((j) => (i * 10 + j < 16 ? 0 : mask ? 1 : i * 10 + j < 16 + het ? 1 : 2)),
      ]);
      return see(
        field("按基因型排放的一百格，每格一个个体", mask ? ["隐性", "显性"] : ["aa", "Aa", "AA"], rows),
        mask
          ? "只能看到 16 个隐性、84 个显性个体。"
          : `a 有 2 × 16 + ${het} = ${32 + het} 份，频率为 ${freq}%。`,
        "单基因、完全显性且外显完全时，隐性外观对应 aa。" +
          (mask
            ? "切回基因型看 84 个显性个体中有多少个 Aa。仅凭外观无法直接区分 Aa 和 AA。"
            : "仅在平衡模型下才可用 √0.16 估计 a 的频率。三组的 aa 数完全相同，杂合数却不同。"),
      );
    },
  },
  "C17-U08/0": {
    title: "旋转一个分叉，离四足动物最近的支系会变吗？",
    axes: [choose("外层分叉", ["原位", "旋转"]), choose("内层分叉", ["原位", "旋转"])],
    show([outer, inner]) {
      const nodes: Limb[] = [["共同祖先", -1, 5]];
      if (!outer) nodes.push(["腔棘鱼", 0, 2]);
      const parent = nodes.length;
      nodes.push(["较近祖先", 0, 0, true]);
      for (const tip of inner ? ["四足动物", "肺鱼"] : ["肺鱼", "四足动物"])
        nodes.push([tip, parent, tip === "肺鱼" ? 1 : 3, true]);
      if (outer) nodes.push(["腔棘鱼", 0, 2]);
      return see(
        lineage("只比较分叉关系，枝长不表示时间", nodes),
        "肺鱼和四足动物仍共享图中较近的祖先。",
        "分别从两个叶端沿分支往回走，先相遇的节点决定亲缘关系。换一下分支的上下位置，腔棘鱼可以排在四足动物旁边，分叉的先后并没有改变。",
      );
    },
  },
};
