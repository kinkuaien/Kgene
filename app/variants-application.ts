import * as graph from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { bars, int, pairs, parts, pick, tol, type Variants } from "./variant-kit.ts";

const percentInput = "填百分号前的数，保留两位小数。";
const categories = ["图谱", "调查", "教学", "其他"];

export const application: Variants = {
  "C18-U01/q1": {
    title: "斑纹的期望份数",
    make(r) {
      const total = 4 * int(r, 12, 90);
      const answer = total / 4;
      return {
        prompt: `虚构的符号卡上，两个杂合亲本在同一常染色体座位分别记为常/甲和常/乙。“常”表示有功能的版本，甲和乙是两种不同的隐性失功能版本。两个亲本各传一个版本，各自的两种选择等可能，彼此独立。子代两份都失去功能就画斑纹，其余留白。${total} 份独立的子代记录中，有斑纹的理论期望是多少份？填整数。`,
        figure: pairs("双亲各自的两种选择等可能", [
          ["亲本一", "常或甲"],
          ["亲本二", "常或乙"],
          ["子代记录", `${total} 份`],
        ]),
        unit: "份",
        answer,
        tolerance: 0,
        hint: "把两个亲本的选择两两配对。哪种组合里找不到“常”？",
        guide: [
          amount(
            "一份子代记录同时得到甲和乙的概率是多少？",
            1 / 4,
            "",
            [0, 1],
            "两边都要传出各自的失功能版本。独立事件同时发生时，概率相乘。",
            "亲本一传甲、亲本二传乙的概率各为 1/2，同时发生的概率为 1/2 × 1/2 ＝ 1/4。",
            2,
          ),
        ],
        pitfalls: [
          [total / 2, "只看一个亲本就能确定斑纹吗？再核对另一个亲本传来的版本。"],
          [(3 * total) / 4, "检查是否把只得到一个失功能版本的两种组合也算进去了。"],
        ],
        steps: [
          "两个亲本各有 2 种等可能的选择，独立传递共有 2 × 2 ＝ 4 种等可能的组合。",
          "常/常、常/乙和甲/常都保留了功能。只有甲/乙画斑纹，概率为 1/4。",
          `有斑纹的理论期望为 ${total} × 1/4 ＝ ${answer} 份。实际有斑纹的份数可能上下波动。`,
        ],
        proof: graph.table(
          "亲本一看行，亲本二看列（期望份数）",
          ["传常", "传乙"],
          [
            ["传常", [`留白 ${answer}`, `留白 ${answer}`]],
            ["传甲", [`留白 ${answer}`, `斑纹 ${answer}*`]],
          ],
        ),
      };
    },
  },
  "C18-U02/q1": {
    title: "两类组织的加权均分",
    make(r) {
      const a = int(r, 20, 48),
        b = int(r, 58, 95);
      // 一奇一偶使权重不等，权重和为奇数，商不会恰落在两种舍入结果的中点。
      const wa = 2 * int(r, 1, 5),
        wb = 2 * int(r, 1, 4) + 1;
      const weight = wa + wb;
      const sum = a * wa + b * wb;
      const answer = sum / weight;
      return {
        prompt: `虚构汇总表用同一尺度记录两类组织的同一指标。甲组织得 ${a} 分，权重为 ${wa}，乙组织得 ${b} 分，权重为 ${wb}。权重表示各自所占的份数。两类组织的加权平均值是多少分？保留两位小数。`,
        figure: pairs("同一指标的分值与权重", [
          ["甲分值", `${a} 分`],
          ["甲权重", `${wa} 份`],
          ["乙分值", `${b} 分`],
          ["乙权重", `${wb} 份`],
        ]),
        unit: "分",
        answer,
        tolerance: tol(),
        hint: "把每份看作一张等权的评分卡。先算所有卡片的总分，再按卡片总数平均。",
        guide: [
          amount(
            "按权重展开，两类组织合计有多少份评分？",
            weight,
            "份",
            [1, 3],
            "看每类代表的份数，两类的分值先放在一边。",
            `甲占 ${wa} 份，乙占 ${wb} 份，平均时的分母为 ${wa} + ${wb} ＝ ${weight}。`,
          ),
          amount(
            "把每份评分都计入，总分是多少？",
            sum,
            "分",
            [0, 1, 2, 3],
            "先让每个分值乘它自己的权重，再相加。",
            `甲贡献 ${a * wa} 分，乙贡献 ${b * wb} 分，合计 ${sum} 分。`,
          ),
        ],
        pitfalls: [
          [(a + b) / 2, "直接取两个分值的中点，相当于给两类组织相同的权重。"],
          [(a * wb + b * wa) / weight, "核对权重和组织的对应关系。均分应更靠近权重较大的那一类。"],
        ],
        steps: [
          `两类共占 ${wa} + ${wb} ＝ ${weight} 份，所以按 ${weight} 份求平均。`,
          `甲的总分为 ${a} × ${wa} ＝ ${a * wa} 分，乙的总分为 ${b} × ${wb} ＝ ${b * wb} 分。`,
          `加权均分为 (${a * wa} + ${b * wb}) ÷ ${weight} ≈ ${answer.toFixed(2)} 分，更靠近权重较大的${wa > wb ? "甲" : "乙"}组织的分值。`,
        ],
        proof: graph.table(
          "按份数折算总分与均分（分）",
          ["份数", "总分", "均分"],
          [
            ["甲", [wa, a * wa, a]],
            ["乙", [wb, b * wb, b]],
            ["合并", [weight, sum, answer.toFixed(2) + "*"]],
          ],
        ),
      };
    },
  },
  "C18-U03/q1": {
    title: "可判传递的重组率",
    make(r) {
      const non = 2 * int(r, 12, 49) + 1;
      const recombined = 2 * int(r, 0, 12);
      const unknown = int(r, 3, 22);
      const known = non + recombined;
      const all = known + unknown;
      const answer = (100 * recombined) / known;
      return {
        prompt: `虚构的传递汇总表中，每次传递独立且只计一次。非重组 ${non} 次，重组 ${recombined} 次，另有 ${unknown} 次无法分型。仅在能够判断的传递中，估计重组率为百分之几？${percentInput}`,
        figure: bars("按判读结果计数", "次", [
          ["非重组", non],
          ["重组", recombined],
          ["无法分型", unknown],
        ]),
        unit: "%",
        answer,
        tolerance: tol(),
        hint: "逐行判断能否确定重组状态。只有能判断的两类才共同构成分母。",
        guide: [
          amount(
            "合计有多少次传递能确定是否重组？",
            known,
            "次",
            [0, 1, 2],
            "非重组也是明确的判读结果。无法分型的传递要单列。",
            `已判明的两类互不重叠，合计 ${non} + ${recombined} ＝ ${known} 次。${unknown} 次无法分型的传递不进入分母。`,
          ),
        ],
        pitfalls: [
          [(100 * (recombined + unknown)) / all, "无法分型的传递没有确定的归类，不能全部并入重组一栏。"],
          recombined === 0
            ? [100, "先核对题目指定的类别。没有观察到重组时，全部可判记录都属非重组。"]
            : [(100 * recombined) / all, "只把无法分型的传递计入分母，相当于把它们全算作非重组。"],
        ],
        steps: [
          `无法分型的 ${unknown} 次不能归入任一类，分子和分母都排除这部分。`,
          `非重组和重组合计 ${non} + ${recombined} ＝ ${known} 次，其中重组 ${recombined} 次。`,
          `可判传递中的重组率估计为 ${recombined} ÷ ${known} × 100% ≈ ${answer.toFixed(2)}%。${recombined === 0 ? "本表未见重组，不能断定重组不可能发生。" : "这个比例只描述可判的部分。"}`,
        ],
        proof: graph.path(
          "只在可判记录中计算",
          [
            ["可判合计", `${non} + ${recombined} ＝ ${known} 次`],
            ["重组占比", `${recombined}/${known}`],
            ["重组率", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
      };
    },
  },
  "C18-U03/q2": {
    title: "全部吻合的概率",
    make(r) {
      const direction = pick(r, ["向左", "向右"]);
      // 从 8 次起，保留六位小数可避开 1/128 恰好落在半个末位的情形。
      const n = int(r, 8, 14);
      const count = 2 ** n;
      const answer = 1 / count;
      return {
        prompt: `虚构的传递卡只记向左或向右。无连锁时，每次与事先指定的方向吻合的概率为 1/2。看记录前已指定“${direction}”。${n} 次独立且可判的传递全部${direction}的概率是多少？用 0 到 1 之间的数表示，可填分数或保留六位小数。`,
        figure: pairs("无连锁时的独立记录", [
          ["预定方向", direction],
          ["单次吻合", "1/2"],
          ["可判传递", `${n} 次`],
        ]),
        unit: "",
        answer,
        tolerance: tol(6),
        hint: "从第一张卡起就要吻合。若第一张可以任取方向，所求事件会有什么变化？",
        guide: [
          decide(
            "第一张卡是否也要符合指定方向？",
            ["可任选，再按它来定方向", `必须${direction}`],
            1,
            [0, 1],
            "留意看记录和指定方向的先后顺序。",
            `在看第一张卡之前已经指定${direction}，第一张也有 1/2 的机会符合要求。`,
          ),
          amount(
            `${n} 次传递一共有多少种等可能的方向排列？`,
            count,
            "种",
            [1, 2],
            "每多一张卡，已有的每种排列都能接上两个方向中的一个。",
            `每次有 2 种方向，各次独立，排列数为 2^${n} ＝ ${count}。`,
          ),
        ],
        pitfalls: [
          [2 / count, "若事后挑方向，全向左或全向右都能入选。这里在观察前就限定了其中一种。"],
          [1 / 2, "单次吻合还不够，题目要求每次独立传递都吻合。"],
        ],
        steps: [
          `无连锁时，每次${direction}的概率都是 1/2，第一张卡也要满足这个条件。`,
          `各次独立，${n} 张卡共有 2^${n} ＝ ${count} 种等可能排列。`,
          `若事后任选方向，全向左、全向右这 2 种排列都算。事先指定${direction}，只剩 1 种符合要求，概率为 1/${count} ≈ ${answer.toFixed(6)}。`,
        ],
        proof: graph.path(
          `事先指定${direction}`,
          [
            ["全部排列", `2^${n} ＝ ${count} 种`],
            ["符合预定", "1 种"],
            ["全部吻合", `1/${count} ≈ ${answer.toFixed(6)}`],
          ],
          [2],
        ),
      };
    },
  },
  "C18-U04/q1": {
    title: "病例对照的比值比",
    make(r) {
      // 让两组的比值有明显区别，避免倒数、比例之比和正确答案舍入后重合。
      const base = pick(r, [10, 30]);
      const a = base + int(r, 0, 8),
        b = 2 * int(r, 10, 13) + 1;
      const c = 2 * int(r, 10, 13) + 1,
        d = base + 2 * int(r, 0, 4) + 1;
      const answer = (a * d) / (b * c);
      return {
        prompt: `虚构的病例对照表按人计数，每人只占一格。病例组带标记 ${a} 人，未带 ${b} 人。对照组带标记 ${c} 人，未带 ${d} 人。病例组相对对照组带标记的比值比（OR）是多少？结果无量纲，保留两位小数。`,
        figure: bars("病例与对照的标记分布", "人", [
          ["病例带标记", a],
          ["病例未带", b],
          ["对照带标记", c],
          ["对照未带", d],
        ]),
        unit: "",
        answer,
        tolerance: tol(),
        hint: "这里不求风险比。先在每组内用带标记人数除以未带人数，再确定哪组的比值作分子。",
        guide: [
          amount(
            "病例组内，带标记与未带标记的人数之比是多少？",
            a / b,
            "",
            [0, 1],
            "分母只数病例组内未带标记的人。",
            `病例组有 ${a} 人带标记，${b} 人未带，组内比值是 ${a}/${b}。下一步保留这个分数。`,
            4,
          ),
          amount(
            "对照组按相同顺序计算，组内比值是多少？",
            c / d,
            "",
            [2, 3],
            "仍把带标记的人数放在分子，两格都取自对照组。",
            `对照组的比值是 ${c}/${d}。以对照组为参照，最后要除以这个分数。`,
            4,
          ),
        ],
        pitfalls: [
          [(b * c) / (a * d), "核对参照组。题目要求用病例组的比值除以对照组的比值。"],
          [
            (a * (c + d)) / (c * (a + b)),
            "带标记人数除以全组人数得到组内占比。算比值时，分母只计未带标记的人。",
          ],
        ],
        steps: [
          `病例组内，带标记对未带标记的比值为 ${a}/${b}。`,
          `对照组按相同顺序计算，得到 ${c}/${d}。两组都按人数计，不按标记份数计。`,
          `病例组相对对照组的 OR ＝ (${a}/${b}) ÷ (${c}/${d}) ＝ ${a * d}/${b * c} ≈ ${answer.toFixed(2)}。这张表按病例和对照分组，不能直接据此估计发病风险比。`,
        ],
        proof: graph.table(
          `病例比值 ÷ 对照比值 ≈ ${answer.toFixed(2)}`,
          ["病例", "对照"],
          [
            ["带标记", [a, c]],
            ["不带", [b, d]],
            ["组内比值", [`${a}/${b}*`, `${c}/${d}*`]],
          ],
        ),
      };
    },
  },
  "C18-U04/q2": {
    title: "两组风险差",
    make(r) {
      // 各组风险用百分数表示时至多两位小数，差值可以直接复核。
      const marked = pick(r, [40, 80, 125, 200]);
      const unmarked = pick(r, [50, 100, 250, 400]);
      const a = int(r, 0, marked),
        b = int(r, 1, unmarked - 1);
      const first = (100 * a) / marked,
        second = (100 * b) / unmarked;
      const answer = (100 * (a * unmarked - b * marked)) / (marked * unmarked);
      const meaning = answer === 0 ? "两组风险相同" : `带标记组风险较${answer > 0 ? "高" : "低"}`;
      return {
        prompt: `虚构队列按起初是否带标记分组。所有人起初都未发生该事件，观察期相同，无失访，每人只计首次事件。带标记组共 ${marked} 人，其中 ${a} 人发生事件。未带组共 ${unmarked} 人，其中 ${b} 人发生事件。用带标记组风险减去未带组风险，风险差是多少个百分点？可为负数，保留两位小数。`,
        figure: bars("同一观察期内的人数", "人", [
          ["带标记总数", marked],
          ["带标记事件", a],
          ["未带总数", unmarked],
          ["未带事件", b],
        ]),
        unit: "个百分点",
        answer,
        tolerance: tol(),
        hint: "每组的事件人数只除以本组起初的总人数。把两组风险写成百分数，再按题目指定的顺序相减。",
        guide: [
          amount(
            "带标记组在这段时间内的事件风险为百分之几？",
            first,
            "%",
            [0, 1],
            "起初全组都可能发生事件，分母包括后来发生事件的人。",
            `带标记组 ${marked} 人中有 ${a} 人发生事件，风险为 ${a} ÷ ${marked} × 100% ＝ ${first.toFixed(2)}%。`,
            2,
          ),
          decide(
            "按题目指定的方向，哪一组是计算风险差的参照组？",
            ["未带组", "带标记组"],
            0,
            [0, 1, 2, 3],
            "算风险差时，减去的是参照组的风险。",
            "题目以未带组为参照。带标记组的风险较低时，负号本身就传达了方向。",
          ),
        ],
        pitfalls:
          answer === 0
            ? [[first, "两组风险相等时，还需要将这两个百分数相减。"]]
            : [
                [-answer, "核对减法顺序。以未带组为参照，保留带标记组减未带组所得的正负号。"],
                [answer / 100, "若先把两个风险写成小数并相减，还要将差乘 100，换算成百分点。"],
              ],
        steps: [
          `带标记组无失访，事件风险为 ${a} ÷ ${marked} × 100% ＝ ${first.toFixed(2)}%。`,
          `未带组另用本组总人数作分母，风险为 ${b} ÷ ${unmarked} × 100% ＝ ${second.toFixed(2)}%。`,
          `带标记组减未带组，风险差为 ${first.toFixed(2)} − ${second.toFixed(2)} ＝ ${answer.toFixed(2)} 个百分点。表中${meaning}，仅凭组间比较不能判定因果。`,
        ],
        proof: graph.pairs(
          "按带标记组减未带组计算",
          [
            ["带标记组", `${a}/${marked} ＝ ${first.toFixed(2)}%`],
            ["未带组", `${b}/${unmarked} ＝ ${second.toFixed(2)}%`],
            ["风险差", `${answer.toFixed(2)} 个百分点`],
          ],
          [2],
        ),
      };
    },
  },
  "C18-U05/q1": {
    title: "历史项目构成",
    make(r) {
      const counts = [2 * int(r, 4, 21) + 1, 2 * int(r, 6, 25), 2 * int(r, 5, 28), 2 * int(r, 3, 14)];
      const index = int(r, 0, 3);
      const category = categories[index];
      const selected = counts[index];
      const total = counts.reduce((sum, value) => sum + value, 0);
      const answer = (100 * selected) / total;
      return {
        prompt: `一张虚构的历史统计图列出同一时期、同一地区的全部项目，每个项目按主类别只计一次。图谱类 ${counts[0]} 项、调查类 ${counts[1]} 项、教学类 ${counts[2]} 项、其他类 ${counts[3]} 项。${category}类占全部项目的百分之几？只统计项目构成，不评价疗效。${percentInput}`,
        figure: parts(
          "同期项目按主类别归档",
          "项",
          categories.map((name, i) => [name + "类", counts[i]]),
        ),
        unit: "%",
        answer,
        tolerance: tol(),
        hint: "看清统计图的范围。分母要覆盖所有类别，所求类别也包括在内。",
        guide: [
          amount(
            "这张图一共收录多少个项目？",
            total,
            "项",
            [0, 1, 2, 3],
            "四类覆盖全部项目，每个项目只归一类。",
            `四类没有重叠，可以直接相加，${counts.join(" + ")} ＝ ${total} 项。`,
          ),
        ],
        pitfalls: [
          [(100 * selected) / (total - selected), "若分母只含另外三类，就成了这一类与其余类别的数量之比。"],
          [(100 * (total - selected)) / total, `核对分子。题目只问${category}类，另外三类要从分子中排除。`],
        ],
        steps: [
          `四类互斥且没有遗漏，合计 ${counts.join(" + ")} ＝ ${total} 项。`,
          `只取${category}类的 ${selected} 项作分子，其余 ${total - selected} 项只计入分母。`,
          `${category}类占 ${selected} ÷ ${total} × 100% ≈ ${answer.toFixed(2)}%。这个比例描述当时的项目构成，不能用来推断疗效。`,
        ],
        proof: graph.pairs(
          `复核${category}类的占比`,
          [
            [category + "类", `${selected} 项`],
            ["另三类", `${total - selected} 项`],
            ["全部", `${total} 项`],
            ["所占比例", answer.toFixed(2) + "%"],
          ],
          [3],
        ),
      };
    },
  },
  "C18-U05/q2": {
    title: "两期项目数增减",
    make(r) {
      const category = pick(r, categories);
      const before = 40 * int(r, 2, 8),
        after = 20 * (2 * int(r, 2, 8) + 1);
      const p = 5 * int(r, 1, 18),
        q = 5 * int(r, 1, 18);
      const oldCount = (before * p) / 100,
        newCount = (after * q) / 100;
      const answer = newCount - oldCount;
      const shareChange = q - p;
      const change =
        answer === 0 ? "两期项数相同" : `后期${answer > 0 ? "增加" : "减少"}了 ${Math.abs(answer)} 项`;
      return {
        prompt: `虚构档案按同一口径汇总两期项目。前期共 ${before} 项，${category}类占 ${p}%。后期共 ${after} 项，${category}类占 ${q}%。两期占比均为精确值。后期的${category}类比前期增加了多少项？按后期减前期填整数，减少填负数，持平填零。`,
        figure: pairs(`两期总数与${category}类占比`, [
          ["前期总数", `${before} 项`],
          ["前期占比", `${p}%`],
          ["后期总数", `${after} 项`],
          ["后期占比", `${q}%`],
        ]),
        unit: "项",
        answer,
        tolerance: 0,
        hint: "两期总数不同，占比上升时项数也可能减少。先把各期占比换成对应的项数。",
        guide: [
          amount(
            `后期的${category}类共有多少项？`,
            newCount,
            "项",
            [2, 3],
            "后期的百分数要乘后期全部项目的数量。",
            `后期共 ${after} 项，其中${category}类有 ${after} × ${q}% ＝ ${newCount} 项。`,
          ),
        ],
        pitfalls: [
          answer === 0
            ? [newCount, "再减去前期同一类的项数。两期总数不同也可能得到相同的分类项数。"]
            : [-answer, "先确认相减的是项数，再核对先后顺序。后期项数较少时，增加量应带负号。"],
          Math.abs(shareChange) === Math.abs(answer)
            ? [newCount + oldCount, "两期项数相加得到累计数，题目要求两期相差多少项并保留方向。"]
            : [shareChange, "两期占比直接相减得到的是百分点差。按各期总数换算后，才能比较项数。"],
        ],
        steps: [
          `前期以 ${before} 项为基数，${category}类有 ${before} × ${p}% ＝ ${oldCount} 项。`,
          `后期基数变为 ${after} 项，同一类有 ${after} × ${q}% ＝ ${newCount} 项。`,
          `后期减前期，${newCount} − ${oldCount} ＝ ${answer} 项。${change}。`,
        ],
        proof: graph.table(
          `${category}类净变化 ${answer} 项`,
          ["总数", "占比", "该类项数"],
          [
            ["前期", [before, `${p}%`, `${oldCount}*`]],
            ["后期", [after, `${q}%`, `${newCount}*`]],
          ],
        ),
      };
    },
  },
};
