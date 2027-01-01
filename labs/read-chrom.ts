import { linkedGametes } from "./linkage-math.ts";
import { fmt, genotype, seq, sum } from "./math.ts";
import {
  bars,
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

export const chromReadings: Readings = {
  "C04-U01/2": {
    title: "两条单体都带 A，就一定是姐妹吗？",
    axes: [choose("复制前", ["Aa", "AA"], 1), choose("比较单体", ["甲和乙", "甲和丙", "丙和丁"], 1)],
    show([same, pair]) {
      const selected = [
        [0, 1],
        [0, 2],
        [2, 3],
      ][pair];
      const allele = same ? "A" : "a";
      const leaf = (i: number): Limb => [
        "甲乙丙丁"[i] + " " + (i < 2 ? "A" : allele),
        i < 2 ? 1 : 2,
        i < 2 || same ? 0 : 1,
        selected.includes(i),
      ];
      return see(
        lineage("交换前，按复制来源分支", [["同源对", -1], ["母源", 0], ["父源", 0], ...seq(4).map(leaf)]),
        pair === 1 ? "甲和丙是非姐妹单体。" : (pair === 0 ? "甲和乙" : "丙和丁") + "是姐妹单体。",
        pair === 1
          ? "沿分支回看，甲来自母源染色体，丙来自父源同源体。" +
              (same ? "相同的 A 也可以分别来自双亲。" : "A 和 a 占据同源体上的对应位置。")
          : "这两条都是同一条" +
              (pair === 0 ? "母源" : "父源") +
              "染色体复制后形成的单体。判断姐妹关系要看它们是否从同一处分出。",
      );
    },
  },
  "C04-U02/4": {
    title: "卵细胞比极体大，分到的核 DNA 也更多吗？",
    axes: [choose("胞质分配", ["精细胞均分", "第一极体再分", "第一极体不分"], 1)],
    show([mode]) {
      // Widths partition the same 16 arbitrary units of cytoplasm throughout.
      const last: Piece[] =
        mode === 0
          ? [
              ["1C", 4, 0],
              ["1C", 4, 0],
              ["1C", 4, 1],
              ["1C", 4, 1],
            ]
          : [
              ["1C", 9, 0, true],
              ["1C", 3, 2],
            ];
      if (mode === 1) last.push(["1C", 2, 1], ["1C", 2, 1]);
      if (mode === 2) last.push(["2C", 4, 1]);
      return see(
        ribbon("宽度示意胞质量，格内标核 DNA 量", [
          ["复制后", [["4C", 16, 5]]],
          [
            "减Ⅰ后",
            [
              ["2C", mode ? 12 : 8, 0],
              ["2C", mode ? 4 : 8, 1],
            ],
          ],
          ["减Ⅱ后", last],
        ]),
        mode === 0
          ? "四个精细胞各有 1C。"
          : mode === 1
            ? "一个卵和三个极体各有 1C。"
            : "卵有 1C，未再分裂的第一极体有 2C。",
        "假设胞质总量不变，宽度只表示分配比例。" +
          (mode === 0
            ? "两轮都均分胞质，核 DNA 也逐轮均分，合计仍为 4C。"
            : "最左侧的卵保留大部分胞质，核 DNA 却只分到次级卵母细胞的一半。" +
              (mode === 1 ? "右侧的第一极体也分为两个。" : "右侧第一极体中的姐妹单体仍在一起。")),
      );
    },
  },
  "C04-U03/2": {
    title: "同为三红一白，白眼会落在哪一行？",
    axes: [choose("隐性白眼模型", ["伴 X", "常染色体"]), range("每种性别", 4, 28, 4, 12, "只")],
    show([autosomal, n]) {
      const daughters = autosomal ? n / 4 : 0;
      const sons = n / 2 - daughters;
      return see(
        dots(
          "假设雌雄等多，各型等存活时的期望数",
          ["红眼", "白眼"],
          [
            ["雌蝇", [n - daughters, daughters]],
            ["雄蝇", [n - sons, sons]],
            ["合计", [(n * 3) / 2, n / 2]],
          ],
        ),
        "白眼雌蝇预计 " + daughters + " 只，白眼雄蝇预计 " + sons + " 只。",
        autosomal
          ? "假设红眼双亲均为常染色体杂合子，白眼与性别独立。雌雄各有四分之一为白眼，合计比例与伴 X 模型相同。"
          : "X⁺Xʷ 母蝇与 X⁺Y 父蝇正常分离。女儿都得到父源 X⁺，只有儿子中得到母源 Xʷ 的那一半为白眼。",
      );
    },
  },
  "C04-U04/3": {
    title: "同一只蜂王的后代，哪些能得到父源标记？",
    axes: [choose("蜂王的标记", ["AA", "Aa", "aa"], 1), choose("雄蜂的标记", ["A", "a"], 1)],
    show([mother, father]) {
      const queen = ["AA", "Aa", "aa"][mother],
        sperm = "Aa"[father];
      const nodes: Limb[] = [["蜂王 " + queen, -1]];
      for (const [i, egg] of [...queen].entries()) {
        const branch = nodes.length;
        nodes.push(
          [(i ? "乙卵 " : "甲卵 ") + egg, 0, egg === "A" ? 0 : 1],
          ["雄 " + egg, branch, 5],
          ["雌 " + genotype(egg, sperm), branch, father ? 1 : 0, true],
        );
      }
      return see(
        lineage("西方蜜蜂的标记来源，框出受精后代", nodes),
        "雌蜂都得到父源 " + sperm + "，雄蜂只得到卵中的一份。",
        "假设受精卵在性别决定位点杂合，图中追踪另一个座位。甲卵、乙卵分别取蜂王两条同源体上的版本。未受精卵发育成单倍体雄蜂，受精卵多一套父源染色体。分支数不表示性别比例。",
      );
    },
  },
  "C04-U05/2": {
    title: "只有父子有斑，能排除女儿传递标记吗？",
    axes: [choose("父方斑纹标记", ["Y 特有区", "常染色体 AA"], 1)],
    show([autosomal]) {
      return see(
        flow("假设只看孙子和外孙，末格为有斑概率", [
          ["经儿子", ["父有斑", autosomal ? "子 Aa*" : "子带 Y*", autosomal ? "孙子 ½*" : "孙子全有*"]],
          ["经女儿", ["父有斑", autosomal ? "女 Aa*" : "女无标记", autosomal ? "外孙 ½*" : "外孙全无"]],
        ]),
        autosomal ? "女儿无斑，她的儿子仍有一半机会有斑。" : "女儿没有父方的 Y，外孙得不到这个标记。",
        "假设配偶均无该标记，斑纹只在雄性表现且完全外显。" +
          (autosomal
            ? "父方把 A 传给所有子女，Aa 在雄性就有斑。每个 Aa 子女再把 A 传给儿子的概率都是二分之一。"
            : "父方的 Y 只沿父子传递。两种模型都能出现儿子全有斑、女儿全无斑的第一代。"),
      );
    },
  },
  "C04-U06/3": {
    title: "一条 X 和两条 X 怎样得到相同的表达总量？",
    axes: [choose("补偿模型", ["果蝇", "线虫", "哺乳动物"])],
    show([model]) {
      const one: Piece[] =
        model === 0
          ? [["2", 2, 0]]
          : [
              ["1", 1, 0],
              ["", 1, 6],
            ];
      const two: Piece[] =
        model === 0
          ? [
              ["1", 1, 0],
              ["1", 1, 1],
            ]
          : model === 1
            ? [
                ["½", 0.5, 0],
                ["½", 0.5, 1],
                ["", 1, 6],
              ]
            : [
                ["1", 1, 0],
                ["", 1, 6],
              ];
      return see(
        ribbon("每段实色表示一条 X 对该基因的表达贡献", [
          ["一条 X", one],
          ["两条 X", two],
        ]),
        "在这一物种内，两行合计各为 " + (model ? 1 : 2) + " 份。",
        "以同种动物未经补偿的单条 X 表达量为一份。" +
          [
            "雄果蝇单条 X 的表达约加倍，雌蝇两条各贡献一份。",
            "秀丽隐杆线虫的 XX 个体每条 X 约贡献半份，两条相加与 XO 个体相当。",
            "这里只看完全受失活影响的基因。XX 细胞仍有两条 X，其中一条对该基因的贡献为零。",
          ][model],
      );
    },
  },

  "C05-U01/3": {
    title: "同一个双杂合子，白圆比例怎样随重组率变化？",
    axes: [choose("连锁相", ["PL/pl", "Pl/pL"])],
    show([trans]) {
      const rates = seq(6).map((i) => i * 10);
      // linkedGametes returns the double recessive gamete at index 1.
      const single = rates.map((r) => Math.round(100 * linkedGametes(!!trans, r / 100)[1]));
      const both = single.map((p) => (p * p) / 100);
      return see(
        plot(
          "横轴为重组率，纵轴为白圆子代比例",
          rates.map((r) => r + "%"),
          [
            ["测交", single],
            ["自交", both],
          ],
          2,
          "%",
        ),
        "重组率为 20% 时，测交白圆占 " + single[2] + "%，自交占 " + both[2] + "%。",
        "假设互惠类等频、雌雄配子同分布、随机结合且等存活。pl 是" +
          (trans ? "重组型" : "亲本型") +
          "。测交的另一方只给 pl，自交则要两次独立取得 pl，白圆概率等于单方概率的平方。",
      );
    },
  },
  "C05-U02/1": {
    title: "有交换的四分体占一半，重组产物也占一半吗？",
    axes: [range("区间内单交换", 0, 6, 1, 3, "组")],
    show([events]) {
      const rows: [string, number[]][] = seq(6).map((i) => [
        "第 " + (i + 1) + " 组",
        i < events ? [0, 2, 3, 1] : [0, 0, 1, 1],
      ]);
      const focus: [number, number][] = [];
      for (let i = 0; i < events; i++) focus.push([i, 1], [i, 2]);
      return see(
        field("假设每行一个 AB/ab 四分体，四列为四个产物", ["AB", "ab", "Ab", "aB"], rows, focus),
        "24 个产物中有 " +
          events * 2 +
          " 个重组，占比" +
          (events % 3 ? "约为 " : "为 ") +
          fmt((100 * events) / 12) +
          "%。",
        "一次区间内非姐妹交换只让参与的两条单体变成 Ab 和 aB，未交换的组保留原组合。只允许零次或一次交换且四个产物全计入时，重组率是单交换组比例的一半。",
      );
    },
  },
  "C05-U03/2": {
    title: "知道 A 到 B、B 到 C 的图距，能确定谁在中间吗？",
    axes: [range("A 到 B", 1, 4, 1, 2, "cM"), range("B 到 C", 5, 7, 1, 6, "cM")],
    show([ab, bc]) {
      // Fix B at column 4. A can lie on either side of B while C stays put.
      const order = (a: number) => seq(12).map((i) => (i === a ? 1 : i === 4 ? 2 : i === 4 + bc ? 3 : 0));
      return see(
        field(
          "假设相邻格相距 1 cM，两行的 B 和 C 对齐",
          ["空位", "A", "B", "C"],
          [
            ["异侧", order(4 - ab)],
            ["同侧", order(4 + ab)],
          ],
          [
            [0, 4 - ab],
            [1, 4 + ab],
          ],
        ),
        "A 和 C 分居 B 两侧时相距 " + (ab + bc) + " cM，同侧时相距 " + (bc - ab) + " cM。",
        "第一行 B 在中间，两段相加。第二行 A 在中间，B 到 C 的距离已包含 B 到 A 的一段。还要用 A 到 C 的独立估计来区分这两种排列。",
      );
    },
  },
  "C05-U04/4": {
    title: "同一批配子，换一对标记会数到哪些重组型？",
    axes: [choose("比较的标记", ["A 与 B", "B 与 C", "A 与 C"], 2), choose("左端版本", ["A", "a"])],
    show([pair, lower]) {
      const [start, end] = [
        [0, 1],
        [1, 2],
        [0, 2],
      ][pair];
      const names = ["亲本型", "左单交", "右单交", "双交"];
      const hits: string[] = [];
      const rows: [string, Piece[]][] = names.map((name, i) => {
        const left = Boolean(i & 1),
          right = Boolean(i & 2);
        const sources = [lower, left ? 1 - lower : lower, left !== right ? 1 - lower : lower];
        const hit = sources[start] !== sources[end];
        if (hit) hits.push(name);
        return [
          name,
          sources.map((source, j): Piece => [
            (source ? "abc" : "ABC")[j],
            1,
            source,
            hit && (j === start || j === end),
          ]),
        ];
      });
      return see(
        ribbon("ABC/abc 的四类代表，圈出换源的标记对", rows),
        "这对标记能认出的重组型为" + hits.join("和") + "。",
        "每对互惠类只画一条。在这组亲本相下，所选两处一大写一小写才算重组。" +
          (pair === 2
            ? "双交在 A 与 B 之间换源，在 B 与 C 之间又换回去，因而被漏掉。"
            : "双交在左右两段各换源一次，算这一段时也要计入。"),
      );
    },
  },
  "C05-U05/4": {
    title: "没见到双交换，干涉就一定等于 1 吗？",
    axes: [range("仅左区重组", 0, 12, 1, 6, "个"), range("两区都重组", 0, 4, 1, 0, "个")],
    show([leftOnly, both]) {
      const left = leftOnly + both,
        expected = (left * 10) / 40;
      const direction = both === expected ? "零干涉" : both < expected ? "正干涉" : "负干涉";
      return see(
        dots(
          "假设共 40 个后代，按右区分行",
          ["左区重组", "左区未重组"],
          [
            ["右区重组", [both, 10 - both]],
            ["右区未重组", [leftOnly, 30 - leftOnly]],
          ],
        ),
        expected
          ? "独立时预期 " + expected + " 个双交，样本显示" + direction + "。"
          : "左区没有重组，双交期望为零，干涉无定义。",
        expected
          ? "左区共 " +
              left +
              " 个重组，右区有 10 个。独立期望为 " +
              left +
              " × 10 ÷ 40。实测 " +
              both +
              " 个，干涉估计为 1 − " +
              both +
              " ÷ " +
              expected +
              " ≈ " +
              fmt(1 - both / expected, 3) +
              "。小样本还会有抽样波动。"
          : "两区重组数相乘再除以总数，这里得到零。实测数也为零，不能用零除以零来求并发系数。",
      );
    },
  },
  "C05-U06/1": {
    title: "两端的物理坐标和图距都相同，中间也相同吗？",
    axes: [range("高重组段右端", 1, 4, 1, 2, "Mb"), range("其余每段图距", 0, 2, 1, 1, "cM")],
    show([end, rest]) {
      const peak = 12 - 3 * rest;
      const positions = seq(5);
      const cumulative = positions.map((x) => x * rest + (x >= end ? peak - rest : 0));
      return see(
        plot(
          "假设每隔 1 Mb 读一次累计图距",
          positions.map((x) => x + " Mb"),
          [
            ["局部集中", cumulative],
            ["均匀分布", positions.map((x) => 3 * x)],
          ],
          end,
          "cM",
        ),
        end - 1 + " 至 " + end + " Mb 这一段贡献 " + peak + " cM，占全段的 " + (100 * peak) / 12 + "%。",
        "两图全长都是 4 Mb、12 cM，平均每 Mb 都是 3 cM。相邻两点的高度差才是局部图距。" +
          (rest
            ? "把全段平均值套在每一段上，会低估最陡的一段。"
            : "平段仍有物理长度，只是图中没有测得图距增量。"),
      );
    },
  },
  "C05-U06/3": {
    title: "孩子带 M，能判断是谁传来的吗？",
    axes: [choose("另一方", ["ddmm", "ddMm", "ddMM"], 1), choose("孩子", ["DdMm", "ddMm"])],
    show([other, child]) {
      const locus = child ? "d" : "D";
      const rows: [string, string[]][] = [];
      for (const m of ["M", "m"]) {
        const partner = m === "M" ? "m" : "M";
        if (!["mm", "Mm", "MM"][other].includes(partner)) continue;
        const recombinant = (locus === "D") !== (m === "M");
        rows.push([
          "另一方 d" + partner,
          [child ? "ddMm" : "DdMm", "待查 " + locus + m, recombinant ? "重组型*" : "亲本型"],
        ]);
      }
      return see(
        flow("假设待查亲本为 DM/dm，扣除另一方的贡献", rows),
        other === 1
          ? "两种传递都说得通，这次不能计入分母。"
          : "可确定传出 " + locus + (other ? "m" : "M") + "，这次能计入分母。",
        "另一方只能传 d，所以孩子从待查亲本得到 " +
          locus +
          "。" +
          (other === 1
            ? "双方都能给 M 或 m，亲本型和重组型各有一种解释。"
            : "另一方在标记位点纯合，孩子的另一个版本就能确定。与 DM 和 dm 对照，才能判定是否重组。"),
      );
    },
  },
  "C05-U07/0": {
    title: "父方带几个野生型版本，会遮住女儿的几列记录？",
    axes: [choose("父方的 X", ["+++", "x++", "xy+", "xyz"])],
    show([visible]) {
      const hidden = 3 - visible;
      return see(
        field(
          "假设三个伴 X 隐性标记依次为 x、y、z",
          ["可辨母源", "被遮盖"],
          [
            ["女儿", seq(3).map((i) => Number(i >= visible))],
            ["儿子", [0, 0, 0]],
          ],
        ),
        hidden
          ? "女儿有 " + hidden + " 列被遮住，能直接读全三列的只有儿子。"
          : "雌雄都能直接读出完整的母源组合。",
        "假设母方三处均杂合，各性状完全外显且能分别辨认。父源 + 会掩盖相应隐性版本，父源隐性版本则让女儿的表型随母源版本改变。儿子的 Y 没有这些座位。",
      );
    },
  },

  "C06-U01/2": {
    title: "两条染色体上明暗相反，就说明带序变了吗？",
    axes: [
      choose("对照的带型", ["两条都看 G", "甲 G 乙 R", "两条都看 R"], 1),
      choose("乙的实际带序", ["同甲", "中段倒转"]),
    ],
    show([stain, flipped]) {
      const reference = [0, 0, 1, 0, 1, 1, 0, 1];
      const second = flipped
        ? [...reference.slice(0, 2), ...reference.slice(2, 6).reverse(), ...reference.slice(6)]
        : reference;
      const a = reference.map((v) => (stain === 2 ? 1 - v : v));
      const b = second.map((v) => (stain === 0 ? v : 1 - v));
      const differences: [number, number][] = [];
      b.forEach((v, i) => {
        if (v !== a[i]) differences.push([1, i]);
      });
      return see(
        field(
          "假设八段依次对齐，圈出与甲明暗不同的格",
          ["浅", "深"],
          [
            [stain === 2 ? "甲 R" : "甲 G", a],
            [stain ? "乙 R" : "乙 G", b],
          ],
          differences,
        ),
        "两行有 " +
          differences.length +
          " 格明暗不同。" +
          (stain === 1
            ? "两种带型不能直接逐格比较。"
            : flipped
              ? "带序变化只在部分格子显出。"
              : "同一带型下两行一致。"),
        "为便于比较，图中假设 R 带与 G 带明暗正好相反，实际只大致相反。" +
          (flipped
            ? "乙的第 3 至 6 段倒转，颜色相同的格子交换位置后仍可能看不出差异。"
            : "乙的带序与甲相同。换带型就能改变明暗，判读结构前应先统一带型。"),
      );
    },
  },
  "C06-U02/2": {
    title: "同是四份 R，有几份左右两边也都是 R？",
    axes: [range("甲的 R", 1, 3, 1, 3, "份")],
    show([copies]) {
      const row = (n: number): Piece[] => [
        ["L", 1, 5],
        ...seq(n).map((i): Piece => ["R", 1, 0, i > 0 && i < n - 1]),
        ["T", 1, 1],
      ];
      return see(
        ribbon("假设两条同源体的 R 都在 L 和 T 之间", [
          ["甲", row(copies)],
          ["乙", row(4 - copies)],
        ]),
        copies === 2
          ? "两条各有两份 R，没有一份两侧都是 R。"
          : (copies === 3 ? "甲" : "乙") + "有一份 R 夹在另两份 R 之间。",
        "四份总量不变，三加一和二加二却给出了不同的相邻关系。局部环境可能影响表达，仅凭拷贝总数还推不出小眼数。",
      );
    },
  },
  "C06-U03/4": {
    title: "都只剩一份拷贝，为什么表达量可以不同？",
    axes: [
      choose("拷贝状态", ["两份都在", "缺母源", "缺父源"], 1),
      choose("原有表达", ["仅母源", "仅父源", "双亲均表达"]),
    ],
    show([loss, mode]) {
      const rows: [string, string[]][] = [];
      let active = 0;
      for (const i of [0, 1]) {
        const on = mode === 2 || mode === i,
          missing = loss === i + 1;
        const expressed = on && !missing;
        if (expressed) active++;
        rows.push([
          i ? "父源" : "母源",
          [on ? "原表达*" : "原沉默", missing ? "缺失" : "保留", expressed ? "1 份*" : "0 份"],
        ]);
      }
      return see(
        flow("假设每个活跃拷贝贡献一份表达量", rows),
        "保留 " + (loss ? 1 : 2) + " 份拷贝，表达量合计 " + active + " 份。",
        "只看同一种细胞中的一个假想标记，假设保留的拷贝维持原有状态。" +
          (mode === 2
            ? "双亲的拷贝原来都活跃，少掉任意一方都会少一份表达量。"
            : (mode ? "父源" : "母源") + "拷贝是唯一表达来源。失去它时，另一方即便仍在也保持沉默。"),
      );
    },
  },
  "C06-U04/2": {
    title: "后代里看不到重组型，还能排除环内交换吗？",
    axes: [range("环内单交换", 0, 8, 1, 3, "组")],
    show([events]) {
      const lost = 2 * events;
      return see(
        dots(
          "假设记录倒位杂合体的 8 个四分体",
          ["亲本型", "失衡重组型"],
          [
            ["形成时", [32 - lost, lost]],
            ["可计数", [32 - lost, 0]],
          ],
        ),
        "形成 " + lost + " 个失衡重组产物，能计数的 " + (32 - lost) + " 个全是亲本型。",
        "假设其余组无交换，失衡产物都不计入，亲本型全部保留。" +
          (events
            ? "每次环内单交换只涉及两条非姐妹单体。重组型已形成，后来才从统计中消失。"
            : "这次确实没有交换。仅凭重组型为零，仍无法与交换后失衡产物全部丢失的情况区分。"),
      );
    },
  },
  "C06-U04/3": {
    title: "双杂合子在合子中只占一半，怎样在存活者中占全部？",
    axes: [choose("纯合致死条件", ["只有 aa", "只有 bb", "aa 或 bb"], 2)],
    show([rule]) {
      const aa = rule === 1 ? 1 : 2,
        bb = rule === 0 ? 1 : 2;
      return see(
        field(
          "双方均为 aB/Ab，列从左到右为 aB、Ab",
          ["双杂合存活", "纯合存活", "不存活"],
          [
            ["aB", [aa, 0]],
            ["Ab", [0, bb]],
          ],
          [
            [0, 1],
            [1, 0],
          ],
        ),
        "双杂合的两格都留下，在存活者中占" + (rule === 2 ? "全部。" : "三分之二。"),
        "假设有效重组为零，两种配子等频且随机结合。对角线上两格分别为 aaBB、AAbb。" +
          (rule === 2
            ? "两格都不存活，余下的两种配对方向都给出 AaBb。"
            : (rule === 0 ? "AAbb" : "aaBB") + " 也能存活，分母要把这格算进去。"),
      );
    },
  },
  "C06-U05/4": {
    title: "仍是两条染色体，短臂和长臂还各有两份吗？",
    axes: [choose("乙的两臂", ["普通 p、q", "等臂 p、p", "等臂 q、q"], 2)],
    show([kind]) {
      const armPair = (p: number): Piece[] => {
        const row: Piece[] = [];
        if (p) row.push(["", 1, 6]);
        row.push(p ? ["p", 2, 0] : ["q", 3, 1], ["●", 1, 5], p === 2 ? ["p", 2, 0] : ["q", 3, 1]);
        if (p === 2) row.push(["", 1, 6]);
        return row;
      };
      const p = [1, 2, 0][kind];
      return see(
        ribbon("假设短臂 p 长两格、长臂 q 长三格", [
          ["甲", armPair(1)],
          ["乙", armPair(p)],
        ]),
        "两条合计，p 臂 " + (1 + p) + " 份，q 臂 " + (3 - p) + " 份。",
        "圆点表示着丝粒。每一臂各算一份，条带宽度只表示示意长度。" +
          (kind
            ? "乙两侧都是 " + (kind === 1 ? "p" : "q") + " 臂，另一种臂只剩甲的一份。"
            : "甲和乙各贡献一条短臂和一条长臂。"),
      );
    },
  },
  "C06-U06/2": {
    title: "两极的条数相同，能保证每种染色体都均分吗？",
    axes: [choose("同源四倍体分离", ["全都均分", "一种三比一", "两种反向分"], 2)],
    show([pattern]) {
      const first = [2, pattern ? 3 : 2, pattern === 2 ? 1 : 2, 2];
      const second = first.map((n) => 4 - n);
      const focus: [number, number][] = [];
      first.forEach((n, i) => {
        if (n !== 2) focus.push([0, i], [1, i]);
      });
      return see(
        field(
          "假设 x 为 4，从左到右依次为 1 至 4 号",
          ["1 条", "2 条", "3 条"],
          [
            ["甲极", first.map((n) => n - 1)],
            ["乙极", second.map((n) => n - 1)],
          ],
          focus,
        ),
        "甲极 " +
          sum(first) +
          " 条，乙极 " +
          sum(second) +
          " 条。" +
          (pattern ? "两极都失衡。" : "两极各得两个完整基本组。"),
        "减Ⅰ前每种都有四条同源染色体。" +
          [
            "四种都按二比二分离，甲乙两极每种各得两条。",
            "2 号按三比一分离，其余三种照常均分，两极总数也随之不同。",
            "2 号和 3 号都按三比一分离，方向相反。多一条和少一条在总数中抵消，按编号核对才看得出来。",
          ][pattern],
      );
    },
  },
  "C06-U07/0": {
    title: "都比正常少两条，为什么有的还会留下单价体？",
    axes: [range("另一条的编号", 1, 4, 1, 2, "号")],
    show([other]) {
      const counts = seq(4).map((i) => 2 - Number(i === 0) - Number(i + 1 === other));
      return see(
        bars(
          "假设 2n 为 8，先少一条 1 号，再少一条",
          "条",
          counts.map((n, i) => [i + 1 + " 号", n]),
          counts.flatMap((n, i) => (n < 2 ? [i] : [])),
        ),
        other === 1
          ? "共 6 条，1 号整对缺少，属于缺体。"
          : "共 6 条，1 号和 " + other + " 号各少一条，属于双单体。",
        "假设只在同一编号内配对。" +
          (other === 1
            ? "其余三对都完整，可形成三个二价体，没有落单的染色体。"
            : "另外两对能形成两个二价体，各剩一条的两个编号都找不到伙伴，留下两个单价体。"),
      );
    },
  },
  "C06-U07/1": {
    title: "平均每个细胞有两份，能排除嵌合吗？",
    axes: [choose("有丝分裂不分离", ["没有发生", "第一轮", "第二轮甲支", "第二轮乙支"], 2)],
    show([event]) {
      const first = event === 1 ? [3, 1] : [2, 2];
      const nodes: Limb[] = [["2 份", -1, 5]];
      for (const [i, count] of first.entries()) {
        const parent = nodes.length;
        nodes.push([
          (i ? "乙 " : "甲 ") + count + " 份",
          0,
          count === 2 ? 5 : count === 3 ? 0 : 2,
          count !== 2,
        ]);
        for (const n of event === 2 + i ? [3, 1] : [count, count]) {
          nodes.push([n + " 份", parent, n === 2 ? 5 : n === 3 ? 0 : 2, n !== 2]);
        }
      }
      return see(
        lineage("假设连续分裂两轮，只数一个编号", nodes),
        "四个末端细胞合计 8 份，其中 " + (event === 0 ? 0 : event === 1 ? 4 : 2) + " 个细胞偏离两份。",
        "假设四个细胞都保留且等权。" +
          (event === 0
            ? "两轮都正常，四个细胞逐个看也是两份。"
            : "一对姐妹同去一极，两支分别多一份和少一份，合计不变。" +
              (event === 1
                ? "两支再各分一次，差异传到全部末端细胞。"
                : "直到第二轮才出错，另一支的两个细胞仍各有两份。")),
      );
    },
  },
};
