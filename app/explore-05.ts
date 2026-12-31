import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, parts, round, tol } from "./variant-kit.ts";
import { table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const twoLocus = ["AB", "Ab", "aB", "ab"];
const fourRows = [0, 1, 2, 3];
const phases = ["AB/ab", "Ab/aB"];
const threePhases = ["ABC/abc", "Abc/aBC", "AbC/aBc", "ABc/abC"];

export const topics05: Topic[] = [
  numeric({
    key: "C05-U07/x-four-cells",
    title: "四格偏离等频就能说明连锁吗",
    intro:
      "测交的四格各占四分之一，同时要求两个位点各自等分，且彼此独立。若某个位点单独偏离等分，四格也会不等。把同一张表按两种假设复算，才能看清差别来自哪里。",
    boundary:
      "两项均用未校正的 Pearson χ²，假设记录彼此独立、期望数足够大。关联还可能来自不同的存活或判读机会。只有在分离无偏、各类同等可见的连锁模型下，才由互惠组推测相位与重组率。",
    task: "先看默认四格。再将 AB、Ab 都设成 30，aB、ab 设成 12、11。比较两次检验的判断，再看哪组更像亲本型。",
    refs: { slides: [11, 97, 98, 99], guide: [40, 41, 119, 120], en: [157, 179] },
    metric: "等频拟合的 χ²",
    axes: [
      range("AB", 10, 34, 4, 30, "份"),
      range("Ab", 10, 34, 4, 10, "份"),
      range("aB", 12, 32, 4, 12, "份"),
      range("ab", 11, 31, 4, 31, "份"),
    ],
    formula: String.raw`\chi^2=\sum \frac{(O-E)^2}{E},\qquad E_{\rm eq}=\frac{N}{4},\quad E_{ij}=\frac{R_i C_j}{N}`,
    solve: ([upper, Ab, aB, lower]) => {
      const obs = [upper, Ab, aB, lower],
        n = upper + Ab + aB + lower,
        e = n / 4;
      const rowA = upper + Ab,
        colB = upper + aB;
      const fitted = [rowA * colB, rowA * (n - colB), (n - rowA) * colB, (n - rowA) * (n - colB)].map(
        (x) => x / n,
      );
      const contributions = obs.map((x) => (x - e) ** 2 / e);
      const answer = contributions.reduce((s, x) => s + x, 0);
      const assoc = obs.reduce((s, x, i) => s + (x - fitted[i]) ** 2 / fitted[i], 0);
      const coupling = upper + lower > Ab + aB;
      const rec = Math.min(upper + lower, Ab + aB),
        phase = phases[coupling ? 0 : 1];
      const reject = answer > 7.815,
        linked = assoc > 3.841;
      const imbalance = (upper - lower) ** 2 / (upper + lower) + (Ab - aB) ** 2 / (Ab + aB);
      const skewed = imbalance > 5.991;
      const balance =
        "再把每对互惠类的合计各平分，检验同对的两类是否等频。χ² = (" +
        upper +
        " − " +
        lower +
        ")²/" +
        (upper + lower) +
        " + (" +
        Ab +
        " − " +
        aB +
        ")²/" +
        (Ab + aB) +
        " ≈ " +
        imbalance.toFixed(3) +
        "，自由度为 2。" +
        (skewed ? "超过 5% 临界值 5.991。先核对偏分离、存活差异或漏记。" : "未超过 5% 临界值 5.991。");
      const byPhase = linked
        ? `${skewed ? "若仍套用无偏模型，会得到" : "按无偏连锁模型，较多的互惠组支持"} ${phase}，另一组给出 r 的估计 ${rec}/${n} ≈ ${((100 * rec) / n).toFixed(2)}%。${skewed ? "本表不支持互惠等频，不能直接采信这一估计。" : ""}`
        : "没有足够证据排除独立。仅凭这两组的多寡不能定亲本相，也不能据此证明位于不同染色体。";
      const proof = table(
        "两种假设分别检验",
        ["χ²", "自由度", "5% 判断"],
        [
          ["等频", [answer.toFixed(2) + "*", 3, reject ? "拒绝" : "未拒绝"]],
          ["独立", [assoc.toFixed(4), 1, linked ? "拒绝" : "未拒绝"]],
        ],
      );
      return {
        prompt: `虚构测交记录中，AaBb 与 aabb 的后代逐一反映前者的配子。AB、Ab、aB、ab 依次有 ${obs.join("、")} 份，各记录独立。检验预先规定的 1∶1∶1∶1，未校正的 Pearson 拟合优度 χ² 是多少？无量纲，保留两位小数。再用样本边际比较独立性检验。若关联有证据，试在无偏模型下估计连锁相与重组率。`,
        figure: bars(
          "四类可判读记录",
          "份",
          twoLocus.map((g, i) => [g, obs[i]]),
        ),
        answer,
        unit: "",
        tolerance: tol(2),
        hint: "先问每格的期望数是预先固定的，还是由这次观察的行、列和决定的。",
        guide: [
          amount(
            "固定等频假设下，每一格的期望数是多少？保留两位小数。",
            e,
            "份",
            fourRows,
            "先求四格总数，再按四个等可能类别分配。",
            `总数 ${n} 除以 4 得 ${e} 份。期望数不必取整。`,
            2,
          ),
          decide(
            "固定四个比例，只给定总数，自由度是多少？",
            ["1", "3"],
            1,
            fourRows,
            "已知前三格和总数，第四格还能独立变化吗？",
            "总数固定，四格有三个自由度。按样本估计两个边际才会再减少两个。",
          ),
        ],
        steps: [
          `四格合计 ${obs.join(" + ")} = ${n} 份。等频时每格应有 ${n} ÷ 4 = ${e} 份。总数固定且未估计参数，自由度为 3。`,
          `每格先减 ${e}，再平方并除以 ${e}。四项约为 ${contributions.map((v) => v.toFixed(4)).join("、")}。用未舍入值求和，χ² ≈ ${answer.toFixed(2)}，${reject ? "超过" : "未超过"} 5% 临界值 7.815，${reject ? "拒绝" : "暂不拒绝"}四格等频。`,
          `若只问两标记是否独立，要保留行和 ${rowA}、${n - rowA} 与列和 ${colB}、${n - colB}。例如 AB 的期望为 ${rowA} × ${colB} ÷ ${n}。按四格新期望重算得 χ² ≈ ${assoc.toFixed(4)}，自由度为 1，${linked ? "超过" : "未超过"} 5% 临界值 3.841。`,
          `AB 与 ab 合计 ${upper + lower} 份，Ab 与 aB 合计 ${Ab + aB} 份。${balance}${byPhase}`,
        ],
        stepFigures: [
          table(
            "等频时只需总数",
            ["观察", "期望"],
            twoLocus.map((g, i) => [g, [obs[i], e + "*"]]),
          ),
          table(
            "逐格复算等频 χ²",
            ["差值", "贡献"],
            twoLocus.map((g, i) => [g, [obs[i] - e, contributions[i].toFixed(4) + "*"]]),
          ),
          table(
            "用行列和重算期望",
            ["观察", "独立期望", "贡献"],
            twoLocus.map((g, i) => [
              g,
              [obs[i], fitted[i].toFixed(3), ((obs[i] - fitted[i]) ** 2 / fitted[i]).toFixed(4) + "*"],
            ]),
          ),
          table(
            "按互惠关系合并",
            ["两类合计", "各格期望", "解释"],
            [
              [
                "AB / ab",
                [
                  upper + lower,
                  (upper + lower) / 2,
                  skewed ? "先核对" : linked ? (coupling ? "亲本候选" : "重组候选") : "未定",
                ],
              ],
              [
                "Ab / aB",
                [
                  Ab + aB,
                  (Ab + aB) / 2,
                  skewed ? "先核对" : linked ? (coupling ? "重组候选" : "亲本候选") : "未定",
                ],
              ],
            ],
          ),
        ],
        proof,
        pitfalls: [
          [round(answer / 4, 6), "分母用每一格的期望数。若直接除以总数，结果会缩小到应有的四分之一。"],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U07/x-covered",
    title: "互交中被全显性遮住的一类",
    intro:
      "两个三杂合亲本互交，若父方只给 ABC 或 abc，父方给 ABC 时三处都显性，母方配子无法逐个读出。父方给 abc 时才能看清母方的组合，但其中母方给 ABC 的记录又混进了全显性一格。",
    boundary:
      "在能判读的那一支里，假设母方每对互惠配子等频、各类记录机会相同。用三隐性数估计被遮盖的亲本型会引入抽样误差。若父方也发生重组，或显隐关系不同，不能照此还原。",
    task: "保持两组单交换数和双交换数不变，调节三隐性数。观察分母和并发系数为什么一起改变。",
    metric: "估计的并发系数",
    refs: { slides: [9, 90], guide: [112, 113], zh: [161, 162] },
    axes: [
      range("三隐性", 350, 380, 5, 370, "份"),
      range("Abc 和 aBC", 81, 101, 5, 96, "份"),
      range("ABc 和 abC", 151, 181, 5, 161, "份"),
      range("AbC 和 aBc", 5, 13, 2, 11, "份"),
    ],
    formula: String.raw`\widehat N=2P+L+R+D,\qquad \widehat C=\frac{D\widehat N}{(L+D)(R+D)}`,
    solve: ([p, l, r, d]) => {
      const all = 2000 - p - l - r - d,
        n = 2 * p + l + r + d,
        left = l + d,
        right = r + d;
      const expected = (left * right) / n,
        answer = d / expected;
      const proof = table(
        "同一有效分母下的复算",
        ["分子", "分母", "估计值"],
        [
          ["左段", [left, n, ((100 * left) / n).toFixed(2) + "%"]],
          ["右段", [right, n, ((100 * right) / n).toFixed(2) + "%"]],
          ["并发系数", [d * n, left * right, answer.toFixed(4) + "*"]],
        ],
      );
      return {
        prompt: `虚构互交双方都是 ABC/abc，图序 A—B—C，完全显性。父方只给等频的 ABC、abc。母方各对互惠配子等频，各类同等可见。用大写表示显性表型、小写表示隐性。2000 份记录中全显性 ${all}、三隐性 ${p}，Abc 与 aBC 共 ${l}、ABc 与 abC 共 ${r}、AbC 与 aBc 共 ${d} 份。用三隐性数估计父方给 abc 时被遮盖的 ABC 数，求母方的并发系数。无量纲，保留四位小数。`,
        figure: parts("按表型汇总的互交记录", "份", [
          ["全显性", all],
          ["三隐性", p],
          ["Abc / aBC", l],
          ["ABc / abC", r],
          ["AbC / aBc", d],
        ]),
        answer,
        unit: "",
        tolerance: tol(4),
        hint: "先把父方给 ABC 的整支搁在一边。剩下的一支中，哪一个亲本型也落在全显性格里？",
        guide: [
          decide(
            "要估计被全显性遮盖的母方 ABC，应找哪一类作为互惠参照？",
            ["三隐性 abc", "双交换型 AbC"],
            0,
            [0, 1, 4],
            "只翻转中间位得到双交换型。互惠类需逐位互换。",
            `abc 和 ABC 同属亲本型，用可见的 ${p} 份 abc 估另一半。`,
          ),
          amount(
            "恢复亲本两类后，估计有效记录共多少份？",
            n,
            "份",
            [1, 2, 3, 4],
            "只对亲本一组补回一类。其余三组都已经成对汇总。",
            `2 × ${p} + ${l} + ${r} + ${d} = ${n} 份。`,
          ),
        ],
        steps: [
          `父方给 ABC 时，母方任何组合都落入全显性。父方给 abc 时，母方 ABC 也落入这 ${all} 份中。由互惠等频，用三隐性的 ${p} 份估计这一小部分。`,
          `在图序 A—B—C 上，Abc 与 aBC 只在左段换来源，ABc 与 abC 只在右段换，AbC 与 aBc 在两段都换。有效总数估为 2 × ${p} + ${l} + ${r} + ${d} = ${n} 份。`,
          `双交换的 ${d} 份在两段各计一次。左段重组率为 ${left}/${n} ≈ ${((100 * left) / n).toFixed(2)}%，右段为 ${right}/${n} ≈ ${((100 * right) / n).toFixed(2)}%。若两段独立，双交换应有 ${left} × ${right} ÷ ${n} ≈ ${expected.toFixed(3)} 份。`,
          `并发系数是实际双交换数除以独立时的期望数。保留分数计算得 ${d} × ${n} ÷ (${left} × ${right}) ≈ ${answer.toFixed(4)}。这里的 ${n} 是从互惠关系估出的有效数，不能当作逐份读出的总数。`,
        ],
        stepFigures: [
          tree("全显性格有两个来源", `全显性 ${all} 份`, [
            ["父方 ABC", "母方任意", "无法分型"],
            ["父方 abc", "母方 ABC", `估 ${p} 份`],
          ]),
          table(
            "复原父方给 abc 的一支",
            ["记录份数", "来源"],
            [
              ["亲本", [2 * p + "*", "含估计"]],
              ["仅左段", [l, "可见"]],
              ["仅右段", [r, "可见"]],
              ["两段", [d, "可见"]],
            ],
          ),
          table(
            "分段时双交换都要计",
            ["单交", "双交", "重组数"],
            [
              ["左段", [l, d + "*", left]],
              ["右段", [r, d + "*", right]],
            ],
          ),
          table(
            "双交换记录对比",
            ["份数"],
            [
              ["可见", [d]],
              ["独立期望", [expected.toFixed(3) + "*"]],
            ],
          ),
        ],
        proof,
        pitfalls: [
          [
            round((2000 * d) / (left * right), 7),
            "总记录还包括父方给 ABC 而无法分辨母方组合的那一支。两段重组率和双交换频率要用同一有效分母。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C05-U07/x-crossing-counts",
    title: "交换次数、图长和两端重组率",
    intro:
      "沿一条染色单体从左标记走向右标记，每交换一次就换一次来源。两端是否重组只看奇偶，图长则要把途中的每一次交换都算进去。",
    boundary:
      "这里给出的是每条染色单体在两标记之间参与的交换次数。若给的是整组四分体的交换事件数，必须先换算统计单位。单凭两端的重组率不能唯一恢复图长。",
    task: "只增加交换两次的记录，让零次记录相应减少。对照图长与两端重组率，再试着把两次改为三次。",
    metric: "区间图长",
    refs: { slides: [66, 68, 70, 71, 92], en: [161, 167], zh: [169, 170] },
    axes: [
      range("一次", 10, 30, 2, 20, "条"),
      range("两次", 8, 28, 4, 16, "条"),
      range("三次", 4, 16, 2, 8, "条"),
      range("四次", 0, 6, 2, 2, "条"),
    ],
    formula: String.raw`d_{\rm cM}=\frac{100}{N}\sum_k k n_k,\qquad r=\frac{\sum_{k\ {\rm odd}} n_k}{N}`,
    solve: ([one, two, three, four]) => {
      const counts = [100 - one - two - three - four, one, two, three, four];
      const times = counts.map((x, i) => x * i),
        sum = one + 2 * two + 3 * three + 4 * four,
        odd = one + three;
      const proof = table(
        "条数与交换参与次数",
        ["条数", "参与次数", "重组条数"],
        counts.map((x, i) => [i + " 次", [x, times[i] + "*", i % 2 ? x : 0]]),
      );
      return {
        prompt: `虚构的 100 条染色单体在两个标记之间，分别有 ${one}、${two}、${three}、${four} 条参与了 1、2、3、4 次交换，其余均为 0 次。按每条染色单体的平均交换次数估计区间图长，1 M = 100 cM。求图长，单位 cM，填整数。`,
        figure: bars(
          "按每条参与次数分组",
          "条",
          counts.map((x, i) => [i + " 次", x]),
        ),
        answer: sum,
        unit: "cM",
        tolerance: 0,
        hint: "先用奇偶判断两端重组，再考虑走过整段时，偶数次交换对图长有没有贡献。",
        guide: [
          amount(
            "两端标记重组的染色单体有几条？",
            odd,
            "条",
            [1, 3],
            "换两次来源会回到原来的组合。",
            `一次和三次都改变两端组合，合计 ${one} + ${three} = ${odd} 条。`,
          ),
          amount(
            "两次和四次两组合计贡献几次交换参与？",
            2 * two + 4 * four,
            "次",
            [2, 4],
            "每条按其实际参与次数计权。",
            `2 × ${two} + 4 × ${four} = ${2 * two + 4 * four} 次。`,
          ),
        ],
        steps: [
          `总数固定为 100 条，其中 ${counts[0]} 条没有交换。两端重组只见于奇数次组，共 ${one} + ${three} = ${odd} 条，重组率为 ${odd}%。`,
          `图长要累计交换参与次数。零次组贡献 0，另外四组贡献 ${one} + 2 × ${two} + 3 × ${three} + 4 × ${four} = ${sum} 次。偶数次组贡献了 ${2 * two + 4 * four} 次。`,
          `每条平均参与 ${sum} ÷ 100 = ${sum / 100} 次，图长为 ${sum / 100} M，即 ${sum} cM。三次组每条只给出一次两端重组，却贡献三次交换。`,
        ],
        stepFigures: [
          tracks("追踪来源的奇偶变化", [
            ["一次", ["甲", "乙*"]],
            ["两次", ["甲", "乙", "甲"]],
            ["三次", ["甲", "乙", "甲", "乙*"]],
            ["四次", ["甲", "乙", "甲", "乙", "甲"]],
          ]),
          bars(
            "按次数加权的贡献",
            "次",
            times.map((x, i) => [i + " 次", x]),
          ),
          table(
            "两种汇总各问什么",
            ["分子", "结果"],
            [
              ["两端重组", [odd, odd + "%"]],
              ["区间图长", [sum, sum + " cM*"]],
            ],
          ),
        ],
        proof,
        pitfalls: [
          [odd, "这个数只数了两端来源不同的单体。图长还要计入偶数次交换，以及奇数次中被抵消的部分。"],
          [100 - counts[0], "每条发生过交换的单体只算一次会漏掉第二次及以后的交换。"],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U02/x-double-strands",
    title: "两次交换，四条单体各去了哪里",
    intro:
      "沿两端标记逐条追踪，双交换可以牵涉两条、三条或四条染色单体。只见两种亲本组合叫亲二型 PD，四种组合都有叫四型 T，只见两种重组组合叫非亲二型 NPD。",
    boundary:
      "两次交换都在同一对外侧标记之间，四个产物完整，没有其他交换或标记转变。只有第二次在四对非姐妹单体中等可能选取时，二、三、四线才按 1∶2∶1 分配。这与相邻区段有没有交换干涉是两个问题。",
    task: "保持两次交换的组数，依次让第二次沿原两条、共用一条、另换两条。观察每组重组产物从几条变到几条。",
    metric: "两端重组率",
    refs: { slides: [15, 69, 70], zh: [176, 177, 178, 179, 184], en: [159, 167] },
    axes: [
      range("单交换组", 10, 50, 5, 30, "组"),
      range("双交换组", 4, 24, 4, 12, "组"),
      choose("第二次涉及", ["原两条", "共用一条", "另两条", "四对等频"], 1),
    ],
    formula: String.raw`r=\frac{2T+4\,\mathrm{NPD}}{4(\mathrm{PD}+T+\mathrm{NPD})}`,
    solve: ([single, double, mode]) => {
      const rest = 100 - single - double;
      const [two, three, four] = [
        [double, 0, 0],
        [0, double, 0],
        [0, 0, double],
        [double / 4, double / 2, double / 4],
      ][mode];
      const pd = rest + two,
        t = single + three,
        npd = four,
        rec = 2 * t + 4 * npd;
      const second = [
        "仍为 2 与 3",
        "均为 1 与 3",
        "均为 1 与 4",
        "在 1 与 3、1 与 4、2 与 3、2 与 4 四对中等频",
      ][mode];
      const proof = table(
        "按两端组合复算",
        ["组数", "每组重组", "重组条数"],
        [
          ["亲二型 PD", [pd, 0, 0]],
          ["四型 T", [t, 2, 2 * t + "*"]],
          ["非亲二型 NPD", [npd, 4, 4 * npd + "*"]],
          ["全体", [100, "—", rec]],
        ],
      );
      return {
        prompt: `虚构 AB/ab 四分体共 100 组，每组四个产物都可读。按左端编号，1、2 来自 AB，3、4 来自 ab。两标记之间，${single} 组只交换一次，${double} 组交换两次，其余无交换。双交换组中第一次为 2 与 3，第二次${second}。没有其他变化。所有产物中两端重组的百分比是多少？填百分号前的数，保留一位小数。`,
        figure: pairs("按交换次数统计四分体", [
          ["无交换", rest + " 组"],
          ["单交换", single + " 组"],
          ["双交换", double + " 组"],
          ["首次配对", "2 与 3"],
          ["第二次", ["2 与 3", "1 与 3", "1 与 4", "四对等频"][mode]],
        ]),
        answer: rec / 4,
        unit: "%",
        tolerance: tol(1),
        hint: "先对照 AB、ab。只把两端变为 Ab 或 aB 的单体算作重组产物。",
        guide: [
          amount(
            "合计有多少条可读的单体产物？",
            400,
            "条",
            [0, 1, 2],
            "一组包含四个产物，即使没有交换也要进分母。",
            `4 × (${rest} + ${single} + ${double}) = 400 条。`,
          ),
          amount(
            "双交换组一共贡献多少条两端重组产物？",
            2 * three + 4 * four,
            "条",
            [2, 3, 4],
            "两条都换回来、只共用一条、完全换一对时，每组分别贡献 0、2、4 条。",
            `二线 ${two} 组、三线 ${three} 组、四线 ${four} 组，共 2 × ${three} + 4 × ${four} = ${2 * three + 4 * four} 条。`,
          ),
        ],
        steps: [
          `第一次由 2 和 3 交换，沿左端依次读到 AB、Ab、aB、ab。每个单交换组有两条重组，${single} 组贡献 ${2 * single} 条。无交换的 ${rest} 组都保留原组合。`,
          `第二次若仍由两条原线参与，两端复原。共用一条时仍有两条重组，另换两条时四条都重组。${mode === 3 ? "四对中有一对原线、两对共用一条、一对全换。" : ""}本次二、三、四线各 ${two}、${three}、${four} 组。`,
          `亲二型有 ${rest} + ${two} = ${pd} 组，四型有 ${single} + ${three} = ${t} 组，非亲二型有 ${npd} 组。分母按单体计为 4 × 100 = 400 条。`,
          `两端重组占 (2 × ${t} + 4 × ${npd}) ÷ 400 = ${(rec / 4).toFixed(1)}%。即使单个四线双交换组四条都重组，也不能把这一组当成整个群体。`,
        ],
        stepFigures: [
          tracks("按左端编号读产物", [
            ["原来", ["AB", "AB", "ab", "ab"]],
            ["一次后", ["AB", "Ab*", "aB*", "ab"]],
          ]),
          table(
            "第二次共用了几条",
            ["组数", "重组条数"],
            [
              ["二线", [two, 0]],
              ["三线", [three, 2 * three]],
              ["四线", [four, 4 * four]],
            ],
          ),
          tracks("三类四分体的代表", [
            ["PD × " + pd, ["AB", "AB", "ab", "ab"]],
            ["T × " + t, ["AB", "Ab*", "aB*", "ab"]],
            ["NPD × " + npd, ["Ab*", "Ab*", "aB*", "aB*"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[t + npd, "含重组产物的四分体比例与重组单体比例不同。四型里只有一半产物重组。"]],
      };
    },
  }),
  numeric({
    key: "C05-U02/x-centromere",
    title: "从有序八格读出着丝粒距离",
    intro:
      "四个减数分裂产物各再等分一次，相邻两格记录同一来源。若前四格与后四格各自一致，标记在第一次分裂就分开了。若每半都含两种标记，要到第二次分裂才分开。",
    boundary:
      "要求顺序完整、相邻成对且两种标记总数相等。按短区间至多一次交换近似，多次交换可能使图距偏低。打乱顺序后只剩四比四的总数，便失去分裂次序信息。",
    task: "在两种后分离排列之间挪动同样多的记录。比较它们各自的格序，再看图距是否改变。",
    metric: "标记到着丝粒的估计图距",
    refs: { slides: [15, 27], zh: [173, 174, 175, 184], guide: [109, 110] },
    axes: [
      range("记录总数", 100, 250, 50, 200, "组"),
      range("2∶2∶2∶2", 4, 40, 4, 36, "组"),
      range("2∶4∶2", 0, 40, 4, 20, "组"),
    ],
    formula: String.raw`d_{\rm cM}=50\frac{N_{2:2:2:2}+N_{2:4:2}}{N}`,
    solve: ([n, alternating, middle]) => {
      const late = alternating + middle,
        early = n - late,
        answer = (50 * late) / n;
      const proof = table(
        "按四个原始产物复算",
        ["组数", "产物数", "重组数"],
        [
          ["第一次", [early, 4 * early, 0]],
          ["第二次", [late, 4 * late, 2 * late + "*"]],
          ["全部", [n, 4 * n, 2 * late + "*"]],
        ],
      );
      return {
        prompt: `纸面记录中，四个有序减数分裂产物各自再等分一次，得到八格。${n} 组中，M 与 m 连续排列为 4∶4 的有 ${early} 组，2∶2∶2∶2 的有 ${alternating} 组，2∶4∶2 的有 ${middle} 组，反向排列已合并。顺序完整且无标记转变。按标记与着丝粒之间至多一次交换估计图距，单位 cM，保留两位小数。`,
        figure: bars("按相邻连续格数归类", "组", [
          ["4∶4", early],
          ["2∶2∶2∶2", alternating],
          ["2∶4∶2", middle],
        ]),
        unit: "cM",
        answer,
        tolerance: tol(2),
        hint: "先在第四格后分成两半。哪几种排列的每半都同时有 M 和 m？",
        guide: [
          decide(
            "2∶4∶2 中，前半与后半各包含什么？",
            ["各只有一种", "各有两种"],
            1,
            [2],
            "把中间四格拆成左右各两格。",
            "前半可读成 MMmm，后半为 mmMM。每半都还需要分离两种标记。",
          ),
          amount(
            "到第二次分裂才分离的一共有几组？",
            late,
            "组",
            [1, 2],
            "前四格里出现两种标记的两行都要计入。",
            `${alternating} + ${middle} = ${late} 组。`,
          ),
        ],
        steps: [
          `从第四格后分开看。${early} 组 4∶4 的每一半都只含一种标记，可归为第一次分裂分离。反向读图不改变判断。`,
          `其余两种每半都还有 M 和 m，均为第二次分裂分离。两类相加得 ${alternating} + ${middle} = ${late} 组，占 ${late}/${n}。`,
          `一次非姐妹单体交换只影响四条中的两条。八格中相邻两格又是同一产物的后代，不能当成八次独立观察。故重组产物为 2 × ${late} = ${2 * late} 份，总产物 ${4 * n} 份。`,
          `用重组产物的比例估短段图距，100 × ${2 * late} ÷ ${4 * n} ≈ ${answer.toFixed(2)} cM，等于第二次分裂分离百分数的一半。`,
        ],
        stepFigures: [
          tracks("前四格与后四格", [
            ["4∶4", ["M", "M", "M", "M", "m*", "m*", "m*", "m*"]],
            ["2∶2∶2∶2", ["M", "M", "m", "m", "M*", "M*", "m*", "m*"]],
            ["2∶4∶2", ["M", "M", "m", "m", "m*", "m*", "M*", "M*"]],
          ]),
          table(
            "哪次分裂才分开",
            ["排列", "组数"],
            [
              ["第一次", ["4∶4", early]],
              ["第二次", ["2∶2∶2∶2", alternating + "*"]],
              ["第二次", ["2∶4∶2", middle + "*"]],
            ],
          ),
          tree("后分离组的四条产物", late + " 组", [
            ["保留原组合", "每组 2 条", 2 * late + " 条"],
            ["换过来源", "每组 2 条", 2 * late + " 条"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [round(2 * answer, 6), "这是后分离组的百分数。每组只有两条单体参与了一次交换，图距还要折半。"],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U01/x-phase-pair",
    title: "双亲连锁相不同，四种表型怎样分",
    intro:
      "两个亲本都是 AaBb，给出 ab 的机会却可能相差很大。先找出两边都给 ab 的那一格，再利用每个位点隐性表型各占四分之一，逐步拼出四种表型。",
    boundary:
      "两位点完全显性，互不遮盖。每个亲本的互惠类型等频，配子随机结合，各类子代记录机会相同。两个亲本的相位或重组率不同，就要分别求出 ab 的概率。",
    task: "先让双亲都是相引相，再把一方换成相斥相。看看哪两格会一起减少，哪两格会一起增加。最后把两方重组率都调到 50%。",
    metric: "双显性表型的比例",
    refs: { slides: [7, 16, 17, 74], zh: [161, 162, 183], guide: [122] },
    axes: [
      choose("甲的连锁相", phases),
      choose("乙的连锁相", phases, 1),
      range("甲的重组率", 0, 50, 10, 20, "%"),
      range("乙的重组率", 0, 50, 10, 20, "%"),
    ],
    formula: String.raw`t=P_1(ab)P_2(ab),\qquad P(A\_B\_)=1-P(aa)-P(bb)+t`,
    solve: ([a, b, r, s]) => {
      const u = (a ? r : 100 - r) / 2,
        v = (b ? s : 100 - s) / 2,
        t = (u * v) / 100;
      const answer = 50 + t,
        one = 25 - t;
      const proof = table(
        "四种表型占比（%）",
        ["B 显性", "bb", "合计"],
        [
          ["A 显性", [answer.toFixed(2) + "*", one, 75]],
          ["aa", [one, t, 25]],
          ["合计", [75, 25, 100]],
        ],
      );
      return {
        prompt: `虚构亲本甲为 ${phases[a]}，重组率 ${r}%，乙为 ${phases[b]}，重组率 ${s}%。每对互惠配子等频，随机结合。A、B 各自完全显性，互不遮盖，子代均可观察。两个显性性状同时出现的比例是多少？填百分号前的数，保留两位小数。`,
        figure: pairs("两方各自的配子条件", [
          ["甲", phases[a]],
          ["甲重组率", r + "%"],
          ["乙", phases[b]],
          ["乙重组率", s + "%"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "从 100% 中扣掉 aa 与 bb 的比例时，哪一格被减了两次？",
        guide: [
          decide(
            "对甲而言，ab 属于哪一组？",
            ["亲本型", "重组型"],
            a ? 1 : 0,
            [0, 1],
            "看 ab 在甲的一条同源染色体上是否已经连在一起。",
            `在 ${phases[a]} 中，ab 是${a ? "重组型" : "亲本型"}，占 ${u}%。`,
          ),
          amount(
            "双方都给 ab 的概率为百分之几？保留两位小数。",
            t,
            "%",
            fourRows,
            "一方给 ab 还不够。分别求概率后，按随机结合相乘。",
            `${u}% × ${v}% = ${t}%。`,
            2,
          ),
        ],
        steps: [
          `甲的 ab 是${a ? "重组型" : "亲本型"}，占 ${a ? r : "(100 − " + r + ")"}% ÷ 2 = ${u}%。乙的 ab 是${b ? "重组型" : "亲本型"}，占 ${b ? s : "(100 − " + s + ")"}% ÷ 2 = ${v}%。各组都有两个互惠类型。`,
          `只有两方都给 ab 才得到 aabb。这一格占 ${u}% × ${v}% = ${t}%。单看一个位点时，aa 和 bb 各占 1/2 × 1/2 = 25%。`,
          `从 aa 行和 bb 列各扣除双隐性格，得到两类单显性各占 25% − ${t}% = ${one}%。`,
          `单显性两格和双隐性一格之外都是双显性。用容斥法复核，100% − 25% − 25% + ${t}% = ${answer.toFixed(2)}%。最后加回两次扣除的交集。`,
        ],
        stepFigures: [
          table("两方各类配子（%）", twoLocus, [
            ["甲", [u, 50 - u, 50 - u, u + "*"]],
            ["乙", [v, 50 - v, 50 - v, v + "*"]],
          ]),
          table(
            "先确定交集（%）",
            ["B 显性", "bb", "合计"],
            [
              ["A 显性", ["?", "?", 75]],
              ["aa", ["?", t + "*", 25]],
              ["合计", [75, 25, 100]],
            ],
          ),
          table(
            "两侧各扣一次交集（%）",
            ["B 显性", "bb"],
            [
              ["A 显性", ["?", one + "*"]],
              ["aa", [one + "*", t]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[t, "这是双隐性一格。求双显性还需从全体扣除两类单显性和双隐性。"]],
      };
    },
  }),
  numeric({
    key: "C05-U03/x-pooled-color",
    title: "只剩两种颜色，还能估重组率吗",
    intro:
      "四种配子有时只对应两种表型。若其中一种颜色能单独认出某一类配子，就能借助互惠等频补出它的另一半。关键是颜色保留了哪些组合信息。",
    boundary:
      "已知相位、互惠类型等频、各类记录机会相同。公式里的 f 指单个有色组合的频率。若颜色只跟 A 有关，AB 和 Ab 都有色，则有色比例恒为一半，无法反推出重组率。这个结论与两种颜色的名称无关。",
    task: "固定有色对应的组合，调换连锁相，观察有色一格何时对应亲本型。再对照只看 A 时能读出多少信息。",
    metric: "由颜色估计的重组率",
    refs: { slides: [10, 11, 29], zh: [183], en: [179, 181] },
    axes: [
      choose("连锁相", phases, 1),
      choose("唯一有色组合", twoLocus),
      range("总记录", 400, 800, 100, 500, "份"),
      range("有色占比偏离 25%", 2, 22, 2, 14, "个百分点"),
    ],
    formula: String.raw`r=2f_{\rm rec}=1-2f_{\rm par}`,
    solve: ([phase, index, n, offset]) => {
      const tag = twoLocus[index],
        partner = twoLocus[3 - index];
      const parental = phases[phase].split("/").includes(tag);
      const pct = 25 + (parental ? offset : -offset),
        count = (n * pct) / 100;
      const answer = parental ? 100 - 2 * pct : 2 * pct;
      const other = n / 2 - count;
      const groups = twoLocus.map((x, i) => (i === index || i === 3 - index ? count : other));
      const proof = table(
        "按互惠等频还原的份数",
        ["配子型", "表型", "估计份数"],
        twoLocus.map((g, i) => [
          g,
          [
            phases[phase].includes(g) ? "亲本" : "重组",
            i === index ? "有色" : "无色",
            groups[i] + (phases[phase].includes(g) ? "" : "*"),
          ],
        ]),
      );
      return {
        prompt: `虚构测交中，${phases[phase]} 与 ab/ab 组合。两种颜色由标记组合共同决定，只有杂合方给 ${tag} 时有色，其余均无色。${n} 份中有色 ${count} 份、无色 ${n - count} 份。各互惠类等频，各类观察机会相同。估计重组率，填百分号前的数，保留整数。`,
        figure: pairs("颜色是怎样合并的", [
          ["杂合方", phases[phase]],
          ["有色", tag + " " + count + " 份"],
          ["无色", n - count + " 份"],
        ]),
        answer,
        unit: "%",
        tolerance: 0,
        hint: "先判断有色一格是亲本型还是重组型。无色记录可能混合这两类。",
        guide: [
          decide(
            `有色的 ${tag} 属于哪一组？`,
            ["亲本型", "重组型"],
            parental ? 0 : 1,
            [0, 1],
            "将这一组合与斜线两边分别比较。",
            `${tag} ${parental ? "保留了" : "改变了"} ${phases[phase]} 原来的配对。`,
          ),
          amount(
            "只看有色一格，占全部记录的百分之几？",
            pct,
            "%",
            [1, 2],
            "无色三种组合也在分母中。",
            `${count} ÷ (${count} + ${n - count}) = ${pct}%。`,
          ),
        ],
        steps: [
          `另一方只给 ab，因此有色记录对应杂合方的 ${tag}。由 ${phases[phase]} 可知，${tag} 和 ${partner} 同属${parental ? "亲本型" : "重组型"}。`,
          `有色记录占 ${count}/${n} = ${pct}%。互惠的 ${partner} 虽然落在无色格里，估计也占 ${pct}%。两类合计 ${2 * pct}%。`,
          `${parental ? `两类亲本型占 ${2 * pct}%，从全部扣除得 r = 100% − ${2 * pct}% = ${answer}%。` : `这两类已经包括全部重组型，r = 2 × ${pct}% = ${answer}%。`}剩余两种组合估计各有 (${n} − ${2 * count}) ÷ 2 = ${other} 份。`,
          `若改为所有带 A 的配子都显色，AB 与 Ab 共 ${groups[0]} + ${groups[1]} = ${n / 2} 份。对任意重组率，亲本一半加重组一半总为 50%，这时颜色不能用于估计。`,
        ],
        stepFigures: [
          tracks("先找有色组合的互惠类", [
            ["亲本", phases[phase].split("/")],
            ["有色及互惠", [tag + "*", partner]],
          ]),
          tree("有色只能直接看到一格", n + " 份", [
            ["有色", tag, count + " 份"],
            ["无色", partner, "估 " + count + " 份"],
            ["无色", "另两类", "待分配"],
          ]),
          proof,
          table(
            "换成只按 A 合并",
            ["组成", "估计份数"],
            [
              ["有 A", ["AB + Ab", n / 2 + "*"]],
              ["无 A", ["aB + ab", n / 2]],
            ],
          ),
        ],
        proof,
        pitfalls: [[answer / 2, "这是一个重组型的占比。另一个互惠重组型也要计入。"]],
      };
    },
  }),

  reason({
    key: "C05-U04/x-eight-classes",
    title: "八类记录一定能排出三个标记吗",
    intro:
      "三点测交先把互惠组合放在一起，再逐对看哪些标记仍一起传递。只有三对都支持短段连锁，亲本组最多且最少组唯一时，才用最少组作为双交换候选，寻找中间位。",
    boundary:
      "这里把完整表当作课堂模型给出的精确比例。按短段近似，每段至多一次交换，最少组须与两段单交组清楚分开。实际样本的零格不等于理论概率为零，缺测更不能填零。",
    task: "从表乙切换到表庚，比较一对记为零与一对漏记有什么不同。再换纯系组合，观察互惠组怎样换行。",
    refs: { slides: [41, 50, 58, 91, 94], zh: [183, 184], guide: [120] },
    axes: [
      choose("记录表", ["甲", "乙", "丙", "丁", "戊", "己", "庚"]),
      choose("亲本两条来源", threePhases, 2),
    ],
    solve: ([mode, phase]) => {
      // A complementary pair is identified by the single marker flipped from ABC/abc.
      // Flipping any two markers gives the same unordered pair as flipping the third.
      const byFlip = [
        [150, 2, 20, 28],
        [150, 20, 0, 30],
        [150, 20, 28, 2],
        [90, 10, 90, 10],
        [50, 50, 50, 50],
        [160, 10, 10, 20],
        [150, 20, 0, 30],
      ][mode];
      const missing = mode === 6;
      const count = (i: number) => (missing && i === 2 ? "缺测" : byFlip[i]);
      const seen = threePhases.map((_, i) => count(i ^ phase));
      const rows = threePhases.map((s, i) => `${s} ${seen[i] === "缺测" ? "均缺测" : "各 " + seen[i] + " 份"}`);
      const pairsAB = ["AB", "AC", "BC"];
      const numerators = [
        2 * (byFlip[1] + byFlip[2]),
        2 * (byFlip[1] + byFlip[3]),
        2 * (byFlip[2] + byFlip[3]),
      ];
      const percentages = numerators.map((k) => k / 4);
      const allowed = mode < 3;
      const middle = ["A", "B", "C"][mode];
      const intervals = [
        [0, 1],
        [0, 2],
        [1, 2],
      ][mode];
      const rates = missing
        ? "B 单独改变的互惠组没有记录，连总数也不明，三个完整重组率都不能从已记的部分确定。"
        : pairsAB.map((g, i) => `${g} 为 ${numerators[i]}/400 = ${percentages[i]}%`).join("，") + "。";
      const why = allowed
        ? `三对都低于 50%。唯一最少组是 ${threePhases[(mode + 1) ^ phase]}，相对亲本只需翻转 ${middle}。`
        : [
            "AB 和 BC 都为 50%，只有 AC 显出连锁。B 没有可用的短段连接。",
            "三对均为 50%，八类等频，无法据此排成一条短段图。",
            "改变 A 和改变 B 的两组并列最少。两种中间位解释无法按题设区分。",
            "缺测的互惠组可能改变三对重组率及组间次序，不能把它当成实测零。",
          ][mode - 3];
      const order = ["B—A—C", "A—B—C", "A—C—B"][mode];
      const result = allowed
        ? `按短段近似得 ${order}，相邻图距约 ${percentages[intervals[0]]} 和 ${percentages[intervals[1]]} cM。整图反向等价。`
        : why;
      const grouped = table(
        "分别与亲本相比较",
        ["互惠组", "每类份数"],
        ["原配对", "改变 A", "改变 B", "改变 C"].map((s, i) => [s, [threePhases[i ^ phase], count(i)]]),
      );
      const fractions = table(
        "两两合并看重组",
        ["重组份数", "总数", "重组率"],
        pairsAB.map((g, i) => [
          g,
          missing ? [i === 1 ? numerators[i] : "?", "?", "?"] : [numerators[i], 400, percentages[i] + "%*"],
        ]),
      );
      const proof = allowed
        ? tracks("方向相反的两张等价图", [
            [
              "正向",
              [
                order[0],
                percentages[intervals[0]] + " cM",
                middle + "*",
                percentages[intervals[1]] + " cM",
                order[4],
              ],
            ],
            [
              "反向",
              [
                order[4],
                percentages[intervals[1]] + " cM",
                middle + "*",
                percentages[intervals[0]] + " cM",
                order[0],
              ],
            ],
          ])
        : table(
            "能确定到哪一步",
            ["每类份数", "与亲本差别"],
            threePhases.map((s, i) => [s, [seen[i], ["无", "A", "B", "C"][i ^ phase]]]),
          );
      return {
        prompt: `虚构三杂合方的两条来源是 ${threePhases[phase]}，测交另一方只给 abc。每行是两个互惠类，${rows.join("，")}。${missing ? "未另记总数。" : "把这些频率视为精确比例。"}按三对重组率都低于 50%、亲本组唯一最多、双交换组唯一最少的短段判据，能确定中间标记吗？若能，给出图序和两段近似图距。`,
        figure: table(
          "八类测交记录（份）",
          ["第一类", "份数", "第二类", "份数"],
          threePhases.map((s, i) => [
            "第" + (i + 1) + "对",
            [s.split("/")[0], seen[i], s.split("/")[1], seen[i]],
          ]),
        ),
        check: {
          ask: "按题设，能唯一指定中间位吗？",
          options: ["能", "证据不足"],
          answer: allowed ? 0 : 1,
          why,
        },
        steps: [
          `先认亲本 ${threePhases[phase]}，两类各 ${byFlip[0]} 份。互惠组的顺序可以对调，另外三组都可写成只改亲本的 A、B 或 C。${missing ? "记录不完整。" : "四对共 400 份。"}`,
          `以 AB 为例，只改变 A 或只改变 B 都使 AB 重组，只改变 C 不影响 AB。每组的两类均要计入。${rates}`,
          `${why}${allowed ? `沿相邻两段各换一次来源，两端恢复亲本组合，只有中间位改变。双交换候选共有 ${2 * byFlip[mode + 1]} 份，求相邻图距时要在两段各计一次。` : mode === 3 ? "AC 的短段图距可估为 10 cM，但 B 的位置仍未知。" : "先保留证据允许的范围，不强行排图。"}`,
        ],
        stepFigures: [grouped, fractions, proof],
        proof,
        result,
      };
    },
  }),
  reason({
    key: "C05-U06/x-linkage-groups",
    title: "用两点矩阵拼接连锁群",
    intro:
      "比较相邻短段的重组率，可以推断标记的先后顺序。即使两个远端标记直接比较时接近独立，只要另有标记把它们分别接上，就能用这些短段拼图。完全没有连接的标记只能暂时单列。",
    boundary:
      "按给定的理想两点频率判读，低于 50% 就连边。等于 50% 可能源自独立分配，也可能是同一染色体上相距很远。观测到的群数不能直接当作染色体条数。",
    task: "先看 DE 已有短段时 F 有没有归属。切换关于 F 的证据，再改变前三个标记中两端的位置，比较短段之和与两端重组率。",
    refs: { slides: [33, 34, 35, 68, 71, 95, 96], zh: [168, 169, 170], guide: [116, 117] },
    axes: [
      choose("前三对记录", ["甲", "乙", "丙"]),
      choose("F 的记录", ["两对 50%", "补到短段", "尚未测到"]),
      range("DE 重组率", 5, 9, 1, 7, "%"),
    ],
    solve: ([layout, f, de]) => {
      const [ab, ac, bc] = [
        [6, 14, 9],
        [14, 6, 9],
        [6, 9, 14],
      ][layout];
      const first = ["A—B—C", "A—C—B", "B—A—C"][layout];
      const joined = f === 1,
        df = joined ? de + 7 : f === 0 ? 50 : "—",
        ef = joined ? 8 : f === 0 ? 50 : "—";
      const mark = (v: string | number) => (v === "—" ? "缺测" : v + "%");
      const why = joined
        ? `EF 为 8%，DF 为 ${df}%，都有低于 50% 的连接。F 可与 D、E 归为一群。`
        : f === 0
          ? "F 和 D、E 的两项都是 50%，没有短段把它接入这一群。"
          : "DF、EF 尚未测量，空格不能解释为 50%，也不能凭空连线。";
      const proof = tracks("拼接相邻图距（cM）", [
        ["第一群", [first[0], "6", first[2] + "*", "9", first[4]]],
        ["第二群", joined ? ["D", String(de), "E*", "8", "F"] : ["D", String(de), "E"]],
        ...(!joined ? [["单列", ["F", f === 0 ? "无短段" : "缺资料"]] as [string, string[]]] : []),
      ]);
      return {
        prompt: `虚构两点矩阵以重组百分数表示，AB、AC、BC 依次为 ${ab}%、${ac}%、${bc}%，DE 为 ${de}%，DF 为${mark(df)}，EF 为${mark(ef)}。A、B、C 与 D、E、F 之间的各对均为 50%。忽略抽样误差，按短段近似拼接。F 有证据归入 D、E 所在群吗？已连接的标记怎样排序？`,
        figure: table(
          "两块矩阵的上三角（%）",
          ["第一对", "第二对", "第三对"],
          [
            ["A B C", ["AB " + ab, "AC " + ac, "BC " + bc]],
            ["D E F", ["DE " + de, "DF " + df, "EF " + ef]],
            ["跨组", ["均 50", "均 50", "均 50"]],
          ],
        ),
        check: {
          ask: "现在能把 F 接入 D、E 所在群吗？",
          options: ["暂时不能", "可以"],
          answer: joined ? 1 : 0,
          why,
        },
        steps: [
          `先把实测低于 50% 的标记相连。AB、AC、BC 都有连线，DE 也有 ${de}% 的短段。两组之间没有已知短段。${why}`,
          `前三个标记中，${first[0]} 和 ${first[4]} 的重组率最大，为 14%。按短段近似排成 ${first}，相邻图距相加约 6 + 9 = 15 cM。两端重组率少了 1 个百分点，符合双交换掩盖两端重组的方向。`,
          joined
            ? `第二群的两短段 DE、EF 约为 ${de}、8 cM，DF 直接观察到 ${df}%。按 D—E—F 拼接共约 ${de + 8} cM。两条图各自都可反向。`
            : `目前只画出 D—E 约 ${de} cM。F 暂时单列。${f === 0 ? "多次交换可能掩盖远端联系，不能由此断定 F 独占一条染色体。" : "补全记录之前，不能把空白算成一个新的连锁群。"}`,
        ],
        stepFigures: [
          table(
            "哪些标记已相连",
            ["依据", "连接"],
            [
              ["ABC", ["均低于 50%", "有"]],
              ["DE", [de + "%", "有"]],
              ["F 与 DE", [mark(ef), joined ? "有" : "未定"]],
            ],
          ),
          tracks("标记序和两端读数", [
            ["相邻图距", [first[0], "6 cM", first[2] + "*", "9 cM", first[4]]],
            ["两端重组", [first[0], "—", "14%", "—", first[4]]],
          ]),
          proof,
        ],
        proof,
        result: `前三点可排成 ${first}。${joined ? "另有 D—E—F。" : "另有 D—E，F 暂单列。"}记录是否充分，决定能画到哪一步。`,
      };
    },
  }),

  numeric({
    key: "C05-U06/x-ancestral-phase",
    title: "先从祖代定相，再数能判读的传递",
    metric: "母方重组率估计值",
    intro:
      "在这组虚构的伴 X 标记里，母亲从自己的双亲各得一条 X。先还原她的两条原始组合，再看每条子代记录能否分清母方给出的两个标记。只读出一个位点不够判断它们是否重组。",
    boundary:
      "两个标记都在 X 的非共有区，完全显性，只给子代表型。父方的显性标记会掩盖女儿的相应母源标记。这里按能否完整判读一组来计数，各组的母方传递规律相同。",
    task: "保持祖代不变，把父方 X 从 AB 改成 Ab，再改为 ab。比较能判读一个位点和两个位点时的分母。",
    refs: { slides: [82, 84], zh: [187], en: [182], guide: [116] },
    axes: [
      choose("外祖父的 X", twoLocus, 1),
      choose("父方的 X", twoLocus),
      range("儿子中较少两类的均数", 3, 15, 1, 6, "份"),
    ],
    formula: String.raw`\widehat r=\frac{N_{\rm recombinant}}{N_{\rm informative}}`,
    solve: ([gp, f, k]) => {
      const g = twoLocus[gp],
        other = twoLocus[3 - gp],
        dad = twoLocus[f],
        read = f === 3;
      const cis = gp === 0 || gp === 3;
      const boys = cis ? [35 - k, k + 1, k - 1, 45 - k] : [k + 1, 35 - k, 45 - k, k - 1];
      const girls = cis ? [14, 10, 8, 28] : [10, 14, 28, 8];
      const shown = [
        "AB 60",
        `AB ${girls[0] + girls[2]}、Ab ${girls[1] + girls[3]}`,
        `AB ${girls[0] + girls[1]}、aB ${girls[2] + girls[3]}`,
        twoLocus.map((x, i) => x + " " + girls[i]).join("、"),
      ][f];
      const rec = cis ? "Ab 和 aB" : "AB 和 ab",
        n = read ? 140 : 80;
      const total = 2 * k + (read ? 18 : 0),
        answer = (100 * total) / n;
      const why = read
        ? "父方只给 ab，女儿的两处显性标记均只能来自母方，两位都可读。"
        : `父方给 ${dad}，${["A 和 B 都掩盖了相应的母源标记", "A 掩盖了第一位，只能读出第二位", "B 掩盖了第二位，只能读出第一位"][f]}，女儿这一组不能完整定相。`;
      const proof = table(
        "按母源组合核对份数",
        ["儿子", "女儿可读", "类别"],
        twoLocus.map((x, i) => [
          x,
          [boys[i], read ? girls[i] : "—", i === gp || i === 3 - gp ? "亲本" : "重组*"],
        ]),
      );
      const daughterRows: [string, string][] = read
        ? [
            ["女 AB / Ab", girls[0] + " / " + girls[1]],
            ["女 aB / ab", girls[2] + " / " + girls[3]],
          ]
        : [["女儿", shown]];
      return {
        prompt: `虚构伴 X 记录，两标记在非共有区，A、B 完全显性。外祖父的 X 为 ${g}，外祖母两条 X 均为 ${other}。本代父方的 X 为 ${dad}。用大写表示显性表型、小写表示隐性。儿子 AB、Ab、aB、ab 各 ${boys.join("、")} 份，女儿各表型为 ${shown} 份，未列的为零。各组母方传递规律相同，只计能读全母方两标记的组。母方重组率估计为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("祖代来源和子代表型份数", [
          ["外祖父 X", g],
          ["外祖母两条 X", other + " / " + other],
          ["父方 X", dad],
          ["儿 AB / Ab", boys[0] + " / " + boys[1]],
          ["儿 aB / ab", boys[2] + " / " + boys[3]],
          ...daughterRows,
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先看母亲从外祖父得到哪条 X。不能先看哪两类少就把它们叫作重组型。",
        guide: [
          decide(
            "母亲的两个显性标记原本在同一条 X 上吗？",
            ["在同一条", "分在两条"],
            cis ? 0 : 1,
            [0, 1],
            "把外祖父和外祖母传给母亲的两条 X 并排写下。",
            `母亲是 ${g}/${other}，所以 ${rec} 才是重组组合。`,
          ),
          decide(
            "只凭表型，女儿这一组能同时读出母方的两个标记吗？",
            ["不能", "能"],
            read ? 1 : 0,
            read ? [2, 5, 6] : [2, 5],
            "父方给女儿一条 X，检查其上是否有显性标记。",
            why,
          ),
        ],
        steps: [
          `母亲的一条 X 来自外祖父，为 ${g}。外祖母无论给哪条，都是 ${other}。母亲原有 ${g}/${other}，所以重组型为 ${rec}。`,
          `儿子从父方得到 Y，两处标记都直接反映母方 X。共 ${boys.join(" + ")} = 80 份，重组型 ${k + 1} + ${k - 1} = ${2 * k} 份。`,
          `${why}${read ? "女儿共 60 份，重组型 10 + 8 = 18 份。" : "不把不可判读的 60 份当作亲本型。"}`,
          `汇总可判读记录，重组型 ${total} 份，分母 ${n} 份。重组率估计为 ${total} ÷ ${n} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          tracks("母方的两条来源", [
            ["来自外祖父", [...g]],
            ["来自外祖母", [...other]],
          ]),
          table(
            "儿子的母源组合",
            ["份数", "归类"],
            twoLocus.map((x, i) => [x, [boys[i], i === gp || i === 3 - gp ? "亲本" : "重组*"]]),
          ),
          table(
            "检查女儿的可读位点",
            ["父方标记", "母源可读"],
            [
              ["第一位", [dad[0], dad[0] === "a" ? "是" : "否"]],
              ["第二位", [dad[1], dad[1] === "b" ? "是" : "否"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [round(100 - answer, 6), "这个数对应原来的两种组合。重新看外祖父与外祖母分别给了母亲什么。"],
        ],
      };
    },
  }),

  numeric({
    key: "C05-U07/x-hidden-site",
    title: "用留下的互惠类夹定隐藏点",
    intro:
      "四个标记的先后已经给定，另有一个看不见的位置 H。每对互惠组合只有带小写来源 h 的一方进入统计。看大写区段从哪一端伸入，就能判断交换点在 H 的哪一侧。",
    boundary:
      "采用纸面模型，H 严格位于标记之间，全段至多一次交换，互惠类等频，除 H 被遮去外没有其他漏记。保留下来的分子和分母都只有原来的一半。若某一类缺测，可能只能给出较宽的区间。",
    task: "把三组记录依次展开，找出在哪一对相邻标记之间，既见左端大写，也见右端大写。再看计算 A 到 H 时应合并哪些行。",
    metric: "A 到隐藏点的图距",
    refs: { slides: [88, 89], zh: [185] },
    axes: [
      choose("记录表", ["甲", "乙", "丙"], 1),
      range("Abcd", 6, 16, 2, 8, "份"),
      range("第二种交换记录", 8, 18, 2, 12, "份"),
      range("可见总数", 200, 400, 100, 200, "份"),
    ],
    formula: String.raw`d_{AH}=100\,\frac{\sum n_{\text{左端大写}}}{N_{\text{可见}}}\ \mathrm{cM}`,
    solve: ([gap, x, y, n]) => {
      const letters = "ABCD",
        point = gap + 1;
      const counts = [x, y, 14, 6],
        rest = n - x - y - 20;
      const types = counts.map((_, i) =>
        i < point
          ? letters.slice(0, i + 1) + letters.slice(i + 1).toLowerCase()
          : letters.slice(0, i).toLowerCase() + letters.slice(i),
      );
      const left = counts.slice(0, point),
        span = left.reduce((s, v) => s + v, 0);
      const order = [...letters];
      order.splice(point, 0, "H");
      const answer = (span * 100) / n;
      const label = letters[gap] + " 与 " + letters[point];
      const proof = tracks("各段按可见总数换算（cM）", [
        [
          "图序",
          order.flatMap((g, i) =>
            i < 4 ? [g + (g === "H" ? "*" : ""), String(round((100 * counts[i]) / n, 2))] : [g],
          ),
        ],
        [
          "A 到 H",
          Array.from({ length: 9 }, (_, i) =>
            i === 0 ? "A" : i === 2 * point ? "H" : i === point ? answer.toFixed(2) + "*" : "—",
          ),
        ],
      ]);
      return {
        prompt: `虚构来源 ABCD 与 abcd，图序 A—B—C—D。大写来源另带 H，小写来源带 h，位置在某对相邻标记之间。全段至多一次交换，互惠类等频，只统计携带 h 的一方，均无漏记。可见 abcd 有 ${rest} 份，${types.map((g, i) => g + " 有 " + counts[i] + " 份").join("，")}。判断 H 落在哪一段，按重组百分数求 A 到 H 的图距，单位 cM，保留两位小数。`,
        figure: bars("只记录带 h 的一侧", "份", [
          ["abcd", rest],
          ...types.map((g, i): [string, number] => [g, counts[i]]),
        ]),
        answer,
        unit: "cM",
        tolerance: tol(2),
        hint: "可见的一侧在隐藏点必是小写来源。A 若是大写，沿途一定在哪里换过来源？",
        guide: [
          amount(
            "全部可见记录有几份？",
            n,
            "份",
            [0, 1, 2, 3, 4],
            "未换来源的 abcd 也要进入分母。",
            `${rest} + ${counts.join(" + ")} = ${n} 份。`,
          ),
          decide(
            "A 到 H 间有过交换的可见记录，左端应是哪一种？",
            ["小写 a", "大写 A"],
            1,
            [1, 2, 3, 4],
            "从 h 所在的小写来源往左回看。",
            "若左端为 A，走到 h 必须换一次来源。若左端为 a，在至多一次交换的条件下两者之间未发生交换。",
          ),
        ],
        steps: [
          `可见的一方带 h。保留原组合的 abcd 有 ${rest} 份，另有 ${counts.join("、")} 份，合计 ${n} 份。每个互惠组都少了同样的一半，计比例时不用单独加倍。`,
          `${types[gap]} 与 ${types[point]} 的大小写都在 ${label} 之间转换，但方向相反。前者在到达 h 前已换成小写，后者过了 h 才换成大写，所以 H 位于 ${label} 之间。`,
          `依次插入 H 得 ${order.join("—")}。A 到 H 之间有过交换的可见类为 ${types.slice(0, point).join("、")}，合计 ${left.length > 1 ? left.join(" + ") + " = " : ""}${span} 份。右端换成大写的类不在这个区间。`,
          `用未舍入的份数相除，A 到 H 约为 100 × ${span} ÷ ${n} ≈ ${answer.toFixed(2)} cM。H 紧邻的两段分别对应 ${counts[gap]} 和 ${counts[point]} 份，图上各段单独舍入。`,
        ],
        stepFigures: [
          table(
            "用左右两端判断方向",
            ["左端", "右端", "份数"],
            types.map((g, i) => [g, [g[0], g[3], counts[i]]]),
          ),
          tracks("同一个标记间隔的两种方向", [
            ["左侧有交换", [...types[gap]].map((v, i) => v + (i === gap ? "*" : ""))],
            ["右侧有交换", [...types[point]].map((v, i) => v + (i === point ? "*" : ""))],
          ]),
          table(
            "插入 H 后逐段归类",
            ["可见类", "份数", "计入 AH"],
            types.map((g, i) => [order[i] + "—" + order[i + 1], [g, counts[i], i < point ? "是*" : "否"]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [round(2 * answer, 6), "若把未见的互惠类补回，分母也要同步加倍。只把交换记录加倍会使图距偏大。"],
        ],
      };
    },
  }),
  numeric({
    key: "C05-U07/x-phase-self",
    title: "换一组亲本相，三隐性概率怎样变",
    intro:
      "三点图给定了四种交换情形的总量，具体配子落在哪一组还取决于原来的连锁相。沿 A—B—C 追踪 abc 用的是哪条来源，再从一对互惠型中分出这一种。",
    boundary:
      "两个配子来源有相同的相位、区间重组率与并发系数。各段至多一次交换，互惠等频，配子独立结合。已知的是区间重组率，不能把长段图距直接代入。",
    task: "先只切换三杂合方的相位，让 abc 依次来自亲本型、左段单交换、双交换和右段单交换。然后把并发系数调到零，看看哪一种途径消失。",
    metric: "自交后三隐性子代的比例",
    refs: { slides: [93, 100, 101, 102, 103], guide: [113, 114], zh: [184] },
    axes: [
      choose("三杂合方", threePhases, 1),
      range("AB 重组率", 10, 30, 10, 10, "%"),
      range("BC 重组率", 8, 20, 4, 20, "%"),
      range("并发系数占 1 的百分比", 0, 100, 25, 50, "%"),
    ],
    formula: String.raw`D=Cr_1r_2,\quad (P,L,D,R)=(1-r_1-r_2+D,r_1-D,D,r_2-D),\quad P(aabbcc)=P(abc)^2`,
    solve: ([p, l, r, c]) => {
      // Keep tenths of a percentage point until the last product.
      const d = (l * r * c) / 1000;
      const group = [1000 - 10 * l - 10 * r + d, 10 * l - d, d, 10 * r - d];
      const names = ["亲本型", "左单交", "双交换", "右单交"];
      const hap = group[p] / 20,
        answer = group[p] ** 2 / 40000;
      const source = [...threePhases[p].split("/")[0]].map((x) => (x === x.toLowerCase() ? "甲" : "乙"));
      const proof = table(
        "从配子到三隐性（%）",
        ["每对合计", "单类", "结合后"],
        [[names[p], [group[p] / 10, hap, answer.toFixed(4) + "*"]]],
      );
      const reciprocal = table(
        "八类配子各占多少（%）",
        ["互惠两类", "合计", "各占"],
        names.map((label, i) => [
          label,
          [threePhases[i ^ p], group[i] / 10, group[i] / 20 + (i === p ? "*" : "")],
        ]),
      );
      return {
        prompt: `纸面模型中，三杂合方 ${threePhases[p]} 自交，标记顺序为 A—B—C。两方的 AB、BC 段重组率分别为 ${l}%、${r}%，并发系数为 ${c / 100}。每段至多一次交换，互惠类型等频，两方配子独立结合。求子代中 aabbcc 的比例。填百分号前的数，保留四位小数。`,
        figure: pairs("相位和区间条件", [
          ["甲 / 乙", threePhases[p]],
          ["AB 段", l + "%"],
          ["BC 段", r + "%"],
          ["并发系数", c / 100],
        ]),
        answer,
        unit: "%",
        tolerance: tol(4),
        hint: "先把 abc 的每个字母在甲、乙上找到。从左到右，在哪个间隔换了来源？",
        guide: [
          decide(
            "要拼出 abc，两段都必须换来源吗？",
            ["两段都要", "不必两段都换"],
            p === 2 ? 0 : 1,
            [0],
            "把斜线左侧记为甲，右侧记为乙，写下三个小写字母的来源。",
            `a、b、c 依次来自 ${source.join("、")}，对应${names[p]}。`,
          ),
          amount(
            "两种双交换型合计占百分之几？保留一位小数。",
            d / 10,
            "%",
            [1, 2, 3],
            "先乘两段重组率，再乘并发系数。",
            `${l}% × ${r}% × ${c / 100} = ${d / 10}%。`,
            1,
          ),
        ],
        steps: [
          `将斜线左边记作甲，右边记作乙。组成 abc 的来源为 ${source.join("—")}。按相邻两位是否换来源，abc 属于${names[p]}。`,
          `双交换合计 ${l}% × ${r}% × ${c / 100} = ${d / 10}%。从两段各扣除它，左单交占 ${group[1] / 10}%，右单交占 ${group[3] / 10}%。剩下的亲本型占 ${group[0] / 10}%。`,
          `与 abc 互惠的是 ABC。两类合计 ${group[p] / 10}%，等分后单独的 abc 占 ${group[p] / 10}% ÷ 2 = ${hap}%。${hap === 0 ? "本题中这种交换情形的概率为零。" : ""}`,
          `双方都给 abc 才能组成 aabbcc。独立结合时 ${hap}% × ${hap}% = ${answer.toFixed(4)}%。相乘时先把两个百分数化成概率。`,
        ],
        stepFigures: [
          tracks("找出三个小写标记的来源", [
            ["甲", [...threePhases[p].split("/")[0]]],
            ["乙", [...threePhases[p].split("/")[1]]],
            ["abc", source.map((v) => v + "*")],
          ]),
          parts(
            "四种情形的总占比",
            "%",
            names.map((name, i) => [name, group[i] / 10]),
          ),
          reciprocal,
          proof,
        ],
        proof,
        pitfalls:
          hap === 0
            ? [[1.5625, "三个标记独立分配时才可直接把三个四分之一相乘。本题 abc 所在组没有贡献。"]]
            : [
                [
                  round(4 * answer, 6),
                  "一对互惠配子中只有 abc 符合要求。双方都要先各取这一对的一半，再把概率相乘。",
                ],
              ],
      };
    },
  }),
];
