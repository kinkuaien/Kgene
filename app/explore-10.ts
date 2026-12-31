import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, parts, tol } from "./variant-kit.ts";
import { table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics10: Topic[] = [
  reason({
    key: "C10-U01/x-patch",
    title: "一块异色斑能否用局部缺失解释",
    intro:
      "体细胞的变化可以随分裂留在一片组织里。若深色对浅色完全显性，丢失深色拷贝后能否显浅色，取决于原来有没有被遮住的浅色拷贝。",
    boundary:
      "把颜色和拷贝数当作两条独立证据。颜色还可能受局部环境影响。即使符合缺失假说，也不能单凭斑块断定成因或推断下一代的颜色。",
    task: "先隐藏份数记录，比较两种背景。再显示份数，看颜色相符的假说何时会被排除。",
    refs: { slides: [4, 5], zh: [274, 295], guide: [194] },
    axes: [
      choose("原有拷贝", ["深和浅", "仅深"]),
      choose("斑块颜色", ["浅色", "无色"]),
      choose("斑块总份数", ["未知", "不变", "少一份"]),
    ],
    solve: ([background, shade, copies]) => {
      const start = background === 0 ? 2 : 1;
      const original = background === 0 ? "深、浅各一份" : "仅深色一份";
      const prediction = background === 0 ? "浅色" : "无色";
      const observed = shade === 0 ? "浅色" : "无色";
      const actual = copies === 0 ? "未知" : `${copies === 1 ? start : start - 1} 份`;
      const colorFits = prediction === observed;
      const compatible = colorFits && copies !== 1;
      const colorNote = colorFits ? "颜色相符" : "颜色冲突";
      const countNote = ["份数未知", "份数冲突", "份数相符"][copies];
      const result = compatible
        ? "单独丢失深色拷贝可以解释现有记录，成因仍未唯一确定。"
        : `${[!colorFits && "颜色", copies === 1 && "份数"].filter(Boolean).join("和")}与预测不符，单独缺失解释不了这块斑。`;
      const proof = table(
        "逐项核对缺失假说",
        ["预测", "记录", "判断"],
        [
          ["颜色", [prediction, observed, colorFits ? "相符*" : "冲突*"]],
          ["总份数", [start - 1, actual, ["未定", "冲突*", "相符*"][copies]]],
        ],
      );
      return {
        prompt: `某片组织原有${original}。按单一位点假说，深色完全遮住浅色，没有功能拷贝时无色。斑块呈${observed}，该处拷贝总数${copies === 0 ? "未知" : "为 " + actual}。若只丢失深色这一份，且其余条件不变，能解释全部记录吗？`,
        figure: table(
          "组织中的两处记录",
          ["颜色", "总份数", "原有类型"],
          [
            ["周围", ["深色", start, background === 0 ? "深、浅" : "深"]],
            ["斑块", [observed, actual, "?"]],
          ],
        ),
        check: {
          ask: "单独缺失深色拷贝与现有证据相容吗？",
          options: ["相容", "有矛盾"],
          answer: compatible ? 0 : 1,
          why: `${colorNote}，${countNote}。${result}`,
        },
        steps: [
          `周围组织有${original}。只要深色拷贝仍发挥作用，就呈深色。`,
          `按假说去掉一份，剩 ${start} − 1 = ${start - 1} 份。${background === 0 ? "浅色拷贝仍在，原来被遮住的浅色会显现。" : "没有剩余拷贝，预期无色。"}`,
          `斑块实际呈${observed}，${colorNote}，${countNote}。${result}`,
        ],
        stepFigures: [
          tracks("原有的显色信息", [["周围", ["深*", background === 0 ? "浅" : "无第二份"]]]),
          table(
            "仅丢失深色拷贝",
            ["剩余", "预期色"],
            [["斑块", [background === 0 ? "浅" : "无", prediction + "*"]]],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C10-U02/x-event-rate",
    title: "每百万次传递有多少次新发改变",
    intro:
      "估计一个位点一代内的突变率，要把独立新发事件与能判定新发的传递机会配对。双亲各传来一份，若两侧都可判定，一条子代记录就提供两次机会。",
    boundary:
      "这里只比较同一位点、同一代。已继承的改变不算新发，失去判定依据的记录也不能计入分母。有效机会为零时无法估计。",
    task: "保持新发数不变，把每条有效记录从一侧可判改为两侧可判。观察估计值怎样变化。",
    metric: "每百万次传递的新发数",
    refs: { slides: [11, 12], zh: [274, 275, 276], en: [337] },
    axes: [
      range("子代总记录", 12000, 20000, 1000, 15000, "条"),
      range("整条排除", 1000, 3000, 1000, 2000, "条"),
      choose("有效记录", ["单侧可判", "两侧可判"], 1),
      range("初记改变", 5, 14, 1, 10, "次"),
    ],
    formula: "\\hat{\\mu}=\\frac{M}{k(N-E)},\\qquad R=10^6\\hat{\\mu}",
    solve: ([total, excluded, mode, seen]) => {
      const k = mode + 1;
      const rows = total - excluded;
      const trials = rows * k;
      const events = seen - 2;
      const answer = (events * 1e6) / trials;
      const proof = table(
        "同一代、同一位点",
        ["新发数", "传递次数", "每百万次"],
        [["可判部分", [events, trials, answer.toFixed(2) + "*"]]],
      );
      return {
        prompt: `某一代有 ${total} 条二倍体子代记录。研究同一位点时整条排除 ${excluded} 条，其余每条有 ${k} 份来自原正常拷贝的传递可判定。初记的 ${seen} 次改变中有 2 次为继承，均在排除行中，其余均为可判部分的独立新发。估计每百万次有效传递有几次新发改变？保留两位小数。`,
        figure: pairs("一代的汇总记录", [
          ["全部记录", total],
          ["排除记录", excluded],
          ["每条可判", `${k} 份`],
          ["初记改变", seen],
          ["其中继承", 2],
        ]),
        unit: "次",
        answer,
        tolerance: tol(2),
        hint: "先剔除整条无效记录，再把记录数换成可判的传递次数。只在对应范围中计新发事件。",
        guide: [
          amount(
            "可计入分子的独立新发事件有几次？",
            events,
            "次",
            [3, 4],
            "继承来的改变发生在更早的代次。",
            `${seen} − 2 = ${events} 次。`,
          ),
          amount(
            "分母中共有几次有效传递？",
            trials,
            "次",
            [0, 1, 2],
            "先求有效行数，再乘每行可判份数。",
            `(${total} − ${excluded}) × ${k} = ${trials} 次。`,
          ),
        ],
        steps: [
          `初记值包括两次继承。本代独立发生的有 ${seen} − 2 = ${events} 次。`,
          `剩下 ${total} − ${excluded} = ${rows} 条有效记录，每条有 ${k} 份可判，共 ${rows} × ${k} = ${trials} 次传递。`,
          `用同一范围内的事件数除以传递次数，再换算到每百万次。${events} ÷ ${trials} × 1 000 000，保留两位小数得 ${answer.toFixed(2)} 次。`,
        ],
        stepFigures: [
          parts("初记改变的来源", "次", [
            ["本代新发", events],
            ["继承", 2],
          ]),
          table(
            "从行数换到传递次数",
            ["行数", "每行计入", "传递次数"],
            [
              ["有效", [rows, k, trials + "*"]],
              ["排除", [excluded, 0, 0]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [(seen * 1e6) / trials, "核对分子中是否还含两次继承的改变。"],
          [(events * 1e6) / (total * k), "整条排除的记录也要从传递机会中扣除。"],
        ],
      };
    },
  }),
  numeric({
    key: "C10-U02/x-suppression",
    title: "表型恢复后，缺陷为何还能再分离",
    intro:
      "真正回复能恢复原位点的功能。第二位点的显性抑制因子 S 也能遮住 aa 的缺陷。若只有 aa ss 显缺陷，两个表型正常的双杂合亲本都可能传出 as。",
    boundary:
      "两个亲本的连锁相和重组率相同，两类亲本型等频，两类重组型也等频，配子随机结合，各型存活机会相等。未见缺陷不能单独证明已真正回复。",
    task: "保持重组率和子代总数不变，切换连锁相。比较完全连锁和独立分配时两种连锁相的预期。",
    refs: { slides: [12, 13], zh: [276, 277], en: [337] },
    metric: "缺陷后代期望数",
    axes: [
      choose("两亲本连锁相", ["aS/As", "AS/as"]),
      range("重组率", 0, 50, 5, 20, "%"),
      range("子代总数", 1600, 12800, 1600, 3200, "个"),
    ],
    formula: "E=Np_{as}^{2},\\qquad p_{as}\\in\\left\\{\\frac{r}{2},\\frac{1-r}{2}\\right\\}",
    solve: ([phase, r, n]) => {
      const repulsion = phase === 0;
      const arrangement = repulsion ? "aS/As" : "AS/as";
      const source = repulsion ? "重组型" : "亲本型";
      const pairShare = repulsion ? r : 100 - r;
      const share = pairShare / 2;
      const answer = (n * pairShare ** 2) / 40000;
      const proof = table(
        "两份配子随机结合",
        ["概率", "期望个数"],
        [
          ["aa ss", [`${share}% × ${share}%`, answer + "*"]],
          ["其余", [`1 − (${share}%)²`, n - answer]],
          ["合计", ["100%", n]],
        ],
      );
      return {
        prompt: `纸上双位点家系中，A 能维持正常表现，显性 S 也能抑制 aa 的缺陷，只有 aa ss 显缺陷。两亲本均为 ${arrangement}，重组率均为 ${r}%，两类亲本型彼此等频，两类重组型也彼此等频。配子随机结合，存活无差异。${n} 个后代中预计有几个显缺陷？填整数。`,
        figure: pairs("亲本与分离条件", [
          ["亲本一", arrangement],
          ["亲本二", arrangement],
          ["重组率", r + "%"],
          ["显缺陷", "aa ss"],
          ["后代数", n],
        ]),
        unit: "个",
        answer,
        tolerance: 0,
        hint: "先把 as 放回亲本型或重组型，再判断一个缺陷后代需要几份 as。",
        guide: [
          decide(
            "按这对亲本的连锁相，as 属于哪一类？",
            ["亲本型", "重组型"],
            repulsion ? 1 : 0,
            [0, 1],
            "斜线两侧分别是原有的两个组合。",
            `${arrangement} 中${repulsion ? "没有" : "已有"} as，所以它属于${source}。`,
          ),
          decide(
            "只按题设的显隐性和抑制规则，aa Ss 会表现缺陷吗？",
            ["能", "不能"],
            1,
            [3],
            "同时检查第二个位点。",
            "aa Ss 仍有一份 S 抑制缺陷。这里只作表型判断，当前组合未必能产生这种子代。",
          ),
        ],
        steps: [
          `aa ss 必须从双方各得到一份 as。${arrangement} 的两个亲本型是 ${repulsion ? "aS 与 As" : "AS 与 as"}，因此 as 属于${source}。`,
          `${source}共占 ${repulsion ? r + "%" : "100% − " + r + "% = " + pairShare + "%"}。两个互惠组合等频，所以每一方传出 as 的概率为 ${pairShare}% ÷ 2 = ${share}%。`,
          `两份 as 要同时出现。期望数为 ${n} × (${share}%)² = ${answer} 个。${r === 50 ? "此时两种连锁相都给出 1/16 的缺陷概率。" : answer === 0 ? "完全连锁时，抑制因子与 a 一起传递，也能让缺陷不再出现。" : "若双方都已真正回复并固定为 AA ss，同样条件下不会分离出 aa ss。"}`,
        ],
        stepFigures: [
          tracks("两亲本具有相同的连锁相", [
            ["组合一", [repulsion ? "a" : "A", "S"]],
            ["组合二", [repulsion ? "A" : "a", "s"]],
          ]),
          table(
            "一方的四种配子",
            ["组合一", "组合二", "各占"],
            [
              ["亲本型", repulsion ? ["aS", "As", (100 - r) / 2 + "%"] : ["AS", "as*", share + "%"]],
              ["重组型", repulsion ? ["AS", "as*", share + "%"] : ["aS", "As", r / 2 + "%"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          share === 0
            ? [n / 16, "1/16 对应独立分配。这里完全连锁，要看亲本是否带有 as 组合。"]
            : [(n * share) / 100, "这只考虑了一方传出 as，另一方也必须传出同样的组合。"],
        ],
      };
    },
  }),
  numeric({
    key: "C10-U02/x-state-paths",
    title: "连续的产物记录能对应几条路径",
    intro:
      "编码有简并性，同一类产物可以对应不同的编码状态。现在只用编号表示状态。相邻两次记录之间限走一条给定的箭头，局部能连上还不保证能走完全程。",
    boundary:
      "图中箭头是这道逻辑题的全部已知关系，没有分子序列。零条路径表示记录与一步变化的假设冲突，多条路径不意味着各条等概率。",
    task: "先让起点和终点各只接一个状态，再逐个放宽。留意两条路线合到同一节点后是否仍能区分。",
    refs: { slides: [14, 16], zh: [296], guide: [194] },
    metric: "相容的完整路径数",
    axes: [
      choose("起点可到", ["仅 1", "仅 2", "1 和 2"], 2),
      choose("中间箭头", ["平行", "交叉", "平行加 1→4", "平行加 2→3"], 2),
      choose("可到终点", ["仅 3", "仅 4", "3 和 4"], 1),
    ],
    formula: "N=\\sum_{j\\,\\to\\,T}\\sum_{i\\,\\to\\,j} n_i",
    solve: ([first, middle, last]) => {
      const starts = [[1], [2], [1, 2]][first];
      const ends = [[3], [4], [3, 4]][last];
      const edges = [
        [[3], [4]],
        [[4], [3]],
        [[3, 4], [4]],
        [[3], [3, 4]],
      ][middle];
      const incoming = (j: number) => starts.filter((i) => edges[i - 1].includes(j));
      const via3 = incoming(3);
      const via4 = incoming(4);
      const finish3 = ends.includes(3) ? via3.length : 0;
      const finish4 = ends.includes(4) ? via4.length : 0;
      const answer = finish3 + finish4;
      const full = ends.flatMap((j) => incoming(j).map((i) => `${i}→${j}`));
      const product = starts.length * ends.length;
      const proof = table(
        "按最后一个中间状态归并",
        ["到达条数", "通终点", "完整条数"],
        [
          ["经 3", [via3.length, ends.includes(3) ? "是" : "否", finish3]],
          ["经 4", [via4.length, ends.includes(4) ? "是" : "否", finish4]],
          ["合计", [via3.length + via4.length, "—", answer + "*"]],
        ],
      );
      return {
        prompt: `四次产物记录依次对应起点、状态 1 或 2、状态 3 或 4、终点。每步只能沿一条给定箭头。起点可到 ${starts.join("、")}，1 可到 ${edges[0].join("、")}，2 可到 ${edges[1].join("、")}，可直接到终点的只有 ${ends.join("、")}。任一中间状态不同就算不同路径。完整路径有几条？无解填 0，填整数。`,
        figure: pairs("逐层给定的有向边", [
          ["起点可到", starts.join("、")],
          ["1 可到", edges[0].join("、")],
          ["2 可到", edges[1].join("、")],
          ["终点前一站", ends.join("、")],
        ]),
        unit: "条",
        answer,
        tolerance: 0,
        hint: "先算到达 3 和 4 的路径各有几条，再看哪些能继续到终点。",
        guide: [
          decide(
            "只看前两步，能从起点到达 3 吗？",
            ["能", "不能"],
            via3.length ? 0 : 1,
            [0, 1, 2],
            "找出起点可达且有箭头指向 3 的状态。",
            via3.length ? `从起点可经 ${via3.join("、")} 到达 3。` : "起点可达的状态都没有箭头指向 3。",
          ),
        ],
        steps: [
          `第一步只保留 ${starts.join("、")}，每个可达状态各有一条来路。其他状态即使有向外的箭头也不能作为这一步的终点。`,
          `沿中间箭头把来路分开累计。到 3 的有 ${via3.length} 条，到 4 的有 ${via4.length} 条。若两条来路汇合，仍要保留两段不同的历史。`,
          `只有 ${ends.join("、")} 通向终点，共 ${finish3} + ${finish4} = ${answer} 条。${answer ? `完整路径的中间两站为 ${full.join("、")}。` : "没有贯穿四次记录的路径，应重新审视一步变化的前提。"}`,
        ],
        stepFigures: [
          table(
            "第一步的可达状态",
            ["来路数"],
            [
              ["状态 1", [+starts.includes(1)]],
              ["状态 2", [+starts.includes(2)]],
            ],
          ),
          table(
            "汇合前保留不同来路",
            ["可达前驱", "条数"],
            [
              ["到 3", [via3.join("、") || "无", via3.length]],
              ["到 4", [via4.join("、") || "无", via4.length]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          product !== answer
            ? [product, "直接相乘会允许没有中间箭头的组合。先逐对检查。"]
            : [starts.length + ends.length, "把两层的候选个数相加会把同一路径上的两站分开计数。"],
        ],
      };
    },
  }),
  numeric({
    key: "C10-U03/x-no-sons",
    title: "小家系里恰好没有存活雄性的概率",
    intro:
      "在经典 ClB 家系的简化图中，两类雌性合子都能存活，一类雄性合子不存活，另一类雄性是否存活取决于待判的 X。即使这条 X 不致死，小家系也可能碰巧没有存活雄性。",
    boundary:
      "仅作历史家系的条件概率题。各次独立，忽略有效重组和其他死亡。这里求的是给定假说时观察到现象的概率，不能把它当成给定观察时假说成立的概率。",
    task: "保持样本量不变，把抽样对象从合子改成存活者。哪一类从分母中消失了？",
    metric: "无存活雄性的概率",
    refs: { slides: [26], en: [342, 343, 367] },
    axes: [choose("抽样对象", ["全部合子", "存活者"], 1), range("样本量", 2, 12, 1, 6, "个")],
    formula: "P(X=0)=(1-p)^n,\\qquad p=P(\\text{存活雄性}\\mid\\text{抽样范围})",
    solve: ([sample, n]) => {
      const live = sample === 1;
      const scope = live ? "存活者" : "全部合子";
      const total = live ? 3 : 4;
      const miss = total - 1;
      const answer = 100 * (miss / total) ** n;
      const proof = table(
        "同一假说下的两种抽样",
        ["单次未遇", "样本量", "全未遇（%）"],
        [
          ["全部合子", ["3/4", n, (100 * (3 / 4) ** n).toFixed(2) + (live ? "" : "*")]],
          ["存活者", ["2/3", n, (100 * (2 / 3) ** n).toFixed(2) + (live ? "*" : "")]],
        ],
      );
      return {
        prompt: `一份历史家系的纸面模型给出四种等可能的合子。两类雌性都存活，雄性甲不存活。假定待判的 X 不致死，雄性乙存活。忽略其他死亡及有效重组。独立地从${scope}中抽取 ${n} 个，样本中没有存活雄性的概率是多少？填百分号前的数，保留两位小数。`,
        figure: pairs("四类等可能合子与抽样范围", [
          ["雌性甲", "存活"],
          ["雌性乙", "存活"],
          ["雄性甲", "不存活"],
          ["雄性乙", "存活"],
          ["抽样对象", scope],
          ["样本量", n],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "先数本次抽样可落入的等可能类别，再划去其中存活的雄性一类。",
        guide: [
          amount(
            "本次抽样的分母有几类等可能的结果？",
            total,
            "类",
            [0, 1, 2, 3, 4],
            "先读抽样对象，再决定是否保留不存活的一类。",
            live ? "只留下两类雌性和存活的雄性乙，共 3 类。" : "合子阶段四类都在分母内。",
          ),
          amount(
            "其中有几类符合未遇到存活雄性？",
            miss,
            "类",
            [0, 1, 2, 3, 4],
            "分母中只有雄性乙是存活雄性。",
            `从 ${total} 类减去 1 类，留下 ${miss} 类。`,
          ),
        ],
        steps: [
          `从${scope}抽样，${live ? "先排除不存活的雄性甲" : "雄性甲虽然不存活，也属于合子"}，共 ${total} 类等可能结果。`,
          `只有雄性乙是存活雄性。一次未遇到它的概率为 1 − 1/${total} = ${miss}/${total}。${live ? "此时未遇到它就意味着抽到雌性。" : "这里还包括抽到不存活的雄性甲。"}`,
          `独立抽取 ${n} 个，要每次都未遇到它，概率为 (${miss}/${total}) 的 ${n} 次方，换成百分数约为 ${answer.toFixed(2)}%。这一结果不能直接给出待判 X 致死的概率。`,
        ],
        stepFigures: [
          table(
            "先确定抽样范围",
            ["存活", "进分母"],
            [
              ["雌甲、雌乙", ["是", "两类"]],
              ["雄甲", ["否", live ? "否*" : "是*"]],
              ["雄乙", ["是", "一类"]],
            ],
          ),
          tree("一次抽取的两种结果", scope, [
            ["遇雄乙", `1/${total}`, "不符合"],
            ["未遇雄乙", `${miss}/${total}`, "符合"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [
            100 * (live ? 3 / 4 : 2 / 3) ** n,
            `检查是否用了${live ? "全部合子" : "仅存活者"}作分母。题目限定为${scope}。`,
          ],
          [100 * 0.5 ** n, "雌雄合子的比例没有计入两类雄性的存活差异。"],
        ],
      };
    },
  }),
  numeric({
    key: "C10-U04/x-mismatch",
    title: "错配的三种去向如何改变后代比例",
    intro:
      "错配的两侧携带不同信息。按旧信息纠正可恢复原型，按新信息纠正会固定改变。若仍有错配，下一轮半保留复制会把两套信息分给不同的子代双链。",
    boundary:
      "A、B、C 分别表示按旧信息纠正、按新信息纠正、仍未纠正的份数。给定旧信息代表原型，每份只再复制一次，无新增改变或份数损失。不同生物识别新旧链的依据可以不同。",
    task: "先只保留未纠正组，再分别增加恢复组和已固定改变组。比较三种来源对改变型比例的影响。",
    metric: "复制后改变型占比",
    refs: { slides: [32], zh: [316, 317], en: [356, 357] },
    axes: [
      range("按旧信息纠正", 0, 8, 1, 6, "份"),
      range("按新信息纠正", 0, 8, 1, 1, "份"),
      range("仍有错配", 1, 8, 1, 3, "份"),
    ],
    formula: "f=\\frac{2B+C}{2(A+B+C)}",
    solve: ([restored, fixed, open]) => {
      const total = 2 * (restored + fixed + open);
      const changed = 2 * fixed + open;
      const answer = (100 * changed) / total;
      const proof = table(
        "子代双链按来源配平",
        ["原型", "改变型", "总数"],
        [
          ["按旧", [2 * restored, 0, 2 * restored]],
          ["按新", [0, 2 * fixed, 2 * fixed]],
          ["未纠正", [open, open, 2 * open]],
          ["合计", [total - changed, changed + "*", total]],
        ],
      );
      return {
        prompt: `一批双链各有一处错配，旧信息为原型。复制前，${restored} 份按旧信息纠正，${fixed} 份按新信息纠正，另有 ${open} 份仍错配。每份再半保留复制一次，两侧各产生一份与自身信息一致的子代双链，没有其他变化。子代双链中改变型占百分之几？填百分号前的数，保留三位小数。`,
        figure: parts("复制前的三组双链", "份", [
          ["按旧纠正", restored],
          ["按新纠正", fixed],
          ["仍有错配", open],
        ]),
        unit: "%",
        answer,
        tolerance: tol(3),
        hint: "先把每一组都展开为两份子代，未纠正组的两份信息不同。",
        guide: [
          decide(
            "未纠正的一份错配会产生哪两份双链？",
            ["两份改变型", "原型和改变型各一份"],
            1,
            [2],
            "旧信息和新信息分开传递。",
            "两侧分别成为模板，一份保留原型，另一份带有改变。",
          ),
          amount(
            "三组复制后共有多少份子代双链？",
            total,
            "份",
            [0, 1, 2],
            "三组互不重叠，都只复制一轮。",
            `2 × (${restored} + ${fixed} + ${open}) = ${total} 份。`,
          ),
        ],
        steps: [
          `按旧信息纠正的 ${restored} 份各产生两份原型，共 ${2 * restored} 份。按新信息纠正的 ${fixed} 份各产生两份改变型，共 ${2 * fixed} 份。`,
          `未纠正的 ${open} 份各贡献一份原型和一份改变型。合起来有 ${2 * restored} + ${open} = ${total - changed} 份原型，${2 * fixed} + ${open} = ${changed} 份改变型。`,
          `两型相加为 ${total} 份，与初始总数的两倍相符。改变型占 ${changed} ÷ ${total} × 100%，保留三位小数得 ${answer.toFixed(3)}%。`,
        ],
        stepFigures: [
          tracks("已纠正组的两份子代", [
            [`按旧 ×${restored}`, ["原", "原"]],
            [`按新 ×${fixed}`, ["改*", "改*"]],
          ]),
          tracks("未纠正组分成两型", [[`错配 ×${open}`, ["原", "改*"]]]),
          proof,
        ],
        proof,
        pitfalls: [
          [(200 * fixed) / total, "未纠正组中仍有一半子代带有改变。"],
          [(200 * (fixed + open)) / total, "未纠正的两侧信息不同，不能把这一组的子代全算作改变型。"],
        ],
      };
    },
  }),
  reason({
    key: "C10-U05/x-lineage",
    title: "哪些标记能排出谱系先后",
    intro:
      "把每个标记看成树上只出现一次的事件。后代都保留它时，携带同一标记的末端来自同一条祖先分支。两个标记的末端集合只能相互包含或完全分开。",
    boundary:
      "起点不带标记，谱系不融合，没有标记丢失、独立重复或记录错误。只能判断这棵树上的相对先后，共同出现也可能是中间分支没有留下记录。",
    task: "让两个集合先相等，再让一个集合只多一个末端。最后比较互不相交与仅有部分重叠。",
    refs: { slides: [46, 47], zh: [463, 466] },
    axes: [
      choose("携带甲的末端", ["1", "1、2", "1、2、3", "2、3", "3、4"], 2),
      choose("携带乙的末端", ["1", "1、2", "1、2、3", "2、3", "3、4"], 1),
    ],
    solve: ([a, b]) => {
      const sets = [[1], [1, 2], [1, 2, 3], [2, 3], [3, 4]];
      const left = sets[a],
        right = sets[b];
      const both = left.filter((i) => right.includes(i));
      const onlyA = left.filter((i) => !right.includes(i));
      const onlyB = right.filter((i) => !left.includes(i));
      const list = (x: number[]) => x.join("、") || "无";
      const first = both.length > 0 && onlyA.length > 0 && !onlyB.length;
      const relation = !both.length
        ? "分支不同"
        : !onlyA.length && !onlyB.length
          ? "两者相同"
          : !onlyB.length
            ? "甲包含乙"
            : !onlyA.length
              ? "乙包含甲"
              : "交叉冲突";
      const result = !both.length
        ? "两组末端分属不同分支，不能比较两个事件的发生时间。"
        : !onlyA.length && !onlyB.length
          ? "两标记总是同现，甲先或乙先都能解释。"
          : first
            ? "每个乙末端都有甲，还有只带甲的末端。甲必先于乙。"
            : !onlyA.length
              ? "每个甲末端都有乙，还有只带乙的末端。乙必先于甲。"
              : "既有共同末端，又各有独占末端。单次出现且不丢失的树无法解释这些记录。";
      const proof = table(
        "用三组末端判断先后",
        ["仅甲", "共有", "仅乙"],
        [[relation, [list(onlyA), list(both), list(onlyB)]]],
      );
      return {
        prompt: `一棵起点无标记的细胞谱系树有四个末端。甲只见于末端 ${list(left)}，乙只见于末端 ${list(right)}。每个标记只出现一次，之后不丢失，谱系不融合，记录无误。这些记录是否支持唯一结论“甲必先于乙”？若记录与前提矛盾，也选不能。`,
        figure: table(
          "末端有无标记",
          ["甲", "乙"],
          [1, 2, 3, 4].map((i) => [
            `末端 ${i}`,
            [left.includes(i) ? "有" : "无", right.includes(i) ? "有" : "无"],
          ]),
        ),
        check: { ask: "能否据此断定甲先于乙？", options: ["能", "不能"], answer: first ? 0 : 1, why: result },
        steps: [
          `先列出两组末端。携带甲的有 ${list(left)}，携带乙的有 ${list(right)}。共同末端有 ${both.length} 个。`,
          `只带甲的有 ${onlyA.length} 个，只带乙的有 ${onlyB.length} 个。若甲在乙的祖先分支上，应该找不到只带乙的末端。`,
          `要排除乙在先，还必须看到至少一个只带甲的末端，同时两个事件要在同一条祖先路径上。${result}`,
        ],
        stepFigures: [
          tracks("沿行找共同末端", [
            ["甲", [1, 2, 3, 4].map((i) => (left.includes(i) ? i + "*" : "—"))],
            ["乙", [1, 2, 3, 4].map((i) => (right.includes(i) ? i + "*" : "—"))],
          ]),
          table(
            "检查两个方向的例外",
            ["末端", "个数"],
            [
              ["甲有乙无", [list(onlyA), onlyA.length]],
              ["乙有甲无", [list(onlyB), onlyB.length]],
            ],
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C10-U05/x-two-copies",
    title: "两次改变是否让两份拷贝都失活",
    intro:
      "在一份正常拷贝就足以维持功能的模型中，两次失活性改变要落在同一细胞谱系的不同拷贝上，才可能让这个末端完全失去功能。把不同分支上的记录相加会丢掉这一条件。",
    boundary:
      "只考虑虚构的二倍体细胞。每个标记单独就足以使所在拷贝失活，标记随分支保留，拷贝数固定，无其他功能变化。这条规则不适用于一份正常拷贝仍不足的情形。",
    task: "先让甲乙落在不同拷贝上，把甲从分叉前移到左支。再看两处改变同在第一份时，哪个末端还能维持功能。",
    refs: { slides: [46, 47], zh: [466, 467] },
    axes: [
      choose("甲所在分支", ["分叉前", "左支", "右支"]),
      choose("乙所在分支", ["左支", "右支"], 1),
      choose("乙所在拷贝", ["第一份", "第二份"], 1),
    ],
    solve: ([a, b, copy]) => {
      const labelA = ["分叉前", "左支", "右支"][a];
      const labelB = b === 0 ? "左支" : "右支";
      const labelCopy = copy === 0 ? "第一份" : "第二份";
      const marks = (side: number) => {
        const hasA = a === 0 || a === side + 1,
          hasB = b === side;
        const one = [hasA ? "甲" : "", hasB && copy === 0 ? "乙" : ""].join("") || "正常";
        const two = hasB && copy === 1 ? "乙" : "正常";
        return { one, two, remaining: Number(one === "正常") + Number(two === "正常") };
      };
      const left = marks(0),
        right = marks(1);
      const together = a === 0 || a === b + 1;
      const lost = left.remaining === 0 || right.remaining === 0;
      const result = lost
        ? `${labelB}末端的两份拷贝分别带甲和乙，功能完全丧失。`
        : together
          ? `${labelB}末端的甲、乙同在第一份，第二份仍正常。两侧都能维持功能。`
          : "甲、乙分处两支，两个末端各有一份正常拷贝。";
      const proof = table(
        "按末端逐份核对",
        ["第一份", "第二份", "正常份数"],
        [
          ["左支", [left.one, left.two, left.remaining + "*"]],
          ["右支", [right.one, right.two, right.remaining + "*"]],
        ],
      );
      return {
        prompt: `一个起初有两份正常拷贝的细胞分为左、右两支。甲记录在${labelA}的第一份拷贝上，乙记录在${labelB}的${labelCopy}拷贝上。每个标记都能单独使所在拷贝失活，后代保留标记，其他条件不变。一份正常拷贝即可维持功能。是否至少有一个末端完全失去功能？`,
        figure: table(
          "两处改变的归属",
          ["所在位置", "拷贝"],
          [
            ["甲", [labelA, "第一份"]],
            ["乙", [labelB, labelCopy]],
          ],
        ),
        check: { ask: "是否有末端两份都失活？", options: ["有", "没有"], answer: lost ? 0 : 1, why: result },
        steps: [
          `甲在${labelA}的第一份拷贝上，${a === 0 ? "左右两支都继承甲" : "只有" + labelA + "继承甲"}。`,
          `乙只在${labelB}的${labelCopy}拷贝上。${together ? (copy === 0 ? "同一份上即使有两个标记，也只损失一份功能。" : "两标记出现在同一末端的不同拷贝上。") : "两支的标记不会在同一末端相遇。"}`,
          `左、右末端分别剩 ${left.remaining} 份和 ${right.remaining} 份正常拷贝。${result}`,
        ],
        stepFigures: [
          tree("沿分支分配甲", a === 0 ? "已有甲" : "无甲", [
            ["左支", "第一份", a === 2 ? "无甲" : "有甲"],
            ["右支", "第一份", a === 1 ? "无甲" : "有甲"],
          ]),
          tracks("每行从第一份读到第二份", [
            ["左支", [left.one, left.two]],
            ["右支", [right.one, right.two]],
          ]),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C10-U06/x-octad",
    title: "八分体中分开看转换与侧翼交换",
    intro:
      "四个减数分裂产物各再分裂一次，留下四对姐妹。中间标记若按 3∶1 分离且每对相同，就会读到 6∶2。若一对姐妹分出了两种标记，则可能读到 5∶3。侧翼是否互换要另看左右标记的组合。",
    boundary:
      "每行代表同一减数产物的两个后代，左右侧翼在对内相同。只判断给定记录的分离比和侧翼组合，不能由总数 4∶4 排除曾形成异源双链，也不能反推全部交换次数。",
    task: "保持两侧标记不变，把一对甲甲改成甲乙。再把两对都改为甲乙，看看总数相等时还有哪条证据。",
    refs: { slides: [49, 54, 55], zh: [319], en: [363, 364, 368, 369], guide: [223] },
    axes: [
      choose("后两对的侧翼", ["LR、lr", "Lr、lR"], 1),
      choose("第三对的中间标记", ["甲甲", "甲乙", "乙乙"]),
      choose("第四对的中间标记", ["甲甲", "甲乙", "乙乙"], 1),
    ],
    solve: ([flank, third, fourth]) => {
      const labels = ["甲甲", "甲乙", "乙乙"];
      const centers = ["甲甲", "乙乙", labels[third], labels[fourth]];
      const rims = flank === 1 ? ["LR", "lr", "Lr", "lR"] : ["LR", "lr", "LR", "lr"];
      const names = ["第一对", "第二对", "第三对", "第四对"];
      const countA = 6 - third - fourth,
        countB = 8 - countA;
      const mixed = Number(third === 1) + Number(fourth === 1);
      const ratio = `${countA}∶${countB}`;
      const deviation = countA !== 4;
      const centerNote = mixed
        ? `有 ${mixed} 对姐妹不一致，符合保留的错配在减数分裂后分离。`
        : `四对姐妹各自一致，合回四个产物得到 ${countA / 2}∶${countB / 2}。`;
      const flankNote = flank ? "Lr 和 lR 成对出现，有互惠的侧翼重组型。" : "只见 LR、lr，未见侧翼重组型。";
      const result = `中间为 ${ratio}，${deviation ? "偏离等分" : "合计等分"}。${centerNote}${flankNote}`;
      const proof = table(
        "两条证据分开读",
        ["读数", "含义"],
        [
          ["中间甲∶乙", [ratio + "*", deviation ? "偏离等分" : "总数相等"]],
          ["对内不同", [mixed + " 对", mixed ? "减数后分离" : "对内一致"]],
          ["重组侧翼", [flank ? "Lr、lR" : "无", flank ? "两类互惠" : "仅亲本型"]],
        ],
      );
      return {
        prompt: `两亲本标记为 L甲R 和 l乙r。四个减数产物各分裂一次。每对姐妹共用一组侧翼，按左侧、两个中间标记、右侧的次序，四行依次为 ${centers.map((s, i) => rims[i][0] + s + rims[i][1]).join("、")}。是否同时看到中间甲乙总数偏离 4∶4 和两类互惠的侧翼重组型？`,
        figure: table(
          "四对姐妹的八个中间标记",
          ["左侧", "中一", "中二", "右侧"],
          centers.map((s, i) => [names[i], [rims[i][0], s[0], s[1], rims[i][1]]]),
        ),
        check: {
          ask: "中间偏离等分与侧翼互惠重组是否同时可见？",
          options: ["同时可见", "未同时见到"],
          answer: deviation && flank ? 0 : 1,
          why: result,
        },
        steps: [
          `先略去两侧。甲有 2 + 0 + ${2 - third} + ${2 - fourth} = ${countA} 份，乙有 8 − ${countA} = ${countB} 份，分离比为 ${ratio}。`,
          `再检查同一行的两个中间标记。${centerNote}${mixed === 2 ? "两对各有一甲一乙，合计等分仍能看出对内分离。" : ""}`,
          `每行只取首尾，依次得到 ${rims.join("、")}。${flankNote}${deviation && flank ? "两种现象同时可见。" : "本次两项条件没有同时满足。"}`,
        ],
        stepFigures: [
          tracks(
            "分别数两列中的甲",
            centers.map((s, i) => [names[i], s.split("").map((v) => (v === "甲" ? "甲*" : "乙"))]),
          ),
          table(
            "逐对检查能否合并",
            ["姐妹", "归并"],
            centers.map((s, i) => [names[i], [s, s[0] === s[1] ? s[0] : "不一致*"]]),
          ),
          tracks(
            "遮住中间标记看侧翼",
            rims.map((s, i) => [names[i], s.split("").map((v) => (i >= 2 && flank ? v + "*" : v))]),
          ),
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C10-U07/x-complement",
    title: "三对互补记录能否分成一致的组",
    intro:
      "假定每种缺陷只涉及一个功能单位，都是隐性，且一份完整拷贝足量。顺式组合保有一份完整拷贝，应当恢复。反式组合若不恢复，两者应在同一组，因而不恢复关系必须能传递。",
    boundary:
      "每对记录都已知，恢复指该组合个体的表型。排除基因内互补和抑制等情况，反式不恢复当且仅当两缺陷同组。出现矛盾时可质疑单一缺陷、足量性等前提，不能仅凭三对记录指定原因。互补也不等同于后代出现重组型。",
    task: "让甲乙、乙丙均不恢复，单独改变甲丙的记录。再检查顺式对照不成立时，反式表还能否直接用于分组。",
    refs: { slides: [60, 61], en: [352, 353, 370, 371], zh: [122, 123] },
    axes: [
      choose("反式甲乙", ["不恢复", "恢复"]),
      choose("反式乙丙", ["不恢复", "恢复"]),
      choose("反式甲丙", ["不恢复", "恢复"], 1),
      choose("顺式对照", ["均恢复", "甲乙未恢复"]),
    ],
    solve: ([ab, bc, ac, control]) => {
      const pairs = ["甲乙", "乙丙", "甲丙"];
      const data = [ab, bc, ac];
      const same = pairs.filter((_, i) => !data[i]);
      const apart = pairs.filter((_, i) => data[i]);
      const status = (value: number) => (value ? "恢复" : "不恢复");
      const conflict = same.length === 2;
      const grouping = conflict
        ? "无一致分组"
        : same.length === 3
          ? "甲乙丙同组"
          : !same.length
            ? "三者各一组"
            : `${same[0]}同组，${["甲", "乙", "丙"].find((v) => !same[0].includes(v))}另组`;
      const cis = control ? "甲乙未恢复，其余恢复" : "全部恢复";
      const valid = !control && !conflict;
      const relation = conflict
        ? `${same.join("、")}都要求同组，推得${apart[0]}也须同组，但这一对恢复了。`
        : `单看反式表，${grouping}，没有传递矛盾。`;
      const result = control
        ? "甲乙的顺式对照不符合一份完整拷贝足量的前提，不能按简单模型完成分组。"
        : conflict
          ? relation
          : `顺式对照成立，反式记录一致。${grouping}。`;
      const proof = table(
        "先看前提，再看传递",
        ["依据", "结论"],
        [
          ["顺式", [control ? "甲乙异常" : "均恢复", control ? "前提冲突*" : "符合"]],
          ["反式", [same.length + " 对同组要求", conflict ? "传递冲突*" : "内部一致"]],
          ["合并", [valid ? grouping : "前提或记录有冲突", valid ? "可分组*" : "不可分组*"]],
        ],
      );
      return {
        prompt: `甲、乙、丙各假定只有一个隐性缺陷，每个功能单位有一份完整拷贝就够。排除基因内互补和抑制，规定反式不恢复当且仅当两缺陷同组。顺式时两个缺陷放在同一份上，另有完整拷贝，记录为${cis}。反式时两个缺陷分别在两份上，甲乙${status(ab)}，乙丙${status(bc)}，甲丙${status(ac)}。所有记录能否同时符合简单互补分组模型？`,
        figure: table(
          "各对的顺式与反式表型",
          ["顺式", "反式"],
          pairs.map((name, i) => [name, [i === 0 && control ? "不恢复" : "恢复", status(data[i])]]),
        ),
        check: {
          ask: "能否用一套简单分组解释全部记录？",
          options: ["能", "不能"],
          answer: valid ? 0 : 1,
          why: result,
        },
        steps: [
          `顺式组合保有完整拷贝，应当恢复。本次${cis}，${control ? "甲乙已与模型冲突，下面仍可单独检查反式关系。" : "可以继续依据反式记录推断。"}`,
          `把反式不恢复的 ${same.length} 对记为同组要求（${same.join("、") || "无"}），恢复的 ${apart.length} 对记为异组要求（${apart.join("、") || "无"}）。`,
          `同组关系具有传递性。${relation}${control ? "顺式对照也须成立才能接受分组。" : "还要注意，同一功能单位内部也可能有不同位置的改变。"}`,
        ],
        stepFigures: [
          table(
            "核对顺式记录",
            ["预期", "记录"],
            pairs.map((name, i) => [name, ["恢复", i === 0 && control ? "不恢复*" : "恢复"]]),
          ),
          table(
            "反式关系三角表",
            ["乙", "丙"],
            [
              ["甲", [ab ? "异组" : "同组*", ac ? "异组" : "同组*"]],
              ["乙", ["—", bc ? "异组" : "同组*"]],
            ],
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  numeric({
    key: "C10-U07/x-reciprocal",
    title: "不互补的两处标记也能重组吗",
    intro:
      "反式个体没有恢复，说明两处改变可能在同一功能单位内。若原来两份各带一个不同标记，单位内部的互惠重组能产生无标记和双标记两类产物。它们反映的是遗传组合的变化。",
    boundary:
      "纸面统计假定两类互惠产物等频，且无回复、转换或存活差异。只在这些前提下由无标记类估算双标记类。反式表型与产物重组率回答不同的问题。",
    task: "保持无标记数和表内合计不变，切换合计口径。哪些情况下要把估计的双标记数量补回分母？",
    refs: { slides: [60, 61], zh: [120, 121, 122], en: [366] },
    metric: "估计总重组率",
    axes: [
      range("表内合计", 2000, 6000, 500, 2000, "份"),
      range("无标记产物", 1, 16, 1, 4, "份"),
      choose("合计口径", ["包含双标记", "缺双标记"]),
    ],
    formula: "R=\\frac{2W}{N_{\\mathrm{all}}}",
    solve: ([n, w, omitted]) => {
      const note = omitted ? "仅漏掉双标记类" : "已包含双标记类";
      const total = n + (omitted ? w : 0);
      const recombinants = 2 * w;
      const answer = (100 * recombinants) / total;
      const proof = table(
        "还原全体产物",
        ["份数", "计入重组"],
        [
          ["亲本两类", [total - recombinants, "否"]],
          ["无标记", [w, "是"]],
          ["双标记", [w, "是"]],
          ["合计", [total, answer.toFixed(3) + "%*"]],
        ],
      );
      return {
        prompt: `两处标记在同一功能单位内，原来两份各带一个不同标记，反式个体不恢复。只有互惠重组产生无标记和双标记两类产物，且两类等频。纸面汇总表合计 ${n} 份，${note}，其中无标记 ${w} 份。估计全体产物中的总重组率。填百分号前的数，保留三位小数。`,
        figure: pairs("表内记录与统计口径", [
          ["表内合计", n],
          ["其中无标记", w],
          ["双标记类", omitted ? "未计入" : "已计入"],
          ["互惠两类", "等频"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(3),
        hint: "分子必须包括两个方向的重组型。再看表内合计是否已涵盖两个方向。",
        guide: [
          amount(
            "两类重组型合计应有几份？",
            recombinants,
            "份",
            [1, 3],
            "把无标记类和等频的双标记类相加。",
            `${w} + ${w} = ${recombinants} 份。`,
          ),
          decide(
            "估计全体总数时，表内合计还要加上双标记数吗？",
            ["要", "不用"],
            omitted ? 0 : 1,
            [0, 2],
            "先区分未单独列出和未计入合计。",
            `表内${note}，${omitted ? "需补回" : "不能再加"} ${w} 份。`,
          ),
        ],
        steps: [
          `两份原先各带一个标记。无标记的 ${w} 份与双标记的估计 ${w} 份互为重组型，共 ${recombinants} 份。`,
          `表内合计${note}，全体数为 ${omitted ? n + " + " + w + " = " : ""}${total} 份。扣除重组型，还应有 ${total - recombinants} 份亲本型。`,
          `全体中的重组率为 ${recombinants} ÷ ${total} × 100%，保留三位小数得 ${answer.toFixed(3)}%。反式个体未恢复与出现少数无标记产物可以同时成立。`,
        ],
        stepFigures: [
          tracks("两处标记的四种组合", [
            ["亲本一", ["甲", "无"]],
            ["亲本二", ["无", "乙"]],
            ["互惠一", ["无*", "无*"]],
            ["互惠二", ["甲*", "乙*"]],
          ]),
          table("核对分母", ["表内", "补回", "全体"], [["份数", [n, total - n, total + "*"]]]),
          proof,
        ],
        proof,
        pitfalls: [[(100 * w) / total, "只算无标记一类会漏掉等频的双标记重组型。"]],
      };
    },
  }),
  reason({
    key: "C10-U07/x-missing-order",
    title: "恢复表缺格时还能排出唯一顺序吗",
    intro:
      "把三种中间状态放在一条通往色素的直线上。每行只有一道完全阻断，阻断前的状态不能恢复颜色，阻断后的状态能恢复。沿正确方向读同一行，不能在已恢复之后又出现未恢复。",
    boundary:
      "假设各状态均可利用，三者位置不同，不存在支路或旁路。问号只表示缺记录。只判断三种状态的相对次序，不要求三行的阻断各占不同位置。",
    task: "先把三个可调格都设为未知，逐个补入恢复或未恢复。哪些记录能排除最后一种次序？",
    refs: { slides: [62, 63], zh: [115], en: [338] },
    axes: [
      choose("甲对三", ["未知", "未恢复", "恢复"]),
      choose("乙对二", ["未知", "未恢复", "恢复"], 2),
      choose("丙对一", ["未知", "未恢复", "恢复"]),
    ],
    solve: ([a, b, c]) => {
      const symbols = ["?", "×", "○"];
      const names = ["甲", "乙", "丙"],
        states = ["一", "二", "三"];
      const rows = [
        [2, 1, a],
        [2, b, 1],
        [c, 2, 2],
      ];
      const orders = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      const label = (order: number[]) => order.map((i) => states[i]).join("→");
      const evaluate = (order: number[]) => {
        for (let i = 0; i < rows.length; i++) {
          const yes = order.find((j) => rows[i][j] === 2);
          const no = [...order].reverse().find((j) => rows[i][j] === 1);
          if (yes !== undefined && no !== undefined && order.indexOf(yes) < order.indexOf(no))
            return [names[i], states[yes] + "○在" + states[no] + "×前"];
        }
        return null;
      };
      const possible = orders.filter((order) => evaluate(order) === null);
      const result =
        possible.length === 0
          ? "六种顺序都有矛盾，空格怎样补都不能满足单线模型。"
          : possible.length === 1
            ? `只有 ${label(possible[0])} 相容，状态的相对次序唯一。`
            : `${possible.map(label).join("、")} 都能解释已有记录，顺序尚未唯一确定。`;
      const proof = table(
        "六种顺序的首处冲突",
        ["相容或冲突行", "理由"],
        orders.map((order) => [label(order), evaluate(order) ?? ["相容*", "无冲突"]]),
      );
      const display = rows.map((r) => r.map((v) => symbols[v]).join(""));
      const positions = (r: number[], v: number) => states.filter((_, j) => r[j] === v).join("、") || "无";
      return {
        prompt: `三种状态一、二、三在同一条显色通路上，均可利用。每行只有一道完全阻断，前面的状态未恢复（×），后面的状态恢复（○），问号为未知。按一、二、三的列序，甲为 ${display[0]}，乙为 ${display[1]}，丙为 ${display[2]}。只看已知格，能否唯一排出三种状态从早到晚的顺序？`,
        figure: table(
          "○ 恢复，× 未恢复，? 未知",
          states,
          rows.map((r, i) => [names[i], r.map((v) => symbols[v])]),
        ),
        check: {
          ask: "是否恰有一个相容顺序？",
          options: ["恰有一个", "无解或多解"],
          answer: possible.length === 1 ? 0 : 1,
          why: result,
        },
        steps: [
          "同一行的 × 必须排在 ○ 前。甲行要求二在一前，乙行要求三在一前。因此一必须排在最后，问号先不作判断。",
          `再比较二和三。${a === 2 ? "甲行要求二在三前。" : "甲行没有给两者定序。"}${b === 2 ? "乙行要求三在二前。" : "乙行没有给两者定序。"}${c === 1 ? "丙行却要求一在二和三前，与第一步矛盾。" : "丙行没有要求一排在前面。"}`,
          `逐行检查六种顺序，只要有一行出现 ○ 在 × 前，就排除该顺序。共保留 ${possible.length} 种。${result}`,
        ],
        stepFigures: [
          table(
            "两条已知的先后关系",
            ["较早", "较晚"],
            [
              ["甲", ["二", "一*"]],
              ["乙", ["三", "一*"]],
            ],
          ),
          table(
            "每行所有已知的约束",
            ["须在前的 ×", "须在后的 ○"],
            rows.map((r, i) => [names[i], [positions(r, 1), positions(r, 2)]]),
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
];
