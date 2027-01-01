import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, table, tracks } from "./frame-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { amount } from "./guide.ts";

const distinct = (labels: string[]) => [...new Set(labels.filter((label) => label !== "无"))];

export const inheritCases: Topic[] = [
  reason({
    key: "C01-U04/x-product-count",
    title: "能用产物种类数代替基因数吗",
    intro:
      "同一行把来源基因、转录本和多肽联系起来。数种类时，同一标签出现几次都只算一种。要检验两个数是否总相等，得先分别清点，再回到各行核对来源。",
    boundary:
      "只讨论这份虚构记录中出现的基因和产物。同一栏内，相同标签表示同一种，不同标签表示不同种。“无”表示该转录本本身就是功能产物，确定没有对应多肽。",
    task: "让末行记作甲 R3 P3，乙的多肽栏选“无”。先查转录本，再查多肽。数量相等的两栏能逐一配对吗？",
    refs: { slides: [61, 62, 63, 64, 65], zh: [115, 401], en: [306, 508] },
    axes: [
      choose("末行记录", ["丙 R3 P3", "甲 R3 P3", "甲 R3 P1"], 1),
      choose("乙的多肽栏", ["P2", "无"], 1),
      choose("核对的种类", ["转录本", "多肽"], 1),
    ],
    solve: ([last, none, peptide]) => {
      const source = last === 0 ? "丙" : "甲",
        end = last === 2 ? "P1" : "P3";
      const records = [
        ["甲", "R1", "P1"],
        ["乙", "R2", none ? "无" : "P2"],
        ["甲", "R1", "P1"],
        [source, "R3", end],
      ];
      const origins = records.map((row) => row[0]);
      const genes = distinct(origins);
      const groups = genes.map((gene) => {
        const local = records.filter((row) => row[0] === gene);
        return {
          gene,
          rna: distinct(local.map((row) => row[1])),
          chains: distinct(local.map((row) => row[2])),
        };
      });
      const transcripts = distinct(groups.flatMap((g) => g.rna)).sort();
      const chains = distinct(groups.flatMap((g) => g.chains)).sort();
      const label = peptide ? "多肽" : "转录本";
      const selected = peptide ? chains : transcripts;
      const mismatch = selected.length !== genes.length;
      const why =
        `${label}有 ${selected.length} 种，来源基因有 ${genes.length} 个。` +
        (mismatch
          ? "两个数不同，这份记录就能推翻“总相等”。"
          : "两个数相等，这一例没有推翻“总相等”，也不足以证明它普遍成立。");
      const relation = peptide
        ? none && last === 1
          ? "两种多肽都来自甲，乙没有多肽。二者并未一一对应。"
          : last === 2
            ? `甲的 R1 和 R3 都对应 P1，多肽栏只算一种。${none ? "乙没有多肽。" : "乙的 P2 另算一种。"}`
            : none
              ? "乙有转录本却没有多肽，只数多肽会漏掉乙。"
              : last === 1
                ? "甲同时对应 P1 和 P3，只数多肽会多算一个基因。"
                : "甲、乙、丙在这份表里各对应一种不同的多肽。"
        : last === 0
          ? "三个基因在表中各对应一种转录本。"
          : "甲同时对应 R1 和 R3，只数转录本会多算一个基因。";
      const compare = (n: number) => (n === genes.length ? "相等" : n > genes.length ? "更多" : "更少");
      const proof = table(
        "各栏分别去重，再与来源基因数比较",
        ["种类数", "与基因数比"],
        [
          ["来源基因", [genes.length, "基准"]],
          ["转录本", [transcripts.length, compare(transcripts.length) + (peptide ? "" : "*")]],
          ["多肽", [chains.length, compare(chains.length) + (peptide ? "*" : "")]],
        ],
      );
      return {
        prompt: `虚构记录依次列出基因、转录本和多肽。四行分别为${records.map((row) => row.join(" ")).join("、")}。同列同号算一种，异号分开算。“无”表示没有多肽。请核对${label}种类数和来源基因数。`,
        figure: table(
          `核对来源基因和${label}两栏`,
          ["基因", "转录本", "多肽"],
          records.map((row, i): [string, string[]] => [
            `第 ${i + 1} 行`,
            row.map((v, j) => (j === peptide + 1 ? v + "*" : v)),
          ]),
        ),
        check: {
          ask: `这份记录能反驳“${label}种类数总等于基因数”吗？`,
          options: ["能构成反例", "未构成反例"],
          answer: mismatch ? 0 : 1,
          why,
        },
        steps: [
          `先按来源归组。第 1、3 行的来源都是甲，第 4 行${last === 0 ? "新增了丙" : "仍来自甲"}。来源只有${genes.join("、")}，共 ${genes.length} 个基因。`,
          `按来源整理两栏。转录本有 ${transcripts.join("、")}，共 ${transcripts.length} 种。多肽有 ${chains.join("、")}，共 ${chains.length} 种。${none ? "“无”不计入种类。" : ""}`,
          `${label}有 ${selected.length} 种，和 ${genes.length} 个基因相比，种类数${compare(selected.length)}。${relation}`,
        ],
        stepFigures: [
          tracks("仅标出各基因第一次出现的位置", [
            ["行号", ["1", "2", "3", "4"]],
            ["基因", origins.map((g, i) => g + (origins.indexOf(g) === i ? "*" : ""))],
          ]),
          table(
            "同一基因的产物分别去重",
            ["转录本", "多肽"],
            groups.map(({ gene, rna, chains }): [string, string[]] => [
              gene,
              [rna.join("、"), chains.join("、") || "无"],
            ]),
          ),
          proof,
        ],
        proof,
        result:
          (mismatch
            ? `${label}有 ${selected.length} 种，基因有 ${genes.length} 个，构成反例。`
            : `${label}有 ${selected.length} 种，恰好等于来源基因数，这一例没有推翻“总相等”。`) + relation,
      };
    },
  }),

  numeric({
    key: "C01-U05/x-sampling-window",
    title: "只看一个时期，会漏掉达标总量的百分之几",
    intro:
      "花瓣和叶片在早、晚两期各有一个读数。先逐格判断是否达标，再把达标格的读数加起来。漏掉一个高读数格和漏掉一个低读数格，影响可能相差很大。",
    boundary:
      "同一基因的四格转录本相对量用相同尺度记录，四格等权。下界 b 只用于课堂分类。x 是组织 i 在时期 t 的读数，S 是该期达标读数之和，L 是漏掉的份额。这里比较表内份额，不能外推整个植株或整个发育期的总量。",
    task: "把下界设为 6，只看晚期。三份记录的晚期花瓣都是 8 单位，漏掉的份额一样吗？再把下界降到 5。",
    metric: "漏掉的达标量占比",
    refs: { slides: [67, 68, 69, 70, 71, 72, 73, 74], zh: [388], en: [33, 507] },
    axes: [
      choose("课堂记录", ["甲", "乙", "丙"], 1),
      range("达标下界", 4, 6, 1, 5, "单位"),
      choose("只看哪个时期", ["早期", "晚期"], 1),
    ],
    formula: String.raw`S_t=\sum_{i:x_{it}\ge b}x_{it},\quad L=\frac{S_{\text{漏}}}{S_{\text{早}}+S_{\text{晚}}}`,
    solve: ([record, cut, kept]) => {
      const [early, late] = [
        [
          [4, 5],
          [8, 3],
        ],
        [
          [4, 7],
          [8, 5],
        ],
        [
          [5, 9],
          [8, 4],
        ],
      ][record];
      const period = ["早期", "晚期"],
        missed = 1 - kept;
      const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
      const readings = [early, late],
        qualified = readings.map((xs) => xs.filter((x) => x >= cut));
      const totals = qualified.map(sum),
        total = sum(totals),
        lost = totals[missed];
      const count = qualified.flat().length;
      const answer = (100 * lost) / total;
      const proof = table(
        "按达标读数之和计算份额",
        ["达标格数", "读数和", "占比"],
        [
          [
            period[kept] + "保留",
            [qualified[kept].length, totals[kept], ((100 * totals[kept]) / total).toFixed(2) + "%"],
          ],
          [period[missed] + "遗漏", [qualified[missed].length, lost, answer.toFixed(2) + "%*"]],
          ["全表", [count, total + "*", "100%"]],
        ],
      );
      const pitfalls: [number, string][] = [
        [(100 * totals[kept]) / total, "这是保留下来的份额。题目问的是另一个时期漏掉的份额。"],
      ];
      if (totals.every((v) => v > 0))
        pitfalls.push([
          (100 * qualified[missed].length) / count,
          "你数的是格子。达标格的读数有高有低，要把各格的数值加起来。",
        ]);
      if (count < 4)
        pitfalls.push([
          (100 * sum(readings[missed])) / sum(readings.flat()),
          "这个比例包括未达标的读数。分子和分母都要先排除低于下界的格子。",
        ]);
      const mark = (value: number) => (value >= cut ? value + "*" : value);
      const detail = (i: number) => (qualified[i].length ? qualified[i].join(" ＋ ") : "0");
      return {
        prompt: `虚构记录${["甲", "乙", "丙"][record]}中，同一基因的转录本相对量按花瓣、叶片的顺序记，早期为 ${early.join("、")}，晚期为 ${late.join("、")}，四格单位相同、等权。单格读数达到 ${cut} 单位就计入全值，低于下界不计。只看${period[kept]}，漏掉的达标读数占两期达标读数总和的百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("四格转录本读数（单位）", [
          ["早期花瓣", early[0]],
          ["早期叶片", early[1]],
          ["晚期花瓣", late[0]],
          ["晚期叶片", late[1]],
          ["达标下界", cut],
          ["只看", period[kept]],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先在两个时期分别圈出达标格。分母包括两个时期，分子只取没有保留的那个时期。",
        guide: [
          amount(
            "全表有几格达到下界？",
            count,
            "格",
            [0, 1, 2, 3, 4],
            "每格单独与下界比较，恰好等于下界也要圈出。",
            `早期有 ${qualified[0].length} 格达标，晚期有 ${qualified[1].length} 格达标，共 ${count} 格。`,
          ),
          amount(
            "两期达标格的读数合计多少单位？",
            total,
            "单位",
            [0, 1, 2, 3, 4],
            "保留每个达标格的完整读数，不要只加超过下界的部分。",
            count === 1
              ? `只有一格达标，读数为 ${total} 单位。`
              : `全表达标的 ${count} 格合计 ${qualified.flat().join(" ＋ ")} ＝ ${total} 单位。`,
          ),
        ],
        steps: [
          `逐格与 ${cut} 单位比较，等于下界也达标。早期有 ${qualified[0].length} 格，晚期有 ${qualified[1].length} 格，共 ${count} 格达标。`,
          `只加达标格。早期计 ${detail(0)}，晚期计 ${detail(1)}，两期共 ${totals[0]} ＋ ${totals[1]} ＝ ${total} 单位。`,
          `只看${period[kept]}会漏掉${period[missed]}的 ${lost} 单位。漏掉的份额为 ${lost}/${total}，换算成百分数并保留两位小数，得到 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          table(
            `标出不低于 ${cut} 单位的读数`,
            ["早期", "晚期"],
            [
              ["花瓣", [mark(early[0]), mark(late[0])]],
              ["叶片", [mark(early[1]), mark(late[1])]],
            ],
          ),
          bars(
            "各期达标读数之和，标出漏掉的一期",
            "单位",
            [
              ["早期", totals[0]],
              ["晚期", totals[1]],
            ],
            [missed],
          ),
          proof,
        ],
        proof,
        pitfalls,
      };
    },
  }),

  numeric({
    key: "C03-U01/x-petal-variance",
    title: "两片花瓣均值相同，色素分布相差多大",
    intro:
      "均匀着色和深浅分区可以有相同的平均色素量。把花瓣划成等面积小格，先看每格色素量离均值多远，再把偏差平方后按格数求平均。",
    boundary:
      "每瓣全部 N 格组成总体。第 i 组有 nᵢ 格，每格色素量为 xᵢ，单位为 U。μ 是全瓣均值，σ² 是总体方差。方差能描述读数分散程度，不能还原深色区的位置或判定各区细胞的基因型。",
    task: "固定高值格的读数，增加低值格数。比较甲乙两瓣的均值与方差。若只对调深色格和浅色格的位置，方差会变吗？",
    metric: "乙瓣的格间色素量总体方差",
    refs: { slides: [8, 9, 10, 12], zh: [77, 218], en: [85, 537, 538] },
    axes: [range("低值格数", 1, 6, 1, 4, "格"), range("高值格读数", 10, 12, 1, 11, "U")],
    formula: String.raw`\mu=\frac{\sum_i n_i x_i}{N},\quad \sigma^2=\frac{\sum_i n_i(x_i-\mu)^2}{N}`,
    solve: ([k, high]) => {
      const n = 20,
        mid = 8;
      const low = mid - 2 * (high - mid),
        middleCount = n - 3 * k,
        highCount = 2 * k;
      const outer = k * low + highCount * high,
        total = outer + middleCount * mid;
      const mean = total / n,
        loDiff = low - mean,
        hiDiff = high - mean;
      const loSS = k * loDiff ** 2,
        hiSS = highCount * hiDiff ** 2,
        ss = loSS + hiSS;
      const answer = ss / n;
      const proof = table(
        "两瓣均值相同，比较离差平方和与方差",
        ["均值 U", "平方和 U²", "方差 U²"],
        [
          ["甲瓣", [mid, 0, 0]],
          ["乙瓣", [mean, ss, answer.toFixed(1) + "*"]],
        ],
      );
      return {
        prompt: `两片假想花瓣各分成 20 个等面积小格。甲瓣每格色素量均为 8 U。乙瓣每格色素量为 ${low}、8、${high} U 的小格分别有 ${k}、${middleCount}、${highCount} 格。把乙瓣的全部格子视为总体，求每格色素量的总体方差。单位为 U²，保留一位小数。`,
        figure: pairs("色素量按每格记录", [
          ["甲瓣", "20 格，每格 8 U"],
          ["乙低值", `${k} 格，每格 ${low} U`],
          ["乙中间组", `${middleCount} 格，每格 8 U`],
          ["乙高值", `${highCount} 格，每格 ${high} U`],
        ]),
        answer,
        unit: "U²",
        tolerance: tol(1),
        hint: "先核对两瓣每格的平均色素量。乙瓣每组的平方偏差要按这组所占的面积计入。",
        guide: [
          amount(
            "乙瓣低值格和高值格合计含多少色素？",
            outer,
            "U",
            [1, 3],
            "把每格的读数乘以对应格数，再把两组合起来。",
            `两组共有 ${k} × ${low} ＋ ${highCount} × ${high} ＝ ${outer} U。还要加上中间一组，才能求全瓣均值。`,
          ),
          amount(
            "乙瓣全部低值格对离差平方和的贡献是多少？",
            loSS,
            "U²",
            [1, 2, 3],
            "先用全瓣均值求单格偏差。把偏差平方后，再乘这组的格数。",
            `乙瓣均值为 ${mean} U。低值格的贡献为 ${k} × （${low} − ${mean}）² ＝ ${loSS} U²。`,
          ),
        ],
        steps: [
          `乙瓣的色素总量为 ${k} × ${low} ＋ ${middleCount} × 8 ＋ ${highCount} × ${high} ＝ ${total} U。除以 ${n} 格，每格平均 ${mean} U，与均匀着色的甲瓣相同。`,
          `低值格和高值格离均值分别差 ${-loDiff} U 和 ${hiDiff} U，中间一组偏差为 0。离差平方和为 ${k} × ${-loDiff}² ＋ ${highCount} × ${hiDiff}² ＝ ${ss} U²。`,
          `乙瓣全部 ${n} 格都在总体中，包括偏差为 0 的格子。总体方差为 ${ss} ÷ ${n} ＝ ${answer.toFixed(1)} U²。甲瓣各格相同，方差为 0。`,
        ],
        stepFigures: [
          table(
            "乙瓣各区的格数与色素总量",
            ["格数", "每格 U", "合计 U"],
            [
              ["低值", [k, low, k * low]],
              ["中间组", [middleCount, mid, middleCount * mid]],
              ["高值", [highCount, high, highCount * high]],
              ["全瓣", [n, mean + "*", total]],
            ],
          ),
          bars(
            "乙瓣各组的离差平方和",
            "U²",
            [
              ["低值", loSS],
              ["中间组", 0],
              ["高值", hiSS],
            ],
            [0, 2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [0, "均值相同不代表乙瓣内部均匀。检查每个小格是否都等于均值。"],
          [ss / (n - 1), "分母减一适用于常见的样本方差估计。这里已列出整片花瓣的全部格子。"],
          [
            (loDiff ** 2 + hiDiff ** 2) / 3,
            "用全瓣均值算出三种平方偏差后，还要按各自的格数加权，不能给三组同样的权重。",
          ],
        ],
      };
    },
  }),
];
