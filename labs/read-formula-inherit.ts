import { cross, fmt, genotype, percent, seq, sum } from "./math.ts";
import { chiTail } from "./mendel-math.ts";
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
  type Piece,
  type Readings,
} from "./read-kit.ts";

const routes = cross("Aa", "Aa");
const record = ["未知", "传 A", "传 a"];

export const inheritFormulas: Readings = {
  "C01-U01/2": {
    title: "双亲都是 Aa，知道传来了什么，白花概率怎样变？",
    axes: [choose("母方记录", record), choose("父方记录", record)],
    show([mother, father]) {
      const matches = (choice: number, letter: string) => choice === 0 || letter === (choice === 1 ? "A" : "a");
      const copies = (side: "m" | "f", choice: number): Piece[] =>
        routes.map((r) => [r[side], 1, r[side] === "A" ? 3 : 1, choice !== 0 && matches(choice, r[side])]);
      const left = routes.filter((r) => matches(mother, r.m) && matches(father, r.f));
      const white = left.filter((r) => r.g === "aa").length;
      return see(
        ribbon("四列原本等可能，空位表示已排除", [
          ["母方", copies("m", mother)],
          ["父方", copies("f", father)],
          [
            "花色",
            routes.map((r) =>
              !left.includes(r) ? ["", 1, 6] : r.g === "aa" ? ["白", 1, 5, true] : ["紫", 1, 0],
            ),
          ],
        ]),
        `还剩 ${left.length} 列，白花占 ${white}/${left.length}。`,
        "两方独立等概率传递，合子等存活。" +
          (white === 0
            ? "已经知道一方给了 A，一份 A 就够开紫花，余下各列都不可能是 aa。"
            : left.length === 4
              ? "先取母方给 a 的一半，再取其中父方也给 a 的一半，白花占 1/2 × 1/2 ＝ 1/4。"
              : left.length === 2
                ? "一方给 a 已经确定，只需另一方也给 a。未知一方传 a 的概率仍为 1/2。"
                : "两方给的都是 a，只剩 aa 这一列，白花已经确定。"),
      );
    },
  },

  "C02-U03/1": {
    title: "Aa 自交时，系数 2 从哪两条路来？",
    axes: [choose("追踪的子代", ["AA", "Aa", "aa", "平滑"], 1)],
    show([index]) {
      const target = ["AA", "Aa", "aa", "平滑"][index];
      const hit = routes.map((r) => (index === 3 ? r.g !== "aa" : r.g === target));
      const count = hit.filter(Boolean).length;
      const leaf = (i: number, parent: number): [string, number, number, boolean] => [
        `雄${routes[i].f}·${routes[i].g}`,
        parent,
        hit[i] ? 1 : 5,
        hit[i],
      ];
      return see(
        lineage("先看雌配子，再沿末枝找雄配子和合子", [
          ["Aa 自交", -1],
          ["雌 A", 0],
          leaf(0, 1),
          leaf(1, 1),
          ["雌 a", 0],
          leaf(2, 4),
          leaf(3, 4),
        ]),
        `${target} 对应 ${count} 条末枝，概率为 ${count}/4。`,
        "正常分离、随机结合且各型等存活，每条末枝占 1/4。" +
          (index === 1
            ? "A 可来自雌方，也可来自雄方。两条路都到 Aa，概率要相加。"
            : index === 3
              ? "A 完全显性，平滑包括一条 AA 路和两条 Aa 路。"
              : `两方都要给 ${target[0]}，交换来源不会多出另一条路。`),
      );
    },
  },

  "C02-U05/0": {
    title: "同一列符合两项，求“或”和“且”时各算几次？",
    axes: [
      choose("两项条件", ["AA 与 Aa", "雌 A 雄 a", "有 A 有 a"], 2),
      choose("圈出", ["至少一项", "两项都有"]),
    ],
    show([mode, both]) {
      const u = routes.map((r) => (mode === 0 ? r.g === "AA" : mode === 1 ? r.m === "A" : r.g.includes("A")));
      const v = routes.map((r) => (mode === 0 ? r.g === "Aa" : mode === 1 ? r.f === "a" : r.g.includes("a")));
      const selected = u.map((x, i) => (both ? x && v[i] : x || v[i]));
      const a = u.filter(Boolean).length,
        b = v.filter(Boolean).length;
      const common = u.filter((x, i) => x && v[i]).length;
      const focus: [number, number][] = selected.flatMap((x, i) => (x ? [[2, i] as [number, number]] : []));
      const labels = [
        ["AA", "Aa"],
        ["雌给 A", "雄给 a"],
        ["带 A", "带 a"],
      ][mode];
      return see(
        field(
          "Aa 自交，四列依次为 AA、Aa、aA、aa，雌方在前",
          ["不符", "符合"],
          [
            [labels[0], u.map(Number)],
            [labels[1], v.map(Number)],
            [both ? "且" : "或", selected.map(Number)],
          ],
          focus,
        ),
        `${both ? "同时符合" : "至少符合一项"}的概率为 ${focus.length}/4。`,
        "正常分离、随机结合，四列等可能。" +
          (both
            ? `符合第一项的 ${a} 列中，${common} 列也符合第二项。相乘得 ${a}/4 × ${common}/${a} ＝ ${common}/4。` +
              (mode === 1 ? "这时两项独立。" : "第二个因子要用条件概率。")
            : common
              ? `两行分别命中 ${a} 列和 ${b} 列，重叠的 ${common} 列只能计一次。合计 ${a} ＋ ${b} − ${common} ＝ ${focus.length} 列。`
              : "AA 和 Aa 互斥，没有一列能同时入选。两行的概率可直接相加。"),
      );
    },
  },

  "C02-U05/2": {
    title: "每增加一个独立杂合位点，哪一行的种类数变为三倍？",
    axes: [range("自交亲本的杂合位点", 1, 3, 1, 2, "个")],
    show([m]) {
      const two = 2 ** (m - 1),
        three = 3 ** (m - 1);
      return see(
        ribbon("按最后一个位点分段，段长表示种类数", [
          [
            "配子",
            [
              [`A ${two}`, two, 0],
              [`a ${two}`, two, 1],
            ],
          ],
          [
            "基因型",
            [
              [`AA ${three}`, three, 0],
              [`Aa ${three}`, three, 2, true],
              [`aa ${three}`, three, 1],
            ],
          ],
          [
            "表型",
            [
              [`显 ${two}`, two, 3],
              [`隐 ${two}`, two, 1],
            ],
          ],
        ]),
        `配子 ${2 * two} 种，子代基因型 ${3 * three} 种，表型 ${2 * two} 种。`,
        "假设完全显性、分开判读且各型等存活。每增加一个独立位点，三行分别乘 2、3、2。正常分离、随机结合时，末位为 Aa 或 AA 的组合一样多，前者的总概率是后者的两倍。",
      );
    },
  },

  "C02-U05/4": {
    title: "平均命中次数能当作至少命中一次的概率吗？",
    axes: [choose("每次命中率", ["1/4", "1/2"]), range("独立次数", 1, 5, 1, 4, "次")],
    show([rate, n]) {
      const base = rate ? 2 : 4,
        miss = (base - 1) / base;
      const ways = base ** n,
        none = (base - 1) ** n;
      return see(
        ribbon(
          "每行总概率为 1，只把上次未中的部分再分开",
          seq(n).map((i) => {
            const rest = miss ** i;
            const row: Piece[] = [];
            if (i) row.push(["此前已中", 1 - rest, 0]);
            row.push(["首次中", rest / base, 1, true], ["仍未中", rest * miss, 5]);
            return [`第 ${i + 1} 次`, row];
          }),
        ),
        `至少命中一次的概率为 ${ways - none}/${ways}，平均每组命中 ${n / base} 次。`,
        `各次独立，全未中的概率是 ${none}/${ways}。用 1 减去它，每个命中过的组只计一次。求均值时每次命中都算，期望为 ${n} × 1/${base}。${n === base ? "平均一次，仍有整组未中的可能。" : ""}`,
      );
    },
  },

  "C02-U06/0": {
    title: "期望数先四舍五入，会让小格看起来达标吗？",
    axes: [range("假设的记录总数", 16, 24, 1, 19, "粒")],
    show([n]) {
      const values = [n / 4, n / 2, n / 4],
        rounded = values.map(Math.round);
      const small = values[0] < 5;
      const total = sum(rounded);
      return see(
        flow("理论概率 → 期望粒数 → 逐格取整", [
          ...["AA", "Aa", "aa"].map((g, i): [string, string[]] => [
            g,
            [i === 1 ? "1/2" : "1/4", values[i] + (values[i] < 5 ? "*" : ""), String(rounded[i])],
          ]),
          ["合计", ["1", String(n), total + (total !== n ? "*" : "")]],
        ]),
        `最小期望数为 ${values[0]} 粒，${small ? "低于" : "达到"}本节的 5 粒标准。`,
        `假设独立记录，三类预定为 1∶2∶1。每格用 ${n} 乘相应概率，合计仍是 ${n}。` +
          (small && rounded[0] === 5
            ? "两端取整后看似够 5，原值却不足 5。"
            : total !== n
              ? `逐格取整会把合计改成 ${total}，应保留原值。`
              : small
                ? "即使合计没变，也要用未取整的期望数检查每一格。"
                : "三格都满足期望数要求，仍须确认类别互斥且覆盖全部记录。"),
      );
    },
  },

  "C02-U06/1": {
    title: "两格各差同样多，谁对 χ² 的贡献大？",
    axes: [choose("甲乙理论比", ["1∶1", "3∶1", "7∶1"], 1), range("甲实测减期望", -5, 5, 1, 4, "个")],
    show([model, delta]) {
      const ratio = [1, 3, 7][model],
        b = 80 / (1 + ratio),
        a = 80 - b;
      const deviations = seq(11).map((i) => i - 5);
      const terms = (expected: number) => deviations.map((d) => (d * d) / expected);
      const value = (delta * delta) / a + (delta * delta) / b;
      return see(
        plot(
          "横轴为甲的偏差，纵轴为各格的 χ² 贡献",
          deviations.map(String),
          [
            [`甲期望 ${a}`, terms(a)],
            [`乙期望 ${b}`, terms(b)],
          ],
          delta + 5,
        ),
        `甲实测 ${a + delta} 个，乙实测 ${b - delta} 个，未校正 χ² ${delta ? "约为 " + fmt(value, 4) : "为 0"}。`,
        "假设共 80 个独立记录。两格偏差之和为零，平方后相同。" +
          (delta === 0
            ? "两格都与期望相符，贡献都是零。"
            : model === 0
              ? "两格都除以 40，贡献相等，两条线重合。"
              : `同一个 ${delta * delta} 分别除以 ${a} 和 ${b}，乙的期望数较小，贡献是甲的 ${ratio} 倍。`),
      );
    },
  },

  "C02-U06/2": {
    title: "总数已知，换一格盖住还推得回来吗？",
    axes: [
      choose("假设等概率分成", ["两类", "三类", "四类"], 2),
      choose("留给总数推算", ["第一格", "最后一格"], 1),
    ],
    show([index, last]) {
      const observed = [
        [22, 14],
        [15, 12, 9],
        [14, 10, 7, 5],
      ][index];
      const k = observed.length,
        df = k - 1,
        hidden = last ? df : 0;
      const expected = 36 / k;
      const x = sum(observed.map((o) => (o - expected) ** 2 / expected));
      const p = df === 2 ? Math.exp(-x / 2) : chiTail(x, df === 1 ? 1 : 3);
      const names = ["甲", "乙", "丙", "丁"];
      return see(
        dots(
          "假设共 36 个独立记录，每个点只归一类",
          ["先给出", "由总数推出"],
          observed.map((n, i) => [names[i], i === hidden ? [0, n] : [n, 0]]),
        ),
        `${names[hidden]}格为 36 − ${36 - observed[hidden]} ＝ ${observed[hidden]} 个，自由度为 ${df}。`,
        `预先规定各类等概率，每格期望 ${expected} 个。只需给出 ${df} 格，剩下一格就定了。换一格推算不会改变 χ²（约 ${fmt(x, 3)}）或右尾概率（约 ${percent(p, 2)}）。`,
      );
    },
  },

  "C02-U07/4": {
    title: "从甲可能带 a 到子代为 aa，要乘哪几个概率？",
    axes: [choose("未表现的甲来自", ["AA × Aa", "Aa × Aa", "Aa × aa"], 1), choose("乙的基因型", ["Aa", "aa"])],
    show([origin, other]) {
      const carrier = [12, 16, 24][origin],
        passed = carrier / 2,
        both = other ? passed : passed / 2;
      const split = (n: number) => [n, 24 - n];
      return see(
        dots(
          "虚构常隐标记，把总概率等分为 24 份",
          ["仍符合", "已排除"],
          [
            ["甲为 Aa", split(carrier)],
            ["甲传 a", split(passed)],
            ["双方传 a", split(both)],
          ],
        ),
        `下一代为 aa 的概率是 ${["1/2", "2/3", "1"][origin]} × 1/2 × ${other ? "1" : "1/2"} ＝ 1/${24 / both}。`,
        "假设只有 aa 表现，无新突变，正常分离、独立传递且各型等存活。" +
          [
            "甲从 AA 一方必得 A，从 Aa 一方有一半机会得 a。",
            "甲未表现，三条可能来路中两条是 Aa。",
            "甲从 aa 一方必得 a，又未表现，只能是 Aa。",
          ][origin] +
          (other ? "乙必传 a，末行不再减半。" : "甲若为 Aa，双方各有一半机会传 a。"),
      );
    },
  },

  "C02-U08/3": {
    title: "同为 Ab/aB 自交，aabb 一定占 1/16 吗？",
    axes: [choose("卵中 ab", ["0", "1/8", "1/4"], 1), choose("雄配子中 ab", ["0", "1/8", "1/4"], 2)],
    show([egg, pollen]) {
      const types = ["AB", "Ab", "aB", "ab"];
      // Ab/aB 自交，互惠类型等频。每方都拆成八个等权位置。
      const weights = (ab: number) => [ab, 4 - ab, 4 - ab, ab];
      const m = weights(egg),
        f = weights(pollen);
      const ways = egg * pollen;
      return see(
        {
          kind: "square",
          title: "行看卵，列看雄配子，格内概率按 64 份计",
          rows: types,
          cols: types,
          entries: types.flatMap((x, i) =>
            types.map((y, j) => {
              const weight = m[i] * f[j];
              const g = genotype(x[0], y[0]) + genotype(x[1], y[1]);
              return {
                g,
                label: weight + "/64",
                tone: !weight ? 5 : g === "aabb" ? 1 : 0,
                selected: g === "aabb",
              };
            }),
          ),
        },
        `aabb 的概率为 ${egg}/8 × ${pollen}/8 ＝ ${ways}/64${ways === 4 ? "，即 1/16" : ""}。`,
        "假设每方的 AB 与 ab 等频，Ab 与 aB 等频。a 和 b 各占一半，同时出现在同一配子中的机会却可变。随机结合时，只有双方都给 ab 才形成 aabb。",
      );
    },
  },
};
