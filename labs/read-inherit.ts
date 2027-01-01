import { dihybrid, fmt, percent, seq } from "./math.ts";
import { chiTail } from "./mendel-math.ts";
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
  tracks,
  type Piece,
  type Readings,
} from "./read-kit.ts";

const gametes = ["AB", "Ab", "aB", "ab"];
const partners = ["AaBb", "Aabb", "aabb"];
const versions = ["甲", "乙", "丙", "丁", "戊", "己"];

export const inheritReadings: Readings = {
  "C01-U01/3": {
    title: "两组豌豆一样高，能说明品系相同吗？",
    axes: [choose("和甲系向阳组比较", ["甲系背阴", "乙系向阳", "乙系背阴"], 2)],
    show([other]) {
      const height = [12, 24, 18][other];
      return see(
        bars(
          "假设同龄植株的平均株高",
          "厘米",
          [
            ["甲系向阳", 18],
            [["甲系背阴", "乙系向阳", "乙系背阴"][other], height],
          ],
          [1],
        ),
        ["同一品系，背阴组矮 6 厘米。", "同在向阳处，乙系高 6 厘米。", "两组都是 18 厘米，品系却不同。"][other],
        [
          "两组都是甲系。若其他条件可比，这个差值反映光照的影响。仅凭高矮不能断定遗传信息不同。",
          "两组的光照相同。若其他条件也可比，可以进一步追查品系间的遗传差异。",
          "品系和光照一起变了。换看同在向阳处的两组，就能发现相同株高掩盖了品系间的差别。",
        ][other],
      );
    },
  },
  "C01-U02/1": {
    title: "亲本各占一半，下一代还会各占一半吗？",
    axes: [range("每个甲型亲本留下的后代", 0, 4, 1, 3, "个")],
    show([n]) {
      const a = 4 * n;
      return see(
        dots(
          "假设两型都原样传给后代",
          ["甲型", "乙型"],
          [
            ["亲代", [4, 4]],
            ["子代", [a, 8]],
          ],
        ),
        `子代中甲型占 ${a}/${a + 8}，${n === 2 ? "仍为一半" : n < 2 ? "低于一半" : "高于一半"}。`,
        `每个乙型亲本留下 2 个后代，甲型留下 ${n} 个。` +
          (n === 2
            ? "两型的繁殖贡献相同，群体组成保持不变。"
            : "甲乙差异在亲代已经存在。两型留下的后代数不同，就能改变群体组成，无须假定亲本先改变自身性状。"),
      );
    },
  },
  "C01-U03/2": {
    title: "同一份配子，换个亲本排列还算重组吗？",
    axes: [choose("原有组合", ["AB 与 ab", "Ab 与 aB"]), choose("读到的配子", gametes, 1)],
    show([phase, index]) {
      const first = gametes[phase],
        second = gametes[3 - phase],
        read = gametes[index];
      const source = (i: number) => (read[i] === first[i] ? 0 : 1);
      const strip = (pair: string, row: number): Piece[] =>
        [0, 1].map((i) => [pair[i], 1, row, row === source(i)]);
      const recombinant = source(0) !== source(1);
      return see(
        ribbon("同色代表同一条原染色体", [
          ["同源甲", strip(first, 0)],
          ["同源乙", strip(second, 1)],
          [
            "配子",
            [
              [read[0], 1, source(0)],
              [read[1], 1, source(1)],
            ],
          ],
        ]),
        `${read} 是${recombinant ? "重组型" : "亲本型"}。`,
        `原有组合是 ${first} 和 ${second}。` +
          (recombinant
            ? "配子中的两个标记分属原来的两条同源染色体。判断重组先看来源，不能只挑数量少的两类。"
            : "这两个标记原本就在一起。仅凭两端仍是原组合，不能断言区间内从未发生交换。"),
      );
    },
  },
  "C01-U04/1": {
    title: "双链中 A 的份额变了，哪几份必须跟着变？",
    axes: [range("全部碱基中 A 所占比例", 0, 50, 5, 30, "%")],
    show([a]) {
      const g = 50 - a;
      const present = (items: Piece[]) => items.filter(([, span]) => span > 0);
      return see(
        ribbon("假设标准双链 DNA 的碱基组成", [
          [
            "按配对",
            present([
              ["A＋T", 2 * a, 0],
              ["G＋C", 2 * g, 1],
            ]),
          ],
          [
            "按种类",
            present([
              ["A", a, 0, true],
              ["T", a, 0],
              ["G", g, 1],
              ["C", g, 1],
            ]),
          ],
        ]),
        `A 和 T 各占 ${a}%，G 和 C 各占 ${g}%。`,
        `只统计两条链合在一起的组成。A 与 T 配对，G 与 C 配对。扣去 A 与 T 共占的 ${2 * a}%，余下的 ${2 * g}% 由 G 与 C 平分。`,
      );
    },
  },
  "C01-U04/2": {
    title: "每个基因都只对应一种蛋白质吗？",
    axes: [choose("假设观察到", ["核糖体 RNA", "一种 mRNA", "两种 mRNA"], 2)],
    show([mode]) {
      return see(
        flow(
          "从同一基因读到的产物",
          mode === 0
            ? [["甲", ["基因", "功能 RNA*", "—"]]]
            : [
                ["甲", ["基因", "mRNA 甲", "多肽甲*"]],
                ...(mode === 2 ? [["乙", ["同一基因", "mRNA 乙", "多肽乙*"]] as [string, string[]]] : []),
              ],
        ),
        ["功能产物是 RNA。", "图中只有一种多肽。", "一个基因对应两种不同的多肽。"][mode],
        [
          "图中横线表示没有翻译这一步。核糖体 RNA 本身就是功能产物。",
          "这份记录中，信使 RNA 经翻译产生多肽。仅凭这一条路径，不能推断每个基因都编码一种酶。",
          "这里假设同一基因产生的两种信使 RNA 编码不同的多肽。两条路径共用一个起点，不能按多肽种数去数基因。",
        ][mode],
      );
    },
  },
  "C01-U05/0": {
    title: "只看后期花瓣，能认出表达的时间和部位吗？",
    axes: [choose("补全其余记录", ["甲组", "乙组", "丙组"])],
    show([record]) {
      const petal = record === 2 ? [8, 8, 8] : [1, 2, 8];
      const leaf = record === 1 ? [1, 2, 8] : [1, 1, 1];
      return see(
        plot(
          "假设同一基因的转录本相对量",
          ["早期", "中期", "后期"],
          [
            ["花瓣", petal],
            ["叶片", leaf],
          ],
          2,
          "单位",
        ),
        ["只有后期花瓣达到 8 单位。", "花瓣和叶片在后期都达到 8 单位。", "花瓣在三个时期都是 8 单位。"][record],
        "三组的后期花瓣读数完全相同。" +
          [
            "沿花瓣的曲线比较时期，再与同期叶片比较，才能看出这份记录的时间和组织差异。",
            "两条线重合。只看花瓣会漏掉叶片也出现了同样的变化。",
            "花瓣与叶片有差别，花瓣自身却没有后期升高的迹象。",
          ][record],
      );
    },
  },
  "C01-U05/2": {
    title: "A 的频率相同，紫花的比例也相同吗？",
    axes: [range("十株中的 AA 株数", 0, 5, 1, 2, "株")],
    show([pure]) {
      const purple = 10 - pure;
      return see(
        field(
          "假设每列一株，共有十份 A 和十份 a",
          ["A", "a", "紫花", "白花"],
          [
            ["一份", seq(10).map((i) => (i < purple ? 0 : 1))],
            ["另一份", seq(10).map((i) => (i < pure ? 0 : 1))],
            ["花色", seq(10).map((i) => (i < purple ? 2 : 3))],
          ],
        ),
        `A 占 50%，紫花占 ${purple * 10}%。`,
        `假设 A 完全显性。${pure} 株 AA、${10 - 2 * pure} 株 Aa 和 ${pure} 株 aa 合计仍有 10 份 A。两份 A 集中到一株时，只能算一株紫花。`,
      );
    },
  },

  "C02-U01/0": {
    title: "一条染色体上有三个标记，该比哪两个字母？",
    axes: [choose("父方这条的标记", ["aBC", "Abc", "abc"]), choose("查看基因座", ["A", "B", "C"])],
    show([which, locus]) {
      const mother = "ABC",
        father = ["aBC", "Abc", "abc"][which];
      const mark = (s: string) => s.split("").map((v, i) => v + (i === locus ? "*" : ""));
      const gene = mother[locus] + father[locus];
      return see(
        tracks("一对同源染色体上的三个位置", [
          ["母源", mark(mother)],
          ["父源", mark(father)],
          ["对照", seq(3).map((i) => (mother[i] === father[i] ? "同" : "异*"))],
        ]),
        `${mother[locus]} 位点是 ${gene}，属于${mother[locus] === father[locus] ? "纯合" : "杂合"}。`,
        `上下对齐的 ${mother[locus]} 和 ${father[locus]} 才是同一位置的两份。横向相邻的字母表示不同位置，不能拿来判断这个位点是否纯合。`,
      );
    },
  },
  "C02-U02/3": {
    title: "把全黄的 F₁ 也算进来，绿粒比例会怎样？",
    axes: [range("混入的 F₁ 黄粒", 4, 24, 4, 8, "粒")],
    show([extra]) {
      return see(
        dots(
          "假设 F₂ 有 18 粒黄、6 粒绿",
          ["F₂ 黄", "F₂ 绿", "F₁ 黄"],
          [
            ["只数 F₂", [18, 6, 0]],
            ["混合两代", [18, 6, extra]],
          ],
        ),
        `绿粒在 F₂ 中占 25%，混算后约占 ${percent(6 / (24 + extra), 2)}。`,
        `两行的绿粒都是 6 粒。混入上一代后，分母从 24 粒变成 ${24 + extra} 粒。要回答 F₂ 的问题，只能用第一行。`,
      );
    },
  },
  "C02-U03/4": {
    title: "见皱粒的家系比例等于皱粒比例吗？",
    axes: [range("有皱粒的家系", 0, 4, 1, 2, "个"), range("每家记录的种子", 4, 12, 4, 8, "粒")],
    show([families, seeds]) {
      return see(
        dots(
          "假设四株平滑 F₂ 各有一行 F₃ 记录",
          ["平滑", "皱褶"],
          ["甲", "乙", "丙", "丁"].map((label, i) => {
            const wrinkled = Number(i < families);
            return [label, [seeds - wrinkled, wrinkled]];
          }),
        ),
        `见皱粒的家系占 ${families}/4，皱粒占 ${families}/${4 * seeds}。`,
        "这里每个出现皱粒的家系恰好有一粒皱粒。按家系数，每株亲本只算一次。按种子数，每个点都要算。" +
          (families < 4
            ? "一行全平滑，仍不能排除亲本是 Aa。"
            : "在完全显性、正常分离且无新突变时，四株平滑亲本都能传出 a。"),
      );
    },
  },
  "C02-U04/0": {
    title: "黄粒和圆粒各占 3/4，黄圆一定占 9/16 吗？",
    axes: [range("黄圆粒数", 8, 12, 1, 9, "粒")],
    show([both]) {
      const row = (round: number) => seq(4).map((i) => Number(i >= round));
      return see(
        field(
          "假设每格一粒，黄粒和圆粒各 12 粒",
          ["圆粒", "皱粒"],
          [
            ["黄①", row(4)],
            ["黄②", row(4)],
            ["黄③", row(both - 8)],
            ["绿", row(12 - both)],
          ],
        ),
        `黄圆 ${both} 粒，黄皱 ${12 - both} 粒，绿圆 ${12 - both} 粒，绿皱 ${both - 8} 粒。`,
        "上三行是黄粒。圆粒从绿行移到黄行时，两种性状各自的总数都没变。" +
          (both === 9
            ? "这次黄圆恰好有 9 粒，符合独立模型的期望，单批记录仍不足以证明独立。"
            : "黄圆却不等于独立模型预期的 9 粒。只看两个合计数，无法知道同一粒上两项性状怎样搭配。"),
      );
    },
  },
  "C02-U05/1": {
    title: "恰有一项显性，要相加的是哪两条枝？",
    axes: [choose("与 AaBb 相交的亲本", partners)],
    show([other]) {
      const cells = dihybrid("AaBb", partners[other]).cells.flat();
      const count = (a: boolean, b: boolean) =>
        cells.filter((g) => g.includes("A") === a && g.includes("B") === b).length;
      const both = count(true, true),
        onlyA = count(true, false);
      const onlyB = count(false, true),
        neither = count(false, false);
      return see(
        lineage("先分 A 位点，再分 B 位点", [
          ["16 份", -1],
          [`A_ ${both + onlyA}`, 0, 0],
          [`B_ ${both}`, 1, 5],
          [`bb ${onlyA}`, 1, 1, true],
          [`aa ${onlyB + neither}`, 0, 0],
          [`B_ ${onlyB}`, 4, 1, true],
          [`bb ${neither}`, 4, 5],
        ]),
        `A_bb 占 ${onlyA}/16，aaB_ 占 ${onlyB}/16，合计 ${onlyA + onlyB}/16。`,
        "假设两位点独立、分离正常、随机受精、各型等存活，两项均完全显性且可分辨。每层的数字都按全部 16 份计。两条亮枝各有一项显性，彼此互斥。",
      );
    },
  },
  "C02-U05/3": {
    title: "四粒种子中恰有几粒皱褶，可以有多少种排法？",
    axes: [range("恰有皱粒", 0, 4, 1, 2, "粒")],
    show([k]) {
      const orders = seq(16)
        .map((mask) => seq(4).map((i) => (mask >> (3 - i)) & 1))
        .filter((row) => row.filter(Boolean).length === k);
      const weight = 3 ** (4 - k);
      return see(
        field(
          "Aa 自交，每行是一种先后顺序",
          ["平滑", "皱褶"],
          orders.map((row, i) => [`排法${i + 1}`, row]),
        ),
        `共 ${orders.length} 种排法，合计概率为 ${weight * orders.length}/256。`,
        `假设各粒独立，皱粒概率为 1/4，平滑为 3/4。每行都有 ${k} 粒皱、${4 - k} 粒平滑，单行概率为 ${weight}/256。` +
          (orders.length === 1 ? "四粒外形相同，只有一种排法。" : "不同顺序互斥，要把每行的概率相加。"),
      );
    },
  },
  "C02-U06/3": {
    title: "同样的 χ² 值，换个自由度还会拒绝原比例吗？",
    axes: [choose("预先给定的类别数", ["两类", "四类"]), range("χ² 统计量", 0, 10, 1, 5)],
    show([four, x]) {
      const df = four ? 3 : 1;
      const values = seq(11).map((i) => Number((100 * chiTail(i, df)).toFixed(3)));
      const reject = values[x] < 5;
      return see(
        plot("χ² 与右尾概率，横线为 5%", seq(11).map(String), [[`自由度 ${df}`, values]], x, "%", 5),
        `χ² 为 ${x} 时，右尾概率${x === 0 ? "为" : "约为"} ${values[x]}%，${reject ? "拒绝" : "不拒绝"}原比例。`,
        `假设独立计数，各格期望数至少为 5。总数固定，${four ? 4 : 2} 类有 ${df} 个自由度。` +
          (x === 0
            ? "统计量不小于零，所以右尾包含全部概率。"
            : "原比例成立时，右尾表示偏差至少这么大的机会。") +
          "显著性水平预先定为 0.05。",
      );
    },
  },
  "C02-U07/2": {
    title: "父亲的 X 传给谁，谁会表现隐性性状？",
    axes: [choose("父方", ["X⁺Y", "XᵐY"], 1), choose("母方", ["X⁺X⁺", "X⁺Xᵐ", "XᵐXᵐ"], 1)],
    show([father, mother]) {
      const x = father ? "Xᵐ" : "X⁺";
      const one = mother === 2 ? "Xᵐ" : "X⁺",
        two = mother ? "Xᵐ" : "X⁺";
      const daughters = father * mother;
      return see(
        lineage("虚构家系，先分父方传出的 X 和 Y", [
          [x + "Y", -1],
          ["女儿 " + x, 0, 0],
          [one + x, 1, 0, daughters === 2],
          [two + x, 1, 0, daughters >= 1],
          ["儿子 Y", 0, 1],
          [one + "Y", 4, 1, mother === 2],
          [two + "Y", 4, 1, mother >= 1],
        ]),
        `女儿中 ${daughters}/2 表现，儿子中 ${mother}/2 表现。`,
        "假设 X 非同源区的 m 完全隐性且完全外显，无新突变，双方独立等概率传递。每对末枝分别配上母方的两份 X，标出表现者。" +
          (father ? "女儿都得到父方的 Xᵐ，儿子的 X 只来自母方。" : "女儿都有父方的 X⁺，儿子从父方得到 Y。"),
      );
    },
  },
  "C02-U08/1": {
    title: "中间型归在哪一侧，会把比值推多远？",
    axes: [range("四株中间型中暂归双侧的株数", 0, 4, 1, 2, "株")],
    show([left]) {
      const bilateral = 12 + left,
        radial = 8 - left;
      return see(
        dots(
          "假设另一批有 20 株，保留三类记录",
          ["双侧", "辐射", "中间型"],
          [
            ["原记录", [12, 4, 4]],
            ["暂分两类", [bilateral, radial, 0]],
          ],
        ),
        `双侧与辐射之比为 ${bilateral}∶${radial}，约为 ${fmt(bilateral / radial)}∶1。`,
        `暂归辐射的中间型有 ${4 - left} 株。只改归类，比值就能从 1.5∶1 变到 4∶1。应预先写明判据，不能按哪个结果最接近预期来选分法。`,
      );
    },
  },

  "C03-U01/1": {
    title: "平均色素量相同，花瓣看起来也相同吗？",
    axes: [choose("杂合子花瓣", ["均匀浅色", "深边白心", "白边深心"], 1)],
    show([pattern]) {
      return see(
        field(
          "假设花瓣分成 48 个等面积小格",
          ["深色 2", "浅色 1", "无色 0"],
          seq(6).map((r) => [
            `第${r + 1}行`,
            seq(8).map((c) => {
              if (pattern === 0) return 1;
              const edge = r === 0 || r === 5 || c === 0 || c === 7;
              return edge === (pattern === 1) ? 0 : 2;
            }),
          ]),
        ),
        pattern === 0 ? "各格都是 1 单位，颜色均匀居中。" : "深色与无色各占一半，平均仍为 1 单位。",
        "假设两纯合亲本分别全深、全白，图例数字是每格色素量。" +
          (pattern === 0
            ? "杂合子各处都介于两亲本之间，符合不完全显性。"
            : `${pattern === 1 ? "边缘" : "中央"}的 24 格像深色亲本，另 24 格像白色亲本。这种分区符合镶嵌显性，不能据此断定两区的细胞基因型不同。`),
      );
    },
  },
  "C03-U02/0": {
    title: "少了 YY 这一类，Yy 在存活者中占多少？",
    axes: [range("假设存活的 YY", 0, 8, 1, 0, "只")],
    show([surviving]) {
      return see(
        dots(
          "假设 Yy 双亲的 32 个合子恰按 1∶2∶1 分配",
          ["YY", "Yy", "yy"],
          [
            ["受精时", [8, 16, 8]],
            ["计数时", [surviving, 16, 8]],
          ],
        ),
        `存活者中 Yy 占 16/${24 + surviving}，${surviving === 0 ? "即 2/3" : surviving === 8 ? "即 1/2" : "约为 " + percent(16 / (24 + surviving), 2)}。`,
        "假设 Yy 和 yy 都存活。两行的 Yy 数量相同，变化的是分母。" +
          (surviving === 0
            ? "此时符合 YY 全部致死的模型，黄色 Yy 与非黄色 yy 之比为 2∶1。"
            : "这是保留部分或全部 YY 的对照，不能再用完全致死时的 2∶1 来计算存活者的组成。"),
      );
    },
  },
  "C03-U02/1": {
    title: "多一个等位基因，能多出几种杂合型？",
    axes: [range("群体中的版本数", 1, 6, 1, 4, "种")],
    show([n]) {
      const names = versions.slice(0, n);
      const added = n - 1,
        het = (n * added) / 2;
      return see(
        field(
          "行列按同一顺序排列，每格配成两份",
          ["纯合", "杂合", "次序重复"],
          names.map((name, r) => [name, seq(n).map((c) => (c === r ? 0 : c > r ? 1 : 2))]),
          seq(added).map((i) => [i, added]),
        ),
        `${n} 种纯合型和 ${het} 种杂合型，合计 ${n + het} 种。`,
        "假设二倍体的所有组合都可行，互换亲本来源只算一种。" +
          (n === 1
            ? "只有甲一种版本，只能配成甲甲。"
            : `新增的${names[added]}可以和前面 ${added} 个版本各配一次。框出的 ${added} 格就是新增的杂合型，最后一行的相反次序不再重复计数。`),
      );
    },
  },
  "C03-U03/3": {
    title: "表型比例相同，能看出哪个位点遮盖了另一个吗？",
    axes: [choose("起遮盖作用的位点", ["A 位点", "B 位点"], 1), choose("遮盖条件", ["隐性纯合", "带显性版本"])],
    show([locus, dominant]) {
      const mask = (locus ? ["bb", "B_"] : ["aa", "A_"])[dominant];
      const other = locus ? "A" : "B";
      const group = (r: number, c: number) => {
        const [atMask, atOther] = locus ? [c, r] : [r, c];
        if (atMask < 3 === Boolean(dominant)) return 0;
        return atOther < 3 ? 1 : 2;
      };
      return see(
        field(
          "AaBb 自交，四列依次是 BB、Bb、Bb、bb",
          ["遮盖色", "另一位点显性", "另一位点隐性"],
          ["AA", "Aa①", "Aa②", "aa"].map((label, r) => [label, seq(4).map((c) => group(r, c))]),
        ),
        `${mask} 遮盖 ${other} 位点，${dominant ? "遮盖色占 12 份，另两色占 3 份和 1 份。" : "另两色占 9 份和 3 份，遮盖色占 4 份。"}`,
        `假设两位点独立，正常分离、随机受精且等存活。16 格等可能。${mask} 所在的${locus ? "整列" : "整行"}都呈同一颜色。只交换两个位点的角色，色块换了位置，比例却不变。`,
      );
    },
  },
  "C03-U04/2": {
    title: "两个白花纯系各传一份，能补齐两种功能吗？",
    axes: [choose("甲系缺少", ["A 功能", "B 功能"]), choose("乙系缺少", ["A 功能", "B 功能"], 1)],
    show([first, second]) {
      const copy = (missing: number, number: string): Piece[] =>
        ["A", "B"].map((name, i) => (i === missing ? [name.toLowerCase() + number, 1, 5] : [name, 1, 1, true]));
      const restored = first !== second;
      const gap = first ? "B" : "A";
      return see(
        ribbon("左列是 A 位点，右列是 B 位点", [
          ["甲传", copy(first, "¹")],
          ["乙传", copy(second, "²")],
          [
            "F₁",
            ["A", "B"].map((name, i) =>
              i === first && i === second ? ["缺 " + name, 1, 5] : ["有 " + name, 1, 1, true],
            ),
          ],
        ]),
        restored ? "两种功能都有，F₁ 恢复紫花。" : `仍缺 ${gap} 功能，F₁ 开白花。`,
        "假设每系只缺一项功能，一份正常拷贝就够，且无基因内互补。" +
          (restored
            ? `甲传来正常的 ${first ? "A" : "B"}，乙传来正常的 ${gap}。两系的缺陷在不同基因上。`
            : `上标区分两个失功能版本。它们都在 ${gap} 位点，虽是杂合，也没有正常的 ${gap} 拷贝。`),
      );
    },
  },
  "C03-U05/1": {
    title: "两组的外显率相同，大斑所占比例也相同吗？",
    axes: [range("乙组有大斑的个体", 0, 16, 1, 12, "只")],
    show([large]) {
      return see(
        dots(
          "假设两组各有 20 只同龄 Gg 个体",
          ["无斑", "小斑", "大斑"],
          [
            ["甲组", [4, 12, 4]],
            ["乙组", [4, 16 - large, large]],
          ],
        ),
        `两组外显率都是 80%。在有斑者中，大斑在甲组占 25%，乙组占 ${percent(large / 16, 2)}。`,
        "有斑就算表现，两组都是 16 只占全部 20 只。比较表现度时只看这 16 只。" +
          (large === 4 ? "这时两组的小斑和大斑数也相同。" : "小斑和大斑的构成不同，外显率反映不出这项差别。"),
      );
    },
  },
  "C03-U05/3": {
    title: "只比较两端的环境，会漏掉哪种差别？",
    axes: [range("乙型在中等光照下的叶色评分", 2, 10, 1, 8, "分")],
    show([middle]) {
      return see(
        plot(
          "假设同龄植株在三档光照下的平均叶色评分",
          ["弱", "中", "强"],
          [
            ["甲型", [2, 4, 6]],
            ["乙型", [4, middle, 8]],
          ],
          1,
          "分",
        ),
        middle === 6
          ? "三个环境下，乙型都比甲型高 2 分。"
          : `中等光照下，${middle === 4 ? "两型同分" : middle > 4 ? "乙型高 " + (middle - 4) + " 分" : "甲型高 " + (4 - middle) + " 分"}。`,
        "假设除光照外其他环境相同，均值已知。弱光和强光下，乙型都高 2 分。" +
          (middle === 6
            ? "两条线平行，在这个评分尺度上没有显示互作。"
            : "中间一档的差距变了，两种基因型对光照变化的反应不同，提示基因型与环境互作。"),
      );
    },
  },
  "C03-U06/0": {
    title: "两处增效大小不同，株高还只有五级吗？",
    axes: [range("每份 B 增高", 1, 3, 1, 1, "厘米")],
    show([step]) {
      const levels = seq(3 + 2 * step).map(() => 0);
      for (const g of dihybrid("AaBb", "AaBb").cells.flat()) {
        const extra = g.split("").reduce((s, v) => s + (v === "A" ? 1 : v === "B" ? step : 0), 0);
        levels[extra]++;
      }
      return see(
        bars(
          "假设基础株高 40 厘米，每份 A 增高 1 厘米",
          "份",
          levels.map((n, i) => [`${40 + i} 厘米`, n]),
        ),
        `16 份等可能的组合分成 ${levels.length} 级，比例为 ${levels.join("∶")}。`,
        "假设 AaBb 自交，独立分配、正常分离、随机受精且等存活，忽略环境差异。" +
          (step === 1
            ? "AAbb、AaBb 和 aaBB 都增高 2 厘米，合在中间一级。"
            : `AAbb、AaBb 和 aaBB 分别增高 2、${step + 1} 和 ${2 * step} 厘米。即使大写字母一样多，株高也会分开。`),
      );
    },
  },
  "C03-U06/3": {
    title: "叶绿体标记会和核基因 A 一起分离吗？",
    axes: [choose("母本", ["甲 Aa", "乙 aa"]), choose("带星形叶绿体标记的亲本", ["甲 Aa", "乙 aa"])],
    show([mother, star]) {
      const fromMother = mother === star;
      const mark = fromMother ? "★" : "";
      return see(
        lineage(
          "假设叶绿体只随母本传递，★ 表示有标记",
          mother === 0
            ? [
                ["母 Aa" + mark, -1],
                ["卵 A" + mark, 0, 0],
                ["Aa" + mark, 1, 0, fromMother],
                ["卵 a" + mark, 0, 1],
                ["aa" + mark, 3, 1, fromMother],
              ]
            : [
                ["母 aa" + mark, -1],
                ["卵 a" + mark, 0, 1],
                ["Aa" + mark, 1, 0, fromMother],
                ["aa" + mark, 1, 1, fromMother],
              ],
        ),
        `子代中 Aa 和 aa 的概率各为 1/2，${fromMother ? "两类都带星" : "两类都不带星"}。`,
        `假设带星亲本的叶绿体全带标记，核位点正常分离、随机受精且等存活。${mother ? "父本甲传 A 或 a" : "母本甲的卵含 A 或 a"}，机会各半。标记只看母本，${fromMother ? "母本带星，每个卵都带星" : "星在父本一方，卵中没有星"}。`,
      );
    },
  },
};
