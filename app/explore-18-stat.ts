import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { path, table } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const sizes = [50, 100, 200];
const sizeLabels = sizes.map((n) => n + " 张");

export const stats18: Topic[] = [
  numeric({
    key: "C18-U03/x-family-lod",
    title: "给定重组率下的家系 LOD",
    intro:
      "家系连锁的统计拓展。中文课本用 LOD 量化连锁证据，英文书页可复习家系分析。虚构记录中有 u 次非重组、r 次重组。给定重组率 θ 时，两类概率分别为 1−θ 和 θ。把给定假设与参照假设的似然相除，再取以 10 为底的对数。",
    boundary:
      "相位已知，各次传递独立、均可判读且共用同一个 θ。本题限定 0 < θ < 0.5，只和 0.5 比较，不搜索最大值。LOD 衡量这批记录对两个假设的相对支持，不能当作患病概率。",
    task: "从预设开始，固定 θ 和非重组次数，逐次增加重组记录。LOD 在哪一步由正变负？",
    metric: "十进对数似然比 LOD",
    refs: { slides: [22, 23], zh: [423, 424, 425], en: [170, 171] },
    axes: [
      range("非重组 ○", 2, 12, 1, 8, "次"),
      range("重组 △", 0, 6, 1, 2, "次"),
      range("给定重组率 θ", 5, 45, 5, 20, "%"),
    ],
    formula: String.raw`\mathrm{LOD}(\theta)=\log_{10}\frac{(1-\theta)^u\theta^r}{(0.5)^{u+r}}`,
    solve: ([u, r, percent]) => {
      const n = u + r,
        theta = percent / 100,
        other = (100 - percent) / 100;
      const major = other / 0.5,
        minor = theta / 0.5;
      const a = u * Math.log10(major),
        b = r * Math.log10(minor),
        answer = a + b;
      const direction = answer > 0 ? `给定的 θ = ${theta}` : "参照值 0.5";
      const proof = table(
        `θ = ${theta} 相对 0.5 的 LOD`,
        ["对数贡献（约）"],
        [
          [`○ 非重组 ${u} 次`, [a.toFixed(7)]],
          [`△ 重组 ${r} 次`, [b.toFixed(7)]],
          ["合计 LOD", [answer.toFixed(3) + "*"]],
        ],
      );
      return {
        prompt: `一份虚构家系记录中，相位已知，各次传递相互独立、均可判读且重组率相同。其中非重组 ○ 有 ${u} 次，重组 △ 有 ${r} 次。只比较给定的 θ = ${theta} 与参照值 0.5。求 LOD = log₁₀[L(θ)/L(0.5)]，无量纲，保留三位小数，注意正负号。`,
        figure: pairs("纸面传递记录与两个假设", [
          ["○ 非重组", u + " 次"],
          ["△ 重组", r + " 次"],
          ["给定 θ", theta],
          ["参照值", 0.5],
        ]),
        answer,
        unit: "",
        tolerance: tol(3),
        hint: "把每次给定假设下的概率除以参照概率。独立记录的似然比相乘，取对数后各项相加。",
        guide: [
          amount(
            "给定 θ 时，一次传递记为 ○ 的概率是多少？填两位小数。",
            other,
            "",
            [0, 2],
            "○ 和 △ 互斥，合计概率为 1。",
            `非重组概率为 1 − ${theta} = ${other}。`,
            2,
          ),
          amount(
            "单次 △ 在给定假设与参照假设下的概率之比是多少？填两位小数。",
            minor,
            "",
            [1, 2, 3],
            "先用重组概率作分子，暂不取对数。",
            `单次重组的似然比为 ${theta} ÷ 0.5 = ${minor}。`,
            2,
          ),
        ],
        steps: [
          `共 ${u} + ${r} = ${n} 次传递。给定 θ 时，○ 的概率为 1 − ${theta} = ${other}，△ 的概率为 ${theta}。参照假设下两类的概率都是 0.5。`,
          `各次独立，参照似然为 ${n} 个 0.5 的乘积，严格大于 0。逐次相除，○ 的似然比为 ${other}/0.5 = ${major}，△ 的为 ${theta}/0.5 = ${minor}。`,
          `乘积的对数等于各项对数之和。保留中间精度，LOD = ${u} × log₁₀(${major}) + ${r} × log₁₀(${minor}) ≈ ${answer.toFixed(3)}。分数为${answer > 0 ? "正" : "负"}，这批记录更支持${direction}。这个分数不能解释为患病概率。`,
        ],
        stepFigures: [
          table(
            "每次传递的两种可能",
            ["次数", "给定 θ", "参照值"],
            [
              ["○", [u, other + "*", 0.5]],
              ["△", [r, theta + "*", 0.5]],
            ],
          ),
          table(
            "先求每次传递的似然比",
            ["概率相除", "单次比值"],
            [
              ["○", [other + "/0.5", major + "*"]],
              ["△", [theta + "/0.5", minor + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [-answer, "检查分子和分母。给定 θ 的似然在上，0.5 的似然在下。"],
          [major ** u * minor ** r, "似然比还要取以 10 为底的对数，才能得到 LOD。"],
        ],
      };
    },
  }),

  numeric({
    key: "C18-U04/x-tag-r2",
    title: "从单倍型四格表求平方相关",
    intro:
      "标记关联的统计拓展。两处虚构标记分别取 X 或 x、Y 或 y。D 是 XY 的实际频率与独立预期之差，保留偏差的方向。用 D 的平方除以两个标记的方差乘积，得到平方相关 r²。",
    boundary:
      "单倍型已定相，每份只计入一格。两处标记都要有变异，否则分母为零，r² 无定义。r² 在 0 到 1 之间，交换一处的两个标签会使 D 变号，r² 不变。它不能说明因果关系。",
    task: "100 份中有 40 份含 X。把含 Y 的总数固定为 50，比较 XY 为 10 份和 30 份的结果。先找出 r² 为 0 的表。再把含 Y 的总数改为 40，试着让 r² 达到 1。",
    metric: "标记的平方相关 r²",
    refs: { slides: [25, 27], zh: [431], en: [549, 550] },
    axes: [range("XY 份数", 0, 40, 2, 30, "份"), range("含 Y 的总数", 40, 60, 5, 50, "份")],
    formula: String.raw`D=f_{XY}-p_Xp_Y,\qquad r^2=\frac{D^2}{p_X(1-p_X)p_Y(1-p_Y)}`,
    solve: ([xy, y]) => {
      const counts = [xy, 40 - xy, y - xy, 60 - y + xy];
      const expected = (40 * y) / 10000,
        difference = 100 * xy - 40 * y,
        d = difference / 10000,
        varianceY = (y * (100 - y)) / 10000,
        denominator = 0.24 * varianceY;
      // 先用整数计算交叉乘积，让 r² 的两个端点都能精确取到。
      const answer = difference ** 2 / (40 * 60 * y * (100 - y));
      const meaning =
        answer === 0
          ? "四格频率恰好符合独立预期。"
          : answer === 1
            ? `两个标记完全${d > 0 ? "同向" : "反向"}对应。`
            : `XY 比独立预期${d > 0 ? "多" : "少"}，平方后看不出这个方向。`;
      const pitfalls: [number, string][] =
        d === 0
          ? [[1, "这张表的观察频率与独立预期相同。完全对应时才有 r² = 1。"]]
          : [[d * d, "检查是否漏掉分母。两处标记的方差都要计入。"]];
      if (d !== answer)
        pitfalls.push([d, "D 是带方向的频率差。求平方相关还要平方，再除以两个标记的方差乘积。"]);
      const proof = table(
        "从有方向的偏差到平方相关",
        ["数值"],
        [
          ["D", [d.toFixed(2)]],
          ["D²", [(d * d).toFixed(4)]],
          ["方差乘积", [denominator.toFixed(4)]],
          ["r²", [answer.toFixed(4) + "*"]],
        ],
      );
      return {
        prompt: `两处虚构标记的 100 份单倍型已定相。XY、Xy、xY、xy 各有 ${counts.join("、")} 份，每份只记一次。每处标记用大写记 1，小写记 0。求两个标记的平方相关 r²，无量纲，取值从 0 到 1，含两端，保留四位小数。`,
        figure: bars("四种单倍型的记录数", "份", [
          ["XY", counts[0]],
          ["Xy", counts[1]],
          ["xY", counts[2]],
          ["xy", counts[3]],
        ]),
        answer,
        unit: "",
        tolerance: tol(4),
        hint: "把两个标记分别按 0、1 编码。先算 XY 偏离独立预期多少，再把偏差的平方除以两个标记的方差乘积。",
        guide: [
          amount(
            "若两标记独立，XY 的预期频率是多少？填两位小数。",
            expected,
            "",
            [0, 1, 2],
            "分别合计含 X 和含 Y 的份数，将两项频率相乘。",
            `含 X 的有 40 份，含 Y 的有 ${y} 份。预期频率为 0.40 × ${y / 100} = ${expected.toFixed(2)}。`,
            2,
          ),
          amount(
            "观察频率减去独立预期，带符号的 D 是多少？填两位小数。",
            d,
            "",
            [0, 1, 2, 3],
            "用 XY 的份数除以全部份数，此处还不用平方。",
            `D = ${xy}/100 − ${expected.toFixed(2)} = ${d.toFixed(2)}。`,
            2,
          ),
        ],
        steps: [
          `把同一行和同一列分别合计。含 X 的有 ${xy} + ${counts[1]} = 40 份，含 Y 的有 ${xy} + ${counts[2]} = ${y} 份。两项频率为 0.40 和 ${y / 100}。`,
          `若两个标记独立，XY 频率为 0.40 × ${y / 100} = ${expected.toFixed(2)}。观察频率为 ${xy}/100，故 D = ${d.toFixed(2)}。`,
          `按 0 和 1 编码时，标记的方差是 p(1−p)。两项方差分别为 0.40 × 0.60 = 0.24 和 ${y / 100} × ${(100 - y) / 100} = ${varianceY.toFixed(4)}。乘积为 ${denominator.toFixed(4)}，大于 0。`,
          `r² = ${(d * d).toFixed(4)} ÷ ${denominator.toFixed(4)} ≈ ${answer.toFixed(4)}。${meaning}`,
        ],
        stepFigures: [
          table(
            "沿行、列合计份数",
            ["Y", "y", "合计"],
            [
              ["X", [counts[0], counts[1], "40*"]],
              ["x", [counts[2], counts[3], 60]],
              ["合计", [y + "*", 100 - y, 100]],
            ],
          ),
          table(
            "XY 频率的偏差",
            ["观察", "独立预期", "D"],
            [["XY", [xy / 100, expected.toFixed(2), d.toFixed(2) + "*"]]],
          ),
          table(
            "分母中的两个方差",
            ["p", "1−p", "方差"],
            [
              ["X", [0.4, 0.6, "0.24*"]],
              ["Y", [y / 100, (100 - y) / 100, varianceY.toFixed(4) + "*"]],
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
    key: "C18-U04/x-cohort-ratio",
    title: "完整随访下的风险比与比值比",
    intro:
      "关联研究的统计拓展。纸面游戏按期初角标分组，甲组 n 张卡中有 a 张得星，乙组 m 张卡中有 b 张得星。风险以期初全组为分母，比值以未得星数为分母。用甲组的风险和比值分别除以乙组对应的量，得到风险比 RR 和比值比 OR。",
    boundary:
      "两组期初均未得星，随访期一样长，记录完整。乙组风险必须大于 0，比较 OR 时两组还都要有未得星的卡片。这里只描述两组的差异，不能据此认定角标使卡片得星。",
    task: "先让两组得星数相同，再改变甲组总数。比较风险比与比值比，看看两者在什么情况下相等。",
    metric: "甲相对乙的风险比 RR",
    refs: { slides: [26], zh: [431], en: [549, 550] },
    axes: [
      range("甲组得星数", 0, 30, 5, 20, "张"),
      choose("甲组总数", sizeLabels),
      range("乙组得星数", 5, 30, 5, 10, "张"),
      choose("乙组总数", sizeLabels, 1),
    ],
    formula: String.raw`\mathrm{RR}=\frac{a/n}{b/m},\qquad \mathrm{OR}=\frac{a/(n-a)}{b/(m-b)}`,
    solve: ([a, i, b, j]) => {
      const n = sizes[i],
        m = sizes[j];
      const left = (a / n).toFixed(3),
        right = (b / m).toFixed(3);
      const answer = (a * m) / (b * n),
        odds = (a * (m - b)) / (b * (n - a));
      const compare =
        a === 0
          ? "甲组没有得星记录，两种比都为 0。"
          : answer === 1
            ? "两组风险相同，两种比都为 1。"
            : `这里 OR ${odds > answer ? "大于" : "小于"} RR，不能混用。`;
      const proof = table(
        "比较两种分母（甲相对乙）",
        ["甲组", "乙组", "甲÷乙"],
        [
          ["风险", [`${a}/${n}`, `${b}/${m}`, answer.toFixed(4) + "*"]],
          ["比值", [`${a}/${n - a}`, `${b}/${m - b}`, odds.toFixed(4)]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (odds !== answer)
        pitfalls.push([odds, "检查是否算成了比值比。风险的分母要包括得星和未得星的全部卡片。"]);
      if (a / b !== answer) pitfalls.push([a / b, "两组总数不同。先算各组得星的比例，再比较这两个比例。"]);
      if (answer === 0) pitfalls.push([1, "乙组得星比例大于 0，甲组没有得星记录。两组风险并不相等。"]);
      if (answer === 1) pitfalls.push([0, "两组风险相等时，相减得 0。这里要将两项风险相除。"]);
      return {
        prompt: `虚构卡片按期初角标分为甲、乙两组，起初都没有星号。完整随访同一轮，每张卡只计一次。甲组 ${n} 张中有 ${a} 张得星，乙组 ${m} 张中有 ${b} 张得星。求甲组相对乙组的风险比 RR，用倍数表示，保留四位小数。`,
        figure: bars("本轮得星数和期初总数", "张", [
          ["甲得星", a],
          ["甲总数", n],
          ["乙得星", b],
          ["乙总数", m],
        ]),
        answer,
        unit: "倍",
        tolerance: tol(4),
        hint: "先分别算出两组在这轮得星的比例。以乙组为参照，最后一步才舍入。",
        guide: [
          decide(
            "即使得星数改变，求甲组风险时始终按哪条规则选分母？",
            ["取期初全组张数", "取期末未得星张数"],
            0,
            [0, 1],
            "期初每张卡都可能在这一轮首次得星。",
            `期初的 ${n} 张卡都可能得星，因此分母取 ${n} 张，不随本轮得星数改变。`,
          ),
          amount(
            "作为参照的乙组风险是多少？填小数，保留三位。",
            b / m,
            "",
            [2, 3],
            "用乙组得星数除以该组期初总数。",
            `乙组风险为 ${b}/${m} = ${right}，可以作风险比的分母。`,
            3,
          ),
        ],
        steps: [
          `没有失访，每组总数都能拆成得星和未得星两部分。甲组未得星的有 ${n} − ${a} = ${n - a} 张，乙组有 ${m} − ${b} = ${m - b} 张。`,
          `两组随访期相同，分别用期初总数作分母。甲组风险为 ${a}/${n} = ${left}，乙组风险为 ${b}/${m} = ${right}。`,
          `乙组风险大于 0。按甲相对乙的方向，RR = ${left} ÷ ${right} ≈ ${answer.toFixed(4)}，即甲组风险为乙组的 ${answer.toFixed(4)} 倍。`,
          `若改用未得星数作分母，算出的是比值。OR = (${a}/${n - a}) ÷ (${b}/${m - b}) ≈ ${odds.toFixed(4)}。${compare}`,
        ],
        stepFigures: [
          table(
            "核对各组张数",
            ["得星", "未得星", "总数"],
            [
              ["甲", [a, n - a + "*", n]],
              ["乙", [b, m - b + "*", m]],
            ],
          ),
          table(
            "两组都用期初总数",
            ["得星数/总数", "风险"],
            [
              ["甲", [`${a}/${n}`, left + "*"]],
              ["乙", [`${b}/${m}`, right + "*"]],
            ],
          ),
          path(
            "乙组作参照",
            [
              ["甲组风险", left],
              ["除以乙组风险", right],
              ["风险比", answer.toFixed(4) + " 倍"],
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
    key: "C18-U04/x-many-tests",
    title: "两栏检验共用一个误报上限",
    intro:
      "多重检验的统计拓展。若整组零假设都成立，任一项被拒绝就出现了误报。Bonferroni 法把整组允许的误报概率上限 α 等分给预先列出的 m 项检验，得到每项共用的 P 值阈值 t。",
    boundary:
      "要求每个 P 值在自身零假设下有效，即 P 不大于 t 的概率至多为 t。检验之间可以相关。各项误报概率之和给出上界，实际至少误报一次的概率未必等于 α。",
    task: "固定整组上限，把甲栏的两项检验移到乙栏，观察单次阈值。再恢复预设，把两栏的项数都加倍。",
    metric: "单次检验阈值",
    refs: { slides: [27], zh: [431], en: [549, 550] },
    axes: [
      range("甲栏检验数", 2, 10, 2, 4, "项"),
      range("乙栏检验数", 2, 10, 2, 4, "项"),
      range("整组上限 α", 1, 5, 1, 5, "%"),
    ],
    formula: String.raw`\Pr(\min_{1\le i\le m}P_i\le t)\leq mt,\qquad t=\alpha/m`,
    solve: ([a, b, alpha]) => {
      const m = a + b,
        answer = alpha / m;
      const proof = table(
        "等分后的单次标准",
        ["算式", "百分数"],
        [
          ["单次阈值", [`${alpha}% ÷ ${m}`, answer.toFixed(4) + "%*"]],
          ["整组上界", [`${m} × t`, alpha + "%"]],
        ],
      );
      return {
        prompt: `一张虚构统计表预先列出甲栏 ${a} 项、乙栏 ${b} 项不同的检验，两栏合为一组。全体零假设都成立，各项 P 值有效，检验可以相关。若整组至少误报一次的概率上限为 ${alpha}%，按 Bonferroni 法等分，单次检验的 P 值阈值是多少？只填百分号前的数，保留四位小数。`,
        figure: pairs("两栏合为一组", [
          ["甲栏检验", a + " 项"],
          ["乙栏检验", b + " 项"],
          ["整组上限", alpha + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(4),
        hint: "分母是预先列入这组的全部检验数。先合计两栏，再等分整组的上限。",
        guide: [
          amount(
            "整组要计入多少项检验？",
            m,
            "项",
            [0, 1],
            "每项检验只在一栏出现。",
            `两栏共 ${a} + ${b} = ${m} 项。`,
          ),
          decide(
            "每项误报概率都不超过 t，怎样给整组至少一次误报的概率取上界？",
            [`把 ${m} 个 t 相乘`, `把 ${m} 个 t 相加`],
            1,
            [0, 1, 2],
            "至少一次误报包括任意一项误报的情形。",
            `对并集用加法上界，至多为 ${m} × t。这一步不需要检验相互独立。`,
          ),
        ],
        steps: [
          `同一组共 ${a} + ${b} = ${m} 项检验。两栏共用同一个上限，每项检验都要算在内。`,
          `设单次阈值为 t。全部零假设成立时，每项误报概率至多为 t。至少一项误报的概率至多为 ${m} × t，即使各项相关也成立。`,
          `令 ${m} × t = ${alpha}%，得到 t = ${alpha}% ÷ ${m} ≈ ${answer.toFixed(4)}%。上界按未舍入的 t 计算，整组实际误报概率可能更低。`,
        ],
        stepFigures: [
          table(
            "两栏的检验数与份额",
            ["项数", "占全组"],
            [
              ["甲栏", [a, a + "/" + m]],
              ["乙栏", [b, b + "/" + m]],
              ["全组", [m + "*", "1"]],
            ],
          ),
          table(
            "把各项上限相加",
            ["项数", "误报上界"],
            [
              ["甲栏", [a, a + " × t"]],
              ["乙栏", [b, b + " × t"]],
              ["合计", [m, m + " × t*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [alpha, "这是整组的上限，每一项只能分到其中一份。"],
          [alpha / 2, "两栏的检验共用一个上限。分母应取检验总数，不能只数栏数。"],
        ],
      };
    },
  }),

  reason({
    key: "C18-U04/x-study-design",
    title: "同一张四格表，按什么入组",
    intro:
      "关联研究的证据推理拓展。两份记录可以有完全相同的四格计数，却来自不同的抽取办法。先查名单是按期初特征还是按期末结局确定的，再看记录是事后回顾还是当期跟踪。",
    boundary:
      "纸面游戏用得星表示发生结局，病例和对照只是抽样类别。回顾旧档也能还原期初队列。按结局分别抽取时，若不知道抽取比例，不能把样本中的得星比例直接当成原组风险。",
    task: "保持表中张数不变，比较两份往期记录。再换到当期登记，看看哪些信息改变了研究设计的判断。",
    refs: { slides: [26], zh: [431], en: [549, 550] },
    axes: [
      choose("记录来源", ["往期甲册", "往期乙册", "当期登记"]),
      range("甲标中得星的卡片", 5, 35, 5, 25, "张"),
    ],
    solve: ([source, count]) => {
      const byOutcome = source === 1,
        archive = source !== 2,
        rest = 40 - count;
      const account = [
        "回顾往期甲册，先按期初角标从甲、乙两类中各随机抽 40 张，不看得星情况，再逐张查到期末，记录完整。",
        "回顾往期乙册，先从期末得星和未得星的卡片中各随机抽 40 张，再查期初角标。没有给出两类的抽取比例。",
        "本轮开始时按角标从甲、乙两类中各随机抽 40 张，随后跟踪到期末，没有失访。",
      ][source];
      const timing = archive ? "回顾旧档" : "当期跟踪",
        basis = byOutcome ? "期末得星与否" : "期初角标",
        design = byOutcome ? "病例对照研究" : archive ? "回顾性队列研究" : "前瞻性队列研究";
      const why = byOutcome
        ? "先按得星与否确定名单，再查角标。入选取决于结局，属于病例对照研究。"
        : `先按期初角标确定名单，得星与否不影响入选。${archive ? "虽然回顾旧档，仍属于回顾性队列研究。" : "随后完整跟踪到期末，属于前瞻性队列研究。"}`;
      const proof = table(
        "从入选依据判断设计",
        ["这份记录"],
        [
          ["查阅方式", [timing]],
          ["入选依据", [basis + "*"]],
          ["研究设计", [design + "*"]],
          ["原组风险", [byOutcome ? "不能直接估计" : "可按组估计"]],
        ],
      );
      return {
        prompt: `虚构卡片期初都没有星号，角标为甲或乙，结局是本轮是否得星。${account}甲标卡得星 ${count} 张、未得星 ${rest} 张，乙标卡得星 ${rest} 张、未得星 ${count} 张。按入组依据判断，这份记录属于哪种研究设计？`,
        figure: table(
          `${timing}，按${basis}各抽 40 张`,
          ["得星", "未得星"],
          [
            ["甲标", [count, rest]],
            ["乙标", [rest, count]],
          ],
        ),
        check: {
          ask: "哪一种研究设计符合这份抽取记录？",
          options: ["病例对照研究", "队列研究"],
          answer: byOutcome ? 0 : 1,
          why,
        },
        steps: [
          `甲标卡有 ${count} + ${rest} = 40 张，乙标卡也有 40 张。按得星与否合计也各有 40 张。仅看四格数字，无法知道哪一对合计数是抽取时规定的。`,
          byOutcome
            ? "抽取时先固定两列的张数，得星和未得星各 40 张。甲、乙两类角标的张数是随后查档才知道的。"
            : `抽取时先固定两行的张数，甲标和乙标各 40 张。${archive ? "查往期结果" : "跟踪到期末"}后，才统计两组各有多少张得星。`,
          why +
            (byOutcome
              ? "得星和未得星的抽取比例未知，不能直接估计原来两组的得星风险。"
              : "两组都有完整的期初分母，可以分别估计本轮得星风险。"),
        ],
        stepFigures: [
          table(
            "两种合计恰好相同（张）",
            ["得星", "未得星", "合计"],
            [
              ["甲标", [count, rest, "40*"]],
              ["乙标", [rest, count, "40*"]],
              ["合计", ["40*", "40*", 80]],
            ],
          ),
          path(
            "还原抽取顺序",
            [
              ["先按", basis],
              ["各抽", "40 张"],
              ["再查", byOutcome ? "期初角标" : "期末得星与否"],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        result: `按${basis}确定入组名单，这份记录属于${design}。`,
      };
    },
  }),
];
