import { cross, dihybrid, fmt, percent, seq, sum } from "./math.ts";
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
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

// An AaBb self cross has 16 equally likely paths, including repeated genotypes.
const self = dihybrid("AaBb", "AaBb");
const grid = self.cells.map((row) => row.map((g) => g.replace(/[ab]/g, "").length));

export const traitsReadings: Readings = {
  "C14-U01/2": {
    title: "哪几格能凑出同一高度？",
    axes: [range("增效拷贝数", 0, 4, 1, 2, "份")],
    show([k]) {
      const hit = self.cells.flatMap((row, i) => row.filter((_, j) => grid[i][j] === k));
      const counts = [...new Set(hit)].map((g) => `${g} 占 ${hit.filter((v) => v === g).length} 格`);
      return see(
        field(
          "AaBb 自交，列依次为 AB、Ab、aB、ab",
          ["少于目标", "恰好相同", "多于目标"],
          grid.map((row, i) => [self.x[i], row.map((n) => 1 + Math.sign(n - k))]),
        ),
        `${k} 份对应 ${hit.length}/16，概率为 ${percent(hit.length / 16, 2)}`,
        `假设独立分离、等效相加且无环境差异。行和列各代表一方的配子，16 格等可能。${counts.join("，")}。`,
      );
    },
  },
  "C14-U02/2": {
    title: "抽到 64 株，重亲本型仍可能一株都没有吗？",
    axes: [range("独立分离的位点数", 2, 5, 1, 3, "个")],
    show([n]) {
      const sizes = seq(8).map((i) => (i + 1) * 16);
      const denominator = 4 ** n;
      const absent = sizes.map((m) => 100 * (1 - 1 / denominator) ** m);
      return see(
        plot(
          "F₂ 株数与重亲本型缺席的概率",
          sizes.map(String),
          [["一株也没有", absent.map((p) => +p.toFixed(2))]],
          3,
          "%",
        ),
        `抽到 64 株仍未见重亲本型的概率约为 ${fmt(absent[3])}%`,
        `假设能准确辨认单侧极端，每株达到重亲本型的概率为 1/${denominator}。独立抽取 64 株，全都落空的概率是单株落空概率的 64 次方。不能把观察频率零代入对数。`,
      );
    },
  },
  "C14-U02/3": {
    title: "毛长与毛重的相关为零，图上还有规律吗？",
    axes: [choose("配对记录", ["甲组", "乙组", "丙组", "丁组"], 2)],
    show([group]) {
      const weights = [
        [2, 3, 4, 5, 6],
        [6, 5, 4, 3, 2],
        [6, 3, 2, 3, 6],
        [4, 4, 4, 4, 4],
      ][group];
      const dx = [-2, -1, 0, 1, 2];
      const dy = weights.map((w) => w - 4);
      const xy = sum(dy.map((v, i) => v * dx[i]));
      const norm = Math.sqrt(sum(dx.map((v) => v ** 2)) * sum(dy.map((v) => v ** 2)));
      return see(
        plot(
          "虚构的五份羊毛样品，横轴为毛长（厘米）",
          ["4", "5", "6", "7", "8"],
          [["毛重", weights]],
          2,
          "克",
          4,
        ),
        norm ? `离差乘积之和为 ${xy}，相关系数 r = ${xy / norm}` : "毛重没有变异，相关系数无定义",
        "毛长均值为 6 厘米，毛重均值为 4 克。" +
          [
            "离均值越远，两项偏离越大且方向一致，五点在同一条上升直线上。",
            "长毛对应较轻的记录，短毛对应较重的记录，五点在同一条下降直线上。",
            "对称位置的毛重相等，毛长离差互为相反数。乘积相消，但中间轻、两端重的规律仍在。",
            "每份样品的毛重都在均值线上。标准差为零，计算相关系数时会除以零。",
          ][group],
      );
    },
  },
  "C14-U03/1": {
    title: "两个品种都增产，就能排除互作吗？",
    axes: [
      range("低肥时乙比甲多产", 1, 3, 1, 1, "吨/公顷"),
      range("乙每升一级的增产量", 0, 3, 1, 1, "吨/公顷"),
    ],
    show([lead, gain]) {
      const a = [3, 5, 7];
      const b = seq(3).map((i) => 3 + lead + i * gain);
      const gap = b[2] - a[2];
      const high = gap === 0 ? "两品种并列" : `${gap > 0 ? "乙" : "甲"}领先 ${Math.abs(gap)} 吨/公顷`;
      return see(
        plot(
          "假设三档肥力下的平均产量",
          ["低肥", "中肥", "高肥"],
          [
            ["甲", a],
            ["乙", b],
          ],
          2,
          "吨/公顷",
        ),
        `高肥时${high}，${gap < 0 ? "排名反转" : gain === 2 ? "两线平行" : "两线不平行"}`,
        `忽略测量误差。肥力每升一级，甲增产 2 吨/公顷，乙增产 ${gain} 吨/公顷。` +
          (gain === 2
            ? "两品种的差距不变，图中未见互作。"
            : "增幅不同就显示品种与肥力有互作，无须等到排名反转。"),
      );
    },
  },
  "C14-U04/2": {
    title: "回归系数相同，换算出的遗传率也相同吗？",
    axes: [choose("先证者与亲属", ["全同胞", "舅甥", "表兄妹"])],
    show([kind]) {
      const nodes: Limb[] = [["共同祖先", -1, 5]];
      const left = kind === 2 ? nodes.push(["姐妹甲", 0, 5]) - 1 : 0;
      const right = kind ? nodes.push([kind === 1 ? "妹妹" : "姐妹乙", 0, 5]) - 1 : 0;
      nodes.push(
        [["先证者", "舅舅", "表兄"][kind], left, 0, true],
        [["同胞", "外甥", "表妹"][kind], right, 1, true],
      );
      const steps = kind + 2;
      const divisor = 2 ** (steps - 1);
      return see(
        lineage("两位共同祖先合为一格", nodes),
        `亲缘系数为 1/${divisor}，估计 h² 约为 ${10 * divisor}%`,
        `假设无近交和其他亲缘。两人之间经每位共同祖先都隔 ${steps} 次传递，两条路径各贡献 1/${2 ** steps}。若仅考虑加性遗传，虚构的回归系数 0.10 要除以两条路径的贡献之和。`,
      );
    },
  },
  "C14-U05/0": {
    title: "按人和按对计算，星斑出现的比例一样吗？",
    axes: [range("两人都有星斑", 0, 8, 1, 2, "对")],
    show([both]) {
      const first = seq(8).map((i) => (i < both || i % 2 === 0 ? 0 : 1));
      const second = first.map((v, i) => (i < both ? 0 : 1 - v));
      return see(
        field(
          "虚构的 8 对双生子，每列一对",
          ["有星斑", "无星斑"],
          [
            ["成员甲", first],
            ["成员乙", second],
          ],
          seq(both).flatMap((i): [number, number][] => [
            [0, i],
            [1, i],
          ]),
        ),
        `成对同现率为 ${percent(both / 8)}，个人出现率为 ${percent((8 + both) / 16, 2)}`,
        `每对至少一人有星斑。两人都有的 ${both} 对各贡献两人，其余 ${8 - both} 对各贡献一人。成对同现率只数整对，分母是 8 对。`,
      );
    },
  },
  "C14-U06/2": {
    title: "每个来源内部都等重，合并后为何有差别？",
    axes: [range("带标记组中的北区植株", 1, 9, 1, 8, "株")],
    show([north]) {
      const marked = 100 + 2 * north;
      const other = 120 - 2 * north;
      return see(
        dots(
          "假设两地各 10 株，每点一株",
          ["北区 120 克", "南区 100 克"],
          [
            ["带标记", [north, 10 - north]],
            ["无标记", [10 - north, north]],
          ],
        ),
        `带标记组平均 ${marked} 克，无标记组平均 ${other} 克`,
        "假设果重只随产地变化。" +
          (marked === other
            ? "两组北区植株各占一半，合并后均值也相同。"
            : `${marked > other ? "带标记" : "无标记"}组中北区植株更多，均值就高出 ${Math.abs(marked - other)} 克。若不分产地，这种差别容易被误归到标记上。`),
      );
    },
  },
  "C14-U07/0": {
    title: "携带者人数相同，变异拷贝数可以差多少？",
    axes: [range("6 名携带者中 AA 的人数", 0, 6, 1, 2, "人")],
    show([homozygotes]) {
      const copies = 6 + homozygotes;
      return see(
        field(
          "虚构的 12 人记录，每列一人",
          ["A", "a"],
          [
            ["第一份", seq(12).map((i) => Number(i >= 6))],
            ["第二份", seq(12).map((i) => Number(i >= homozygotes))],
          ],
        ),
        `携带率为 50%，A 在 24 份拷贝中占 ${copies} 份`,
        `每人有两份常染色体拷贝，同列只要有 A 就算一名携带者。${homozygotes} 名 AA 各有两份 A，${6 - homozygotes} 名 Aa 各有一份。A 的频率为 ${copies}/24，约 ${percent(copies / 24, 2)}。`,
      );
    },
  },
  "C14-U07/1": {
    title: "两组人数都不少，期望数仍会太小吗？",
    axes: [
      choose("病例与对照人数", ["20 和 40", "30 和 30", "40 和 20"]),
      range("合计携带者", 3, 30, 3, 9, "人"),
    ],
    show([split, carriers]) {
      const cases = 20 + split * 10;
      const a = (cases * carriers) / 60;
      const b = carriers - a;
      const items: [string, number][] = [
        ["病例携带", a],
        ["病例未带", cases - a],
        ["对照携带", b],
        ["对照未带", 60 - cases - b],
      ];
      const small = seq(4).filter((i) => items[i][1] < 5);
      return see(
        bars("虚构调查中独立假设下的期望数", "人", items, small),
        small.length ? `有 ${small.length} 格的期望数低于 5 人` : "四格期望数都达到 5 人",
        `假设分组与携带状态独立，病例中期望有 ${cases} × ${carriers}/60 = ${a} 人携带。期望数允许有小数。判断卡方近似是否合适，要逐格核对。`,
      );
    },
  },
  "C14-U08/0": {
    title: "把两种亚型合在一起，标记差异还剩多少？",
    axes: [range("20 例中甲型人数", 4, 16, 4, 8, "人")],
    show([a]) {
      const b = 20 - a;
      const carriers = (3 * a + b) / 4;
      return see(
        dots(
          "虚构记录，每点一人",
          ["携带", "未携带"],
          [
            ["甲型", [(3 * a) / 4, a / 4]],
            ["乙型", [b / 4, (3 * b) / 4]],
            ["合并病例", [carriers, 20 - carriers]],
            ["对照", [5, 15]],
          ],
        ),
        `合并后携带率为 ${5 * carriers}%，比对照高 ${5 * carriers - 25} 个百分点`,
        "甲型有 75% 携带，乙型与对照都为 25%。合并行把前两行的人各算一次。乙型所占份额越大，合并后的比例就越接近对照。",
      );
    },
  },
  "C14-U08/3": {
    title: "评分排对了高低，发生率就估准了吗？",
    axes: [choose("随访队列", ["甲", "乙", "丙", "丁"], 1)],
    show([cohort]) {
      const observed = [
        [10, 20, 30],
        [5, 10, 15],
        [15, 30, 45],
        [30, 20, 10],
      ][cohort];
      return see(
        plot(
          "虚构随访中各评分组的发生率",
          ["低分", "中分", "高分"],
          [
            ["预测", [10, 20, 30]],
            ["观察", observed],
          ],
          2,
          "%",
        ),
        [
          "两线重合，三组预测都与观察相符",
          "高低顺序相同，三组都高估",
          "高低顺序相同，三组都低估",
          "高低顺序颠倒，只有中分组吻合",
        ][cohort],
        `比较相同随访期限，高分组预测为 30%，观察为 ${observed[2]}%。看各组的先后顺序只能判断排序，还要逐组核对两条线的高度来检查校准。`,
      );
    },
  },

  "C15-U01/1": {
    title: "儿女都带甲标记，孙辈也都带吗？",
    axes: [choose("两名子女", ["两个女儿", "一女一儿", "两个儿子"], 1)],
    show([sons]) {
      const nodes: Limb[] = [["母亲甲", -1, 0]];
      for (const i of [0, 1]) {
        const daughter = i < 2 - sons;
        const branch = nodes.length;
        nodes.push([daughter ? "女儿甲" : "儿子甲", 0, 0]);
        for (let j = 0; j < 2; j++)
          nodes.push([daughter ? "甲标记" : "乙标记", branch, daughter ? 0 : 1, true]);
      }
      return see(
        lineage("假设线粒体标记严格随母系传递", nodes),
        `两名子女都带甲，4 名孙辈中有 ${4 - 2 * sons} 人带甲`,
        "图中甲、乙指线粒体标记。假设每人只带一种标记，配偶都带乙，标记不变。女儿的孩子从她得到甲，儿子的孩子从他们的母亲得到乙。",
      );
    },
  },
  "C15-U02/1": {
    title: "整片叶的两类质体各半，每个细胞也各半吗？",
    axes: [choose("质体分布", ["左右分区", "交界混合", "处处混合"], 1)],
    show([pattern]) {
      const mixed = [0, 2, 8][pattern];
      const row = (offset: number) => {
        const edge = mixed === 8 ? 0 : (8 - mixed) / 2 + offset;
        return seq(8).map((i) => (i < edge ? 0 : i < edge + mixed ? 1 : 2));
      };
      return see(
        field(
          "假想叶片局部，每格一个细胞",
          ["只有正常质体", "两类并存", "只有缺陷质体"],
          [
            ["上缘", row(-1)],
            ["上部", row(0)],
            ["下部", row(0)],
            ["下缘", row(1)],
          ],
        ),
        `32 个细胞中有 ${4 * mixed} 个含两类质体`,
        "每格假设有两个质体，混合格各有一个。三种图样中正常和缺陷质体都各有 32 个。细胞系各自聚成色块，也能让一片叶上同时见到绿区和白区。",
      );
    },
  },
  "C15-U02/3": {
    title: "哪一种细胞器的标记能区分双亲？",
    axes: [choose("结籽方叶绿体标记", ["甲", "乙"]), choose("花粉方线粒体标记", ["丙", "丁"], 1)],
    show([plastid, mito]) {
      const origins = [
        plastid ? "叶绿体来源未定" : "叶绿体指向花粉方",
        mito ? "线粒体指向结籽方" : "线粒体来源未定",
      ];
      return see(
        tracks("虚构记录中与幼苗相符的格子", [
          ["细胞器", ["叶绿体", "线粒体"]],
          ["结籽方", [plastid ? "乙*" : "甲", "丙*"]],
          ["花粉方", ["乙*", mito ? "丁" : "丙*"]],
          ["幼苗", ["乙", "丙"]],
        ]),
        origins.join("，"),
        "假设标记稳定，每类细胞器只来自一方。沿一列向上找幼苗的标记。只有一方匹配才能辨认来源，双亲相同就无法区分。",
      );
    },
  },
  "C15-U03/1": {
    title: "合起来各占一半，每个四分体都等比分离吗？",
    axes: [range("第一组的小菌落型数", 0, 4, 1, 3, "个")],
    show([k]) {
      const small = [k, 4 - k, 2, 2];
      const matched = small.filter((n) => n === 2).length;
      return see(
        field(
          "虚构档案，每行一个完整四分体",
          ["小菌落型", "正常型"],
          small.map((n, i) => [`第 ${i + 1} 组`, seq(4).map((j) => Number(j >= n))]),
        ),
        `合计各 8 个，${matched} 组符合 2∶2`,
        `第一组有 ${k} 个小菌落型，第二组有 ${4 - k} 个。各行按表型排列。` +
          (matched === 4
            ? "四组都各半，与单个核位点正常分离且表型完全对应的模型相符。"
            : "前两组的偏差在合计时抵消。这与逐组等分的预测冲突，但还不能据此断定是胞质遗传。"),
      );
    },
  },
  "C15-U04/2": {
    title: "基因组变长，蛋白编码区也要变长吗？",
    axes: [range("乙的非编码区长度", 0, 60, 10, 60, "kb")],
    show([extra]) {
      const size = 20 + extra;
      const span = Math.max(40, size);
      function strip(total: number) {
        const pieces: Piece[] = [["编码", 20, 0]];
        if (total > 20) pieces.push(["非编码", total - 20, 1]);
        if (total < span) pieces.push(["", span - total, 6]);
        return pieces;
      }
      return see(
        ribbon("假想的单套图谱，长度单位为 kb", [
          ["甲 40", strip(40)],
          [`乙 ${size}`, strip(size)],
        ]),
        `蛋白编码区同为 20 kb，在甲占 50%，在乙占 ${percent(20 / size, 1)}`,
        `假设两图只分蛋白编码区与非编码区，各段按类别合并，空白用于对齐。乙全长 ${size} kb，变动的只有非编码区。单看总长推不出蛋白质种类数。`,
      );
    },
  },
  "C15-U05/2": {
    title: "S 胞质和 rr 各占一半，能确定不育株数吗？",
    axes: [range("4 株 rr 中同时带 S 的株数", 0, 4, 1, 2, "株")],
    show([overlap]) {
      const s = seq(8).map((i) => i < overlap || (i >= 4 && i < 8 - overlap));
      const rr = seq(8).map((i) => i < 4);
      const sterile = s.map((v, i) => v && rr[i]);
      return see(
        field(
          "假设每列是一株，按列核对",
          ["是", "否"],
          [
            ["S 胞质", s.map((v) => (v ? 0 : 1))],
            ["核为 rr", rr.map((v) => (v ? 0 : 1))],
            ["雄性不育", sterile.map((v) => (v ? 0 : 1))],
          ],
        ),
        `8 株中有 ${overlap} 株雄性不育，占 ${percent(overlap / 8)}`,
        "在完全显性的孢子体恢复模型中，只有 S 和 rr 同列才判为雄性不育。两项各有 4 株，重合几株还要看它们怎样配对。直接相乘需要独立性假设。",
      );
    },
  },
  "C15-U06/1": {
    title: "拷贝数变多后，变异比例会回到母体水平吗？",
    axes: [range("抽到的 4 份中有变异", 0, 4, 1, 1, "份"), range("每份最后对应", 2, 5, 1, 3, "份")],
    show([v, times]) {
      return see(
        dots(
          "假设每点一份线粒体 DNA",
          ["变异", "参考"],
          [
            ["母体", [4, 4]],
            ["抽样", [v, 4 - v]],
            ["增多后", [v * times, (4 - v) * times]],
          ],
        ),
        `母体为 50%，抽样后和增多后都为 ${25 * v}%`,
        `纸面模型从 8 份中不放回地抽 4 份。若每份都增至原来的 ${times} 倍，变异占比为 ${v * times}/${4 * times}，与 ${v}/4 相同。` +
          (v === 2 ? "这一次抽样恰好保留了母体比例。" : "等倍增加不会消除抽样造成的差别。"),
      );
    },
  },
  "C15-U07/1": {
    title: "同一窝旋向相同，长大后产的窝也相同吗？",
    axes: [choose("产卵者", ["Dd", "dd"]), choose("供精者", ["DD", "Dd", "dd"], 2)],
    show([egg, sperm]) {
      const paths = cross(["Dd", "dd"][egg], ["DD", "Dd", "dd"][sperm]);
      const left = paths.filter(({ g }) => g === "dd").length;
      const turn = egg ? "左旋" : "右旋";
      return see(
        flow(
          "卵与精的等位基因 → 幼螺 → 它产的窝",
          paths.map(({ m, f, g }, i) => [
            `路径 ${i + 1}`,
            [`${m}＋${f}`, `${turn} ${g}`, g === "dd" ? "全左旋*" : "全右旋"],
          ]),
        ),
        `这窝全${turn}，其中预计 ${25 * left}% 的幼螺将产左旋窝`,
        `在完全母源效应模型中，${egg ? "dd" : "Dd"} 产卵者决定这窝都${turn}。四条等可能的传递路径中有 ${left} 条得到 dd。若每只都产卵，只有 dd 幼螺会产左旋窝。`,
      );
    },
  },
  "C15-U08/1": {
    title: "只看蛋白产量，能分清模板少和翻译受抑吗？",
    axes: [choose("假设差别来自", ["模板分布", "翻译抑制", "两者都有"], 1)],
    show([kind]) {
      const positions = ["前端", "偏前", "中部", "偏后", "后端"];
      const output = [2, 4, 6, 8, 10];
      const templates = output.map((n) => [n, 10, (10 + n) / 2][kind]);
      return see(
        field(
          "假想胚胎，每格最多一份模板",
          ["有产出", "受抑无产出", "无模板"],
          positions.map((name, i) => [
            name,
            seq(10).map((j) => (j < output[i] ? 0 : j < templates[i] ? 1 : 2)),
          ]),
        ),
        `前端有 ${templates[0]} 份模板，前后两端产量仍为 2 和 10 单位`,
        "假设同一时段有产出的模板各贡献一单位蛋白，忽略运输与降解。" +
          (kind === 1
            ? "这组与母源 caudal 的情形相似。模板均匀，前端翻译受抑更强，蛋白产量却偏向后端。"
            : "这是对照假设。只看产量看不出各处模板是否一样多，另看 RNA 分布才能区分。"),
      );
    },
  },
  "C15-U08/2": {
    title: "同一时刻，两种 RNA 都由合子来源占多数吗？",
    axes: [range("记录时点", 1, 5, 1, 3)],
    show([t]) {
      const a = [10, 6, 4, 2, 0][t - 1];
      const b = [10, 8, 6, 5, 3][t - 1];
      const stock = (n: number): Piece[] => {
        const row: Piece[] = [];
        if (n) row.push([`母 ${n}`, n, 0]);
        if (n < 10) row.push([`合 ${10 - n}`, 10 - n, 1, n < 5]);
        return row;
      };
      return see(
        ribbon("虚构存量，母和合分别表示母源和合子来源", [
          ["甲", stock(a)],
          ["乙", stock(b)],
        ]),
        `合子来源在甲占 ${(10 - a) * 10}%，在乙占 ${(10 - b) * 10}%`,
        "假设两种 RNA 各有 10 份，来源可以更替。合子来源超过 5 份才占多数。" +
          [
            "两种都还只见母源存量。",
            "两种都已见合子来源，但母源存量仍较多。",
            "甲已由合子来源占多数，乙仍以母源为主。",
            "甲以合子来源为主，乙的两种来源各半。",
            "两种都由合子来源占多数，乙仍有母源存量。",
          ][t - 1],
      );
    },
  },
};
