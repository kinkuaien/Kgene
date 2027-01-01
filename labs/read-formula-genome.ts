import { choose, dots, field, plot, range, ribbon, see, type Piece, type Readings } from "./read-kit.ts";

export const genomeFormulas: Readings = {
  "C09-U04/0": {
    title: "每组多写一位，写法为什么会成倍增加？",
    axes: [range("每位可选符号", 2, 4, 1, 4, "种"), choose("每组长度", ["两位", "三位"], 1)],
    show([n, third]) {
      const symbols = ["甲", "乙", "丙", "丁"].slice(0, n);
      const total = n ** (2 + third);
      const room = total < 20 ? `要区分 20 种含义还差 ${20 - total} 种` : "足以区分 20 种含义";
      return see(
        dots(
          "每位独立选择，符号可重复。每点代表一种写法",
          symbols.map((s) => "第二位" + s),
          symbols.map((s): [string, number[]] => ["首位" + s, symbols.map(() => (third ? n : 1))]),
        ),
        `${n}${third ? "³" : "²"} = ${total} 种，${room}。`,
        third
          ? `点图例固定第二位。每行的 ${n} 个亮点代表第三位的 ${n} 种选择。即使写法够用，实际怎样分组仍需证据。`
          : `每行固定首位，点图例再固定第二位，每行就只剩一个亮点。若再加一位，每个点都能展开成 ${n} 个点。`,
      );
    },
  },
  "C13-U01/2": {
    title: "两段都用终点减起点，会漏掉哪两格？",
    axes: [range("甲段末格", 1, 4, 1, 1, "号"), range("乙段首格", 6, 9, 1, 7, "号")],
    show([end, start]) {
      const first = end,
        second = 9 - start + 1;
      const full = Array.from({ length: 9 }, (_, i) => (i + 1 <= end || i + 1 >= start ? 0 : 2));
      const omitted = full.map((v, i) => (i === 0 || i === start - 1 ? 1 : v));
      return see(
        field(
          "假想坐标从 1 到 9，框出每段首格",
          ["计入", "漏掉", "间隔"],
          [
            ["只算差值", omitted],
            ["两端都计", full],
          ],
          [
            [0, 0],
            [0, start - 1],
            [1, 0],
            [1, start - 1],
          ],
        ),
        `甲段 1–${end}，乙段 ${start}–9，共 ${first} + ${second} = ${first + second} nt。`,
        "坐标差只数从首格走到末格的步数。每段都要加回首格。" +
          (first === 1 || second === 1 ? "两端重合时，走了零步也占一格。" : "两段之间的间隔不计入拼接长度。"),
      );
    },
  },
  "C13-U03/2": {
    title: "两个可变片段总能按 2 × 2 计数吗？",
    axes: [
      range("不同首段", 1, 3, 1, 2, "种"),
      choose("甲乙两段", ["自由取舍", "恰好选一", "至多选一", "至少选一"], 1),
    ],
    show([p, rule]) {
      const labels = ["都不留", "只留甲", "只留乙", "都留"];
      const allowNone = rule === 0 || rule === 2,
        allowBoth = rule === 0 || rule === 3;
      const cells: Piece[] = labels.map((label, i) =>
        (i === 0 && !allowNone) || (i === 3 && !allowBoth) ? ["", 1, 6] : [label, 1, i],
      );
      const choices = 2 + Number(allowNone) + Number(allowBoth);
      return see(
        ribbon(
          "假设每行一个首段，每个色格是一种转录本",
          Array.from({ length: p }, (_, i): [string, Piece[]] => ["首段 " + (i + 1), cells]),
        ),
        `每行 ${choices} 种搭配，共 ${p} × ${choices} = ${p * choices} 种转录本。`,
        [
          "甲、乙可分别保留或跳过，2 × 2 种搭配都成立。",
          "恰好选一段，只能单留甲或单留乙。两段同时保留或同时跳过都不符合条件。",
          "至多选一段，允许两段都不留，只排除两段都留。",
          "至少选一段，允许两段都留，只排除两段都不留。",
        ][rule] + "假设所有允许的组合彼此不同。",
      );
    },
  },
  "C13-U06/3": {
    title: "观察信号相同，背景翻倍后富集倍数怎样变？",
    axes: [range("观察信号 O", 0, 9, 3, 3)],
    show([observed]) {
      const expected = [1, 2, 3, 4, 5, 6];
      const ratios = expected.map((e) => observed / e);
      const equal = expected.indexOf(observed);
      return see(
        plot(
          "假设各组质量可比，横轴为各自的等距背景 E",
          expected.map((e) => "E = " + e),
          [["富集", ratios]],
          equal < 0 ? 2 : equal,
          " 倍",
          1,
        ),
        observed === 0
          ? "观察值为 0，图中各组的富集倍数都是 0。"
          : `背景从 3 增至 6，富集倍数从 ${observed / 3} 倍降到 ${observed / 6} 倍。`,
        "虚线表示观察值与背景相等。" +
          (observed === 0 ? "0 除以任何正数都得 0。" : "观察值不变，分母翻倍，比值减半。") +
          "背景为 0 时不能计算倍数。",
      );
    },
  },
};
