import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, parts, round, tol } from "./variant-kit.ts";
import { table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const rows4 = [0, 1, 2, 3];
const invCuts = ["p12q21", "p13q12", "q12q21", "p12p13"];
const pairingCards = [
  {
    strand: "AB●EFG",
    mate: "JKL●MNO",
    name: "缺失",
    part: "CD",
    why: "CD 只在参考侧存在。对齐两侧的 B 和着丝粒时，参考侧的 CD 没有伙伴。",
  },
  {
    strand: "ABCDCD●EFG",
    mate: "JKL●MNO",
    name: "串联重复",
    part: "CD",
    why: "变体侧比参考侧多一份 CD。两份只能有一份与参考侧对齐，另一份可能拱出。",
  },
  {
    strand: "ADCB●EFG",
    mate: "JKL●MNO",
    name: "臂内倒位",
    part: "BCD",
    why: "BCD 次序反转，着丝粒留在区段之外。要让同名带相对，两侧需要在这段反向联会。",
  },
  {
    strand: "ABE●DCFG",
    mate: "JKL●MNO",
    name: "臂间倒位",
    part: "CD●E",
    why: "CD●E 整段翻转，着丝粒也在其中。带数不变，对齐同名带时可形成倒位环。",
  },
  {
    strand: "ABCD●ENO",
    mate: "JKL●MFG",
    name: "相互易位",
    part: "FGNO",
    why: "FG 和 NO 交换了所属染色体。一个衍生体的两段要分别去找不同的伙伴，四条可联成十字形。",
  },
];

export const topics06: Topic[] = [
  numeric({
    key: "C06-U01/x-arm-index",
    title: "从倒位简式读出两臂长度",
    intro:
      "p 和 q 分别表示短臂和长臂。先读 inv 后的两个断点是否跨过着丝粒。如果跨过，着丝粒到两个断点的距离会随区段倒转而对换。全长不变，短臂占比却可能改变。",
    boundary:
      "用一条虚构的等距刻度带。各断点离着丝粒多远由题目另给，带号本身不表示长度。只考虑一次无增减的倒位，给定范围内左侧始终较短。着丝粒指数取短臂占全长的百分比。",
    task: "保持两臂初长不变，比较两处都在 q 臂、分处两臂的断点。再调短臂，找出为什么同样的位移会给出不同的指数。",
    refs: { slides: [6, 11, 36, 67], zh: [243, 244, 250, 251] },
    metric: "倒位后的着丝粒指数",
    axes: [
      range("原短臂", 4, 6, 1, 5, "格"),
      range("原长臂", 11, 14, 1, 12, "格"),
      choose("倒位断点", invCuts),
    ],
    formula: String.raw`I=100\,\frac{p'}{p+q},\qquad p'=p-u+v\quad(\text{跨着丝粒})`,
    solve: ([p, q, mode]) => {
      const code = invCuts[mode],
        one = code.slice(0, 3),
        two = code.slice(3);
      const a = [2, 3, 2, 2][mode],
        b = [4, 2, 4, 3][mode],
        cross = one[0] !== two[0];
      const n = p + q,
        left = cross ? p - a + b : p,
        right = n - left,
        answer = (100 * left) / n;
      const why = cross
        ? `${one} 在短臂，${two} 在长臂。断点之间有着丝粒，属于臂间倒位。`
        : `${one} 和 ${two} 同在 ${one[0]} 臂。倒转区段不包含着丝粒，属于臂内倒位。`;
      const proof = table(
        "全长守恒，重算短臂占比",
        ["短臂", "长臂", "占比"],
        [
          ["原来", [p, q, ((100 * p) / n).toFixed(2) + "%"]],
          ["倒位后", [left, right, answer.toFixed(2) + "%*"]],
        ],
      );
      const cuts = cross
        ? tracks("跨过着丝粒的区段（格）", [
            ["原来", ["左端", String(p - a), a + "*", "●", b + "*", String(q - b), "右端"]],
            ["倒转后", ["左端", String(p - a), b + "*", "●", a + "*", String(q - b), "右端"]],
          ])
        : tracks("同臂两断点之间反向", [
            ["原来", one[0] === "p" ? ["左端", two, one, "●", "右端"] : ["左端", "●", one, two, "右端"]],
            [
              "倒转后",
              one[0] === "p"
                ? ["左端", one + "*", two + "*", "●", "右端"]
                : ["左端", "●", two + "*", one + "*", "右端"],
            ],
          ]);
      return {
        prompt: `虚构的 4 号染色体左侧 p 臂 ${p} 格、右侧 q 臂 ${q} 格。简式 inv(4)(${code}) 表示断点间整段倒转，长度不变。原图中 ${one}、${two} 距着丝粒分别为 ${a}、${b} 格。倒位后着丝粒指数按较短臂占全长计算。填百分号前的数，保留两位小数。`,
        figure: pairs("原臂长与两处断点", [
          ["左臂 p", p + " 格"],
          ["右臂 q", q + " 格"],
          [one, "距 ● " + a + " 格"],
          [two, "距 ● " + b + " 格"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "在原图上从 ● 分别走向两个断点。只有它们在两侧时才会交换靠近 ● 的两段长度。",
        guide: [
          decide(
            "倒转的区段包含着丝粒吗？",
            ["包含", "不包含"],
            cross ? 0 : 1,
            [2, 3],
            "先看两个带号前是同一个臂名还是两个不同的臂名。",
            why,
          ),
          amount("整条倒位后有多少格？", n, "格", [0, 1], "倒位只改变方向。", `${p} + ${q} = ${n} 格。`),
        ],
        steps: [
          `${why}两处断点距 ● 分别为 ${a}、${b} 格，断点间长 ${cross ? a + b : b - a} 格。`,
          cross
            ? `左端到断点的 ${p - a} 格不动，原来靠近 ● 的 ${a} 格换成右侧的 ${b} 格。新左臂为 ${p} − ${a} + ${b} = ${left} 格。`
            : `${one[0]} 臂内只有两断点之间的 ${b - a} 格倒转。● 到两端的距离未变，左臂仍为 ${left} 格。`,
          `全长 ${p} + ${q} = ${n} 格。右臂为 ${n} − ${left} = ${right} 格，左臂较短。短臂占 ${left} ÷ ${n} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          tracks("原带号从着丝粒向外读", [
            [
              "短臂到长臂",
              ["p13", "p12", "●", "q12", "q21"].map((x) => x + (x === one || x === two ? "*" : "")),
            ],
            ["位置", ["远", "近", "●", "近", "远"]],
          ]),
          cuts,
          proof,
        ],
        proof,
        pitfalls: [
          [round(100 - answer, 6), "长臂占比与着丝粒指数互补。本题分子要用倒位后的短臂。"],
          [round((100 * left) / right, 6), "用短臂除以长臂得到的是两臂之比。着丝粒指数的分母是整条长度。"],
        ],
      };
    },
  }),
  reason({
    key: "C06-U02/x-band-pairing",
    title: "哪一侧有多出的带",
    intro:
      "看见一个环或拱起，先别急着给结构变化命名。沿同名带找配对伙伴，检查是否少了一段、重复了一段、同一段反向排列，还是两条染色体互换了末端。",
    boundary:
      "字母是抽象的染色体带，● 为着丝粒。图中只比较一处结构变化，按同名区段尽量联会。给出参考图才能说哪一侧有缺失。配对图说明的是相对结构，不能由它推出实际存活比例。",
    task: "先对照甲、乙两张图，弄清同一段为什么会在不同侧拱出。改为两侧排列相同，再比较倒位环和四条染色体的联会。",
    refs: { slides: [15, 29, 37, 56, 111], zh: [245, 246, 247, 248, 250, 251, 271], en: [150] },
    axes: [choose("带序卡", ["甲", "乙", "丙", "丁", "戊"]), choose("另一侧", ["参考排列", "与变体相同"])],
    solve: ([mode, same]) => {
      const card = pairingCards[mode],
        ref = "ABCD●EFG",
        other = "JKL●MNO";
      const side = same ? card.strand : ref,
        mate = same ? card.mate : other;
      const unmatched = !same && mode < 2,
        sideName = mode === 0 ? "参考侧" : "变体侧";
      const shape = same
        ? "逐带直接配对"
        : unmatched
          ? sideName + "有多余带"
          : mode === 4
            ? "十字形四价体"
            : "倒位环";
      const why = same ? "两侧带序相同，每一段都有顺序相同的配对伙伴。" : card.why;
      const rows: [string, string[]][] = [
        ["参考一", [...ref]],
        ["卡片一", [...card.strand]],
      ];
      if (mode === 4) rows.push(["参考二", [...other]], ["卡片二", [...card.mate]]);
      const mark = (seq: string) => [...seq].map((x) => x + (card.part.includes(x) ? "*" : ""));
      const proofRows: [string, string[]][] = [
        ["另一侧", [...side]],
        ["卡片侧", [...card.strand]],
      ];
      if (unmatched) {
        proofRows[mode === 0 ? 0 : 1][1].splice(mode === 0 ? 2 : 4, 2, "C*", "D*");
        proofRows[mode === 0 ? 1 : 0][1].splice(mode === 0 ? 2 : 4, 0, "—", "—");
      } else if (!same && mode < 4) {
        proofRows[0][1] = mark(side);
        proofRows[1][1] = mark(card.strand);
      }
      if (mode === 4)
        proofRows.splice(
          0,
          2,
          ["对侧一", mark(side)],
          ["卡片一", mark(card.strand)],
          ["对侧二", mark(mate)],
          ["卡片二", mark(card.mate)],
        );
      const proof = tracks(shape, proofRows);
      const text =
        mode === 4
          ? `参考为 ${ref} 和 ${other}，卡片上为 ${card.strand} 和 ${card.mate}`
          : `参考为 ${ref}，卡片上为 ${card.strand}`;
      const evidence =
        mode === 0
          ? "与参考相比，B 和 ● 之间缺少 C、D 两带。"
          : mode === 1
            ? "与参考相比，B 和 ● 之间有两段同向的 CD。"
            : mode === 4
              ? "合看两条，FG 与 NO 各保留一份，却同时换了所属染色体。"
              : `各带都有一份，${card.part} 依次倒排，着丝粒${mode === 2 ? "没有" : "也"}包含在这段里。`;
      return {
        prompt: `虚构带序中，字母表示各带，● 表示着丝粒。${text}。联会时卡片的另一侧采用${same ? "与卡片相同的排列" : "参考排列"}。按同名带尽量一一配对，是否会有一侧多出的带无处配对？判断相对参考的变化及典型联会形态。`,
        figure: tracks("参考图与待判带序", rows),
        check: {
          ask: "是否有一侧多出一段，找不到对应带？",
          options: ["有", "没有"],
          answer: unmatched ? 0 : 1,
          why,
        },
        steps: [
          `${evidence}相对参考，最简解释是${card.name}。`,
          `现在只比较实际联会的两侧。${why}${same ? "参考图不参加这一次配对。" : "应把所有相关染色体一起考虑。"}`,
          `可预期${shape}。${unmatched ? "图中横线是为了对齐带序而留空，重点标出的 CD 会拱出。" : same ? "两侧都不同于参考，仍可以彼此匹配。" : mode === 4 ? "高亮的末端在另一个伙伴上找到了对应带。" : "高亮段的方向相反，弯曲后同名带仍能逐一相对。"}`,
        ],
        stepFigures: [
          tracks(
            "比较变化区域",
            rows.map(([s, seq]) => [s, mark(seq.join(""))]),
          ),
          table(
            "只数这次联会的两个来源",
            ["对侧带数", "卡片带数"],
            [
              ["第一条", [side.length - 1, card.strand.length - 1]],
              ...(mode === 4
                ? [["第二条", [mate.length - 1, card.mate.length - 1]] as [string, number[]]]
                : []),
            ],
          ),
          proof,
        ],
        proof,
        result: `卡片相对参考为${card.name}。本次联会可见${shape}。`,
      };
    },
  }),

  numeric({
    key: "C06-U03/x-weighted-loss",
    title: "缺失类少记了，怎样反推重组率",
    intro:
      "标记 D 在缺口之外。带 D 的来源若同时带缺失 Δ，记录中仍可能出现与完整区段相连的 D。要从留下的表型反推重组率，需同时校正分子和分母。",
    boundary:
      "Δ 与完整区段 + 两组原先等多，互惠类等频。两组的相对记录权重是给定的，一组内不再分轻重。权重相同会使两种表型各占一半，无法反推重组率。",
    task: "把 Δ 的权重从零逐步调高，保持可见计数不变。再把 D 和 d 的位置互换，找出应当跟踪哪一个标记。",
    metric: "校正后的重组率",
    refs: { slides: [26, 30, 33], zh: [245, 246, 271] },
    axes: [
      choose("原搭配", ["DΔ / d+", "dΔ / D+"]),
      range("较少表型的记录", 56, 192, 8, 56, "份"),
      range("Δ 相对记录权重", 0, 15, 5, 0, "%"),
    ],
    formula: String.raw`f=\frac{w(1-r)+r}{1+w},\qquad r=\frac{(1+w)f-w}{1-w}`,
    solve: ([phase, small, w]) => {
      const x = phase ? "d" : "D",
        y = phase ? "D" : "d",
        raw = small / 4,
        total = 100 + w;
      const answer = (total * raw - 100 * w) / (100 - w),
        a = answer / 100;
      const proof = table(
        "各取原始权重 100 复算",
        ["原搭配", "重组", "计入合计"],
        [
          [x, [round(w * (1 - a), 4), round(answer, 4), round((total * small) / 400, 4) + "*"]],
          [y, [round(100 - answer, 4), round(w * a, 4), round((total * (400 - small)) / 400, 4)]],
          ["合计", [round(total * (1 - a), 4), round(total * a, 4), total]],
        ],
      );
      return {
        prompt: `虚构标记在缺口之外，原搭配为 ${x}Δ / ${y}+，另一方只给 d。D 完全显性，能从表型读出这一方给 D 还是 d。完整组 + 和缺失组 Δ 原本等多，互惠类等频。+ 全计，Δ 的相对记录权重为 ${w}%。可见的 400 份中 ${x} 有 ${small} 份，${y} 有 ${400 - small} 份。求标记与缺失之间的重组率，填百分号前的数，保留两位小数。`,
        figure: pairs("可见计数和权重", [
          ["原搭配", x + "Δ / " + y + "+"],
          [x, small + " 份"],
          [y, 400 - small + " 份"],
          ["Δ 对 +", w + " / 100"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "设原本 Δ 和 + 各有 100 份。Δ 组中保留原搭配的部分与 + 组中重组的部分会给出同一标记。",
        guide: [
          decide(
            "哪一个标记原先与缺失相连？",
            ["D", "d"],
            phase ? 1 : 0,
            [0],
            "看 Δ 紧跟在哪个字母之后。",
            `原搭配为 ${x}Δ，${x}+ 则来自重组。`,
          ),
          amount(
            "若原先两组权重各为 100，按题意计入后总权重是多少？",
            total,
            "份",
            [3],
            "完整组全计，只对缺失组折算。",
            `100 + ${w} = ${total} 份。`,
          ),
        ],
        steps: [
          `跟踪原来连着缺失的 ${x}。可见比例 f = ${small}/400 = ${raw}%。其中既可能有原搭配 ${x}Δ，也可能有重组后的 ${x}+。`,
          `用原本各 100 份作比例尺，计入后 Δ 有 ${w} 份、+ 有 100 份。若重组率为 r，两组中 ${x} 分别占 1 − r 和 r，故 ${w}(1 − r) + 100r = ${total} × ${raw}%。`,
          `解得 r = (${total} × ${raw}% − ${w}) ÷ ${100 - w} ≈ ${answer.toFixed(2)}%。${w === 0 ? "缺失组完全不计时，可见组恰好只剩完整组，原来的二分之一在分子和分母中相消。" : "部分原搭配也被计入，直接把观察比例当作重组率会偏高。"}`,
        ],
        stepFigures: [
          tracks("原搭配与重组后的组合", [
            ["原搭配", [x + "Δ", y + "+"]],
            ["重组", [x + "+*", y + "Δ"]],
          ]),
          table(
            "仅追踪 " + x,
            ["权重", "组内占比"],
            [
              ["Δ", [w, "1 − r"]],
              ["+", [100, "r"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            2 * raw,
            "可见记录已经使用了新的分母。把可见比例当成原始总体中一个互惠类的频率再乘二，会忽略权重变化。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C06-U03/x-unmasked",
    title: "相邻标记能否由同一缺口解释",
    intro:
      "当一个正常拷贝足以遮盖隐性标记时，另一侧的缺口会让标记显现。先检查显现位置是否连续，再把出现缺口的那条 X 放回四类等可能的组合，解释统计到的雌雄数。",
    boundary:
      "只讨论虚构的 XY 模型。五个标记都能辨认，不发生交换，缺失本身不产生同样的表型。能确定的只是缺口涉及哪些标记，记录比例也不能单独证明缺失。",
    task: "比较只见 2、3 和只见 2、4 时中间的标记。切换计入范围，观察少掉的那类是否会改变对缺口连续性的判断。",
    refs: { slides: [29, 31, 32, 33, 48, 49], zh: [245, 246, 271] },
    axes: [
      choose("显出的标记", ["2 和 3", "3 和 4", "2 至 4", "2 和 4"]),
      choose("计入范围", ["全部合子", "不计缺口 X/Y"], 1),
    ],
    solve: ([card, skip]) => {
      const present = [
        [2, 3],
        [3, 4],
        [2, 3, 4],
        [2, 4],
      ][card];
      const start = present[0],
        end = present[present.length - 1];
      const band = Array.from({ length: 5 }, (_, i) => i + 1);
      const continuous = present.length === end - start + 1,
        males = skip ? 60 : 120;
      const expected = band.filter((i) => i >= start && i <= end);
      const why = continuous
        ? `第 ${start} 到第 ${end} 个标记全部显出，单个连续缺口可以解释。`
        : "若缺口同时跨过 2 和 4，也必经过 3。第 3 个没有显出，与单一连续缺口假设冲突。";
      const proof = table(
        "按假设核对组成与计入数",
        ["另一方 X", "另一方 Y"],
        [
          ["缺口 X", [60, skip ? "0*" : 60]],
          ["完整 X", [60, 60]],
          ["计入", [120, males + "*"]],
        ],
      );
      return {
        prompt: `虚构雌性两条 X 上有 1 至 5 号标记。一条五处都是隐性，另一条原本都能遮盖相应标记。只见第 ${present.join("、")} 处隐性表型，一份正常拷贝就足以遮盖。能否用一个连续缺口解释？再独立检验计数假设，若一条 X 有缺口，另一条完整，另一方给正常 X 或 Y，不考虑交换，四类合子等可能。240 份中${skip ? "仅缺口 X/Y 不计" : "全部计入"}。预计雌雄各多少份？`,
        figure: tracks("按带序查看五个标记", [
          ["标记", band.map(String)],
          ["隐性表型", band.map((i) => (present.includes(i) ? "有" : "无"))],
          ["范围", [skip ? "排除" : "全计", skip ? "缺口 X/Y" : "四类"]],
        ]),
        check: {
          ask: "一个连续缺口是否足以解释显现位置？",
          options: ["足以解释", "不能解释"],
          answer: continuous ? 0 : 1,
          why,
        },
        steps: [
          `第 ${start} 和第 ${end} 个标记都显出。若同一缺口把两处都覆盖，它至少应涉及第 ${expected.join("、")} 处。${why}`,
          `单独看计数假设。母方两条 X 各有一半机会，对方给 X、Y 也各一半。240 ÷ 4 = 60，每种组合各 60 份。`,
          `雌性两类各计 60，合计 120。雄性含完整 X 的计 60，含缺口 X 的计 ${skip ? 0 : 60}，合计 ${males}。计入后雌雄比为 ${skip ? "2∶1" : "1∶1"}。性别比不能补足缺口的带序证据。`,
        ],
        stepFigures: [
          tracks("隐性表型是否出现", [
            ["位置", band.map(String)],
            ["预测", band.map((i) => (expected.includes(i) ? "有*" : "无"))],
            ["实际", band.map((i) => (present.includes(i) ? "有*" : "无"))],
          ]),
          tree("四类组合先等分", "240 份", [
            ["缺口 X", "对方 X", "60 雌"],
            ["缺口 X", "对方 Y", "60 雄"],
            ["完整 X", "对方 X", "60 雌"],
            ["完整 X", "对方 Y", "60 雄"],
          ]),
          proof,
        ],
        proof,
        result: `${why}另按给定的计数假设，计入雌性 120 份、雄性 ${males} 份。`,
      };
    },
  }),

  numeric({
    key: "C06-U04/x-family-weights",
    title: "同一个二比一，下一代还乘三分之二吗",
    intro:
      "Aa 自交的合子依次为 AA、Aa、aa，比例为 1∶2∶1。若 AA 不计入，Aa 在本家系里占三分之二。但家系之间如何分配权重，会影响下一代里杂合子的比例。",
    boundary:
      "从全部为 Aa 的第 0 代开始。各型按自交比例分配，aa 的后代都计入。这是单座位纸笔递推。两处隐性纯合都不计、两种等位组合又保持反相的平衡致死模型，不能套用这里的递推。",
    task: "先比较两种计数法的第 1 代，再向后看几代。找出从哪一代开始，aa 家系在汇总中所占的权重不同。",
    refs: { slides: [45, 46], zh: [253, 254, 271] },
    metric: "计入者中 Aa 的比例",
    axes: [choose("计数方法", ["家系内先归一", "先汇总合子"]), range("代数", 1, 6, 1, 2, "代")],
    formula: String.raw`x'_1=\frac{2x}{3},\qquad x'_2=\frac{x/2}{1-x/4}`,
    solve: ([pooled, n]) => {
      const rule = pooled
        ? "每个亲本先贡献等量合子，合并后去掉 AA 再求比例"
        : "每个家系先去掉 AA 并在家系内归一，再按原亲本比例汇总";
      const series = [1],
        other = [1];
      for (let i = 1; i <= n; i++) {
        series.push((2 * series[i - 1]) / 3);
        other.push(other[i - 1] / 2 / (1 - other[i - 1] / 4));
      }
      const seq = pooled ? other : series,
        last = seq[n - 1],
        answer = 100 * seq[n];
      const proof = table(
        "计入者中 Aa 的比例（%）",
        ["家系先归一", "先汇总合子"],
        series.map((v, i) => [
          "第 " + i + " 代",
          [
            (v * 100).toFixed(3) + (i === n && !pooled ? "*" : ""),
            (other[i] * 100).toFixed(3) + (i === n && pooled ? "*" : ""),
          ],
        ]),
      );
      const recurrence = pooled
        ? "若上一代 Aa 比例为 x，每份亲本贡献等量合子。Aa 合子占 x/2，AA 占 x/4，余下的总量是 1 − x/4。用 (x/2) ÷ (1 − x/4) 递推。"
        : "若上一代 Aa 比例为 x，只有 Aa 家系能给出 Aa。这个家系内先归一后 Aa 占 2/3，aa 家系的 Aa 占 0。下一代是 x × 2/3。";
      return {
        prompt: `虚构单座位模型第 0 代全部为 Aa。每一代都按各自自交分离，AA 不计，其余均计入，aa 后代都是 aa。规定${rule}。第 ${n} 代计入者中 Aa 占百分之几？填百分号前的数，保留三位小数。`,
        figure: pairs("每代如何汇总", [
          ["第 0 代", "全为 Aa"],
          ["不计入", "AA"],
          ["计数方法", pooled ? "先汇总" : "家系内归一"],
          ["目标", n + " 代"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(3),
        hint: "先分开看 Aa 和 aa 两种亲本。它们给出相同数量的合子时，计入的总量是否一样？",
        guide: [
          amount(
            "在 Aa 家系的原始合子中，有百分之几可以计入？",
            75,
            "%",
            [0, 1],
            "列出两份等位标记随机结合的四格。",
            "AA 占四分之一，余下 Aa 与 aa 合计占 75%。",
          ),
          decide(
            "若 Aa 和 aa 家系各给四份合子，哪个家系计入的份数更多？",
            ["Aa 家系", "aa 家系"],
            1,
            [0, 1, 2],
            "aa 家系没有 AA。",
            "Aa 家系的四份中计三份，aa 家系的四份都计入。",
          ),
        ],
        steps: [
          "Aa 家系四份合子中有 1 份 AA、2 份 Aa、1 份 aa，计入后三份中有两份杂合。aa 家系四份都计入，没有杂合子。",
          recurrence,
          `从 x = 1 逐代代入，不提前舍入。第 ${n - 1} 代 Aa 比例约为 ${last.toFixed(6)}，第 ${n} 代按${pooled ? "合并后的总量作分母" : "家系内的 2/3 加权"}，得到 ${answer.toFixed(3)}%。${n === 1 ? "起初只有一种亲本，两种口径相同。" : "先汇总合子时，aa 家系被计入的相对权重更高。"}`,
        ],
        stepFigures: [
          table(
            "每种亲本对应四份合子",
            ["AA", "Aa", "aa", "计入"],
            [
              ["Aa", [1, 2, 1, "3*"]],
              ["aa", [0, 0, 4, "4*"]],
            ],
          ),
          table(
            "上代 Aa 所占比例为 x",
            ["Aa 贡献", "计入总量"],
            [
              ["家系先归一", ["2x/3", "1"]],
              ["先汇总", ["x/2", "1 − x/4"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [100 / 2 ** n, "每代直接减半会一直忽略 AA 的剔除。从第 1 代起，每代都要重新计算计入者的比例。"],
        ],
      };
    },
  }),
  numeric({
    key: "C06-U05/x-pseudolinkage",
    title: "假连锁怎样改变可见组合",
    intro:
      "两个标记本来位于不同染色体上。相互易位杂合时，交替分离能保留成套的区段，邻接分离却可能使一部分区段重复或缺失。两路被记录的机会不同，标记就可能显得总在一起。",
    boundary:
      "只保留图示的交替分离和一种邻接分离，忽略交换，两路各自的两种互惠组合等频。失衡组按给定权重计入。可见的非亲本型比例不等于交换率，记录减少也不一定恰好一半。",
    task: "将邻接组的权重调到零，再逐步恢复。比较原始分离份额与可见比例，交换标记搭配后看哪两格一起变化。",
    refs: { slides: [56, 57, 58], zh: [248, 249, 250, 271] },
    metric: "可见记录中 AB 与 ab 的合计占比",
    axes: [
      range("交替分离占比", 30, 80, 10, 60, "%"),
      range("邻接组记录权重", 0, 50, 5, 25, "%"),
      choose("交替组的标记", ["Ab 和 aB", "AB 和 ab"]),
    ],
    formula: String.raw`P(\text{邻接}\mid\text{计入})=\frac{(1-t)w}{t+(1-t)w},\quad P(\text{交替}\mid\text{计入})=\frac{t}{t+(1-t)w}`,
    solve: ([t, w, phase]) => {
      const alt = 20 * t,
        adj = 2000 - alt,
        kept = (adj * w) / 100,
        n = alt + kept;
      const first = phase ? "AB、ab" : "Ab、aB",
        second = phase ? "Ab、aB" : "AB、ab";
      const target = phase ? alt : kept,
        answer = (100 * target) / n;
      const proof = table(
        "分别检查四个可见组合",
        ["来自", "原始", "计入"],
        ["AB", "ab", "Ab", "aB"].map((g, i) => {
          const fromAlt = phase ? i < 2 : i >= 2;
          return [
            g,
            [
              fromAlt ? "交替" : "邻接",
              (fromAlt ? alt : adj) / 2,
              (fromAlt ? alt : kept) / 2 + (i < 2 ? "*" : ""),
            ],
          ];
        }),
      );
      return {
        prompt: `两对非同源染色体有相互易位。虚构汇总共 2000 份，忽略交换。交替分离占 ${t}%，两种组合 ${first} 等多，全部计入。其余来自一种邻接分离，${second} 等多，各按 ${w}% 计入。问计入的记录中 AB 与 ab 合计占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("两种分离的原始资料", [
          ["原始总数", "2000 份"],
          ["交替", first + " " + t + "%"],
          ["邻接", second + " " + (100 - t) + "%"],
          ["邻接权重", w + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先对两条路径分别计数。最终分母只包括两路实际计入的记录。",
        guide: [
          decide(
            "AB 和 ab 在本题中属于哪一路？",
            ["交替", "邻接"],
            phase ? 0 : 1,
            [1, 2],
            "标记如何分布由题设给定。",
            "交替组是 " + first + "，邻接组是 " + second + "。",
          ),
          amount(
            "两路实际计入的一共有多少份？",
            n,
            "份",
            rows4,
            "交替组不变，只对邻接组乘记录权重。",
            `${alt} + ${adj} × ${w}% = ${n} 份。`,
          ),
        ],
        steps: [
          `交替组是 ${first}，有 2000 × ${t}% = ${alt} 份。邻接组是 ${second}，占其余 ${2000 - alt} 份。`,
          `交替组全部保留，邻接组计入 ${adj} × ${w}% = ${kept} 份。两路合计 ${n} 份，占原始记录的 ${n / 20}%。`,
          `AB 和 ab 来自${phase ? "交替" : "邻接"}组，各有 ${target / 2} 份，合计占 ${target}/${n} ≈ ${answer.toFixed(2)}%。改变计入权重就能改变可见的组合比例，不能把它换算成图距。`,
        ],
        stepFigures: [
          tree("两路只按题设分配", "2000 份", [
            ["交替", first, alt + " 份"],
            ["邻接", second, adj + " 份"],
          ]),
          table(
            "按各路权重重算分母",
            ["原始", "权重", "计入"],
            [
              ["交替", [alt, "100%", alt]],
              ["邻接", [adj, w + "%", kept + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [phase ? t : 100 - t, "这是原始分离份额，邻接组只有一部分计入。分子和分母都要按同一口径统计。"],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U06/x-four-copies",
    title: "从四条中取两条，等位剂量如何分离",
    intro:
      "同源四倍体的一处标记有四份。把四条同源染色体分别编号，配子从中得到两条。即使字母相同，不同编号的组合也必须分别计数。先算单方六种搭配，再把双方合在一起。",
    boundary:
      "按随机染色体分离，同一方任取两条不同的同源染色体，六种无序配对等可能。没有偏好配对或双还原。两方独立结合，出现一份 A 就能表现显性。",
    task: "把两方都调成 AAaa，先看 aaaa 占多少，再切到恰好两份 A。比较只按显隐性和按剂量分组的区别。",
    metric: "目标剂量的子代比例",
    refs: { slides: [83, 86], zh: [258, 259, 272], guide: [94, 98] },
    axes: [
      range("甲的 A 份数", 1, 3, 1, 2, "份"),
      range("乙的 A 份数", 1, 3, 1, 2, "份"),
      range("子代目标 A 份数", 0, 4, 1, 0, "份"),
    ],
    formula: String.raw`P(J=j)=\binom{k}{j}\binom{4-k}{2-j}/\binom{4}{2}`,
    solve: ([k, l, z]) => {
      const genotype = (i: number) => "A".repeat(i) + "a".repeat(4 - i);
      const split = (i: number) => [((4 - i) * (3 - i)) / 2, i * (4 - i), (i * (i - 1)) / 2];
      const [a, b] = [split(k), split(l)];
      const labels = ["aa", "Aa", "AA"];
      const sums = Array<number>(5).fill(0);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) sums[i + j] += a[i] * b[j];
      const answer = (100 * sums[z]) / 36;
      const replace = [k, k, l, l].reduce<number[]>(
        (old, x) =>
          Array.from(
            { length: old.length + 1 },
            (_, i) => ((old[i] ?? 0) * (4 - x) + (old[i - 1] ?? 0) * x) / 4,
          ),
        [1],
      );
      const grid = table(
        "36 种等可能搭配",
        labels.map((name, i) => name + " ×" + b[i]),
        labels.map((name, i) => [name + " ×" + a[i], b.map((n, j) => a[i] * n + (i + j === z ? "*" : ""))]),
      );
      const proof = table(
        "按子代 A 份数合并",
        ["搭配数", "百分比"],
        sums.map((n, i) => [genotype(i), [n, ((100 * n) / 36).toFixed(2) + "%" + (i === z ? "*" : "")]]),
      );
      const pairsOf = (x: number) => [...genotype(x)].map((g, i) => g + (i + 1));
      return {
        prompt: `同源四倍体课堂模型中，甲为 ${genotype(k)}，乙为 ${genotype(l)}。每方四条同源染色体随机给出两条不同的染色体，所有无序对子等可能，不考虑双还原。双方独立结合。子代恰有 ${z} 份 A，即 ${genotype(z)}，占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("同源四倍体的已知条件", [
          ["甲", genotype(k)],
          ["乙", genotype(l)],
          ["每方给出", "不同的两条"],
          ["目标", genotype(z)],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "同一方的四条要按编号区分。先求 aa、Aa、AA 在六种对子中各有几种，再找两方 A 的份数之和。",
        guide: [
          amount(
            "每方能给出几种无序编号对子？",
            6,
            "种",
            [0, 1, 2],
            "有四种首选，第二条不能与第一条相同，每一对还被数了两遍。",
            "4 × 3 ÷ 2 = 6 种。",
          ),
          amount(
            "甲方的六种对子中，Aa 有几种？",
            a[1],
            "种",
            [0, 2],
            "一条从带 A 的同源染色体中取，另一条从带 a 的同源染色体中取。",
            `${k} × ${4 - k} = ${a[1]} 种。`,
          ),
        ],
        steps: [
          `甲有 ${k} 份 A 和 ${4 - k} 份 a，乙有 ${l} 份 A 和 ${4 - l} 份 a。每方四条按编号区分，选两条得到 4 × 3 ÷ 2 = 6 个等可能对子。`,
          `以甲为例，aa 从 ${4 - k} 条中取两条，Aa 从两类各取一条，AA 从 ${k} 条中取两条。按 aa、Aa、AA 的顺序，甲为 ${a.join("∶")}，乙为 ${b.join("∶")}。`,
          `两方独立，共有 6 × 6 = 36 个等可能的编号组合。把 A 份数之和为 ${z} 的格子相加，${a
            .map((v, i) => (z - i >= 0 && z - i < 3 ? v + " × " + b[z - i] : ""))
            .filter(Boolean)
            .join(" + ")} = ${sums[z]} 种。`,
          `所以 ${genotype(z)} 占 ${sums[z]}/36 ≈ ${answer.toFixed(2)}%。若只区分完全显隐性，全部搭配中显性有 ${36 - sums[0]} 种，隐性有 ${sums[0]} 种。`,
        ],
        stepFigures: [
          tracks("编号不同的同源染色体", [
            ["甲", pairsOf(k)],
            ["乙", pairsOf(l)],
          ]),
          table("按配子组成合并", labels, [
            ["甲", a],
            ["乙", b],
          ]),
          grid,
          proof,
        ],
        proof,
        pitfalls: [
          [round(100 * replace[z], 6), "检查是否把同一方的两次取样当成独立抽取。同一条染色体不能再取一次。"],
        ],
      };
    },
  }),
  numeric({
    key: "C06-U06/x-shared-set",
    title: "从单价体反推共有的那一组",
    intro:
      "AB 与 AC 合并后有两组 A，但 B 和 C 各只有一组。不同字母代表的组大小可以不同。若只在同一来源内配对，A 中每一对同源染色体都组成一个二价体，B 和 C 的各条则保持单价。",
    boundary:
      "题中 A、B、C 表示不同来源的整组，数字按染色体条数计。假设同源完全配对，不同来源之间不联会，也没有多价体。仅有总条数而无联会资料时不能拆出各组。",
    task: "固定 AB 和 AC 的条数，再增加观察到的单价体数。看看共有组 A 的条数为何会下降，以及独有组 C 需要补上多少条。",
    metric: "C 组的染色体数",
    refs: { slides: [87, 89, 91], zh: [260, 261, 262, 264], en: [152] },
    axes: [
      range("AB 合计", 10, 18, 2, 12, "条"),
      range("AC 合计", 9, 17, 2, 9, "条"),
      range("单价体数", 11, 17, 2, 11, "个"),
    ],
    formula: String.raw`2A=N_{AB}+N_{AC}-I,\qquad C=N_{AC}-A`,
    solve: ([ab, ac, single]) => {
      const n = ab + ac,
        paired = n - single,
        a = paired / 2,
        b = ab - a,
        c = ac - a;
      const proof = table(
        "按来源复算联会图",
        ["条数", "二价体", "单价体"],
        [
          ["两组 A", [2 * a, a, 0]],
          ["B", [b, 0, b]],
          ["C", [c + "*", 0, c]],
          ["合计", [n, a, single]],
        ],
      );
      return {
        prompt: `一张虚构图中，AB 共 ${ab} 条，AC 共 ${ac} 条，合在一起为 AABC。每个字母代表一整组，同字母等大。只有同源的 A 能一一配成二价体，其余都为单价体。观察到 ${single} 个单价体。C 这一组有多少条染色体？填整数。`,
        figure: pairs("已知来源和联会记录", [
          ["AB", ab + " 条"],
          ["AC", ac + " 条"],
          ["单价体", single + " 个"],
          ["组成", "AABC"],
        ]),
        unit: "条",
        answer: c,
        tolerance: 0,
        hint: "先把单价体占用的染色体扣掉。剩下的来自几组 A？",
        guide: [
          amount(
            "一共多少条染色体参加了二价体配对？",
            paired,
            "条",
            [0, 1, 2],
            "每个单价体占一条，先从总条数中减去。",
            `${ab} + ${ac} − ${single} = ${paired} 条。`,
          ),
          decide(
            "配成二价体的这些染色体由几组 A 提供？",
            ["一组", "两组"],
            1,
            [0, 1, 3],
            "查看合并前的两个来源各带什么。",
            "AB 和 AC 各有一组 A，每个二价体都从两边各取一条。",
          ),
        ],
        steps: [
          `总数 ${ab} + ${ac} = ${n} 条。单价体各占一条，因此用于配对的有 ${n} − ${single} = ${paired} 条。`,
          `两个 A 来源各贡献一半，${paired} ÷ 2 = ${a} 个二价体。每组 A 含 ${a} 条。`,
          `从 AC 扣去一组 A，C 有 ${ac} − ${a} = ${c} 条。用另一侧复核，B 有 ${ab} − ${a} = ${b} 条。两组共 ${b} + ${c} = ${single} 条，恰为单价体数。`,
        ],
        stepFigures: [
          parts("按配对状态分开", "条", [
            ["单价", single],
            ["参加配对", paired],
          ]),
          tracks("只有共有的 A 可以相配", [
            ["来自 AB", ["A ×" + a + "*", "B", "—"]],
            ["来自 AC", ["A ×" + a + "*", "—", "C"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[single, "单价体同时包括 B 和 C。要先求出一组 A，再用 AC 的条数相减。"]],
      };
    },
  }),

  numeric({
    key: "C06-U06/x-triploid-sets",
    title: "三倍体的每一种染色体都分齐了吗",
    intro:
      "随机看一极，某种染色体按 2∶1 分离时会得到一条或两条，按 3∶0 分离时会得到三条或零条。能否组成整套要逐种核对，单看总条数可能认错。",
    boundary:
      "每种独立，分向两极的机会对称。只把每种恰好一条或每种恰好两条列入目标。全三条另算三套，全零另列。题设权重只用于纸面概率，不能据此推断实际育性。",
    task: "先只允许 2∶1，再增加 3∶0 的份额。比较每种都有两条和只看总数达到两套这两个条件。",
    metric: "恰有一套或两套的概率",
    refs: { slides: [83, 84, 85], zh: [259, 271, 272] },
    axes: [range("基本组的种数", 2, 5, 1, 2, "种"), range("每种按 3∶0 分离", 0, 20, 5, 20, "%")],
    formula: String.raw`P(1\text{ 套或 }2\text{ 套})=2\left(\frac{1-t}{2}\right)^x`,
    solve: ([x, t]) => {
      const p = (100 - t) / 200,
        q = t / 200,
        one = p ** x,
        three = q ** x,
        answer = 200 * one;
      const mixed = 100 * (1 - 2 * one - 2 * three);
      const proof = table(
        "逐种核对后的分布",
        ["各类份数", "概率（%）"],
        [
          ["一套", ["全 1", (100 * one).toFixed(5) + "*"]],
          ["两套", ["全 2", (100 * one).toFixed(5) + "*"]],
          ["三套", ["全 3", (100 * three).toFixed(5)]],
          ["空集", ["全 0", (100 * three).toFixed(5)]],
          ["其他", ["不齐", mixed.toFixed(5)]],
        ],
      );
      return {
        prompt: `虚构三倍体有 ${x} 种染色体，每种三条，各种独立分离。对任一种，按 3∶0 分离的概率为 ${t}%，其余按 2∶1 分离，两极方向等可能。从随机一极看，恰好每种都一条或每种都两条的总概率是多少？填百分号前的数，保留三位小数。`,
        figure: pairs("分离模型的条件", [
          ["种数", x],
          ["每种条数", 3],
          ["3∶0", t + "%"],
          ["2∶1", 100 - t + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(3),
        hint: "分别计算全一条、全两条，再相加。每种都有一条或两条还允许各类份数混杂。",
        guide: [
          amount(
            "只追踪一种，随机一极得到恰好一条的概率为百分之几？保留一位小数。",
            (100 - t) / 2,
            "%",
            [2, 3],
            "只有 2∶1 一路能给一条，且随机一极只占其中一半。",
            `${100 - t}% ÷ 2 = ${(100 - t) / 2}%。`,
            1,
          ),
          decide(
            "一种有一条、另一种有两条，能算进本题目标吗？",
            ["能", "不能"],
            1,
            [0, 1],
            "检查所有种类的份数是否相同。",
            "只允许全一条或全两条，不能混合。",
          ),
        ],
        steps: [
          `随机一极得到一条或两条的概率各为 ${100 - t}% ÷ 2 = ${(100 - t) / 2}%。得到零条或三条的概率各为 ${t / 2}%。`,
          `${x} 种彼此独立。全一条的概率为 ${p} 的 ${x} 次方，全两条也一样。两项互斥，合计 2 × (${p} 的 ${x} 次方)，换成百分数约 ${answer.toFixed(3)}%。`,
          `若另有组合表只纳入这两类，它们各占一半。两份独立记录相加后，二套、三套、四套为 1∶2∶1。其中三套由两种次序得到，仍然是整套。`,
        ],
        stepFigures: [
          tree("只看一种染色体", "随机一极", [
            ["3∶0", "0 条", t / 2 + "%"],
            ["2∶1", "1 条", (100 - t) / 2 + "%"],
            ["2∶1", "2 条", (100 - t) / 2 + "%"],
            ["3∶0", "3 条", t / 2 + "%"],
          ]),
          tracks("每格是一种染色体", [
            ["一套", Array(x).fill("1*")],
            ["两套", Array(x).fill("2*")],
            ["混合", ["1", ...Array(x - 1).fill("2")]],
            ...(t ? [["同总数反例", ["1", "3", ...Array(x - 2).fill("2")]] as [string, string[]]] : []),
          ]),
          table(
            "只在目标两类间组合",
            ["一套", "两套"],
            [
              ["一套", ["二套", "三套*"]],
              ["两套", ["三套*", "四套"]],
            ],
          ),
        ],
        proof,
        pitfalls: [
          [round(100 * one, 7), "这个值只包含了一种整套情况。全一条和全两条不能同时发生，概率应相加。"],
          [
            round(100 * (2 * p) ** x, 7),
            "每种都有一条或两条仍允许份数混杂，必须让所有种类同时满足同一种份数。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C06-U07/x-extra-pair",
    title: "多两条，究竟是哪两条",
    intro:
      "在二倍体上多两条，可能是同一编号多两条的四体，也可能是两个不同编号各多一条的双三体。总数相同，按编号区分的可能类型却不同。",
    boundary:
      "只看完整染色体，不区分亲本来源、加入先后和存活。本题假定同一编号的同源体尽量合成一个多价体，不同编号不联会。实际同源体可以有多种配对方式。",
    task: "先只给总条数，再补上四价体或三价体的记录。观察哪类编号组合被排除，以及谁应该除以二。",
    metric: "符合记录的编号组合数",
    refs: { slides: [83, 93, 96], zh: [257, 264, 271] },
    axes: [
      range("正常编号数", 4, 12, 1, 6, "种"),
      choose("联会资料", ["只给总数", "一个四价体", "两个三价体"], 2),
    ],
    formula: String.raw`N_{\rm same}=n,\qquad N_{\rm different}=\binom n2`,
    solve: ([n, mode]) => {
      const distinct = (n * (n - 1)) / 2,
        answer = [n + distinct, n, distinct][mode];
      const obs = ["没有联会记录", `有 1 个四价体和 ${n - 1} 个二价体`, `有 2 个三价体和 ${n - 2} 个二价体`][
        mode
      ];
      const proof = table(
        "按编号区分的候选",
        ["同号", "异号", "合计"],
        [
          ["全部", [n, distinct, n + distinct]],
          ["符合记录", [mode === 2 ? 0 : n, mode === 1 ? 0 : distinct, answer + "*"]],
        ],
      );
      return {
        prompt: `虚构二倍体有 ${n} 个编号，每个编号通常两条。某图多了两条完整染色体，共 ${2 * n + 2} 条，${obs}。假定同号全部联在一起，不同号不联会。只按多出两条的编号区分，不计先后、亲本来源与存活。有多少种符合记录的组合？填整数。`,
        figure: pairs("编号和联会记录", [
          ["正常编号", n],
          ["实有条数", 2 * n + 2],
          ["四价体", mode ? (mode === 1 ? 1 : 0) : "未记录"],
          ["三价体", mode ? (mode === 2 ? 2 : 0) : "未记录"],
        ]),
        unit: "种",
        answer,
        tolerance: 0,
        hint: "把多出的两个编号写成一对，先分开考虑二者相同和不同，再看能否用联会资料排除一类。",
        guide: [
          decide(
            "若两个额外编号不同，按题设各自会形成什么？",
            ["两个三价体", "一个四价体"],
            0,
            [0, 1],
            "每个编号原来有两条。",
            "两个编号各添一条，就有两个三条一组的联会单位。",
          ),
          decide(
            "额外编号为 1、2 和 2、1 是否应分开计数？",
            ["分开", "合并"],
            1,
            [0, 1],
            "题目只看编号剂量。",
            "同一对编号不因书写顺序改变而增加类型。",
          ),
        ],
        steps: [
          `正常共 ${2 * n} 条，实际有 ${2 * n + 2} 条。若两条同号，则这个编号有四条，其余 ${n - 1} 个编号各有两条。若异号，则两个编号各有三条，其余 ${n - 2} 个编号各有两条。`,
          `同号时只选一个编号，共 ${n} 种。异号时先选一个，再选不同的一个，因交换先后不产生新类型，共 ${n} × ${n - 1} ÷ 2 = ${distinct} 种。`,
          `本题${obs}，${mode === 0 ? `两类都保留，${n} + ${distinct} = ${answer} 种` : mode === 1 ? `只符合同号四体，保留 ${n} 种` : `只符合异号双三体，保留 ${distinct} 种`}。`,
        ],
        stepFigures: [
          tracks("只画两个候选编号", [
            ["同号例", ["甲*", "甲*", "甲*", "甲*", "乙", "乙"]],
            ["异号例", ["甲*", "甲*", "甲*", "乙*", "乙*", "乙*"]],
          ]),
          table(
            "两种联会式",
            ["二价体", "三价体", "四价体"],
            [
              ["四体", [n - 1, 0, 1]],
              ["双三体", [n - 2, 2, 0]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            mode === 1 ? distinct : mode === 2 ? n * (n - 1) : n * n,
            mode === 1
              ? "四价体来自同一编号。选两个不同编号会得到双三体。"
              : "核对异号的两条是否按两种相反次序重复计数。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C06-U07/x-trisomic-marker",
    title: "三体标记为什么能给出五比一",
    intro:
      "三体在同一编号上有三条同源染色体。若它给出一条，先在三种单条选择中计数。若给出两条，就在三个无序对子中计数。这两组各自的份额会改变隐性表型的概率。",
    boundary:
      "只研究虚构的一个编号。给定条数后，同源染色体的各个子集等可能，另一方只给 a，两方独立结合。只有完全没有 A 才表现隐性。排除四份组合时分子分母一起调整。",
    task: "先看 AAa 在两路等频时为什么只有一种方式不给 A。改为 Aaa，再让另一方也可能给两条，比较是否计入四份组合的差别。",
    refs: { slides: [93, 96], zh: [264, 265, 272], guide: [94, 101, 102], en: [152] },
    metric: "计入者中隐性表型的比例",
    axes: [
      choose("甲的三条标记", ["AAa", "Aaa"]),
      range("甲只给一条的概率", 20, 80, 5, 50, "%"),
      choose("乙及统计范围", ["aa 全计", "aaa 全计", "aaa 不计四份"]),
    ],
    formula: String.raw`P(\text{隐性}\mid\text{计入})=\frac{P(\text{全为 }a\text{ 且计入})}{P(\text{计入})}`,
    solve: ([kind, p, mode]) => {
      const g = kind ? "Aaa" : "AAa",
        a = kind + 1;
      const one = 6 * p,
        two = 600 - one,
        kept = mode === 2 ? two / 2 : two,
        n = one + kept;
      const h1 = (one * a) / 3,
        h2 = (kept * kind) / 3,
        hidden = h1 + h2,
        answer = (100 * hidden) / n;
      const rule = [
        "乙为 aa，只给一条，全部计入",
        "乙为 aaa，等可能给一条或两条，全部计入",
        "乙为 aaa，等可能给一条或两条，仅四条的组合不计",
      ][mode];
      const doses = mode ? [one / 2, 300, two / 2] : [one, two, 0];
      const proof = table(
        "分路核对表型份额",
        ["计入", "无 A", "有 A"],
        [
          ["甲给一条", [one, h1, one - h1]],
          ["甲给两条", [kept, h2, kept - h2]],
          ["总和", [n, hidden + "*", n - hidden]],
        ],
      );
      return {
        prompt: `虚构标记位于甲的三体染色体上，三条标记为 ${g}。甲给一条的概率为 ${p}%，给两条的概率为 ${100 - p}%，每组内各编号子集等可能。${rule}。两方独立结合，只要有 A 就显性。计入的组合中隐性表型占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("双方在该编号的贡献", [
          ["甲", g],
          ["甲给一条", p + "%"],
          ["乙", mode ? "一或两条 a" : "一条 a"],
          ["四条时", mode === 2 ? "不计" : "计入"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "乙只给 a。先数甲给一条时有几种 a，再数给两条时有几种 aa，最后才按是否计入改分母。",
        guide: [
          amount(
            "甲只给一条时，三种编号选择中有几种不含 A？",
            a,
            "种",
            [0],
            "把字母相同的染色体也分开编号。",
            `${g} 中有 ${a} 条标记为 a。`,
          ),
          amount(
            "甲给两条时，三种无序对子中有几种是 aa？",
            kind,
            "种",
            [0, 1],
            "同一条不能用两次。",
            kind ? "两个 a 只能组成一个 aa 对子。" : "只有一条带 a，任取两条都会包含 A。",
          ),
        ],
        steps: [
          `把三条编号。甲给一条时，三个选择中有 ${a} 个只有 a。给两条时，三个对子中有 ${kind} 个 aa。乙始终不给 A。`,
          `用 600 份等权记录作比例尺。甲给一条的有 ${one} 份，给两条的有 ${two} 份。${mode === 2 ? `后一支有一半遇到乙也给两条，去掉 ${two / 2} 份，余 ${kept} 份。` : "两条路径都完整计入。"}分母为 ${n} 份。`,
          `两路中的全隐性分别有 ${one} × ${a}/3 = ${h1} 份、${kept} × ${kind}/3 = ${h2} 份。隐性表型占 ${hidden}/${n} ≈ ${answer.toFixed(2)}%。${hidden * 6 === n ? "这时显性与隐性恰为 5∶1。" : ""}`,
          `按染色体条数再核对一次。原来两条、三条、四条各占 ${doses.join("、")} 份。计入者中有三条的占 ${doses[1]}/${n} ≈ ${((100 * doses[1]) / n).toFixed(2)}%，这与按字母判读隐性是两个问题。`,
        ],
        stepFigures: [
          tracks("同号的三种单条与对子", [
            ["一条", [...g].map((x, i) => x + (i + 1))],
            ["编号", ["1+2", "1+3", "2+3"]],
            ["两条", [g[0] + g[1], g[0] + g[2], g[1] + g[2]]],
          ]),
          table(
            "两条路径分别计入",
            ["原始", "不计", "计入"],
            [
              ["甲给一条", [one, 0, one]],
              ["甲给两条", [two, two - kept, kept + "*"]],
            ],
          ),
          proof,
          table(
            "按总条数再分组",
            ["两条", "三条", "四条"],
            [
              ["原始", doses],
              ["计入", [doses[0], doses[1] + "*", mode === 2 ? 0 : doses[2]]],
            ],
          ),
        ],
        proof,
        pitfalls: [[round((100 * a) / 3, 6), "这是甲只给一条时无 A 的比例。甲给两条的分支也有记录进入统计。"]],
      };
    },
  }),
  reason({
    key: "C06-U07/x-origin",
    title: "多出的一份来自哪次分裂",
    intro:
      "减Ⅰ分开同源染色体，减Ⅱ分开姐妹染色单体。若标记随着丝粒一起传递，来自同一亲方的两份是不同的字母还是重复的字母，就能帮助区分两次分裂。合子后才出现的差异还要沿细胞分支看。",
    boundary:
      "只看一个编号和一次异常。减数分裂题假定亲方已知、没有其他来源，A 和 B 分别标记甲的两条同源体，乙两条均为 C。只用虚构记录，不推断真实个体或发生概率。",
    task: "先在无交换时比较 ABC、AAC 和 ACC。再允许标记与着丝粒之间有交换。最后用分支记录检查平均两份为什么仍可能存在嵌合。",
    refs: { slides: [100, 101, 111], zh: [267, 272], en: [143, 144, 152] },
    axes: [
      choose("可见记录", ["ABC", "AAC", "ACC", "八细胞分支"]),
      choose("标记与着丝粒之间", ["无交换", "不排除一次"]),
    ],
    solve: ([card, cross]) => {
      if (card === 3) {
        const doses = [2, 2, 2, 2, 2, 2, 1, 3];
        const proof = table(
          "平均值和各支分开看",
          ["细胞数", "每个份数", "合计"],
          [
            ["普通分支", [6, 2, 12]],
            ["异常甲", [1, 1, 1]],
            ["异常乙", [1, 3, 3]],
            ["全体", [8, "均值 2", "16*"]],
          ],
        );
        const why = "此前四个细胞这个编号都为两份。只有最后一对姐妹细胞一少一多，定位到这次有丝分裂。";
        return {
          prompt: `虚构分支图起初有四个细胞，每个在同一编号上都是两份。各分裂一次，四对姐妹细胞依次为 2 与 2、2 与 2、2 与 2、1 与 3 份。所有细胞都计入。此前减数分裂中${cross ? "不排除标记与着丝粒间有一次交换" : "标记与着丝粒间无交换"}。本次只有一次不分离。能用合子形成前的一次不分离单独解释各支差异吗？`,
          figure: tracks("相邻两格来自同一支", [
            ["原支", ["甲", "甲", "乙", "乙", "丙", "丙", "丁", "丁"]],
            ["份数", doses.map(String)],
          ]),
          check: {
            ask: "仅用减数分裂不分离可以解释这张分支图吗？",
            options: ["可以", "不可以"],
            answer: 1,
            why,
          },
          steps: [
            "四个起始细胞都为两份。前三支各得到两个两份细胞，合计六个普通细胞。",
            `第四支从一个两份细胞得到一份和三份。两边合计仍为 4 份，符合这一支有丝分裂时的不分离。${cross ? "即便此前发生过交换，它也不能造成这一次的份数差。" : "本题按份数判读，无需再追踪标记。"}`,
            "合计 6 × 2 + 1 + 3 = 16 份，每细胞平均 16 ÷ 8 = 2 份。但单个细胞有三种剂量，平均值掩盖了嵌合。",
          ],
          stepFigures: [
            tree("从四个等量分支出发", "四个细胞", [
              ["甲", "2 份", "2 与 2"],
              ["乙", "2 份", "2 与 2"],
              ["丙", "2 份", "2 与 2"],
              ["丁", "2 份", "1 与 3"],
            ]),
            tracks("第四支的两个子细胞", [
              ["普通支", ["2", "2"]],
              ["第四支", ["1*", "3*"]],
            ]),
            proof,
          ],
          proof,
          result: why + "平均剂量仍为两份。",
        };
      }
      const record = ["ABC", "AAC", "ACC"][card],
        from = card === 2 ? "乙" : "甲";
      const known = card !== 2 && !cross;
      const stage = card === 0 ? "减Ⅰ" : "减Ⅱ";
      const why =
        card === 2
          ? "乙的两条同源体都是 C，不同同源体一起传来和同一条的两份一起传来都会给出 CC。"
          : cross
            ? "标记与着丝粒可能被一次交换分开。同源体上的标记可以相同，姐妹单体上的标记也可能不同。"
            : card === 0
              ? "甲给出不同的 A、B，两条同源染色体未在减Ⅰ分开。"
              : "甲给出两个 A，无交换时对应同一条同源体的姐妹单体在减Ⅱ未分开。";
      const proof = table(
        "两种分裂路径逐项核对",
        ["可给的标记对", "与记录相符"],
        [
          ["减Ⅰ", [card === 2 ? "CC" : cross ? "AB、AA、BB" : "AB", !known || card === 0 ? "是*" : "否"]],
          ["减Ⅱ", [card === 2 ? "CC" : cross ? "AA、BB、AB" : "AA、BB", !known || card === 1 ? "是*" : "否"]],
        ],
      );
      return {
        prompt: `虚构二倍体甲在一个编号上的标记为 A/B，乙为 C/C。一个合子在该编号读到 ${record} 三份。只发生一次减数分裂不分离，其他分裂正常，标记和着丝粒之间${cross ? "可能有一次交换" : "没有交换"}。哪一方给了两份？能否据此区分减Ⅰ和减Ⅱ？`,
        figure: tracks("双亲和合子的标记", [
          ["甲", ["A", "B"]],
          ["乙", ["C", "C"]],
          ["合子", [...record]],
        ]),
        check: {
          ask: "仅凭这些条件能唯一确定减数分裂的轮次吗？",
          options: ["能", "不能"],
          answer: known ? 0 : 1,
          why,
        },
        steps: [
          `C 只来自乙，A 和 B 只来自甲。${record} 中甲给 ${card === 2 ? 1 : 2} 份，乙给 ${card === 2 ? 2 : 1} 份，因此多出的那一份来自${from}。`,
          `减Ⅰ不分离会让两个同源着丝粒进入同一个产物。减Ⅱ不分离则把一条同源体的两个姐妹着丝粒留在一起。现在要判断 ${["AB", "AA", "CC"][card]} 能否区分两者。`,
          `${why}${known ? `由此可定位到${stage}。` : "现有证据只够判断来源，不能锁定轮次。"}`,
        ],
        stepFigures: [
          tracks("按亲方分配三个标记", [
            ["记录", [...record]],
            ["来自", [...record].map((x) => (x === "C" ? "乙" : "甲"))],
          ]),
          tracks("给出两份的一方，按着丝粒追踪", [
            ["减Ⅰ", ["同源1", "同源2"]],
            ["减Ⅱ", ["同源1", "同源1"]],
            ["或", ["同源2", "同源2"]],
          ]),
          proof,
        ],
        proof,
        result: `${from}方给了两份。${known ? `在所给假设下支持${stage}不分离。` : "减Ⅰ和减Ⅱ都能解释这组标记。"}`,
      };
    },
  }),
];
