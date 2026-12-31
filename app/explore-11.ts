import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, parts, tol } from "./variant-kit.ts";
import { bars, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics11: Topic[] = [
  numeric({
    key: "C11-U01/x-shared-factor",
    title: "从一种产物的活性读出两份拷贝的状态",
    intro:
      "反式调节因子可以由两份拷贝共享，顺式位点的影响却限于相邻的那一份。若只有一份能贡献 Y 活性，Y 的读数就能指明这份是否受阻，再据此合计两份的 Z 活性。",
    boundary:
      "以下是虚构的活性标度。受阻时仍有背景读数，Z 与 Y 各按自己的标度换算。两份 Z 的放行值相同时，单凭 Z 总量分不出哪份受阻。",
    task: "先固定 Y 所在行，比较两种无信号读数。再让两份的 Z 放行值相同，观察哪些信息从合计中消失了。",
    metric: "无信号时的 Z 总活性",
    refs: { slides: [10, 11, 12], en: [490, 491, 493, 504], guide: [165, 166] },
    axes: [
      choose("仅此行有 Y 活性", ["甲", "乙"], 1),
      choose("无信号时 Y 读数", ["2 单位", "30 单位"], 1),
      range("甲放行时 Z", 20, 60, 5, 60, "单位"),
      range("乙放行时 Z", 20, 60, 5, 35, "单位"),
    ],
    formula: "Z=Z_{\\mathrm{I}}+Z_{\\mathrm{II}}",
    solve: ([reporter, high, a, b]) => {
      const name = reporter ? "乙" : "甲";
      const y = high ? 30 : 2;
      const openA = reporter !== high;
      const zA = openA ? a : 2,
        zB = openA ? 2 : b;
      const answer = zA + zB;
      const open = openA ? "甲" : "乙",
        blocked = openA ? "乙" : "甲";
      const proof = table(
        "按同一信号状态逐列合计",
        ["无信号 Z", "无信号 Y", "有信号 Z", "有信号 Y"],
        [
          ["甲", [zA, reporter ? 0 : y, a, reporter ? 0 : 30]],
          ["乙", [zB, reporter ? y : 0, b, reporter ? 30 : 0]],
          ["合计", [answer + "*", y, a + b, 30]],
        ],
      );
      return {
        prompt: `甲乙两份拷贝共享阻遏因子。无信号时仅一份受阻，有信号时两份都放行。Z 受阻时每份为 2 单位，放行时甲为 ${a}、乙为 ${b} 单位。只有${name}能贡献 Y 活性，受阻时为 2、放行时为 30 单位。Y 总活性在无、有信号时分别为 ${y}、30 单位。同一份的 Z 与 Y 受同一局部状态支配。无信号时 Z 总活性为多少单位？填整数。`,
        figure: pairs("受阻与放行的标定值", [
          ["甲 Z（阻／放）", `2／${a}`],
          ["乙 Z（阻／放）", `2／${b}`],
          ["Y 有效行", name],
          ["Y（阻／放）", "2／30"],
          ["Y 实测（无／有）", `${y}／30`],
        ]),
        unit: "单位",
        answer,
        tolerance: 0,
        hint: "只有一行的 Y 有读数。先用 Y 的标定值判断这一行，再利用恰有一份受阻的条件。",
        guide: [
          decide(
            `无信号时，${name}处于哪种状态？`,
            ["受阻", "放行"],
            high ? 1 : 0,
            [2, 3, 4],
            "对照无信号时的读数和 Y 的两个标定值。",
            `Y 的 ${y} 单位只能来自${name}，对应${high ? "放行" : "受阻"}。`,
          ),
          amount(
            "有信号时两份合计的 Z 活性为多少单位？",
            a + b,
            "单位",
            [0, 1],
            "有信号时两份都放行，先算出对照栏。",
            `放行值合计 ${a} + ${b} = ${a + b} 单位。`,
          ),
        ],
        steps: [
          `有信号时 Y 为 30 单位，与放行值相符。无信号时 Y 为 ${y} 单位，说明唯一贡献 Y 的${name}${high ? "仍放行" : "受阻"}。`,
          `无信号时仅一行受阻。${blocked}按背景计 2 单位，${open}按自己的 Z 放行值计 ${openA ? a : b} 单位。Y 活性缺失不会使同一行的 Z 也失活。`,
          `无信号时 Z 合计 ${zA} + ${zB} = ${answer} 单位。有信号时则为 ${a} + ${b} = ${a + b} 单位。${a === b ? "两行放行值相同，若只知道 Z 总量，交换受阻行也得同一答案。" : "两行的放行值不同，哪行受阻会影响总量。"}`,
        ],
        stepFigures: [
          table(
            "先读 Y 的有效行",
            ["无信号", "有信号", "无信号状态"],
            [[name, [y, 30, high ? "放行*" : "受阻*"]]],
          ),
          table(
            "再取每行的 Z 活性",
            ["受阻值", "放行值", "本次取值"],
            [
              ["甲", [2, a, zA + "*"]],
              ["乙", [2, b, zB + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [a + b, "两份都按放行值合计，对应的是有信号的一栏。"],
          [answer - 2, "题中受阻仍有背景活性，别漏掉受阻那一份。"],
        ],
      };
    },
  }),
  reason({
    key: "C11-U02/x-sugar-table",
    title: "两糖四格表能区分几种解释",
    intro:
      "判断乳糖操纵子的表达，先看能否起始，再看阻遏是否解除，最后看激活是否充分。失去对乳糖的依赖时，表达仍可能受葡萄糖影响。把弱表达也记为关闭，会丢掉一部分信息。",
    boundary:
      "三级读数是课堂近似。只比较常规与题列的五种单独偏离，不考虑多处同时变化。若只把强表达记为开，关也可能包含弱表达。",
    task: "在相同的观察组上切换记录精度，比较哪些解释变得难以区分。再找出连三级表也分不开的一组。",
    refs: { slides: [13, 14], zh: [384, 385, 386, 415], en: [494, 504] },
    axes: [
      choose("观察记录", ["甲组", "乙组", "丙组", "丁组", "戊组"], 3),
      choose("记录精度", ["极低、弱、强", "只记强为开"]),
    ],
    solve: ([sample, binary]) => {
      const recorded = [
        [0, 0, 1, 2],
        [1, 2, 1, 2],
        [0, 0, 2, 2],
        [0, 0, 1, 1],
        [0, 0, 0, 0],
      ][sample];
      const display = (v: number) => (binary ? (v === 2 ? "开" : "关") : ["极低", "弱", "强"][v]);
      const rows = (levels: number[]) => [
        levels.slice(0, 2).map(display).join("、"),
        levels.slice(2).map(display).join("、"),
      ];
      const observed = rows(recorded);
      const hypotheses = ["常规", "无阻遏", "始终阻遏", "激活总充分", "无激活", "不能起始"];
      const predictions = hypotheses.map((_, i) =>
        [0, 1, 2, 3].map((cell) => {
          const lactose = cell >= 2;
          const lowGlucose = cell % 2 === 1;
          const blocked = i === 2 || (!lactose && i !== 1);
          const activated = i === 3 || (lowGlucose && i !== 4);
          return i === 5 || blocked ? 0 : activated ? 2 : 1;
        }),
      );
      const fits = predictions.map((p) => p.every((v, i) => display(v) === display(recorded[i])));
      const possible = hypotheses.filter((_, i) => fits[i]);
      const result =
        possible.length === 1
          ? `只有“${possible[0]}”与四格都相符。`
          : `${possible.join("、")}都与记录相符，不能唯一判别。`;
      const proof = table(
        "按葡萄糖高、低依次核对",
        ["无乳糖", "有乳糖", "相符"],
        hypotheses.map((h, i) => [h, [...rows(predictions[i]), fits[i] ? "是*" : "否"]]),
      );
      return {
        prompt: `常规模型下，无乳糖时受阻，读数极低。有乳糖时解除阻遏，葡萄糖高时弱、低时强。另有五种单独偏离可选。无阻遏时两行都解除阻遏，始终阻遏或不能起始时四格均极低，激活总充分或无激活时解除阻遏后分别为强或弱。${binary ? "本表只记强为开，其余记关。" : "本表保留极低、弱、强三级。"}按葡萄糖高、低的顺序，无乳糖行为${observed[0]}，有乳糖行为${observed[1]}。六种解释中是否只有一种相符？`,
        figure: table(
          "观察到的表达",
          ["葡萄糖高", "葡萄糖低"],
          [
            ["无乳糖", recorded.slice(0, 2).map(display)],
            ["有乳糖", recorded.slice(2).map(display)],
          ],
        ),
        check: {
          ask: "四格记录能唯一确定一种解释吗？",
          options: ["能", "不能"],
          answer: possible.length === 1 ? 0 : 1,
          why: result,
        },
        steps: [
          `先统一记录口径。${binary ? "极低和弱在这张表上都写成关，不能把关直接解释为无法起始。" : "极低、弱和强都可分辨，弱表示已解除阻遏但激活不足。"}`,
          `只核对无乳糖一行的${observed[0]}，还有 ${predictions.filter((p) => rows(p)[0] === observed[0]).length} 种解释。再用有乳糖一行的${observed[1]}检查激活和起始条件。`,
          `两行同时相符的有 ${possible.length} 种。${result}${sample === 4 ? "持续受阻与无法起始都能给出全极低。" : binary && sample === 3 ? "这一组的关不能排除有乳糖时仍有弱表达。" : ""}`,
        ],
        stepFigures: [
          table(
            "按本表口径转写",
            ["原级别", "记为"],
            [
              ["受阻或不起始", ["极低", display(0)]],
              ["激活不足", ["弱", display(1)]],
              ["激活充分", ["强", display(2)]],
            ],
          ),
          table(
            "先核对无乳糖的一行",
            ["预期", "与记录相符"],
            hypotheses.map((h, i) => [
              h,
              [rows(predictions[i])[0], rows(predictions[i])[0] === observed[0] ? "是*" : "否"],
            ]),
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C11-U02/x-sensing",
    title: "读穿变化究竟跟随哪一种信号",
    intro:
      "调节蛋白可改变转录起始次数。起始之后，前导翻译停顿能间接反映已装载的转运 RNA 是否充足，核开关则由 RNA 直接结合小分子。两种机制都能改变折叠，判断依据在于它们各自跟随的信号。",
    boundary:
      "这里只比较前导停顿促进读穿和游离信号结合促进提前终止这两个理想模型。游离信号和已装载的转运 RNA 不必同步。一次相符不足以证明直接结合。",
    task: "先让两条线索给出相同预期，再让它们分开。把起始次数换成零，看看还能否推断读穿率。",
    refs: { slides: [15, 16], zh: [387, 388, 416], en: [498, 499, 500], guide: [177, 178] },
    axes: [
      choose("游离信号", ["低", "高"], 1),
      choose("前导翻译", ["停顿", "连续"]),
      choose("读穿数／起始数", ["16／20", "2／20", "0／0"]),
    ],
    solve: ([free, translation, record]) => {
      const ligand = free ? "高" : "低",
        leader = translation ? "连续" : "停顿";
      const start = record === 2 ? 0 : 20;
      const through = [16, 2, 0][record];
      const attenuation = translation === 0;
      const riboswitch = free === 0;
      const grade = (high: boolean) => (high ? "高" : "低");
      const fits = (high: boolean) => (!start ? "未定" : high === (record === 0) ? "相符" : "不符");
      const unique = start > 0 && attenuation === (record === 0) && attenuation !== riboswitch;
      const result = !start
        ? "没有起始，读穿率无定义。这一栏不能区分两种模型。"
        : attenuation === riboswitch
          ? attenuation === (record === 0)
            ? "两种模型的预期相同且都相符，无法区分。"
            : "两种模型的预期相同且都不符，应复核前提。"
          : unique
            ? "只有前导翻译依赖的衰减模型与记录相符。"
            : "只有直接感知游离信号的核开关模型与记录相符。";
      const rate = start ? (through * 100) / start + "%" : "未定义";
      const proof = table(
        "比较起始以后的读穿",
        ["线索", "预期", "核对"],
        [
          ["衰减", [leader, grade(attenuation), fits(attenuation)]],
          ["核开关", [`游离量${ligand}`, grade(riboswitch), fits(riboswitch)]],
          ["记录", [`${through}／${start}`, "—", rate + "*"]],
        ],
      );
      return {
        prompt: `两种解释对读穿率各有预期。衰减模型下前导翻译停顿时为高、连续时为低。核开关模型下游离信号低时为高、高时为低。高指 80%，低指 10%。一份汇总记录的游离信号${ligand}，独立的前导翻译状态记录为${leader}。同一条件的下游统计栏有 ${start} 次转录起始，${through} 次读穿。按题设比例精确匹配，忽略抽样波动。结合游离信号、前导翻译和读穿记录，是否只有衰减模型的预期完全吻合？`,
        figure: pairs("线索和汇总数", [
          ["游离信号", ligand],
          ["前导翻译", leader],
          ["起始次数", start],
          ["读穿次数", through],
        ]),
        check: {
          ask: "在这两种解释中，是否仅衰减模型相符？",
          options: ["是", "不能这样断定"],
          answer: unique ? 0 : 1,
          why: result,
        },
        steps: [
          start
            ? `只对已起始者计算读穿率，${through} ÷ ${start} = ${rate}，属于${grade(record === 0)}读穿。`
            : "读穿次数和起始次数都是 0，不能用 0 除以 0，也不能把这一栏记作低读穿。",
          `前导翻译${leader}，衰减模型预期读穿率${grade(attenuation)}。游离信号${ligand}，本题核开关模型预期读穿率${grade(riboswitch)}。`,
          `${result}判断起始是否受抑还需要可比的起始记录，不能用读穿率代替。`,
        ],
        stepFigures: [
          table("先核对分母", ["读穿", "已起始", "比例"], [["本栏", [through, start, rate + "*"]]]),
          tree("两个模型各自的依据", "起始以后", [
            ["前导翻译", leader, grade(attenuation) + "读穿"],
            ["游离信号", ligand, grade(riboswitch) + "读穿"],
          ]),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  numeric({
    key: "C11-U03/x-nested-bars",
    title: "嵌套条带能把必要信息限在哪几格",
    intro:
      "读一张右端对齐的表达记录图。若同一组织中只有一个必要信息格决定正负，所有阳性条都应包含它，阴性条都应避开它。找最短的已知阳性条和最长的已知阴性条，能把范围夹得最窄。",
    boundary:
      "格号只表示纸面位置，左右端都计入。未知不能当作阴性。全阳性缺少阴性界限，较长条阴性而较短条阳性时应质疑模型。实际的差异区间也可能包含多处信息，不能据此断言它单独充分。",
    task: "比较相同的条带在记录完整与缺一行时给出的范围。哪一条记录的缺失会使候选格变多？",
    refs: { slides: [21, 22], zh: [396], en: [514] },
    metric: "相容的候选区间宽度",
    axes: [
      range("乙条左端", 3, 5, 1, 4, "格"),
      range("丙条左端", 6, 8, 1, 7, "格"),
      range("丁条左端", 9, 11, 1, 10, "格"),
      choose("甲乙丙丁的记录", ["＋＋－－", "＋＋＋－", "＋－－－", "＋＋?－", "＋?－－"]),
    ],
    formula: "[a,12]\\setminus[b,12]=[a,b-1],\\qquad n=b-a",
    solve: ([x, y, z, pattern]) => {
      const names = ["甲", "乙", "丙", "丁"];
      const left = [1, x, y, z];
      const marks = ["＋＋－－", "＋＋＋－", "＋－－－", "＋＋?－", "＋?－－"][pattern].split("");
      const positive = marks.lastIndexOf("＋"),
        negative = marks.indexOf("－");
      const a = left[positive],
        b = left[negative];
      const answer = b - a;
      const cells = Array.from({ length: 12 }, (_, i) => i + 1);
      const proof = tracks("同时符合正负记录的候选格", [
        ["格号", cells.map(String)],
        [names[positive] + "＋", cells.map((i) => (i < a ? "·" : i < b ? "■*" : "■"))],
        [names[negative] + "－", cells.map((i) => (i < b ? "·" : "■"))],
        ["候选", cells.map((i) => (i >= a && i < b ? i + "*" : "·"))],
      ]);
      return {
        prompt: `一张抽象表达图共 12 格。甲、乙、丙、丁均止于第 12 格，左端依次为第 1、${x}、${y}、${z} 格，两端都计入。四条在同一组织的记录依次为 ${marks.join("")}，＋为阳性，－为阴性，? 为未知。假定只有一个必要信息格，包含它的条带为阳性，未包含的为阴性。与已知记录相容的候选区间有多少格？填整数。`,
        figure: pairs(
          "各条覆盖的闭区间与观察",
          left.map((l, i) => [names[i], `${l} 至 12　${marks[i]}`]),
        ),
        unit: "格",
        answer,
        tolerance: 0,
        hint: "右端相同，左端越靠右条带越短。先排除问号，再找相邻的两条相反记录。",
        guide: [
          decide(
            "候选格能否落在某条已知阳性条带之外？",
            ["能", "不能"],
            1,
            [0, 1, 2, 3],
            "候选格须由所有阳性条共同覆盖。",
            `${names[positive]}从第 ${a} 格开始，左端最靠右。`,
          ),
          decide(
            `第 ${b} 格本身能否保留？`,
            ["能", "不能"],
            1,
            [negative],
            "阴性条的第一个格子也属于该条。",
            `${names[negative]}是阴性，从第 ${b} 格起的所有位置都被排除。`,
          ),
        ],
        steps: [
          `先把右端对齐。最短的已知阳性条是${names[positive]}，阳性条的公共范围为第 ${a} 至 12 格。`,
          `最长的已知阴性条是${names[negative]}，它排除了第 ${b} 至 12 格。${marks.includes("?") ? "中间缺了一条观察，不能把问号当作阴性来缩小范围。" : "其余阴性条不会再排除新的位置。"}`,
          `保留第 ${a} 至 ${b - 1} 格，包含两端，共 ${b - 1} − ${a} + 1 = ${answer} 格。${answer === 1 ? "在这个单格模型下只剩一个位置。" : "这些位置都相容，图中没有证据能进一步区分。"}`,
        ],
        stepFigures: [
          tracks(
            "从左到右共十二格",
            left.map((l, i) => [
              names[i] + marks[i],
              cells.map((v) => (v < l ? "·" : i === positive ? "■*" : "■")),
            ]),
          ),
          tracks("排除阴性条覆盖的部分", [
            ["格号", cells.map(String)],
            [names[negative] + "－", cells.map((i) => (i < b ? "·" : "×*"))],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [answer + 1, "若把阴性条的起点也纳入候选区间，会多算一格。"],
          [answer - 1, "两端都计入，最短阳性条的第一个格子仍然符合条件。"],
        ],
      };
    },
  }),
  reason({
    key: "C11-U03/x-boundary",
    title: "绝缘子隔开的是增强作用还是沉默扩展",
    intro:
      "一种边界作用使增强子不能跨越它影响启动子，另一种边界作用限制邻近沉默状态向外扩展。前者要看增强子到启动子的连线，后者要从沉默区向外读。",
    boundary:
      "只比较两张已有示意图，每次单看一种完全阻隔的效应。未获增强时仍可有基础表达，不能把它直接说成沉默。实际边界作用可能并不完全。",
    task: "同一位置的边界在两种图解里未必保护同一侧。先找出甲乙之间的边界，再核对从哪个方向读图。",
    refs: { slides: [33, 34], zh: [396, 397, 404], en: [532] },
    axes: [
      choose("图中的边界", ["甲左侧", "甲与增强子间", "增强子与乙间", "乙右侧"], 2),
      choose("所读的效应", ["阻隔增强", "限制沉默"]),
    ],
    solve: ([gap, silencing]) => {
      const layout = ["左端", "甲", "增强", "乙", "右端"];
      if (silencing) layout[0] = "沉默源";
      layout.splice(gap + 1, 0, "界");
      const a = silencing ? gap >= 1 : gap === 1;
      const b = silencing ? gap === 3 : gap === 2;
      const effect = silencing ? "受沉默覆盖" : "失去增强";
      const state = (hit: boolean) => (silencing ? (hit ? "沉默" : "未被覆盖") : hit ? "仅基础" : "有增强");
      const direction = silencing
        ? "从左端沉默区向右读，遇到边界停止"
        : "从中央增强子分别向两侧读，不能跨过边界";
      const result = `甲${state(a)}，乙${state(b)}。${a && !b ? "只有甲" : "并非只有甲"}${effect}。`;
      const proof = table(
        "分开核对两处结果",
        [silencing ? "在界左侧" : "与增强子隔界", "结果"],
        [
          ["甲", [a ? "是" : "否", state(a) + "*"]],
          ["乙", [b ? "是" : "否", state(b) + "*"]],
        ],
      );
      return {
        prompt: `既有图从左到右为 ${layout.join("、")}。“界”表示完整边界，甲和乙表示两处启动子。${silencing ? "只看从左端向右扩展的沉默区，边界阻止它继续扩展。" : "只看增强作用，原本甲乙都能获得中央增强子的作用，若中间隔着边界则只剩基础表达。"}是否只有甲${effect}？`,
        figure: tracks("按纸面位置从左向右读", [
          ["位置", layout],
          ["图例", layout.map((v) => (v === "界" ? "边界" : v === "甲" || v === "乙" ? "起始" : "·"))],
        ]),
        check: { ask: `是否只有甲${effect}？`, options: ["是", "否"], answer: a && !b ? 0 : 1, why: result },
        steps: [
          `本次只看${silencing ? "沉默扩展" : "增强作用"}。${direction}。`,
          `甲在边界${gap >= 1 ? "左" : "右"}侧。${silencing ? (a ? "沉默源与甲之间没有边界。" : "边界把甲隔在沉默区之外。") : a ? "甲与增强子之间有边界。" : "甲与增强子位于边界同侧。"}甲${state(a)}。`,
          `乙在边界${gap === 3 ? "左" : "右"}侧。${result}${silencing ? "没有被覆盖只说明避开了这一种沉默作用。" : "保留基础表达不能算作完全沉默。"}`,
        ],
        stepFigures: [
          tracks("标明作用来源", [
            ["原图", layout.map((v) => (v === (silencing ? "沉默源" : "增强") ? v + "*" : v))],
          ]),
          tracks("比较甲与边界的位置", [["原图", layout.map((v) => (v === "甲" || v === "界" ? v + "*" : v))]]),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C11-U04/x-stage",
    title: "靶蛋白活性何时低到足以转换阶段",
    intro:
      "在这条简化的发育关系中，靶蛋白维持早期状态，小 RNA 抑制靶蛋白。只有功能活性首次低于门槛时才进入下一阶段。缺少抑制与缺少靶蛋白功能会给出不同的时序。",
    boundary:
      "三格为虚构的连续观察期。信号读数按题设折算成抑制量，实际发育还受其他通路调节。三格都未转换只表示在这段记录中未见转换。",
    task: "比较信号缺失与有信号但无响应两组。再看同样没有信号时，若靶蛋白本身没有功能，结论如何改变。",
    refs: { slides: [43, 45, 46], zh: [411, 416], en: [518] },
    axes: [
      choose("已有记录", ["有信号且响应", "无信号", "有信号无响应", "无信号且靶失活"]),
      range("转换门槛", 2, 8, 1, 4, "单位"),
    ],
    solve: ([sample, cut]) => {
      const periods = ["第一格", "第二格", "第三格"];
      const base = [8, 8, 7];
      const signal = sample === 0 || sample === 2 ? [0, 3, 5] : [0, 0, 0];
      const responsive = sample !== 2;
      const active = sample !== 3;
      const activity = base.map((v, i) => (active ? v - (responsive ? signal[i] : 0) : 0));
      const first = activity.findIndex((v) => v < cut);
      const early = first >= 0 && first < 2;
      const status = !active
        ? "靶蛋白失去功能"
        : !responsive
          ? "靶蛋白有功能但不响应抑制"
          : "靶蛋白有功能且能响应抑制";
      const result =
        first < 0
          ? `三格的活性均未低于 ${cut} 单位，观察期内未见转换。`
          : `${periods[first]}首次低于 ${cut} 单位，${early ? "早于" : "恰在"}第三格转换。`;
      const proof = table("按时间找第一次低于门槛的记录", periods, [
        ["功能活性", activity.map((v, i) => (i === first ? v + "*" : v))],
        ["低于门槛", activity.map((v) => (v < cut ? "是" : "否"))],
        ["阶段", activity.map((_, i) => (first < 0 || i < first ? "早期" : i === first ? "转换*" : "后期"))],
      ]);
      return {
        prompt: `三个连续时期中，维持早期状态的靶蛋白若功能正常且未受抑制，活性依次为 8、8、7 单位。小 RNA 的抑制信号依次为 ${signal.join("、")} 单位。本组${status}。有功能且有响应时扣除信号值，无响应时不扣，靶失活时活性恒为零。活性首次严格低于 ${cut} 单位才转换阶段。转换是否早于第三格？`,
        figure: table("三个观察期的记录", periods, [
          ["基础活性", base],
          ["抑制信号", signal],
          ["靶有功能", periods.map(() => (active ? "是" : "否"))],
          ["能接收信号", periods.map(() => (responsive ? "是" : "否"))],
        ]),
        check: {
          ask: "是否在第一格或第二格就已转换？",
          options: ["是", "否"],
          answer: early ? 0 : 1,
          why: result,
        },
        steps: [
          `本组${status}。${!active ? "即使没有抑制信号，也没有维持早期状态的功能活性。" : !responsive ? "三格都有基础活性，记录中的抑制信号不能降低它。" : "从各格的基础活性中扣除该格的抑制信号。"}`,
          `三个时期的功能活性依次为 ${activity.join("、")} 单位。逐格与 ${cut} 比较，恰好等于门槛时仍维持早期。`,
          `${result}${first === 0 ? "这与早期阶段在观察中被跳过相容。" : first < 0 ? "这与早期状态延续相容。" : "按首次满足条件的格子记录，不重复计入后续时期。"}`,
        ],
        stepFigures: [
          table("先区分信号和实际扣减", periods, [
            ["抑制信号", signal],
            ["实际扣减", signal.map((v) => (!active ? "不适用" : responsive ? v : 0))],
          ]),
          bars(
            "各期功能活性与门槛",
            "单位",
            [
              [periods[0], activity[0]],
              [periods[1], activity[1]],
              [periods[2], activity[2]],
              ["门槛", cut],
            ],
            [3],
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  numeric({
    key: "C11-U06/x-opposing-effects",
    title: "模板变少而每份产出增加，总量怎样变",
    intro:
      "转录受抑和翻译抑制减弱可以同时出现。前者可能减少成熟模板，后者可能提高每份模板的产出。只知道两个方向还不够，需要比较同一时段内的成熟模板数与每份产出。",
    boundary:
      "给定各时段内稳定的成熟模板数，只统计新完成的蛋白。甲基化读数、新生转录本数都不能直接替代成熟模板数。若没有成熟模板，无法反推每份产出。",
    task: "将模板固定在 50 份，以每份产出为横轴，依次比较 19、20、21 个时的总产出。留意为什么两个百分数不能直接相加。",
    metric: "后期新产量相对前期",
    refs: { slides: [72, 76], zh: [406, 411, 416], en: [522, 523, 524] },
    axes: [range("后期成熟模板", 20, 90, 5, 60, "份"), range("后期每份新产出", 11, 25, 1, 15, "个")],
    formula: "\\frac{P_2}{P_1}=\\frac{M_2}{M_1}\\,\\frac{v_2}{v_1}",
    solve: ([remaining, perCopy]) => {
      const total = remaining * perCopy;
      const answer = total / 10;
      const delta = total - 1000;
      const change =
        delta === 0 ? "两种变化恰好抵消。" : `比前期${delta > 0 ? "多" : "少"} ${Math.abs(delta)} 个。`;
      const proof = table(
        "同一时长内的两项贡献",
        ["成熟模板", "每份产出", "总产出"],
        [
          ["前期", [100, 10, 1000]],
          ["后期", [remaining, perCopy, total]],
          ["相对前期", [remaining + "%", perCopy * 10 + "%", answer.toFixed(1) + "%*"]],
        ],
      );
      return {
        prompt: `前后两个等长时段的记录显示，启动子附近甲基化增加，新生转录本数降至原来的 75%，抑制翻译的小 RNA 减少。成熟模板在各时段内稳定，前期 100 份，每份新完成 10 个蛋白，后期 ${remaining} 份，每份新完成 ${perCopy} 个蛋白。后期新完成的蛋白总数是前期的百分之几？填百分号前的数，保留一位小数。`,
        figure: pairs("前期与后期的记录", [
          ["新生转录本", "100% → 75%"],
          ["成熟模板", `100 → ${remaining} 份`],
          ["每份产出", `10 → ${perCopy} 个`],
        ]),
        unit: "%",
        answer,
        tolerance: tol(1),
        hint: "只有成熟模板直接贡献题中统计的产出。先分时段分别求总数，再以前期为分母。",
        guide: [
          decide(
            "每份产出该乘以哪一项？",
            ["新生转录本比例", "成熟模板数"],
            1,
            [0, 1, 2],
            "题中每份指当期可用的一份成熟模板。",
            "成熟模板的存量还受加工和降解影响，不能只看新生量。",
          ),
          amount(
            "前期新完成的蛋白共有几个？",
            1000,
            "个",
            [1, 2],
            "把前期的模板数与同一时期的每份产出相乘。",
            "100 × 10 = 1000 个。",
          ),
        ],
        steps: [
          `前期新完成 100 × 10 = 1000 个蛋白。后期有 ${remaining} 份成熟模板，这项读数直接给出，不能从新生量的 75% 代算。`,
          `后期每份产出是前期的 ${perCopy} ÷ 10 = ${(perCopy / 10).toFixed(1)} 倍。按后期模板数合计，共 ${remaining} × ${perCopy} = ${total} 个。`,
          `后期相对前期为 ${total} ÷ 1000 × 100% = ${answer.toFixed(1)}%。${change}这是相对水平，若要算变化率还须减去 100%。`,
        ],
        stepFigures: [
          table("前期的计数基准", ["模板数", "每份", "合计"], [["前期", [100, 10, "1000*"]]]),
          bars(
            "两段时间内的新产出",
            "个",
            [
              ["前期", 1000],
              ["后期", total],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [remaining, "这只算了成熟模板的变化，每份产出也已改变。"],
          [remaining + perCopy * 10 - 100, "每份的增幅只作用在后期仍有的模板上。两个相对变化因子要相乘。"],
        ],
      };
    },
  }),
  numeric({
    key: "C11-U06/x-maintenance",
    title: "只有部分新侧补上标记时怎样逐轮计算",
    intro:
      "把对称位点的每一侧各记为一个目标。复制后原有的标记都还在，目标总数翻倍。每个带标记的旧侧以概率 m 在对应的新侧补上一份，因此标记数的期望乘以 1 + m，占比却要再除以 2。",
    boundary:
      "仅计带标记的目标侧，不计至少有一侧带标记的双链。假定没有从头标记和主动移除。期望占比不必等于小样本实测值。初始占比为零时无法由前后比例反推维持率。",
    task: "让两轮维持率分别取 0% 和 100%，再比较两轮都不完全维持时的结果。对调两轮，哪些读数会改变？",
    metric: "第二轮末标记比例的期望",
    refs: { slides: [73, 74, 78], zh: [406, 407], en: [522, 524], guide: [174, 177] },
    axes: [
      range("最初标记占比", 20, 100, 20, 80, "%"),
      range("首轮维持率", 0, 100, 10, 50, "%"),
      range("次轮维持率", 0, 100, 10, 50, "%"),
    ],
    formula: "f_{i+1}=f_i\\frac{1+m_i}{2}",
    solve: ([f, m1, m2]) => {
      const added = (f * m1) / 100,
        first = f + added;
      const more = (first * m2) / 100;
      const firstRate = first / 2;
      const answer = (first * (100 + m2)) / 400;
      const proof = table(
        "以最初一百个目标侧为基数",
        ["总侧数", "旧标记", "期望补回", "标记占比"],
        [
          ["首轮", [200, f, added, firstRate + "%"]],
          ["次轮", [400, first, +more.toFixed(1), answer.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt: `最初有 100 个目标侧，其中 ${f}% 带标记。每轮复制后目标侧总数翻倍，保留全部旧标记。每个带标记的旧侧在对应新侧补上一份标记的概率首轮为 ${m1}%，次轮为 ${m2}%。没有其他增加或移除。两轮后带标记的目标侧预计占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("按目标侧计的初值与维持率", [
          ["起初总侧数", 100],
          ["初始标记率", f + "%"],
          ["首轮维持率", m1 + "%"],
          ["次轮维持率", m2 + "%"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先把旧标记和新补的标记加在一起，再除以翻倍后的总数。第二轮的起点是第一轮的全部标记。",
        guide: [
          amount(
            "首轮末预计有多少个带标记的目标侧？",
            first,
            "个",
            [0, 1, 2],
            "旧标记不会因为维持不完全而消失。",
            `原有 ${f} 个，预计补回 ${added} 个，共 ${first} 个。`,
          ),
          amount(
            "第二轮末共有多少个目标侧？",
            400,
            "个",
            [0],
            "包括始终没有标记的目标侧。",
            "两轮各翻一倍，100 × 2 × 2 = 400 个。",
          ),
        ],
        steps: [
          `最初有 ${f} 个标记。首轮补回的期望为 ${f} × ${m1}% = ${added} 个，首轮末预计 ${first} 个，占 200 个目标侧的 ${firstRate}%。`,
          `次轮从 ${first} 个期望标记算起，再补 ${first} × ${m2}% = ${+more.toFixed(1)} 个，预计共 ${+(first + more).toFixed(1)} 个。分母增至 400 个目标侧。`,
          `末轮期望为 ${+(first + more).toFixed(1)} ÷ 400 × 100% = ${answer.toFixed(2)}%。反算次轮维持率，2 × ${answer.toFixed(2)}% ÷ ${firstRate}% − 1 = ${m2}%。`,
        ],
        stepFigures: [
          table("首轮先保留再补回", ["旧标记", "补回", "合计"], [["期望数", [f, added, first + "*"]]]),
          table(
            "次轮以首轮合计为起点",
            ["旧标记", "补回", "合计"],
            [["期望数", [first, +more.toFixed(1), +(first + more).toFixed(1) + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          m1 === 0 && m2 === 0
            ? [f / 2, "只把分母翻了一倍。没有补回时，两轮后分母是原来的四倍。"]
            : [f / 4, "这相当于两轮都没有补回标记，请检查每轮的维持率。"],
        ],
      };
    },
  }),
  numeric({
    key: "C11-U07/x-occupancy",
    title: "变体信号变弱，所占的份额也下降了吗",
    intro:
      "同一窗口的变体读数会随总占据和变体份额一起变化。先用变体数除以相应的总位数，再比较前后两次的份额。两个相邻窗口合看时，应先合计分子和分母。",
    boundary:
      "两次读数都按同一尺度换算为占据位数，变体是其中一部分。相邻窗恰好补足差额只能说明合计不变，无法证明是同一批颗粒平移。总位数为零或参照份额为零时不可求相对值。",
    task: "先看甲窗从 100 和 40 降到 60 和 24 的例子，再读两窗合计。把相邻窗设为读数不变，比较两种范围的结果。",
    metric: "后期份额相对前期",
    refs: { slides: [90, 94, 95, 96], en: [521, 522], zh: [404, 406] },
    axes: [
      range("后期甲窗总位数", 40, 100, 10, 60, "个"),
      range("后期甲窗变体数", 8, 36, 4, 24, "个"),
      choose("乙窗记录", ["前后相同", "恰补甲窗差额"], 1),
      choose("统计范围", ["仅甲窗", "甲乙合计"]),
    ],
    formula: "R=\\frac{V_2/T_2}{V_1/T_1}",
    solve: ([totalA, variantA, offset, pooled]) => {
      const totalB = offset ? 200 - totalA : 100;
      const variantB = offset ? 80 - variantA : 40;
      const scope = pooled ? "甲乙合计" : "仅甲窗";
      const t0 = pooled ? 200 : 100,
        v0 = pooled ? 80 : 40;
      const t = totalA + (pooled ? totalB : 0),
        v = variantA + (pooled ? variantB : 0);
      const answer = (100 * v * t0) / (t * v0);
      const direction = v * t0 === v0 * t ? "不变" : v * t0 > v0 * t ? "上升" : "下降";
      const proof = table(
        `${scope}的份额变化`,
        ["变体数", "总位数", "份额", "相对前期"],
        [
          ["前期", [v0, t0, "40%", "100%"]],
          ["后期", [v, t, ((100 * v) / t).toFixed(2) + "%", answer.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt: `相邻甲乙两窗的总占据位数和其中变体位数可直接比较。前期每窗总数 100 个，其中变体 40 个。后期甲窗总数 ${totalA} 个、变体 ${variantA} 个，乙窗总数 ${totalB} 个、变体 ${variantB} 个。按“${scope}”统计，用变体数除以总位数求份额。后期份额为前期的百分之几？中途不舍入，填百分号前的数，保留两位小数。`,
        figure: pairs("总位数／其中变体数", [
          ["前期甲窗", "100／40"],
          ["前期乙窗", "100／40"],
          ["后期甲窗", `${totalA}／${variantA}`],
          ["后期乙窗", `${totalB}／${variantB}`],
          ["范围", scope],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先按指定窗口算各期的份额。比较两个份额时，参照值是前期份额。",
        guide: [
          decide(
            "指定范围内，能否直接用变体数的前后比代替份额的前后比？",
            ["能", "不能"],
            t === t0 ? 0 : 1,
            [0, 1, 2, 3, 4],
            "先看两次的总位数能否约掉。",
            `前期总位数 ${t0}，后期 ${t}，分母${t === t0 ? "相同，可以约去" : "不同，需分别计算份额"}。`,
          ),
          amount(
            "按指定范围，后期除变体外有多少个占据位？",
            t - v,
            "个",
            pooled ? [2, 3, 4] : [2, 4],
            "变体位已经包含在总位数内。",
            `${t} − ${v} = ${t - v} 个，不能把变体数再加进总位数。`,
          ),
        ],
        steps: [
          `统计范围为${scope}。前期有 ${v0} 个变体位，占用 ${t0} 个总位中的 40%。`,
          `后期有 ${pooled ? variantA + " + " + variantB + " = " : ""}${v} 个变体位，共 ${pooled ? totalA + " + " + totalB + " = " : ""}${t} 个位。暂保留分数 ${v}/${t}。`,
          `后期份额相对前期为 (${v}/${t}) ÷ (${v0}/${t0}) × 100%，保留两位小数得 ${answer.toFixed(2)}%，份额${direction}。${offset ? "乙窗补足了甲窗的差额，但不能据此确认颗粒发生平移。" : "乙窗没有同步补足甲窗减少的变体数。"}`,
        ],
        stepFigures: [
          parts("前期按该范围拆分", "个", [
            ["变体位", v0],
            ["其余位", t0 - v0],
          ]),
          table(
            "后期各窗与本次取数",
            ["总位数", "变体数"],
            [
              ["甲窗", [totalA, variantA]],
              ["乙窗", [totalB, variantB]],
              ["取数", [t + "*", v + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[(100 * v) / t, "这只是后期自身的变体份额，还需与前期的 40% 相比。"]],
      };
    },
  }),
  numeric({
    key: "C11-U08/x-rna-share",
    title: "RNA 质量最多，分子数也最多吗",
    intro:
      "同一批 RNA 可以按总质量分组，也可以按分子个数分组。平均每个分子越重，同样质量所含的分子越少。从质量图转到数量图，需要把每一类分别换算成分子数，再重新求总数。",
    boundary:
      "这里使用虚构的相对质量单位，三类互不重叠且包含全部分子。不给各类平均分子质量时，不能仅由总质量还原数量图。图中的相对质量与组成仅用于练习。",
    task: "先把中类总质量设为零。固定两类质量，观察长类平均质量增大时，质量占比和分子数占比各自怎样变化。",
    refs: { slides: [97, 98], zh: [378, 414], en: [276, 277] },
    metric: "长类分子数占比",
    axes: [
      range("长类总质量", 600, 1800, 300, 1200, "单位"),
      range("长类每个平均质量", 5, 30, 5, 20, "单位"),
      range("中类总质量", 0, 600, 100, 0, "单位"),
    ],
    formula: "s_i=\\frac{M_i/\\bar m_i}{\\sum_j M_j/\\bar m_j}",
    solve: ([mass, weight, other]) => {
      const long = mass / weight,
        mid = other / 4;
      const count = long + mid + 300,
        total = mass + other + 300;
      const answer = (100 * long) / count;
      const massShare = (100 * mass) / total;
      const order = long === 300 ? "与短类分子数相同" : long < 300 ? "分子数却少于短类" : "分子数也多于短类";
      const proof = table(
        "同一批 RNA 的两种占比",
        ["质量", "质量占比", "个数", "数量占比"],
        [
          ["长类", [mass, massShare.toFixed(2) + "%", long, answer.toFixed(2) + "%*"]],
          [
            "中类",
            [other, ((100 * other) / total).toFixed(2) + "%", mid, ((100 * mid) / count).toFixed(2) + "%"],
          ],
          ["短类", [300, (30000 / total).toFixed(2) + "%", 300, (30000 / count).toFixed(2) + "%"]],
          ["合计", [total, "100%", count, "100%"]],
        ],
      );
      return {
        prompt: `一批 RNA 只分长、中、短三类，总质量依次为 ${mass}、${other}、300 个相对质量单位，每个分子的平均质量依次按 ${weight}、4、1 单位计。质量为零的类别没有分子。长类分子数占全部分子数的百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("各类总质量／每个平均质量", [
          ["长类", `${mass}／${weight}`],
          ["中类", `${other}／4`],
          ["短类", "300／1"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "分别把三类质量除以对应的平均质量，不能直接把质量相加当作总个数。",
        guide: [
          amount(
            "长类共有几个分子？",
            long,
            "个",
            [0],
            "平均分子质量表示每个分子平均占用的质量。",
            `${mass} ÷ ${weight} = ${long} 个。`,
          ),
          amount(
            "中类和短类共有几个分子？",
            mid + 300,
            "个",
            [1, 2],
            "平均质量不同，要分别相除再相加。",
            `${other} ÷ 4 + 300 ÷ 1 = ${mid + 300} 个。`,
          ),
        ],
        steps: [
          `按质量统计，总质量为 ${mass} + ${other} + 300 = ${total} 单位，长类约占 ${massShare.toFixed(2)}%。这一比例还没有考虑分子轻重。`,
          `按个数重算，长类 ${mass} ÷ ${weight} = ${long} 个，中类 ${other} ÷ 4 = ${mid} 个，短类 300 ÷ 1 = 300 个。合计 ${count} 个。`,
          `长类分子数占 ${long} ÷ ${count} × 100%，保留两位小数得 ${answer.toFixed(2)}%。长类总质量大于短类，${order}。`,
        ],
        stepFigures: [
          parts("按总质量划分", "单位", [
            ["长类", mass],
            ["中类", other],
            ["短类", 300],
          ]),
          parts("按分子个数重新划分", "个", [
            ["长类", long],
            ["中类", mid],
            ["短类", 300],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[massShare, "这是长类的质量占比。长类的单个分子较重，须先把三类都换成个数。"]],
      };
    },
  }),
  numeric({
    key: "C11-U09/x-paramutation",
    title: "副突变中，来源标签与表达状态怎样分开算",
    intro:
      "普通高色显性模型中，只要保留一个高色来源的活跃拷贝，就呈高色。副突变现象提示，原来的伙伴分离后，来源标签仍在，表达状态却可能改变。尤其要看两份都来自原高色一系的后代。",
    boundary:
      "这里只比较普通显性与一个独立保留低态的纸面模型。保留概率是题给假设。分离后仍低表达支持状态延续，是否还能影响新的伙伴需要另有证据。",
    task: "比较从未保留低态和完全保留低态两端。再读中间档，找出为什么双高来源一行要用概率的平方。",
    refs: { slides: [112, 113, 114, 115], guide: [186, 187, 202] },
    metric: "带高色来源却呈低色的期望数",
    axes: [range("后代总数", 400, 4000, 400, 800, "个"), range("每份高来源保留低态", 0, 100, 10, 50, "%")],
    formula: "E=N\\left(\\frac{q^2}{4}+\\frac q2\\right)",
    solve: ([n, p]) => {
      const hh = n / 4,
        hl = n / 2;
      const bothLow = (hh * p * p) / 10000,
        oneLow = (hl * p) / 100;
      const answer = bothLow + oneLow;
      const proof = table(
        "低色后代按来源拆开",
        ["期望总数", "低色概率", "计入本题"],
        [
          ["高／高", [hh, (p * p) / 100 + "%", bothLow]],
          ["高／低", [hl, p + "%", oneLow]],
          ["低／低", [hh, "100%", "排除"]],
          ["有高来源", [hh + hl, "—", answer + "*"]],
        ],
      );
      return {
        prompt: `纸面家系的两亲本各有高、低两个来源标签，各以一半概率独立传出其一。低来源恒为低态。每份高来源独立地以 ${p}% 概率保留低态，否则活跃。只要一份活跃就呈高色。存活无差异，${n} 个后代中，至少有一个高来源标签却呈低色的预计有几个？填整数。`,
        figure: pairs("来源分离与状态保留", [
          ["亲本一传高来源", "1/2"],
          ["亲本二传高来源", "1/2"],
          ["高来源保留低态", p + "%"],
          ["低来源为低态", "100%"],
          ["后代数", n],
        ]),
        unit: "个",
        answer,
        tolerance: 0,
        hint: "按来源先列高高、高低、低低三组。只在前两组中判断还有没有活跃拷贝。",
        guide: [
          amount(
            "两份都来自原高色一系的后代预计有几个？",
            hh,
            "个",
            [0, 1, 4],
            "这里只问来源，暂不看表达。",
            `${n} × 1/2 × 1/2 = ${hh} 个。`,
          ),
          decide(
            "一高一低的来源组合要呈低色，几份高来源必须保留低态？",
            ["一份", "两份"],
            0,
            [2, 3],
            "低来源本来就处于低态。",
            "这组只有一份高来源，只有它的状态还不确定。",
          ),
        ],
        steps: [
          `按来源分离，高高、高低、低低的概率依次为 1/4、1/2、1/4。对应 ${hh}、${hl}、${hh} 个。最后一组没有高来源标签，先排除。`,
          `高高组已经与原低来源分开，两份高来源都须保留低态，期望为 ${hh} × (${p}%)² = ${bothLow} 个。高低组只需一份保留，期望为 ${hl} × ${p}% = ${oneLow} 个。`,
          `合计 ${bothLow} + ${oneLow} = ${answer} 个。${p === 0 ? "这与普通高色显性预期一致。" : p === 100 ? "所有带高来源标签的后代都呈低色，来源的分离比例仍未改变。" : "普通高色显性预期这两组都呈高色。此处只改变表达状态的假设。"}`,
        ],
        stepFigures: [
          table(
            "双亲各传一个标签",
            ["传高", "传低"],
            [
              ["传高", ["高高", "高低"]],
              ["传低", ["低高", "低低"]],
            ],
          ),
          table(
            "保持低态要满足几份",
            ["高来源数", "低色概率", "低色期望"],
            [
              ["高高", [2, `(${p}%)²`, bothLow + "*"]],
              ["高低", [1, p + "%", oneLow + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[answer + hh, "低低组也呈低色，却没有高来源标签，不能计入本题。"]],
      };
    },
  }),
  numeric({
    key: "C11-U09/x-generation-bounds",
    title: "分代比例只报范围，记录数至少相差多少",
    intro:
      "两代各自的比例需要先换到各自的整数计数。求前一代比后一代至少多几份，就取前一代的最小可行数和后一代的最大可行数。严格小于某个比例时，恰好达到上界也不算。",
    boundary:
      "两个样本独立，比例边界准确且没有四舍五入。计数差不能解释成同一家系丢失的份数，也不能把两代比例相除当成留存概率。判断跨代延续还要分清哪些代次曾直接接触原有因素。",
    task: "把后一代定在 120 份和 10% 的上界，比较小于和不超过。换到上界对应非整数的组合，再核对两种结果。",
    refs: { slides: [124, 125], guide: [186, 187, 202], en: [532] },
    metric: "前一代至少多出的记录数",
    axes: [
      range("前一代样本", 120, 220, 10, 200, "份"),
      range("后一代样本", 80, 180, 10, 120, "份"),
      range("后一代比例上界", 5, 20, 5, 10, "%"),
      choose("上界写法", ["小于", "不超过"]),
    ],
    formula:
      "L=\\lceil 0.35N_1\\rceil,\\quad U_{<}=\\lceil pN_2\\rceil-1,\\quad U_{\\le}=\\lfloor pN_2\\rfloor",
    solve: ([n, m, p, inclusive]) => {
      const low = Math.ceil((n * 35) / 100),
        high = Math.floor((n * 45) / 100);
      const limit = (m * p) / 100;
      const upper = inclusive ? Math.floor(limit) : Math.ceil(limit) - 1;
      const word = inclusive ? "不超过" : "小于";
      const answer = low - upper;
      const proof = table(
        "用相向的两个端点求最小差",
        ["样本数", "最少", "最多", "本次取值"],
        [
          ["前一代", [n, low, high, low + "*"]],
          ["后一代", [m, 0, upper, upper + "*"]],
          ["最小差", ["—", "—", "—", answer + "*"]],
        ],
      );
      return {
        prompt: `两代独立抽取的虚构记录中，前一代共 ${n} 份，呈某状态的比例为 35% 至 45%，两端都包括。后一代共 ${m} 份，该比例${word} ${p}%。边界均准确，未作舍入。前一代呈该状态的记录数至少比后一代多多少份？填整数。`,
        figure: pairs("两个独立样本的已知界限", [
          ["前一代样本", n],
          ["前一代比例", "35% 至 45%"],
          ["后一代样本", m],
          ["后一代比例", `${word} ${p}%`],
        ]),
        unit: "份",
        answer,
        tolerance: 0,
        hint: "先找出两代可取的整数范围。让前一代尽可能少，后一代尽可能多，就能得到最小差。",
        guide: [
          amount(
            "前一代呈该状态的最少有多少份？",
            low,
            "份",
            [0, 1],
            "最小整数也必须达到 35% 的下界。",
            `${n} × 35% = ${(n * 35) / 100}，向上取整得 ${low} 份。`,
          ),
          decide(
            "后一代按比例上界换算出的界值本身能取吗？",
            ["能", "不能"],
            inclusive && Number.isInteger(limit) ? 0 : 1,
            [2, 3],
            "界值既要是整数，还要允许等号。",
            `界值为 ${limit}，计数${word}这一数值，最多为 ${upper} 份。`,
          ),
        ],
        steps: [
          `前一代的两个界值为 ${n} × 35% = ${(n * 35) / 100} 和 ${n} × 45% = ${(n * 45) / 100}。下界向上、上界向下取整，得 ${low} 至 ${high} 份。`,
          `后一代的计数${word} ${m} × ${p}% = ${limit}。${Number.isInteger(limit) ? (inclusive ? "等号允许，整数界值本身可取。" : "界值恰为整数，但严格小于要再减一份。") : "界值不是整数，两种上界写法得到相同的最大整数。"}最多 ${upper} 份。`,
          `前一代取下端，后一代取上端，两者可同时出现。最小差为 ${low} − ${upper} = ${answer} 份。样本没有逐家系配对，这个差不能当作失去状态的家系数。`,
        ],
        stepFigures: [
          table(
            "前一代的两个端点",
            ["比例", "界值", "可取整数"],
            [
              ["下端", ["35%", (n * 35) / 100, low + "*"]],
              ["上端", ["45%", (n * 45) / 100, high]],
            ],
          ),
          table(
            "后一代紧邻上界的两个数",
            ["计数 × 100", "界值 × 100", "合格"],
            [
              [upper + " 份", [upper * 100, m * p, "是*"]],
              [upper + 1 + " 份", [(upper + 1) * 100, m * p, "否"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[high - upper, "前一代取了上端。要让两代相差最小，前一代应取最少的份数。"]],
      };
    },
  }),
];
