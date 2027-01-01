import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { path, table, parts } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { descendants, familyCounts } from "../labs/application-math.ts";

const summarySizes = [200, 300, 500, 800, 1000, 1843];
const labels = [1, 2, 3, 8, 9, 25, 50, 65];
const quantities = ["最少", "最多"];
const readings = ["项目登记", "剪接产物", "病例报道", "随访记录"];
const claims = [
  ["参加者的结局", "登记项目的构成"],
  ["转录本的组成", "基因组的序列"],
  ["整个群体的受益比例", "个案的观察结局"],
  ["资料的完整程度", "处理带来的净获益"],
] as const;
const evidence = [
  ["某类研究项目", "全部登记项目", "每一行是一项研究", "无法从项目条数得到参加者人数或个人结局"],
  [
    "保留第 7 外显子的转录本",
    "全部判读的 SMN2 转录本",
    "计数单位是成熟 RNA",
    "没有提供 DNA 序列或个人结局的资料",
  ],
  ["随访中记录到的表皮改善", "这一位受访者", "观察对象只有一人", "一个人的观察不能给出人群中的获益比例"],
  [
    "完成随访的参加者",
    "起初登记的参加者",
    "分母包含未完成随访的人",
    "完成随访只代表有记录，尚未比较不同处理的效果",
  ],
];

