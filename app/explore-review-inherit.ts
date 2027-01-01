import { choose, numeric, range, type NumericTopic } from "./explore-kit.ts";
import { pairs, parts as givenParts, tol } from "./variant-kit.ts";
import { bars, parts, path, table } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const percentInput = "填百分号前的数，保留两位小数。";
const pairCount = (n: number) => (n * (n - 1)) / 2;

export const inheritReview: NumericTopic[] = [
  numeric({
    key: "C01-U01/x-same-color-pairs",
    title: "已知两株花色相同，基因型不同的概率有多大",
    intro:
      "紫花可能是 AA 或 Aa，白花只能是 aa。用 N 的下标标明所数的花色或基因型。把不同植株两两配对，再只看同色的对子。两株白花也符合筛选条件。",
    boundary:
      "虚构花册中每株只登记一次。选两株时不放回，交换先后算同一对。只有一株白花时组不成白花对，组内比例无定义。",
    task: "先把白花调到一株，再改成三株。哪些对子新进入了分母？同色而基因型不同的对数变了吗？",
    metric: "同色对子中基因型不同的比例",
    refs: { slides: [17, 18, 19, 20, 21], zh: [19, 25], en: [64] },
    axes: [
      range("紫花 AA", 1, 4, 1, 2, "株"),
      range("紫花 Aa", 1, 4, 1, 3, "株"),
      range("白花 aa", 1, 3, 1, 3, "株"),
    ],
    formula: String.raw`P(\text{基因型不同}\mid\text{同色})=\frac{N_{AA}N_{Aa}}{\binom{N_{\text{紫}}}{2}+\binom{N_{\text{白}}}{2}}`,
    solve: ([pure, het, white]) => {
      const purple = pure + het,
        purplePairs = pairCount(purple),
        whitePairs = pairCount(white);
      const same = purplePairs + whitePairs,
        mixed = pure * het;
      const answer = (100 * mixed) / same;
      const proof = table(
        "按同色的条件重新计数",
        ["同色对数", "基因型不同", "所占比例"],
        [
          ["紫花", [purplePairs, mixed, ((100 * mixed) / purplePairs).toFixed(2) + "%"]],
          ["白花", [whitePairs, 0, whitePairs ? "0%" : "—"]],
          ["合计", [same, mixed, answer.toFixed(2) + "%*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [(100 * mixed) / pairCount(purple + white), "核对分母。紫花与白花混搭的对子不符合已知条件。"],
      ];
      if (whitePairs > 0)
        pitfalls.push([
          (100 * mixed) / purplePairs,
          "同色还包括两株都是白花的情形，即使这样的对子不会进入分子。",
        ]);
      return {
        prompt: `虚构花册有 AA ${pure} 株、Aa ${het} 株、aa ${white} 株。AA 和 Aa 开紫花，aa 开白花。从全册等概率抽取两株不同植株，不计顺序。已知两株花色相同，基因型不同的概率是百分之几？${percentInput}`,
        figure: givenParts("按基因型登记的花册", "株", [
          ["紫 AA", pure],
          ["紫 Aa", het],
          ["白 aa", white],
        ]),
        answer,
        unit: "%",
        tolerance: tol(),
        hint: "先按花色数可以保留的对子，再看其中哪些对子含两种基因型。",
        guide: [
          amount(
            "只从紫花中任选两株，一共能组成多少对？",
            purplePairs,
            "对",
            [0, 1],
            "先后选两株会把同一对算两遍。",
            `共有 ${purple} 株紫花，去掉重复次序得到 ${purple} × ${purple - 1} ÷ 2 ＝ ${purplePairs} 对。`,
          ),
          amount(
            "同色对子中，恰好一株 AA、另一株 Aa 的有多少对？",
            mixed,
            "对",
            [0, 1],
            "从两种基因型里各取一株，想想还有没有次序重复。",
            `每株 AA 可与每株 Aa 配成一对，得到 ${pure} × ${het} ＝ ${mixed} 对。两边的身份已分开，无须再除以二。`,
          ),
        ],
        steps: [
          `紫花共 ${purple} 株，可配 ${purple} × ${purple - 1} ÷ 2 ＝ ${purplePairs} 对。白花 ${white} 株可配 ${whitePairs} 对。同色合计 ${same} 对。`,
          `白花都为 aa。紫花中只有 AA 与 Aa 搭配时基因型不同，共 ${pure} × ${het} ＝ ${mixed} 对。`,
          `只在同色的 ${same} 对里计算，所求比例为 ${mixed}/${same}，约占 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          table(
            "每种花色内部选两株",
            ["株数", "无序对数"],
            [
              ["紫花", [purple, purplePairs + "*"]],
              ["白花", [white, whitePairs + "*"]],
              ["两色合计", [purple + white, same + "*"]],
            ],
          ),
          parts(
            "同色对子中的四种搭配",
            "对",
            [
              ["两个 AA", pairCount(pure)],
              ["AA 与 Aa", mixed],
              ["两个 Aa", pairCount(het)],
              ["两个 aa", whitePairs],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C01-U04/x-stage-fractions",
    title: "两段通过率相差多少个百分点",
    intro:
      "把前体、中间物和终产物画成三个格子 P、I、Z。终点的筹码曾经过中间格。数第二段的起点时，还要把已经走到终点的筹码算回来。",
    boundary:
      "只读一张假设的纸面记录。筹码逐格前进，途中可停下，无分支、返回、增减或其他来源。通过率是份额，不能由此推算真实反应速率或确定基因变化。",
    task: "让 P 留下 50 枚，把 Z 从 20 枚增加到 30 枚。两段通过率何时相等，差值又在何时变成负数？",
    metric: "第一段减第二段的通过率差",
    refs: { slides: [54, 55, 56], zh: [115], en: [306] },
    axes: [range("最后留在 P", 10, 50, 5, 40, "枚"), range("最后到达 Z", 5, 50, 5, 25, "枚")],
    formula: String.raw`r_1=\frac{I+Z}{P+I+Z},\qquad r_2=\frac{Z}{I+Z}`,
    solve: ([p, z]) => {
      const reached = 100 - p,
        i = reached - z;
      const second = (100 * z) / reached;
      const answer = (reached ** 2 - 100 * z) / reached;
      const compare = answer > 0 ? "第一段较高" : answer < 0 ? "第二段较高" : "两段相同";
      const proof = table(
        "各段通过率和两者之差",
        ["到达起点", "通过", "结果"],
        [
          ["P → I", [100, reached, reached + "%"]],
          ["I → Z", [reached, z, second.toFixed(2) + "%"]],
          ["差（百分点）", ["—", "—", answer.toFixed(2) + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [reached - z, "核对第二段的分母。只有到过 I 的筹码才有机会进入 Z。"],
      ];
      if (answer !== 0 && -answer !== reached - z)
        pitfalls.push([-answer, "检查相减方向。题目把第一段放在前面，差值可以为负。"]);
      return {
        prompt: `纸面模型中，100 枚筹码都从 P 出发，只能沿 P → I → Z 前进，可在任一格停下，没有增减。最后 P 有 ${p} 枚，Z 有 ${z} 枚。每段通过率是通过该段的枚数占曾到达该段起点枚数的比例。第一段通过率减去第二段，差多少个百分点？保留两位小数，可填负数。`,
        figure: pairs("两段单向移动的记录", [
          ["起初 P", "100 枚"],
          ["最后 P", p + " 枚"],
          ["最后 Z", z + " 枚"],
        ]),
        answer,
        unit: "个百分点",
        tolerance: tol(),
        hint: "终点的筹码也经过了中间格。先还原到过 I 的总数，再分别为两段选择分母。",
        guide: [
          amount(
            "最后停在 I 的筹码有多少枚？",
            i,
            "枚",
            [0, 1, 2],
            "最后三格的筹码合计应与起点总数相同。",
            `100 − ${p} − ${z} ＝ ${i} 枚。这是停在 I 的数量。`,
          ),
          decide(
            "计算第二段通过率时，用哪一批筹码作分母？",
            ["最后仍在 I 的", "最后在 I 或 Z 的"],
            1,
            [0, 1, 2],
            "想想已经离开 I 的筹码是否也到过这一格。",
            `留在 I 的 ${i} 枚和到达 Z 的 ${z} 枚都经过 I，合计 ${reached} 枚。`,
          ),
        ],
        steps: [
          `三格合计 100 枚，停在 I 的有 100 − ${p} − ${z} ＝ ${i} 枚。经过第一段的共有 ${i} ＋ ${z} ＝ ${reached} 枚。`,
          `第一段通过率为 ${reached}/100 ＝ ${reached}%。第二段以 ${reached} 枚为分母，通过率为 ${z}/${reached}，约为 ${second.toFixed(2)}%。`,
          `用未舍入的比例相减，(${reached}/100 − ${z}/${reached}) × 100 ≈ ${answer.toFixed(2)} 个百分点。${compare}。`,
        ],
        stepFigures: [
          parts(
            "终点快照，后两格都经过第一段",
            "枚",
            [
              ["P", p],
              ["I", i],
              ["Z", z],
            ],
            [1, 2],
          ),
          table(
            "通过数除以曾到达起点的枚数",
            ["通过", "分母", "比例"],
            [
              ["第一段", [reached, "100*", reached + "/100"]],
              ["第二段", [z, reached + "*", z + "/" + reached]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C02-U01/x-purple-scores",
    title: "根据花色和总读数反推杂合株数",
    intro:
      "如果一份 A 就足以显紫，AA 和 Aa 的花色相同，色素读数却可以不同。先把紫花都按 AA 计算，再用这个总分减去全册实际总分 S，看相差多少分。",
    boundary:
      "虚构的同环境记录。每种基因型的单株读数固定且无误差，可以直接相加。实际读数若有重叠或环境差异，不能这样唯一还原。",
    task: "固定白花株数，每次把总读数增加 4 分。留意紫花总数是否变化，以及能传出 a 的紫花少了几株。",
    metric: "紫花中的杂合株数",
    refs: { slides: [5, 6, 7, 9, 10], zh: [25, 26], en: [91] },
    axes: [range("白花株数", 0, 6, 2, 4, "株"), range("全册总读数", 120, 140, 4, 132, "分")],
    formula: String.raw`N_{Aa}=\frac{10N_{\text{紫}}-S}{10-6}`,
    solve: ([white, total]) => {
      const purple = 20 - white,
        baseline = 10 * purple,
        shortfall = baseline - total;
      const answer = shortfall / 4,
        pure = purple - answer;
      const proof = table(
        "按三种基因型核对总分",
        ["株数", "每株分数", "合计分数"],
        [
          ["AA", [pure, 10, 10 * pure]],
          ["Aa", [answer + "*", 6, 6 * answer]],
          ["aa", [white, 0, 0]],
          ["合计", [20, "—", total + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (white) pitfalls.push([answer + white, "小写 a 在白花里也有，但题目只数能传出 a 的紫花。"]);
      if (pure !== answer && pure !== answer + white)
        pitfalls.push([pure, "核对要数的是哪一类紫花。两份都是 A 的植株不能传出 a。"]);
      return {
        prompt: `虚构花册中有 20 株同环境的二倍体植物，AA、Aa 开紫花，aa 开白花，每株色素读数依次固定为 10、6、0 分。已知白花 ${white} 株，全部植株合计 ${total} 分。无新突变且正常分离。紫花中有多少株能传出 a？填整数。`,
        figure: pairs("同一位点的花色和色素读数", [
          ["全册", "20 株"],
          ["白花 aa", white + " 株，0 分/株"],
          ["紫花 AA", "10 分/株"],
          ["紫花 Aa", "6 分/株"],
          ["读数合计", total + " 分"],
        ]),
        answer,
        unit: "株",
        tolerance: 0,
        hint: "从能传出 a 的紫花入手。先假定所有紫花都有两份 A，再看个体读数的差怎样累积到总分。",
        guide: [
          amount(
            "若所有紫花都是 AA，按现在的花色记录，全册应有多少分？",
            baseline,
            "分",
            [0, 1, 2],
            "把白花从株数中扣除，白花的读数也要按题设处理。",
            `紫花有 20 − ${white} ＝ ${purple} 株。若都是 AA，总分应为 ${purple} × 10 ＝ ${baseline} 分。`,
          ),
          amount(
            "全按 AA 计算的紫花总分比记录多出多少分？",
            shortfall,
            "分",
            [2, 3, 4],
            "白花读数为零，可以直接把刚才的基准与全册总分比较。",
            `基准与记录相差 ${baseline} − ${total} ＝ ${shortfall} 分。下一步看一株 Aa 能解释其中多少分。`,
          ),
        ],
        steps: [
          `白花贡献 0 分。余下 20 − ${white} ＝ ${purple} 株都是紫花，若都是 AA，合计应为 ${baseline} 分。`,
          `这个基准与记录相差 ${baseline} − ${total} ＝ ${shortfall} 分。每有一株 Aa，读数就比按 AA 算少 10 − 6 ＝ 4 分。`,
          `紫花里只有 Aa 能传出 a。共有 ${shortfall} ÷ 4 ＝ ${answer} 株 Aa，另有 ${pure} 株 AA。核对总分，${pure} × 10 ＋ ${answer} × 6 ＝ ${total}。`,
        ],
        stepFigures: [
          path(
            "用同一花色的纯合型作基准",
            [
              ["紫花", purple + " 株"],
              ["每株按 AA", "10 分"],
              ["基准", baseline + " 分"],
            ],
            [2],
          ),
          bars(
            "紫花都按 AA 计算会多算多少",
            "分",
            [
              ["基准", baseline],
              ["记录", total],
              ["差额", shortfall],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C02-U08/x-survival-register",
    title: "怎样从登记比反推隐性个体的存活率",
    intro:
      "有的个体在计数前没有存活，有的存活了却没有登记。两次筛选都能改变分离比。先由显性组的记录还原隐性组的登记份数，再把漏记的存活者算回来。",
    boundary:
      "只用假设的精确理论比例。把合子折算成 800 份，允许出现非整数份。D 和 R 分别代表显性和隐性，s 是存活率，q 是存活者的登记率，k 是登记时显性与隐性之比。没有独立的登记率资料时，通常只能确定存活率与登记率的乘积。",
    task: "让登记表显示 3∶1，显性存活率为 60%。把隐性登记率从 100% 改为 60%，检查两类的存活率是否还相同。",
    metric: "隐性合子的存活率",
    refs: { slides: [121, 123, 125], zh: [27, 42, 43], en: [70] },
    axes: [
      range("显性存活率", 40, 60, 10, 60, "%"),
      choose("存活隐性的登记率", ["60%", "75%", "100%"], 1),
      range("登记时显性∶隐性", 3, 6, 1, 3, "∶1"),
    ],
    formula: String.raw`k=\frac{3s_D}{s_R q_R},\qquad s_R=\frac{3s_D}{kq_R}`,
    solve: ([survival, index, k]) => {
      const registered = [60, 75, 100][index];
      const dom = 6 * survival,
        rec = dom / k;
      const joint = (100 * rec) / 200;
      const answer = (100 * joint) / registered;
      const proof = table(
        "从合子到登记，三列都是百分数",
        ["存活", "存活后登记", "最终登记"],
        [
          ["显性", [survival, 100, survival]],
          ["隐性", [answer.toFixed(2) + "*", registered, joint]],
        ],
      );
      const pitfalls: [number, string][] = [
        [100 / (k + 1), "这是登记表里隐性占全表的比例。要追问的是起初的隐性合子中有多少存活。"],
      ];
      if (registered < 100)
        pitfalls.push([joint, "这一步已经同时扣掉未存活和漏记的部分。还要还原存活但未登记的隐性份额。"]);
      return {
        prompt: `模拟 Aa 自交，A 完全显性。按精确理论权重，合子中显性与隐性为 3∶1。显性存活率 ${survival}%，存活者全部登记。存活的隐性个体中有 ${registered}% 被登记。最后登记的显性与隐性为 ${k}∶1，无误分类。隐性合子的存活率是百分之几？${percentInput}`,
        figure: pairs("两个阶段的理论记录", [
          ["合子显∶隐", "3∶1"],
          ["显性存活", survival + "%"],
          ["存活显性登记", "100%"],
          ["存活隐性登记", registered + "%"],
          ["登记显∶隐", k + "∶1"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(),
        hint: "把起初的合子折成四份，沿显性这一支往后算。再用登记比回到隐性这一支，区分存活和登记。",
        guide: [
          amount(
            "把合子按 800 份计，显性最终登记了多少份？",
            dom,
            "份",
            [0, 1, 2],
            "先分出起初的显性合子，再把两道筛选依次算进去。",
            `起初显性有 800 × 3/4 ＝ 600 份。存活的全部登记，登记 ${dom} 份。`,
          ),
          amount(
            "沿用这 800 份的尺度，隐性最终登记了多少份？",
            rec,
            "份",
            [4],
            "用刚才的显性登记份数和末次显隐比反推。",
            `每 ${k} 份显性对应一份隐性，登记的隐性为 ${dom} ÷ ${k} ＝ ${rec} 份。`,
          ),
        ],
        steps: [
          `合子按 800 份计算，显性 600 份、隐性 200 份。显性最终登记 600 × ${survival}% ＝ ${dom} 份。`,
          `登记表中显性与隐性是 ${k}∶1，隐性登记 ${dom} ÷ ${k} ＝ ${rec} 份。相对于起初的 200 份，最终登记率为 ${rec}/200 ＝ ${joint}%。`,
          `隐性最终登记率等于存活率乘存活后的登记率。反推存活率为 ${joint}% ÷ ${registered}% ≈ ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          table(
            "按 800 份合子追踪显性",
            ["起初", "存活", "登记"],
            [
              ["显性", [600, dom, dom + "*"]],
              ["隐性", [200, "?", "?"]],
            ],
          ),
          table(
            "用登记比例还原隐性份额",
            ["登记比", "登记份数", "起初份数"],
            [
              ["显性", [k, dom, 600]],
              ["隐性", [1, rec + "*", 200]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C03-U02/x-coat-ceiling",
    title: "只看兔毛色，一种等位基因最多能占多少",
    intro:
      "在严格的显性顺序下，排在前面的版本可以遮住排在后面的版本。N 只兔共贡献 2N 份拷贝。哪些毛色能藏一份目标版本，哪些能带两份？",
    boundary:
      "只用虚构兔群和题给的单个位点模型。每只兔有两份拷贝，各种配对均可行，不假定群体平衡。求的是与记录相容的上限，实际频率未必达到它。",
    task: "固定四种毛色的只数，切换要追踪的版本。先找出必定没有这个版本的毛色，再看哪一组能藏一份。",
    metric: "所选版本的最高频率",
    refs: { slides: [24, 25, 41, 42], zh: [80, 81], en: [86, 87] },
    axes: [
      range("青紫蓝兔", 1, 9, 2, 5, "只"),
      range("喜马拉雅兔", 1, 6, 1, 3, "只"),
      choose("追踪的版本", ["青紫蓝", "喜马拉雅"], 1),
    ],
    formula: String.raw`p_{\max}=\frac{N_{\text{排在前面}}+2N_{\text{同色}}}{2N}`,
    solve: ([blue, himalayan, index]) => {
      const target = index ? "喜马拉雅" : "青紫蓝";
      const n = 15 + blue + himalayan;
      const above = index ? 5 + blue : 5,
        same = index ? himalayan : blue,
        below = n - above - same;
      const copies = above + 2 * same;
      const answer = (100 * copies) / (2 * n);
      const proof = table(
        `${target}最多占 ${copies}/${2 * n}，约 ${answer.toFixed(2)}%`,
        ["只数", "每只上限", "共计份数"],
        [
          ["排在前面", [above, 1, above]],
          [target, [same, 2, 2 * same]],
          ["排在后面", [below, 0, 0]],
          ["合计", [n, "—", copies + "*"]],
        ],
      );
      return {
        prompt: `虚构兔群有野生型 5 只、青紫蓝 ${blue} 只、喜马拉雅 ${himalayan} 只、白化 10 只。每只兔在同一常染色体位点有两份拷贝。四个版本按上述次序排列，任意两种搭配都由排在前面的版本决定毛色，纯合也都可行。不作群体平衡假设。全部拷贝中，${target}版本的最高频率是百分之几？${percentInput}`,
        figure: pairs("毛色按显性顺序排列", [
          ["野生型", "5 只"],
          ["青紫蓝", blue + " 只"],
          ["喜马拉雅", himalayan + " 只"],
          ["白化", "10 只"],
          ["追踪版本", target],
        ]),
        answer,
        unit: "%",
        tolerance: tol(),
        hint: "按目标版本在显性顺序中的位置分三组。逐组试想多放一份会不会改变原有毛色。",
        guide: [
          amount(
            `毛色排在${target}之前的兔共有多少只？`,
            above,
            "只",
            [0, 1, 2, 4],
            "找出能遮住目标版本的毛色，再合计这些兔的只数。",
            `${index ? "野生型和青紫蓝" : "只有野生型"}排在${target}之前，共 ${above} 只。`,
          ),
          decide(
            `毛色排在${target}之后的兔，能带一份${target}版本而不改变毛色吗？`,
            ["不能", "可以"],
            0,
            [1, 2, 3, 4],
            "把目标版本和一个排在后面的版本放在一起，哪一个会表现？",
            `${target}会遮住排在后面的版本。这 ${below} 只兔只要有一份${target}，就不会呈现原记录的毛色。`,
          ),
        ],
        steps: [
          `一共 5 ＋ ${blue} ＋ ${himalayan} ＋ 10 ＝ ${n} 只兔，分母为 ${2 * n} 份。按显性顺序分开，排在${target}前面的有 ${above} 只，同色 ${same} 只，后面 ${below} 只。`,
          `排在前面的 ${above} 只各保留一份自身毛色的版本，另一份都可以是${target}。同色的 ${same} 只可以全为纯合。排在后面的兔不能带这个版本。`,
          `这种搭配不改变任何一只的毛色，所以能达到这个上限。最多有 ${above} ＋ 2 × ${same} ＝ ${copies} 份，最高频率为 ${copies}/${2 * n}，约 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          parts(
            "相对于目标毛色的位置",
            "只",
            [
              ["排在前面", above],
              ["与目标同色", same],
              ["排在后面", below],
            ],
            [1],
          ),
          table(
            `每只兔最多带几份${target}版本`,
            ["第一份", "第二份", "目标份数"],
            [
              [`前面 ${above} 只`, ["原色", target, "1*"]],
              [`同色 ${same} 只`, [target, target, "2*"]],
              [`后面 ${below} 只`, ["原色", "原色", "0*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [(100 * same) / n, "只按目标毛色统计会漏掉被其他毛色遮住的那一份。"],
          [(100 * copies) / n, "核对频率的分母。每只兔在这个位点贡献两份拷贝。"],
        ],
      };
    },
  }),

  numeric({
    key: "C03-U05/x-new-spots",
    title: "早期无斑的个体中，有多大比例后来出现斑纹",
    intro:
      "同一组动物在两个年龄的外显率可以相同，有斑的却未必是同一批。用 A 表示早期有斑，B 表示后期有斑，N 是总只数。要看早期无斑者后来怎样，先把两次都有斑的编号从后期名单中剔除。",
    boundary:
      "虚构动物的两次完整记录按编号配对，基因型均为 Gg，判据不变。允许斑纹出现或消失，不假定两次记录独立。这个条件比例与后期的总体外显率分母不同。",
    task: "把两次的有斑数都调到 40 只。只改变两次都有斑的数量，比较两次外显率和早期无斑者后来有斑的比例。",
    metric: "早期无斑者后来有斑的比例",
    refs: { slides: [104, 105, 106, 107], zh: [73, 74], en: [91, 92, 93] },
    axes: [
      range("早期有斑", 30, 60, 5, 40, "只"),
      range("后期有斑", 30, 50, 5, 40, "只"),
      range("两次都有斑", 10, 30, 5, 20, "只"),
    ],
    formula: String.raw`P(B\mid \bar A)=\frac{n(B)-n(A\cap B)}{N-n(A)}`,
    solve: ([early, late, both]) => {
      const newSpots = late - both,
        vanished = early - both;
      const base = 100 - early,
        neither = base - newSpots;
      const answer = (100 * newSpots) / base;
      const proof = table(
        `早期无斑者中约 ${answer.toFixed(2)}% 后来有斑`,
        ["后期有斑", "后期无斑", "合计"],
        [
          ["早期有斑", [both, vanished, early]],
          ["早期无斑", [newSpots + "*", neither, base + "*"]],
          ["合计", [late, 100 - late, 100]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (newSpots > 0)
        pitfalls.push([newSpots, "这是新出现斑纹的个体占全部 100 只的百分比。题目还限定了起初无斑。"]);
      if (late !== answer) pitfalls.push([late, "这是后期全组的外显率。两次都有斑的个体不属于早期无斑组。"]);
      return {
        prompt: `虚构的 100 只 Gg 动物都按同一判据记录两次，按编号一一对应，斑纹可以出现或消失。早期有斑 ${early} 只，后期有斑 ${late} 只，两次都有斑 ${both} 只。早期无斑的个体中，后期有斑的占百分之几？${percentInput}`,
        figure: pairs("同一批个体的两次记录", [
          ["全组", "100 只"],
          ["早期有斑", early + " 只"],
          ["后期有斑", late + " 只"],
          ["两次都有斑", both + " 只"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(),
        hint: "先按早期有无斑纹分组。后期有斑者中，哪些原本就有斑，哪些来自早期无斑组？",
        guide: [
          amount(
            "早期无斑组有多少只？",
            base,
            "只",
            [0, 1],
            "只看第一次记录，把当时的有斑者排除。",
            `早期无斑的有 100 − ${early} ＝ ${base} 只。不论后期怎样，这一组的成员已经确定。`,
          ),
          amount(
            "早期有斑而后期无斑的有多少只？",
            vanished,
            "只",
            [1, 3],
            "把早期有斑的编号与两次都有斑的编号对照。",
            `早期有斑者中，${both} 只后期仍有斑，另有 ${early} − ${both} ＝ ${vanished} 只后期无斑。两次有斑总数的净变化会受它们影响。`,
          ),
        ],
        steps: [
          `早期有斑 ${early} 只，无斑 100 − ${early} ＝ ${base} 只。按题意，只跟踪后面这 ${base} 只。`,
          `后期有斑者中，${both} 只两次都有斑，所以从无斑变为有斑的有 ${late} − ${both} ＝ ${newSpots} 只。反方向有 ${early} − ${both} ＝ ${vanished} 只。`,
          `早期无斑组中，${newSpots} 只后来有斑，${neither} 只仍无斑。所求比例为 ${newSpots}/${base}，约占 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          parts(
            "按第一次记录选分母",
            "只",
            [
              ["早期有斑", early],
              ["早期无斑", base],
            ],
            [1],
          ),
          table(
            "区分这两次名单的不同部分",
            ["两次都有", "只在该次有", "合计"],
            [
              ["早期", [both, vanished, early]],
              ["后期", [both, newSpots + "*", late]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C01-U03/x-phase-records",
    title: "先辨认双亲传来的组合，再求重组率",
    intro:
      "双杂合体的两条同源染色体分别带着双亲传来的组合，这就是相位。先沿来源找出亲本型，再给四类配子归组。样本中，一种重组型的次数可能超过一种亲本型。",
    boundary:
      "切换模拟档案时，双亲来源和部分计数一起变化，不能用差值推断相位改变了重组率。设真实重组率为 r，0 ≤ r ≤ 1/2。在正常分离、互惠类型等概率的模型中，两个亲本型各占 (1−r)/2，两个重组型各占 r/2。实测次数可以不等。",
    task: "把 AB 调到 10 份、aB 调到 14 份。对照两份档案，aB 在哪一份里比某个亲本型还多，却仍应计入重组型？",
    metric: "观察重组率",
    refs: { slides: [43, 45, 48], zh: [66], en: [161] },
    axes: [
      choose("双杂合体的来源", ["AABB × aabb", "AAbb × aaBB"]),
      range("AB 记录", 8, 16, 2, 10, "份"),
      range("aB 记录", 8, 16, 2, 14, "份"),
    ],
    formula: String.raw`\hat r=\frac{N_{\text{重组型一}}+N_{\text{重组型二}}}{N_{\text{全部配子}}}`,
    solve: ([source, upper, lower]) => {
      const donors = source ? ["AAbb", "aaBB"] : ["AABB", "aabb"];
      const parents = donors.join(" × ");
      const names = ["AB", "Ab", "aB", "ab"];
      const counts = [upper, source ? 17 : 8, lower, source ? 7 : 18];
      // 四列顺序固定。每行用一个亲本型和一个重组型，互惠两列的下标和为 3。
      const p = source,
        q = 3 - p,
        u = 1 - p,
        v = 3 - u;
      const original = counts[p] + counts[q],
        recombined = counts[u] + counts[v],
        total = original + recombined;
      const answer = (100 * recombined) / total;
      const proof = bars(
        `重组型占 ${recombined}/${total}，约 ${answer.toFixed(2)}%`,
        "份",
        [
          ["实测亲本型", original],
          ["实测重组型", recombined],
          ["独立时重组期望", total / 2],
        ],
        [1],
      );
      const pitfalls: [number, string][] = [
        [(100 * original) / total, "核对来源。双亲各自传来的完整组合要计入亲本型。"],
        [(100 * recombined) / original, "亲本型只占全表的一部分。求重组率时，分母也要包含重组型。"],
      ];
      const sorted = [...counts].sort((a, b) => a - b);
      const least = sorted[0] + sorted[1];
      if (least < recombined)
        pitfalls.push([
          (100 * least) / total,
          "两类最少的记录中混有亲本型。先从两个纯合亲本找出原有组合，再看各类的次数。",
        ]);
      return {
        prompt: `模拟档案中，双杂合体 AaBb 来自 ${parents}。每份子代记录能直接辨认它的一份配子。各次传递独立，两位点正常分离，AB 与 ab 等概率，Ab 与 aB 等概率，四类的存活和登记机会相同。AB、Ab、aB、ab 依次有 ${counts.join("、")} 份。按双亲来源分类，观察重组率是百分之几？${percentInput}`,
        figure: pairs("双亲来源与四类配子记录", [
          ["双亲", parents],
          ...names.map((name, i): [string, string] => [name, counts[i] + " 份"]),
        ]),
        answer,
        unit: "%",
        tolerance: tol(),
        hint: "从每个纯合亲本的两个位点各读出一个字母，看看哪两种组合已经在来源记录中出现。",
        guide: [
          decide(
            "只看带 A 的两类，哪一种是重组型？",
            ["AB", "Ab"],
            source ? 0 : 1,
            [0, 1, 2],
            "大写 A 来自第一个亲本。它和哪个版本一起传给双杂合体？",
            `第一个亲本给的是 ${names[p]}。另一个带 A 的组合 ${names[u]} 改变了原来的搭配。`,
          ),
          amount(
            "两种重组型合起来有多少份？",
            recombined,
            "份",
            [0, 1, 2, 3, 4],
            "再找出带 a 且改变了搭配的那一类，合计两类实测数。",
            `${names[u]} 和 ${names[v]} 分别有 ${counts[u]} 和 ${counts[v]} 份，合计 ${recombined} 份。互惠类型的理论概率相等，样本中仍要分别计数。`,
          ),
        ],
        steps: [
          `${donors[0]} 传来 ${names[p]}，${donors[1]} 传来 ${names[q]}。这两种亲本型分别有 ${counts[p]} 和 ${counts[q]} 份。其余的 ${names[u]} 和 ${names[v]} 是重组型。`,
          `重组型有 ${counts[u]} ＋ ${counts[v]} ＝ ${recombined} 份，亲本型有 ${counts[p]} ＋ ${counts[q]} ＝ ${original} 份。合计 ${total} 份。`,
          `观察重组率为 ${recombined}/${total}，约 ${answer.toFixed(2)}%。若独立分配，重组型合计概率为 1/2，期望 ${total / 2} 份。实测比它少 ${total / 2 - recombined} 份，单凭这个差值还不能断定连锁。`,
        ],
        stepFigures: [
          table(
            "从双亲追到原有组合",
            ["亲本", "传来", "记录数"],
            [
              ["第一方", [donors[0], names[p] + "*", counts[p]]],
              ["第二方", [donors[1], names[q] + "*", counts[q]]],
            ],
          ),
          table(
            "带 A 与带 a 的各有一种重组型",
            ["亲本型", "重组型"],
            [
              ["带 A", [names[p] + " " + counts[p], names[u] + " " + counts[u] + "*"]],
              ["带 a", [names[q] + " " + counts[q], names[v] + " " + counts[v] + "*"]],
              ["合计（份）", [original, recombined + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C02-U03/x-unequal-families",
    title: "每家粒数不同，预计能认出多少个杂合家系",
    intro:
      "从平滑 F₂ 中随机选一个亲本，选到 Aa 的概率为三分之二。若一个家系的 F₃ 记录里出现皱褶，就能认出这个杂合亲本。同样是 Aa 的后代，每家只记一粒比记八粒更容易漏检。",
    boundary:
      "只判读虚构的自交记录。甲、乙两组的家系数分别记作 N₁、N₂，每家的记录粒数分别记作 m₁、m₂。分组不依赖基因型或子代表现。实际检出的家系数是整数，期望值可以有小数。",
    task: "让两组各有 36 家。先看每家分别记 1 和 7 粒，再改成 3 和 5 粒。平均都记 4 粒，预计检出的家系数一样吗？",
    metric: "预计检出的杂合家系数",
    refs: { slides: [44, 45, 48, 49, 50, 54, 55], zh: [25, 26], en: [64] },
    axes: [
      range("甲组家系数", 12, 60, 12, 36, "家"),
      range("甲组每家", 1, 3, 1, 1, "粒"),
      range("乙组每家", 5, 8, 1, 7, "粒"),
    ],
    formula: String.raw`E=\frac{2}{3}\sum_{i=1}^{2}N_i\left[1-\left(\frac34\right)^{m_i}\right]`,
    solve: ([a, m, n]) => {
      const b = 72 - a,
        carriersA = (a * 2) / 3,
        carriersB = (b * 2) / 3;
      const missA = (3 / 4) ** m,
        missB = (3 / 4) ** n;
      const seenA = carriersA * (1 - missA),
        seenB = carriersB * (1 - missB);
      const answer = seenA + seenB;
      const power = (k: number) => "(3/4)" + "⁰¹²³⁴⁵⁶⁷⁸"[k];
      const proof = table(
        "预计家系数，合计用未舍入值",
        ["平滑亲本", "其中 Aa", "检出 Aa"],
        [
          ["甲", [a, carriersA, seenA.toFixed(3)]],
          ["乙", [b, carriersB, seenB.toFixed(3)]],
          ["合计", [72, carriersA + carriersB, answer.toFixed(2) + "*"]],
        ],
      );
      const average = (a * m + b * n) / 72;
      return {
        prompt: `从模拟的 Aa 自交 F₂ 记录中随机选取 72 个平滑亲本，每个亲本的自交后代记为一家。随机分组，甲组 ${a} 家，每家记 ${m} 粒，乙组 ${b} 家，每家记 ${n} 粒。只有 aa 皱褶。各代正常分离、随机受精、等存活，给定亲本后各粒独立。至少见到一粒皱褶就检出该家亲本为 Aa，每家只计一次。预计共检出多少家？保留两位小数。`,
        figure: pairs("两组平滑 F₂ 亲本的自交记录", [
          ["亲本来源", "平滑 F₂"],
          ["甲组", a + " 家"],
          ["甲每家", m + " 粒"],
          ["乙组", b + " 家"],
          ["乙每家", n + " 粒"],
        ]),
        answer,
        unit: "家",
        tolerance: tol(),
        hint: "先估计每组有多少个 Aa 亲本，再按各组的粒数计算一个 Aa 家系一粒皱褶也没见到的机会。",
        guide: [
          amount(
            "还没看子代记录时，甲组预计有多少个 Aa 亲本？",
            carriersA,
            "个",
            [0, 1],
            "列出 Aa 自交的四个等可能格，去掉不平滑的那格。",
            `平滑的三格中有两格 Aa。甲组预计有 ${a} × 2/3 ＝ ${carriersA} 个 Aa 亲本。`,
          ),
          amount(
            `已知甲组某家亲本为 Aa，该家 ${m} 粒全平滑的概率是百分之几？`,
            100 * missA,
            "%",
            [0, 2],
            "只看已知为 Aa 的家系。求一粒平滑的概率，再利用各粒独立的条件。",
            `Aa 自交时每粒平滑的概率为 3/4。全平滑的概率为 ${power(m)} ＝ ${100 * missA}%，这时该家就会漏检。`,
            [0, 2, 4][m - 1],
          ),
        ],
        steps: [
          `平滑 F₂ 中 AA 和 Aa 的理论比是 1∶2。甲组预计有 ${a} × 2/3 ＝ ${carriersA} 家来自 Aa，乙组预计有 ${b} × 2/3 ＝ ${carriersB} 家。`,
          `AA 家系不会出现皱褶。Aa 自交时，每粒有 3/4 的机会平滑。甲、乙两组的 Aa 家系全平滑的概率分别是 ${power(m)} 和 ${power(n)}，各组的检出概率都等于 1 减去该组的漏检概率。`,
          `分别计算再相加，预计检出 ${carriersA} × [1 − ${power(m)}] ＋ ${carriersB} × [1 − ${power(n)}] ≈ ${answer.toFixed(2)} 家。即使一家有多粒皱褶，也只计一次。`,
        ],
        stepFigures: [
          table(
            "先限定平滑，再按组分出 Aa",
            ["家系数", "预计 AA", "预计 Aa"],
            [
              ["甲", [a, a - carriersA, carriersA + "*"]],
              ["乙", [b, b - carriersB, carriersB + "*"]],
            ],
          ),
          table(
            "已知亲本是 Aa，比较两组",
            ["每家粒数", "全平滑概率", "检出率（约）"],
            [
              ["甲", [m, power(m), ((1 - missA) * 100).toFixed(2) + "%*"]],
              ["乙", [n, power(n), ((1 - missB) * 100).toFixed(2) + "%*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [carriersA + carriersB, "这是杂合家系总数的期望值。记录中一次皱褶都没见到的 Aa 家系不会被检出。"],
          [
            (carriersA + carriersB) * (1 - 0.75 ** average),
            "若用平均粒数算一次漏检率，会抹去家系大小的差异。应把每组的粒数分别放到指数上。",
          ],
          [
            a * (1 - missA) + b * (1 - missB),
            "只对 Aa 家系使用检出概率。平滑亲本中还有 AA，它们的自交后代不会出现皱褶。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C03-U02/x-parent-candidates",
    title: "看过子代记录，双亲还剩多少种搭配",
    intro:
      "甲是 A 型，乙是 B 型。看到 O 型子代就知道两人都能传 i，看到 AB 型却不能断定谁带 i。再看 D 表型，逐个排除解释不了记录的双亲组合。",
    boundary:
      "只读虚构血型卡。A、B 是两种共显性等位基因的简写。只要能产生题给子代，就保留该搭配一次。不同搭配未必等概率，不能把计数直接当作下一次传递的概率。",
    task: "把两位亲本都设成 D 阳性。先看 AB 型 D 阳性的子代，再只改成 O 型，最后再改为 D 阴性。哪一步缩小了哪个位点的候选范围？",
    metric: "相容的双亲基因型搭配数",
    refs: { slides: [27, 28, 29, 30, 31, 33, 34, 35, 36, 37, 39], zh: [81], en: [86] },
    axes: [
      choose("双亲的 D 表型", ["甲阳乙阳", "甲阳乙阴"]),
      choose("已有子代的 ABO 型", ["A", "B", "AB", "O"]),
      choose("已有子代的 D 表型", ["阳性", "阴性"]),
    ],
    formula: String.raw`N=N_{\mathrm{ABO}}\times N_{\mathrm{D}}`,
    solve: ([other, group, negative]) => {
      const child = ["A", "B", "AB", "O"][group];
      const secondD = other ? "阴性" : "阳性",
        childD = negative ? "阴性" : "阳性";
      const fromA = child.includes("A") ? "A" : "i",
        fromB = child.includes("B") ? "B" : "i";
      const left = fromA === "A" ? ["AA", "Ai"] : ["Ai"];
      const right = fromB === "B" ? ["BB", "Bi"] : ["Bi"];
      const abo = left.length * right.length;
      const beforeA = ["DD", "Dd"],
        beforeB = other ? ["dd"] : beforeA;
      const afterA = negative ? ["Dd"] : beforeA;
      const afterB = negative && !other ? ["Dd"] : beforeB;
      const initialD = beforeA.length * beforeB.length;
      const d = afterA.length * afterB.length;
      const answer = abo * d;
      const proof = table(
        `能解释 ${child} 型 D ${childD}记录的搭配数`,
        ["看子代前", "看子代后"],
        [
          ["ABO", [4, abo]],
          ["D", [initialD, d]],
          ["两位点合并", [4 * initialD, answer + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (abo + d !== answer)
        pitfalls.push([abo + d, "每种 ABO 搭配都要再配上一种 D 位点搭配。请核对两个位点的计数应怎样合并。"]);
      if (4 * initialD !== answer)
        pitfalls.push([4 * initialD, "这些搭配只满足亲本表型。还要逐个位点排除无法产生题给子代的搭配。"]);
      return {
        prompt: `虚构血型卡中，甲为 A 型 D 阳性，乙为 B 型 D ${secondD}，已有一名 ${child} 型 D ${childD}的子代。假设 H 前体正常，A、B 共显性且都对 i 显性，ii 为 O 型。DD、Dd 为阳性，dd 为阴性。两个位点独立，正常分离，无新突变。甲乙身份固定，只计双亲基因型，不区分同一基因型的传递路径。能产生这名子代的双亲搭配有多少种？填整数。`,
        figure: pairs("同一家庭的三张虚构记录", [
          ["甲", "A 型，D 阳性"],
          ["乙", `B 型，D ${secondD}`],
          ["子代", `${child} 型，D ${childD}`],
        ]),
        answer,
        unit: "种",
        tolerance: 0,
        hint: "先用子代的 ABO 型追溯双方各传了什么，再用 D 表型分别筛选。保留所有至少有一种传法能解释记录的搭配。",
        guide: [
          decide(
            `结合双亲表型和子代的 ${child} 型记录，甲在 ABO 位点可以是 AA 吗？`,
            ["可以", "不可以"],
            fromA === "A" ? 0 : 1,
            [0, 1, 2],
            "先假设甲是 AA，看看子代必须带什么版本，再和记录核对。",
            fromA === "A"
              ? `${child} 型子代从甲得到 A。AA 和 Ai 都能传 A，所以 AA 仍然可行。`
              : `${child} 型子代没有 A，甲必须传 i。AA 没有 i，不能解释这条记录。`,
          ),
          amount(
            "暂时遮住子代卡，单凭双亲的 D 表型，D 位点有多少种双亲搭配？",
            initialD,
            "种",
            [0, 1],
            "分别列出每人的 D 位点候选，再把双方的候选逐一配对。",
            `甲阳性，有 DD、Dd 两种。乙${secondD}，可为 ${beforeB.join(" 或 ")}。共有 2 × ${beforeB.length} ＝ ${initialD} 种，接下来再看子代的 D 表型。`,
          ),
        ],
        steps: [
          `子代是 ${child} 型，甲必须传 ${fromA}，乙必须传 ${fromB}。甲可为 ${left.join(" 或 ")}，乙可为 ${right.join(" 或 ")}。ABO 位点保留 ${left.length} × ${right.length} ＝ ${abo} 种搭配。`,
          (negative
            ? `子代阴性，必须从双方各得一份 d。甲只能是 Dd，乙只能是 ${afterB[0]}。`
            : `子代阳性，只需一方能传 D。甲的两种候选都能传 D，乙只要符合自身表型即可。`) +
            `D 位点保留 ${afterA.length} × ${afterB.length} ＝ ${d} 种搭配。`,
          `两个位点独立，每一种 ABO 搭配都能配上任一种保留的 D 搭配，共 ${abo} × ${d} ＝ ${answer} 种。即使有多条传递路径，同一对基因型也只算一次。`,
        ],
        stepFigures: [
          table(
            `由 ${child} 型子代追溯 ABO 来源`,
            ["须传", "可行基因型", "种数"],
            [
              ["甲", [fromA, left.join("、") + "*", left.length]],
              ["乙", [fromB, right.join("、") + "*", right.length]],
            ],
          ),
          table(
            `用子代 D ${childD}筛选`,
            ["筛选前", "保留", "种数"],
            [
              ["甲", [beforeA.join("、"), afterA.join("、") + "*", afterA.length]],
              ["乙", [beforeB.join("、"), afterB.join("、") + "*", afterB.length]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C02-U05/x-overlap-cases",
    title: "两项都符合的植株该算几次",
    intro:
      "把紫花植株记在一张名单上，把叶片符合条件的植株记在另一张。两张名单可以有重叠。若只看两张名单的长度，容易把交集多算一次，甚至多算两次。",
    boundary:
      "虚构的双杂合自交记录。两性状独立且分别判读。u、v 是两张名单各自的期望株数，c 是交集的期望株数，N 是按下标所示规则入选的期望株数。实际计数可以波动。",
    task: "先固定总数和叶片条件，切换两种入选规则。找出哪一类植株只在一种规则下入选。再把有斑改成无斑，比较两种规则的差距。",
    metric: "符合所选规则的期望株数",
    refs: { slides: [74, 75, 76, 77, 78, 79, 81], zh: [28], en: [66, 69] },
    axes: [
      choose("叶片条件", ["有斑", "无斑"]),
      choose("入选规则", ["至少一项", "恰好一项"], 1),
      range("子代总数", 48, 160, 16, 96, "株"),
    ],
    formula: String.raw`N_{\ge 1}=u+v-c,\qquad N_{=1}=u+v-2c`,
    solve: ([plain, exact, n]) => {
      const leaf = plain ? "无斑" : "有斑",
        rule = exact ? "恰好一项" : "至少一项";
      const leafSlots = plain ? 1 : 3;
      const purple = (n * 3) / 4,
        matches = (n * leafSlots) / 4;
      const share = n / 16,
        overlapSlots = 3 * leafSlots,
        both = share * overlapSlots;
      const raw = purple + matches,
        atLeast = raw - both,
        exactly = atLeast - both;
      const answer = exact ? exactly : atLeast;
      const proof = table(
        "各类期望株数，两种规则只差交集",
        ["全部", "至少一项", "恰好一项"],
        [
          ["只符合花色", [purple - both, purple - both, purple - both]],
          ["只符合叶片", [matches - both, matches - both, matches - both]],
          ["两项都符合", [both, both + "*", "0*"]],
          ["都不符合", [n - atLeast, 0, 0]],
          ["合计", [n, exact ? atLeast : atLeast + "*", exact ? exactly + "*" : exactly]],
        ],
      );
      const weights = [1, 2, 1];
      return {
        prompt: `假设一株 AaBb 植物自交，A_ 开紫花，aa 开白花，B_ 叶片有斑，bb 无斑。下划线表示另一个等位基因不限。两位点独立分配，正常分离、随机受精且各型等存活。按开紫花和叶片${leaf}这两项条件筛选，符合其中${rule}的植株入选。${n} 株子代中，预计有多少株入选？每株最多计一次，填整数。`,
        figure: pairs("同一批子代的两张名单", [
          ["亲本", "AaBb 自交"],
          ["总数", n + " 株"],
          ["花色", "紫花 A_"],
          ["叶片", plain ? "无斑 bb" : "有斑 B_"],
          ["入选", rule],
        ]),
        answer,
        unit: "株",
        tolerance: 0,
        hint: "先分别算两张名单的长度。同一株同时出现在两张名单里，相加时计了几次，按题意又该计几次？",
        guide: [
          amount(
            "只按叶片条件选，预计有多少株入选？",
            matches,
            "株",
            [0, 1, 3],
            "单看 B 位点，列出自交时的四个等权格。",
            `Bb 自交时，叶片${leaf}的占 ${leafSlots}/4，预计 ${n} × ${leafSlots}/4 ＝ ${matches} 株。`,
          ),
          amount(
            "把两位点的组合分成 16 个等权格，其中两项都符合的有几格？",
            overlapSlots,
            "格",
            [0, 2, 3],
            "在 A 位点的四个等权格中圈出紫花，再看每格能配上 B 位点的几个符合条件的格子。",
            `花色有 3 格符合，叶片有 ${leafSlots} 格符合。独立分配时逐一配对，共 3 × ${leafSlots} ＝ ${overlapSlots} 格。`,
          ),
        ],
        steps: [
          `Aa 自交时紫花占 3/4，Bb 自交时叶片${leaf}的占 ${leafSlots}/4。两张名单分别预计有 ${n} × 3/4 ＝ ${purple} 株和 ${n} × ${leafSlots}/4 ＝ ${matches} 株。`,
          `两位点独立，开紫花且叶片${leaf}的占 3/4 × ${leafSlots}/4 ＝ ${overlapSlots}/16。交集预计有 ${n} × ${overlapSlots}/16 ＝ ${both} 株。`,
          `两张名单相加得到 ${purple} ＋ ${matches} ＝ ${raw}，交集被算了两次。` +
            (exact
              ? `要恰好一项符合，交集必须全部排除，预计入选 ${raw} − 2 × ${both} ＝ ${answer} 株。`
              : `只要至少一项符合就入选，交集应保留一次，预计入选 ${raw} − ${both} ＝ ${answer} 株。`),
        ],
        stepFigures: [
          bars(
            "分别统计的两张名单，可能重叠",
            "株",
            [
              ["紫花", purple],
              [leaf, matches],
            ],
            [1],
          ),
          table(
            `各基因型的期望株数，标出紫花且${leaf}的组合`,
            ["BB", "Bb", "bb"],
            ["AA", "Aa", "aa"].map((label, i): [string, (number | string)[]] => [
              label,
              weights.map((w, j) => {
                const count = share * weights[i] * w;
                return i < 2 && (plain ? j === 2 : j < 2) ? count + "*" : count;
              }),
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [raw, "直接加两张名单的长度，会把两项都符合的植株算两次。先找出这部分。"],
          [
            exact ? atLeast : exactly,
            exact
              ? "请核对“恰好一项”。两项都符合的植株是否还留在名单里？"
              : "请核对“至少一项”。两项都符合的植株也有资格入选。",
          ],
          [both, "交集只含两项都符合的植株。再找找只符合花色或只符合叶片的两组。"],
        ],
      };
    },
  }),

  numeric({
    key: "C02-U05/x-visible-types",
    title: "子代按表型分类，比按基因型分类少多少种",
    intro:
      "一个杂合位点给配子两种选择，自交后却能出现三种基因型。完全显性时，杂合子与显性纯合子外观相同。杂合子呈中间型时，三种基因型都能从外观上区分。",
    boundary:
      "假设亲本在 m 个独立的二等位位点上均杂合，其中 h 个表现中间型，其余完全显性。g、G、F 分别表示亲本配子、子代基因型和子代表型的理论种类数。每个性状单独判读，各种组合都能存活。",
    task: "把亲本配子种类固定为 32 种，把中间型位点从 1 个增加到 3 个。子代基因型和表型的种类数各怎样变化？两者的差距呢？",
    metric: "子代基因型种类数减去表型种类数",
    refs: { slides: [77, 78, 81, 82, 83], zh: [28, 77], en: [66, 85] },
    axes: [
      choose("亲本配子种类", ["16 种", "32 种", "64 种", "128 种"], 1),
      range("中间型位点数", 1, 3, 1, 2, "个"),
    ],
    formula: String.raw`g=2^m,\quad G=3^m,\quad F=2^{m-h}3^h`,
    solve: ([index, h]) => {
      const gametes = [16, 32, 64, 128][index],
        m = Math.log2(gametes),
        d = m - h;
      const genotypes = 3 ** m,
        dominant = 2 ** d,
        intermediate = 3 ** h;
      const visible = dominant * intermediate,
        answer = genotypes - visible;
      const power = (base: number, n: number) => base + "⁰¹²³⁴⁵⁶⁷"[n];
      const proof = bars(
        `子代按表型分类少 ${answer} 种`,
        "种",
        [
          ["亲本配子", gametes],
          ["子代基因型", genotypes],
          ["子代表型", visible],
        ],
        [1, 2],
      );
      return {
        prompt: `假设一株二倍体植物在所考察的位点上均杂合，理论上能产生 ${gametes} 种配子。各位点正常分离、独立分配，自交时随机受精，各型存活率相同。每个位点决定一个可单独辨认的性状。${h} 个位点的杂合子呈中间型，其余位点完全显性。子代可能的表型组合比基因型组合少多少种？填整数。`,
        figure: pairs("亲本配子与各位点的显性关系", [
          ["亲本", "各位点均杂合"],
          ["配子", gametes + " 种"],
          ["中间型", h + " 个位点"],
          ["其余位点", "完全显性"],
          ["性状", "分开判读"],
        ]),
        answer,
        unit: "种",
        tolerance: 0,
        hint: "从配子种类数反推独立杂合位点数。再看哪些位点会把杂合子和一种纯合子归为同一表型。",
        guide: [
          amount(
            "亲本共有几个独立杂合位点？",
            m,
            "个",
            [0, 1],
            "每增加一个独立杂合位点，配子种类数会变成原来的几倍？",
            `每个位点给配子两种选择。${power(2, m)} ＝ ${gametes}，共有 ${m} 个杂合位点。`,
          ),
          amount(
            "只看完全显性的那些位点，子代能有多少种表型组合？",
            dominant,
            "种",
            [0, 1, 2, 3],
            "先扣掉表现中间型的位点，再逐个数剩下的位点各能区分几种外观。",
            `完全显性的位点有 ${m} − ${h} ＝ ${d} 个，每个能分出两种表型，共 ${power(2, d)} ＝ ${dominant} 种。`,
          ),
        ],
        steps: [
          `每个独立杂合位点给配子两种选择。${power(2, m)} ＝ ${gametes}，所以共有 ${m} 个位点，其中 ${m} − ${h} ＝ ${d} 个完全显性。`,
          `自交子代在每个位点都有 3 种可能的基因型，共 ${power(3, m)} ＝ ${genotypes} 种组合。按首个位点分，AA、Aa、aa 三组各有 ${genotypes / 3} 种组合，但 Aa 组的概率是 AA 组的两倍。`,
          `完全显性时，杂合子与显性纯合子归为一类，${d} 个位点有 ${power(2, d)} ＝ ${dominant} 种表型组合。中间型可单独辨认，${h} 个位点有 ${power(3, h)} ＝ ${intermediate} 种。合起来有 ${dominant} × ${intermediate} ＝ ${visible} 种表型。`,
          `把表型相同的基因型合为一类，种类数减少 ${genotypes} − ${visible} ＝ ${answer} 种。`,
        ],
        stepFigures: [
          path(
            `从配子数反推位点数，再扣去 ${h} 个中间型位点`,
            [
              ["配子", gametes + " 种"],
              ["杂合位点", m + " 个"],
              ["完全显性", d + " 个"],
            ],
            [2],
          ),
          parts(
            "按首个位点分组，段长表示基因型种类数",
            "种",
            [
              ["AA", genotypes / 3],
              ["Aa", genotypes / 3],
              ["aa", genotypes / 3],
            ],
            [1],
          ),
          table(
            "两组位点的表型逐一配对",
            ["位点数", "每位点", "组合数"],
            [
              ["完全显性", [d, 2, dominant + "*"]],
              ["中间型", [h, 3, intermediate + "*"]],
              ["合起来", [m, "—", visible + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [visible, "这是表型组合数。还要比较两种分类标准下的种类数。"],
          [genotypes - gametes, "若所有位点都完全显性，表型种类数才会与配子种类数相等。中间型能单独辨认。"],
          [gametes * gametes - visible, "把两份配子按来源配对会重复计数。例如 Aa 和 aA 都归入同一种基因型。"],
        ],
      };
    },
  }),
];
