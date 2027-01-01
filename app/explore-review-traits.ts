import { numeric, range, type NumericTopic } from "./explore-kit.ts";
import { bars as givenBars, pairs, parts as givenParts, tol } from "./variant-kit.ts";
import { choose as combinations } from "../labs/math.ts";
import { bars, parts, path, table, tracks, tree } from "./frame-kit.ts";
import { amount } from "./guide.ts";

export const traitsReview: NumericTopic[] = [
  numeric({
    key: "C14-U05/x-twin-denominators",
    title: "从有斑者中抽一人，怎么算同现概率",
    intro:
      "同一份双生子名册可以按对统计，也可以按人抽取。两人都有星斑的一对，按对只算一次，在有斑者名单上却占两个位置。先用有斑人数和对数还原配对情况。",
    boundary:
      "虚构名册完整，每人只属于一对，星斑只记有无。概率仅针对名册中等可能抽到的有斑者。两种口径都不能直接当作遗传率。",
    task: "固定有斑人数，增加两人都无斑的对数。两人都有斑的对数会怎样变？再找出两种口径结果相等的情形。",
    metric: "抽到有斑者后另一人也有斑的概率",
    refs: { slides: [33, 34, 35], zh: [226], en: [555] },
    axes: [
      range("双生子总对数", 26, 31, 1, 30, "对"),
      range("两人都无斑", 2, 5, 1, 4, "对"),
      range("有斑总人数", 29, 42, 1, 36, "人"),
    ],
    formula: String.raw`C=M-(N-U),\qquad P=\frac{2C}{M}`,
    solve: ([pairsAll, neither, marked]) => {
      const eligible = pairsAll - neither;
      const both = marked - eligible;
      const one = eligible - both;
      const answer = (200 * both) / marked;
      const byPair = (100 * both) / eligible;
      const proof = table(
        "同一名册的两种口径",
        ["符合", "可抽取", "占比"],
        [
          ["按对", [both + " 对", eligible + " 对", byPair.toFixed(2) + "%"]],
          ["按人", [2 * both + " 人", marked + " 人", answer.toFixed(2) + "%*"]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (both && one) pitfalls.push([byPair, "检查是否按对计算了同现率。这里抽取的是有斑的人。"]);
      if (both)
        pitfalls.push([(100 * both) / marked, "一对中两人都有斑时，两人都可能被抽到。分子也要按人计。"]);
      else pitfalls.push([100, "排除都无斑的配对后，再看每对中有没有第二名有斑者。"]);
      return {
        prompt: `虚构名册有 ${pairsAll} 对双生子，每人只记一次。其中 ${neither} 对两人都无星斑。整本名册共有 ${marked} 人有星斑。从所有有斑者中等概率抽一人，同一对的另一人也有斑的概率为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("双生子名册的三项合计", [
          ["全部", pairsAll + " 对"],
          ["都无斑", neither + " 对"],
          ["有斑者", marked + " 人"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "给每个至少一人有斑的配对先计一人。剩下的有斑者只能是这些配对里的第二人。",
        guide: [
          amount(
            "至少一人有斑的有多少对？",
            eligible,
            "对",
            [0, 1],
            "把两人都无斑的配对排除。",
            `全部 ${pairsAll} 对中排除 ${neither} 对，剩 ${eligible} 对至少一人有斑。`,
          ),
          amount(
            "两人都有斑的有多少对？",
            both,
            "对",
            [0, 1, 2],
            "每个合格配对先占去一个有斑名额。还剩多少个名额？",
            `${eligible} 对先各计一人，多出的 ${marked} − ${eligible} = ${both} 人分属 ${both} 对。`,
          ),
        ],
        steps: [
          `设总对数为 N，都无斑的对数为 U。至少一人有斑的有 N − U = ${pairsAll} − ${neither} = ${eligible} 对。`,
          `有斑人数 M 为 ${marked}。这 ${eligible} 对先各计一人，余下 ${marked} − ${eligible} = ${both} 人只能是各对中的第二人。所以同现对数 C 为 ${both}，仅一人有斑的有 ${one} 对。`,
          `同现的一对中，抽到谁都符合要求。这类有斑者共有 2 × ${both} = ${2 * both} 人。仅一人有斑的配对给分母贡献 ${one} 人。`,
          `按人计算，所求概率为 ${2 * both}/${marked}，写成百分数约为 ${answer.toFixed(2)}%。若改为在至少一人有斑的配对中按对抽取，同现率约为 ${byPair.toFixed(2)}%。${both && one ? "按人抽取时，同现的一对能提供两名候选者，所得比例更高。" : "这批合格配对只有一种类型，两种口径的结果相同。"}`,
        ],
        stepFigures: [
          parts(
            "先筛出至少一人有斑的配对",
            "对",
            [
              ["至少一人", eligible],
              ["都无斑", neither],
            ],
            [0],
          ),
          table(
            "按每对有斑人数还原记录",
            ["对数", "有斑人数"],
            [
              ["两人", [both + "*", 2 * both]],
              ["一人", [one, one]],
              ["合计", [eligible, marked]],
            ],
          ),
          tree("有斑者来自哪类配对", marked + " 人", [
            ["两人有斑", both + " 对", 2 * both + " 人符合"],
            ["一人有斑", one + " 对", one + " 人不符"],
          ]),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C14-U08/x-score-calibration",
    title: "预测的总人数吻合，各评分组也准确吗",
    intro:
      "两组的预测误差可能方向相反。先在每组内比较预测发生率和实际发生率，取差的绝对值，再按各组人数加权平均。这样一组多估的部分就不会抵消另一组少估的部分。",
    boundary:
      "只比较虚构随访中同一表型、同一时限的记录。所求偏差以百分点计，随分组方式和样本构成而变。它描述这次分组预测与观察的差距，不能评判某一个人的结局。",
    task: "从预设开始，核对合并后的预测与观察人数。再让低分组比预测少 6 人，比较合并误差和分组绝对偏差各自怎样变化。",
    metric: "按人数加权的平均绝对偏差",
    refs: { slides: [57, 58], zh: [428], en: [533] },
    axes: [range("低分组实际出现", 2, 18, 1, 16, "人"), range("高分组实际出现", 72, 108, 3, 84, "人")],
    formula: String.raw`E=100\frac{\sum_i |O_i-n_i p_i|}{\sum_i n_i}`,
    solve: ([low, high]) => {
      const a = low - 10,
        b = high - 90;
      const absolute = Math.abs(a) + Math.abs(b);
      const answer = absolute / 4;
      const net = Math.abs(a + b) / 4;
      const equal = (Math.abs(a) + Math.abs(b) / 3) / 2;
      const proof = table(
        "分组后取绝对值与先合并的差别",
        ["人数偏差", "百分点"],
        [
          ["分组累加", [absolute, answer.toFixed(2) + "*"]],
          ["合并再算", [Math.abs(a + b), net.toFixed(2)]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (net !== answer)
        pitfalls.push([
          net,
          equal === net
            ? "先检查是否在各组内取了绝对值，再核对权重是否按人数分配。"
            : "两组的偏差会互相抵消。先在组内取绝对值，再做加权平均。",
        ]);
      if (equal !== answer && equal !== net)
        pitfalls.push([equal, "两组人数不同。把两组的百分点差直接平分，相当于给了相同的权重。"]);
      pitfalls.push([25, "这是全体的预测发生率。题目要求预测和观察之间的偏差。"]);
      return {
        prompt: `虚构队列随访期相同，记录完整。低分组 100 人，预测发生率 10%，实际 ${low} 人出现目标表型。高分组 300 人，预测发生率 30%，实际 ${high} 人出现。分别取各组实际发生率与预测发生率之差的绝对值，再按人数加权平均。结果是多少个百分点？保留两位小数。`,
        figure: pairs("同一观察期内的分组记录", [
          ["低分组", "100 人，预测 10%"],
          ["低分组出现", low + " 人"],
          ["高分组", "300 人，预测 30%"],
          ["高分组出现", high + " 人"],
        ]),
        answer,
        unit: "个百分点",
        tolerance: tol(2),
        hint: "组内发生率之差乘本组人数，得到人数之差。先把各组人数差的绝对值相加，再按全体人数折算。",
        guide: [
          amount(
            "高分组实际发生率是百分之几？填百分号前的数。",
            high / 3,
            "%",
            [2, 3],
            "用高分组的实际出现人数除以本组总人数，再换算成百分数。",
            `实际发生率为 ${high}/300 = ${high / 3}%。对照同组预测的 30%，可以核对偏差方向。`,
          ),
          amount(
            "高分组实际出现人数减预测人数是多少？少于预测时填负数。",
            b,
            "人",
            [2, 3],
            "对照本组的观察数和预测数，这一步先保留方向。",
            `高分组的差为 ${high} − 90 = ${b} 人。求平均绝对偏差时，这组要计入 ${Math.abs(b)} 人。`,
          ),
        ],
        steps: [
          `分别用本组的观察人数 O 除以组内人数 n。低分组实际发生率为 ${low}/100 = ${low}%，高分组为 ${high}/300 = ${high / 3}%。两组的预测概率 p 分别为 10% 和 30%。`,
          `组人数乘以预测概率，预计两组分别出现 10 人和 90 人。用观察人数减预测人数，低分组为 ${low} − 10 = ${a} 人，高分组为 ${high} − 90 = ${b} 人。两组合并观察到 ${low + high} 人。`,
          `组内发生率绝对差乘以组人数，恰好是人数差的绝对值。低分组计 ${Math.abs(a)} 人，高分组计 ${Math.abs(b)} 人，合计 ${absolute} 人。`,
          `按全体 400 人折算，平均绝对偏差为 ${absolute} ÷ 400 × 100 = ${answer.toFixed(2)} 个百分点。${net === answer ? "两组没有方向相反的误差，先合并再算恰好相同。" : `若先合并，正负偏差会相互抵消，算出的偏差只有 ${net.toFixed(2)} 个百分点。`}`,
        ],
        stepFigures: [
          bars(
            "同一时期的发生率",
            "%",
            [
              ["低分预测", 10],
              ["低分观察", low],
              ["高分预测", 30],
              ["高分观察", high / 3],
            ],
            [1, 3],
          ),
          table(
            "观察减预测（人）",
            ["观察", "预测", "差值"],
            [
              ["低分", [low, 10, a + "*"]],
              ["高分", [high, 90, b + "*"]],
              ["合计", [low + high, 100, a + b]],
            ],
          ),
          path(
            "先分别取绝对值（人）",
            [
              ["低分组", Math.abs(a)],
              ["高分组", Math.abs(b)],
              ["相加", absolute],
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
    key: "C15-U03/x-tetrad-bound",
    title: "只剩四分体合计，至少几组偏离二比二",
    intro:
      "完整四分体按组记录时，可以逐组核对两深两浅。若档案只剩组数与深色格总数，一组至多能让总数偏离两深两浅的预期两格。先找必须偏离的组数下限，再看能否排出这样的记录。",
    boundary:
      "纸面颜色只代表两类观察结果。每组四格都已判读，组内次序不限，允许一组有零到四个深色格。合计数只能限制分组方式，不能确定核或胞质机制。",
    task: "固定为 8 组，从 16 个深色格开始逐格增加。比较多一格、多两格和多三格时的下限。再向相反方向调整。",
    metric: "偏离两深两浅的最少组数",
    refs: { slides: [15], zh: [325, 326], en: [54] },
    axes: [range("完整四分体", 5, 10, 1, 8, "组"), range("深色格总数", 0, 20, 1, 19, "格")],
    formula: String.raw`K_{\min}=\left\lceil\frac{|D-2N|}{2}\right\rceil`,
    solve: ([n, dark]) => {
      const expected = 2 * n,
        delta = dark - expected,
        distance = Math.abs(delta);
      const full = Math.floor(distance / 2),
        odd = distance % 2;
      const answer = full + odd;
      // Index by the number of dark cells in one tetrad. Realise the bound
      // with deviations of the same sign, including one partial group if needed.
      const groups = [0, 0, n - answer, 0, 0];
      groups[delta > 0 ? 4 : 0] = full;
      groups[delta > 0 ? 3 : 1] = odd;
      const used = groups.map((_, i) => i).filter((i) => groups[i] > 0);
      const proof = table(
        "核对组数和深色格总数",
        ["组数", "深色格"],
        [
          ["两深两浅", [groups[2], 2 * groups[2]]],
          ["其余各组", [answer + "*", dark - 2 * groups[2]]],
          ["合计", [n, dark]],
        ],
      );
      const pitfalls: [number, string][] = [];
      if (distance > 1) pitfalls.push([distance, "格数之差不一定等于组数。一组最多可以多两格或少两格。"]);
      if (odd) pitfalls.push([full, "整除后还有一格偏差。只用已经计入的组，能容下这一格吗？"]);
      if (!distance) pitfalls.push([n, "合计相符时也许有相反偏差，但题目只问至少需要几组偏离。"]);
      return {
        prompt: `一份虚构四分体档案有 ${n} 组，每组四格，每格只记深或浅。合计有 ${dark} 个深色格、${4 * n - dark} 个浅色格。组内次序不计，每组深色格数可为 0 到 4。至少有多少组不符合两深两浅？填整数。`,
        figure: givenParts(`${n} 组四分体合计，每组 4 格`, "格", [
          ["深色", dark],
          ["浅色", 4 * n - dark],
        ]),
        answer,
        unit: "组",
        tolerance: 0,
        hint: "先设每组都是两深两浅。用一组能承担的最大格数差去解释总偏差，再排出一种恰好达到下限的分组。",
        guide: [
          amount(
            "如果每组都两深两浅，应有多少个深色格？",
            expected,
            "格",
            [0, 1],
            "把每组四格平分为两色，再合计各组的深色格。",
            `${n} 组各有两格深色，基准总数是 ${n} × 2 = ${expected} 格。`,
          ),
          amount(
            "实际深色格总数减去这个基准，带符号的差是多少？少于基准填负数。",
            delta,
            "格",
            [0, 1],
            "按实际数减基准数计算，保留方向。",
            `实际数减去基准为 ${dark} − ${expected} = ${delta} 格。偏差大小为 ${distance} 格。`,
          ),
        ],
        steps: [
          `设组数为 N，深色格总数为 D。若每组都两深两浅，应有 2N = ${expected} 个深色格。实际 D = ${dark}，相差 ${distance} 格。`,
          distance === 0
            ? "合计与基准相同，暂时没有必须偏离的组。还要验证逐组都两深两浅能否满足记录。"
            : `一组从两深变成${delta > 0 ? "四深" : "零深"}，最多${delta > 0 ? "多" : "少"}两格。${distance} = 2 × ${full} + ${odd}。${odd ? "剩下一格也需要一组。" : "没有余数。"}因此至少要有 ${answer} 组偏离。`,
          `试排一种符合合计的记录。${used.map((i) => `${groups[i]} 组各有 ${i} 个深色格`).join("，")}。深色格合计 ${used.map((i) => `${groups[i]} × ${i}`).join(" + ")} = ${dark}。`,
          `这份排法有 ${n} 组，其中 ${groups[2]} 组两深两浅，恰有 ${answer} 组偏离，下限可以达到。` +
            (distance === 0
              ? "也可以把其中两组改为一组全深、一组全浅。合计不变，不能断定原记录逐组都各半。"
              : "这只给出了最少组数，不能靠合计判定遗传来源。"),
        ],
        stepFigures: [
          bars(
            "深色格总数",
            "格",
            [
              ["逐组各半", expected],
              ["实际", dark],
            ],
            [1],
          ),
          path(
            "一组最多相差两格",
            [
              ["总偏差", distance + " 格"],
              ["每两格一组", full + " 组"],
              ["余下", odd + " 格"],
            ],
            [odd ? 2 : 1],
          ),
          tracks(
            "每组深色格数 × 组数",
            used.map((i) => [
              `${i} 深 × ${groups[i]}`,
              [0, 1, 2, 3].map((j) => {
                const cell = j < i ? "深" : "浅";
                const baseline = j < 2 ? "深" : "浅";
                return cell === baseline ? cell : cell + "*";
              }),
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C15-U08/x-new-transcripts",
    title: "末次存量中有多少份合子 RNA 是新增的",
    intro:
      "同一种 RNA 的总量可以保持不变，构成却一直在换。第一次记录中既有母源存量，也有合子来源的存量。先分别找出两次记录间仍保留的旧份数，再从第二次总量中扣除它们。",
    boundary:
      "虚构记录中，母源 RNA 没有新的输入，新增的都来自合子。只问第二次记录中仍存在的新增份数。两次记录间曾经出现又消失的份数无法由此确定。",
    task: "把末次总量固定在 100 份，分别改变两类旧存量的消失比例。再把总量降到 80 份，找出仍有新增和恰无新增的两种记录。",
    metric: "末次仍保留的合子新增份数",
    refs: { slides: [47, 48], zh: [442], en: [508], guide: [85] },
    axes: [
      range("原有母源消失比例", 25, 100, 25, 50, "%"),
      range("原有合子来源消失比例", 0, 100, 25, 25, "%"),
      range("末次总存量", 80, 120, 5, 100, "份"),
    ],
    formula: String.raw`Z_{\rm new}=T_1-M_0(1-d_M)-Z_0(1-d_Z)`,
    solve: ([maternalLoss, zygoticLoss, end]) => {
      const maternal = (80 * (100 - maternalLoss)) / 100;
      const old = (20 * (100 - zygoticLoss)) / 100;
      const retained = maternal + old;
      const answer = end - retained;
      const proof = parts(
        "末次存量的三部分",
        "份",
        [
          ["母源存留", maternal],
          ["合子旧存", old],
          ["合子新增", answer],
        ],
        [2],
      );
      const pitfalls: [number, string][] = [
        [end - 100, "末次总量减首次总量只是净变化。两次之间原有的 RNA 也会消失。"],
      ];
      if (old)
        pitfalls.push([end - maternal, "扣掉母源后得到全部合子来源。检查其中有没有上一次就存在的份数。"]);
      else if (maternal) pitfalls.push([end, "原有合子来源虽已消失，仍要扣除保留到末次的母源存量。"]);
      return {
        prompt: `虚构记录中，同一种 RNA 首次有母源 80 份、合子来源 20 份。到第二次，原有母源的 ${maternalLoss}% 和原有合子来源的 ${zygoticLoss}% 已消失。期间没有新的母源输入，新增均来自合子。第二次共 ${end} 份，其中有多少份是两次记录之间新增并保留到此时的？填整数。`,
        figure: pairs("同一种 RNA 的两次记录", [
          ["首次母源", "80 份"],
          ["首次合子来源", "20 份"],
          ["原有母源消失", maternalLoss + "%"],
          ["原有合子来源消失", zygoticLoss + "%"],
          ["末次合计", end + " 份"],
        ]),
        answer,
        unit: "份",
        tolerance: 0,
        hint: "把末次总量拆成母源留下的、原有合子来源留下的、后来新增且仍存在的三部分。",
        guide: [
          amount(
            "原有的母源 RNA 到第二次还剩多少份？",
            maternal,
            "份",
            [0, 2],
            "先从全部份额中扣掉已消失的比例。",
            `原有母源还剩 80 × (100% − ${maternalLoss}%) = ${maternal} 份。`,
          ),
          amount(
            "首次已有的两类 RNA 到第二次一共还剩多少份？",
            retained,
            "份",
            [0, 1, 2, 3],
            "另算首次合子来源中留下的部分，再与留下的母源份数相加。",
            `原有合子来源留下 20 × (100% − ${zygoticLoss}%) = ${old} 份。两类旧存量合计 ${maternal} + ${old} = ${retained} 份。`,
          ),
        ],
        steps: [
          `首次母源存量 M₀ 为 80 份，合子来源 Z₀ 为 20 份。两类各自的消失比例是 ${maternalLoss}% 和 ${zygoticLoss}%，所以保留比例分别为 ${100 - maternalLoss}% 和 ${100 - zygoticLoss}%。`,
          `首次两类 RNA 各用本类的保留比例。母源剩下 80 × ${100 - maternalLoss}% = ${maternal} 份，原有合子来源剩下 20 × ${100 - zygoticLoss}% = ${old} 份，合计 ${retained} 份。`,
          `从末次总量 T₁ 的 ${end} 份中扣除首次留下的 ${retained} 份，得到 ${end} − ${retained} = ${answer} 份。` +
            (answer === 0
              ? "没有新增份数保留到末次，但不能排除期间曾有新增又消失。"
              : `总量净变化为 ${end - 100} 份。因为旧存量同时减少，净变化小于保留到末次的新增量。`),
        ],
        stepFigures: [
          table(
            "消失比例与保留比例",
            ["消失", "保留"],
            [
              ["母源", [maternalLoss + "%", 100 - maternalLoss + "%*"]],
              ["合子旧存", [zygoticLoss + "%", 100 - zygoticLoss + "%*"]],
            ],
          ),
          table(
            "首次存量的去向（份）",
            ["首次", "消失", "留下"],
            [
              ["母源", [80, 80 - maternal, maternal + "*"]],
              ["合子旧存", [20, 20 - old, old + "*"]],
              ["合计", [100, 100 - retained, retained + "*"]],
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
    key: "C14-U05/x-twin-holzinger",
    title: "两组对数不同，怎样算 Holzinger 指数",
    intro:
      "两人都有星斑，记作同现。用同现对数除以本组入组对数，分别求出同卵组（MZ）与异卵组（DZ）的同现率 C。异卵组的同现率到 100% 还差多少？Holzinger 指数表示两组同现率之差占这段差距的比例。",
    boundary:
      "预设沿用课堂例题的两组计数，以虚构星斑性状演算。假定两组入组条件、观察期和环境相似程度可比。指数不能当作狭义遗传率或子代出现星斑的概率。异卵组同现率达到 100% 时指数无定义，本题不取该值。",
    task: "先核对课堂预设。再把同卵组设为 30 对、同现 9 对，异卵组同现 10 对。哪组同现对数少，同现率却更高？",
    metric: "Holzinger 指数",
    refs: { slides: [33, 34, 35], zh: [226], en: [555] },
    axes: [
      range("同卵组总对数", 15, 30, 5, 15, "对"),
      range("同卵组同现", 9, 15, 1, 10, "对"),
      range("异卵组同现", 0, 12, 1, 2, "对"),
    ],
    formula: String.raw`H_C=\frac{C_{\mathrm{MZ}}-C_{\mathrm{DZ}}}{1-C_{\mathrm{DZ}}}`,
    solve: ([mz, m, d]) => {
      const dz = 40;
      // Express both rates as whole numbers of equal parts. Never subtract rounded percentages.
      const base = (mz * dz) / greatestCommonDivisor(mz, dz);
      const higher = m * (base / mz),
        lower = d * (base / dz);
      const gap = higher - lower,
        room = base - lower;
      const divisor = greatestCommonDivisor(gap, room);
      const exact = room === divisor ? String(gap / divisor) : `${gap / divisor}/${room / divisor}`;
      const answer = (100 * gap) / room;
      const mzRate = (100 * m) / mz,
        dzRate = (100 * d) / dz;
      const compare =
        gap === 0
          ? "同卵组同现对数较少，两组同现率却相等。"
          : m < d
            ? "同卵组同现对数较少，同现率反而较高。"
            : m === d
              ? "同现对数相同，同卵组总对数较少，因而同现率较高。"
              : "同卵组的同现对数和同现率都较高。";
      const proof = path(
        "两率之差占剩余空间的比例",
        [
          ["两率之差", `${gap}/${base}`],
          ["剩余空间", `${room}/${base}`],
          ["指数", exact],
          ["百分数", answer.toFixed(2) + "%"],
        ],
        [3],
      );
      const pitfalls: [number, string][] = [
        [(100 * (m - d)) / (dz - d), "检查是否直接减了同现对数。两组总对数不同，先把两组同现率通分。"],
      ];
      if (gap && d)
        pitfalls.push([(100 * gap) / base, "两率之差只给出了分子。还要看异卵组的同现率离 100% 有多远。"]);
      return {
        prompt: `虚构双生子名册中，每对至少一人有星斑，每对只记一次。两人都有星斑记作同现。同卵组 ${mz} 对中 ${m} 对同现，异卵组 ${dz} 对中 ${d} 对同现。用同卵同现率减异卵同现率，再除以异卵不一致率。所得 Holzinger 指数为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("各组入组与同现对数", [
          ["同卵入组", mz + " 对"],
          ["同卵同现", m + " 对"],
          ["异卵入组", dz + " 对"],
          ["异卵同现", d + " 对"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "两组都先按对求率，保留分数。把两率通分，再数一数从异卵组同现率到完全一致还剩多少份。",
        guide: [
          amount(
            "同卵组的成对同现率为百分之几？",
            mzRate,
            "%",
            [0, 1],
            "只在同卵组内比较，分母包括仅一人有斑的配对。",
            `同卵组的同现率为 ${m}/${mz}${asPercent(m, mz)}。后面通分时沿用原分数。`,
            Number.isInteger(mzRate) ? 0 : 2,
          ),
          amount(
            "异卵组的不一致率为百分之几？",
            100 - dzRate,
            "%",
            [2, 3],
            "找出仅一人有斑的异卵配对，再按本组的总对数求率。",
            `异卵组有 ${dz} − ${d} = ${dz - d} 对仅一人有斑。不一致率为 ${dz - d}/${dz} = ${100 - dzRate}%，这才是指数的分母。`,
            Number.isInteger(dzRate) ? 0 : 1,
          ),
        ],
        steps: [
          `同卵组的同现率为 ${m}/${mz}${asPercent(m, mz)}。异卵组为 ${d}/${dz} = ${dzRate}%。两组各用自己的入组对数作分母。`,
          `以 ${base} 为公分母。同卵组占 ${m} × ${base / mz} = ${higher} 份，异卵组占 ${d} × ${base / dz} = ${lower} 份，相差 ${gap} 份。${compare}`,
          `从异卵组的 ${lower} 份到完全一致的 ${base} 份，还差 ${room} 份。分母就是 ${room}/${base}，其中 ${gap} 份是两组同现率的差。`,
          `两项的公分母可以约去，指数为 (${gap}/${base}) ÷ (${room}/${base}) = ${exact}${asPercent(gap, room)}。` +
            (gap === 0
              ? "两组同现率一样高。"
              : gap === room
                ? "同卵组每对都同现，两率之差恰好等于异卵组的不一致率。"
                : "这个指数描述两组同现率的差异，不能据此推算子代出现星斑的概率。"),
        ],
        stepFigures: [
          table(
            "每组各算一次同现率",
            ["入组", "同现", "同现率"],
            [
              ["同卵", [mz, m, mzRate.toFixed(2) + "%*"]],
              ["异卵", [dz, d, dzRate + "%*"]],
            ],
          ),
          bars(
            `把整体等分成 ${base} 份`,
            "份",
            [
              ["同卵同现", higher],
              ["异卵同现", lower],
            ],
            [0, 1],
          ),
          parts(
            "从异卵同现率到完全一致",
            "份",
            [
              ["异卵同现", lower],
              ["两率之差", gap],
              ["同卵不一致", base - higher],
            ],
            [1, 2],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C15-U01/x-egg-matches",
    title: "哪些记录能判断标记是否随卵传递",
    intro:
      "双亲的胞质标记相同时，子代与供卵方相符，也与供精方相符。只有双亲标记不同的记录能区分两个方向。读表时，甲供卵看甲型子代一列，乙供卵看乙型子代一列。",
    boundary:
      "虚构档案每条只记一名子代。每个个体的标记为甲型或乙型，标记稳定，记录无误。所求比例只描述可判记录中的标记方向，不能据此认定某个表型由该标记决定。",
    task: "把两组的甲型子代记录都调到 4 条。改变双亲同型的记录数，比较两组各有多少条记录与供卵方相符。",
    metric: "可判记录中的随卵比例",
    refs: { slides: [2, 4, 5], zh: [322], en: [426], guide: [79, 80] },
    axes: [
      range("双亲同型", 4, 24, 4, 12, "条"),
      range("甲供卵组子代为甲", 0, 24, 4, 20, "条"),
      range("乙供卵组子代为甲", 0, 24, 4, 4, "条"),
    ],
    formula: String.raw`P=\frac{n_{A,A}+n_{B,B}}{N-n_{\mathrm{same}}}`,
    solve: ([same, aa, ba]) => {
      const all = 72,
        a = 24;
      const usable = all - same,
        b = usable - a;
      const ab = a - aa,
        bb = b - ba;
      const matches = aa + bb;
      const answer = (100 * matches) / usable;
      const proof = table(
        "可判记录中的随卵比例",
        ["随卵", "可判", "占比"],
        [
          ["甲供卵", [aa, a, ((100 * aa) / a).toFixed(2) + "%"]],
          ["乙供卵", [bb, b, ((100 * bb) / b).toFixed(2) + "%"]],
          ["合计", [matches, usable, answer.toFixed(2) + "%*"]],
        ],
      );
      const pitfalls: [number, string][] = [];
      const warn = (value: number, hint: string) => {
        if (value.toFixed(2) === answer.toFixed(2)) return;
        const collision = pitfalls.find(([v]) => v.toFixed(2) === value.toFixed(2));
        if (collision) collision[1] = "先从分子和分母中排除双亲同型的记录，再核对乙供卵组是否统计了乙型子代。";
        else pitfalls.push([value, hint]);
      };
      warn((100 * matches) / all, "检查分母。双亲同型时无法区分来源，这些记录也要从总数中扣除。");
      warn((100 * (matches + same)) / all, "双亲同型时，子代与双方都相符。这部分记录不能作为支持随卵的证据。");
      warn((100 * (aa + ba)) / usable, "分别看谁供卵。乙供卵组中，甲型子代与供精方相符。");
      return {
        prompt: `虚构档案有 ${all} 条完整记录，每条记双亲和一名子代的胞质标记。每个个体只呈甲、乙中的一型。双亲同型的 ${same} 条中，子代均与双亲同型。其余记录按供卵方分组。甲供卵组共 ${a} 条，其中 ${aa} 条子代为甲型。乙供卵组有 ${ba} 条子代为甲型。在双亲异型的记录中，子代标记与供卵方相同的占百分之几？每条等权，填百分号前的数，保留两位小数。`,
        figure: pairs("档案总数与异型双亲的分组记录", [
          ["全部记录", all + " 条"],
          ["双亲同型", same + " 条"],
          ["甲供卵组", a + " 条"],
          ["甲供卵、子代甲", aa + " 条"],
          ["乙供卵、子代甲", ba + " 条"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先排除无法判断方向的记录，再分别找出甲供卵组的甲型子代和乙供卵组的乙型子代。",
        guide: [
          amount(
            "双亲异型且由乙供卵的有多少条？",
            b,
            "条",
            [0, 1, 2],
            "从全部记录中扣除双亲同型的记录和异型双亲中由甲供卵的记录。",
            `可判记录共 ${all} − ${same} = ${usable} 条。扣除甲供卵组的 ${a} 条，乙供卵组有 ${b} 条。`,
          ),
          amount(
            "乙供卵组有多少条记录的子代标记与供卵方相同？",
            bb,
            "条",
            [0, 1, 2, 4],
            "乙供卵组给出的是甲型子代数。想一想这些子代与哪一方相符。",
            `乙供卵组中，子代为乙型的有 ${b} − ${ba} = ${bb} 条。子代为甲型的 ${ba} 条与供精方相符。`,
          ),
        ],
        steps: [
          `双亲同型时，子代与双方都相符。从总数 N 中扣除这 ${same} 条后，有 ${all} − ${same} = ${usable} 条可判断方向。`,
          `可判记录分成两组。甲供卵组占 ${a} 条，其余 ${usable} − ${a} = ${b} 条由乙供卵。`,
          `用 A、B 代表甲、乙，先记供卵方，再记子代。甲供卵组有 ${aa} 条 A→A。乙供卵组给出的是 ${ba} 条 B→A，换算后有 ${b} − ${ba} = ${bb} 条 B→B。表中对角线上的两格都与供卵方相符。`,
          `随卵共 ${aa} + ${bb} = ${matches} 条，在可判记录中占 ${matches}/${usable}${asPercent(matches, usable)}。` +
            (a === b
              ? "这次两组一样大，直接平均两组比例也能得到相同结果。"
              : "两组条数不同，合并时要按各组可判条数加权。"),
        ],
        stepFigures: [
          parts(
            "先判断能否区分双亲",
            "条",
            [
              ["同型不可判", same],
              ["异型可判", usable],
            ],
            [1],
          ),
          parts(
            "只分可判记录",
            "条",
            [
              ["甲供卵", a],
              ["乙供卵", b],
            ],
            [1],
          ),
          table(
            "按供卵方和子代标记交叉计数（条）",
            ["子代甲", "子代乙", "合计"],
            [
              ["甲供卵", [aa + "*", ab, a]],
              ["乙供卵", [ba, bb + "*", b]],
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
    key: "C14-U03/x-interaction-gap",
    title: "两品种从低肥到高肥，增量相差多少",
    intro:
      "甲、乙两品种记作 A、B，高肥、低肥记作 H、L。把每个品种在两种环境下的均值连起来，就能比较两条反应规范的斜率。都按高肥减低肥算增量，再用甲的增量减乙的增量。",
    boundary:
      "把虚构均值当作已知值，按每公顷产量的原始尺度比较。增量可以是负数。增量之差反映这两种环境下的互作，单位与产量相同，不能当作互作方差或显著性检验结果。",
    task: "保留预设的其他均值，把乙在高肥下的均值依次调到 8、7 和 5。先看增量是否相同，再看品种排名是否反转。",
    metric: "甲的增量减乙的增量",
    refs: { slides: [19], zh: [219] },
    axes: [
      range("甲高肥均值", 2, 8, 1, 6, "吨/公顷"),
      range("乙低肥均值", 4, 6, 1, 5, "吨/公顷"),
      range("乙高肥均值", 2, 9, 1, 7, "吨/公顷"),
    ],
    formula: String.raw`D=(A_H-A_L)-(B_H-B_L)=(A_H-B_H)-(A_L-B_L)`,
    solve: ([aHigh, bLow, bHigh]) => {
      const aLow = 3;
      const aGain = aHigh - aLow,
        bGain = bHigh - bLow;
      const answer = aGain - bGain;
      const lowGap = aLow - bLow,
        highGap = aHigh - bHigh;
      const unit = "吨/公顷";
      const subtrahend = (v: number) => (v < 0 ? `(${v})` : String(v));
      const comparison =
        answer === 0
          ? "两条线平行，这两种环境间未见互作。"
          : highGap > 0
            ? "低肥时乙领先，高肥时甲领先，排名反转。"
            : highGap === 0
              ? "低肥时乙领先，高肥时两者并列。两线在高肥端相遇，增量仍不同。"
              : "两种环境下乙都领先，但两条线不平行，仍有互作。";
      const proof = table(
        "横纵两个方向核对差值（吨/公顷）",
        ["甲", "乙", "甲减乙"],
        [
          ["低肥", [aLow, bLow, lowGap]],
          ["高肥", [aHigh, bHigh, highGap]],
          ["高减低", [aGain, bGain, answer + "*"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [
          highGap,
          highGap === -answer
            ? "检查是否只算了高肥下的品种差，再核对最后一步是否按甲的增量减乙的增量。"
            : "高肥下的品种差还包含低肥时已有的差距。比较两种环境下的差距变化。",
        ],
      ];
      if (answer && -answer !== highGap)
        pitfalls.push([-answer, "核对相减方向。各品种都用高肥减低肥，最后用甲减乙。"]);
      const added = aGain + bGain;
      if (bGain < 0) {
        const sameValue = pitfalls.find(([v]) => v === added);
        const signHint = "乙的增量为负，减去它时要保留括号中的负号。";
        if (sameValue) sameValue[1] += signHint;
        else pitfalls.push([added, signHint]);
      }
      return {
        prompt: `虚构小麦记录中，平均产量以吨/公顷计。甲品种低肥为 ${aLow}，高肥为 ${aHigh}。乙品种低肥为 ${bLow}，高肥为 ${bHigh}。忽略抽样和测量误差。各品种的增量都按高肥减低肥计算。甲的增量减乙的增量是多少吨/公顷？填整数，结果为负时保留负号。`,
        figure: givenBars("两种肥力下的平均产量", unit, [
          ["甲低肥", aLow],
          ["甲高肥", aHigh],
          ["乙低肥", bLow],
          ["乙高肥", bHigh],
        ]),
        answer,
        unit,
        tolerance: 0,
        hint: "先在同一品种内作差。若高肥均值较低，增量要带负号。最后再横向比较两个增量。",
        guide: [
          amount(
            "从低肥到高肥，甲的增量是多少？",
            aGain,
            unit,
            [0, 1],
            "以甲在低肥下的均值作起点，只看甲的两条记录。",
            `甲的增量为 ${aHigh} − ${aLow} = ${aGain} 吨/公顷。`,
          ),
          amount(
            "沿同一方向，乙的增量是多少？",
            bGain,
            unit,
            [2, 3],
            "仍用高肥减低肥，这次只看乙。不要把下降量改成正数。",
            `乙的增量为 ${bHigh} − ${bLow} = ${bGain} 吨/公顷。${bGain === 0 ? "环境改变时，乙的均值不变。" : bGain < 0 ? "负号表示均值下降。" : "正值表示均值上升。"}`,
          ),
        ],
        steps: [
          `先看甲。用高肥均值减低肥均值，甲的增量为 ${aHigh} − ${aLow} = ${aGain} 吨/公顷。`,
          `乙也从低肥算到高肥，增量为 ${bHigh} − ${bLow} = ${bGain} 吨/公顷。两次减法的方向一致，才能比较变化。`,
          `甲的增量减乙的增量，得到 ${aGain} − ${subtrahend(bGain)} = ${answer} 吨/公顷。` +
            (answer === 0
              ? "两个品种的增量相同。"
              : `${answer > 0 ? "甲" : "乙"}的增量较大。增量不同，说明品种与环境有互作。`),
          `换个方向核对。甲减乙的差在低肥时为 ${lowGap}，在高肥时为 ${highGap}。差距的变化为 ${highGap} − ${subtrahend(lowGap)} = ${answer} 吨/公顷。${comparison}`,
        ],
        stepFigures: [
          path(
            "甲的变化（吨/公顷）",
            [
              ["低肥", aLow],
              ["高肥", aHigh],
              ["高减低", aGain],
            ],
            [2],
          ),
          table(
            "同一方向计算增量（吨/公顷）",
            ["低肥", "高肥", "高减低"],
            [
              ["甲", [aLow, aHigh, aGain]],
              ["乙", [bLow, bHigh, bGain + "*"]],
            ],
          ),
          path(
            "比较两个增量（吨/公顷）",
            [
              ["甲增量", aGain],
              ["乙增量", bGain],
              ["甲减乙", answer],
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
    key: "C15-U06/x-without-replacement",
    title: "不放回抽样时，标记比例超过阈值的概率是多少",
    intro:
      "N 张编号卡中有 M 张带标记。抽取 n 张，用 K 表示其中的标记张数。按超几何分布计数时，每个可能的 k 对应两类选择，选出 k 张标记卡和 n−k 张空白卡。把两类选法相乘，再合计比例超过阈值 t 的各项。",
    boundary:
      "只看虚构的纸面抽样。同样大小的编号组合等可能。样本中每张卡都按同一倍数复制，标记比例不变。若改为有放回抽取，同一编号可以重复出现，不能沿用这张组合表。",
    task: "保留预设的标记数和阈值，把样本量分别设为 3、4、5 张。哪种样本量可能使标记卡恰好占一半？这部分样本该不该计入分子？",
    metric: "标记比例严格超过阈值的概率",
    refs: { slides: [37, 38, 39], zh: [327, 328, 329], guide: [78] },
    axes: [
      range("原有标记卡", 3, 5, 1, 4, "张"),
      range("抽取张数", 3, 5, 1, 4, "张"),
      range("比例阈值", 25, 75, 25, 50, "%"),
    ],
    formula: String.raw`P(K/n>t)=\sum_{k=\lfloor nt\rfloor+1}^{n}\frac{\binom{M}{k}\binom{N-M}{n-k}}{\binom{N}{n}}`,
    solve: ([marked, n, pct]) => {
      const total = 8,
        plain = total - marked;
      const limit = (n * pct) / 100;
      const first = Math.floor(limit) + 1;
      const all = combinations(total, n);
      const orders = Array.from({ length: n }, (_, i) => i + 1).reduce((p, i) => p * i, 1);
      const rows = Array.from({ length: n + 1 }, (_, k) => {
        const a = combinations(marked, k),
          b = combinations(plain, n - k);
        return { k, a, b, ways: a * b };
      });
      const accepted = rows.filter((row) => row.k >= first && row.ways > 0);
      const hits = accepted.reduce((s, row) => s + row.ways, 0);
      const equal = Number.isInteger(limit) ? rows[limit].ways : 0;
      const below = all - hits - equal;
      const answer = (100 * hits) / all;
      const proof = table(
        "以全部不放回样本为分母",
        ["组合数", "占比（约）"],
        [
          ["低于", [below, ((100 * below) / all).toFixed(2) + "%"]],
          ["恰好等于", [equal, ((100 * equal) / all).toFixed(2) + "%"]],
          ["严格超过", [hits + "*", answer.toFixed(2) + "%*"]],
          ["全部", [all, "100%"]],
        ],
      );
      const [example] = accepted;
      const counts = example
        ? `例如取 ${example.k} 张标记卡、${n - example.k} 张空白卡，有 C(${marked},${example.k}) × C(${plain},${n - example.k}) = ${example.a} × ${example.b} = ${example.ways} 种。`
        : `至少需要 ${first} 张标记卡，全部卡片中却只有 ${marked} 张，符合条件的组合数为零。`;
      const conclusion =
        hits === all
          ? `空白卡只有 ${plain} 张，抽出的每组都必然超过阈值。`
          : hits === 0
            ? "不放回时不能重复计入同一个编号。"
            : equal
              ? `恰好等于阈值的 ${equal} 组没有计入分子。`
              : "每组编号出现的机会相同，但不同的标记张数可以对应不同数目的组合。";
      const sumWays = accepted.map((row) => row.ways).join(" + ") || "0";
      const withReplacement = rows
        .slice(first)
        .reduce((s, { k }) => s + combinations(n, k) * marked ** k * plain ** (n - k), 0);
      const other = (100 * withReplacement) / total ** n;
      const pitfalls: [number, string][] = [];
      if (other !== answer)
        pitfalls.push([
          other,
          "检查是否按每次放回计算了。这里同一张卡不能选两次，抽到的标记卡会改变余下的构成。",
        ]);
      if (equal)
        pitfalls.push([
          (100 * (hits + equal)) / all,
          "恰好等于阈值的样本仍在分母中，但不应计入严格超过的分子。",
        ]);
      if (example && accepted.length > 1)
        pitfalls.push([
          (100 * example.ways) / all,
          "刚好达到最低张数只是一种情况。再看有没有含更多标记卡的样本也符合要求。",
        ]);
      return {
        prompt: `纸面模型有 ${total} 张编号各异的卡片，其中 ${marked} 张带标记，其余为空白。不放回地随机抽取 ${n} 张，不计顺序，所有同样大小的编号组合等可能。样本中带标记的张数占抽取张数的比例严格超过 ${pct}% 的概率为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("不放回抽样的已知条件", [
          ["卡片总数", total + " 张"],
          ["其中带标记", marked + " 张"],
          ["样本量", n + " 张"],
          ["严格超过", pct + "%"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先用样本量把比例门槛换算成张数。再按标记卡的张数分组，清点每组有多少种不同的编号组合。",
        guide: [
          amount(
            "暂不考虑原有标记卡是否足够。只按比例条件，标记卡张数至少要达到几张？",
            first,
            "张",
            [2, 3],
            "先把阈值乘以抽取张数，再找严格大于这个乘积的最小整数。",
            `样本中的标记卡数 K 要大于 ${n} × ${pct}% = ${limit}，所以从 ${first} 张起计。`,
          ),
          amount(
            "不区分标记和空白，按编号能抽出多少种不同的样本？",
            all,
            "种",
            [0, 2],
            "只数编号集合。同一组编号按不同次序抽到，只能算一种样本。",
            `从 ${total} 张中选 ${n} 张，不计顺序共有 C(${total},${n}) = ${all} 种。求事件概率时用它作分母。`,
          ),
        ],
        steps: [
          `用样本量 ${n} 作比例的分母。标记张数 K 必须大于 ${n} × ${pct}% = ${limit}，最低整数为 ${first}。` +
            (Number.isInteger(limit) ? "刚好等于界值时不计入。" : "这次没有整数张数恰好等于界值。"),
          `现在数样本。按抽出顺序共有 ${Array.from({ length: n }, (_, i) => total - i).join(" × ")} = ${all * orders} 种排法。同一组编号有 ${n}! = ${orders} 种顺序，所以共有 ${all * orders} ÷ ${orders} = ${all} 种等可能的样本。`,
          `标记卡有 ${marked} 张，空白卡有 ${plain} 张。两类的选法相乘，卡片不够时该行计零。${counts}`,
          `先按组合数计算，最后再换算百分数。符合条件的有 ${sumWays}${accepted.length > 1 ? " = " + hits : ""} 种。越阈概率为 ${hits}/${all}${asPercent(hits, all)}。${conclusion}`,
        ],
        stepFigures: [
          path(
            "先只看样本中的比例",
            [
              ["样本量", n + " 张"],
              ["比例阈值", pct + "%"],
              ["须多于", limit + " 张"],
              ["最低整数", first + " 张"],
            ],
            [3],
          ),
          path(
            "同一组编号只算一次",
            [
              ["有序排法", all * orders],
              ["每组排法", orders],
              ["样本总数", all],
            ],
            [2],
          ),
          table(
            "按标记与空白张数清点选法",
            ["标记选法", "空白选法", "组合数"],
            rows.map(({ k, a, b, ways }) => [
              `${k}标${n - k}白`,
              [a, b, k >= first && ways ? ways + "*" : ways],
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

function greatestCommonDivisor(a: number, b: number): number {
  return b === 0 ? a : greatestCommonDivisor(b, a % b);
}

function asPercent(top: number, bottom: number) {
  const sign = (10000 * top) % bottom === 0 ? " = " : " ≈ ";
  return sign + ((100 * top) / bottom).toFixed(2) + "%";
}
