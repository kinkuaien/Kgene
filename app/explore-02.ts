import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { table, tracks, tree, path, type Table } from "./frame-kit.ts";
import { pairs, bars, tol } from "./variant-kit.ts";
import { amount, decide } from "./guide.ts";
import { binomial, choose as combinations, cross, seq, sum } from "../labs/math.ts";

const percentInput = "填百分号前的数，保留两位小数。";
const percent = { unit: "%", tolerance: tol(2) };
const statistic = { unit: "", tolerance: tol(3) };
const decimal = (n: number, digits = 2) => String(+n.toFixed(digits));
const pct = (p: number, digits = 2) => (100 * p).toFixed(digits) + "%";

export const topics02: Topic[] = [
  reason({
    key: "C02-U01/x-read-origin",
    title: "一张卡能看出甲传了什么吗",
    intro:
      "同一位点上，斜线分隔两份拷贝。把甲记为 A/a，甲传出的版本是 A 或 a。后代卡片若只写两份的组合，来源顺序就消失了。若再只写花色，连有几份 A 也可能看不出来。",
    boundary:
      "只用一个常染色体位点，无新变异。题目要求每张卡都能还原甲的贡献。即使某些记录能定下来，也要检查其他可能的记录。",
    task: "固定甲为 A/a。先让乙为 aa，把记录从配子改到花色，再试试乙为 AA 时会丢掉哪条信息。",
    refs: { slides: [10, 42, 44, 52, 53], zh: [25, 26, 27, 49], guide: [30, 31] },
    axes: [choose("乙的组合", ["AA", "Aa", "aa"], 2), choose("卡片只记", ["甲的配子", "合子组合", "花色"], 2)],
    solve: ([other, layer]) => {
      const partner = ["AA", "Aa", "aa"][other];
      const view = ["来自甲的单个配子的版本", "合子的无序基因型", "子代的花色"][layer];
      const routes = cross("Aa", partner);
      const shown = routes.map(({ m, g }) => [m, g, g === "aa" ? "白" : "紫"][layer]);
      const left = [...new Set(shown.slice(0, 2))],
        right = [...new Set(shown.slice(2))];
      const shared = left.find((label) => right.includes(label));
      const details = `甲传 A 时可能记为${left.join("、")}，传 a 时可能记为${right.join("、")}。`;
      const why = shared
        ? `卡面写着“${shared}”时，甲传 A 或传 a 都说得通。`
        : "两组卡面没有相同的一项，每张卡都能归回唯一一组。";
      const proof = table(
        "同一张卡会落在两行吗",
        ["可能的卡面", "两行共有"],
        [
          ["甲传 A", [left.join("、"), shared ? shared + "*" : "无"]],
          ["甲传 a", [right.join("、"), shared ? shared + "*" : "无"]],
        ],
      );
      return {
        prompt: `虚构植物甲为 A/a，乙为 ${partner}。两方各传一份，正常分离、随机结合，无新变异。AA、Aa 开紫花，aa 开白花。每张卡只记${view}，不另记来源顺序。每一种可能的卡面都能唯一确定甲传的版本吗？`,
        figure: table(
          "记录的条件",
          ["已知内容"],
          [
            ["甲", ["A/a"]],
            ["乙", [partner]],
            ["卡面", [["甲的配子", "合子组合", "花色"][layer]]],
            ["紫花", ["AA、Aa"]],
            ["白花", ["aa"]],
          ],
        ),
        check: {
          ask: "能否从每张卡反推出甲传了什么？",
          options: ["每张都能", "有卡片无法区分"],
          answer: shared ? 1 : 0,
          why,
        },
        steps: [
          `甲有两种可能，分别是 A 和 a。乙${other === 1 ? "也能传 A 或 a" : "只能传 " + partner[0]}。先在各列保留两方的来路。`,
          (layer === 0
            ? "只读甲这一行，乙的来路不影响记录。"
            : layer === 1
              ? "合并两方的版本，Aa 与 aA 记在同一类。"
              : "先合并两份，再把 AA 和 Aa 都写成紫花。") + details,
          why +
            (shared
              ? "只需找到这一种重叠，就能否定每张都可还原。"
              : "这里能还原，依靠的是题设中的记录方式和已知条件。"),
        ],
        stepFigures: [
          tracks("四条等可能的来路", [
            ["甲传", routes.map((r) => r.m)],
            ["乙传", routes.map((r) => r.f)],
          ]),
          tracks("逐列对照卡面", [
            ["甲传", routes.map((r) => r.m)],
            ["合子", routes.map((r) => r.g)],
            ["卡面", shown.map((x) => (x === shared ? x + "*" : x))],
          ]),
          proof,
        ],
        proof,
        result: details + why,
      };
    },
  }),
  numeric({
    key: "C02-U02/x-extreme-group",
    title: "看过许多组才注意到的偏差",
    intro:
      "同学们各拿一份模拟分离记录。若只看预先指定的一组，问题是这组会不会越过事先画好的界线。若看完全部才挑出最偏的一组，就得问有多少机会至少出现一次越界。",
    boundary:
      "每组独立，使用相同的判据和已知的单组越界概率。不同组共用了记录，或者看过数据才改界线，下面的乘法便没有依据。单组概率也不能直接拿名义显著性水平代替。",
    task: "保持单组越界率不变，增加组数。比较指定一组越界和至少一组越界的机会。",
    metric: "至少一组越界的概率",
    refs: { slides: [22, 28, 38, 49], zh: [32, 33, 42, 43] },
    axes: [range("独立组数", 3, 21, 1, 20, "组"), range("单组越界率", 1, 10, 1, 5, "%")],
    formula: String.raw`P(\text{至少一组越界})=1-(1-p)^m`,
    solve: ([m, P]) => {
      const q = (100 - P) / 100,
        none = q ** m,
        hit = 1 - none;
      const proof = table(
        "指定一组与查看全部",
        ["未越界", "出现越界"],
        [
          ["指定一组", [100 - P + "%", P + "%"]],
          [m + " 组中", [pct(none), pct(hit) + "*"]],
        ],
      );
      return {
        prompt: `有 ${m} 份相互独立的模拟家系记录。按事先固定的界线，每份的分离比都有 ${P}% 的概率越界。看完所有记录，至少有一份越界的概率是多少？${percentInput}`,
        figure: pairs("统一的判据", [
          ["独立家系", m + " 组"],
          ["每组越界", P + "%"],
        ]),
        ...percent,
        answer: hit * 100,
        hint: "先想所有组都落在界线内，看看每组需同时满足什么条件。",
        guide: [
          amount(
            "每组不越界的概率是百分之几？",
            100 - P,
            "%",
            [1],
            "越界和不越界恰好覆盖全部结果。",
            `100% − ${P}% = ${100 - P}%。`,
          ),
          decide(
            "哪一种情况正好排除了至少一组越界？",
            ["所有组都未越界", "有一组未越界"],
            0,
            [0, 1],
            "每一组都得满足补事件。",
            "只要还有一组越界，就已经达到了题目要求。",
          ),
        ],
        steps: [
          `一组未越界的概率为 1 − ${P}% = ${100 - P}%。先把一组的两种结果分开。`,
          `各组独立，${m} 组都未越界的概率是 ${q}^${m}，约为 ${pct(none, 4)}。`,
          `从全部可能中扣掉这一项，1 − ${q}^${m} ≈ ${pct(hit)}。多组同时越界也只算一次。`,
        ],
        stepFigures: [
          table(
            "单组的两种结果",
            ["概率"],
            [
              ["越界", [P + "%"]],
              ["未越界", [100 - P + "%*"]],
            ],
          ),
          path(
            "沿未越界的分支相乘",
            [
              ["每组未越界", pct(q)],
              ["独立组数", m],
              ["全部 " + m + " 组", pct(none, 4)],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [m * P, "各组越界可以同时发生，直接相加会重复计入同一批结果。"],
          [P, "这是事先只看一组的机会。任意一组越界都满足题意。"],
        ],
      };
    },
  }),
  numeric({
    key: "C02-U03/x-selfing",
    title: "连续自交后还有多少杂合子",
    intro:
      "把每一代的 AA、Aa、aa 画成三栏。两种纯合亲本各自只留下同型后代。一个 Aa 家系里，平均一半为 Aa，余下的一半由 AA 和 aa 平分。",
    boundary:
      "这是大群体的理论比例。每个亲本对下一代的贡献相同，全部自交，正常分离、随机受精、各型等存活，无新变异或迁入。有限记录不一定每轮恰好减半。",
    task: "调节自交轮数，沿着 Aa 一列往下读。再看 A 的频率，解释杂合子减少时它为什么保持不变。",
    metric: "末代杂合子比例",
    refs: { slides: [33, 48, 49, 52, 53], guide: [38], en: [98, 99] },
    axes: [
      range("自交轮数", 1, 5, 1, 3, "轮"),
      range("初代 AA", 4, 36, 4, 20, "%"),
      range("初代 aa", 4, 36, 4, 20, "%"),
    ],
    formula: String.raw`H_t=H_0\,2^{-t},\qquad p_A=P_t(AA)+H_t/2`,
    solve: ([t, aaUpper, aaLower]) => {
      const initial = 100 - aaUpper - aaLower,
        final = initial / 2 ** t;
      const baseA = aaUpper + initial / 2;
      const rows: Table["rows"] = seq(t + 1).map((i) => {
        const h = initial / 2 ** i,
          increase = (initial - h) / 2;
        return [
          i === 0 ? "初代" : "第 " + i + " 轮",
          [aaUpper + increase, i === t ? h + "*" : h, aaLower + increase, baseA],
        ];
      });
      const proof = table("每轮的比例与频率（%）", ["AA", "Aa", "aa", "A 频率"], rows);
      return {
        prompt: `虚构植物群体初代只有 AA、Aa、aa 三型，AA 占 ${aaUpper}%，aa 占 ${aaLower}%。每轮全体自交，每个亲本贡献等量后代。假设正常分离、随机受精、等存活，无新变异或迁入。从初代起自交 ${t} 轮，预计末代 Aa 占百分之几？填百分号前的数，保留三位小数。`,
        figure: pairs("初代与经过的轮数", [
          ["AA", aaUpper + "%"],
          ["aa", aaLower + "%"],
          ["自交", t + " 轮"],
        ]),
        unit: "%",
        tolerance: tol(3),
        answer: final,
        hint: "先补出初代 Aa 的比例。想一想三种亲本中哪些能留下 Aa。",
        guide: [
          amount(
            "初代有百分之几是 Aa？",
            initial,
            "%",
            [0, 1],
            "三种基因型合在一起占全部。",
            `100% − ${aaUpper}% − ${aaLower}% = ${initial}%。`,
          ),
          decide(
            "每一轮有哪些亲本能留下 Aa？",
            ["只要带 A 就可以", "只有 Aa"],
            1,
            [0, 1, 2],
            "同一个亲本要能提供两种版本。",
            "AA 只传 A，aa 只传 a，只有 Aa 自交时能让两个不同的版本相遇。",
          ),
        ],
        steps: [
          `初代杂合子占 100% − ${aaUpper}% − ${aaLower}% = ${initial}%。每个 Aa 只有一半拷贝是 A，故初代 A 的频率为 ${aaUpper}% + ${initial}% ÷ 2 = ${baseA}%。`,
          "AA 和 aa 自交都保留原型。Aa 自交的四格中有两格是 Aa，另外各一格为 AA 和 aa。所以每轮杂合比例减半，减少的份额由两种纯合型平分。",
          `初代按第 0 轮计。经过 ${t} 轮，Aa 占 ${initial}% ÷ 2^${t} = ${final.toFixed(3)}%。两种纯合型各增加 ${(initial - final) / 2} 个百分点，A 的频率仍是 ${baseA}%。`,
        ],
        stepFigures: [
          table("补齐初代（%）", ["AA", "Aa", "aa"], [["初代", [aaUpper, initial + "*", aaLower]]]),
          tracks("每种亲本的四个等可能格", [
            ["AA", ["AA", "AA", "AA", "AA"]],
            ["Aa", ["AA", "Aa*", "Aa*", "aa"]],
            ["aa", ["aa", "aa", "aa", "aa"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[initial, "这是初代的比例。从初代走到下一代就已经有一次减半。"]],
      };
    },
  }),
  numeric({
    key: "C02-U03/x-family-evidence",
    title: "看不到隐性就算纯合吗",
    intro:
      "在显性的 F₂ 中，Aa 约占三分之二。但一张有限的测交记录即使全为显性，也可能出自 Aa。先求一个杂合家系留下隐性记录的概率，才知道有多少家系应当被认出来。",
    boundary:
      "每个家系只算一次。亲本来自独立的随机记录，各家观察数相同，给定亲本后子代独立。若每家记录数不同，不能一律代入平均数。检验针对这套记录规则。",
    task: "固定总家系数和见到隐性的家系数，改变每家的记录张数。看期望怎样向真实杂合亲本数靠近。",
    metric: "按家系记录计算的 χ²",
    refs: { slides: [45, 46, 47, 49, 90, 91], zh: [25, 26, 40, 41], en: [74, 83] },
    axes: [
      range("每家记录", 1, 5, 1, 3, "张"),
      range("总家系", 96, 192, 48, 96, "个"),
      range("见到隐性的家系", 32, 80, 4, 52, "个"),
    ],
    formula: String.raw`u=\frac{2}{3}(1-2^{-m}),\qquad \chi^2=\sum_i (O_i-E_i)^2/E_i`,
    solve: ([m, n, seen]) => {
      const carriers = (n * 2) / 3,
        miss = 1 / 2 ** m;
      const lost = carriers * miss,
        yes = carriers - lost,
        no = n - yes;
      const a = (seen - yes) ** 2 / yes,
        b = (n - seen - no) ** 2 / no,
        answer = a + b;
      const naive = (seen - carriers) ** 2 * (1 / carriers + 1 / (n - carriers));
      const verdict = (x: number) => (x > 3.841 ? "拒绝" : "不拒绝");
      const proof = table(
        "以家系为单位复算",
        ["观察", "期望", "贡献"],
        [
          ["见隐性", [seen, yes, decimal(a, 5)]],
          ["全显性", [n - seen, no, decimal(b, 5)]],
          ["合计", [n, n, answer.toFixed(3) + "*"]],
        ],
      );
      return {
        prompt: `在模拟 Aa 自交的显性 F₂ 中独立随机取 ${n} 份亲本记录。A 完全显性，各代正常分离、随机受精且等存活。每家有 ${m} 张与 aa 测交的子代卡，给定亲本后各张独立。其中 ${seen} 家至少见到一次隐性。按“见隐性”和“全显性”分家系，计入漏判，求未作连续性校正的 Pearson χ²。结果无量纲，保留三位小数。`,
        figure: pairs("每家只计一票", [
          ["亲本来源", "显性 F₂"],
          ["另一方", "aa"],
          ["每家张数", m],
          ["家系总数", n],
          ["见隐性", seen + " 家"],
        ]),
        ...statistic,
        answer,
        hint: "即使亲本是 Aa，也要看这几张卡有没有碰巧全部显性。",
        guide: [
          amount(
            "预计真实的 Aa 亲本有多少个？",
            carriers,
            "个",
            [0, 3],
            "显性 F₂ 中排除 aa 后还留下三格。",
            `AA 和 Aa 占 1∶2，预计 ${n} × 2/3 = ${carriers} 个亲本是 Aa。`,
          ),
          amount(
            "预计有多少个 Aa 家系的卡片全为显性？",
            lost,
            "个",
            [1, 2, 3],
            "Aa 与 aa 的一个子代表现显性的概率为 1/2。",
            `每家 ${m} 张都为显性的概率是 1/${2 ** m}，所以预计有 ${carriers} ÷ ${2 ** m} = ${lost} 个。`,
          ),
        ],
        steps: [
          `在显性 F₂ 中，AA 与 Aa 的理论比是 1∶2。${n} 家中预计 ${n - carriers} 家为 AA，${carriers} 家为 Aa。AA 与 aa 的后代只能是显性。`,
          `Aa 与 aa 的每个子代有一半机会显性。${m} 张全显性的概率是 1/${2 ** m}，预计漏掉 ${lost} 家。应见隐性的期望为 ${carriers} − ${lost} = ${yes} 家，全显性的期望为 ${no} 家。`,
          `两类观察数为 ${seen} 与 ${n - seen}。按各自期望加权，χ² = (${seen} − ${yes})²/${yes} + (${n - seen} − ${no})²/${no} ≈ ${answer.toFixed(3)}。`,
          `没有用数据估计参数，自由度为 1，0.05 水平临界值约为 3.841。按记录规则${verdict(answer)}模型。若误把见到隐性当成所有 Aa，χ² 会是 ${naive.toFixed(3)}，判断${verdict(naive) === verdict(answer) ? "恰巧相同" : "会反过来"}。`,
        ],
        stepFigures: [
          table(
            "按亲本分组",
            ["权重", "期望家数"],
            [
              ["AA", ["1/3", n - carriers]],
              ["Aa", ["2/3", carriers + "*"]],
            ],
          ),
          tree("两类亲本的记录去向", n + " 家", [
            ["AA", "全显性", n - carriers + " 家"],
            ["Aa", "全显性", lost + " 家"],
            ["Aa", "见隐性", yes + " 家"],
          ]),
          proof,
          table(
            "同一批记录的两种算法",
            ["期望见隐性", "χ²", "判断"],
            [
              ["计入漏判", [yes, answer.toFixed(3) + "*", verdict(answer)]],
              ["忽略漏判", [carriers, naive.toFixed(3), verdict(naive)]],
            ],
          ),
        ],
        proof,
        pitfalls:
          Math.abs(naive - answer) < 0.002
            ? [[a, "这是见到隐性一格的贡献，还应加上全显性一格。"]]
            : [[naive, "2/3 是真实杂合亲本的比例。只有它们的记录里出现隐性时才会被认出。"]],
      };
    },
  }),
  numeric({
    key: "C02-U04/x-visible-triple",
    title: "三项都显性，恰有两处杂合的机会多大",
    intro:
      "一格写成 Aa，可能来自甲传 A，也可能来自乙传 A。合并相同的基因型时要保留格数。已知三项都显性，就要在符合这条记录的格子里重新计算比例。",
    boundary:
      "三个位点独立分配，随机结合，完全显性，三项表现可分别辨认，各型等存活。每个位点画四个等权格，纯合亲本的两份拷贝即使相同也各占一行或一列。",
    task: "把 B 位点从 Bb × bb 换成 BB × bb。留意显性格数和显性格中杂合子所占的份额，哪一个发生了变化？",
    metric: "恰有两处杂合的条件概率",
    refs: { slides: [63, 65, 68, 70, 71, 77], zh: [31, 32, 49, 50], en: [82, 83] },
    axes: [
      choose("B 位点", ["Bb × bb", "Bb × Bb", "BB × Bb", "BB × bb"], 0),
      choose("C 位点", ["Cc × cc", "Cc × Cc", "CC × Cc", "CC × CC"], 2),
    ],
    formula: String.raw`P(H=2\mid D)=\frac{u_A h_B h_C+h_A u_B h_C+h_A h_B u_C}{v_A v_B v_C}`,
    solve: ([b, c]) => {
      const loci = ["A", "B", "C"];
      const first = ["Aa", ["Bb", "Bb", "BB", "BB"][b], ["Cc", "Cc", "CC", "CC"][c]];
      const second = ["Aa", ["bb", "Bb", "Bb", "bb"][b], ["cc", "Cc", "Cc", "CC"][c]];
      const facts = loci.map((l, i) => {
        const child = cross(first[i], second[i]).map((r) => r.g);
        const u = child.filter((g) => g === l + l).length;
        const h = child.filter((g) => g[0] !== g[1]).length;
        return { u, h, v: u + h, types: new Set(child).size, looks: u + h === 4 ? 1 : 2 };
      });
      const product = (a: number[]) => a.reduce((x, y) => x * y, 1);
      const gametes = (genotypes: string[]) => product(genotypes.map((g) => new Set(g).size));
      const genotypes = product(facts.map((f) => f.types)),
        looks = product(facts.map((f) => f.looks));
      const visible = product(facts.map((f) => f.v));
      const ways = loci.map((_, i) => facts.map((f, j) => (i === j ? f.u : f.h)));
      const terms = ways.map(product),
        hits = sum(terms),
        prob = hits / visible;
      const proof = table(
        "显性范围内的三条来路",
        ["各位点格数相乘", "合计"],
        [
          ...loci.map((l, i): Table["rows"][number] => [l + " 处纯合", [ways[i].join(" × "), terms[i]]]),
          ["恰两处杂合", [terms.join(" + "), hits]],
          ["三项都显性", [facts.map((f) => f.v).join(" × "), visible]],
          ["条件比例", [hits + " / " + visible, pct(prob) + "*"]],
        ],
      );
      return {
        prompt: `虚构记录的双亲为 ${first.join("")} × ${second.join("")}。三个位点正常分离、独立分配、随机结合，各型等存活。各处有一份大写版本就显性，三项可分别辨认。已知随机一个子代三项都显性，恰好两个位点杂合的概率是多少？${percentInput}`,
        figure: pairs(
          "两方的版本组合",
          loci.map((l, i) => [l + " 位点", first[i] + " × " + second[i]]),
        ),
        ...percent,
        answer: 100 * prob,
        hint: "在每处的四格中分别数出显性纯合和杂合。三项都显性时，剩下那处纯合只能是大写纯合。",
        guide: [
          decide(
            "合并相同基因型时，怎样保留各自的概率？",
            ["每种基因型各一票", "累计所有对应格"],
            1,
            [0, 1, 2],
            "先看 Aa × Aa 的两种杂合来路。",
            "四格中两格为 Aa，共占一半。合并标签时要把格数相加。",
          ),
          amount(
            "每处保留四个等权格，三处共 64 格。三项都显性的有几格？",
            visible,
            "格",
            [0, 1, 2],
            "各处先去掉小写纯合，再用乘法法则。",
            `独立分配，所以三项都显性占 ${facts.map((f) => f.v).join(" × ")} = ${visible} 格。`,
          ),
        ],
        steps: [
          `每个杂合位点给配子增加两种选择，纯合位点只有一种。甲、乙分别有 ${gametes(first)} 和 ${gametes(second)} 种配子。子代有 ${facts.map((f) => f.types).join(" × ")} = ${genotypes} 种基因型和 ${facts.map((f) => f.looks).join(" × ")} = ${looks} 种表型，种类之间未必等概率。`,
          `把各处的四格分成显性纯合 u、杂合 h 和隐性纯合。显性格数 v = u + h。事件 D 表示三项都显性，共有 ${facts.map((f) => f.v).join(" × ")} = ${visible} 个等权格。`,
          `用 H 表示杂合位点数。H = 2 时只余一处纯合。按这处在 A、B、C 分开，符合 D 的格数分别为 ${terms.join("、")}，三种情况互斥，共 ${hits} 格。`,
          `已知三项都显性，分母缩到 ${visible} 格。所求概率为 ${hits}/${visible} ≈ ${pct(prob)}。`,
        ],
        stepFigures: [
          table(
            "逐处数种类",
            ["甲配子", "乙配子", "基因型", "表型"],
            loci.map((l, i) => [
              l,
              [new Set(first[i]).size, new Set(second[i]).size, facts[i].types, facts[i].looks],
            ]),
          ),
          table(
            "各处四格保留多少",
            ["显纯 u", "杂合 h", "隐纯", "显性 v"],
            loci.map((l, i) => [l, [facts[i].u, facts[i].h, 4 - facts[i].v, facts[i].v + "*"]]),
          ),
          table(
            "唯一纯合处决定分支",
            ["A", "B", "C", "乘积"],
            ways.map((row, i) => [loci[i] + " 处纯合", [...row, terms[i] + "*"]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[(100 * hits) / 64, "分母用 64 得到的是两个条件同时成立的概率。题目已经告诉你三项都显性。"]],
      };
    },
  }),
  reason({
    key: "C02-U04/x-parent-pairs",
    title: "四格表能唯一确定双亲吗",
    intro:
      "先把两行相加看 B，把两列相加看 A。只要出现一个隐性子代，就能知道两方各传过一份小写版本。读到空格时，要先问这是理论上不可能，还是这一次恰好没见到。",
    boundary:
      "两处独立分配，完全显性，正常分离、随机结合、等存活，无新变异和误记。甲乙的次序固定。有限样本只判断能否出现，概率很小的候选也保留，不据此排名。",
    task: "让 B 处显隐比为 3∶1，A 处全显性。把同一张表从理论权重改为样本数，找出重新成为可能的双亲。",
    refs: { slides: [57, 58, 59, 60, 65], zh: [49], guide: [37], en: [81] },
    axes: [
      choose("表中数字", ["样本数", "理论权重"], 1),
      choose("A 处记录", ["全显性", "显隐各半"], 0),
      choose("B 处记录", ["全显性", "显隐 3∶1"], 1),
    ],
    solve: ([mode, a, b]) => {
      const exact = mode === 1,
        unit = exact ? "份权重" : "个子代";
      const aa = 32 * a,
        bb = 16 * b;
      const counts = [
        ((64 - aa) * (64 - bb)) / 64,
        ((64 - aa) * bb) / 64,
        (aa * (64 - bb)) / 64,
        (aa * bb) / 64,
      ];
      const aPairs = a ? ["Aa × aa"] : exact ? ["AA × aa"] : ["AA × aa", "Aa × aa"];
      const bPairs = b ? ["Bb × Bb"] : ["BB × BB", "BB × Bb", "Bb × BB", ...(exact ? [] : ["Bb × Bb"])];
      const total = aPairs.length * bPairs.length;
      const causeA = a
        ? "见到 aa，甲既显性又能传 a，只能是 Aa。"
        : exact
          ? "甲若为 Aa 就有一半 aa，与理论零格矛盾。"
          : "没见到 aa 仍容许甲为 Aa，虽然连续见到显性的概率很小。";
      const causeB = b
        ? "见到 bb，两方都显性又都能传 b，必须同为 Bb。"
        : exact
          ? "理论上不可能出现 bb，至少一方是 BB。甲乙谁是 BB 还不能确定。"
          : "即使两方都是 Bb，也可能碰巧没有 bb。四种有序搭配都保留。";
      const why =
        total === 1
          ? `两处都只剩一种有序搭配，双亲为 ${a ? "Aa" : "AA"}Bb × aaBb。`
          : `两处分别有 ${aPairs.length} 和 ${bPairs.length} 种有序搭配，共有 ${total} 对双亲能解释这张表。`;
      const proof = table(
        "把两处的候选配回双亲",
        ["甲", "乙"],
        aPairs.flatMap((x, i) =>
          bPairs.map((y, j): Table["rows"][number] => {
            const [a1, a2] = x.split(" × "),
              [b1, b2] = y.split(" × ");
            return ["组合 " + (i * bPairs.length + j + 1), [a1 + b1, a2 + b2]];
          }),
        ),
      );
      const describe = (pairs: string[], key: string) =>
        table(
          key + " 处仍可能的组合",
          ["甲", "乙"],
          pairs.map((s, i) => ["组合 " + (i + 1), s.split(" × ")]),
        );
      return {
        prompt: `模拟双亲甲为 A_B_，乙为 aaB_。下划线表示另一份未知，大写完全显性。两处正常分离、独立分配、随机结合、等存活，无新变异或误记。子代 A_B_、A_bb、aaB_、aabb 依次为 ${counts.join("、")}。${exact ? "这 64 份是精确理论权重，必须逐格吻合。" : "这是 64 个独立子代的观察数。只要求样本有可能出现。"}甲、乙的基因型能唯一确定吗？`,
        figure: table(
          exact ? "理论权重（共 64 份）" : "样本计数（共 64 个）",
          ["B_", "bb"],
          [
            ["A_", counts.slice(0, 2)],
            ["aa", counts.slice(2)],
          ],
        ),
        check: {
          ask: "符合这张表的有序亲本组合有几种？",
          options: ["唯一一种", "多于一种"],
          answer: total === 1 ? 0 : 1,
          why,
        },
        steps: [
          `把两列合起来，aa 这一行有 ${counts[2]} + ${counts[3]} = ${aa} ${unit}。乙为 aa。${causeA}`,
          `把两行合起来，bb 这一列有 ${counts[1]} + ${counts[3]} = ${bb} ${unit}。${causeB}`,
          (exact
            ? "两处独立，把保留的边际比例相乘，恰好还原四格理论权重。"
            : "两处独立，保留的搭配都能使每个有记录的格子获得正概率。观察为零的格子允许有正概率。") + why,
        ],
        stepFigures: [describe(aPairs, "A"), describe(bPairs, "B"), proof],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C02-U05/x-star-threshold",
    title: "达到指定把握要抽多少次",
    intro:
      "期望抽到两张星卡时，仍有可能只抽到一张，甚至一张也没有。想知道至少抽到两张的把握，要把这些未达标的情况都算进去。提高目标张数时，再看补事件多了哪些项。",
    boundary:
      "每次都从同一圈内等概率抽一张，放回后再独立抽。只讨论预先定好次数的抽卡游戏。单次概率小于 1 时，无论次数多大，都不能保证一定抽中。",
    task: "先用 16 张的圈、至少 2 张星卡和 80% 的把握。找出刚达标的一次，再把圈扩大到整副，比较分母的变化。",
    metric: "首次达到目标把握的次数",
    refs: { slides: [81, 83, 84, 87, 88], zh: [36, 37, 38], guide: [36], en: [82] },
    axes: [
      choose("可抽范围", ["圈内 8 张", "圈内 12 张", "圈内 16 张", "整副 36 张"], 2),
      range("至少要星卡", 2, 4, 1, 2, "张"),
      range("目标把握", 70, 95, 5, 80, "%"),
    ],
    formula: String.raw`P(X\ge k)=1-\sum_{j=0}^{k-1}\binom nj p^j(1-p)^{n-j}`,
    solve: ([set, k, target]) => {
      const size = [8, 12, 16, 36][set],
        d = size / 4,
        p = 1 / d,
        expected = k * d;
      const missed = (n: number) => seq(k).map((j) => combinations(n, j) * p ** j * (1 - p) ** (n - j));
      const chance = (n: number) => 1 - sum(missed(n));
      let n = k;
      while (chance(n) < target / 100) n++;
      const before = chance(n - 1),
        after = chance(n);
      const proof = table(
        "相邻两次跨过目标",
        ["未达标", "至少 " + k + " 张", "与目标比"],
        [
          [n - 1 + " 次", [pct(1 - before, 4), pct(before, 4), "< " + target + "%"]],
          [n + " 次", [pct(1 - after, 4), pct(after, 4) + "*", "≥ " + target + "%"]],
        ],
      );
      return {
        prompt: `36 张课堂卡中有 4 张星卡。${set === 3 ? "每次从整副 36 张中" : "圈内有 " + size + " 张，其中包括全部 4 张星卡。每次只从圈内"}等概率抽一张，放回后独立重抽，同一张可以重复计数。预先定好抽取次数，要使星卡至少出现 ${k} 次的概率达到或超过 ${target}%，最少抽多少次？填整数，单位为次。`,
        figure: pairs("每次抽卡的范围", [
          ["整副", 36 + " 张"],
          ["可抽", size + " 张"],
          ["范围内星卡", 4 + " 张"],
          ["至少出现", k + " 次"],
          ["目标把握", target + "%"],
        ]),
        answer: n,
        unit: "次",
        tolerance: 0,
        hint: "先求一次抽中星卡的概率，再把从 0 次到刚好少 1 次的情况全扣掉。最后别忘了检查前一个整数。",
        guide: [
          amount(
            "单次抽中星卡的概率化成 1/d，分母 d 是多少？",
            d,
            "",
            [1, 2],
            "分母只算允许抽到的卡。",
            `圈定范围内星卡占 4/${size} = 1/${d}。`,
          ),
          amount(
            "刚好没达标时，最多抽中几次星卡？",
            k - 1,
            "次",
            [3],
            "至少意味着恰好达到也算。",
            `未达标覆盖 0 到 ${k - 1} 次，恰好 ${k} 次已达标。`,
          ),
        ],
        steps: [
          `一次抽中星卡的概率是 4/${size} = 1/${d}。抽 ${expected} 次时，期望为 ${expected} × 1/${d} = ${k} 次，但至少抽中 ${k} 次的概率只有 ${pct(chance(expected))}。`,
          `固定抽 n 次。星卡恰出现 j 次有 C(n,j) 种位置安排，每种的概率为 (1/${d})^j × (${d - 1}/${d})^(n−j)。从 1 中扣去 j 为 ${seq(k).join("、")} 的各项才是达标概率。`,
          `逐次增加抽数，抽 ${n - 1} 次的未达标概率约为 ${pct(1 - before, 4)}，达标概率约为 ${pct(before, 4)}，低于 ${target}%。图中逐项显示近似值，求和保留原精度。`,
          `抽 ${n} 次时，达标概率约为 ${pct(after, 4)}，已达到 ${target}%。多抽一次不会让已经达标的记录倒退，前一次又未达标，所以最少抽 ${n} 次。`,
        ],
        stepFigures: [
          path(
            "先看期望达到目标时",
            [
              ["单次星卡", "1/" + d],
              ["抽数", expected + " 次"],
              ["期望星卡", k + " 次"],
              ["达标概率", pct(chance(expected))],
            ],
            [3],
          ),
          table(
            "补事件要包含哪些项",
            ["星卡数", "普通卡数"],
            seq(k).map((j) => ["第 " + (j + 1) + " 项", [j, j ? "n − " + j : "n"]]),
          ),
          table(
            "抽 " + (n - 1) + " 次的补事件",
            ["出现次数", "概率"],
            missed(n - 1).map((v, i) => ["第 " + (i + 1) + " 项", [i, pct(v, 5)]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[expected, "这个次数使期望命中数刚好等于目标张数，还要检查至少抽中这么多次的概率。"]],
      };
    },
  }),
  numeric({
    key: "C02-U05/x-stop-average",
    title: "抽到第一张星卡就停，怎样算平均比例",
    intro:
      "有的组一抽就停，有的组抽到上限也没见星卡。先算每组的星卡比例再取平均，短组和长组各占一票。把所有卡摊开再求比例，长组占的分量就更大。",
    boundary:
      "各组用相同的停止规则，抽取独立，单次概率固定。这里求每组比例的理论平均。合并统计讨论大量独立组的极限，有限次结果仍会波动。",
    task: "设单次概率为 50%，每组至多两张。沿三条路径分别计算比例，再增加上限，看哪一种比例的长期值等于单次概率。",
    metric: "各组等权的平均星卡比例",
    refs: { slides: [85, 86, 88], zh: [33, 34, 51], en: [82] },
    axes: [choose("单次星卡概率", ["20%", "40%", "50%", "60%", "80%"], 2), range("每组上限", 2, 6, 1, 2, "张")],
    formula: String.raw`E\!\left(\frac{X}{L}\right)=\sum_{i=1}^m \frac{p(1-p)^{i-1}}{i}`,
    solve: ([index, m]) => {
      const P = [20, 40, 50, 60, 80][index],
        p = P / 100,
        q = 1 - p;
      const first = seq(m).map((i) => q ** i * p),
        blank = q ** m,
        hit = 1 - blank;
      const weighted = first.map((v, i) => v / (i + 1)),
        mean = sum(weighted);
      const length = sum(first.map((v, i) => v * (i + 1))) + blank * m;
      const proof = table(
        "两种平均给谁相同权重",
        ["分子", "分母", "星卡比例"],
        [
          ["各组等权", [decimal(mean, 6), 1, pct(mean) + "*"]],
          ["逐张合并", [decimal(hit, 6), decimal(length, 6), P + "%"]],
        ],
      );
      const names = seq(m)
        .map((i) => "第 " + (i + 1) + " 张中")
        .concat("全未中");
      return {
        prompt: `模拟分组抽卡。每抽一张独立地以 ${P}% 的概率抽到星卡。各组一见星卡就停，最多抽 ${m} 张。先用组内星卡数除以该组实际抽数，全未中按零计，再给每组同样的权重。这个组内比例的理论平均是多少？${percentInput}`,
        figure: pairs("各组同一规则", [
          ["一次抽中", P + "%"],
          ["每组上限", m + " 张"],
          ["停止条件", "首中或到上限"],
          ["平均方式", "每组等权"],
        ]),
        ...percent,
        answer: 100 * mean,
        hint: "第 i 张才第一次抽中时，组内比例为 1/i。列出这条路径的概率，再想想哪条路径全程没有星卡。",
        guide: [
          amount(
            "直到第 2 张才首次抽中的概率是百分之几？",
            (P * (100 - P)) / 100,
            "%",
            [0, 1, 2],
            "第 1 张没有抽中，两次独立。",
            `先空后中，概率是 ${100 - P}% × ${P}% = ${(P * (100 - P)) / 100}%。`,
          ),
          decide(
            "第 1 张就抽中的一组，组内星卡比例为多少？",
            ["1", "上限的倒数"],
            0,
            [1, 2, 3],
            "这组抽了几张就停了？",
            "它只抽了一张且是星卡，所以组内比例为 1。",
          ),
        ],
        steps: [
          `第 i 张首次抽中的条件是前 i−1 张全空，第 i 张中。路径概率是 (${100 - P}%)^(i−1) × ${P}%。另有 ${m} 张全空的路径，概率为 ${pct(blank, 4)}。`,
          `记星卡数为 X、实际抽数为 L。第 i 张首次抽中时 X/L = 1/i，全空时为 0。逐条用路径概率乘组内比例，贡献之和为 ${weighted.map((v) => decimal(v, 6)).join(" + ")} + 0 ≈ ${pct(mean)}。图中只显示近似值，计算用原值。`,
          `若改为逐张合并，每组平均有 ${decimal(hit, 6)} 张星卡，平均抽 ${decimal(length, 6)} 张。大量组的合并比例趋于 ${decimal(hit, 6)} ÷ ${decimal(length, 6)} = ${P}%。先求组内比例时，一抽就中的短组权重更大，答案为 ${pct(mean)}。`,
        ],
        stepFigures: [
          tracks(
            "抽卡路径，横线表示已停",
            names.map((name, i) => [name, seq(m).map((j) => (j < i ? "空" : j === i ? "星*" : "—"))]),
          ),
          table(
            "每条路径对平均的贡献",
            ["路径概率", "组内比例", "贡献"],
            names.map((name, i) => [
              name,
              [pct(first[i] ?? blank, 4), i === m ? "0" : "1/" + (i + 1), pct(weighted[i] ?? 0, 4)],
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [P, "把许多组的所有卡合在一起，比例趋近这个值。每组等权时，先除以各组自己的抽数。"],
          [100 * hit, "这是组内至少出现一次星卡的概率。第 i 张才中时，这组对平均的比例是 1/i。"],
        ],
      };
    },
  }),
  numeric({
    key: "C02-U06/x-exact-tails",
    title: "同样偏或更偏，要算哪些结果",
    intro:
      "两类理论机会各半时，偏向哪一类都可能让人质疑模型。先在中心两侧找出同样远的格子，再把更远的也算上。单个格子的概率只回答了恰好看到这一项有多常见。",
    boundary:
      "样本量事先固定，记录彼此独立，零假设给出单次概率 1/2。此处按离中心的绝对距离定义双侧 P。换成不对称分布时，应先说明尾部规则。χ² 的右尾本身已计入两种方向。",
    task: "先看 8 次中甲有 7 次，再把观察数移回中心。检查两端何时相遇，以及正中这一格被算了几次。",
    metric: "精确双侧 P",
    refs: { slides: [89, 90, 91, 94], zh: [39, 40, 41, 49] },
    axes: [range("总记录数", 8, 20, 4, 8, "次"), range("甲比一半多", 0, 4, 1, 3, "次")],
    formula: String.raw`P=\sum_{|2j-n|\ge |2k-n|}\binom{n}{j}2^{-n}`,
    solve: ([n, d]) => {
      const mid = n / 2,
        k = mid + d,
        lo = n - k,
        total = 2 ** n;
      const cnt = seq(n + 1).map((j) => combinations(n, j));
      const lowEnd = d ? lo : mid - 1,
        highStart = n - lowEnd;
      const side = sum(cnt.slice(0, lowEnd + 1)),
        middle = total - 2 * side;
      const hits = 2 * side + (d ? 0 : middle),
        answer = hits / total;
      const interval = (start: number, end: number) => (start === end ? String(start) : start + " 至 " + end);
      const groups = [interval(0, lowEnd), interval(lowEnd + 1, highStart - 1), interval(highStart, n)];
      const proof = table(
        "按甲的次数分区",
        ["序列数", "纳入数"],
        [
          [groups[0], [side, side + "*"]],
          [groups[1], [middle, d ? 0 : middle + "*"]],
          [groups[2], [side, side + "*"]],
          ["合计", [total, hits]],
          ["双侧 P", [hits + "/" + total, pct(answer) + "*"]],
        ],
      );
      return {
        prompt: `一份模拟分离记录预先固定为 ${n} 次，每次独立，结果只能是甲或乙。零假设为甲、乙各占一半。观察到甲 ${k} 次，双侧取甲的次数离理论中心同样远或更远的全部结果。精确双侧 P 是多少？${percentInput}`,
        figure: pairs("模拟记录与零假设", [
          ["总次数", n],
          ["甲出现", k + " 次"],
          ["甲的理论机会", "1/2"],
        ]),
        ...percent,
        answer: 100 * answer,
        hint: "在 0 到总次数之间标出理论中心。圈出与观察值一样远的两端，再考虑中间的格子。",
        guide: [
          amount(
            "按先后顺序区分，全部等可能记录有多少种？",
            total,
            "种",
            [0, 2],
            "每一次都有两种选择，连续用乘法。",
            `${n} 次共有 2^${n} = ${total} 种序列。`,
          ),
          decide(
            "与观察值离中心同样远的格子怎样处理？",
            ["全部纳入，每格一次", "只计距离更大的格子"],
            0,
            [0, 1, 2],
            "题目包含同样远的情况。",
            "两端要包括边界。若两个边界落在同一格，该格只计一次。",
          ),
        ],
        steps: [
          `理论中心为 ${n} ÷ 2 = ${mid} 次，观察值离中心 ${d} 次。${mid < 5 ? "两类期望都小于 5，这里直接用精确法。" : "这里按题意直接用精确法，无需近似。"}单看甲恰为 ${k} 次，有 C(${n},${k}) = ${cnt[k]} 种序列。`,
          d
            ? `与 ${k} 对称的是 ${lo}。甲出现 ${groups[0]} 次或 ${groups[2]} 次都应纳入。中间 ${groups[1]} 次离中心更近，全部排除。`
            : `观察值就在中心 ${mid}。所有距离都至少为 0，所以左右两边都算，正中的 ${middle} 种序列也要算且只算一次。`,
          `把每一格的 C(${n},j) 相加。两侧各有 ${side} 种，${d ? "中间不计" : "另加中心的 " + middle + " 种"}，合计 ${hits} 种。双侧 P = ${hits}/${total} ≈ ${pct(answer)}。`,
        ],
        stepFigures: [
          path(
            "寻找镜像位置",
            [
              ["理论中心", mid + " 次"],
              ["甲出现", k + " 次"],
              ["距中心", d + " 次"],
              ["恰好这一格", cnt[k] + " 种"],
            ],
            [2],
          ),
          table(
            "按距中心的远近分组",
            ["甲出现次数", "是否纳入"],
            [
              ["左侧", [groups[0], "是*"]],
              ["中间", [groups[1], d ? "否" : "是*"]],
              ["右侧", [groups[2], "是*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [(100 * cnt[k]) / total, "这只算了恰好落在观察格的机会。检查镜像位置，并把所有更偏的格子也纳入。"],
        ],
      };
    },
  }),
  numeric({
    key: "C02-U06/x-class-fit",
    title: "三类、四类和八类该查哪一行",
    intro:
      "一个位点按基因型分三类，两项或三项独立的显隐性外观可以分四类或八类。总数固定后，知道前几类的计数，最后一类就被确定了。这一条约束决定了查表时要减去的自由度。",
    boundary:
      "类别预先划定，互斥且穷尽，记录独立，各格期望至少为 5，理论比例预先给定。若用同一批数据估计参数、事后并类或有理论零格，要另行确定检验方法和自由度。",
    task: "固定记录总数和偏差，切换分类。找出期望最小的格子，观察同样的计数差怎样改变它的贡献和整表判断。",
    metric: "Pearson χ²",
    refs: { slides: [70, 90, 91, 93, 97], en: [74, 82], guide: [37, 38, 39, 42] },
    axes: [
      choose("预设分类", ["三种基因型", "四种表型", "八种表型"], 2),
      range("记录总数", 320, 960, 128, 576, "条"),
      range("首末格偏差", 1, 24, 1, 10, "条"),
    ],
    formula: String.raw`E_i=\frac{Nw_i}{\sum_j w_j},\qquad\chi^2=\sum_i\frac{(O_i-E_i)^2}{E_i},\quad df=k-1`,
    solve: ([model, n, d]) => {
      const weights = [
        [1, 2, 1],
        [9, 3, 3, 1],
        [27, 9, 9, 9, 3, 3, 3, 1],
      ][model];
      const names = [
        ["AA", "Aa", "aa"],
        ["显显", "显隐", "隐显", "隐隐"],
        ["显显显", "显显隐", "显隐显", "隐显显", "显隐隐", "隐显隐", "隐隐显", "隐隐隐"],
      ][model];
      const total = sum(weights),
        df = names.length - 1,
        cut = [5.991, 7.815, 14.067][model];
      const e = weights.map((w) => (n * w) / total);
      const o = e.map((v, i) => v + (i === 0 ? -d : i === df ? d : 0));
      const contributions = e.map((v, i) => (o[i] - v) ** 2 / v),
        answer = sum(contributions);
      const reject = answer > cut;
      const proof = table(
        "用未舍入的贡献求和",
        ["数值", "依据"],
        [
          ["首格", [decimal(contributions[0], 6), d + "² / " + e[0]]],
          ["末格", [decimal(contributions[df], 6), d + "² / " + e[df]]],
          ["其余格", [0, "观察等于期望"]],
          ["χ²", [answer.toFixed(3) + "*", "各格相加"]],
          ["临界值", [cut, "df = " + df]],
          ["判断", [reject ? "拒绝" : "不拒绝", "α = 0.05"]],
        ],
      );
      return {
        prompt: `有 ${n} 条相互独立的虚构分离记录，类别固定且互斥穷尽。按 ${names.join("、")} 的顺序，理论比预先给定为 ${weights.join("∶")}，观察数为 ${o.join("、")}。没有从本表估计参数。求未作连续性校正的 Pearson χ²，结果无量纲，保留三位小数。`,
        figure: bars(
          "各类的实际记录数",
          "条",
          names.map((name, i) => [name, o[i]]),
        ),
        ...statistic,
        answer,
        hint: "每份理论权重对应多少条记录？用期望作分母，保留偏差为零的类别来确定自由度。",
        guide: [
          decide(
            "本次检验有多少个自由度？",
            [String(df + 1), String(df)],
            1,
            seq(df + 1),
            "总数固定会占去一条独立信息。",
            `${df + 1} 类只有总数这一条约束，自由度为 ${df + 1} − 1 = ${df}。`,
          ),
          amount(
            "按给定顺序，末类的期望是多少条？",
            e[df],
            "条",
            [df],
            "用末类权重除以权重总和，再乘总数。",
            `末类的理论概率为 1/${total}，对应 ${n}/${total} = ${e[df]} 条。`,
          ),
        ],
        steps: [
          `理论权重之和为 ${total}，每份对应 ${n} ÷ ${total} = ${n / total} 条。各类权重乘这个数得到期望，最小期望为 ${e[df]} 条。`,
          `首格有 ${o[0]} − ${e[0]} = −${d} 条偏差，末格有 ${o[df]} − ${e[df]} = ${d} 条偏差。其余各格观察等于期望。平方后分别除以对应期望，${model === 0 ? "两格的贡献相同" : "末格的期望小，贡献更大"}。`,
          `未舍入的各项相加，χ² = ${d}²/${e[0]} + ${d}²/${e[df]} ≈ ${answer.toFixed(3)}。偏差为零的类别仍参与分类，所以自由度为 ${df + 1} − 1 = ${df}。`,
          `在 0.05 水平，自由度为 ${df} 的右尾临界值约为 ${cut}。本次统计量${reject ? "超过临界值，拒绝给定比例模型" : "低于临界值，不拒绝给定比例模型。现有数据仍不足以证明模型为真"}。`,
        ],
        stepFigures: [
          table(
            "从理论权重到期望",
            ["权重", "期望"],
            names.map((name, i) => [name, [weights[i], e[i]]]),
          ),
          table(
            "按各格期望衡量偏差",
            ["观察", "期望", "偏差", "贡献"],
            names.map((name, i) => [
              name,
              [o[i], e[i], o[i] - e[i], contributions[i] ? decimal(contributions[i], 6) + "*" : 0],
            ]),
          ),
          path(
            "统计量和自由度",
            [
              ["首格贡献", decimal(contributions[0], 6)],
              ["末格贡献", decimal(contributions[df], 6)],
              ["χ²", answer.toFixed(3)],
              ["自由度", df],
            ],
            [2, 3],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [2 * d * d, "这是偏差平方的总和。每一项还需要除以本格的期望数。"],
          [contributions[df], "即使首格和末格的偏差刚好相反，两项平方后都要计入。"],
        ],
      };
    },
  }),
  reason({
    key: "C02-U07/x-pedigree-models",
    title: "一张系谱能排除哪些传递方式",
    intro:
      "父子都有斑纹，不能凭这一点认定儿子的斑纹来自父方。要问的是，在同一套亲本组合下，能不能同时解释儿子和女儿的记录。只要有一套解释成立，就暂时保留这个模型。",
    boundary:
      "只用虚构动物的单一标记。常规 XX、XY，伴性标记位于非同源区，完全外显，观察阶段一致，无新变异、误记或其他成因。没有给定各模型的先验权重，只讨论相容性。",
    task: "让父子有纹、母女无纹，找出同时相容的模型。再改动女儿的记录，查看父方传给女儿的 X 怎样约束判断。",
    refs: { slides: [102, 105, 107, 109, 112, 113, 114, 115], zh: [50, 51], en: [83], guide: [34, 35, 46] },
    axes: [
      choose("父方", ["无纹", "有纹"], 1),
      choose("母方", ["无纹", "有纹"], 0),
      choose("儿子", ["无纹", "有纹"], 1),
      choose("女儿", ["无纹", "有纹"], 0),
    ],
    solve: ([f, m, s, d]) => {
      const mark = (i: number) => (i ? "有纹" : "无纹");
      const any = s || d,
        both = s && d;
      const ad = !f && !m && any ? "双亲无纹却有后代有纹" : "";
      const ar = f && m && !both ? "双亲有纹却有后代无纹" : "";
      const xd =
        f && !d
          ? "有纹父方必传给女儿"
          : !m && s
            ? "无纹母方不能传有纹 X"
            : !m && !f && d
              ? "女儿没有有纹 X 的来源"
              : "";
      const xr =
        !f && d
          ? "有纹女儿需要父方有纹"
          : m && !s
            ? "有纹母方的儿子必有纹"
            : m && f && !d
              ? "女儿两份 X 均带标记"
              : "";
      const y = m || d ? "有 XX 个体有纹" : f !== s ? "父子纹样不一致" : "";
      const models = ["常显", "常隐", "伴 X 显", "伴 X 隐", "伴 Y"];
      const conflicts = [ad, ar, xd, xr, y];
      const keep = models.filter((_, i) => !conflicts[i]);
      const father = [
        f ? (both ? "AA 或 Aa" : "Aa") : "aa",
        f ? "aa" : any ? "Aa" : "AA 或 Aa",
        f ? "X¹Y" : "X⁰Y",
        f ? "X¹Y" : "X⁰Y",
        f ? "XY¹" : "XY⁰",
      ];
      const proof = table(
        "逐一核对父方和子代",
        ["判断", "父方可取", "冲突"],
        models.map((name, i) => [
          name,
          conflicts[i] ? ["排除", "—", conflicts[i]] : ["保留*", father[i], "无"],
        ]),
      );
      const why = `五种假设中有 ${keep.length} 种相容。${keep.join("、")}能解释全部记录。${keep.length === 1 ? "只有这一种相容。" : "还有多种可能，不能单凭这张图排序。"}`;
      const evidence = (start: number, end: number) =>
        table(
          start ? "性染色体的传递方向" : "核对常染色体两种假设",
          ["核对结果"],
          models.slice(start, end).map((name, i) => [name, [conflicts[i + start] || "相容*"]]),
        );
      return {
        prompt: `某虚构动物父方 XY、母方 XX，各有一个儿子 XY 和女儿 XX。父方${mark(f)}，母方${mark(m)}，儿子${mark(s)}，女儿${mark(d)}。斑纹由单一位点决定，完全外显，无新变异或误记。只考虑常染色体显性、常染色体隐性、伴 X 显性、伴 X 隐性、伴 Y 五种模型，伴性位点只在 X 或只在 Y 上。根据这四个个体，能否唯一确定遗传模型？`,
        figure: table(
          "两代的斑纹记录",
          ["XY", "XX"],
          [
            ["亲代", [mark(f), mark(m)]],
            ["子代", [mark(s), mark(d)]],
          ],
        ),
        check: {
          ask: "在限定的五种假设中能唯一确定传递方式吗？",
          options: ["只有一种相容", "有多种相容"],
          answer: keep.length === 1 ? 0 : 1,
          why,
        },
        steps: [
          `常显模型下 A 表示显性有纹，常隐模型下 a 表示隐性有纹。常显${ad ? "被排除，因为" + ad : "相容，父方可为 " + father[0]}。常隐${ar ? "被排除，因为" + ar : "相容，父方可为 " + father[1]}。在常显假设下，若有无纹子代，有纹亲本只能是杂合子。`,
          `用 ¹ 标出带纹样版本的性染色体，⁰ 表示不带。儿子的 X 只来自母方，女儿的两份 X 分别来自双亲。伴 X 显性${xd ? "被排除，因为" + xd : "可解释两名子代"}。伴 X 隐性${xr ? "被排除，因为" + xr : "也能解释这组记录"}。伴 Y 要求所有 XX 都无纹且父子一致，${y ? "这里" + y : "这里满足"}。`,
          `用同一对亲本核对两名子代。${why}表中父方的版本记号随模型解释，排除项不再分配基因型。`,
        ],
        stepFigures: [evidence(0, 2), evidence(2, 5), proof],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C02-U08/x-reported-rows",
    title: "只刊出有星卡的整行，比例会怎样",
    intro:
      "一行卡代表一组等长的模拟家系记录。简报按整行决定是否刊出，刊出的行里普通卡也会保留。即使每一张记录都完全准确，读者看到的星卡比例仍可能偏高。",
    boundary:
      "同一行各位置独立，单张概率固定，每行等长。先按原分布以达到门槛为条件抽一行，再在这一行等概率选一个位置。行长不同或逐张漏记时，分母需要重新推导。",
    task: "从每行四张、每张有 25% 机会带星开始。把刊出门槛从一张提高到两张，检查分子和分母各少了哪些行。",
    metric: "刊出行中随机一张带星的概率",
    refs: { slides: [49, 54, 121, 125, 126], zh: [42, 43], en: [83] },
    axes: [
      range("每行卡片", 3, 6, 1, 4, "张"),
      choose("单张星卡概率", ["25%", "50%", "75%"], 0),
      range("刊出至少需", 1, 2, 1, 1, "张"),
    ],
    formula: String.raw`P(\text{星}\mid K\ge r)=\frac{\sum_{j=r}^m jP(K=j)}{mP(K\ge r)}`,
    solve: ([m, index, r]) => {
      const P = [25, 50, 75][index],
        weights = binomial(m, P / 100);
      const keep = sum(weights.slice(r)),
        stars = sum(weights.map((w, k) => (k >= r ? k * w : 0))),
        slots = m * keep;
      const p = stars / slots;
      const proof = table(
        "按原来每行平均折算",
        ["星卡", "全部位置", "星卡比例"],
        [
          ["原记录", [decimal((m * P) / 100), m, P + "%"]],
          ["刊出部分", [decimal(stars, 6), decimal(slots, 6), pct(p) + "*"]],
        ],
      );
      return {
        prompt: `模拟简报每行有 ${m} 张卡，各位置独立，每张带星的概率是 ${P}%。一行至少有 ${r} 张星卡才整行刊出。按此条件从原分布随机取一行，再等概率选其中一张，它带星的概率是多少？${percentInput}`,
        figure: pairs("整行刊出的规则", [
          ["行长", m + " 张"],
          ["原星卡率", P + "%"],
          ["门槛", r + " 张星卡"],
          ["刊出内容", "整行所有卡"],
        ]),
        ...percent,
        answer: 100 * p,
        hint: "按一行有多少张星卡分类。每行只要刊出，就把整行的位置都计入分母。",
        guide: [
          amount(
            "没刊出的行最多含多少张星卡？",
            r - 1,
            "张",
            [2],
            "恰好达到门槛的行会刊出。",
            `未刊出的行只可能有 ${r === 1 ? "0" : "0 或 1"} 张星卡。`,
          ),
          decide(
            "一行恰有 " + r + " 张星卡时，分母计入多少个位置？",
            [r + " 个", m + " 个"],
            1,
            [0, 2, 3],
            "简报按整行刊出。",
            "一行只要达标，带星和不带星的位置都进入分母。",
          ),
        ],
        steps: [
          `设一行的星卡数为 K。恰有 j 张星卡的概率为 C(${m},j) × (${P}%)^j × (${100 - P}%)^(${m}−j)。扣去 ${r === 1 ? "零张" : "零张和一张"}的行，刊出概率约为 ${pct(keep, 5)}。`,
          `一行如有 j 张星卡并且刊出，就向分子贡献 j 张，向分母贡献 ${m} 个位置。按原来每行摊算，刊出的星卡平均约有 ${decimal(stars, 6)} 张，刊出位置平均约有 ${m} × ${decimal(keep, 7)} ≈ ${decimal(slots, 6)} 个。`,
          `把刊出的星卡数除以刊出位置数，保留原精度计算，得到 ${decimal(stars, 6)} ÷ ${decimal(slots, 6)} ≈ ${pct(p)}。${r === 1 ? "零张的行本来就没有星卡，去掉它们只会减小分母。" : "一张星卡的行也被略去，所以分子和分母都要扣减。"}`,
        ],
        stepFigures: [
          table(
            "每种行出现的机会",
            ["行概率", "是否刊出"],
            weights.map((w, k) => [k + " 张星卡", [pct(w, 5), k >= r ? "是*" : "否"]]),
          ),
          table(
            "平均每个原始行的贡献",
            ["刊出星卡", "刊出位置"],
            weights.map((w, k) => [k + " 张星卡", k >= r ? [decimal(k * w, 6), decimal(m * w, 6)] : [0, 0]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[P, "这是所有原记录的单张概率。只看刊出的整行时，分母里没有未刊出的行。"]],
      };
    },
  }),
];
