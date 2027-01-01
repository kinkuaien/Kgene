import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import * as graph from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

// Round labels only. The chart, grading and subsequent steps use the same unrounded values.
const show = (x: number, d = 4) => String(+x.toFixed(d));
const pct = (fraction: number, d = 4) => show(100 * fraction, d) + "%";
const askPercent = "填百分号前的数，保留两位小数。";

export const topics17: Topic[] = [
  numeric({
    key: "C17-U01/x-mutation-balance",
    title: "两种平衡下的等位基因频率",
    intro:
      "正向突变不断把 A 变为 a。若 a 能变回 A，回复的份额取决于 a 的频率。若没有回复，只有 aa 的相对贡献较低，随机结合下受到影响的个体比例则与频率的平方有关。",
    boundary:
      "只比较两种等位基因共存的理论平衡。选择模型先按合子贡献加权，再计正向突变。相同的百分数在两个模型中分别表示回复率和相对贡献的降幅。",
    task: "把正向率从万分之一改到万分之四。切换减少 a 的机制，比较平衡频率各变为几倍。",
    refs: { slides: [4, 5], zh: [494, 495, 500], en: [578, 579, 584] },
    axes: [
      range("每万份 A 预计转为 a", 1, 10, 1, 4, "份"),
      choose("a 的减少途径", ["回复突变", "隐性型贡献低"]),
      range("回复率 v 或降幅 s", 2, 20, 2, 10, "%"),
    ],
    metric: "平衡时 a 的频率",
    formula: "q_{\\rm rev}=\\frac{u}{u+v},\\qquad q_{\\rm sel}=\\sqrt{\\frac{u}{s}}",
    solve: ([count, kind, loss]) => {
      const selection = kind === 1,
        u = count / 10000,
        k = loss / 100;
      const q = selection ? Math.sqrt(u / k) : u / (u + k);
      const name = selection ? "aa 贡献降幅 s" : "回复率 v";
      const cause = selection
        ? `没有回复突变。每代随机结合后，AA 和 Aa 的相对贡献均为 1，aa 比它们低 ${loss}%。先按贡献加权，再计突变`
        : `a 以 ${loss}% 的概率变回 A。两个方向按本代开始时的拷贝分别计算，各基因型贡献相等`;
      const explanation = selection
        ? "随机结合形成的 aa 占 q²，只有这一组的贡献减少。"
        : "每一份 a 都有回复的机会，起始份额是 q。";
      const answer = q * 100;
      const weighted = selection ? (q - k * q * q) / (1 - k * q * q) : q * (1 - k);
      const addition = (selection ? 1 - weighted : 1 - q) * u;
      return {
        prompt: `一个无限大的二倍体群体中，某常染色体位点只有 A 和 a，每代 A 变为 a 的概率为 ${count}/10000。${cause}。忽略其他作用，两种等位基因共存且频率不再变化时，a 占百分之几？${askPercent}`,
        figure: pairs("每代的两项条件", [
          ["正向率 u", `${count}/10000`],
          [name, loss + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "设 a 的频率为 q。先确认减少的是单份 a，还是只有 aa 的贡献下降。",
        guide: [
          amount(
            "用小数表示正向率 u，万分数应换成多少？",
            u,
            "",
            [0],
            "分母是一万。",
            `正向率为 ${count} ÷ 10000 = ${u}。`,
            4,
          ),
          decide(
            "若 a 的频率为 q，直接受第二项条件影响的起始比例是哪一个？",
            ["q", "q²"],
            selection ? 1 : 0,
            [1],
            "先看条件针对单份拷贝还是隐性纯合子。",
            explanation,
          ),
        ],
        steps: [
          `设 a 占 q，A 占 1−q。正向率 u = ${count}/10000 = ${u}，${name} = ${show(k)}。${explanation}`,
          selection
            ? "合子的总相对贡献为 1−sq²。加权后 a 占 r = (q−sq²)/(1−sq²)。随后 A 中有 u 的份额转为 a，故下一代占 r+u(1−r)。"
            : "新增 a 占 u(1−q)，变回 A 的占 vq。两者相等时，u(1−q) = vq。",
          selection
            ? `令 q = r+u(1−r)，代入 r 并乘以 1−sq²，整理得 (1−q)(sq²−u) = 0。共存时 q 小于 1，故 ${show(k)}q² = ${u}。`
            : `移项得 (u+v)q = u，代入本题的数值，${show(k + u)}q = ${u}。`,
          `${selection ? `取正根，q = √(${u} ÷ ${show(k)})` : `两边除以 u+v，q = ${u} ÷ ${show(k + u)}`}。换成百分数并保留两位小数，得到 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          graph.table(
            "统一成小数",
            ["原值", "概率"],
            [
              ["u", [`${count}/10000`, u + "*"]],
              [selection ? "s" : "v", [loss + "%", show(k) + "*"]],
            ],
          ),
          selection
            ? graph.table(
                "先按贡献加权",
                ["合子", "相对贡献"],
                [
                  ["AA", ["(1−q)²", 1]],
                  ["Aa", ["2q(1−q)", 1]],
                  ["aa", ["q²", show(1 - k) + "*"]],
                ],
              )
            : graph.tree("每一份只转一次", "本代拷贝", [
                ["A", "1−q", `× ${u}`],
                ["a", "q", `× ${show(k)}`],
              ]),
          graph.pairs(
            "共存时的等式",
            [
              [selection ? "q² 的系数" : "q 的系数", show(selection ? k : u + k)],
              ["右侧常数", u],
            ],
            [0],
          ),
          graph.path(
            "解出平衡频率",
            [
              ["相除", show(selection ? u / k : q, 7)],
              [selection ? "取根并换算" : "化成百分数", answer.toFixed(2) + "%"],
            ],
            [1],
          ),
        ],
        proof: graph.table(
          "代回下一代核对",
          ["份额（%）"],
          [
            ["本代 a", [show(answer, 6)]],
            [selection ? "加权后 a" : "未回复的 a", [show(weighted * 100, 6)]],
            ["正向新增", [show(addition * 100, 6)]],
            ["下一代 a", [show(100 * (weighted + addition), 6) + "*"]],
          ],
        ),
        pitfalls: selection
          ? [[(100 * u) / k, "相除得到的是隐性纯合子的比例。要找单份 a 的频率，还要取正根。"]]
          : [[100 * (1 - q), "检查方向。以回复率作分子得到 A 的频率，题目问 a。"]],
      };
    },
  }),

  numeric({
    key: "C17-U02/x-pooled-fit",
    title: "两个亚群合表后的平衡检验",
    intro:
      "每个亚群内的三型计数都恰好符合各自的随机结合比例。把现有个体合在一起统计，杂合子仍会和用合并频率预测的一样多吗？先算观察数，再与假定来自同一随机交配群体的期望数比较。",
    boundary:
      "这里是二倍体常染色体的双等位模型。检验按同一群体独立抽样的假设计算，所有期望数均大于 5。合表偏离可以来自分层，不能单独指认选择或近交。",
    task: "让两地 A 频率相同，再逐渐拉开。两地样本量同时翻倍，观察杂合子比例和 χ² 各怎样变化。",
    refs: { slides: [11, 12, 13, 15], zh: [493, 494], en: [566, 569, 583], guide: [272, 273] },
    axes: [
      range("甲地 A 频率", 20, 80, 10, 30, "%"),
      range("乙地 A 频率", 20, 80, 10, 70, "%"),
      range("甲地样本", 100, 500, 100, 200, "只"),
      range("乙地样本", 100, 500, 100, 300, "只"),
    ],
    metric: "合并样本的 χ²",
    formula: "\\hat p=\\frac{2O_{AA}+O_{Aa}}{2N},\\qquad \\chi^2=\\sum_i \\frac{(O_i-E_i)^2}{E_i}",
    solve: ([a, b, n, m]) => {
      // Multiples of 100 individuals and frequencies in tenths give exact integer counts.
      const counts = (P: number, N: number) =>
        [P * P, 2 * P * (100 - P), (100 - P) ** 2].map((v) => (v * N) / 10000);
      const left = counts(a, n),
        right = counts(b, m),
        observed = left.map((x, i) => x + right[i]);
      const total = n + m,
        copies = 2 * observed[0] + observed[1],
        p = copies / (2 * total);
      const expected = [copies ** 2, 2 * copies * (2 * total - copies), (2 * total - copies) ** 2].map(
        (v) => v / (4 * total),
      );
      const contributions = expected.map((e, i) => (observed[i] - e) ** 2 / e);
      const answer = contributions.reduce((x, y) => x + y, 0);
      const types = ["AA", "Aa", "aa"];
      const decision =
        answer > 3.841 ? "超过临界值，拒绝单一群体的平衡比例假设" : "未超过临界值，没有足够证据拒绝该假设";
      const table = graph.table("合并三型计数", types, [
        ["甲地", left],
        ["乙地", right],
        ["合计", observed],
      ]);
      const proof = graph.table(
        "各格按未舍入期望计算",
        ["观察", "期望", "贡献"],
        types.map((v, i) => [v, [observed[i], show(expected[i]), show(contributions[i], 6) + "*"]]),
      );
      return {
        prompt: `两个虚构昆虫亚群分别记录 AA、Aa、aa 三种基因型。甲地依次为 ${left.join("、")} 只，乙地为 ${right.join("、")} 只。只合并这两份记录。若按来自同一随机交配群体检验，先从合表估计等位基因频率，再计算平衡拟合的 Pearson χ²。填统计量，保留三位小数。`,
        figure: bars("按地点和基因型计数", "只", [
          ["甲 AA", left[0]],
          ["甲 Aa", left[1]],
          ["甲 aa", left[2]],
          ["乙 AA", right[0]],
          ["乙 Aa", right[1]],
          ["乙 aa", right[2]],
        ]),
        answer,
        unit: "",
        tolerance: tol(3),
        hint: "先逐型相加，将杂合子的每只记为一份 A。合表后的三个期望数都用同一个频率算。",
        guide: [
          amount(
            "两地合计有多少份 A？",
            copies,
            "份",
            [0, 1, 3, 4],
            "AA 给两份，Aa 给一份。",
            `两地共有 AA ${observed[0]} 只、Aa ${observed[1]} 只，所以 A 共 ${copies} 份。`,
          ),
          decide(
            "用本表估计了 p，拟合检验还剩几个自由度？",
            ["2 个", "1 个"],
            1,
            [0, 1, 2, 3, 4, 5],
            "总数和估计的独立参数各占一个约束。",
            "三类计数先扣除总数约束，再扣除所估的 p，得到 3−1−1=1。",
          ),
        ],
        steps: [
          `只合表，不重新配对。AA、Aa、aa 分别有 ${observed.join("、")} 只，共 ${total} 只，观察到的杂合子占 ${pct(observed[1] / total)}。`,
          `合计 ${2 * total} 份拷贝中，A 有 2 × ${observed[0]} + ${observed[1]} = ${copies} 份。用 p = ${copies}/${2 * total}、q = 1−p 估计频率，p 约为 ${pct(p)}。`,
          `按同一配子库随机结合，三型期望数依次为 ${total} 乘 p²、2pq、q²，约为 ${expected.map((v) => show(v)).join("、")} 只。${a === b ? "两地频率相同，合表没有产生缺口。" : "各自在本地结合与从合并配子库结合不同，合表的杂合子少于期望。"}`,
          `每格用观察数与期望数之差的平方除以期望数，按未舍入值相加，χ² 约为 ${answer.toFixed(3)}。自由度为 3−1−1=1，与 5% 临界值 3.841 比较，${decision}。`,
        ],
        stepFigures: [
          table,
          graph.parts(
            "合表后的拷贝数",
            "份",
            [
              ["A", copies],
              ["a", 2 * total - copies],
            ],
            [0],
          ),
          graph.table(
            "比较同一型的两列",
            ["观察", "期望"],
            types.map((v, i) => [v, [observed[i], show(expected[i]) + (i === 1 ? "*" : "")]]),
          ),
          proof,
        ],
        proof,
        pitfalls:
          answer === 0
            ? [[expected[1] / 2, "检查杂合子的两种来源。若只算 pq，会把 Aa 的期望数减半。"]]
            : answer / total <= 2 * tol(3)
              ? [
                  [0, "先从合表重新估计同一个 p。各格用观察数和期望数计算，若改用了比例，最后还要乘个体总数。"],
                  [
                    answer / total,
                    "先从合表重新估计同一个 p。各格用观察数和期望数计算，若改用了比例，最后还要乘个体总数。",
                  ],
                ]
              : [
                  [0, "两地各自吻合不代表合表也吻合。要从合表重新估计同一个 p。"],
                  [answer / total, "各格若代入的是比例，相加后还需乘个体总数。"],
                ],
      };
    },
  }),

  numeric({
    key: "C17-U02/x-three-alleles",
    title: "由两组表型反推三种等位基因",
    intro:
      "在常见的 ABO 简化模型中，A 和 B 共显性，O 对两者都隐性。O 型只来自 OO。B 型与 O 型合起来，恰好收齐所有不含 A 的个体。两次开平方就能把三个频率拆开。",
    boundary:
      "用 A、B、O 简记三种等位基因，频率依次是 p、q、r。假定只有这一个位点起作用，群体处于平衡，题中各比例是准确的理论值。抽样表不一定恰好符合这些等式。",
    task: "固定 B 型与 O 型的合计比例，增大 O 型比例。找出不变的等位基因，再比较三种杂合型。",
    refs: { slides: [16], zh: [513], en: [581, 582, 583] },
    axes: [
      choose("O 型", ["4%", "9%", "16%", "25%", "36%"], 1),
      choose("B 型与 O 型合计", ["49%", "64%", "81%"], 1),
      choose("求哪一组", ["AB 型", "A 型", "全部杂合子"]),
    ],
    metric: "目标组占全体的比例",
    formula: "r=\\sqrt{f_O},\\quad q=\\sqrt{f_B+f_O}-r,\\quad p=1-q-r",
    solve: ([i, j, target]) => {
      // Work in tenths for allele frequencies. Products are exact percentage points.
      const O = (i + 2) ** 2,
        noA = (j + 7) ** 2,
        B = noA - O;
      const r = Math.sqrt(O),
        q = Math.sqrt(noA) - r,
        p = 10 - q - r;
      const aa = p * p,
        bb = q * q,
        ab = 2 * p * q,
        ao = 2 * p * r,
        bo = 2 * q * r;
      const names = ["AA", "AO", "BB", "BO", "AB", "OO"],
        values = [aa, ao, bb, bo, ab, O];
      const goal = ["AB 型", "A 型", "全部杂合子"][target],
        selected = [[4], [0, 1], [1, 3, 4]][target];
      const answer = selected.reduce((sum, k) => sum + values[k], 0);
      const path = selected.map((k) => names[k]).join("、");
      const proof = graph.table(
        "六型合计为 100%",
        ["比例（%）", "表型"],
        names.map((v, k) => [
          v,
          [selected.includes(k) ? values[k] + "*" : values[k], ["A", "A", "B", "B", "AB", "O"][k]],
        ]),
      );
      return {
        prompt: `某虚构群体符合常见 ABO 三等位模型，A 与 B 共显性，O 对二者均隐性。群体处于哈迪–温伯格平衡，O 型恰占 ${O}%，B 型恰占 ${B}%。${goal}占全部个体的百分之几？填百分号前的整数。`,
        figure: pairs("两类已知表型", [
          ["O 型", O + "%"],
          ["B 型", B + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: 0,
        hint: "先找只含 O 的一组，再把不含 A 的所有类型合在一起开平方。",
        guide: [
          decide(
            "B 型与 O 型合在一起，恰好都不带哪一种等位基因？",
            ["A", "B"],
            0,
            [0, 1],
            "列出 BB、BO、OO 的共同特点。",
            "不带 A 的个体只能是 BB、BO 或 OO，恰好是这两组。",
          ),
          amount(
            "一份随机拷贝为 B 或 O 的概率是多少？填百分号前的整数。",
            10 * (q + r),
            "%",
            [0, 1],
            "两份拷贝都不含 A 的机会是单份概率的平方。",
            `合计 ${B}% + ${O}% = ${noA}%，开平方得 ${10 * (q + r)}%。`,
          ),
        ],
        steps: [
          `只有 OO 表现 O 型。由 r² = ${O}% 得 r = ${10 * r}%，取非负根。`,
          `BB、BO 和 OO 合计 ${B}% + ${O}% = ${noA}%。由 (q+r)² = ${noA}% 得 q+r = ${10 * (q + r)}%。`,
          `相减得到 q = ${10 * (q + r)}% − ${10 * r}% = ${10 * q}%。其余拷贝属于 A，p = 100% − ${10 * (q + r)}% = ${10 * p}%。`,
          `同型用频率平方，异型合并两种来源次序。例如 AB 占 2 × ${10 * p}% × ${10 * q}% = ${ab}%。${goal}包括 ${path}，合计 ${selected.map((k) => values[k] + "%").join(" + ")}${selected.length > 1 ? " = " + answer + "%" : ""}。`,
        ],
        stepFigures: [
          graph.path(
            "先还原 O 频率",
            [
              ["OO", O + "%"],
              ["O 拷贝", 10 * r + "%"],
            ],
            [1],
          ),
          graph.tree("不含 A 的个体", noA + "%", [
            ["B 型", "BB 或 BO", B + "%"],
            ["O 型", "OO", O + "%"],
          ]),
          graph.parts(
            "拷贝频率",
            "%",
            [
              ["A", 10 * p],
              ["B", 10 * q],
              ["O", 10 * r],
            ],
            [0, 1],
          ),
          proof,
        ],
        proof,
        pitfalls:
          target === 1
            ? [[aa, "A 型还包括带一份 O 的 AO，两个来源方向都要计入。"]]
            : [[answer / 2, "每一种异型组合都有两种来源次序，检查是否只记了一种。"]],
      };
    },
  }),
  numeric({
    key: "C17-U02/x-pairing",
    title: "两只杂合子相遇的概率",
    intro:
      "从全群体随机取一只，取到 Aa 的机会是 2pq。若只从显性组取，aa 已经不在分母中。要计算一对个体都为 Aa 的概率，先求两次抽取各自的概率，再决定能否相乘。",
    boundary:
      "常染色体双等位位点，显性完全、外显完全。两个来源群体的基因型比例相同，两次抽取相互独立。若有亲缘关系或小群体不放回抽取，乘积一般不再适用。",
    task: "固定隐性表型比例，在全体和显性组之间切换。比较单只与一对的概率，注意哪一步需要平方。",
    metric: "双方均为 Aa 的概率",
    refs: { slides: [12, 17], zh: [492, 493, 513], en: [582, 583] },
    axes: [range("隐性表型比例", 1, 49, 2, 9, "%"), choose("各自抽取范围", ["全体", "仅显性组"])],
    formula: "P(Aa,Aa)=\\left(\\frac{2pq}{D}\\right)^2,\\qquad D\\in\\{1,1-q^2\\}",
    solve: ([white, restricted]) => {
      const q = Math.sqrt(white / 100),
        het = 2 * q * (1 - q),
        den = restricted ? 1 - white / 100 : 1;
      const single = het / den,
        answer = 100 * single ** 2,
        group = restricted ? "显性斑纹个体" : "所有个体";
      const proof = graph.table(
        "配对格占比（%）",
        ["乙为 Aa", "乙非 Aa"],
        [
          ["甲为 Aa", [answer.toFixed(2) + "*", show(100 * single * (1 - single))]],
          ["甲非 Aa", [show(100 * single * (1 - single)), show(100 * (1 - single) ** 2)]],
        ],
      );
      return {
        prompt: `虚构甲虫群体中，A 对 a 完全显性，所有 aa 都无斑纹，其余个体均有斑纹。该常染色体位点处于平衡，两性的基因型频率相同，无斑纹个体各占 ${white}%。从两性的${group}中各自独立随机抽一只。两只均为 Aa 的概率是多少？${askPercent}`,
        figure: pairs("抽取的范围", [
          ["各性别中 aa", white + "%"],
          ["两边都从", restricted ? "斑纹组抽" : "全体抽"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "列出每一边能被抽到的基因型。先把杂合子比例换算到这个分母上。",
        guide: [
          amount(
            "每边可供抽取的个体占该性别全体的百分之几？",
            restricted ? 100 - white : 100,
            "%",
            [0, 1],
            "是否排除了无斑纹的 aa？",
            restricted ? `从全体减去 ${white}%，余下 ${100 - white}%。` : "所有类型都可抽，分母是该性别全体。",
          ),
          decide(
            "配对表中 Aa 与 Aa 相遇，要合并两种顺序吗？",
            ["要", "不用"],
            1,
            [1],
            "交换双方后看是否落到另一个格。",
            "双方都是同一种基因型，配对表只占一格。",
          ),
        ],
        steps: [
          `按平衡比例，q² = ${white}%，故 q = √(${white}%)，约为 ${pct(q)}。A 的频率为 1−q。`,
          `每一性别全体中的 Aa 占 2q(1−q)，约为 ${pct(het)}。${restricted ? `限定有斑纹后，只保留 ${100 - white}% 的个体。` : "两边都从全体抽，保留所有个体。"}`,
          `在每边的抽取范围内，单只为 Aa 的概率是 2q(1−q) ÷ ${pct(den)}，约为 ${pct(single)}。取两次未舍入概率的乘积，双方均为 Aa 的概率约为 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          graph.parts(
            "单份拷贝频率",
            "%",
            [
              ["A", +show(100 * (1 - q))],
              ["a", +show(100 * q)],
            ],
            [1],
          ),
          graph.table(
            "各型在原群体中所占比例",
            ["占比", "可抽"],
            [
              ["AA", [pct((1 - q) ** 2), "是"]],
              ["Aa", [pct(het) + "*", "是"]],
              ["aa", [white + "%", restricted ? "否" : "是"]],
            ],
          ),
          graph.path(
            "两边独立取样",
            [
              ["甲方 Aa", pct(single)],
              ["乙方 Aa", pct(single)],
              ["双方 Aa", answer.toFixed(2) + "%"],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: [
          [single * 100, "这是单只为 Aa 的概率。两只都满足还要把两个独立条件相乘。"],
          ...(restricted
            ? [[100 * het * het, "两次都只从显性组取，先分别改用显性组作分母。"] as [number, string]]
            : []),
        ],
      };
    },
  }),

  numeric({
    key: "C17-U02/x-ancestral-paths",
    title: "沿共同祖先的路径求近交系数",
    intro:
      "在系谱上，从双亲各自往上走，若两条路直到同一位祖先才相交，就找到一条可能的同祖途径。即使两份拷贝都来自这位祖先，还得确认它们追溯到祖先的同一份拷贝。",
    boundary:
      "只看常染色体。图中的共同祖先均不近交，彼此无亲缘，除已列路径外无其他亲缘联系。系谱近交系数 F 表示同祖同源的概率，不能用表型相同或普通纯合率代替。",
    task: "把任一侧的路径延长一代，再把共同祖先从一位改为两位。观察每条路径的贡献和总数怎样变化。",
    refs: { slides: [11, 13], en: [100, 101, 102], guide: [276, 277] },
    metric: "子代近交系数 F",
    axes: [
      range("甲到祖先", 1, 3, 1, 2, "代"),
      range("乙到祖先", 1, 3, 1, 2, "代"),
      choose("共同祖先", ["一位", "两位"], 1),
    ],
    formula: "F=\\sum_{C}2^{-(n_{1,C}+n_{2,C}+1)}\\quad(F_C=0)",
    solve: ([a, b, index]) => {
      const k = index + 1,
        den = 2 ** (a + b + 1),
        answer = (100 * k) / den;
      const route = (label: string, n: number) => [
        label,
        ...Array.from({ length: n - 1 }, () => "上代"),
        "祖先*",
      ];
      const proof = graph.table(
        "逐条累加同祖概率",
        ["甲侧", "乙侧", "同祖贡献"],
        [
          ["祖先一", [`1/${2 ** a}`, `1/${2 ** b}`, `1/${den}`]],
          ["祖先二", k === 2 ? [`1/${2 ** a}`, `1/${2 ** b}`, `1/${den}`] : ["—", "—", "—"]],
          ["总计", ["—", "—", `1/${den / k}*`]],
        ],
      );
      return {
        prompt: `一张虚构动物系谱中，双亲甲、乙有 ${k} 位共同祖先。对每位祖先，甲向上追 ${a} 代，乙向上追 ${b} 代，途中各只有一条路线，两条路线仅在该祖先相交。共同祖先均不近交，彼此无亲缘，其他支系无关。按正常分离，子代在某常染色体位点两份拷贝同祖同源的概率是多少？填百分号前的数，保留五位小数。`,
        figure: pairs("从双亲开始数代数", [
          ["甲侧", a + " 代"],
          ["乙侧", b + " 代"],
          ["共同祖先", k + " 位"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(5),
        hint: "从双亲起数每一条连线。除了两边路径上的传递概率，还有在祖先处认准同一份拷贝的概率。",
        guide: [
          amount(
            "对其中一位祖先，甲、乙两条路线共有几次跨代传递？",
            a + b,
            "次",
            [0, 1],
            "两边从双亲开始计，不再加子代到双亲。",
            `两边分别 ${a}、${b} 代，共 ${a + b} 次。`,
          ),
          decide(
            "两份拷贝都追到同一位不近交的祖先后，是否一定同祖同源？",
            ["一定", "还差一个 1/2"],
            1,
            [2],
            "这位祖先有两份拷贝。",
            "两条路线可能落在祖先的不同拷贝上，落在同一份的概率为 1/2。",
          ),
        ],
        steps: [
          `沿一位共同祖先回溯。每往上走一代，追到指定亲本的概率为 1/2。甲侧走 ${a} 代，概率为 1/${2 ** a}，乙侧走 ${b} 代，概率为 1/${2 ** b}。`,
          `两条路线在这位祖先处首次相交。两份拷贝都来自这位祖先的概率为 1/${2 ** (a + b)}，其中恰有一半追到同一拷贝，每位贡献 1/${den}。`,
          `同一对拷贝不可能同时由不同的无亲缘祖先提供，按互斥途径相加。F = ${k} × 1/${den} = 1/${den / k}，即 ${answer.toFixed(5)}%。`,
        ],
        stepFigures: [
          graph.tracks("各行从双亲出发，每格之间相隔一代", [
            ["甲侧", route("甲", a)],
            ["乙侧", route("乙", b)],
          ]),
          graph.tree("汇合后还要比较拷贝", "同一祖先", [
            ["相同拷贝", "乘 1/2", `1/${den}`],
            ["不同拷贝", "乘 1/2", "不计入 F"],
          ]),
          graph.path(
            "合并互斥路径",
            [
              ["每位贡献", `1/${den}`],
              ["共同祖先", k + " 位"],
              ["F", answer.toFixed(5) + "%"],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: [[2 * answer, "追到同一位祖先后，还需核对两份拷贝是否来自祖先的同一份。"]],
      };
    },
  }),

  numeric({
    key: "C17-U03/x-sex-specific",
    title: "从雌性表型推到整个群体",
    intro:
      "在 XX、XY 模型中，雌性有两份 X 连锁等位基因，雄性只有一份。若斑纹由隐性标记决定，雌性必须有两份标记才显现。若由显性标记决定，可先从无斑纹雌性反推另一种等位基因。",
    boundary:
      "位点在 X 的非假常染色体区，只有两种等位基因，完全外显。假定两性的 X 上等位基因频率已相同，雌性符合平衡比例。尚未趋同的群体不能这样反推。",
    task: "保持雌性斑纹率不变，切换显隐性。再增加雌性所占比例，看看全体斑纹率向哪一组靠近。",
    refs: { slides: [18, 19], zh: [512], en: [582, 583], guide: [271, 272] },
    metric: "全体的斑纹率",
    axes: [
      range("雌性斑纹率", 4, 96, 4, 36, "%"),
      choose("斑纹标记", ["隐性", "显性"], 1),
      range("雌性占全体", 30, 70, 5, 55, "%"),
    ],
    formula: "f_{XY}=\\begin{cases}\\sqrt{f_{XX}}&\\text{隐性}\\\\1-\\sqrt{1-f_{XX}}&\\text{显性}\\end{cases}",
    solve: ([F, dominant, W]) => {
      const f = F / 100,
        w = W / 100,
        pure = dominant ? 100 - F : F;
      const male = dominant ? 1 - Math.sqrt(pure / 100) : Math.sqrt(pure / 100);
      const weighted = w * f,
        other = (1 - w) * male,
        answer = 100 * (weighted + other);
      const mode = dominant ? "显性" : "隐性",
        pureLabel = dominant ? "无斑纹" : "有斑纹";
      const why = dominant
        ? "只要一份标记就有斑纹，所以无斑纹雌性必为另一种等位基因的纯合子。"
        : "只有两份标记齐全才有斑纹，所以有斑纹雌性就是标记纯合子。";
      const proof = graph.table(
        "按个体数加权（%）",
        ["占全体", "组内有斑", "占全体且有斑"],
        [
          ["雌性", [W, F, show(100 * weighted) + "*"]],
          ["雄性", [100 - W, show(100 * male), show(100 * other) + "*"]],
          ["全体", [100, "—", answer.toFixed(2) + "*"]],
        ],
      );
      return {
        prompt: `某虚构昆虫为 XX 雌性、XY 雄性。斑纹由 X 非假常染色体区的双等位位点决定，有斑纹的标记为${mode}，完全外显。两性 X 上的标记频率相同，雌性符合平衡比例。雌性中 ${F}% 有斑纹，雌性占全群 ${W}%。全体个体中有斑纹的占百分之几？${askPercent}`,
        figure: pairs("先分清两个分母", [
          ["雌性中有斑", F + "%"],
          ["标记性质", mode],
          ["全群中雌性", W + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先看哪一类雌性一定是纯合子。雄性只有一份这个位点的拷贝。",
        guide: [
          decide(
            "哪一组雌性的比例能直接写成某个等位基因频率的平方？",
            ["有斑纹组", "无斑纹组"],
            dominant ? 1 : 0,
            [0, 1],
            "找只含一种纯合型的表型。",
            why,
          ),
          amount(
            "雄性中有斑纹的占雄性的百分之几？",
            100 * male,
            "%",
            [0, 1],
            "雄性半合，显现率就是标记在 X 上的频率。",
            `${dominant ? "1−" : ""}√(${pure}%) 约为 ${pct(male)}。`,
            4,
          ),
        ],
        steps: [
          `${why}这组${pureLabel}雌性占雌性的 ${pure}%。`,
          `按平衡关系开平方，${dominant ? "非斑纹等位基因" : "斑纹标记"}的频率为 √(${pure}%)。雄性只有一条 X，有斑纹的比例为 ${dominant ? "1−" : ""}√(${pure}%)，约为 ${pct(male)}。`,
          `按个体数加权。雌性有斑个体占全群 ${W}% × ${F}% = ${pct(weighted)}，雄性有斑个体占全群约 ${pct(other)}。两项用未舍入值相加，得到 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          graph.table(
            "在雌性中找纯合组",
            ["比例", "组成"],
            [
              ["有斑", [F + "%", dominant ? "两种" : "纯合*"]],
              ["无斑", [100 - F + "%", dominant ? "纯合*" : "两种"]],
            ],
          ),
          graph.path(
            "一份 X 上的斑纹标记",
            [
              [pureLabel + "雌性", pure + "%"],
              ["开平方", pct(Math.sqrt(pure / 100))],
              ["雄性有斑", pct(male)],
            ],
            [2],
          ),
          graph.parts(
            "全群个体的去向",
            "%",
            [
              ["雌性有斑", +show(weighted * 100)],
              ["雄性有斑", +show(other * 100)],
              ["无斑", +show(100 - answer)],
            ],
            [0, 1],
          ),
        ],
        proof,
        pitfalls: [
          [100 * male, "只得到雄性组内的斑纹率。全体比例还要按两性个体数加权。"],
          [
            (100 * (2 * w * f + other)) / (1 + w),
            "这里统计有斑个体，每只都只数一次。按 X 拷贝数加权会多算雌性。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C17-U04/x-neutral-diversity",
    title: "中性漂变会留下多少杂合度",
    intro:
      "在同一代中有放回地随机抽取两个拷贝位置，取到不同类型的概率叫预期杂合度 H。两次若选中同一位置，类型必然相同。中性漂变使跨许多群体的平均杂合度逐代下降。平均等位基因频率却可以保持不变。",
    boundary:
      "N 是恒定的理想二倍体群体大小。每代从上一代的拷贝库有放回地抽取 2N 份，只有中性漂变。算的是许多次独立历史中 H 的均值，单个群体的 H 可暂时上升。最终固定概率也不能当成某一代已固定的比例。",
    task: "让 A 从 20% 改为 80%，比较杂合度和最终固定概率。再固定初频，比较不同 N 的下降速度。",
    refs: { slides: [23, 25, 26, 27], zh: [501], en: [575, 576, 581, 584] },
    axes: [
      range("经过代数", 3, 15, 1, 8, "代"),
      range("每代个体数 N", 15, 90, 15, 30, "只"),
      range("起始 A 频率", 10, 90, 10, 40, "%"),
    ],
    metric: "群体内预期杂合度的均值",
    formula: "\\mathrm{E}(H_t)=2p_0(1-p_0)\\left(1-\\frac{1}{2N}\\right)^t",
    solve: ([t, n, P]) => {
      const p = P / 100,
        h = 2 * p * (1 - p),
        k = 2 * n,
        retain = (k - 1) / k;
      const at = (time: number) => 100 * h * retain ** time,
        answer = at(t);
      const proof = graph.table(
        "独立历史的平均值（%）",
        ["A 频率", "杂合度"],
        [
          ["起始", [P, show(at(0))]],
          ["第 1 代", [P, show(at(1))]],
          ["第 " + t + " 代", [P, answer.toFixed(2) + "*"]],
        ],
      );
      return {
        prompt: `一个理想二倍体群体每代有 ${n} 只个体。某常染色体位点只有 A 和 a，A 的初频为 ${P}%。每代从上代独立等概率抽取 ${k} 份拷贝，只有中性漂变。以同代内有放回地等概率选两个拷贝位置、类型不同的概率为 H。重复许多次，${t} 代后 H 的理论均值是百分之几？${askPercent}`,
        figure: pairs("初始条件与时间", [
          ["群体大小", n + " 只"],
          ["起始 A", P + "%"],
          ["经过", t + " 代"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "两种不同类型有两个抽取顺序。先问新一代有放回抽到的两个位置是否相同。",
        guide: [
          amount(
            "起始群体的 H 是百分之几？",
            (2 * P * (100 - P)) / 100,
            "%",
            [1],
            "把先 A 后 a 和先 a 后 A 的概率相加。",
            `2 × ${P}% × ${100 - P}% = ${pct(h)}。`,
          ),
          decide(
            "新一代有几个可供两次抽取的位置？",
            [n + " 份", k + " 份"],
            1,
            [0],
            "每个个体在该位点有两份拷贝。",
            `${n} 个二倍体共有 ${k} 份。`,
          ),
        ],
        steps: [
          `起初取到不同拷贝类型的概率是 2 × ${P}% × ${100 - P}% = ${pct(h)}。这和 A 最终固定的概率 ${P}% 是两个问题。`,
          `新一代有 ${k} 个拷贝位置。有放回地抽两次，抽到同一位置的概率为 1/${k}，这时必同型。若是两个不同位置，它们的来源是从上代独立抽取的，异型概率为上代的 H。因此平均杂合度保留上代的 ${k - 1}/${k}。`,
          `从初始的 ${pct(h)} 开始，把保留比例 (${k - 1}/${k}) 连乘 ${t} 次，平均杂合度约为 ${answer.toFixed(2)}%。A 的平均频率仍为 ${P}%。`,
        ],
        stepFigures: [
          graph.tree("两次取到不同类型", "初始群体", [
            ["先 A", `再 a × ${100 - P}%`, pct(p * (1 - p))],
            ["先 a", `再 A × ${P}%`, pct(p * (1 - p))],
          ]),
          graph.parts(
            "新一代两次抽取的位置",
            "个",
            [
              ["同一位置", 1],
              ["其他位置", k - 1],
            ],
            [1],
          ),
          graph.bars(
            "群体内平均杂合度",
            "%",
            [
              ["起始", +show(at(0))],
              ["1 代", +show(at(1))],
              [t + " 代", +answer.toFixed(2)],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: [
          [100 * h, "这是起始杂合度。有限群体还要逐代乘保留比例。"],
          [at(1), "只推进了一代。再检查保留比例的指数。"],
        ],
      };
    },
  }),

  numeric({
    key: "C17-U05/x-weighted-generations",
    title: "从平均贡献分推到下一代合子",
    intro:
      "同一基因型在群体中有多常见，和每个个体对下一代的平均贡献，是两件事。先把平均贡献分除以最高分，得到相对适合度。用 1 减相对适合度得到选择系数。三种基因型的频率分别乘相对适合度，求和得到第 i 代的平均适合度。用它作分母，算出下一代拷贝库中 a 的份额。",
    boundary:
      "这是无限大群体的纸笔模型。每一轮从随机结合的合子开始，按固定分值加权后再随机结合。即使 aa 本轮贡献为零，Aa 中的 a 仍可进入下一轮，形成新的 aa。",
    task: "选 aa 低分并把分值调到零，逐代查看 a 和 aa。再把低分组改为带 A 的个体，观察零分的后果有何不同。",
    refs: { slides: [29, 30, 31], zh: [495, 496, 497, 498, 499, 513], en: [571, 572, 583, 584], guide: [276] },
    axes: [
      range("经过轮数", 1, 6, 1, 3, "轮"),
      range("第 0 代 a 频率", 20, 80, 10, 40, "%"),
      choose("贡献模式", ["aa 低分", "带 A 低分", "杂合优势"]),
      range("低分组（杂合优势时为 AA）", 0, 8, 2, 0, "分"),
    ],
    metric: "目标代中 aa 合子占比",
    formula:
      "\\bar w_i=p_i^2 w_{AA}+2p_i q_i w_{Aa}+q_i^2 w_{aa},\\quad q_{i+1}=\\frac{p_i q_i w_{Aa}+q_i^2 w_{aa}}{\\bar w_i},\\quad f_{aa,i+1}=q_{i+1}^2",
    solve: ([t, Q, mode, low]) => {
      const names = ["AA", "Aa", "aa"],
        scores = [
          [10, 10, low],
          [low, low, 10],
          [low, 10, 4],
        ][mode];
      const variable = ["aa", "AA 和 Aa", "AA"][mode];
      const w = scores.map((x) => x / 10);
      const records = Array.from({ length: t + 1 }, (_, i) => i);
      const history = [Q / 100],
        weights: number[][] = [],
        means: number[] = [];
      for (let i = 0; i < t; i++) {
        const q = history[i],
          p = 1 - q;
        const row = [p * p * w[0], 2 * p * q * w[1], q * q * w[2]];
        const mean = row[0] + row[1] + row[2];
        weights.push(row);
        means.push(mean);
        history.push((row[1] / 2 + row[2]) / mean);
      }
      const q = history[t],
        answer = 100 * q * q,
        first = weights[0],
        start = history[0];
      const initial = [(1 - start) ** 2, 2 * start * (1 - start), start ** 2];
      const proof = graph.table(
        "每代随机结合后（%）",
        ["a 频率", "aa 比例", "Aa 比例"],
        records.map((i) => {
          const r = history[i];
          return [
            "第 " + i + " 代",
            [show(100 * r, 6), i === t ? answer.toFixed(2) + "*" : show(100 * r * r), show(200 * r * (1 - r))],
          ];
        }),
      );
      const note =
        mode === 0 && low === 0
          ? `此时每过一轮，1/q 增加 1，可用 1/q = 100/${Q} + ${t} 复核。`
          : mode === 1 && low === 0
            ? "只有 aa 提供拷贝，第一轮后 a 已固定。"
            : mode === 2
              ? `两种纯合子的相对降幅分别是 ${100 - 10 * low}% 和 60%，内平衡 a 频率为 ${100 - 10 * low}/${160 - 10 * low}。`
              : "加权改变了拷贝频率，下一批合子才重新满足平方关系。";
      return {
        prompt: `在一个无限大的二倍体群体中，常染色体位点第 0 代 a 的频率为 ${Q}%，其余为 A。每代从随机结合的合子开始。AA、Aa、aa 每个个体的平均贡献依次为 ${scores.join("、")} 分。按分值加权形成拷贝库，正常分离、随机结合形成下一代，忽略其他作用。第 ${t} 代合子中 aa 占百分之几？${askPercent}`,
        figure: pairs("第 0 代与每轮的贡献分", [
          ["起始 a", Q + "%"],
          ["AA", scores[0] + " 分"],
          ["Aa", scores[1] + " 分"],
          ["aa", scores[2] + " 分"],
          ["经过", t + " 轮"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "各型先用合子频率乘分值。Aa 的贡献只有一半算入 a，最后还要回到合子阶段。",
        guide: [
          amount(
            `${variable} 的选择系数是多少？用小数表示相对降幅。`,
            (10 - low) / 10,
            "",
            [1, 2, 3],
            "用最高分作分母计算相对降幅。",
            `最高分为 10 分，选择系数为 (10−${low})/10 = ${(10 - low) / 10}。`,
            1,
          ),
          decide(
            "在加权的 Aa 贡献中，a 应当计入多少？",
            ["全部", "一半"],
            1,
            [2],
            "想一想 Aa 的两份拷贝各是哪一种。",
            "正常分离时 Aa 的两份拷贝中只有一份为 a。",
          ),
        ],
        steps: [
          `用最高分 10 作单位，AA、Aa、aa 的相对适合度依次为 ${w.join("、")}。${variable} 相对最高分降低了 ${100 - 10 * low}%。`,
          `第 0 代三型按 p²、2pq、q² 排列，依次占 ${initial.map((v) => pct(v)).join("、")}。分别乘相对适合度得到 ${first.map((v) => show(v)).join("、")}，总和为 ${show(means[0])}。`,
          `把 aa 的全部贡献和 Aa 的一半相加，除以总贡献。第 1 代 a 的频率为 (${show(first[2])} + ${show(first[1])}/2) ÷ ${show(means[0])}，约为 ${pct(history[1])}。`,
          `${t > 1 ? "每轮用新的频率重算三型，保留完整精度。" : ""}第 ${t} 代 a 约占 ${pct(q, 6)}。两份都为 a 的概率是该频率的平方，aa 占 ${answer.toFixed(2)}%。${note}`,
        ],
        stepFigures: [
          graph.table(
            "按最高分归一",
            ["分值", "相对适合度", "相对降幅"],
            names.map((v, i) => [v, [scores[i], w[i], 100 - scores[i] * 10 + "%"]]),
          ),
          graph.table(
            "第 0 代的加权",
            ["合子占比", "相对适合度", "乘积"],
            names.map((v, i) => [v, [pct(initial[i]), w[i], show(first[i]) + "*"]]),
          ),
          graph.table(
            "第一轮的拷贝来源",
            ["总贡献", "其中来自 a"],
            names.map((v, i) => [v, [show(first[i]), show((first[i] * i) / 2) + "*"]]),
          ),
          proof,
        ],
        proof,
        pitfalls:
          q > 0.75
            ? [[100 * (1 - q) ** 2, "检查大小写。这里要求的是两份 a 的组合，平方前应使用 a 的频率。"]]
            : [[100 * q, "单份 a 的频率还要平方，才是随机结合后 aa 的比例。"]],
      };
    },
  }),

  numeric({
    key: "C17-U05/x-selection-drift",
    title: "有相对优势的拷贝也会丢失吗",
    intro:
      "先用平均贡献求出每次抽到 A 的概率，再想象从这个概率分布中独立取样。只要一次抽不到 A 的概率大于零，整轮都错过 A 就仍有可能。平均频率升高和一次抽样丢失可以同时成立。",
    boundary:
      "课堂模型按理论随机结合比例计算权重，再独立抽取固定数量的拷贝。只问第一轮结束时的丢失概率，不能用它代替最终丢失概率，也不能从一条轨迹判断有无选择。",
    task: "初始只放一份 A，将 aa 的降幅从零改为 5%。接着固定群体大小，改变初始份数，比较两种变化对丢失概率的影响。",
    refs: { slides: [29, 32], zh: [501], en: [572, 574, 575, 576] },
    metric: "首轮 A 丢失的概率",
    axes: [
      range("起始 A 份数", 1, 5, 1, 1, "份"),
      range("二倍体个体数", 10, 100, 10, 20, "只"),
      range("aa 的相对降幅", 0, 10, 1, 5, "%"),
    ],
    formula: "p_s=\\frac{p}{1-s(1-p)^2},\\qquad P(K=0)=(1-p_s)^{2N}",
    solve: ([copies, n, S]) => {
      const k = 2 * n,
        p = copies / k,
        q = 1 - p,
        s = S / 100;
      const mean = 1 - s * q * q,
        ps = p / mean,
        miss = 1 - ps,
        answer = 100 * miss ** k;
      const proof = graph.table(
        "与同样初频的中性情形对照",
        ["单次取 A", "整轮无 A", "至少一份 A"],
        [
          ["中性", [pct(p, 6), pct(q ** k, 2), pct(1 - q ** k, 2)]],
          ["本题", [pct(ps, 6), answer.toFixed(2) + "%*", pct(1 - miss ** k, 2)]],
        ],
      );
      return {
        prompt: `某虚构群体有 ${n} 个二倍体，常染色体位点共有 ${copies} 份 A，其余为 a。纸笔模型先按初频随机结合的理论比例计 AA、Aa、aa，三型相对贡献依次为 1、1、${show(1 - s)}。按贡献加权，正常分离，从所得分布独立抽取 ${k} 份组成下一代。下一代一份 A 都没有的概率是百分之几？${askPercent}`,
        figure: pairs("拷贝数与相对贡献", [
          ["二倍体", n + " 只"],
          ["初始 A", copies + " 份"],
          ["AA 与 Aa", 1],
          ["aa", show(1 - s)],
          ["抽取", k + " 份"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先算单次抽中 A 的概率。整轮没有 A 要求每一次都抽到 a。",
        guide: [
          amount(
            "最初有多少份 a？",
            k - copies,
            "份",
            [0, 1],
            "每个个体有两份拷贝。",
            `一共 ${k} 份，扣除 ${copies} 份 A，还剩 ${k - copies} 份 a。`,
          ),
          decide(
            "若只改变最后一项相对贡献，应按哪一组的比例计算扣减量？",
            ["所有含 a 的个体", "仅 aa"],
            1,
            [2, 3],
            "逐组与基准 1 比较。",
            `Aa 与 AA 同为 1，最后一项对应 aa，系数为 ${show(1 - s)}。${S === 0 ? "本题扣去的量为零。" : ""}`,
          ),
        ],
        steps: [
          `初频 p = ${copies}/${k}，q = ${k - copies}/${k}。随机结合时，aa 占 q²，约为 ${pct(q * q)}。`,
          `aa 的相对降幅为 ${S}%，总相对贡献为 1−${S}% × q²，约为 ${show(mean, 7)}。含 A 的两型权重均为 1，A 的加权份额是 p²+pq=p。故每次抽中 A 的概率为 p 除以总贡献，约为 ${pct(ps, 6)}。`,
          `一次没抽到 A 的概率约为 ${pct(miss, 6)}。${k} 次独立抽取都没抽到，要用未舍入概率连乘 ${k} 次，结果为 ${answer.toFixed(2)}%。${S ? "单次抽中 A 的机会虽有上升，整轮丢失的概率仍大于零。" : "三型贡献相同，这是中性抽样的基准。"}`,
        ],
        stepFigures: [
          graph.parts(
            "起始拷贝",
            "份",
            [
              ["A", copies],
              ["a", k - copies],
            ],
            [1],
          ),
          graph.table(
            "单次抽取的分子和分母",
            ["合子比例", "加权后", "贡献给 A"],
            [
              ["AA", [pct(p * p), show(p * p, 7), show(p * p, 7)]],
              ["Aa", [pct(2 * p * q), show(2 * p * q, 7), show(p * q, 7)]],
              ["aa", [pct(q * q), show((1 - s) * q * q, 7), 0]],
              ["合计", ["100%", show(mean, 7) + "*", show(p, 7) + "*"]],
            ],
          ),
          graph.path(
            "独立抽取的乘法",
            [
              ["一次无 A", pct(miss, 6)],
              ["抽取次数", k],
              ["整轮无 A", answer.toFixed(2) + "%"],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: [[100 * miss ** n, "核对抽取次数。每个二倍体有两份拷贝，指数应取个体数的两倍。"]],
      };
    },
  }),

  numeric({
    key: "C17-U06/x-molecular-clock",
    title: "分子钟的速率算一支还是两支",
    intro:
      "两条谱系从同一祖先分开后，双方都可能积累差异。比较同一时刻的两个末端时，先弄清题目给的是每一支的速率，还是两支合计的速率，再由累积的差异估计分开时间。",
    boundary:
      "只用虚构标记的期望差异数。假定两支速率相同且恒定，无重复和回复变化，时间指这两条标记谱系分开至今的时长。实际观察有随机波动，标记的共祖时间也未必等于群体分化时间。",
    task: "保持差异数、标记数和速率数值相同，只改变速率的口径。再将可比标记数翻倍，观察推算的时长。",
    refs: { slides: [35, 37, 38], zh: [481, 482, 484], guide: [269, 274, 275] },
    metric: "两条谱系分开的时间",
    axes: [
      range("期望差异数", 2, 12, 2, 12, "个"),
      range("可比标记数", 500, 1500, 250, 500, "个"),
      range("每千标记每百万年", 1, 6, 1, 2, "次"),
      choose("速率口径", ["单支", "两支合计"]),
    ],
    formula: "T=\\frac{1000D}{Lkr},\\qquad k=2\\ (r=r_1),\\quad k=1\\ (r=r_1+r_2)",
    solve: ([D, L, r, both]) => {
      const k = both ? 1 : 2,
        rate = (L * r) / 1000,
        combined = k * rate,
        answer = D / combined;
      const label = both ? "两支合计" : "每一支";
      const proof = graph.table(
        "按未舍入时间反推差异数",
        ["每百万年", "累计差异"],
        [
          ["甲支", [show(combined / 2), D / 2]],
          ["乙支", [show(combined / 2), D / 2]],
          ["合计", [show(combined), D + "*"]],
        ],
      );
      return {
        prompt: `两条谱系从同一祖先分开，速率相等且恒定，每次变化都贡献一个新的差异。同一时刻比较两支末端的 ${L} 个可比标记，期望有 ${D} 个差异。已知${label}每千个标记每百万年平均变化 ${r} 次。从分开到比较时经过了多少百万年？以百万年为单位保留两位小数。`,
        figure: pairs("比较范围和速率", [
          ["可比标记", L + " 个"],
          ["期望差异", D + " 个"],
          ["每千个每百万年", r + " 次"],
          ["速率口径", label],
        ]),
        answer,
        unit: "百万年",
        tolerance: tol(2),
        hint: "先把速率的分母从一千个标记改为本题的标记数，再检查两支是否已经合并。",
        guide: [
          amount(
            "按题给口径，全部可比标记每百万年平均变化多少次？",
            rate,
            "次",
            [0, 2],
            "标记数除以一千，乘题给速率。",
            `${L} ÷ 1000 × ${r} = ${rate} 次。`,
            2,
          ),
          decide(
            "将上一步换成两支合计，还要乘几？",
            ["乘 1", "乘 2"],
            both ? 0 : 1,
            [3],
            "从共同祖先到比较时刻有两条等长的分支。",
            both ? "两支已合并，不再翻倍。" : "目前只算了一支，两支贡献相同，还需乘 2。",
          ),
        ],
        steps: [
          `速率按每千个标记给出。换到 ${L} 个标记，${label}每百万年的变化数为 ${L}/1000 × ${r} = ${rate}。`,
          `${both ? "给定的是两支合计速率，每支分到一半。" : "每支都经历相同的时间，两支的变化数相加。"}两支合计每百万年产生 ${rate} × ${k} = ${combined} 个期望差异。`,
          `用期望差异数除以两支合计速率，时长为 ${D} ÷ ${combined}，约为 ${answer.toFixed(2)} 百万年。用未舍入时长回代，两支各贡献 ${D / 2} 个差异。`,
        ],
        stepFigures: [
          graph.pairs(
            "按同一口径每百万年的变化数",
            [
              ["1000 个标记", r],
              ["本题标记", rate],
            ],
            [1],
          ),
          graph.tree("每百万年的两支贡献", "共同祖先", [
            ["甲支", show(combined / 2) + " 次", "甲端"],
            ["乙支", show(combined / 2) + " 次", "乙端"],
          ]),
          graph.path(
            "用累计量反求时间",
            [
              ["差异数", D],
              ["每百万年合计", combined],
              ["时长（百万年）", answer.toFixed(2)],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: [
          [
            both ? answer / 2 : answer * 2,
            both
              ? "给定速率已包括两支，再乘 2 会把时长减半。"
              : "只用单支速率会把时间算成两倍。两个末端都积累了差异。",
          ],
        ],
      };
    },
  }),

  reason({
    key: "C17-U07/x-isolation-units",
    title: "隔离证据中的两个比例能相乘吗",
    intro:
      "从相遇到形成合子，再到发育为成体，前一阶段的结果要能接作后一阶段的分母。统计多少对类群曾经出现合子，只说明这种现象的分布范围。它没有告诉我们每对类群相遇了多少次。",
    boundary:
      "只还原同一批记录的实际比例。假定每次相遇至多对应一个合子。另一批的比例即使很接近，也不能当成本批的实数。成体是否可育、是否有后续基因交流还需要其他证据。",
    task: "把第一份记录从相遇次数换成类群对数，再换第二份记录的来源。找出要算出本批相遇到成体的比例，缺的是哪一项。",
    refs: { slides: [41, 42, 43, 44, 45], zh: [504, 505, 506, 507] },
    axes: [
      choose("首份记录的单位", ["相遇次数", "类群对数"]),
      choose("发育记录", ["同批合子", "另批合子"]),
      range("首份记录中有合子", 20, 80, 10, 50, "%"),
      range("合子中发育为成体", 10, 90, 10, 20, "%"),
    ],
    solve: ([groups, foreign, A, B]) => {
      const direct = !groups && !foreign;
      const unit = groups ? "类群" : "相遇",
        base = groups ? "100 对" : "100 次",
        batch = foreign ? "另批" : "本批";
      const first = groups
        ? `本批记录了 100 对类群，其中 ${A} 对曾形成合子，没有记录各对相遇次数和合子数`
        : `本批记录了 100 次相遇，其中 ${A} 次各形成一个合子，其余没有形成合子`;
      const explain = groups
        ? `${A}% 表示出现过合子的类群对占比，一对类群可能相遇很多次。`
        : `每次相遇至多对应一个合子，${A} 次形成合子就是 ${A} 个合子。`;
      const why = groups
        ? `缺少逐次相遇的统计。${foreign ? "发育记录还来自另一批合子。" : "即使发育记录来自本批，第一项的分母仍是类群对。"}`
        : foreign
          ? "已知本批合子数，但发育比例来自另一批，缺少本批的成年比例。"
          : `两份记录接在同一批 ${A} 个合子上，能从相遇追到成体。`;
      const outcome = direct
        ? `100 次相遇中有 ${A} × ${B}% = ${(A * B) / 100} 次最终有成体，所求比例为 ${(A * B) / 100}%。`
        : `不能确定本批的实际比例。${why}`;
      const proof = graph.table(
        "按本批相遇逐项核对",
        ["已有记录", "本批所需量"],
        [
          ["起点", [base + unit, groups ? "相遇数未知*" : "100 次相遇"]],
          ["形成合子", [groups ? A + " 对有过" : A + " 个", groups ? "合子数未知*" : A + " 个"]],
          ["合子到成体", [batch + " " + B + "%", foreign ? "本批未知*" : B + "%"]],
          ["相遇到成体", ["—", direct ? (A * B) / 100 + "%*" : "无法确定*"]],
        ],
      );
      return {
        prompt: `每次相遇至多对应一个合子。${first}。第二份记录显示，${batch}合子中 ${B}% 发育为成体。这两份记录能否确定本批相遇中最终有成体的实际比例？`,
        figure: graph.table(
          "两份记录的统计口径",
          ["统计对象", "事件", "占比"],
          [
            ["记录一", [base + unit, "出现合子", A + "%"]],
            ["记录二", [batch + "合子", "成为成体", B + "%"]],
          ],
        ),
        check: {
          ask: "这两个比例可以直接相乘来回答本题吗？",
          options: ["可以", "资料不足"],
          answer: direct ? 0 : 1,
          why,
        },
        steps: [
          explain,
          `发育比例 ${B}% 的分母是${batch}合子。${foreign ? "没有给出本批相应记录，不能把另一批的比例移到本批。" : "它说明本批合子中有多大比例能发育为成体。"}`,
          outcome,
        ],
        stepFigures: [
          graph.path(
            "核对统计单位",
            [
              ["起点", base + unit],
              ["有合子", groups ? A + " 对类群" : A + " 次相遇"],
            ],
            [0],
          ),
          graph.tree("发育记录的分母", batch + "合子", [
            ["发育为成体", B + "%", batch],
            ["未到成体", 100 - B + "%", batch],
          ]),
          proof,
        ],
        proof,
        result: outcome,
      };
    },
  }),

  reason({
    key: "C17-U08/x-coalescence",
    title: "跨群共祖时间与严格隔离",
    intro:
      "从两个群体各取一条标记谱系向过去追溯。如果群体分开后完全没有交流，两条谱系要回到分化时刻或更早，才可能找到共同祖先。共祖比群体分化更古老，可以来自祖先群体中已有的差异。",
    boundary:
      "时间越大表示距今越久。把题给区间视为含端点的全部可能时间，两项可独立取值。只检验这条时间约束。相容不能证明从未交流，冲突也不能单独给出交流的方向、比例或确切年代。",
    task: "固定分化时间，将共祖时间从较近移到较远，再扩大时间范围。比较两个区间分离、恰好接触和相交时的判断。",
    refs: { slides: [46, 49, 50, 51, 52], zh: [484, 485], en: [432, 433] },
    axes: [
      range("分化距今", 4, 8, 1, 6, "单位"),
      range("共祖距今", 2, 10, 1, 3, "单位"),
      range("两项各自上下浮动", 0, 1, 1, 1, "单位"),
    ],
    solve: ([split, ancestor, d]) => {
      const earliest = ancestor + d,
        latest = split - d,
        conflict = earliest < latest;
      const interval = (v: number) => (d ? `${v - d}–${v + d}` : String(v));
      const ticks = Array.from({ length: 11 }, (_, i) => i + 1);
      const band = (v: number, radius = d) => ticks.map((t) => (Math.abs(t - v) <= radius ? "●*" : "·"));
      const compare = conflict ? "<" : earliest === latest ? "=" : ">";
      const why = conflict
        ? "即使取最古老的共祖时间，它仍比分化的最近可能时刻晚。"
        : earliest === latest
          ? "两个时间可以取同一端点，恰好满足共祖不晚于分化。"
          : ancestor - d >= split + d
            ? "所有允许的共祖时间都不晚于分化，祖先群体中已有的差异足以解释这种先后。"
            : "可在两个范围中找到共祖不晚于分化的一组时间。只要存在这种可能，就不能排除严格隔离。";
      const conclusion = conflict
        ? "时间证据与分化后严格隔离冲突。"
        : "仅凭这两项时间，不能排除分化后严格隔离。";
      const proof = graph.table(
        "检验最有利于隔离的时间组合",
        ["可取范围", "检验值"],
        [
          ["跨群共祖", [interval(ancestor), earliest + "*"]],
          ["群体分化", [interval(split), latest + "*"]],
          ["共祖 ≥ 分化", [`${earliest} ${compare} ${latest}`, conflict ? "无法满足*" : "可以满足*"]],
        ],
      );
      return {
        prompt: `两个群体的分化距今 ${interval(split)} 个时间单位。一对分别来自两群的标记谱系，其最近共同祖先距今 ${interval(ancestor)} 个相同单位。数值越大越古老，两个时间各自可取给定范围内的任意值，含端点。仅根据时间先后，能否排除分化后完全没有交流的模型？`,
        figure: graph.tracks("同一时间轴，向右更古老", [
          ["距今", ticks.map(String)],
          ["群体分化", band(split)],
          ["跨群共祖", band(ancestor)],
        ]),
        check: {
          ask: "是否所有允许的时间组合都与严格隔离冲突？",
          options: ["都冲突", "仍有相容的组合"],
          answer: conflict ? 0 : 1,
          why,
        },
        steps: [
          "若分化后完全隔离，跨群的两条谱系在分开期间没有机会汇合。回溯到分化时刻或更早才可能共祖，所以共祖距今时间必须大于或等于分化距今时间。",
          `要检查是否存在一组相容的时间，先让共祖尽量古老，取 ${earliest}，再让分化尽量接近现在，取 ${latest}。这是最容易满足不等式的组合。`,
          `比较得 ${earliest} ${compare} ${latest}。${why}${conclusion}`,
        ],
        stepFigures: [
          graph.path(
            "从现在向过去追溯",
            [
              ["现在", "两个群体"],
              ["分化时刻", "回到祖先群体"],
              ["此时或更早", "可能共祖"],
            ],
            [2],
          ),
          graph.tracks("只保留检验用的两个端点", [
            ["距今", ticks.map(String)],
            ["最近分化", band(latest, 0)],
            ["最早共祖", band(earliest, 0)],
          ]),
          proof,
        ],
        proof,
        result: `最古老的共祖为距今 ${earliest}，最近的分化为距今 ${latest}。${conclusion}`,
      };
    },
  }),
];