export const topics18: Topic[] = [
  numeric({
    key: "C18-U01/x-empty-sample",
    title: "期望有浅色，为什么一条也没看到",
    intro:
      "同一基因的四格模型里，只有一个组合为浅色。可以直接算连续多条全是深色的概率，也可以反过来求至少出现一次浅色的概率。",
    boundary:
      "各次独立、机会相同，且每条记录要么浅色要么深色。这里比较的是同一模型下的样本波动，不能凭一次零记录确认遗传解释。",
    task: "把记录数从 4 调到 12，再切换所求事件。两个概率相加是多少？",
    metric: "事件概率",
    refs: { slides: [7, 8], zh: [419], en: [351] },
    axes: [range("独立记录", 4, 20, 1, 12, "条"), choose("所求事件", ["全是深色", "至少一条浅色"])],
    formula: "P(X=0)=(3/4)^n,\\qquad P(X\\geq 1)=1-P(X=0)",
    solve: ([n, some]) => {
      const none = 0.75 ** n,
        answer = 100 * (some ? 1 - none : none);
      const label = some ? "至少有一条浅色" : "一条浅色也没有";
      const proof = parts(
        "两个互补事件",
        "%",
        [
          ["全深色", none * 100],
          ["至少一条浅色", (1 - none) * 100],
        ],
        [some],
      );
      return {
        prompt: `每条独立记录中，浅色占 1/4，深色占 3/4。观察 ${n} 条时，${label}的概率是多少？填百分号前的数，保留两位小数。`,
        figure: pairs("单次与整批", [
          ["单次浅色", "1/4"],
          ["记录数", n + " 条"],
          ["要求", label],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先把浅色的机会从 1 中扣除，再算连续全为深色的概率。最后看是否还要取补集。",
        guide: [
          amount(
            "单条深色的概率是多少？填百分号前的数。",
            75,
            "%",
            [0],
            "两种颜色互斥且没有遗漏。",
            "单次为深色的概率为 1 − 1/4 = 75%。",
          ),
          decide(
            "连续各次都为深色，单次概率怎样合并？",
            ["相加", "相乘"],
            1,
            [0, 1],
            "留意条件中的独立和同时满足。",
            "独立事件同时满足的概率等于各自概率相乘。",
          ),
        ],
        steps: [
          "单条记录中，深色的概率为 1 − 1/4 = 3/4。",
          `连续 ${n} 条都是深色的概率为 (3/4) 的 ${n} 次方，约为 ${(100 * none).toFixed(4)}%。`,
          `${some ? "至少一次与零次互补，用 1 减去未舍入的全深色概率" : "题目要的就是全深色的概率，无须再取补集"}。最后换成百分数，约为 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          parts(
            "一次的两种结果",
            "%",
            [
              ["深色", 75],
              ["浅色", 25],
            ],
            [0],
          ),
          path(
            "各次机会相乘",
            [
              ["底数", "3/4"],
              ["指数", n],
              ["全深色", (100 * none).toFixed(4) + "%"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [100 - answer, "你得到的是另一个互补事件。核对所问是零次还是至少一次。"],
          [25, "1/4 是单条记录为浅色的概率，先计算多条全为深色的概率。"],
        ],
      };
    },
  }),
  numeric({
    key: "C18-U02/x-infer-weight",
    title: "只知道整体均分，怎样反推组织权重",
    intro:
      "把两类组织合成一份总记录。先设想全部都是高分的一类，随后把一部分换成低分的一类。整体下降多少，就能反推低分一类的权重。",
    task: "固定根和叶分值，改变整株分数。整株分数往上走，根所占的权重如何变化？",
    boundary:
      "只有根、叶两类，采用相同量表和线性加权。两类分值必须不同，整体要落在两者之间。若两类同分，整体不足以唯一确定权重。",
    refs: { slides: [14, 18], zh: [420], en: [464] },
    metric: "根的权重",
    axes: [
      range("根的分数", 20, 40, 10, 40, "分"),
      range("叶的分数", 80, 100, 10, 80, "分"),
      range("整株分数", 40, 80, 5, 70, "分"),
    ],
    formula: "w=(L-M)/(L-R)",
    solve: ([root, leaf, whole]) => {
      const width = leaf - root,
        shift = leaf - whole,
        answer = (100 * shift) / width;
      const proof = parts(
        "各自占总权重的比例",
        "%",
        [
          ["根", answer],
          ["叶", 100 - answer],
        ],
        [0],
      );
      return {
        prompt: `根得 ${root} 分，叶得 ${leaf} 分，整株只按这两类加权后为 ${whole} 分。两类权重非负且和为 1。求根的权重，填百分号前的数，保留两位小数。`,
        figure: pairs("同一量表中的三个分值", [
          ["根 R", root],
          ["叶 L", leaf],
          ["整株 M", whole],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "若全是叶，可得最高分。根的权重等于已下降的分数占最大下降幅度的比例。",
        guide: [
          amount(
            "从全叶到全根，最大下降幅度是多少分？",
            width,
            "分",
            [0, 1],
            "高分减低分。",
            `两端的跨度为 ${leaf} − ${root} = ${width} 分。`,
          ),
          amount(
            "从全叶到现在的整株，下降了多少分？",
            shift,
            "分",
            [1, 2],
            "保留全叶这个起点，终点改为整株。",
            `实际下降 ${leaf} − ${whole} = ${shift} 分。`,
          ),
        ],
        steps: [
          `令根的权重为 w。整株均分为 ${root}w + ${leaf}(1 − w)。`,
          `整理等式，得到 (${leaf} − ${root})w = ${leaf} − ${whole}，即 ${width}w = ${shift}。`,
          `根的权重为 ${shift}/${width}，写成百分数约为 ${answer.toFixed(2)}%。${!shift ? "整株等于叶分，根的权重为零。" : shift === width ? "整株等于根分，权重全部给了根。" : "余下的权重属于叶。"}`,
        ],
        stepFigures: [
          table(
            "给两类分配权重",
            ["得分", "权重"],
            [
              ["根", [root, "w*"]],
              ["叶", [leaf, "1 − w"]],
            ],
          ),
          path(
            "从叶分向根分移动",
            [
              ["整段", width + " 分"],
              ["已走", shift + " 分"],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          ...(shift
            ? [[-answer, "检查相减的方向，根分较低，从叶分往下算实际下降量。"] as [number, string]]
            : []),
          ...(Math.abs(answer - 50) > 0.01
            ? [[100 - answer, "这是叶的权重。以叶的得分为起点，比较实际下降的部分。"] as [number, string]]
            : [[0.5, "这是小数形式的权重。请填写百分号前的数。"] as [number, string]]),
        ],
      };
    },
  }),

  reason({
    key: "C18-U03/x-shared-type",
    title: "一个标记型能否同时出现两种表型",
    intro:
      "按每个家系的原图顺序列出子女和孙辈。用计数找一对标记型相同、表现却不同的成员。找到一对就足以否定完全分开的说法。",
    boundary:
      "只比较图中 11 名双亲都有记录的成员，圆点不编码性别。空心和实心是表型记录。即使这一组没有反例，也不能单独证明标记造成性状。",
    task: "选择标记 A，逐一检查三种标记型，再切换到 B。留意只有一人的组能得出什么结论。",
    refs: { slides: [22], zh: [423], en: [170, 171] },
    axes: [
      choose("染色体上的标记", ["A（1 号）", "B（7 号）"]),
      choose("所读标记型", ["较小编号纯合", "两个编号不同", "较大编号纯合"]),
    ],
    solve: ([which, i]) => {
      const marker = which ? "B" : "A";
      const { code, filled, hollow } = familyCounts(marker)[i],
        both = filled > 0 && hollow > 0;
      const byFamily = [1, 2].map((f) => descendants.filter((d) => d.family === f && d[marker] === code));
      const rows = byFamily.map((g, k): [string, string[]] => [
        "家系" + (k + 1),
        [String(g.filter((d) => d.present).length), String(g.filter((d) => !d.present).length)],
      ]);
      const result = both
        ? "同一标记型出现两种表型，找到了反例。"
        : filled + hollow === 1
          ? "只有一位该型成员，不能比较同型的两个人。"
          : "这批同型成员表现相同，没有找到反例。";
      const proof = table("同型成员合计", ["实心", "空心"], [...rows, ["合计", [filled + "*", hollow + "*"]]]);
      return {
        prompt: `只看标记 ${marker} 的 ${code} 型成员，能否在两个家系合在一起的记录中找到既有实心又有空心的情况？`,
        figure: table(
          "按图读数，● 实心，○ 空心",
          ["标记型（按成员顺序）"],
          [
            [
              "家系一子女",
              [
                descendants
                  .slice(0, 5)
                  .map((d) => (d.present ? "●" : "○") + d[marker])
                  .join(" "),
              ],
            ],
            [
              "家系二子女",
              [
                descendants
                  .slice(5, 9)
                  .map((d) => (d.present ? "●" : "○") + d[marker])
                  .join(" "),
              ],
            ],
            [
              "家系二孙辈",
              [
                descendants
                  .slice(9)
                  .map((d) => (d.present ? "●" : "○") + d[marker])
                  .join(" "),
              ],
            ],
          ],
        ),
        check: {
          ask: "在选定的标记型里，两个表型计数都大于零吗？",
          options: ["是，两种都有", "否，只看到一种"],
          answer: both ? (0 as const) : (1 as const),
          why: `限定 ${code} 型，数得 ${filled} 名实心、${hollow} 名空心。${result}`,
        },
        steps: [
          `只保留 ${code} 型。家系一有 ${byFamily[0].length} 人符合，家系二有 ${byFamily[1].length} 人符合。`,
          `累计实心 ${rows[0][1][0]} + ${rows[1][1][0]} = ${filled}，空心 ${rows[0][1][1]} + ${rows[1][1][1]} = ${hollow}。`,
          result + "结论只及这组记录，不能据此判定因果。",
        ],
        stepFigures: [
          table(
            "先按标记型计数",
            [code + " 型"],
            [
              ["家系一", [byFamily[0].length]],
              ["家系二", [byFamily[1].length]],
            ],
          ),
          table("再按表型分开", ["实心", "空心"], rows),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C18-U05/x-rounded-count",
    title: "整数百分比能还原多少项",
    intro:
      "扇区上的百分数往往没有小数。假设严格四舍五入，标成 8% 表示实际占比至少为 7.5% 且小于 8.5%。把这个区间换回项数，再找落入区间的整数。",
    task: "把总数调到 1843，标注设成 65%。找出最少项数，再对照课件图例的 1186 项。是否只靠常规舍入就能解释？",
    boundary:
      "这是检验一种取整规则的练习。假设项目不重叠、分母固定，恰好半个百分点时向上取整。题设规则未必是原图采用的标注规则。",
    refs: { slides: [30], en: [448] },
    metric: "符合标注的项目项数",
    axes: [
      choose(
        "项目总数",
        summarySizes.map((v) => v + " 项"),
        5,
      ),
      choose(
        "显示的百分比",
        labels.map((v) => v + "%"),
        7,
      ),
      choose("求区间哪一端", quantities),
    ],
    formula: "N(s-0.5)/100\\leq k < N(s+0.5)/100",
    solve: ([totalIndex, labelIndex, top]) => {
      const total = summarySizes[totalIndex],
        label = labels[labelIndex],
        low = label - 0.5,
        high = label + 0.5;
      const l = (total * (2 * label - 1)) / 200,
        h = (total * (2 * label + 1)) / 200;
      const first = Math.ceil(l),
        last = Math.ceil(h) - 1,
        answer = top ? last : first;
      const proof = table(
        "满足取整规则的整数边界",
        ["起点", "终点"],
        [
          ["允许的项数", [String(first) + (top ? "" : "*"), String(last) + (top ? "*" : "")]],
          ["相邻不合格数", [first - 1, last + 1]],
        ],
      );
      return {
        prompt: `共 ${total} 项，某类占比按四舍五入取整后写为 ${label}%。恰逢半个百分点向上取整。该类${quantities[top]}有多少项？填整数。`,
        figure: pairs("取整后只知道一个范围", [
          ["项目总数 N", total + " 项"],
          ["显示值 s", label + "%"],
          ["要找", quantities[top] + "项数"],
        ]),
        unit: "项",
        answer,
        tolerance: 0,
        hint: "先把显示值向两边各移半个百分点。左端可以取到，右端不能取到。",
        guide: [
          amount(
            "可显示为这个数的占比下限是多少？填百分号前的数，保留一位小数。",
            low,
            "%",
            [1],
            "显示值减半个百分点。",
            `恰好 ${low}% 时按题设向上取到 ${label}%。`,
            1,
          ),
          decide(
            `若真实占比恰好为 ${high}%，还能标为 ${label}% 吗？`,
            ["仍然可以", "不能，已经向上取整"],
            1,
            [1],
            "上边界到下一个整数也只有半个百分点。",
            `${high}% 向上取整为 ${label + 1}%，所以排除右端。`,
          ),
        ],
        steps: [
          `真实占比至少 ${low}%，严格小于 ${high}%。`,
          `设该类有 k 项。上下限分别乘以 ${total}，得到 ${l} ≤ k < ${h}。`,
          `最小整数是 ${first}，严格小于上限的最大整数是 ${last}。题目求${quantities[top]}项数，填 ${answer}。`,
        ],
        stepFigures: [
          table(
            "下端含等号，上端不含",
            ["百分比", "可否取到"],
            [
              ["下界", [low + "%", "可*"]],
              ["上界", [high + "%", "不可*"]],
            ],
          ),
          path("乘回总数得到项数的限制", [
            ["至少", l],
            ["小于", h],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [top ? first : last, "这是另一个端点。再读题目问的是最少还是最多。"],
          [
            top ? last + 1 : first - 1,
            "已越出允许范围。下端可取等号，上端不能取等号，最后还要满足项数为整数。",
          ],
        ],
      };
    },
  }),

  numeric({
    key: "C18-U05/x-unobserved",
    title: "少了随访记录，结局比例还能确定吗",
    intro:
      "把一组虚构登记卡分成三叠，分别是记录到指定结局、有记录但未见该结局、缺少结局记录。依次考虑最后一叠全未发生和全都发生两种可能。",
    boundary:
      "每人只计一次，结局只有发生与未发生两类，其他记录无误。计算的是登记组内可能的比例范围，不推断治疗效果或来源人群的概率。",
    task: "保持已知发生人数和登记总人数不变，增加缺少记录的人数。哪个端点移动？",
    refs: { slides: [30, 34], en: [448] },
    metric: "登记组结局占比",
    axes: [
      range("登记人数", 100, 200, 25, 100, "人"),
      range("已知发生", 10, 50, 5, 30, "人"),
      range("缺少记录", 5, 40, 5, 20, "人"),
      choose("要求的边界", ["最低比例", "最高比例"]),
    ],
    formula: "\\frac{x}{N}\\leq p\\leq\\frac{x+m}{N}",
    solve: ([n, x, m, upper]) => {
      const yes = x + (upper ? m : 0),
        no = n - x - m,
        answer = (100 * yes) / n,
        label = upper ? "最高" : "最低";
      const proof = table(
        "两端共用登记总数",
        ["可能发生", "占比"],
        [
          ["最低", [x, ((100 * x) / n).toFixed(2) + "%" + (upper ? "" : "*")]],
          ["最高", [x + m, ((100 * (x + m)) / n).toFixed(2) + "%" + (upper ? "*" : "")]],
        ],
      );
      return {
        prompt: `一份虚构登记表有 ${n} 人，已知 ${x} 人出现指定结局，${m} 人的结局缺失，其余人确定未发生。求全体登记者中实际发生比例可能的${label}值。填百分号前的数，保留两位小数。`,
        figure: pairs("每人一行", [
          ["登记 N", n + " 人"],
          ["已知发生 x", x + " 人"],
          ["未知 m", m + " 人"],
          ["要求", label + "值"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "问的是原登记组。保留原来的分母，把缺失的记录按题目所求的极端情形归类。",
        guide: [
          amount(
            "确定未发生的有多少人？",
            no,
            "人",
            [0, 1, 2],
            "总人数中去掉已知发生者和结局未知者。",
            `${n} − ${x} − ${m} = ${no} 人。`,
          ),
          decide(
            `求${label}值时，把所有未知记录归到哪边？`,
            ["未发生", "发生"],
            upper ? 1 : 0,
            [2, 3],
            "保持登记总人数不变，只改变计入分子的人数。",
            upper ? "让所有未知者都发生，得到可能的最大分子。" : "让所有未知者都未发生，得到可能的最小分子。",
          ),
        ],
        steps: [
          `先核对互斥三组，已知发生 ${x} 人，确定未发生 ${no} 人，未知 ${m} 人。`,
          `未知的 ${m} 人中可有 0 到 ${m} 人发生。因此全体发生人数在 ${x} 到 ${x + m} 之间。`,
          `取${label}端的 ${yes} 人，除以原登记人数 ${n}，换算为百分数约为 ${answer.toFixed(2)}%。这给出边界，仍不知道缺失者的实际结局。`,
        ],
        stepFigures: [
          parts(
            "三叠登记卡",
            "人",
            [
              ["已知发生", x],
              ["已知未发生", no],
              ["未知", m],
            ],
            [2],
          ),
          table(
            "假设未知者全在同一边",
            ["新增发生", "发生合计"],
            [
              ["都未发生", [0, x]],
              ["都发生", [m, x + m]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [(100 * x) / (n - m), "你只用了结局明确的人作分母。题目要求覆盖全体登记者。"],
          [(100 * (upper ? x : x + m)) / n, "这是另一个端点。想一想未知者全都发生时，比例会更高还是更低。"],
        ],
      };
    },
  }),
  reason({
    key: "C18-U05/x-evidence-level",
    title: "一份记录能回答哪一层问题",
    intro:
      "表中写的是项目、转录本、病例还是参加者？给计数对象贴上标签，看看题目中的结论能不能从这一行直接读出。",
    boundary:
      "只解读给出的历史或虚构资料。分子变化与临床结局是不同层面的证据，观察到一个病例也不能直接推断人群效应。",
    refs: { slides: [29, 30, 34, 35, 36, 37], zh: [401], en: [448] },
    task: "先把项目登记换成剪接产物，再切到病例报道。每一组的分母和可说出的结论如何变化？",
    axes: [choose("证据类型", readings)],
    solve: ([i]) => {
      const [what, base, meaning, limit] = evidence[i],
        answer = i === 0 || i === 2 ? 1 : 0,
        options: [string, string] = [...claims[i]];
      const selected = options[answer],
        result = "这份资料直接说明" + selected + "。" + limit + "。";
      const proof = table(
        "让结论与记录对象一致",
        ["内容"],
        [
          ["能直接说明", [selected + "*"]],
          ["不能据此判断", [options[1 - answer]]],
        ],
      );
      const observed = [
        "十类项目的登记数",
        "成熟 RNA 中的第 7 外显子是否保留",
        "一名患者的表皮变化",
        "参加者是否按期完成随访",
      ][i];
      return {
        prompt: `阅读“${readings[i]}”一栏。只给出${observed}，能直接说明什么？`,
        figure: pairs("现有资料", [
          ["资料类别", readings[i]],
          ["记录内容", observed],
        ]),
        check: {
          ask: "下面哪个结论与材料的观察单位一致？",
          options,
          answer,
          why: meaning + "。" + limit + "。",
        },
        steps: [
          "先圈出被记录的对象，资料中给出的是" + what + "。",
          "再检查范围。" + meaning + "，结论应限定在" + base + "之内。",
          result,
        ],
        stepFigures: [
          pairs("记录与范围", [
            ["所看对象", what],
            ["资料来源", readings[i]],
          ]),
          table(
            "数的是什么",
            ["含义"],
            [
              ["观察范围", [base + "*"]],
              ["读数依据", [meaning]],
            ],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
];
