import { choose, numeric, reason, type Topic } from "./explore-kit.ts";
import { pairs as summary, parts, table, tracks } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { pairs } from "./variant-kit.ts";

const generations = ["F₀", "F₁", "F₂", "F₃", "F₄"];
const archives = [
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 4],
];
const archiveNames = archives.map((row) => row.map((i) => generations[i]).join("、"));
const indicators = ["A", "B", "C"];

export const evolutionCases: Topic[] = [
  reason({
    key: "C11-U09/x-unexposed-generation",
    title: "谱系有缺档，最早能用哪一代的记录",
    intro:
      "先把直接涉及的对象标到谱系上。生殖细胞按其参与形成的后代标代次。再对照留存的记录，看哪一份最早越过这条界线。",
    boundary: "只按虚构档案列出的对象判断，假定该因素没有再次出现。缺档时不能推断那一代的表型。",
    task: "保留 F₁ 和 F₃ 的记录，切换母系和父系。分别找出理论上最早可检验的一代和最早可用的记录，看两者何时分开。",
    refs: { slides: [124, 127], guide: [186, 202], en: [556] },
    axes: [choose("谱系", ["母系", "父系"]), choose("留存的后代记录", archiveNames, 2)],
    solve([paternal, file]) {
      const branch = paternal ? "父系" : "母系";
      const parent = paternal ? "F₀ 父亲" : "F₀ 孕体和 F₁ 胎儿";
      const cells = paternal ? "父亲的生殖细胞" : "胎儿的生殖细胞";
      const last = paternal ? 1 : 2;
      const first = last + 1;
      const records = archives[file];
      const earliest = records.find((i) => i >= first);
      const outside = generations[first];
      const available = earliest === undefined ? "暂无" : generations[earliest];
      const reasonForLimit = paternal
        ? "父亲的生殖细胞参与形成 F₁，所以 F₁ 仍在直接涉及范围内。"
        : "F₁ 胎儿本身在范围内，其生殖细胞参与形成 F₂，所以还要算到 F₂。";
      const comparison =
        earliest === first
          ? "这一代恰好有记录，可以从这里开始检验。"
          : earliest === undefined
            ? `仅存的 ${archiveNames[file]} 都还在范围内。`
            : `这一代缺档，最早可用的是 ${available} 的记录。`;
      const proof = summary(
        `${branch}档案能支持什么判断`,
        [
          ["首次超出范围", outside],
          ["留存的记录", archiveNames[file]],
          ["最早可用记录", available],
          ["仍可能的解释", earliest === undefined ? "直接影响" : "共同生活环境"],
        ],
        [2],
      );
      return {
        prompt: `虚构${branch}档案中，某因素只直接涉及 ${parent}及${cells}，此后未再出现。后代仅存 ${archiveNames[file]} 两份记录，表型都与 F₀ 相似。有超出直接涉及范围的记录吗？若有，最早是哪一代？仅凭表型相似就能证明跨代遗传吗？`,
        figure: summary(`${branch}档案中的已知信息`, [
          ["直接涉及", parent],
          ["还涉及", cells],
          ...records.map((i): [string, string] => [generations[i] + " 表型", "与 F₀ 相似"]),
        ]),
        check: {
          ask: "首个超出直接涉及范围的世代，在这两份记录里吗？",
          options: ["这一代有记录", "这一代缺档"],
          answer: earliest === first ? 0 : 1,
          why: `${reasonForLimit}再查下一代 ${outside}，它${earliest === first ? "在留存的两份记录中" : "没有留下记录"}。`,
        },
        steps: [
          reasonForLimit,
          `从 ${generations[last]} 再往后一代，${outside} 首次超出范围。${comparison}`,
          earliest === undefined
            ? "两份记录中的相似表型都可能来自直接影响。范围外缺少记录，既不能认定跨代遗传，也不能断言相似性已经消失。"
            : `${available} 超出了直接涉及范围，但共同生活环境也可能让两代表型相似。单凭表型相似无法证明跨代遗传。`,
        ],
        stepFigures: [
          table(
            "直接涉及的对象分别计入哪一代",
            ["计入哪代"],
            paternal
              ? [
                  ["父亲", ["F₀"]],
                  [cells, ["F₁*"]],
                ]
              : [
                  ["孕体", ["F₀"]],
                  ["胎儿", ["F₁"]],
                  [cells, ["F₂*"]],
                ],
          ),
          tracks("对齐代次与记录，横线表示缺档", [
            ["代次", generations],
            ["范围", generations.map((_, i) => (i < first ? "内" : i === first ? "外*" : "外"))],
            ["表型", generations.map((_, i) => (i === 0 ? "参照" : records.includes(i) ? "相似" : "—"))],
          ]),
          proof,
        ],
        proof,
        result: `${outside} 是首个可检验的世代。${comparison}现有记录不足以证明跨代遗传。`,
      };
    },
  }),
  numeric({
    key: "C13-U08/x-trajectory-rank",
    title: "沿拟时序，读数上升的相邻对占多少",
    intro:
      "相似状态在同一条轨迹上排得近，独立线索指定哪一端更早。按这个方向比较相邻读数。n 张快照可以做 n − 1 次相邻比较，严格上升的次数记作 N↑。",
    boundary:
      "n 个虚构快照沿无分支轨迹排序。相邻对等权，分子只数按指定方向严格上升的对数，相等时仍计入分母。坐标间距不能换算成小时，相邻也不能证明亲子关系。",
    task: "选指标 C，只换起点。找出两次都不算上升的那一对，解释两次上升比例之和为什么小于 100%。",
    refs: { slides: [70], zh: [363], en: [419] },
    metric: "读数严格上升的相邻对占比",
    formula: "r=\\frac{N_{\\uparrow}}{n-1}\\times100\\%",
    axes: [
      choose("起点", ["乙", "戊"]),
      choose("甲、丁的坐标", ["2、5", "5、2"]),
      choose("指标", indicators, 2),
    ],
    solve([reverse, swap, index]) {
      const indicator = indicators[index];
      const cards = [
        { name: "甲", rank: swap ? 5 : 2, value: [1, 2, 6][index] },
        { name: "乙", rank: 1, value: [9, 8, 7][index] },
        { name: "丙", rank: 4, value: [4, 6, 5][index] },
        { name: "丁", rank: swap ? 2 : 5, value: [6, 7, 2][index] },
        { name: "戊", rank: 6, value: [7, 1, 8][index] },
        { name: "己", rank: 3, value: [3, 4, 5][index] },
      ];
      const order = [...cards].sort((a, b) => (reverse ? b.rank - a.rank : a.rank - b.rank));
      const [start, next] = order;
      const changes = order.slice(1).map((to, i) => {
        const from = order[i];
        return { from, to, delta: to.value - from.value };
      });
      const total = changes.length;
      const rises = changes.filter((pair) => pair.delta > 0);
      const up = rises.length;
      const down = changes.filter((pair) => pair.delta < 0).length;
      const flat = total - up - down;
      const answer = (100 * up) / total;
      const sequence = order.map((card) => card.name).join("→");
      const proof = parts(
        `从${start.name}出发，上升 ${up}/${total} = ${answer}%`,
        "对",
        [
          ["上升", up],
          ["持平", flat],
          ["下降", down],
        ],
        [0],
      );
      const perCard = (100 * up) / cards.length;
      const denominatorHint = "分母要数相邻对。起点没有前一张可比。";
      const pitfalls: [number, string][] = [
        [(100 * down) / total, `检查是否从${start.name}出发。方向颠倒时，上升和下降会互换。`],
        [perCard, denominatorHint],
        [up, "用上升次数除以全部比较次数，再化成百分数。"],
      ];
      if (!Number.isInteger(perCard)) pitfalls.push([Math.round(perCard), denominatorHint]);
      if (flat) {
        pitfalls.push(
          [(100 * (up + flat)) / total, "读数持平时，后值没有变大。这一对只计入分母。"],
          [(100 * up) / (total - flat), "持平的一对也相邻，分母里要保留。"],
        );
      }
      return {
        prompt: `六张虚构快照在一条无分支的轨迹上。按甲、乙、丙、丁、戊、己的顺序，坐标为 ${cards.map((c) => c.rank).join("、")}，指标 ${indicator} 的读数为 ${cards.map((c) => c.value).join("、")}。已知${start.name}是起点。沿坐标从这一端走到另一端，读数严格上升的相邻对占全部相邻对的百分之几？填百分号前的整数。`,
        figure: pairs(`指标 ${indicator} 的快照，按编号列出`, [
          ...cards.map((c): [string, string] => [c.name, `坐标 ${c.rank}　读数 ${c.value}`]),
          ["起点", start.name],
        ]),
        answer,
        unit: "%",
        tolerance: 0,
        hint: "先按坐标从指定的一端排好快照，再逐对比较读数。即使两次读数相等，也完成了一次比较。",
        guide: [
          decide(
            `从${start.name}出发，紧接着是哪张快照？`,
            ["甲", "丁"],
            next.name === "甲" ? 0 : 1,
            [0, 3, cards.indexOf(start), 6],
            "在轨迹内侧找与起点坐标相邻的那张，先别看指标大小。",
            `${start.name}的坐标是 ${start.rank}，沿轨迹下一格是坐标 ${next.rank} 的${next.name}。`,
          ),
          amount(
            "沿指定方向，后一张读数更大的相邻对有几对？",
            up,
            "对",
            [0, 1, 2, 3, 4, 5, 6],
            "逐对用后值减前值，只数差为正的相邻对。",
            `${rises.map((p) => p.from.name + "→" + p.to.name).join("、")} 的读数上升，共 ${up} 对。`,
          ),
        ],
        steps: [
          `${start.name}在坐标${reverse ? "最大" : "最小"}的一端，按坐标${reverse ? "递减" : "递增"}排列得到${sequence}。指标读数随各自的快照移动。`,
          `每对用后值减前值。第一对的差为 ${next.value} − ${start.value} = ${next.value - start.value}。共 ${up} 对上升、${down} 对下降${flat ? "、" + flat + " 对持平" : ""}。`,
          `六张快照共做 6 − 1 = ${total} 次相邻比较。${flat ? "持平的一对只计入分母。" : ""}上升比例为 ${up} ÷ ${total} × 100% = ${answer}%。这个比例描述相邻读数的变化方向，不能当作变化速度。`,
        ],
        stepFigures: [
          tracks(`从${start.name}出发排好快照`, [
            ["坐标", order.map((c) => String(c.rank))],
            ["快照", order.map((c) => c.name)],
            ["读数", order.map((c) => String(c.value))],
          ]),
          table(
            "后值减前值，标出正差",
            ["前值", "后值", "差"],
            changes.map(({ from, to, delta }) => [
              from.name + "→" + to.name,
              [from.value, to.value, delta > 0 ? `+${delta}*` : delta],
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),
];
