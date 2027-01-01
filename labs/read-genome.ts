import {
  bars,
  choose,
  dots,
  field,
  flow,
  lineage,
  parts,
  plot,
  range,
  ribbon,
  see,
  tracks,
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

export const genomeReadings: Readings = {
  "C11-U01/0": {
    title: "信号使转录升高，就一定是正调控吗？",
    axes: [
      choose("蛋白结合后的作用", ["抑制转录", "促进转录"]),
      choose("信号对结合的影响", ["使其脱离", "使其结合"]),
    ],
    show([activator, binds]) {
      const bound = activator ? 9 : 1;
      const before = binds ? 5 : bound;
      const after = binds ? bound : 5;
      return see(
        bars("假设仅结合状态改变", "单位", [
          ["无蛋白参照", 5],
          ["无信号", before],
          ["有信号", after],
        ]),
        `${activator ? "正" : "负"}调控，信号引起${after > before ? "诱导" : "阻遏"}`,
        `蛋白结合时，转录量从参照的 5 变为 ${bound}，据此判断调控方向。再比较有无信号的两根柱，转录量由 ${before} 变为 ${after}。`,
      );
    },
  },
  "C11-U02/4": {
    title: "小 RNA 配对后，翻译入口会露出来吗？",
    axes: [choose("小 RNA 的配对位置", ["直接占入口", "牵住上游段"], 1)],
    show([upstream]) {
      return see(
        tracks("同一行从上游读到主读框", [
          ["区段", ["上游段", "入口", "主读框"]],
          ["配对前", upstream ? ["牵住入口*", "遮挡*", "少起始"] : ["游离", "露出", "多起始"]],
          ["配对后", upstream ? ["被牵住*", "露出", "多起始"] : ["游离", "被占*", "少起始"]],
        ]),
        upstream ? "入口露出，翻译起始增加" : "入口被占，翻译起始减少",
        upstream
          ? "原先是上游段盖住了核糖体结合位点。小 RNA 与上游段配对，解除了这层遮挡。"
          : "原先核糖体可以接近结合位点。小 RNA 直接盖住该处，即使模板数量不变，进入主读框的核糖体也会变少。",
      );
    },
  },
  "C11-U03/2": {
    title: "隔着一道边界，还能看到接触吗？",
    axes: [choose("边界位置", ["甲与增强子间", "增强子与乙间"]), range("跨界接触记录", 0, 6, 1, 3, "份")],
    show([side, cross]) {
      const a = side ? 12 : cross;
      const b = side ? cross : 12;
      return see(
        dots(
          "假设增强子居中，两侧各看 20 份记录",
          ["见接触", "未见接触"],
          [
            ["左侧甲", [a, 20 - a]],
            ["右侧乙", [b, 20 - b]],
          ],
        ),
        `增强子与${side ? "乙" : "甲"}隔着边界，接触占 ${cross * 5}%`,
        `假设两处启动子与增强子等距，同侧接触占 60%。${cross ? "跨界接触较少，仍有记录。" : "这批记录没见跨界接触，样本有限，不能断言永远不会发生。"}接触本身也不能证明激活。`,
      );
    },
  },
  "C11-U03/4": {
    title: "足迹总数相同，哪一段可能有停顿？",
    axes: [range("峰所在区段", 2, 6, 1, 4), range("其余各段足迹", 1, 5, 1, 3, "个")],
    show([peak, rest]) {
      const labels = ["1", "2", "3", "4", "5", "6", "7"];
      const height = 42 - 6 * rest;
      return see(
        plot(
          "假设主读框分七等段，两组各有 42 个足迹",
          labels,
          [
            ["甲", labels.map(() => 6)],
            ["乙", labels.map((_, i) => (i + 1 === peak ? height : rest))],
          ],
          peak - 1,
          "个",
        ),
        `乙的第 ${peak} 段有 ${height} 个足迹，甲只有 6 个`,
        "假设两组模板数相同。甲的足迹均匀，乙集中在局部，提示核糖体可能在这里停留较久。还要看同期完成了多少蛋白。",
      );
    },
  },
  "C11-U04/3": {
    title: "成熟 RNA 减半，转录也一定减少了吗？",
    axes: [choose("新生转录记录", ["持续稳定", "先降后稳", "短暂下降"])],
    show([pattern]) {
      const nascent = [
        [100, 100, 100, 100],
        [100, 50, 50, 50],
        [100, 50, 80, 100],
      ][pattern];
      return see(
        plot(
          "假设两项读数各以起点为 100%",
          ["起点", "早期", "中期", "末期"],
          [
            ["成熟量", [100, 90, 65, 50]],
            ["新生量", nascent],
          ],
          3,
          "%",
        ),
        `末期成熟量为 50%，新生量为 ${nascent[3]}%`,
        [
          "各期新生转录都稳定，应先考虑成熟过程或 RNA 稳定性改变。只看末期存量容易误判为转录受抑。",
          "新生转录先减半，成熟量随后下降。转录减少可能有贡献，是否还伴随降解加快，需要另看证据。",
          "新生量已回到起点，早期却有过下降。只比较首尾会漏掉这段变化，也无法据此确定成熟量下降的全部原因。",
        ][pattern],
      );
    },
  },
  "C11-U05/1": {
    title: "白色细胞越多，沉默发生的次数就越多吗？",
    axes: [choose("白色末代细胞", ["同支两个", "每支一个", "全部四个"])],
    show([pattern]) {
      // The marked nodes are the first silent cell on each affected branch.
      const starts = [[1], [3, 5], [0]][pattern];
      const silent: boolean[] = [];
      const nodes: Limb[] = [-1, 0, 0, 1, 1, 2, 2].map((parent, i) => {
        const first = starts.includes(i);
        const off = first || (parent >= 0 && silent[parent]);
        silent.push(off);
        return [i < 3 ? (off ? "沉默" : "表达") : off ? "白" : "红", parent, off ? 5 : 4, first];
      });
      return see(
        lineage("假设各支重排相同，沉默后一直维持", nodes),
        `${pattern === 2 ? 4 : 2} 个白色细胞，可追溯到 ${starts.length} 处沉默起点`,
        [
          "同支祖细胞的沉默区已扩展到眼色基因，两个后代都沿用这一状态。一次变化就能解释同支白斑。",
          "两支祖细胞都还表达，两个白色末端来自不同的支系。图中要分别发生一次沉默。",
          "共同祖细胞已经沉默，一次变化传给两个分支，四个末代细胞都会呈白色。",
        ][pattern],
      );
    },
  },
  "C11-U06/1": {
    title: "一半的 C 有标记，有标记的双链位点占多少？",
    axes: [range("全甲基化位点", 0, 4, 1, 2, "个")],
    show([full]) {
      // Each column contains the two target C's of one symmetric CpG.
      const cols = [0, 1, 2, 3, 4, 5, 6, 7];
      const half = 8 - 2 * full;
      return see(
        field(
          "假设每列一个对称位点，共 8 个标记",
          ["未标记", "有标记"],
          [
            ["链甲", cols.map((i) => Number(i < 8 - full))],
            ["链乙", cols.map((i) => Number(i < full))],
          ],
        ),
        `有标记的双链位点占 ${(8 - full) * 12.5}%`,
        `16 个目标 C 中始终有 8 个带标记。逐列看，${full} 列两侧都有，${half} 列只有一侧，${full} 列两侧都没有。按位点统计时，同列两个标记只算一次。`,
      );
    },
  },
  "C11-U07/0": {
    title: "从第一个核心排到最后一个，要跨几段连接 DNA？",
    axes: [range("核心数", 2, 4, 1, 3, "个"), range("每段连接长度", 20, 60, 10, 40, "bp")],
    show([n, gap]) {
      const array: Piece[] = [];
      const packed: Piece[] = [];
      for (let i = 0; i < n; i++) {
        if (i) array.push(["连接", gap, 2, true]);
        const core: Piece = [`核${i + 1}`, 147, i % 2];
        packed.push(core);
        array.push(core);
      }
      return see(
        ribbon("假设两端无额外 DNA，短段为连接 DNA", [
          ["仅包裹", packed],
          ["全长", array],
        ]),
        `${n} 个核心间有 ${n - 1} 段连接，全长 ${147 * n + (n - 1) * gap} bp`,
        `核心包裹的 DNA 共 ${147 * n} bp，内部连接段共 ${(n - 1) * gap} bp。相邻两个中心之间只跨两个半核心和一段连接 DNA，合计 ${147 + gap} bp。`,
      );
    },
  },
  "C11-U08/2": {
    title: "长 RNA 与邻基因转录同步升高，能认定因果吗？",
    axes: [choose("解释同一组观察", ["共同激活", "转录参与", "产物参与"])],
    show([hypothesis]) {
      const nodes: Limb[] = [
        ["增强子", -1, 5],
        ["局部转录", 0, 0],
        ["长 RNA↑", 1, 1, true],
        ["邻基因↑", hypothesis, 3, true],
      ];
      return see(
        lineage("三种假说都能解释两个升高的读数", nodes),
        ["两项变化有共同上游", "局部转录过程可能影响邻基因", "长 RNA 可能参与邻基因调控"][hypothesis],
        [
          "两条支路分别来自增强子活化。即使长 RNA 对邻基因没有作用，两项读数也可以同时上升。",
          "这条分支从增强子上的转录过程引出。即使产生的长 RNA 没有调控作用，邻基因也可能受影响。",
          "这条路径假设长 RNA 帮助招募调控因子。要支持它，还需能将 RNA 产物作用与转录过程区分开的独立证据。",
        ][hypothesis],
      );
    },
  },
  "C11-U09/0": {
    title: "与低表达伙伴分开后，原来的高表达拷贝怎样了？",
    axes: [choose("分离后的记录", ["恢复高表达", "维持低表达", "还影响新伙伴"], 2)],
    show([state]) {
      return see(
        flow("假设分别追踪两份拷贝，框出低表达", [
          ["原拷贝", ["原高", "遇 B′", state ? "分离后低*" : "分离后高"]],
          ["新伙伴", ["原高", "遇原拷贝", state === 2 ? "转低*" : "仍高"]],
        ]),
        ["分离后没有保留低表达", "低表达保留，未见继续传递", "低表达保留，还能使新伙伴转低"][state],
        [
          "与 B′ 共存时颜色浅，分离后原拷贝又高表达。仅凭杂合体的颜色，普通显隐性仍可解释。",
          "追踪的是原来高表达的 B-I。它离开 B′ 后仍然低表达，但这份记录还没显示它能改变新的 B-I。",
          "先看原 B-I 离开 B′ 后仍低表达，再看另一份高表达的 B-I 遇到它也转低。这比只看杂合体颜色更支持副突变。",
        ][state],
      );
    },
  },
  "C11-U09/3": {
    title: "妊娠期只有一次暴露，哪代最早能排除直接接触？",
    axes: [choose("发生暴露的孕期", ["F₀ 怀孕时", "F₁ 怀孕时"])],
    show([start]) {
      const generations = ["F₀", "F₁", "F₂", "F₃", "F₄"];
      const roles = ["孕体", "胎儿", "生殖细胞", "未接触*", "未接触"];
      return see(
        tracks("假设沿母系追踪，之后没有再暴露", [
          ["代次", generations],
          ["当时", generations.map((_, i) => (i < start ? "—" : roles[i - start]))],
        ]),
        `${generations[start + 3]} 最早可用于检验未直接暴露的后代效应`,
        `${generations[start + 1]} 胎儿体内将产生 ${generations[start + 2]} 的生殖细胞也可能接触该因素。图中按将来产生的后代标列，跨代相似还须排查共同环境等解释。`,
      );
    },
  },

  "C12-U01/3": {
    title: "覆盖率相同，完整元件占的长度也相同吗？",
    axes: [
      range("转座相关序列覆盖率", 20, 80, 10, 60, "%"),
      range("其中完整部分的长度占比", 0, 100, 10, 20, "%"),
    ],
    show([covered, share]) {
      const intact = (covered * share) / 100;
      return see(
        parts("假设基因组长 100 Mb，各部分互不重叠", "Mb", [
          ["完整元件", intact],
          ["元件残片", covered - intact],
          ["其他序列", 100 - covered],
        ]),
        `转座相关序列共 ${covered} Mb，其中完整元件占 ${intact} Mb`,
        `完整部分的 ${share}% 是在 ${covered} Mb 内计算的。余下 ${covered - intact} Mb 残片也计入覆盖率。即使结构完整，也不能据此断定现在仍有活动。`,
      );
    },
  },
  "C12-U02/2": {
    title: "换一种分组依据，哪两张卡会归到一起？",
    axes: [choose("第一层按什么分", ["有无 LTR", "能否自给"])],
    show([byFunction]) {
      // Colour identifies the same four examples under either partition.
      const nodes: Limb[] = [
        ["四种元件", -1, 5],
        [byFunction ? "自主" : "有 LTR", 0, 5],
        [byFunction ? "非自主" : "无 LTR", 0, 5],
        ["甲", 1, 0],
        ["乙", byFunction ? 2 : 1, 1],
        ["L1", byFunction ? 1 : 2, 2],
        ["Alu", 2, 3],
      ];
      return see(
        lineage("两种 LTR 元件与完整活性 L1、Alu", nodes),
        byFunction ? "甲和 L1 自主，乙和 Alu 非自主" : "甲和乙有 LTR，L1 和 Alu 没有",
        byFunction
          ? "假设甲能提供全部关键蛋白，乙需要借用。乙与 Alu 都依赖其他来源的蛋白，乙仍有成对的长末端重复。"
          : "假设甲、乙都有长末端重复，只有甲能自给。另一支里，完整活性 L1 能自给，Alu 要借用。两支内部的自主性都不相同。",
      );
    },
  },
  "C12-U03/2": {
    title: "两端各有一份完整 IS，还是只有短末端？",
    axes: [choose("已有结构记录", ["单个 IS", "复合转座子", "复杂转座子"], 1)],
    show([type]) {
      const layouts: Piece[][] = [
        [
          ["→", 1, 2, true],
          ["酶基因", 4, 3],
          ["←", 1, 2, true],
        ],
        [
          ["IS", 2, 0, true],
          ["携带区", 2, 1],
          ["IS", 2, 0, true],
        ],
        [
          ["→", 1, 2, true],
          ["转座酶", 2, 3],
          ["解离酶", 2, 4],
          ["←", 1, 2, true],
        ],
      ];
      return see(
        ribbon("框出两端，中段按基因标注，宽度仅作示意", [
          ["整体", [[["IS", "复合型", "复杂型"][type], 6, type === 0 ? 0 : 5]]],
          ["内部", layouts[type]],
        ]),
        ["整段是一份 IS", "两份完整 IS 夹着携带区", "两端是短反向重复"][type],
        [
          "内部主要是转座酶编码区，左右短端合起来界定一份插入序列。不能把每个短端再各算成一份 IS。",
          "两端各是一份完整插入序列。已知两侧外缘共同界定范围时，中间的基因也属于这个复合转座子。",
          "以 Tn3 类结构为例，内部可见转座酶和解离酶等编码区，短反向重复界定两端。两端并没有各放一份完整 IS。",
        ][type],
      );
    },
  },
  "C12-U04/2": {
    title: "只看有色斑，会漏掉多少次切出？",
    axes: [range("显色的谱系", 0, 8, 1, 4, "个"), range("已切出却无色", 0, 12, 1, 5, "个")],
    show([colored, missed]) {
      const total = colored + missed;
      return see(
        dots(
          "假设有 20 个独立谱系，每个至多切出一次",
          ["显色", "无色待分", "切出未显色", "未切出"],
          [
            ["看外观", [colored, 20 - colored, 0, 0]],
            ["查原位", [colored, 0, missed, 20 - total]],
          ],
        ),
        `可见 ${colored} 个色斑，共记录 ${total} 次切出`,
        `假设显色谱系各形成一个可辨色斑。无色的 ${20 - colored} 个谱系中，${missed} 个已切出却没恢复足够功能，${20 - total} 个仍保留原插入。${missed ? `单看斑数会漏掉 ${missed} 次。` : "这次斑数恰好等于切出次数。"}`,
      );
    },
  },
  "C12-U05/1": {
    title: "两条染色单体交换后，少掉的区段去了哪里？",
    axes: [choose("交换的重复位置", ["对应", "错位"], 1), range("两份 R 间的中段", 2, 5, 1, 3, "kb")],
    show([offset, middle]) {
      const strip = (copies: number): Piece[] => {
        const row: Piece[] = [
          ["左", 2, 5],
          ["R", 1, 0],
        ];
        for (let i = 0; i < copies; i++) {
          row.push(["中", middle, 1, copies === 2], ["R", 1, 0]);
        }
        return [...row, ["右", 2, 5]];
      };
      const original = middle + 6;
      const shift = offset * (middle + 1);
      return see(
        ribbon("假设两端各 2 kb，同向重复 R 各 1 kb", [
          ["原来各", strip(1)],
          ["产物甲", strip(1 - offset)],
          ["产物乙", strip(1 + offset)],
        ]),
        `甲长 ${original - shift} kb，乙长 ${original + shift} kb，合计 ${2 * original} kb`,
        offset
          ? `一条的左 R 与另一条的右 R 交换。甲少一个中段和一份 R，乙多出同样的 ${shift} kb。这里比较的是两条染色单体的互换产物。`
          : "两条染色单体上对应的 R 发生交换，每条仍保留一个中段和两份 R。两边的长度都没有改变。",
      );
    },
  },
  "C12-U05/3": {
    title: "插入标记与性状能分开遗传吗？",
    axes: [range("有插入却无性状", 0, 5, 1, 2, "个"), range("无插入却有性状", 0, 5, 1, 1, "个")],
    show([first, second]) {
      const count = first + second;
      return see(
        dots(
          "假设测交亲本型为两者都有或都无",
          ["有性状", "无性状"],
          [
            ["有插入", [20 - first, first]],
            ["无插入", [second, 20 - second]],
          ],
        ),
        `40 个后代中有 ${count} 个重组型，观察重组率为 ${count * 2.5}%`,
        count
          ? `假设性状完全外显，记录无误。上排无性状的 ${first} 个和下排有性状的 ${second} 个都打破了亲本组合。标记可帮助定位，不能直接当作致因。`
          : "这批后代的标记与性状完全共分离。样本只有 40 个，两个紧密连锁的位置也可能一次重组都没被观察到。",
      );
    },
  },

  "C13-U01/3": {
    title: "成熟 RNA 长 240 nt，就能译出 80 个氨基酸吗？",
    axes: [range("5′ 非翻译区", 30, 60, 15, 45, "nt"), range("3′ 非翻译区", 30, 60, 15, 30, "nt")],
    show([left, right]) {
      const span = 240 - left - right;
      return see(
        ribbon("假设三个外显子各贡献 80 nt，按成熟 RNA 排列", [
          [
            "来源",
            [
              ["甲", 80, 0],
              ["乙", 80, 1],
              ["丙", 80, 2],
            ],
          ],
          [
            "用途",
            [
              ["5′", left, 5],
              ["读框", span, 3, true],
              ["3′", right, 5],
            ],
          ],
        ]),
        `主读框跨三个外显子，译出 ${span / 3 - 1} 个氨基酸`,
        `两端非翻译区共 ${left + right} nt。余下 ${span} nt 从起始密码子算到终止密码子，共 ${span / 3} 个密码子。按常规翻译，最后一个只表示终止。`,
      );
    },
  },
  "C13-U02/3": {
    title: "一段发生倒位，哪些基因要一起掉转箭头？",
    axes: [choose("倒位左端", ["B", "C"]), choose("倒位右端", ["D", "E"], 1)],
    show([start, end]) {
      const ref = ["A→", "B→", "C←", "D→", "E←", "F→"];
      const left = start + 1;
      const right = end + 3;
      const flipped = ref.map((gene, i) => {
        if (i < left || i > right) return gene;
        const [label, arrow] = ref[left + right - i];
        return label + (arrow === "→" ? "←*" : "→*");
      });
      return see(
        tracks("假设仅发生一次整段倒位", [
          ["原图", ref],
          ["另图", flipped],
        ]),
        `${right - left + 1} 个基因次序逆转，转录方向也都反转`,
        `左边现在是 ${ref[left - 1][0]} 紧邻 ${ref[right][0]}，右边是 ${ref[left][0]} 紧邻 ${ref[right + 1][0]}。区块外的基因顺序和方向保持原样。`,
      );
    },
  },
  "C13-U03/1": {
    title: "两个起点能产生几种主多肽？",
    axes: [choose("首段差异", ["仅非翻译区", "含不同编码段"]), choose("每种主肽", ["仅原型", "原型与修饰型"])],
    show([different, modified]) {
      const nodes: Limb[] = [["两种起点", -1, 5]];
      const addChain = (source: string, name: string, tone: number) => {
        const parent = nodes.length;
        nodes.push([source, 0, tone], [name, parent, tone]);
        if (modified) nodes.push([name + "′", parent, tone, true]);
      };
      addChain(different ? "甲译 A" : "甲乙译 A", "A", 0);
      if (different) addChain("乙译 B", "B", 1);
      return see(
        lineage("假设两种首段接同一下游，撇号表示修饰", nodes),
        `2 种转录本，${1 + different} 种主肽序列，${(1 + different) * (1 + modified)} 种蛋白形式`,
        (different
          ? "假设两个首段编码不同的氨基端，因此两条主肽的序列不同。"
          : "两个首段只在非翻译区有别，都译出主肽 A，合成量仍可不同。") +
          (modified ? "每种主肽还各有一种修饰型，按不同形式去重计数。" : "这里只计未修饰的原型。"),
      );
    },
  },
  "C13-U04/3": {
    title: "两个型别各自的频率不变，同时符合的概率能变吗？",
    axes: [range("两项都符合的卡片", 0, 6, 1, 3, "张")],
    show([both]) {
      return see(
        dots(
          "假设从 20 张卡片中等概率抽一张",
          ["符合乙型", "不符合乙型"],
          [
            ["符合甲型", [both, 10 - both]],
            ["不符甲型", [6 - both, 4 + both]],
          ],
        ),
        `两型同时符合的概率为 ${5 * both}%`,
        `甲型始终有 10 张，乙型始终有 6 张。若独立，联合概率为 50% × 30% = 15%。${both === 3 ? "这组卡片恰好满足独立条件。" : "这组卡片不满足独立条件，不能直接相乘。"}`,
      );
    },
  },
  "C13-U05/0": {
    title: "同一处差异，哪份记录能看出来？",
    axes: [
      choose("唯一差异所在", ["外显子", "内含子", "远端调控区"], 2),
      choose("全基因组档案在该处", ["可判读", "低质量"]),
    ],
    show([region, poor]) {
      const locus = [3, 5, 0][region];
      const truth = Array.from({ length: 9 }, (_, i) => Number(i === locus));
      const exome = truth.map((v, i) => ([2, 3, 6, 7].includes(i) ? v : 2));
      const genome = truth.map((v, i) => (i === locus && poor ? 3 : v));
      const report = ["一致", "见差异", "范围外", "质量不足"];
      return see(
        field(
          "假设按位置排列九格，框出差异所在列",
          report,
          [
            ["已知真值", truth],
            ["外显子组", exome],
            ["全基因组", genome],
          ],
          [
            [0, locus],
            [1, locus],
            [2, locus],
          ],
        ),
        `该处外显子组为“${report[exome[locus]]}”，全基因组为“${report[genome[locus]]}”`,
        "外显子组只收录第 3、4、7、8 格。范围外和质量不足都不能计作与参考一致。只有可判读的位置才能比较是否有差异。",
      );
    },
  },
  "C13-U06/2": {
    title: "从一对位置到全图，哪些格子在观察范围内？",
    axes: [choose("记录范围", ["3C", "4C", "5C", "Hi-C"], 1)],
    show([scope]) {
      const labels = ["A", "B", "C", "D", "E", "F"];
      const rows: [string, number[]][] = labels.map((name, i) => [
        name,
        labels.map((_, j) => {
          if (i === j) return 2;
          const lo = Math.min(i, j);
          const hi = Math.max(i, j);
          return Number([lo === 1 && hi === 3, lo === 1 || hi === 1, lo >= 1 && hi <= 4, true][scope]);
        }),
      ]);
      return see(
        field("假设全图仅有六区，行列均按 A 到 F 排列", ["范围外", "可观察", "自身不计"], rows),
        [
          "只看 B 与 D 这一对",
          "从 B 出发，可看 5 对",
          "只在 B 至 E 之间，可看 6 对",
          "六区两两比较，可看 15 对",
        ][scope],
        "图中按理想观察范围计数，不代表实际接触强弱。对角线两侧是同一对位置的镜像，数一侧即可，空白记录也不能直接解释为没有接触。",
      );
    },
  },
  "C13-U07/1": {
    title: "重复区落在基因内部时，怎样避免重复计数？",
    axes: [range("基因跨度从第几格开始", 1, 7, 1, 3)],
    show([start]) {
      const columns = Array.from({ length: 10 }, (_, i) => i + 1);
      const repeat = columns.map((i) => (i <= 4 ? 1 : 0));
      const gene = columns.map((i) => (i >= start && i < start + 4 ? 2 : 0));
      const merged = columns.map((_, i) => repeat[i] + gene[i]);
      const overlap = merged.filter((code) => code === 3).length;
      return see(
        field(
          "假设每格 1 kb，两类注释各覆盖 4 kb",
          ["未覆盖", "重复区", "基因跨度", "两者重叠"],
          [
            ["重复", repeat],
            ["基因", gene],
            ["合并", merged],
          ],
        ),
        `重叠 ${overlap} kb，至少有一种注释的共 ${8 - overlap} kb`,
        `按列合并，同一格最多计一次。${overlap ? `两类长度相加后，要扣掉重复计算的 ${overlap} kb。` : "两类标注没有重叠，长度可以直接相加。"}另有 ${2 + overlap} kb 不在这两类注释内。`,
      );
    },
  },
  "C13-U07/3": {
    title: "同一份 DNA 上的旧印记会原样传给下一代吗？",
    axes: [choose("本代传给子代的途径", ["经卵传递", "经精子传递"])],
    show([paternal]) {
      const mark = paternal ? "父源" : "母源";
      return see(
        field(
          "假设每列依次为旧印记、擦除、重建",
          ["已擦除", "父源印记", "母源印记"],
          [
            ["原父源", [1, 0, paternal ? 1 : 2]],
            ["原母源", [2, 0, paternal ? 1 : 2]],
          ],
          [[paternal ? 1 : 0, 2]],
        ),
        `无论旧印记来自哪一方，传给子代时都按${mark}重建`,
        "两行是同一亲本的两份拷贝各自可能的传递路径。框出的是新旧来源相反的那一行。另一行的首尾虽相同，中间也经历了擦除。",
      );
    },
  },
  "C13-U08/0": {
    title: "同一批细胞快照，哪种 RNA 沿拟时序上升？",
    axes: [choose("独立证据指向的早期状态", ["甲", "戊"])],
    show([reverse]) {
      const order = reverse ? [4, 3, 2, 1, 0] : [0, 1, 2, 3, 4];
      const names = ["甲", "乙", "丙", "丁", "戊"];
      return see(
        plot(
          "假设相似状态依次相邻，每点为一个细胞",
          order.map((i) => names[i]),
          [
            ["RNA A", order.map((i) => [1, 2, 4, 7, 8][i])],
            ["RNA B", order.map((i) => [9, 7, 6, 3, 1][i])],
          ],
          0,
          "单位",
        ),
        `以${names[order[0]]}为起点，RNA ${reverse ? "B" : "A"} 沿轨迹上升`,
        "各细胞的读数没有变。相似性给出相邻关系，早期状态的证据才给出方向。图上相邻两点不能直接换算成时间，也不证明细胞有亲子关系。",
      );
    },
  },
  "C13-U08/2": {
    title: "代谢物存量不动，生成和消耗也都停了吗？",
    axes: [range("每段时间生成", 0, 4, 1, 3, "单位"), range("每段时间消耗", 0, 4, 1, 3, "单位")],
    show([gain, loss]) {
      const t = [0, 1, 2, 3, 4];
      const net = gain - loss;
      return see(
        plot(
          "假设起初有 16 单位，四个时段等长",
          t.map(String),
          [
            ["期末存量", t.map((i) => 16 + i * net)],
            ["累计生成", t.map((i) => i * gain)],
            ["累计消耗", t.map((i) => i * loss)],
          ],
          4,
          "单位",
        ),
        `共生成 ${4 * gain}，消耗 ${4 * loss}，最后剩 ${16 + 4 * net} 单位`,
        net === 0
          ? gain
            ? "两条累计线重合，生成和消耗恰好抵消。存量虽不变，仍有物质不断通过。"
            : "两条累计线都在零处。生成和消耗同为零可以维持存量，两者同样快也可以。"
          : `每段时间净${net > 0 ? "增加" : "减少"} ${Math.abs(net)} 单位。存量变化只给出生成与消耗的差，无法分别推回两个速率。`,
      );
    },
  },
};
