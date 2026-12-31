import { amount, decide } from "./guide.ts";
import { table, tree, tracks, parts as resultParts, bars as resultBars } from "./frame-kit.ts";
import { bars, parts, pairs, path } from "./variant-kit.ts";
import type { DrillBook } from "./drill-types.ts";
import { choose, cross, fmt, sum } from "../labs/math.ts";
import { branchTotals, familyEvidence, fitCounts, mergeTraits, twoTraits } from "../labs/mendel-math.ts";
import { division, inheritance, nondisjunction, ploidy } from "../labs/chromosome-math.ts";

const integer = (random: () => number, min: number, max: number) =>
  min + Math.floor(random() * (max - min + 1));
const hundredth = 0.00500001;
const percentInput = "填百分号前的数，保留两位小数。";

export const segregation: DrillBook = {
  "C01-U01": (random) => {
    const changeParent = random() < 0.5;
    const white = random() < 0.5;
    const total = 4 * integer(random, 8, 48);
    const partner = changeParent ? "aa" : "Aa";
    const mating = changeParent ? "让其中一株与一株白花豌豆杂交" : "仍用这两株紫花豌豆杂交";
    const color = white ? "白花" : "紫花";
    const cells = cross("Aa", partner);
    const whiteCells = cells.filter(({ g }) => g === "aa").length;
    const hits = white ? whiteCells : cells.length - whiteCells;
    const answer = (total * hits) / cells.length;
    return {
      guide: [
        decide(
          "原先那两株紫花亲本的基因型是什么？",
          ["AA × Aa", "Aa × Aa"],
          1,
          [0, 1],
          "把白花所需的两份 a 分别追到亲本。",
          "白花子代 aa 的两份 a 各来自一方。两株都开紫花，又都带 a，所以都是 Aa。",
        ),
        amount(
          `把每个新亲本传出的两份等位基因分别列开。四个等可能的格子里，${color}占几格？`,
          hits,
          "格",
          [2, 4],
          "即使同一亲本传出的两份相同，也要保留两个等可能位置。",
          `Aa × ${partner} 有 ${whiteCells} 格 aa，另有 ${4 - whiteCells} 格至少含一份 A。${color}对应 ${hits} 格。`,
        ),
      ],
      proof: table(
        "四格等可能，标出" + color + "的组合",
        partner === "Aa" ? ["A", "a"] : ["a ①", "a ②"],
        ["A", "a"].map((m, i) => [
          m,
          cells.slice(2 * i, 2 * i + 2).map(({ g }) => g + ((g === "aa") === white ? "*" : "")),
        ]),
      ),
      pitfalls: [
        [total - answer, "核对问的是哪一种花色。白花只在两份都是 a 时出现。"],
        [
          total * (changeParent ? (white ? 0.25 : 0.75) : 0.5),
          "检查第二次杂交的亲本是否改变，按本次给定的组合重新列配子。",
        ],
      ],
      figure: path("两次杂交的花色记录", [
        ["原亲本", "紫 × 紫"],
        ["原子代", "有白花"],
        ["新亲本", changeParent ? "紫 × 白" : "紫 × 紫"],
        ["新子代", `${total} 株`],
        ["目标", color],
      ]),
      prompt: `豌豆中 AA、Aa 开紫花，aa 开白花。两株紫花豌豆杂交，曾得到白花子代。现在${mating}。假设无突变、正常分离、随机受精，各型等存活。新一批 ${total} 株子代中，开${color}的期望株数是多少？填整数。`,
      unit: "株",
      answer,
      tolerance: 0,
      hint: "从原来那株白花子代的两份 a 入手，倒推两株紫花亲本各带什么。",
      steps: [
        "白花子代的两份 a 分别来自两株紫花亲本。两株亲本还各有一份 A，因此都是 Aa。",
        changeParent
          ? "白花亲本只能传 a，紫花亲本传 A 或 a 的机会各半。"
          : "两株 Aa 各有一半机会传 a，只有两方都传 a 才会得到白花子代。",
        `在 Aa × ${partner} 的 ${cells.length} 个等权格中，白花占 ${whiteCells} 格，紫花占 ${cells.length - whiteCells} 格。`,
        `期望株数为 ${total} × ${hits}/${cells.length} ＝ ${answer} 株。`,
      ],
    };
  },

  "C02-U03": (random) => {
    const wrinkled = random() < 0.5;
    const n = integer(random, 2, 14);
    const event = wrinkled ? "至少有一粒皱粒" : "全部平滑";
    const miss = (3 / 4) ** n;
    const answer = 100 * (wrinkled ? (2 / 3) * (1 - miss) : 1 / 3 + (2 / 3) * miss);
    return {
      guide: [
        amount(
          "在入选的平滑 F₂ 中，Aa 的条件概率是多少？",
          2 / 3,
          "",
          [0, 1],
          "先划去皱粒，再看还剩几个等可能的格子。",
          "原来的四格为 AA、Aa、Aa、aa。去掉 aa 后，三个入选格子中有两个 Aa，概率为 2/3。",
          4,
        ),
        amount(
          `如果这一株是 Aa，${n} 粒 F₃ 全部平滑的概率是多少？`,
          miss,
          "",
          [2, 3],
          "先固定亲本，再考虑连续出现平滑种子的机会。",
          `Aa 自交时每粒平滑的概率是 3/4。同株自交的 ${n} 粒都平滑的概率为 (3/4)^${n} ≈ ${miss.toFixed(5)}。`,
          5,
        ),
      ],
      proof: tree("同一株结出的种子共用亲本条件", "平滑 F₂", [
        ["AA", "1/3", wrinkled ? "不可能" : "全平滑"],
        ["Aa", "2/3", ((wrinkled ? 1 - miss : miss) * 100).toFixed(2) + "%"],
      ]),
      pitfalls: [
        [100 * (wrinkled ? 1 - miss : miss), "先核对是否把入选的平滑亲本都当作了 Aa。"],
        [
          100 * (wrinkled ? 1 - (5 / 6) ** n : (5 / 6) ** n),
          "这批种子来自同一株。先固定它的基因型，再考虑各粒的独立性。",
        ],
      ],
      figure: path("平滑种子的后代", [
        ["起点", "Aa 自交"],
        ["F₂", "平滑一粒"],
        ["该株", "自交"],
        ["F₃", `${n} 粒`],
      ]),
      prompt: `豌豆平滑 A 对皱褶 a 完全显性。从 Aa 自交所得的平滑 F₂ 种子中随机取一粒，种成植株后自交。各代正常分离、随机受精，各型等存活。给定亲本基因型后，各粒独立。观察该株结出的 ${n} 粒 F₃ 种子，${event}的概率是多少？${percentInput}`,
      unit: "%",
      answer,
      tolerance: hundredth,
      hint: "先在平滑种子中确定两种亲本的比例，再分别考虑同一株自交的整组结果。",
      steps: [
        "F₂ 中 AA、Aa、aa 占 1∶2∶1。只保留平滑种子后，AA 占 1/3，Aa 占 2/3。",
        `AA 自交一定全平滑。Aa 自交时每粒平滑的概率为 3/4，${n} 粒全平滑的概率为 (3/4)^${n}。`,
        wrinkled
          ? `只有 Aa 能产生皱粒，所求概率为 2/3 × [1 − (3/4)^${n}] ≈ ${answer.toFixed(2)}%。`
          : `合并两条路径，全平滑的概率为 1/3 + 2/3 × (3/4)^${n} ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },

  "C02-U04": (random) => {
    const partner = (["YyRr", "Yyrr", "yyrr"] as const)[integer(random, 0, 2)];
    const index = integer(random, 0, 3);
    const target = ["黄圆", "黄皱", "绿圆", "绿皱"][index];
    const total = 16 * integer(random, 6, 40);
    const { frequencies, all } = twoTraits(partner);
    const [yellowRound, yellowWrinkled, greenRound, greenWrinkled] = frequencies;
    const color = index < 2 ? yellowRound + yellowWrinkled : greenRound + greenWrinkled;
    const shape = index % 2 === 0 ? yellowRound + greenRound : yellowWrinkled + greenWrinkled;
    const answer = (total * frequencies[index]) / all.length;
    return {
      guide: [
        amount(
          `只看粒色，得到${target[0]}色的概率是多少？`,
          color / all.length,
          "",
          [0, 1, 3],
          "只写两株在 Y 位点的基因型，先不管粒形。",
          `Yy × ${partner.slice(0, 2)} 产生绿色 yy 的概率为 ${partner.startsWith("Yy") ? "1/4" : "1/2"}，所以${target[0]}色占 ${color / all.length}。`,
          2,
        ),
        amount(
          `再单独看粒形，得到${target[1]}粒的概率是多少？`,
          shape / all.length,
          "",
          [0, 1, 3],
          "只考察 R 位点，皱粒需要从双方各收到一份 r。",
          `Rr × ${partner.slice(-2)} 产生皱粒的概率为 ${partner.endsWith("Rr") ? "1/4" : "1/2"}，所以${target[1]}粒占 ${shape / all.length}。`,
          2,
        ),
      ],
      proof: resultBars(
        "按两种性状分成互斥的四组",
        "粒",
        ["黄圆", "黄皱", "绿圆", "绿皱"].map((v, j) => [v, (total * frequencies[j]) / all.length]),
        [index],
      ),
      pitfalls: [
        [(total * color) / all.length, "是否只筛了颜色？在已选的颜色中还要核对粒形。"],
        [(total * shape) / all.length, "是否只看了粒形？注意题目也限制了颜色。"],
      ],
      figure: pairs("粒色与粒形", [
        ["亲本一", "YyRr"],
        ["亲本二", partner],
        ["子代", `${total} 粒`],
        ["目标", target],
      ]),
      prompt: `豌豆 YyRr 与 ${partner} 杂交，黄色 Y 对绿色 y、圆粒 R 对皱粒 r 均完全显性。两位点独立分配，正常分离、随机受精，各型等存活。在 ${total} 粒子代种子中，${target}粒的期望数是多少？填整数。`,
      unit: "粒",
      answer,
      tolerance: 0,
      hint: "分别求出所需粒色和粒形的概率，再考虑同一粒种子同时满足两项的机会。",
      steps: [
        `按配子组合列出 ${all.length} 个等权格，黄圆、黄皱、绿圆、绿皱依次有 ${frequencies.join("、")} 格。`,
        `按颜色合并，${target[0]}色占 ${color}/${all.length}。按粒形合并，${target[1]}粒占 ${shape}/${all.length}。`,
        `两位点独立，${target}粒的概率为 ${color}/${all.length} × ${shape}/${all.length} ＝ ${frequencies[index]}/${all.length}。`,
        `期望数为 ${total} × ${frequencies[index]}/${all.length} ＝ ${answer} 粒。`,
      ],
    };
  },

  "C02-U05": (random) => {
    const k = integer(random, 1, 3);
    const n = integer(random, 4, 15);
    const { probability, paths } = branchTotals(n, k, 1 / 4, false);
    const answer = 100 * probability;
    return {
      guide: [
        amount(
          `从 ${n} 个位置中选 ${k} 个放皱粒，共有几种选法？`,
          paths,
          "种",
          [0, 1],
          "交换两粒皱粒的先后位置不会产生新的位置集合。",
          `只选位置，不计顺序。${k === 1 ? "任选一个位置" : k === 2 ? `${n} × ${n - 1} ÷ 2` : `${n} × ${n - 1} × ${n - 2} ÷ 6`}，共有 ${paths} 种。`,
        ),
      ],
      proof: table(
        "一种排列与全部排列",
        ["排法", "概率"],
        [
          ["固定顺序", [1, (answer / paths).toFixed(4) + "%"]],
          ["任意顺序", [paths + "*", answer.toFixed(2) + "%*"]],
        ],
      ),
      pitfalls: [
        [answer / paths, "一种固定顺序和恰有这么多粒并不相同。核对可以选哪些位置。"],
        [100 * paths * 0.25 ** k, "除这些皱粒外，余下的种子还必须满足什么条件？"],
      ],
      figure: pairs("皱粒计数条件", [
        ["观察", `${n} 粒`],
        ["恰有皱粒", `${k} 粒`],
        ["单粒皱褶", "1/4"],
      ]),
      prompt: `杂合豌豆 Aa 自交，子代种子只有平滑和皱褶两种外形。各粒相互独立，每粒为皱粒（aa）的概率均为 1/4。随机观察 ${n} 粒，恰有 ${k} 粒为皱粒的概率是多少？${percentInput}`,
      unit: "%",
      answer,
      tolerance: hundredth,
      hint: "先固定皱粒出现的位置，再数这样的选法有多少种。",
      steps: [
        `指定 ${k} 个位置为皱粒，其余 ${n - k} 个位置为平滑粒，这一排法的概率为 (1/4)^${k} × (3/4)^${n - k}。`,
        `从 ${n} 个位置选 ${k} 个，共有 C(${n}, ${k}) ＝ ${paths} 种互斥的排法。`,
        `合计概率为 ${paths} × (1/4)^${k} × (3/4)^${n - k} ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },

  "C02-U06": (random) => {
    const shift = integer(random, -8, 9);
    const base = integer(random, 18, 52);
    const purple = 3 * base + 2 - shift;
    const white = base + shift;
    const { n, expected, statistic } = fitCounts([purple, white], [3, 1], false)!;
    const [p, w] = expected;
    const square = (white - w) ** 2;
    const rounded = Number(fmt(statistic));
    const exact = Math.abs(statistic - rounded) < 1e-12;
    return {
      guide: [
        amount(
          "按假设比例，白花的期望数是多少？",
          w,
          "株",
          [0, 1],
          "先用全体株数求出比例中一份的大小，保留小数。",
          `白花占 1/4，期望为 (${purple} + ${white}) ÷ 4 = ${w} 株。`,
          1,
        ),
        amount(
          "白花这一项的分子，也就是观测数与期望数之差的平方，是多少？",
          square,
          "",
          [1],
          "先算白花的偏差，再平方。此处还没有除以期望数。",
          `白花的平方偏差为 (${white} − ${w})² = ${square}，紫花偏差方向相反，平方相同。`,
          2,
        ),
      ],
      proof: table(
        "各类用自己的期望数作分母",
        ["观察", "期望", "贡献"],
        [
          ["紫花", [purple, p, (square / p).toFixed(4)]],
          ["白花", [white, w, (square / w).toFixed(4)]],
        ],
      ),
      pitfalls: [
        [square / w, "两类的偏差平方相等，分母不同。检查是否把两类的贡献都加进去了。"],
        [square / p, "还要计入白花这一项，用该类的期望数作分母。"],
        [(2 * square) / n, "每个平方项应除以对应类别的期望数。核对是否误用了总数。"],
      ],
      figure: parts("子代花色实测数", "株", [
        ["紫花", purple],
        ["白花", white],
      ]),
      prompt: `独立观察一批豌豆子代，紫花 ${purple} 株、白花 ${white} 株。按事先给定的紫花与白花之比 3∶1，计算未作连续性校正的 Pearson χ² 统计量。中间结果不取整，最后保留两位小数。`,
      unit: "",
      answer: exact ? rounded : statistic,
      tolerance: exact ? 0 : hundredth,
      hint: "各类偏差要先平方，再除以该类的期望数，最后相加。",
      steps: [
        `共 ${purple} + ${white} ＝ ${n} 株。紫花期望数为 ${n} × 3/4 ＝ ${p}，白花期望数为 ${n} × 1/4 ＝ ${w}。`,
        `两类偏差分别为 ${purple - p} 和 ${white - w}，平方后均为 ${square}。`,
        `χ² ＝ ${square}/${p} + ${square}/${w} ${exact ? "＝" : "≈"} ${statistic.toFixed(2)}。`,
      ],
    };
  },

  "C02-U07": (random) => {
    const next = random() < 0.5;
    const n = integer(random, 2, 14);
    const evidence = familyEvidence(true, n, false);
    const answer = 100 * (next ? evidence.next : evidence.posterior);
    const question = next ? "下一株子代开白花" : "入选株为 Aa";
    return {
      guide: [
        amount(
          "尚未观察子代时，入选紫花株为 Aa 的概率是多少？",
          2 / 3,
          "",
          [0, 1],
          "只在紫花子代中比较纯合与杂合两种可能。",
          "四个等可能组合中，AA 一份，Aa 两份，aa 一份。紫花三份中有两份 Aa，初始概率为 2/3。",
          4,
        ),
        amount(
          `假定入选的是 Aa，连续 ${n} 株子代全开紫花的概率是多少？`,
          (3 / 4) ** n,
          "",
          [2, 3],
          "另一株也为 Aa。固定双亲后，每次受精独立。",
          `每株开紫花的概率为 3/4，整组记录出现的概率是 (3/4)^${n} ≈ ${((3 / 4) ** n).toFixed(5)}。`,
          5,
        ),
      ],
      proof: table(
        "全紫观察改变了两种亲本的相对权重",
        ["初始", "全紫概率", "更新后"],
        [
          ["AA", ["1/3", "100%", ((1 - evidence.posterior) * 100).toFixed(2) + "%"]],
          [
            "Aa",
            ["2/3", (100 * evidence.likelihood).toFixed(2) + "%", (100 * evidence.posterior).toFixed(2) + "%*"],
          ],
        ],
      ),
      pitfalls: [
        [
          100 * (next ? evidence.posterior : evidence.next),
          "区分入选亲本是 Aa 的概率与下一株白花的概率。后者还需要考虑传递。",
        ],
        [100 * (next ? 1 / 6 : 2 / 3), "这些是观察前的条件。检查全紫家系是否会改变两种亲本的相对权重。"],
      ],
      figure: path("紫花家系记录", [
        ["来源", "Aa × Aa"],
        ["入选", "紫花一株"],
        ["另一亲本", "Aa"],
        ["子代", `${n} 株全紫`],
      ]),
      prompt: `豌豆花色由一对等位基因控制，A 对 a 完全显性，只有 aa 开白花。从 Aa × Aa 的紫花后代中随机选一株，与固定的 Aa 植株杂交。无突变，正常分离、随机受精，各型等存活，给定亲本基因型后各次受精独立。这两株杂交，已观察的 ${n} 株子代全开紫花。据此，${question}的概率是多少？${percentInput}`,
      unit: "%",
      answer,
      tolerance: hundredth,
      hint: "比较入选株为 AA 或 Aa 时出现整组紫花记录的机会，用这条记录更新两种可能的权重。",
      steps: [
        "入选株本身开紫花，排除 aa 后，AA 与 Aa 的初始权重为 1∶2。",
        `若入选株为 AA，子代必为紫花。若为 Aa，${n} 株全紫的概率为 (3/4)^${n}。`,
        `记录更新后，AA 的权重仍为 1，Aa 的权重为 w ＝ 2 × (3/4)^${n}。`,
        next
          ? `只有入选株为 Aa 时才可能得到白花。所求概率为 w/(1 + w) × 1/4 ≈ ${answer.toFixed(2)}%。`
          : `用 Aa 的权重除以总权重，得到 w/(1 + w) ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },

  "C03-U01": (random) => {
    const wrinkled = integer(random, 15, 40);
    const pureRound = integer(random, 15, 40);
    const intermediate = integer(random, 30, 80);
    const round = pureRound + intermediate;
    const total = round + wrinkled;
    return {
      guide: [
        amount(
          "这批种子中，圆粒共有多少粒？",
          round,
          "粒",
          [0, 1],
          "先按外形分组，甲型也在圆粒中。",
          `总数减去皱粒数，得到 ${total} − ${wrinkled} = ${round} 粒圆粒。`,
        ),
      ],
      proof: resultParts(
        "按形态拆开圆粒，再加回皱粒",
        "粒",
        [
          ["圆粒甲型", pureRound],
          ["圆粒中间型", intermediate],
          ["皱粒", wrinkled],
        ],
        [1],
      ),
      pitfalls: [
        [round, "全部圆粒中还包含已经认出的甲型。"],
        [total - pureRound, "在扣除甲型之后，还要核对余下的种子是否都为圆粒。"],
      ],
      figure: bars("同批种子的观察数", "粒", [
        ["总数", total],
        ["皱粒", wrinkled],
        ["甲型", pureRound],
      ]),
      prompt: `同一批豌豆中，RR 和 Rr 都是圆粒，rr 是皱粒。镜检时，三者的淀粉粒形态依次为甲型、中间型、乙型。逐粒检查 ${total} 粒种子，外形为皱粒的有 ${wrinkled} 粒，镜检为甲型的有 ${pureRound} 粒。圆粒中有多少粒的淀粉粒形态为中间型？填整数。`,
      unit: "粒",
      answer: intermediate,
      tolerance: 0,
      hint: "把按外形归在一起的两种圆粒，再按镜检结果分开。",
      steps: [
        `扣除 ${wrinkled} 粒皱粒，圆粒共有 ${total} − ${wrinkled} ＝ ${round} 粒。`,
        `甲型的 ${pureRound} 粒都是 RR。其余圆粒均为中间型 Rr，共 ${round} − ${pureRound} ＝ ${intermediate} 粒。`,
      ],
    };
  },

  "C03-U02": (random) => {
    const excluded = integer(random, 1, 3);
    const alleles = integer(random, 4, 16);
    const heterozygotes = choose(alleles, 2);
    const homozygotes = alleles - excluded;
    const answer = heterozygotes + homozygotes;
    return {
      guide: [
        amount(
          "不计亲本来源的先后，杂合型共有多少种？",
          heterozygotes,
          "种",
          [0],
          "从全部等位基因中挑两种不同的，倒过来仍是同一个杂合型。",
          `有 ${alleles} × ${alleles - 1} 个有序配对。每对被数了两次，除以 2 后得到 ${heterozygotes} 种。`,
        ),
        amount(
          "纯合型中能存活的有多少种？",
          homozygotes,
          "种",
          [0, 1],
          "每种等位基因只能对应一个纯合型。",
          `每一种纯合致死的等位基因排除一种纯合型，余下 ${alleles} − ${excluded} = ${homozygotes} 种。`,
        ),
      ],
      proof: resultParts("存活基因型分为纯合与杂合", "种", [
        ["可存活纯合", homozygotes],
        ["杂合", heterozygotes],
      ]),
      pitfalls: [
        [alleles + heterozygotes, "核对是否仍然计入了题中排除的纯合类型。"],
        [2 * heterozygotes + homozygotes, "交换两份等位基因的顺序，得到的是新的基因型吗？"],
        [heterozygotes, "检查还有哪些纯合类型可以存活。"],
      ],
      figure: bars("等位基因种数", "种", [
        ["全部", alleles],
        ["纯合致死", excluded],
      ]),
      prompt: `在一个假设的二倍体豌豆群体中，某位点有 ${alleles} 种等位基因，所有组合都能形成合子。其中 ${excluded} 种等位基因各自在纯合时致死，其余基因型均可存活。交换两份等位基因的亲本来源算同一种，存活植株在该位点最多有多少种基因型？填整数。`,
      unit: "种",
      answer,
      tolerance: 0,
      hint: "分开数纯合型和杂合型，注意哪些组合在计数前已被排除。",
      steps: [
        `每种等位基因各对应一种纯合型，能存活的有 ${alleles} − ${excluded} ＝ ${homozygotes} 种。`,
        `杂合型任选两个不同版本，不区分次序，共 ${alleles} × ${alleles - 1} ÷ 2 ＝ ${heterozygotes} 种。`,
        `两类合计 ${homozygotes} + ${heterozygotes} ＝ ${answer} 种。`,
      ],
    };
  },

  "C03-U03": (random) => {
    const testCross = random() < 0.5;
    const mating = testCross ? "AaBb 与 aabb 测交" : "AaBb 自交";
    const total = 16 * integer(random, 5, 36);
    const { labels, weights, totals, denominator } = mergeTraits(1, testCross); // 香豌豆花色互补
    const white = totals[1];
    const answer = (total * white) / denominator;
    return {
      guide: [
        amount(
          "从两个位点都能获得显性等位基因的子代占多大比例？",
          weights[0] / denominator,
          "",
          [0, 1],
          "先求 A_ 和 B_ 各自的概率，再利用两位点独立这一条件。",
          `${testCross ? "测交时每个位点出现显性因子的概率都是 1/2，联合概率为 1/2 × 1/2 = 1/4" : "自交时每个位点出现显性因子的概率都是 3/4，联合概率为 3/4 × 3/4 = 9/16"}。这一组开紫花。`,
          4,
        ),
      ],
      proof: resultParts(
        "把缺少任一显性因子的组合归为白花",
        "株",
        [
          ["紫花", total - answer],
          ["白花", answer],
        ],
        [1],
      ),
      pitfalls: [
        [total - answer, "是否算成了同时含两种显性因子的紫花比例？"],
        [total / denominator, "白花包括缺少其中任一显性因子的组合。只数双隐性会漏项。"],
      ],
      figure: pairs("互补花色模型", [
        ["亲本", "AaBb"],
        ["交配", testCross ? "与 aabb 测交" : "自交"],
        ["子代", `${total} 株`],
        ["目标", "白花"],
      ]),
      prompt: `在香豌豆花色互补模型中，至少有一个 A 且至少有一个 B 才开紫花，其余均开白花。让 ${mating}，两位点独立分配，正常分离、随机受精，各型等存活。观察 ${total} 株子代，白花的期望株数是多少？填整数。`,
      unit: "株",
      answer,
      tolerance: 0,
      hint: "先按两个位点各自是否含显性版本分成四组，再合并花色相同的组。",
      steps: [
        `${mating}，按 ${labels.join("、")} 的顺序，四组份数为 ${weights.join("∶")}，下划线表示任一等位基因。`,
        `只有第一组为紫花。白花共有 ${weights.slice(1).join(" + ")} ＝ ${white} 份，占 ${white}/${denominator}。`,
        `白花的期望株数为 ${total} × ${white}/${denominator} ＝ ${answer} 株。`,
      ],
    };
  },

  "C04-U02": (random) => {
    const first = random() < 0.5;
    const n = integer(random, 3, 18);
    const count = integer(random, 2, 9);
    const stage = first ? "减Ⅰ" : "减Ⅱ";
    const perCell = division(true, first ? 2 : 3, false).cells.length;
    const products = count * perCell;
    const answer = products * n;
    return {
      guide: [
        amount(
          `${stage}结束时，合计有多少个产物细胞？`,
          products,
          "个",
          [1, 2],
          "先数一个初级细胞在这个时点已经完成几次分裂。",
          `${stage}结束时，一个初级细胞对应 ${perCell} 个产物，共有 ${count} × ${perCell} = ${products} 个。`,
        ),
        amount(
          "每个产物细胞中有多少条染色体？",
          n,
          "条",
          [0, 2],
          "同源染色体在哪一次分裂中分开？连在一起的姐妹染色单体只算一条。",
          `减Ⅰ已经使每个子细胞得到每对同源染色体中的一条。${first ? "此时姐妹染色单体仍相连。" : "减Ⅱ分开姐妹染色单体，每个子细胞各得其中一份。"}每个产物有 ${2 * n} ÷ 2 = ${n} 条。`,
        ),
      ],
      proof: tracks("每个初级细胞的产物，各含 " + n + " 条染色体", [
        ["产物", Array.from({ length: perCell }, (_, j) => String(j + 1))],
        ["条数", Array.from({ length: perCell }, () => n + "*")],
      ]),
      pitfalls: [
        [products, "按细胞数和每个细胞的染色体条数核对单位。"],
        [answer / count, "检查是否只合计了一个初级细胞的全部产物。"],
        [
          first ? answer * 2 : answer / 2,
          "先对照计数时点。减Ⅰ与减Ⅱ结束时的产物数不同，别把姐妹单体分别计为两条染色体。",
        ],
      ],
      figure: pairs("减数分裂计数条件", [
        ["2n", `${2 * n} 条`],
        ["初级细胞", `${count} 个`],
        ["计数时点", `${stage}结束`],
      ]),
      prompt: `某二倍体物种 2n ＝ ${2 * n}。同时追踪 ${count} 个初级细胞的正常减数分裂，保留全部产物。仍连在一起的姐妹染色单体按一条染色体计。${stage}结束、胞质刚分开时，全部产物合计有多少条染色体？填整数。`,
      unit: "条",
      answer,
      tolerance: 0,
      hint: "先跟踪一个初级细胞，分别数清该阶段有几个产物、每个产物含几条染色体。",
      steps: [
        `减Ⅰ分离同源染色体，每个产物有 ${2 * n} ÷ 2 ＝ ${n} 条染色体，姐妹染色单体仍相连。`,
        first
          ? `每个初级细胞产生 ${perCell} 个子细胞，共 ${count} × ${perCell} ＝ ${products} 个。`
          : `减Ⅱ分开姐妹，每个产物仍有 ${n} 条染色体。两轮分裂共产生 ${count} × ${perCell} ＝ ${products} 个细胞。`,
        `全部产物合计 ${products} × ${n} ＝ ${answer} 条染色体。`,
      ],
    };
  },

  "C04-U05": (random) => {
    const onlyXY = random() < 0.5;
    const total = 4 * integer(random, 8, 52);
    const cells = inheritance("X 隐性", 1, 0).rows.flat();
    const group = onlyXY ? cells.filter((cell) => cell.son) : cells;
    const hits = group.filter((cell) => cell.son && cell.expresses).length;
    const answer = (total * hits) / group.length;
    const question = onlyXY
      ? `已知有 ${total} 个 XY 子代，其中预计有多少个表现该标记？`
      : `在全部 ${total} 个子代中，预计有多少个既是 XY 又表现该标记？`;
    return {
      guide: [
        amount(
          "把两方各自的两类配子列成四个等可能组合。题目的统计范围包含几格？",
          group.length,
          "格",
          [0, 1, 2],
          "分清已知是 XY 的子代与全部子代。",
          onlyXY
            ? "只看 XY 子代，另一方必须传来 Y。与两类含 X 的配子相配，留下两格。"
            : "从全部子代出发，X⁺ 和 Y 两类配子都保留，两行各有两格，共四格。",
        ),
      ],
      proof: table(
        onlyXY ? "只在 XY 中计数" : "两类父源配子都要计入",
        ["X⁺", "Xᵐ"],
        onlyXY
          ? [["Y", ["X⁺Y", "XᵐY*"]]]
          : [
              ["X⁺", ["X⁺X⁺", "X⁺Xᵐ"]],
              ["Y", ["X⁺Y", "XᵐY*"]],
            ],
      ),
      pitfalls: [
        [
          onlyXY ? total / 4 : total / 2,
          "核对题中的总数指全部子代还是只指 XY 子代。若已经限定了性别，就不再乘一次性别比例。",
        ],
      ],
      figure: pairs("伴性标记统计范围", [
        ["亲本一", "X⁺Xᵐ"],
        ["亲本二", "X⁺Y"],
        [onlyXY ? "XY 子代" : "全部子代", `${total} 个`],
      ]),
      prompt: `在一个 XX/XY 遗传模型中，亲本为 X⁺Xᵐ 和 X⁺Y。m 位于 X 特有区，完全隐性，XᵐY 表现该标记。每个亲本的两类配子等多。随机受精，无突变，各型等存活。${question}填整数。`,
      unit: "个",
      answer,
      tolerance: 0,
      hint: "先看题目限定了哪一组子代，再追踪 XY 子代的 X 来自哪一方。",
      steps: [
        "XY 子代从 X⁺Y 一方得到 Y，从 X⁺Xᵐ 一方得到 Xᵐ 的概率为 1/2。",
        onlyXY
          ? "已限定在 XY 子代中，只需计算其中 XᵐY 所占的比例，为 1/2。"
          : "全部子代中 XY 占 1/2，既是 XY 又表现标记的概率为 1/2 × 1/2 ＝ 1/4。",
        `期望数为 ${total} × ${hits}/${group.length} ＝ ${answer} 个。`,
      ],
    };
  },

  "C06-U06": (random) => {
    const genome = random() < 0.5 ? "AABB" : "AABBDD";
    const x = integer(random, 4, 18);
    const { size, gamete } = ploidy(genome, x, 0);
    const sets = genome.length;
    const result = genome === "AABB" ? "AB" : "ABD";
    return {
      guide: [
        amount(
          "一个正常配子应含几个基本组？",
          sets / 2,
          "组",
          [0],
          "按相同字母配成一对，每对分开后各取一份。",
          `${genome} 的 ${sets} 个基本组两两配对，正常配子是 ${result}，共有 ${sets / 2} 组。`,
        ),
      ],
      proof: table(
        "同一来源的两组分开后各保留一组",
        ["体细胞", "配子"],
        [...result].map((label) => [label + " 组", [2 * x, x + "*"]]),
      ),
      pitfalls: [
        [size, "体细胞中每一组都有一个同来源的配对伙伴。减数后还会同时保留两组吗？"],
        [x, "一个基本组不一定等于整个配子。再数数还有几种来源。"],
      ],
      figure: pairs("基本组与染色体", [
        ["体细胞", genome],
        ["每组", `${x} 条`],
      ]),
      prompt: `某异源多倍体的体细胞染色体组成记作 ${genome}。每个字母代表一个基本组，每组含 ${x} 条染色体。同一来源的两组染色体正常配对并均等分离。一个正常配子有多少条染色体？填整数。`,
      unit: "条",
      answer: gamete!,
      tolerance: 0,
      hint: "逐个查看相同字母有几份，想一想正常配子从每个来源各得到几组。",
      steps: [
        `${genome} 有 ${sets} 个基本组，体细胞共有 ${sets} × ${x} ＝ ${size} 条染色体。`,
        `配子从每个来源各得一组，组成为 ${result}，共 ${result.length} × ${x} ＝ ${gamete} 条染色体。`,
      ],
    };
  },

  "C06-U07": (random) => {
    const first = random() < 0.5;
    const extra = random() < 0.5;
    const n = integer(random, 4, 19);
    const error = first ? "减Ⅰ时，一对同源染色体未分离" : "减Ⅱ时，仅一个次级细胞中的一对姐妹染色单体未分离";
    const { totals } = nondisjunction(first ? "减Ⅰ不分离" : "减Ⅱ不分离", n, true);
    const target = 2 * n + (extra ? 1 : -1);
    const selected = totals.filter((value) => value === target);
    const answer = sum(selected);
    const direction = extra ? "多" : "少";
    return {
      guide: [
        amount(
          `形成目标合子的异常配子，比正常配子${direction}一条。它有多少条染色体？`,
          n + (extra ? 1 : -1),
          "条",
          [0, 3, 4],
          "正常配子的条数是体细胞的一半。另一方正常，差异来自这枚异常配子。",
          `正常配子有 ${n} 条，目标异常配子有 ${n} ${extra ? "+" : "−"} 1 = ${n + (extra ? 1 : -1)} 条。`,
        ),
        amount(
          "四个产物中有几个属于这种异常配子？",
          selected.length,
          "个",
          [1, 2, 4],
          "减Ⅰ出错会影响两条分支，减Ⅱ这次只有一条分支出错。",
          `四个产物的染色体条数为 ${totals.map((v) => v - n).join("、")}。其中有 ${selected.length} 个比正常配子${direction}一条。`,
        ),
      ],
      proof: tracks("四个合子中，标出比正常值" + direction + "一条的合子", [
        ["合子", ["甲", "乙", "丙", "丁"]],
        ["条数", totals.map((v) => v + (v === target ? "*" : ""))],
      ]),
      pitfalls: [
        [target, "核对筛中的合子是不是只有一个。题目要求把所有符合条件的合子合计。"],
        [sum(totals), "先筛出符合方向的合子，正常合子和相反方向的异常合子不计入。"],
      ],
      figure: path("不分离与合子筛选", [
        ["正常 2n", `${2 * n} 条`],
        ["不分离", first ? "减Ⅰ" : "减Ⅱ"],
        ["产物", "4 个"],
        ["结合对象", "正常配子"],
        ["筛选", `${direction}一条`],
      ]),
      prompt: `某二倍体物种的正常染色体数为 2n ＝ ${2 * n}。追踪一个初级细胞的减数分裂。${error}，其余过程正常。四个产物各与一个正常配子结合。只选出染色体数比正常值${direction}一条的合子，这些合子合计有多少条染色体？填整数。`,
      unit: "条",
      answer,
      tolerance: 0,
      hint: "先列出同一次减数分裂的四个产物，再给每个产物补上正常配子带来的染色体。",
      steps: [
        `正常配子有 ${2 * n} ÷ 2 ＝ ${n} 条。此次${first ? "减Ⅰ中同源体同去一极" : "减Ⅱ中只有一侧出错"}，四个产物的染色体数为 ${totals.map((t) => t - n).join("、")}。`,
        `各加上正常配子的 ${n} 条，四个合子的染色体数为 ${totals.join("、")}。`,
        `比正常值${direction}一条的合子有 ${selected.length} 个，合计 ${selected.length} × ${target} ＝ ${answer} 条染色体。`,
      ],
    };
  },
};

export const segregationTitles: Record<string, string> = {
  "C01-U01": "由白花后代推算花色株数",
  "C02-U03": "平滑种子自交整组概率",
  "C02-U04": "粒色粒形联合期望数",
  "C02-U05": "指定皱粒数的二项概率",
  "C02-U06": "花色分离比卡方统计量",
  "C02-U07": "全紫子代的条件概率",
  "C03-U01": "圆粒中间型计数",
  "C03-U02": "纯合致死后基因型计数",
  "C03-U03": "互补花色白花期望数",
  "C04-U02": "减数分裂产物染色体总数",
  "C04-U05": "伴性隐性标记期望数",
  "C06-U06": "异源多倍体配子染色体数",
  "C06-U07": "不分离合子染色体求和",
};
