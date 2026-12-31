import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import type { Bridges } from "./bridge-kit.ts";
import { int, pick, pairs, parts, round, tol } from "./variant-kit.ts";
import { choose, dihybrid, sum } from "../labs/math.ts";
import { fitCounts, bloodCross, negativeD, rhPairs } from "../labs/mendel-math.ts";

const independent = "各位点独立，正常分离、随机受精，各型等存活。";
const input = "填百分号前的数，保留两位小数。";
const percent = (n: number, d: number) => ({
  answer: Math.round((n * 10000) / d) / 100,
  unit: "%",
  tolerance: tol(),
});
const count = (answer: number, unit: string) => ({ answer, unit, tolerance: 0 });

export const inheritBridges: Bridges = {
  "C01-U01": {
    ask: "白花后代的两份 a 能来自同一亲本吗？",
    options: ["能由一方全给", "双亲各给一份"],
    answer: 1,
    why: "后代在这个位点从双亲各得一份。追溯白花所需的两份 a，就能分别约束两株紫花亲本。",
    practice: "C01-U01",
  },
  "C01-U02": {
    ask: "粉花亲本传出的是哪种因子？",
    options: ["R 或 r", "固定的粉色因子"],
    answer: 0,
    why: "粉色描述整株的花色。分离模型中，Rr 的两份因子在传递时仍可分开。",
    practice: {
      title: "粉花后代的纯合花色株数",
      make(r) {
        const n = 4 * int(r, 12, 90),
          [color, gene] = pick(r, [
            ["红", "R"],
            ["白", "r"],
          ] as const);
        return {
          prompt: `模拟花色中 RR 红、Rr 粉、rr 白。假设正常分离、随机受精，各型等存活。两株粉花的 ${n} 株子代中，期望有多少株开${color}花？填整数。`,
          figure: pairs("粉花双亲的子代", [
            ["双亲", "Rr × Rr"],
            ["子代", n + " 株"],
            ["目标", color + "花"],
          ]),
          ...count(n / 4, "株"),
          guide: [
            amount(
              `先看一株粉花亲本。在 ${n} 株子代中，期望有多少株从它得到 ${gene}？`,
              n / 2,
              "株",
              [0, 1, 2],
              `把${color}花写成基因型，先只追踪双亲中的一方。`,
              `${color}花需要 ${gene + gene}。一方为 Rr，传出 ${gene} 的概率为 1/2，对应 ${n} × 1/2 ＝ ${n / 2} 株。`,
            ),
          ],
          proof: graph.parts(
            "四格分配的期望株数",
            "株",
            [
              ["红 RR", n / 4],
              ["粉 Rr", n / 2],
              ["白 rr", n / 4],
            ],
            [color === "红" ? 0 : 2],
          ),
          pitfalls: [[n / 2, "检查是否把两种纯合花色一起计入了。"]],
          hint: "把目标花色写成两份因子，分别追溯到双亲。",
          steps: [
            `${color}花对应 ${gene + gene}，双亲都要传出 ${gene}。`,
            "两方各有一半机会，合起来为 1/2 × 1/2 ＝ 1/4。",
            `期望有 ${n} × 1/4 ＝ ${n / 4} 株。`,
          ],
        };
      },
    },
  },
  "C01-U03": {
    ask: "划分亲本型与重组型应依据什么？",
    options: ["已知亲本组合", "样本中数量排名"],
    answer: 0,
    why: "题设给出了 AB 和 ab 的来源。样本频数会波动，不能用排名替代来源记录。",
    practice: "C01-U03",
  },
  "C01-U04": {
    ask: "哪项记录能区分两个白花品系？",
    options: ["都缺少紫色产物", "中间物 I 的多少"],
    answer: 1,
    why: "两处受阻都可能使终点缺少 Z。中间物的多少能帮助判断前一步是否仍在提供 I。",
  },
  "C01-U05": {
    ask: "求 A 的频率时分母数什么？",
    options: ["样方内总株数", "该位点总拷贝数"],
    answer: 1,
    why: "紫花比例按株计，等位基因频率按份计。二倍体每株在该位点贡献两份。",
    practice: "C01-U05",
  },
  "C02-U01": {
    ask: "丙比丁多了哪项能限定基因型的证据？",
    options: ["双亲的基因型", "自身的花色"],
    answer: 0,
    why: "两株都开紫花。丙有双亲记录，可以逐一查明两份版本的来源。",
  },
  "C02-U02": {
    ask: "推算皱褶粒数要把哪项总数分成四份？",
    options: ["F₁ 母株数", "F₂ 种子数"],
    answer: 1,
    why: "平滑和皱褶都是逐粒记录的。每株结出的种子数可能不同，母株数不能代替粒数。",
    practice: {
      title: "皱粒实测数与期望数之差",
      make(r) {
        const e = int(r, 50, 400),
          delta = int(r, -20, 20),
          a = e * 3 - delta,
          b = e + delta;
        return {
          prompt: `模拟 F₂ 记录有平滑 ${a} 粒、皱褶 ${b} 粒。按平滑与皱褶 3∶1，皱褶实测数减期望数是多少粒？少于期望填负整数，相等填 0。`,
          figure: parts("两类种子实测数", "粒", [
            ["平滑", a],
            ["皱褶", b],
          ]),
          ...count(delta, "粒"),
          guide: [
            amount(
              "按理论分离比，皱褶种子的期望数是多少粒？",
              e,
              "粒",
              [0, 1],
              "两类的实测数合在一起，再按理论比例分配。",
              `皱褶占 3 + 1 ＝ 4 份中的一份，期望有 (${a} + ${b}) ÷ 4 ＝ ${e} 粒。`,
            ),
          ],
          proof: graph.table(
            "以期望为基准比较粒数",
            ["实测", "期望", "实测减期望"],
            [
              ["皱褶（粒）", [b, e, delta + "*"]],
              ["平滑（粒）", [a, e * 3, -delta]],
            ],
          ),
          pitfalls: [
            [e, "检查是否只求了皱褶的期望数，还需和实测数比较。"],
            [-delta || 0, "检查减法顺序是否为实测减期望。"],
          ],
          hint: "合并两类得到总粒数，再按理论份数分配。",
          steps: [
            `总数为 ${a} + ${b} ＝ ${4 * e} 粒。`,
            `皱褶占四份中的一份，期望为 ${4 * e} ÷ 4 ＝ ${e} 粒。`,
            `实测减期望为 ${b} − ${e} ＝ ${delta} 粒。`,
          ],
        };
      },
    },
  },
  "C02-U03": {
    ask: "限定平滑亲本后应从四格中排除哪类？",
    options: ["皱褶的 aa", "平滑的 AA"],
    answer: 0,
    why: "入选依据是平滑。纯合显性和杂合都符合，后代是否出现皱褶是另一条证据。",
    practice: {
      title: "平滑亲本中杂合子的期望数",
      make(r) {
        const n = int(r, 100, 800),
          answer = round((n * 2) / 3);
        return {
          prompt: `模拟 Aa 自交，A 对 a 完全显性，只有 aa 皱褶。正常分离、随机受精，各型等存活。从平滑子代中随机取 ${n} 株，Aa 的期望株数是多少？保留两位小数。`,
          figure: pairs("按平滑筛选", [
            ["双亲", "Aa × Aa"],
            ["平滑组", n + " 株"],
          ]),
          answer,
          unit: "株",
          tolerance: tol(),
          guide: [
            amount(
              `这 ${n} 株平滑子代中，纯合的 AA 期望有多少株？`,
              n / 3,
              "株",
              [0, 1],
              "先排除皱褶的格子，再看 AA 占其余格子的几分之几。",
              `平滑组只留 AA、Aa、Aa 三格，AA 的期望数为 ${n} × 1/3 ＝ ${n % 3 ? `${n}/3` : n / 3} 株。后续计算保留精确值。`,
              n % 3 ? 4 : undefined,
            ),
          ],
          proof: graph.path(
            "平滑组内的杂合期望数",
            [
              ["入选亲本", n + " 株"],
              ["杂合权重", "2 / 3"],
              ["Aa 期望", answer.toFixed(2) + " 株"],
            ],
            [2],
          ),
          pitfalls: [[n / 2, "检查分母是否还包含已排除的皱褶格。"]],
          hint: "在四个等可能格子里只保留平滑的格子。",
          steps: [
            "AA、Aa、Aa、aa 四格中，前三格平滑。",
            "平滑组内有两格是 Aa，条件概率为 2/3。",
            `期望为 ${n} × 2/3 ≈ ${answer.toFixed(2)} 株。`,
          ],
        };
      },
    },
  },
  "C02-U04": {
    ask: "按颜色统计黄色时应合并哪两格？",
    options: ["黄圆与黄皱", "黄圆与绿圆"],
    answer: 0,
    why: "统计颜色时让形状取遍圆和皱。若合并两个圆粒格，得到的是按形状统计的数量。",
    practice: "C02-U04",
  },
  "C02-U05": {
    ask: "目标 hhRRll 对中间位点有何要求？",
    options: ["有 R 就行", "两份均为 R"],
    answer: 1,
    why: "指定纯合型时要逐字核对两份版本。只看外观才会把 Rr 也算入 R_。",
    practice: {
      title: "由指定纯合型期望反推总数",
      make(r) {
        const k = int(r, 2, 4),
          parent = "HhRrLlTt".slice(0, k * 2),
          target = "hhRRllTT".slice(0, k * 2),
          n = int(r, 4, 40),
          d = 4 ** k;
        return {
          prompt: `模拟 ${parent} 自交。${independent}若表中 ${target} 的期望数为 ${n} 株，子代总数是多少株？填整数。`,
          figure: pairs("指定纯合组合", [
            ["自交亲本", parent],
            ["目标", target],
            ["目标期望", n + " 株"],
          ]),
          ...count(n * d, "株"),
          guide: [
            amount(
              `若将 ${target} 的理论期望记作 1 份，全部子代共占多少份？`,
              d,
              "份",
              [0, 1],
              "每个位点各画四个等权格，数一数符合指定纯合型的格子。",
              `每个位点只取四格中的一格。${k} 个位点独立，${target} 占一份时，全部共有 4^${k} ＝ ${d} 份。`,
            ),
          ],
          proof: graph.path(
            "由目标期望反推总株数",
            [
              ["目标", target],
              ["联合概率", "1/" + d],
              ["目标期望", n + " 株"],
              ["总量", n * d + " 株"],
            ],
            [3],
          ),
          pitfalls: [[n * 2 ** k, "检查每个位点是否只接受指定的那一种纯合型。"]],
          hint: "每个位点只接受一种纯合型。写出总数与目标期望的关系。",
          steps: [
            "每个杂合位点的四格中，指定纯合型只占一格。",
            `${k} 个独立位点同时符合的概率为 (1/4)^${k} ＝ 1/${d}。`,
            `总数为 ${n} ÷ (1/${d}) ＝ ${n * d} 株。`,
          ],
        };
      },
    },
  },
  "C02-U06": {
    ask: "各格偏差平方应分别除以什么？",
    options: ["该格的期望数", "该格的实测数"],
    answer: 0,
    why: "卡方统计量用模型给出的期望数衡量偏差。同样大小的偏差，在期望较小的格中贡献更大。",
    practice: {
      title: "四类不等比例的卡方值",
      make(r) {
        const w = [9, 3, 3, 1],
          scale = int(r, 12, 40),
          obs = w.map((x) => x * scale + int(r, -6, 6)),
          fit = fitCounts(obs, w, false)!,
          answer = round(fit.statistic, 3);
        const contribution = (obs[0] - fit.expected[0]) ** 2 / fit.expected[0];
        return {
          prompt: `模拟独立记录中，紫缺、紫马、绿缺、绿马依次为 ${obs.join("、")} 株。按固定比例 9∶3∶3∶1 求未校正的 Pearson χ²。中间不取整，最后保留三位小数。`,
          figure: parts(
            "四类实测株数",
            "株",
            ["紫缺", "紫马", "绿缺", "绿马"].map((label, i) => [label, obs[i]]),
          ),
          answer,
          unit: "无量纲",
          tolerance: tol(3),
          guide: [
            amount(
              "按理论比例，紫缺这一类期望有多少株？",
              fit.expected[0],
              "株",
              [0, 1, 2, 3],
              "先合计四类实测株数，再按紫缺所占的份数分配。",
              `四类共 ${fit.n} 株，紫缺期望为 ${fit.n} × 9/16 ＝ ${fit.expected[0]} 株。`,
              Number.isInteger(fit.expected[0]) ? undefined : 4,
            ),
            amount(
              "只看紫缺这一格，它对 χ² 的贡献是多少？",
              contribution,
              "无量纲",
              [0],
              "把这一格的实测数减去期望数，平方后除以这一格的期望数。",
              `紫缺的贡献为 (${obs[0]} − ${fit.expected[0]})² ÷ ${fit.expected[0]}，约为 ${+contribution.toFixed(6)}。合并各格时保留原值。`,
              Number.isInteger(contribution) ? undefined : 6,
            ),
          ],
          proof: graph.table(
            "各格偏差平方除以期望，χ² ≈ " + answer.toFixed(3),
            ["实测株数", "期望株数", "偏差（株）"],
            ["紫缺", "紫马", "绿缺", "绿马"].map((label, i) => [
              label,
              [obs[i], fit.expected[i], obs[i] - fit.expected[i] + "*"],
            ]),
          ),
          pitfalls: [
            [
              round(
                obs.reduce((s, x) => s + (x - fit.n / 4) ** 2 / (fit.n / 4), 0),
                3,
              ),
              "检查四类期望是否按理论权重分配，而非平分总数。",
            ],
          ],
          hint: "将总数分成十六份，按各自权重计算每格期望。",
          steps: [
            `共 ${fit.n} 株，每份为 ${fit.n}/16 株。`,
            `四格期望依次为 ${fit.expected.join("、")} 株。`,
            "每格用实测减期望，平方后除以该格期望。",
            `四格贡献相加，χ² ≈ ${answer.toFixed(3)}。`,
          ],
        };
      },
    },
  },
  "C02-U07": {
    ask: "弟弟未表现这一条件排除了哪种可能？",
    options: ["携带一份 a", "带有两份 a"],
    answer: 1,
    why: "题设为完全外显的常染色体隐性性状，只有 aa 会表现。性别不会再排除其他组合。",
    practice: {
      title: "未表现者全部携带的概率",
      make(r) {
        const n = int(r, 2, 7),
          p = percent(2 ** n, 3 ** n);
        return {
          prompt: `虚构系谱中双亲均未表现，已有一名子代表现。仅 aa 表现，完全外显，无新突变，常染色体正常分离且各次传递独立。另有 ${n} 名子代均未表现，这 ${n} 名全是 Aa 的概率是多少？${input}`,
          figure: pairs("虚构系谱记录", [
            ["双亲", "均未表现"],
            ["表现", "1 名"],
            ["未表现", n + " 名"],
          ]),
          ...p,
          guide: [
            decide(
              "从已表现的那名子代，可以怎样推断未表现的双亲？",
              ["双方都必为 Aa", "一方为 Aa，另一方可以是 AA"],
              0,
              [0, 1],
              "表现者需要两份 a，分别追溯它们来自哪一方。",
              "aa 子代从双亲各得一份 a，双亲又都未表现，因此两人都只能是 Aa。",
            ),
            amount(
              `在另外 ${n} 名未表现的子代中，任取一名，为 Aa 的概率是多少？用 0 到 1 的数表示。`,
              2 / 3,
              "无量纲",
              [0, 1, 2],
              "用推得的双亲基因型画四格，去掉会表现的格子。",
              "Aa × Aa 的四格去掉 aa 后，AA、Aa、Aa 中有两格携带，单人概率为 2/3。连乘时沿用分数。",
              4,
            ),
          ],
          proof: graph.path(
            "限定未表现后的联合概率",
            [
              ["每名携带", "2/3"],
              [n + " 名全携带", `${2 ** n}/${3 ** n}`],
              ["换成百分数", p.answer.toFixed(2) + "%"],
            ],
            [2],
          ),
          pitfalls: [[percent(1, 2 ** n).answer, "检查未表现这一条件是否已用于每名子代的分母。"]],
          hint: "由表现者反推双亲，再对每名未表现者分别限定范围。",
          steps: [
            "表现者为 aa，未表现的双亲都能传 a，故均为 Aa。",
            "排除 aa 后，AA、Aa、Aa 三格中有两格携带。",
            `独立相乘，(2/3)^${n} ≈ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C02-U08": {
    ask: "高茎白花缢缩荚需要另计位置排列吗？",
    options: ["需要，隐性可任选两处", "不用，性状位置已定"],
    answer: 1,
    why: "白花和缢缩荚分别指定了 B 和 C 位点。只有问任意两种隐性时才需要考虑不同位置。",
    practice: {
      title: "指定三个位点的联合概率",
      make(r) {
        const types = ["A", "B", "C"].map((a) =>
            pick(r, [a + "_", a + a.toLowerCase(), a.toLowerCase().repeat(2)]),
          ),
          weights = types.map((s) => (s.endsWith("_") ? 3 : s[0] === s[1] ? 1 : 2)),
          p = percent(
            weights.reduce<number>((a, b) => a * b, 1),
            64,
          );
        return {
          prompt: `模拟 AaBbCc 自交。${independent}下划线表示另一份不限。子代为 ${types.join("")} 的概率是多少？${input}`,
          figure: pairs(
            "三处指定条件",
            types.map((s, i) => ["ABC"[i] + " 位点", s]),
          ),
          ...p,
          guide: [
            amount(
              `先只看 A 和 B 位点，16 个等权格中同时符合 ${types[0]} 和 ${types[1]} 的有几格？`,
              weights[0] * weights[1],
              "格",
              [0, 1],
              "每个位点都列四格。区分下划线允许的组合、指定杂合和隐性纯合。",
              `${types[0]} 占四格中的 ${weights[0]} 格，${types[1]} 占 ${weights[1]} 格。两处独立，共有 ${weights[0]} × ${weights[1]} ＝ ${weights[0] * weights[1]} 格符合。`,
            ),
          ],
          proof: graph.table(
            "三个位点按指定位置相乘",
            ["条件", "所占格数"],
            [
              ["A", [types[0], weights[0] + "/4"]],
              ["B", [types[1], weights[1] + "/4"]],
              ["C", [types[2], weights[2] + "/4"]],
              ["联合", [weights[0] * weights[1] * weights[2] + "/64", p.answer.toFixed(2) + "%*"]],
            ],
          ),
          pitfalls: [
            [
              percent(
                weights.reduce<number>((v, w) => v * (w === 3 ? 2 : 1), 1),
                27,
              ).answer,
              "检查三种基因型是否等可能，杂合型在四格中有几种来路。",
            ],
          ],
          hint: "区分至少有一份大写、恰好杂合与隐性纯合。",
          steps: [
            "按各位点自己的条件选四格。至少一份大写占三格，指定杂合占两格，两份小写占一格。",
            types.map((s, i) => s + " 占 " + weights[i] + "/4").join("，") + "。",
            `按指定位置相乘，${weights.join(" × ")} ÷ 64 ≈ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C03-U01": {
    ask: "改报有色与白色时，粉花归入哪组？",
    options: ["归入有色组", "归入白色组"],
    answer: 0,
    why: "新标准只看是否有色素。粉花仍有色素，合并时要保留它的实测株数。",
    practice: {
      title: "合并花色后的实测比",
      make(r) {
        const n = int(r, 30, 120),
          a = n + int(r, -5, 5),
          b = 2 * n + int(r, -8, 8),
          c = n + int(r, -5, 5),
          answer = Math.round(((a + b) * 100) / c) / 100;
        return {
          prompt: `模拟 RW 自交，实测红花 ${a} 株、粉花 ${b} 株、白花 ${c} 株。只要有色素就算有色。有色与白色的实测比写成 x∶1，x 是多少？保留两位小数。`,
          figure: parts("三色实测数", "株", [
            ["红花", a],
            ["粉花", b],
            ["白花", c],
          ]),
          answer,
          unit: "倍",
          tolerance: tol(),
          guide: [
            amount(
              "按有无色素重新分组，有色组实测有多少株？",
              a + b,
              "株",
              [0, 1],
              "粉花也含色素。用实测株数合并花色。",
              `红花和粉花都归入有色组，共 ${a} + ${b} ＝ ${a + b} 株。`,
            ),
          ],
          proof: graph.path(
            "以白花数为一份",
            [
              ["红粉合计", a + b + " 株"],
              ["白花", c + " 株"],
              ["有色比白色", answer.toFixed(2) + "∶1"],
            ],
            [2],
          ),
          pitfalls: [[round(a / c), "检查有色组是否也包含粉花。"]],
          hint: "按新标准合并实测数，别用理论比例替换。",
          steps: [
            `有色共 ${a} + ${b} ＝ ${a + b} 株。`,
            `白色仍有 ${c} 株，把这一组作为一份。`,
            `x ＝ ${a + b} ÷ ${c} ≈ ${answer.toFixed(2)}。`,
          ],
        };
      },
    },
  },
  "C03-U02": {
    ask: "已有的 O 型记录对双亲有何约束？",
    options: ["仅一方能传 i", "双方都能传 i"],
    answer: 1,
    why: "在题设模型中 O 型对应 ii，两个 i 各有来源。已有记录提供双亲信息，下一次传递仍独立。",
    practice: {
      title: "两种血型标记的联合比例",
      make(r) {
        const [a, b] = pick(r, [
            ["Ai", "Bi"],
            ["AA", "Bi"],
            ["Ai", "BB"],
            ["AA", "BB"],
          ] as const),
          d = pick(r, [rhPairs[0], rhPairs[1]]),
          positive = pick(r, [false, true]),
          label = positive ? "阳性" : "阴性",
          ab = bloodCross(a, b).outcomes[2],
          rh = positive ? 4 - negativeD(d) : negativeD(d),
          p = percent(ab * rh, 16);
        const fromA = a === "AA" ? 2 : 1,
          fromB = b === "BB" ? 2 : 1;
        return {
          prompt: `虚构血型卡中 A、B 共显性，i 隐性，含 D 为阳性，dd 为阴性。双亲的 ABO 组合为 ${a} × ${b}，D 位点为 ${d.join(" × ")}。${independent}子代为 AB 型且 D ${label}的概率是多少？${input}`,
          figure: pairs("两套血型标记", [
            ["ABO", a + " × " + b],
            ["D 位点", d.join(" × ")],
            ["目标", "AB 型且 D " + label],
          ]),
          ...p,
          guide: [
            amount(
              "只列 ABO 位点的四个等权格，AB 型占几格？",
              ab,
              "格",
              [0, 2],
              "双亲各有两个传递位置，即使字母相同也要分开计数。",
              `${a} 有 ${fromA} 个位置能传 A，${b} 有 ${fromB} 个位置能传 B，AB 型占 ${fromA} × ${fromB} ＝ ${ab} 格。`,
            ),
            amount(
              `只列 D 位点的四个等权格，${label}占几格？`,
              rh,
              "格",
              [1, 2],
              "先找出两方都传 d 的格子，再对照题目要的标记。",
              `${d.join(" × ")} 中，阴性 dd 占 1 × ${d[1] === "dd" ? 2 : 1} ＝ ${positive ? 4 - rh : rh} 格。${positive ? `阳性有 4 − ${4 - rh} ＝ ${rh} 格。` : ""}`,
            ),
          ],
          proof: graph.table(
            "两项条件同时成立",
            ["符合格数", "总格数"],
            [
              ["AB 型", [ab, 4]],
              ["D " + label, [rh, 4]],
              ["联合 " + p.answer.toFixed(2) + "%", [ab * rh + "*", 16]],
            ],
          ),
          pitfalls: [[percent(ab, 4).answer, "检查是否还要同时满足 D 位点条件。"]],
          hint: "两个位点各列四个等权格，分别数符合条件的格子。",
          steps: [
            `一方传 A、另一方传 B，AB 型占 ${ab}/4。`,
            `按是否含 D 分类，D ${label}占 ${rh}/4。`,
            `联合概率为 ${ab}/4 × ${rh}/4 ＝ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C03-U03": {
    ask: "限定球形后，分母要保留哪些类别？",
    options: ["仅保留 A_bb", "保留 A_bb 与 aaB_"],
    answer: 1,
    why: "两个单显性类别都呈球形。即使只关心纯合组合，杂合的球形个体也要留在分母中。",
    practice: {
      title: "球形组内指定组合的比例",
      make(r) {
        const other = pick(r, ["AaBb", "Aabb", "aaBb", "AABb", "AaBB"]),
          cells = dihybrid("AaBb", other).cells.flat(),
          group = cells.filter((g) => g.includes("A") !== g.includes("B")),
          targets = pick(r, [["AAbb", "aaBB"], ...Array.from(new Set(group), (g) => [g])]),
          hits = group.filter((g) => targets.includes(g)).length,
          p = percent(hits, group.length),
          name = targets.join(" 或 ");
        return {
          prompt: `模拟南瓜 AaBb × ${other}。${independent}仅 A_bb 和 aaB_ 为球形。已知子代球形，其基因型为 ${name} 的概率是多少？${input}`,
          figure: pairs("按果形筛选", [
            ["双亲", "AaBb × " + other],
            ["球形", "A_bb 或 aaB_"],
            ["目标", name],
          ]),
          ...p,
          guide: [
            amount(
              "双亲各列四个等权的配子位置，16 格中符合球形条件的共有几格？",
              group.length,
              "格",
              [0, 1],
              "分别数只有 A 显性和只有 B 显性的格子。重复出现的基因型也要逐格计数。",
              `A_bb 和 aaB_ 都呈球形，两类合计 ${group.filter((g) => g.includes("A")).length} + ${group.filter((g) => g.includes("B")).length} ＝ ${group.length} 格。`,
            ),
          ],
          proof: graph.path(
            "球形组内的条件概率",
            [
              ["全部", cells.length + " 格"],
              ["只留球形", group.length + " 格"],
              [name, hits + " 格"],
              ["球形中占比", p.answer.toFixed(2) + "%"],
            ],
            [1, 3],
          ),
          pitfalls: [[percent(hits, cells.length).answer, "检查分母是否只保留了球形格。"]],
          hint: "两方各按四个等可能位置列格，重复的组合保留原次数。",
          steps: [
            `16 格中 A_bb 有 ${group.filter((g) => g.includes("A")).length} 格，aaB_ 有 ${group.filter((g) => g.includes("B")).length} 格。`,
            `球形共 ${group.length} 格，其中 ${name} 占 ${hits} 格。`,
            `组内比例为 ${hits} ÷ ${group.length} ≈ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C03-U04": {
    ask: "要找同一互补群，应标出哪类记录？",
    options: ["子代仍为白花", "子代恢复紫花"],
    answer: 0,
    why: "题设排除了基因内互补等例外。若两方都缺同一功能，子代仍缺这项功能。",
  },
  "C03-U05": {
    ask: "求有斑者中大斑占比，哪些个体要排除？",
    options: ["只排除无斑者", "排除无斑和小斑者"],
    answer: 0,
    why: "这一问沿用任何斑都算表现的标准。至少中等斑是后一问才采用的界线。",
    practice: {
      title: "按表现标准重算大斑占比",
      make(r) {
        const ns = Array.from({ length: 4 }, () => int(r, 8, 55)),
          start = int(r, 1, 2),
          rule = start === 1 ? "有斑" : "至少有中等斑",
          den = sum(ns.slice(start)),
          p = percent(ns[3], den);
        return {
          prompt: `虚构 Gg 动物按无斑、小斑、中等斑、大斑分别记录 ${ns.join("、")} 只，每只只归一类。${rule}就算表现。在已表现者中，大斑占百分之多少？${input}`,
          figure: parts(
            "斑点分级",
            "只",
            ["无斑", "小斑", "中等斑", "大斑"].map((s, i) => [s, ns[i]]),
          ),
          ...p,
          guide: [
            amount(
              `以“${rule}”为界，已表现的个体有多少只？`,
              den,
              "只",
              start === 1 ? [1, 2, 3] : [2, 3],
              "从刚好达标的等级开始，把它和更高等级都纳入。",
              `${start === 1 ? "从小斑算起" : "从中等斑算起"}，共有 ${ns.slice(start).join(" + ")} ＝ ${den} 只达到标准。`,
            ),
          ],
          proof: graph.path(
            "按表现标准重算分母",
            [
              ["全部", sum(ns) + " 只"],
              [rule, den + " 只"],
              ["其中大斑", ns[3] + " 只"],
              ["组内占比", p.answer.toFixed(2) + "%"],
            ],
            [1, 3],
          ),
          pitfalls: [[percent(ns[3], sum(ns)).answer, "检查是否用全部个体代替了达到表现标准的个体。"]],
          hint: "按标准圈出已表现的等级，只在圈内计算比例。",
          steps: [
            start === 1 ? "小斑、中等斑和大斑都计入。" : "只计中等斑与大斑。",
            `已表现者共 ${ns.slice(start).join(" + ")} ＝ ${den} 只。`,
            `大斑占 ${ns[3]} ÷ ${den} ≈ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C03-U06": {
    ask: "换算增效份数时，哪段高度由增效版本贡献？",
    options: ["全部目标株高", "超过基础株高的部分"],
    answer: 1,
    why: "基础株高在没有增效版本时就已存在。每份增加的厘米数只用来解释额外的高度。",
    practice: {
      title: "同株高组内的基因型比例",
      make(r) {
        const base = int(r, 25, 60),
          step = int(r, 2, 5),
          k = int(r, 1, 3),
          height = base + k * step,
          target = pick(
            r,
            [
              ["Aabb", "aaBb"],
              ["AAbb", "AaBb", "aaBB"],
              ["AABb", "AaBB"],
            ][k - 1],
          ),
          den = choose(4, k),
          hits = 2 ** Number(target.includes("Aa")) * 2 ** Number(target.includes("Bb")),
          p = percent(hits, den);
        return {
          prompt: `虚构植物 AaBb 自交。${independent}基础株高 ${base} 厘米，每份 A 或 B 增高 ${step} 厘米，无其他影响。已知子代高 ${height} 厘米，基因型为 ${target} 的概率是多少？${input}`,
          figure: pairs("株高条件", [
            ["基础", base + " 厘米"],
            ["每份增高", step + " 厘米"],
            ["目标高度", height + " 厘米"],
            ["目标组合", target],
          ]),
          ...p,
          guide: [
            amount(
              `长到 ${height} 厘米需要多少份增效等位基因？`,
              k,
              "份",
              [0, 1, 2],
              "先扣掉基础株高，再按每份增加的高度折算。",
              `增效份数为 (${height} − ${base}) ÷ ${step} ＝ ${k} 份。`,
            ),
            amount(
              `把双亲在两个位点的四个传递位置分开计，能长到 ${height} 厘米的排法有多少种？`,
              den,
              "种",
              [0, 1, 2],
              "只按高度筛选，暂时不限定具体基因型。每份大写都能增高。",
              `四个位置中选 ${k} 个放大写，共 C(4, ${k}) ＝ ${den} 种等可能的排法。`,
            ),
          ],
          proof: graph.path(
            "限定株高后按排法计数",
            [
              ["增效份数", k + " 份"],
              ["同高度", den + " 种排法"],
              [target, hits + " 种排法"],
              ["组内占比", p.answer.toFixed(2) + "%"],
            ],
            [1, 3],
          ),
          pitfalls: [[percent(hits, 16).answer, "检查分母是否只保留指定高度的排法。"]],
          hint: "先换算大写份数，再数四个传递位置中哪些可以放大写。",
          steps: [
            `增效份数为 (${height} − ${base}) ÷ ${step} ＝ ${k}。`,
            `四个等概率传递位置选 ${k} 个放大写，共 ${den} 种排法。`,
            `每个杂合位点有两种来路，纯合只有一种，${target} 共占 ${hits} 种。`,
            `组内比例为 ${hits} ÷ ${den} ≈ ${p.answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
};
