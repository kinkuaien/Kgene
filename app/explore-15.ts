import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics15: Topic[] = [
  reason({
    key: "C15-U01/x-reciprocal-evidence",
    title: "正反交的差异能排除哪些解释",
    intro:
      "互换供卵方后，两支子代的颜色可能不同。核基因母源效应看供卵方的二倍体核基因型，母系胞质遗传沿供卵方传递标记，伴 X 隐性遗传还要区分雌雄。三种解释对后代的预期并不总是相同。",
    boundary:
      "比较的是两个纯系的理论分布，假定完全外显、胞质标记同质且无新变化。这里只检验三个给定模型。小家系中恰好同色的记录不能当作理论上的全同色。",
    task: "从仅有 F₁ 雄性记录开始，依次查看雌性和 F₂。每次只排除与已知记录矛盾的模型。",
    refs: { slides: [2, 4, 5], zh: [320, 321, 322, 335], guide: [79, 80, 84, 85] },
    axes: [
      choose("可见记录", ["仅 F₁ 雄性", "F₁ 雌雄", "F₂ 两支全深", "F₂ 仍分两色"], 1),
      choose("待检解释", ["核基因母源效应", "母系胞质", "伴 X 隐性"]),
    ],
    solve: ([stage, query]) => {
      const labels = ["核基因母源效应", "母系胞质", "伴 X 隐性"],
        applicable = [stage !== 3, stage !== 2, stage === 0];
      const seen = stage > 0,
        f2 = stage >= 2,
        second = stage === 2 ? "深" : stage === 3 ? "浅" : "—";
      const female = seen ? "雌性也分别全深、全浅" : "雌性记录未给出";
      const later = f2 ? `F₂ 雌雄在各自支内同色，甲支全深，乙支全${second}。` : "没有 F₂ 记录。";
      const sex = seen
        ? "乙支雌性全浅，与伴 X 隐性模型预期的全深冲突。"
        : "缺少雌性记录，仅凭雄性子代的颜色还不能排除伴 X 隐性。";
      const maternal = f2
        ? stage === 2
          ? "乙支 F₂ 由浅转深，符合两支供卵者核基因型相同的预期。"
          : "乙支 F₂ 仍浅，与 Dd 供卵者使整支显深的预期矛盾。"
        : "没有 F₂ 记录，尚不能据此区分母源核效应和母系胞质。";
      const cyt = f2
        ? stage === 3
          ? "乙支仍浅，符合沿供卵方保留浅色标记的预期。"
          : "乙支转为深色，排除了严格保留浅色标记的模型。"
        : "两支 F₁ 的记录与各自的胞质来源相符，仍需后续世代区分。";
      const why = [maternal, cyt, sex][query],
        survivors = labels.filter((_, i) => applicable[i]);
      const proof = table(
        "各假说对乙支的预测",
        ["F₁ 雄", "F₁ 雌", "F₂", "判断"],
        [
          ["母源核效应", ["浅", "浅", "全深", applicable[0] ? "保留*" : "排除*"]],
          ["母系胞质", ["浅", "浅", "全浅", applicable[1] ? "保留*" : "排除*"]],
          ["伴 X 隐性", ["浅", "深", "雌雄各 1∶1", applicable[2] ? "保留*" : "排除*"]],
        ],
      );
      return {
        prompt: `虚构昆虫的深、浅两个纯系正反交，甲支由深系供卵，乙支由浅系供卵。F₁ 雄性在甲、乙两支分别全深、全浅，${female}。${later}若有 F₂，均来自各支内的 F₁ 雌雄。考虑三种完全外显模型，第一种由供卵方核基因型决定，DD、Dd 使子代显深，dd 使子代显浅。第二种由同质胞质标记严格随卵传递。第三种为 XY 系统中浅色伴 X 隐性。按理论分布，能排除“${labels[query]}”吗？`,
        figure: table(
          "两支已知颜色，横线表示未记录",
          ["供卵纯系", "F₁ 雄", "F₁ 雌", "F₂"],
          [
            ["甲", ["深", "深", seen ? "深" : "—", f2 ? "深" : "—"]],
            ["乙", ["浅", "浅", seen ? "浅" : "—", second]],
          ],
        ),
        check: {
          ask: `“${labels[query]}”与已有记录是否矛盾？`,
          options: ["相容，暂时保留", "矛盾，可以排除"],
          answer: applicable[query] ? 0 : 1,
          why,
        },
        steps: [
          `伴 X 隐性模型下，雄性只从供卵方得到 X，故甲深乙浅。两支雌性各得一个深色与一个浅色版本，都应显深。${sex}`,
          `若由供卵方核基因型决定，亲代 DD 和 dd 分别使 F₁ 显深和显浅。两支 F₁ 供卵者本身都是 Dd，F₂ 应全部显深。${maternal}`,
          `若由同质胞质决定，甲支的深色和乙支的浅色会分别沿母系延续。${cyt}三种解释中仍相容的有 ${survivors.length} 种。`,
        ],
        stepFigures: [
          table(
            "伴 X 隐性模型的 F₁",
            ["雄性预期", "雌性预期", "雌性记录"],
            [
              ["甲", ["深", "深", seen ? "深" : "—"]],
              ["乙", ["浅", "深*", seen ? "浅*" : "—"]],
            ],
          ),
          tree("母源核效应的代际延迟", "核基因型决定下一代", [
            ["甲支", "F₁ 为 Dd", "F₂ 全深"],
            ["乙支", "F₁ 为 Dd", "F₂ 全深"],
          ]),
          proof,
        ],
        proof,
        result: `现有证据与${survivors.join("、")}相容。${survivors.length > 1 ? "仍有多种解释。" : "此结论只限于给定的三个模型。"}`,
      };
    },
  }),
  reason({
    key: "C15-U02/x-tetrad-sources",
    title: "同一四分体里，三列标记各随哪一方",
    intro:
      "一个完整四分体可同时保留核位点分离和两类细胞器的单亲来源。先按各自的规则填核、质体与线粒体三列，再逐格判断由它们共同决定的外观，才能看出哪一列的差异被遮住了。",
    boundary:
      "＋和−表示交配型。本题指定质体随＋、线粒体随−，并假定单一核位点正常分离。这个方向不能推广到所有物种。四格整齐一致本身也不足以判定来自哪一方。",
    task: "交换亲本的图案标记，再切换徽记的显示条件。观察核标记仍按 2∶2 分离时，外观何时会变成全同。",
    refs: { slides: [7, 12, 13], zh: [335], guide: [80] },
    axes: [
      choose("蓝色质体来自", ["＋方", "−方"]),
      choose("圆形线粒体标记来自", ["＋方", "−方"], 1),
      choose("显示徽记的规则", ["A 或蓝色", "A 且圆形", "A 或蓝圆齐备"]),
    ],
    solve: ([blue, round, rule]) => {
      const plastids = blue ? ["黄", "蓝"] : ["蓝", "黄"],
        mito = round ? ["方", "圆"] : ["圆", "方"];
      const p = plastids[0],
        m = mito[1],
        nuc = ["A", "a", "a", "A"];
      const rules = [
        "有 A 或有蓝色质体，满足任一项即可",
        "同时有 A 和圆形线粒体标记",
        "有 A，或同时有蓝色质体和圆形线粒体标记",
      ];
      const visible = nuc.map((n) =>
        rule === 0
          ? n === "A" || p === "蓝"
          : rule === 1
            ? n === "A" && m === "圆"
            : n === "A" || (p === "蓝" && m === "圆"),
      );
      const split = visible[0] !== visible[1],
        pattern = split ? "两显两隐" : visible[0] ? "四格全显" : "四格全隐";
      const why = split
        ? "两类核标记对应不同外观，徽记显隐保留了核分离的图样。"
        : visible[0]
          ? "胞质条件已经足以显示徽记，带 a 的两格也显现。"
          : "必需的圆形标记缺失，即使带 A 也不显示徽记。";
      const repeat = (s: string) => nuc.map(() => s);
      const proof = tracks("逐列对齐四个产物", [
        ["核", nuc],
        ["质体", repeat(p)],
        ["线粒体", repeat(m)],
        ["徽记", visible.map((v) => (v ? "显*" : "隐*"))],
      ]);
      return {
        prompt: `一份虚构四分体记录中，＋方具核标记 A、${plastids[0]}色质体和${mito[0]}形线粒体标记，−方具 a、${plastids[1]}色质体和${mito[1]}形标记。核标记按 A、a、a、A 排列，质体整组随＋，线粒体整组随−。显示徽记的条件是${rules[rule]}。徽记的显隐能直接显示这次核分离吗？`,
        figure: table(
          "按交配型核对亲本",
          ["核", "质体", "线粒体"],
          [
            ["＋方", ["A", plastids[0], mito[0]]],
            ["−方", ["a", plastids[1], mito[1]]],
          ],
        ),
        check: { ask: "仅看徽记，是否也能看到两显两隐？", options: ["能", "不能"], answer: split ? 0 : 1, why },
        steps: [
          "保留原来的四格顺序。第 1、4 格为 A，第 2、3 格为 a，核标记为 2∶2。交配型符号不参与这个计数。",
          `质体取＋方的${p}色，线粒体取−方的${m}形标记。四格都具有这个组合，不能把两种来源当作每格独立抽签。`,
          `按“${rules[rule]}”逐格判断。A 的两格${visible[0] ? "显" : "隐"}，a 的两格${visible[1] ? "显" : "隐"}，合起来${pattern}。${why}`,
        ],
        stepFigures: [
          tracks("先放入核标记", [
            ["格号", ["一", "二", "三", "四"]],
            ["核", nuc.map((v) => v + "*")],
          ]),
          tracks("按不同来源填入两种标记", [
            ["核", nuc],
            ["质体", repeat(p + "*")],
            ["线粒体", repeat(m + "*")],
          ]),
          proof,
        ],
        proof,
        result: `核标记始终为 2∶2，本次外观为${pattern}。${why}`,
      };
    },
  }),
  reason({
    key: "C15-U02/x-plastid-evidence",
    title: "花斑和双亲质体标记分别能说明什么",
    intro:
      "核基因可以影响质体的状态。即便子代的核基因型相同，已形成的质体差异仍可能保留。要判断同一株是否同时保留双亲来源，必须把叶色、亲本特有标记和标记所在的植株分开读。",
    boundary:
      "假设双亲的质体标记各自同质、稳定可辨，没有新变化或记录错误。标记只说明来源，不决定叶色。看到双亲贡献也不能推出两方各占一半。",
    task: "保持两株核基因型不变，先只看叶色，再区分合并记录、分株记录和同株共存。哪一类记录才回答了同株来源问题？",
    refs: { slides: [8, 9, 10, 12], zh: [323, 324, 325] },
    axes: [
      choose("质体标记记录", ["未记", "合并见两种", "分株各一种", "同株见两种"], 1),
      choose("第一株叶色", ["全绿", "花斑"], 1),
      choose("供卵方标记", ["甲", "乙"]),
    ],
    solve: ([mode, color, egg]) => {
      const mother = egg ? "乙" : "甲",
        other = egg ? "甲" : "乙",
        leaf = color ? "花斑" : "全绿";
      const markers = [
        ["—", "—"],
        ["未分株", "未分株"],
        [mother, other],
        ["甲和乙", other],
      ][mode];
      const detail = [
        "未记录质体标记",
        "两株合并记录见甲和乙，未注明分别属于哪株",
        `第一株只见${mother}，第二株只见${other}`,
        `第一株同时见甲和乙，第二株只见${other}`,
      ][mode];
      const ok = mode === 3;
      const why = [
        "两株都缺少来源标记。核基因型相同和叶色记录都不能确定质体来自哪一方。",
        "合并记录也可能由第一株只有甲、第二株只有乙产生，不能把合并结果分配给某一株。",
        "两种来源分别落在不同植株上，说明这一批中两方都有贡献，仍缺同一株共存的记录。",
        `第一株同时有供卵方的${mother}和另一方的${other}，满足同株双来源的证据要求。`,
      ][mode];
      const proof = table(
        "把证据落实到单株",
        ["叶色", "质体标记", "同株双来源"],
        [
          ["第一株", [leaf, markers[0], ok ? "有证据*" : "未证实*"]],
          ["第二株", ["全绿", markers[1], "未证实"]],
        ],
      );
      return {
        prompt: `某虚构植物的双亲核基因型为 JJ 和 jj，供卵方的质体只带${mother}标记，另一方只带${other}标记。子代两株均为 Jj，第一株${leaf}，第二株全绿。档案中${detail}。两种标记都稳定可辨，与叶色无固定对应，排除新变化与记录错误。这些证据能否支持至少一株同时保留双亲来源的质体？`,
        figure: table(
          "两株的记录范围",
          ["核基因型", "叶色", "质体标记"],
          [
            ["第一株", ["Jj", leaf, markers[0]]],
            ["第二株", ["Jj", "全绿", markers[1]]],
            ["合并记录", ["—", "—", mode === 1 ? "甲和乙" : "—"]],
          ],
        ),
        check: {
          ask: "有同一株兼具两方质体标记的证据吗？",
          options: ["有", "证据不足"],
          answer: ok ? 0 : 1,
          why,
        },
        steps: [
          `两株都是 Jj，第一株${leaf}，第二株全绿。核基因曾经影响质体状态的可能性仍在，不能把叶色直接换算成亲本来源。`,
          `先认标记。${mother}指向供卵方，${other}指向另一方。再看记录单位，本次${detail}。`,
          why + "需要在同一株的记录中同时找到两种标记，才能支持题中的判断。",
        ],
        stepFigures: [
          table(
            "核基因型和叶色分开读",
            ["核基因型", "叶色"],
            [
              ["第一株", ["Jj*", leaf]],
              ["第二株", ["Jj*", "全绿"]],
            ],
          ),
          tree("标记与来源的对应", "质体标记", [
            [mother, "供卵方", "来源之一"],
            [other, "另一方", "另一来源"],
          ]),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  reason({
    key: "C15-U03/x-complementation",
    title: "两种缺失怎样互补，又怎样遮住核分离",
    intro:
      "同一外观可以由不同环节缺失造成。在这个纸面模型里，完整图案需要核功能和胞质信息同时存在。先判断合并格是否凑齐两项，再逐格查看后代保留了哪些条件。",
    boundary:
      "这是对经典核质互补现象的简化。四格中胞质信息的分布由题目给定。历史汇总表即使呈明显方向偏倚，也可能含少数例外，不能把倾向写成无例外的规律。",
    task: "固定核标记的 2∶2 分离，把可用胞质信息移到不同格。比较同样两格有信息时，完整图案为什么可能出现两次、一次或零次。",
    refs: { slides: [14, 15], zh: [325, 326, 327, 335] },
    axes: [
      choose("保有胞质信息的格", ["全部", "前两格", "第一和第三", "后两格", "均无"], 1),
      choose("核标记排列", ["A A a a", "A a A a", "a a A A"]),
    ],
    solve: ([state, order]) => {
      const slots = [[1, 2, 3, 4], [1, 2], [1, 3], [3, 4], []][state],
        nuc = [
          ["A", "A", "a", "a"],
          ["A", "a", "A", "a"],
          ["a", "a", "A", "A"],
        ][order];
      const cyt = nuc.map((_, i) => slots.includes(i + 1)),
        expressed = nuc.map((v, i) => v === "A" && cyt[i]);
      const hits = expressed.flatMap((v, i) => (v ? [i + 1] : [])),
        lost = nuc.flatMap((v, i) => (v === "A" && !cyt[i] ? [i + 1] : []));
      const aligned = hits.length === 2,
        slotText = slots.length ? "第 " + slots.join("、") + " 格有胞质信息" : "四格都没有胞质信息";
      const why = aligned
        ? "两个带 A 的格子都保有胞质信息，两个带 a 的格子都缺核功能，外观与核分离一一对应。"
        : `第 ${lost.join("、")} 格虽带 A，却缺少胞质信息。只看外观会漏掉这些 A 格。`;
      const proof = tracks("同时具备两项才显完整图案", [
        ["核标记", nuc],
        ["胞质信息", cyt.map((v) => (v ? "有" : "无"))],
        ["图案", expressed.map((v) => (v ? "完整*" : "缺失*"))],
      ]);
      return {
        prompt: `纸面档案中，完整图案须有 A 和可用胞质信息，a 单独不能提供核功能。甲只有 a 但有胞质信息，乙只有 A 却缺该信息。合并格为 Aa 并保有甲的胞质信息。下一组四格核标记为 ${nuc.join("、")}，${slotText}。合并格为什么能恢复图案？四格的外观能否如实显示核标记的 2∶2 分离？`,
        figure: table(
          "四格已知条件",
          ["核标记", "胞质信息"],
          nuc.map((v, i) => [`第 ${i + 1} 格`, [v, cyt[i] ? "有" : "无"]]),
        ),
        check: {
          ask: "四格能否按完整和缺失准确区分 A 与 a？",
          options: ["能", "不能"],
          answer: aligned ? 0 : 1,
          why,
        },
        steps: [
          "甲缺 A，乙缺可用胞质信息，所以两者各自都没有完整图案。合并格有乙的 A，又保有甲的胞质信息，两项互补。",
          `四格中只有第 ${nuc.flatMap((v, i) => (v === "A" ? [i + 1] : [])).join("、")} 格具备核条件。再与胞质栏对齐，${slotText}。`,
          `${hits.length ? "完整图案出现在第 " + hits.join("、") + " 格。" : "四格都缺少完整图案。"}${why}核标记本身仍为两格 A、两格 a。`,
        ],
        stepFigures: [
          table(
            "相同外观，不同缺口",
            ["核功能", "胞质信息", "图案"],
            [
              ["甲", ["缺", "有", "缺失"]],
              ["乙", ["有", "缺", "缺失"]],
              ["合并格", ["有*", "有*", "完整*"]],
            ],
          ),
          tracks("两行按格号对齐", [
            ["格号", ["一", "二", "三", "四"]],
            ["核", nuc.map((v) => (v === "A" ? "A*" : "a"))],
            ["胞质", cyt.map((v) => (v ? "有*" : "无"))],
          ]),
          proof,
        ],
        proof,
        result: `核标记按 2∶2 分离，完整与缺失的格数为 ${hits.length}∶${4 - hits.length}。${why}`,
      };
    },
  }),
  reason({
    key: "C15-U03/x-host-evidence",
    title: "哪一条记录能推翻单因素解释",
    intro:
      "用宿主核背景和胞内共生标志两栏整理历史现象。只见两项都有时出现纹样、两项都无时不出现，还不能判断究竟是哪一项起作用。某条件单独存在而纹样缺失，才是对它单独足够的直接反例。",
    boundary:
      "虚构纹样只代表逻辑上的有无。这里比较确定性解释，假设记录准确且观察时段一致。没有找到反例只表示材料不足，不能证明某一因素单独足够。",
    task: "先看两项同时有或同时无的记录，再依次加入只具一项的记录。分别检查两种充分条件主张。",
    refs: { slides: [16], zh: [330, 331, 332], guide: [81, 82] },
    axes: [
      choose("额外记录", ["没有", "仅核条件", "仅共生标志", "两种单项都有"]),
      choose("声称单独足够", ["宿主核条件", "共生标志"]),
    ],
    solve: ([archive, query]) => {
      const labels = ["宿主核条件", "共生标志"],
        known = [archive === 1 || archive === 3, archive === 2 || archive === 3];
      const examples = [
        ["有", "有", "有"],
        ["无", "无", "无"],
        ["有", "无", known[0] ? "无" : "未记"],
        ["无", "有", known[1] ? "无" : "未记"],
      ];
      const premise = labels[query],
        other = labels[1 - query],
        refuted = known[query];
      const why = refuted
        ? `只具${premise}的记录没有纹样，已构成反例。`
        : `缺少只具${premise}的记录，尚不能排除它单独就足够。`;
      const extra =
        known.flatMap((v, i) => (v ? [`只有${labels[i]}时无纹样`] : [])).join("，") ||
        "两种只具单项的情形都未记录";
      const proof = table(
        "逐项寻找反例",
        ["单独存在时", "充分性主张"],
        labels.map((v, i) => [
          v,
          [known[i] ? "无纹样" : "未记录", (known[i] ? "被推翻" : "证据不足") + (i === query ? "*" : "")],
        ]),
      );
      return {
        prompt: `虚构的宿主记录在同一时期判读纹样。宿主核条件与共生标志都有时见纹样，两项都无时不见纹样。档案还显示，${extra}。记录准确，未记的组合不作推断。能否推翻“只要有${premise}，就一定见纹样”的主张？`,
        figure: table(
          "宿主与共生标志的记录",
          ["核条件", "共生标志", "纹样"],
          examples.map((row, i) => [["两项有", "两项无", "只具核条件", "只具共生标志"][i], row]),
        ),
        check: {
          ask: `是否已有反例推翻“${premise}单独足够”？`,
          options: ["已有反例", "证据不足"],
          answer: refuted ? 0 : 1,
          why,
        },
        steps: [
          `若${premise}足够，只要具备它就应见纹样。两项都有且见纹样与这条主张相容，也与两项缺一不可的解释相容。`,
          `两项都无时主张的前提没有成立。只具${other}的情形也缺少${premise}，无论纹样怎样都不能直接反驳这条主张。`,
          why +
            (known.every(Boolean)
              ? "两条单项记录都没有纹样，现有四格与两项共同必要的模型相符。"
              : "还没有齐全的四种记录，未记不能按无纹样处理。"),
        ],
        stepFigures: [
          tree("充分条件的检验", premise, [
            ["具备", "应见纹样", "若不见则反驳"],
            ["不具备", "未作预测", "不能据此反驳"],
          ]),
          table(
            "只保留满足前提的两行",
            ["核条件", "共生标志", "纹样"],
            [
              ["两项有", examples[0]],
              [`只有${premise}`, examples[2 + query]],
            ],
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C15-U04/x-plastid-share",
    title: "从四区环图算到全细胞 DNA 份额",
    intro:
      "沿一套叶绿体基因组走一圈，会经过大单拷贝区、小单拷贝区和两段反向重复区。两段重复区的信息有关联，在环上却各占一段长度。算全细胞份额时，还要把单套长度换成所有叶绿体的总长度。",
    boundary:
      "按给定的四区示意图计算，以双链 DNA 的总碱基对数近似质量。每个叶绿体的套数由题目给定。只知道细胞器个数，无法推出 DNA 质量份额。",
    task: "在展开的环图中找出两处重复区。改变每段长度和每个叶绿体的套数，观察总长度与质量占比怎样变化。",
    metric: "叶绿体 DNA 占比",
    refs: { slides: [22, 24, 26, 27], zh: [340, 341], en: [427, 428] },
    axes: [
      range("每段反向重复区", 5, 15, 5, 10, "kb"),
      range("叶绿体数", 6, 14, 2, 10, "个"),
      range("每个叶绿体", 2, 6, 1, 4, "套"),
      choose("其余 DNA 总长", ["12.8 Mb", "19.2 Mb", "24 Mb"], 1),
    ],
    formula: String.raw`L=L_{\rm LSC}+L_{\rm SSC}+2L_{\rm IR},\quad f=\frac{ncL}{ncL+L_{\rm other}}`,
    solve: ([ir, n, c, rest]) => {
      const other = [12800, 19200, 24000][rest],
        copies = n * c,
        length = 100 + 2 * ir,
        all = length * copies,
        total = other + all;
      const answer = (100 * all) / total,
        short = (100 + ir) * copies;
      const proof = table(
        "统一为 kb 后再求份额",
        ["长度 kb", "占全细胞"],
        [
          ["叶绿体", [all, answer.toFixed(3) + "%*"]],
          ["其余 DNA", [other, ((100 * other) / total).toFixed(3) + "%"]],
          ["全细胞", [total, "100%"]],
        ],
      );
      return {
        prompt: `虚构植物细胞有 ${n} 个叶绿体，每个含 ${c} 套相同的环形基因组。单套的大、小单拷贝区分别为 80 和 20 kb，另有两段反向重复区，每段 ${ir} kb。除叶绿体外，其余 DNA 合计 ${other / 1000} Mb。按双链长度近似质量，1 Mb = 1000 kb。叶绿体 DNA 占全细胞 DNA 的百分之几？填百分号前的数，保留三位小数。`,
        figure: pairs("单套长度与细胞内数量", [
          ["大单拷贝区", "80 kb"],
          ["小单拷贝区", "20 kb"],
          ["重复区", `2 段，各 ${ir} kb`],
          ["叶绿体", n + " 个"],
          ["每个", c + " 套"],
          ["其余 DNA", other / 1000 + " Mb"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(3),
        hint: "先按物理区段求一整环的长度，再乘细胞中的总套数。分母中还要加回叶绿体 DNA。",
        guide: [
          amount(
            "每一整环的长度是多少？",
            length,
            "kb",
            [0, 1, 2],
            "相反的方向不抵消长度，两段重复区要分别计入。",
            `80 + ${ir} + 20 + ${ir} = ${length} kb。`,
          ),
          amount(
            "全细胞共有几套叶绿体基因组？",
            copies,
            "套",
            [3, 4],
            "每个叶绿体都贡献题给的套数。",
            `${n} × ${c} = ${copies} 套。`,
          ),
        ],
        steps: [
          `从大单拷贝区沿环读一周。两个单拷贝区合计 100 kb，反向重复区占 2 × ${ir} = ${2 * ir} kb，单套长 ${length} kb。`,
          `全细胞有 ${n} × ${c} = ${copies} 套叶绿体基因组。它们的总长度为 ${copies} × ${length} = ${all} kb。`,
          `其余 DNA 长 ${other / 1000} × 1000 = ${other} kb。加上叶绿体 DNA，全细胞总长为 ${other} + ${all} = ${total} kb。`,
          `用同一单位相除，叶绿体份额为 ${all}/${total}，换成百分数约为 ${answer.toFixed(3)}%。`,
        ],
        stepFigures: [
          tracks("把环从大单拷贝区起点展开", [
            ["区段", ["大单", "重复→*", "小单", "重复←*"]],
            ["长度 kb", ["80", ir + "*", "20", ir + "*"]],
          ]),
          path(
            "从一套到全细胞",
            [
              ["每套", length + " kb"],
              ["每个叶绿体", length * c + " kb"],
              ["所有叶绿体", all + " kb"],
            ],
            [2],
          ),
          parts("分母包含两部分", "kb", [
            ["其余 DNA", other],
            ["叶绿体 DNA", all],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [
            (100 * short) / (short + other),
            "检查是否只计了一段反向重复区。即使两段携带相应信息，物理长度也要各算一次。",
          ],
          [(100 * all) / other, "这里把其余 DNA 用作分母。全细胞总量还包括叶绿体部分。"],
        ],
      };
    },
  }),
  reason({
    key: "C15-U04/x-code-context",
    title: "看翻译地点，还是看产物去向",
    intro:
      "不同翻译系统可能给同一条目不同的含义。核编码产物可以在细胞质中合成后进入细胞器，细胞器也有自己的翻译系统。先找出哪些表可能适用，再看同一行的各个解释是否一致。",
    boundary:
      "以虚构符号代替真实密码子和产物。这里只比较一个条目在不同表中的含义，不改变读框。条目重定含义与多个条目在同一张表中对应同一类别是两个问题。",
    task: "在只知道去向时，比较两张候选表。再补上翻译地点，看看哪些条目能确定为停止，哪些能继续读。",
    refs: { slides: [28], zh: [341, 376], en: [428] },
    axes: [
      choose("待查条目", ["甲", "乙", "丙"]),
      choose("细胞器示例", ["一", "二"]),
      choose("已知记录", ["只知去向", "胞质中读取", "细胞器内读取"]),
    ],
    solve: ([entry, source, place]) => {
      const labels = ["甲", "乙", "丙"],
        system = source ? "示例二" : "示例一",
        headers = ["标准表", "示例一", "示例二"];
      const meanings = [
        ["停止", "圆类", "停止"],
        ["方类", "方类", "圆类"],
        ["圆类", "方类", "停止"],
      ];
      const row = meanings[entry],
        standard = row[0],
        local = row[1 + source];
      const choices = place === 0 ? [0, source + 1] : [place === 1 ? 0 : source + 1];
      const unique = new Set(choices.map((i) => row[i])).size === 1,
        meaning = row[choices[0]];
      const record = [
        "只知相关产物的去向，翻译地点未记录",
        "已知信息在细胞质中按标准表读取",
        "已知信息由该细胞器自己的系统读取",
      ][place];
      const why = !unique
        ? `标准表给出${standard}，${system}给出${local}。只知最终去向，不能选定其中一列。`
        : choices.length === 2
          ? `虽然翻译地点未知，两张候选表在这一行都给出${meaning}，条目含义仍然确定。`
          : `已知翻译地点，应查${headers[choices[0]]}，读作${meaning}。`;
      const proof = table(
        "按记录限定可用的列",
        ["该行含义", "是否可用"],
        [0, 1, 2].map((i) => [headers[i], [row[i], choices.includes(i) ? "可用*" : "排除"]]),
      );
      return {
        prompt: `课堂符号表按标准表、细胞器示例一、细胞器示例二的顺序列出。${meanings.map((values, i) => labels[i] + "行依次是" + values.join("、")).join("，")}。圆类与方类都表示可继续读，停止表示在此终止。某产物最终在${system}所示的细胞器中起作用，${record}。能否唯一确定此次读取条目${labels[entry]}时的含义？`,
        figure: table(
          "虚构条目的三张表",
          headers,
          labels.map((v, i) => [v, meanings[i]]),
        ),
        check: {
          ask: "已有信息能把该条目的含义确定为一种吗？",
          options: ["可以确定", "仍有多种解释"],
          answer: unique ? 0 : 1,
          why,
        },
        steps: [
          `产物的去向对应${system}。若在胞质中合成后进入该处，读取时适用标准表。若在该细胞器中合成，读取时适用${system}。`,
          `本次${record}，所以保留${choices.map((i) => headers[i]).join("和")}。只在条目${labels[entry]}这一行查找，不能换到另一个条目。`,
          why +
            (unique
              ? meaning === "停止"
                ? "这一条目给出终止信号。"
                : "这一条目允许继续读取。"
              : "还需要区分两套读取系统。"),
        ],
        stepFigures: [
          tree("去向相同，读取地点可以不同", system, [
            ["胞质中读取", "标准表", "产物进入细胞器"],
            ["细胞器内读取", system, "产物留在原处"],
          ]),
          table("只读指定条目", headers, [
            [labels[entry], row.map((v, i) => v + (choices.includes(i) ? "*" : ""))],
          ]),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C15-U05/x-family-restoration",
    title: "在两支家系中按核基因型和胞质核对育性",
    intro:
      "先沿供卵方记录胞质类型，再按双亲核基因型推导各类子代。若题目只问可育植株中的核基因型分布，还要按植株状态重新确定分母。互换供卵方可以改变这个分母。",
    boundary:
      "限于虚构档案中的孢子体模型。N 为普通胞质，S 为不育胞质，R 完全显性，只有 S·rr 植株雄性不育。单位是整株，不能把 Rr 植株中两种等位基因的比例当作两种植株的比例。",
    task: "保持甲支双亲核基因型不变，互换供卵方。检查两支 Rr 总数是否改变，再看哪些 rr 植株还在可育组中。",
    metric: "可育植株中的 Rr 占比",
    refs: { slides: [30, 31], zh: [332, 333, 334, 335], guide: [82, 83, 84] },
    axes: [
      range("甲支子代", 40, 200, 20, 80, "株"),
      range("乙支子代", 40, 120, 20, 80, "株"),
      choose("甲支供卵方", ["S·Rr", "N·rr"]),
    ],
    formula: String.raw`P(Rr\mid F)=\frac{N(Rr)}{N_{\rm total}-N(S\!\cdot\! rr)}`,
    solve: ([a, b, reverse]) => {
      const egg = reverse ? "N·rr" : "S·Rr",
        other = reverse ? "S·Rr" : "N·rr",
        cyt = reverse ? "N" : "S";
      const lostA = reverse ? 0 : a / 2,
        lostB = b / 4,
        het = (a + b) / 2,
        fertile = a + b - lostA - lostB,
        answer = (100 * het) / fertile;
      const proof = table(
        "逐支核对植株数",
        ["全部", "S·rr", "可育", "可育 Rr"],
        [
          ["甲", [a, lostA, a - lostA, a / 2]],
          ["乙", [b, lostB, b - lostB, b / 2]],
          ["合计", [a + b, lostA + lostB, fertile + "*", het + "*"]],
        ],
      );
      return {
        prompt: `虚构植物档案中，甲支由 ${egg} 供卵，另一方为 ${other}，有 ${a} 株子代。乙支双亲均为 S·Rr，有 ${b} 株子代。按核位点等概率分离、胞质只随供卵方、R 完全显性的孢子体模型，仅 S·rr 植株雄性不育。各支按理论比例折算。两支合计，雄性可育植株中 Rr 占百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("按供卵方、另一方列出双亲", [
          ["甲支", `${egg}，${other}`],
          ["甲支子代", a + " 株"],
          ["乙支", "S·Rr，S·Rr"],
          ["乙支子代", b + " 株"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "两支 Rr 都可育。先算各支 rr 数，再用各自的胞质类型判断哪些 rr 要从分母扣除。",
        guide: [
          decide(
            "甲支的 rr 植株属于哪一类？",
            ["雄性可育", "雄性不育"],
            reverse ? 0 : 1,
            [0],
            "先看供卵方的胞质类型。",
            `供卵方为 ${egg}，所以甲支 rr 植株都是 ${cyt}·rr，雄性${reverse ? "可育" : "不育"}。`,
          ),
          amount(
            "乙支有多少株因 S·rr 而不计入可育组？",
            lostB,
            "株",
            [2, 3],
            "乙支双亲给出 r 的概率各为一半。",
            `乙支都是 S 胞质，rr 占 1/4，即 ${b}/4 = ${lostB} 株。`,
          ),
        ],
        steps: [
          `甲支核基因型来自 Rr 与 rr，Rr 和 rr 各占一半，各有 ${a / 2} 株。供卵方给出 ${cyt} 胞质，其中雄性不育 ${lostA} 株，雄性可育 ${a - lostA} 株。`,
          `乙支均为 S 胞质。双亲均为 Rr，RR、Rr、rr 按 1∶2∶1 分为 ${b / 4}、${b / 2}、${lostB} 株。只有末组不育，可育 ${b - lostB} 株。`,
          `所有 Rr 都在可育组，合计 ${a / 2} + ${b / 2} = ${het} 株。两支可育组的分母为 ${a - lostA} + ${b - lostB} = ${fertile} 株。`,
          `以可育植株为条件，Rr 占 ${het}/${fertile}，换成百分数约为 ${answer.toFixed(2)}%。若用全部 ${a + b} 株作分母，回答的就是另一个问题。`,
        ],
        stepFigures: [
          table(
            "甲支先定胞质",
            ["株数", "雄性育性"],
            [
              [cyt + "·Rr", [a / 2, "可育"]],
              [cyt + "·rr", [a / 2, reverse ? "可育*" : "不育*"]],
            ],
          ),
          tracks("乙支四条等可能路径", [
            ["核基因型", ["RR", "Rr", "Rr", "rr"]],
            ["胞质", ["S", "S", "S", "S"]],
            ["雄性育性", ["可育", "可育", "可育", "不育*"]],
          ]),
          proof,
          parts(
            "只在可育植株内比较",
            "株",
            [
              ["Rr", het],
              ["其他核基因型", fertile - het],
            ],
            [0],
          ),
        ],
        proof,
        pitfalls: [[50, "这是全部植株中的 Rr 比例。题目限定在雄性可育植株内，先扣除两支中的 S·rr。"]],
      };
    },
  }),
  numeric({
    key: "C15-U06/x-threshold-tail",
    title: "有放回抽样时越过阈值的概率",
    intro:
      "用带标记的圆点表示混合群体中的一类拷贝。每条分支独立得到 n 个点，平均标记比例仍为 p，各分支实际比例却不尽相同。越阈概率要把符合条件的所有份数的概率加起来。",
    boundary:
      "这是独立、有放回的纸面抽样模型。固定总数时比例只能按 1/n 跳动。同倍增加已经分到的两类点不会改变比例，重新抽取更多点才改变分布。阈值只用于本题。",
    task: "先比较严格超过与至少达到 50% 的差别，再试奇数和偶数个点。检查边界恰好可取时，多计入了哪一项。",
    metric: "满足阈值条件的概率",
    refs: { slides: [37, 38, 39], zh: [328, 329, 335, 336], guide: [78] },
    axes: [
      range("每支圆点数", 2, 6, 1, 4, "个"),
      range("单点带标记概率", 0, 100, 10, 50, "%"),
      range("比例阈值", 0, 100, 25, 50, "%"),
      choose("判定", ["严格超过", "至少达到"]),
    ],
    formula: String.raw`K\sim\mathrm{Bin}(n,p),\quad P(K\ge k_0)=\sum_{k=k_0}^{n}\binom nk p^k(1-p)^{n-k}`,
    solve: ([n, pct, t, include]) => {
      const rule = include ? "至少达到" : "严格超过",
        symbol = include ? "≥" : ">";
      const bound = (n * t) / 100,
        first = include ? Math.ceil(bound) : Math.floor(bound) + 1;
      // Count paths in ten equiprobable slots per draw, keeping exact integer weights at p=0 and p=1.
      const marked = pct / 10;
      let weights = [1];
      for (let i = 0; i < n; i++) {
        const next = Array(i + 2).fill(0);
        for (const [k, w] of weights.entries()) {
          next[k] += w * (10 - marked);
          next[k + 1] += w * marked;
        }
        weights = next;
      }
      const all = 10 ** n,
        tail = weights.slice(first).reduce((a, b) => a + b, 0),
        answer = (100 * tail) / all;
      const row = (k: number) => ((100 * weights[k]) / all).toFixed(4) + "%";
      const equal = Number.isInteger(bound) ? weights[bound] : 0;
      const text = first > n ? "没有合法份数" : `从 ${first} 到 ${n} 个均符合`;
      const proof = table(
        "逐项核对右尾",
        ["标记比例", "该项概率", "计入"],
        [
          ...weights.map((_, k): [string, string[]] => [
            `${k} 个`,
            [k + "/" + n, row(k), k >= first ? "是*" : "否"],
          ]),
          ["合计", ["符合条件", answer.toFixed(4) + "%*", "汇总"]],
        ],
      );
      return {
        prompt: `纸面模型中，每支独立抽取 ${n} 个圆点，每次有放回，单点带标记的概率为 ${pct}%。记带标记的个数为 K。某支的标记比例 K/${n} ${rule} ${t}% 的概率为百分之几？填百分号前的数，保留四位小数。`,
        figure: pairs("抽样与判定规则", [
          ["每支", n + " 个"],
          ["单点概率", pct + "%"],
          ["比较符号", symbol],
          ["阈值", t + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(4),
        hint: "先把比例的不等式换成份数的不等式，注意等号。然后把所有满足条件的份数各自的概率相加。",
        guide: [
          amount(
            "把不等式两边乘以每支点数，右边的界值是多少？暂不取整。",
            bound,
            "个",
            [0, 3],
            "直接用 n 乘阈值比例，把是否包含等号留到下一步。",
            `${n} × ${t}% = ${bound}。`,
            2,
          ),
          amount(
            "每支带标记的期望个数是多少？",
            (n * pct) / 100,
            "个",
            [0, 1],
            "每个点的标记期望都是单点概率。",
            `${n} × ${pct}% = ${(n * pct) / 100} 个。期望个数可以不是整数。`,
            1,
          ),
        ],
        steps: [
          `份数满足 K ${symbol} ${n} × ${t}% = ${bound}。K 只能取整数，${text}。${Number.isInteger(bound) ? (include ? "等于阈值的那项也计入。" : "等于阈值的那项不计入。") : "没有一项能恰好等于阈值。"}`,
          `每次用 10 个等可能格表示概率，其中 ${marked} 格带标记，${10 - marked} 格无标记。每条已有路径向这两类延伸，${n} 次后共有 ${all} 条等可能路径，按 K 合并。`,
          `${first > n ? "没有一项符合条件，符合的路径数为 0。" : "符合条件的路径数为 " + weights.slice(first).join(" + ") + "，合计 " + tail + " 条。"}分支的平均标记比例为 ${pct}%，只知道这个均值还不足以确定尾部概率。`,
          `符合条件的概率为 ${tail}/${all}，写成百分数为 ${answer.toFixed(4)}%。${equal ? "若更换比较符号，概率会相差 " + ((100 * equal) / all).toFixed(4) + " 个百分点。" : "本次等于阈值的概率为零，更换比较符号不会改变答案。"}`,
        ],
        stepFigures: [
          table(
            "先圈出整数份数",
            ["比例", "是否符合"],
            weights.map((_, k) => [k + " 个", [k + "/" + n, k >= first ? "符合*" : "不符合"]]),
          ),
          table(
            "按标记个数合并路径",
            ["路径数", "总路径数"],
            weights.map((w, k) => [k + " 个", [w, all]]),
          ),
          parts(
            "合并符合条件的路径",
            "条",
            [
              ["计入", tail],
              ["不计入", all - tail],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        pitfalls:
          (100 * equal) / all > 2 * tol(4)
            ? [
                [
                  (100 * (tail + (include ? -equal : equal))) / all,
                  "检查等于阈值的那一项。严格超过要排除它，至少达到要包含它。",
                ],
              ]
            : answer === 50
              ? [[(100 * weights[n]) / all, "全部带标记只是其中一项。还要包括其他满足阈值的份数。"]]
              : [[100 - answer, "这是另一侧的概率。逐行核对哪些整数份数符合题目的比较符号。"]],
      };
    },
  }),
  numeric({
    key: "C15-U07/x-shell-inference",
    title: "用本人的旋向和下一窝反推核基因型",
    intro:
      "螺壳旋向由供卵者的核基因型决定。看本人的壳，可以约束上一代供卵者传来的那一份。看本人作为供卵者所产的一窝，才知道本人能否提供决定右旋的母源条件。",
    boundary:
      "假设完全母源效应，按理论分离比例和供卵个体等权统计。每只只记一窝，不按窝大小重复计权。整窝右旋只说明供卵者有 D，不能单靠窝内观察区分 DD 与 Dd。",
    task: "先不看本人的壳，再补上左旋或右旋记录。找出哪个条件能把下一窝全右旋的个体唯一锁定为 Dd。",
    metric: "焦点个体为 Dd 的条件概率",
    refs: { slides: [42, 43, 44], zh: [321, 322, 335], guide: [79] },
    axes: [range("甲支焦点个体", 40, 160, 20, 80, "只"), choose("本人的旋向", ["未记录", "左旋", "右旋"])],
    formula: String.raw`P(Dd\mid E, R)=\frac{N_E(Dd)}{N_E(DD)+N_E(Dd)}`,
    solve: ([a, seen]) => {
      const b = 80,
        condition = ["本人的旋向未记录", "本人左旋", "本人右旋"][seen];
      const left = seen === 2 ? 0 : a,
        right = seen === 1 ? 0 : b;
      const dd = left / 2 + right / 4,
        het = (left + right) / 2,
        hom = right / 4,
        eligible = hom + het,
        answer = (100 * het) / eligible;
      const why =
        seen === 1
          ? "本人左旋说明上一代供卵者为 dd，本人至少得一份 d。下一窝全右又要求本人有 D，两条证据合起来只剩 Dd。"
          : seen === 2
            ? "本人右旋只约束上一代供卵者。下一窝全右旋后，本人仍有 DD 与 Dd 两种可能。"
            : "本人的壳向未知，两支都要按焦点个体数计入。";
      const proof = table(
        "先按本人，再按下一窝（只）",
        ["DD", "Dd", "dd", "合计"],
        [
          ["本人条件 E", [hom, het, dd, left + right]],
          ["再限全右窝 R", [hom, het + "*", 0, eligible + "*"]],
        ],
      );
      return {
        prompt: `课堂螺壳档案中，供卵者为 DD 或 Dd 时全窝右旋，为 dd 时全窝左旋。甲支有 ${a} 只焦点个体，上一代供卵者 dd、供精者 Dd。乙支有 80 只，上一代双方都是 Dd。按理论比例计，每只都作为供卵者留下一窝，个体等权。随机查到一只，${condition}，它的下一窝全右旋。求该个体为 Dd 的条件概率。填百分号前的数，保留两位小数。`,
        figure: pairs("上一代按供卵、供精顺序列出", [
          ["甲支", `dd、Dd，${a} 只`],
          ["乙支", "Dd、Dd，80 只"],
          ["本人", condition],
          ["下一窝", "全右旋"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先用本人的壳向确定哪些分支可计入，再用下一窝的壳向排除本人的 dd 核基因型。",
        guide: [
          decide(
            "仅凭下一窝全右旋，能区分本人是 DD 还是 Dd 吗？",
            ["能", "不能"],
            1,
            [3],
            "决定整窝旋向的是供卵个体的核基因型。",
            "DD 与 Dd 都有 D，二者所产的窝都全右旋。",
          ),
          amount(
            "先只用本人的旋向条件，可能来自的分支中共有多少只 dd？",
            dd,
            "只",
            [0, 1, 2],
            "甲支本人全左旋，其中一半 dd。乙支本人全右旋，其中四分之一 dd。",
            `按本人记录保留甲支 ${left} 只、乙支 ${right} 只，dd 共 ${left}/2 + ${right}/4 = ${dd} 只。`,
          ),
        ],
        steps: [
          `甲支由 dd 供卵，焦点个体全左旋，其中 Dd、dd 各 ${a / 2} 只。乙支由 Dd 供卵，全右旋，DD、Dd、dd 依次为 20、40、20 只。`,
          `${condition}，保留甲支 ${left} 只、乙支 ${right} 只。此时 DD、Dd、dd 各有 ${hom}、${het}、${dd} 只。`,
          `下一窝全右旋说明本人有 D。排除 ${dd} 只 dd，剩下 ${hom} + ${het} = ${eligible} 只。${why}`,
          `按供卵个体等权计，满足记录者中 Dd 有 ${het} 只。条件概率为 ${het}/${eligible}，换成百分数为 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          table(
            "壳向滞后于核基因型（只）",
            ["本人壳向", "DD", "Dd", "dd"],
            [
              ["甲", ["左旋", 0, a / 2, a / 2]],
              ["乙", ["右旋", 20, 40, 20]],
            ],
          ),
          parts("按本人旋向保留的个体", "只", [
            ["甲支", left],
            ["乙支", right],
          ]),
          tree("本人核基因型决定下一窝", "供卵者", [
            ["DD", hom + " 只", "全右旋"],
            ["Dd", het + " 只", "全右旋"],
            ["dd", dd + " 只", "全左旋"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[50, "两支中 Dd 原来都占一半。已知下一窝全右旋，还要把不符合这条记录的 dd 从分母扣除。"]],
      };
    },
  }),
  numeric({
    key: "C15-U07/x-transient-color",
    title: "早期显色为什么到后期会消失",
    intro:
      "母源物质能暂时补足某些子代自身缺少的功能。若早期显色有母源和自身两条途径，而后期只剩自身途径，就能用两次记录定位只在早期显色的那一组。",
    boundary:
      "这是暂时补偿模型，同一批个体两次记录之间没有损失。螺壳方向一旦建立可以保留，不能套用这里的晚期显色规则。母源物质消失与早期形态消失是两件事。",
    task: "对调甲支的供卵方，比较两次记录的变化。两种方向的子代核基因型比例相同，找出只有早期颜色会改变的那一类。",
    metric: "早期有色、后期无色的个体数",
    refs: { slides: [42, 43, 44], zh: [320, 321, 322], guide: [78, 84, 85] },
    axes: [
      range("甲支记录数", 40, 160, 20, 80, "只"),
      choose("甲支供卵者", ["Aa", "aa"]),
      range("乙支记录数", 40, 120, 20, 80, "只"),
    ],
    formula: String.raw`N_{\rm lost}=N(\text{供卵者有 A 且子代为 }aa)`,
    solve: ([a, reverse, b]) => {
      const egg = reverse ? "aa" : "Aa",
        other = reverse ? "Aa" : "aa";
      const earlyA = reverse ? a / 2 : a,
        earlyB = b,
        lateA = a / 2,
        lateB = (3 * b) / 4;
      const lostA = earlyA - lateA,
        lostB = earlyB - lateB,
        answer = lostA + lostB;
      const proof = table(
        "按个体追踪颜色（只）",
        ["始终有色", "仅早期有", "始终无色", "总数"],
        [
          ["甲", [lateA, lostA, a - earlyA, a]],
          ["乙", [lateB, lostB, 0, b]],
          ["合计", [lateA + lateB, answer + "*", a - earlyA, a + b]],
        ],
      );
      return {
        prompt: `虚构昆虫的早期色点有两种来源。供卵者有 A 或子代自身有 A，满足任一项便有色。后期只有子代自身有 A 才有色。甲支由 ${egg} 供卵、${other} 供精，共 ${a} 只。乙支双方均为 Aa，共 ${b} 只。按理论分离比例统计，同一批个体全部复查。两支合计，早期有色而后期无色的有多少只？填整数。`,
        figure: pairs("两次观察的是同一批个体", [
          ["甲支供卵", egg],
          ["甲支供精", other],
          ["甲支数量", a + " 只"],
          ["乙支双亲", "Aa、Aa"],
          ["乙支数量", b + " 只"],
        ]),
        answer,
        unit: "只",
        tolerance: 0,
        hint: "后期无色说明子代为 aa。再看这一支的供卵者能否暂时补足早期颜色。",
        guide: [
          decide(
            "甲支的 aa 子代能在早期通过母源条件显色吗？",
            ["能", "不能"],
            reverse ? 1 : 0,
            [0, 1],
            "子代自身没有 A，只剩下供卵者这条途径。",
            `供卵者是 ${egg}，${reverse ? "也没有 A。" : "有一份 A。"}`,
          ),
          amount(
            "两支合计后期仍有色的有多少只？",
            lateA + lateB,
            "只",
            [0, 1, 2, 3, 4],
            "后期只看子代自身。甲支一半有 A，乙支四分之三有 A。",
            `${a}/2 + 3 × ${b}/4 = ${lateA + lateB} 只。`,
          ),
        ],
        steps: [
          `甲支的 Aa 和 aa 各 ${a / 2} 只。供卵者为 ${egg}，所以早期有色 ${earlyA} 只。后期只有 ${lateA} 只 Aa 仍有色，褪色 ${lostA} 只。`,
          `乙支供卵者有 A，早期 ${b} 只全有色。后期只有 AA 与 Aa 保持显色，共 ${b} × 3/4 = ${lateB} 只，褪色 ${lostB} 只。`,
          `后期有色的个体早期也有色，因此可以直接作差。早期共 有色个体 ${earlyA + earlyB} 只，后期有色个体 ${lateA + lateB} 只，相差 ${answer} 只。`,
          `再按家系核对，只有母源补足的 aa 才会褪色。甲支 ${lostA} 只加乙支 ${lostB} 只，合计 ${answer} 只。`,
        ],
        stepFigures: [
          table(
            "甲支按自身核基因型追踪",
            ["数量", "早期", "后期"],
            [
              ["Aa", [a / 2, "有色", "有色"]],
              ["aa", [a / 2, reverse ? "无色*" : "有色*", "无色*"]],
            ],
          ),
          tracks("乙支的等概率路径", [
            ["核基因型", ["AA", "Aa", "Aa", "aa"]],
            ["早期", ["有", "有", "有", "有*"]],
            ["后期", ["有", "有", "有", "无*"]],
          ]),
          path(
            "同一批个体的有色数",
            [
              ["早期", earlyA + earlyB + " 只"],
              ["后期", lateA + lateB + " 只"],
              ["减少", answer + " 只"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [[lateA + lateB, "这是后期仍有色的个体数。要找的是早期有色、后期不再显色的个体。"]],
      };
    },
  }),
  reason({
    key: "C15-U08/x-maternal-transition",
    title: "合子信号初现时，合子存量就占优了吗",
    intro:
      "时间图里有三个不同的问题。合子来源的信号何时初次可见，合子来源的存量何时超过母源存量，母源存量何时降至零。要比较存量，先确认两列记录的是同一种量。",
    boundary:
      "四个采样点只能给出首次观察到的时段。启动转录的基因种数与 RNA 存量单位不同，不能相加或比较大小。总量不变也可能掩盖来源的更替。",
    task: "先在相同存量单位下寻找初现、相等和占优的时点。再把第二列切换成启动基因数，检查哪些结论还能保留。",
    refs: { slides: [45, 46, 47], zh: [442, 443], guide: [85, 261], en: [508, 509] },
    axes: [
      choose("母源存量", ["逐步减少", "较早降低", "保留较多"]),
      choose("合子记录", ["第二点初见", "先到 40", "第三点初见"]),
      choose("合子记录单位", ["同种 RNA 份数", "启动基因种数"]),
    ],
    solve: ([clearance, course, different]) => {
      const mat = [
        [80, 60, 25, 5],
        [80, 30, 10, 0],
        [80, 70, 60, 40],
      ][clearance];
      const z = [
        [0, 20, 55, 75],
        [0, 40, 50, 60],
        [0, 0, 10, 25],
      ][course];
      const names = ["第一点", "第二点", "第三点", "第四点"],
        unit = different ? "种" : "份",
        label = different ? "启动基因" : "合子 RNA";
      const first = z.findIndex((v) => v > 0),
        cross = different ? -1 : z.findIndex((v, i) => v > mat[i]),
        zero = mat.indexOf(0);
      const early = !different && cross === first;
      const loss = zero < 0 ? `到第四点仍有 ${mat[3]} 份母源 RNA` : `${names[zero]}首次记录到母源 RNA 为零`;
      const relation = different
        ? "量纲不同"
        : early
          ? "合子存量较高"
          : z[first] === mat[first]
            ? "两者相等"
            : "母源存量较高";
      const dominance = different
        ? "没有合子 RNA 存量，无法判断何时占优。"
        : cross < 0
          ? "四次记录中，合子存量从未严格超过母源。"
          : `合子存量首次严格超过母源是在${names[cross]}。`;
      const why = `${names[first]}初见合子信号，母源记录为 ${mat[first]} 份，合子记录为 ${z[first]} ${unit}，${relation}。${dominance}`;
      const proof = table(
        "分别核对三件事",
        ["最早记录", "判断依据"],
        [
          ["合子初现", [names[first] + "*", z[first] + " " + unit]],
          [
            "合子存量占优",
            [
              different ? "无法判断*" : cross < 0 ? "尚未出现*" : names[cross] + "*",
              different ? "缺同单位存量" : cross < 0 ? "各点均未超过" : `${z[cross]} > ${mat[cross]}`,
            ],
          ],
          ["母源降至零", [zero < 0 ? "尚未出现" : names[zero], `末点 ${mat[3]} 份`]],
        ],
      );
      const compare = mat.map((v, i) =>
        different ? "不可比较" : z[i] > v ? "合子较高" : z[i] === v ? "相等" : "母源较高",
      );
      const stable = !different && mat.every((v, i) => v + z[i] === mat[0]);
      return {
        prompt: `虚构发育档案按先后记录四个采样点。母源 RNA 存量依次为 ${mat.join("、")} 份，${different ? "合子中已启动转录的基因种数" : "同种 RNA 的合子来源存量"}依次为 ${z.join("、")} ${unit}。把合子列首次大于零记为信号初现，以合子 RNA 份数严格大于母源 RNA 份数定义存量占优。已有记录能否证明在初现那一点合子存量就已占优？`,
        figure: table(
          "按时间对齐原始记录",
          ["母源 RNA（份）", `${label}（${unit}）`],
          names.map((name, i) => [name, [mat[i], z[i]]]),
        ),
        check: {
          ask: "能否据此确认初现时合子存量已严格占优？",
          options: ["能确认", "不能确认"],
          answer: early ? 0 : 1,
          why,
        },
        steps: [
          `从第一点向后读，合子列在${names[first]}首次大于零，记录为 ${z[first]} ${unit}。只能确定该点已经有信号，不能把采样时刻当作精确启动时刻。`,
          different
            ? `${names[first]}的 ${z[first]} 种是启动基因的种数，母源的 ${mat[first]} 份是存量，两者没有共同分母。${dominance}`
            : `${names[first]}的合子与母源分别为 ${z[first]} 份和 ${mat[first]} 份，${relation}。相等时还不算占优。${dominance}`,
          `另看母源列，${loss}。${stable ? "四次总量都为 80 份，来源构成却一直在变。" : different ? "即使缺少合子存量，仍可单独跟踪母源的变化。" : "母源是否消失要读母源列本身，不能从两列的高低直接推断。"}`,
        ],
        stepFigures: [
          tracks("定位首次非零值", [
            ["时点", ["一", "二", "三", "四"]],
            [label, z.map((v, i) => v + (i === first ? "*" : ""))],
          ]),
          table(
            "核对单位后再判断",
            ["母源（份）", `合子（${unit}）`, "存量比较"],
            names.map((v, i) => [v, [mat[i], z[i], compare[i] + (i === first ? "*" : "")]]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
];
