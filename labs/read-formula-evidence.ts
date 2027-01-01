import { cross, seq } from "./math.ts";
import {
  choose,
  dots,
  field,
  flow,
  lineage,
  plot,
  range,
  ribbon,
  see,
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

const types = ["RR", "RW", "WW"];
const classes = ["A_B_", "A_bb", "aaB_", "aabb"];

export const evidenceFormulas: Readings = {
  "C03-U01/4": {
    title: "只看有无红色，RW 的比例会变吗？",
    axes: [choose("观察指标", ["花色深浅", "两种标志", "有无红色"]), choose("圈出的基因型", types, 1)],
    show([view, target]) {
      const labels = [
        ["红", "粉红", "白"],
        ["仅 R", "R 和 W", "仅 W"],
        ["有红", "有红", "无红"],
      ][view];
      const entries = cross("RW", "RW").map(({ g }) => {
        const i = types.indexOf(g);
        return { g, label: labels[i], tone: [4, [2, 0, 4][view], 5][i], selected: i === target };
      });
      const count = entries.filter((c) => c.selected).length;
      return see(
        { kind: "square", title: "RW 自交，行和列各给一个版本", rows: ["R", "W"], cols: ["R", "W"], entries },
        `圈出 ${types[target]} 的 ${count} 格，占 ${count}/4。${["红、粉红、白各占 1、2、1 格。", "两种标志都能认出的有 2 格。", "有红色的 3 格中，2 格是 RW。"][view]}`,
        "假设正常分离、随机结合且等存活。两格 RW 的 R 分别来自行和列，合计占 1/2。" +
          [
            "粉红介于红、白之间，表现不完全显性。",
            "两种标志同时可辨，表现共显性。",
            "合并的是红和粉红，四格的概率不变。",
          ][view],
      );
    },
  },
  "C03-U03/0": {
    title: "先看 A 还是先看 B，会改变四组的份数吗？",
    axes: [choose("先分哪一处", ["A 位点", "B 位点"]), choose("追踪到哪一组", classes)],
    show([order, target]) {
      const first = order ? ["B_", "bb"] : ["A_", "aa"];
      const group = order ? target % 2 : Math.floor(target / 2);
      const next = order ? Math.floor(target / 2) : target % 2;
      const weights = [3, 1];
      const nodes: Limb[] = [["16 份", -1, 5]];
      for (let i = 0; i < 2; i++) {
        const parent = nodes.length;
        nodes.push([`${first[i]} ${weights[i]}/4`, 0, 5, i === group]);
        for (let j = 0; j < 2; j++) {
          const t = order ? 2 * j + i : 2 * i + j;
          nodes.push([`${classes[t]} ${weights[i] * weights[j]}份`, parent, t, t === target]);
        }
      }
      const a = weights[group],
        b = weights[next];
      return see(
        lineage("AaBb 自交，每个分支再按 3∶1 拆开", nodes),
        `${classes[target]} 占 ${a}/4 × ${b}/4 = ${a * b}/16。`,
        `假设正常分离、随机结合且等存活。两位点独立，先圈出的 ${4 * a} 份里，另一位点仍有 ${b}/4 符合条件。换个顺序只会交换两个因子。`,
      );
    },
  },

  "C05-U07/1": {
    title: "两格一多一少，为什么对 χ² 的贡献不抵消？",
    axes: [
      choose("假想总数", ["40 份", "80 份", "160 份"], 1),
      range("AB 偏差（实测减期望）", -10, 10, 1, 9, "份"),
    ],
    show([size, d]) {
      const expected = [10, 20, 40][size];
      const offsets = seq(21).map((i) => i - 10);
      const contribution = offsets.map((x) => (x * x) / expected);
      const chi = (2 * d * d) / expected;
      return see(
        plot(
          "横轴为 AB 的偏差，Ab 的偏差与它相反",
          offsets.map(String),
          [
            ["AB 一项", contribution],
            ["总 χ²", contribution.map((x) => 2 * x)],
          ],
          d + 10,
          "",
          7.815,
        ),
        `AB 有 ${expected + d} 份，Ab 有 ${expected - d} 份。χ² = ${chi}，${chi > 7.815 ? "拒绝" : "未拒绝"}四类等频。`,
        `假设记录独立，等频时每类期望 ${expected} 份，aB 和 ab 恰好各有这么多。偏差平方后除以 ${expected}，前两项各为 ${(d * d) / expected}。虚线是总 χ² 的 5% 临界值，自由度为 3。`,
      );
    },
  },
  "C05-U07/2": {
    title: "互惠类少了一半，为什么图距不用加倍？",
    axes: [range("存活的 +++def", 10, 90, 10, 70, "份"), choose("追踪存活类", ["+++def", "abc+++"])],
    show([left, side]) {
      const right = 100 - left,
        count = side ? right : left;
      const pair = (a: string, b: string): Piece[] => [
        [a, left / 10, 0, side === 0],
        [b, right / 10, 1, side === 1],
      ];
      const region = side ? "ℓ 到 d" : "c 到 ℓ";
      return see(
        ribbon("假设 c 到 d 约 10 cM，同列是一对互惠类", [
          ["图距", pair(`c–ℓ ${left / 10}`, `ℓ–d ${right / 10}`)],
          ["存活", pair(`+++def ${left}`, `abc+++ ${right}`)],
          ["推算丢失", pair(`abc+++ ${left}`, `+++def ${right}`)],
        ]),
        `${region} 的重组率为 ${count}/1000 = ${2 * count}/2000，图距约 ${count / 10} cM。`,
        (side ? "abc+++ 越过 ℓ 后才转入加号链。" : "+++def 在 ℓ 前已离开加号链。") +
          "假设全段至多交换一次，互惠类等频且每对只存活一类。补回丢失类时，分子和包含亲本型的总数都加倍。",
      );
    },
  },
  "C05-U07/3": {
    title: "两端的来源相同，图距就一定是零吗？",
    axes: [range("第 3 条的切换次数", 0, 4, 1, 1, "次"), range("第 4 条的切换次数", 0, 4, 1, 3, "次")],
    show([a, b]) {
      const counts = [0, 2, a, b];
      const total = 2 + a + b,
        odd = (a % 2) + (b % 2);
      const focus: [number, number][] = [];
      const rows: [string, number[]][] = counts.map((k, r) => {
        if (k % 2) focus.push([r, 0], [r, 4]);
        return [`${r + 1} 号 ${k} 次`, seq(5).map((i) => Math.min(i, k) % 2)];
      });
      return see(
        field("四条独立的假想单体，框出来源不同的两端", ["甲源", "乙源"], rows, focus),
        `图距为 ${total}/4 M，即 ${total * 25} cM。外侧重组率为 ${odd}/4，即 ${odd * 25}%。`,
        `每次换源都已画出，共切换 ${total} 次。第 2 条切换两次又回到甲源，两端看不出变化。外侧只计奇数次切换的单体。`,
      );
    },
  },
  "C05-U07/4": {
    title: "两段重组率固定时，为什么双交和亲本型同增同减？",
    axes: [range("右段重组率", 8, 16, 4, 12, "%"), range("干涉 I", 0, 100, 25, 50, "%")],
    show([r, interference]) {
      const n = 1000,
        left = n / 5,
        right = (n * r) / 100,
        independent = (left * right) / n;
      const factor = (100 - interference) / 100;
      const both = independent * factor;
      const parentBase = n - left - right;
      const row = (start: number, change: string, n: number) => [String(start), change, n + "*", "各" + n / 2];
      return see(
        flow("假设共 1000 份，框内是合计，末格是单类期望", [
          ["双交", row(independent, "×" + factor, both)],
          ["左单交", row(left, "−" + both, left - both)],
          ["右单交", row(right, "−" + both, right - both)],
          ["亲本型", row(parentBase, "+" + both, parentBase + both)],
        ]),
        `左段重组率 20%，右段 ${r}%。双交期望 ${both} 份，亲本型期望 ${parentBase + both} 份。`,
        `每段至多交换一次。独立时双交期望为 ${left} × ${r}% = ${independent} 份，再乘 1 − I。${n} − ${left} − ${right} = ${parentBase}，双交扣了两次，要加回一次。互惠类等频才可平分。`,
      );
    },
  },
  "C06-U06/0": {
    title: "染色体数减半后，配子里还剩几个基本组？",
    axes: [range("基本数 x", 2, 7, 1, 3, "条"), choose("体细胞组数", ["2 组", "4 组", "6 组", "8 组"], 1)],
    show([x, index]) {
      const k = index + 1;
      return see(
        dots(
          "假想偶数倍体，每个点代表一条，同号用同一符号",
          seq(x).map((i) => i + 1 + "号"),
          [
            ["一组 x", seq(x).map(() => 1)],
            ["配子 n", seq(x).map(() => k)],
            ["体细胞 2n", seq(x).map(() => 2 * k)],
          ],
        ),
        `2n = ${2 * k} × ${x} = ${2 * k * x} 条。n = ${k} × ${x} = ${k * x} 条。`,
        `假设各号染色体都均分，每种从 ${2 * k} 条减到 ${k} 条。每种各取一条才凑成一个基本组，配子有 ${k} 组，${k === 1 ? "此时 n 与 x 相等。" : "所以 n 比 x 大。"}`,
      );
    },
  },
};
