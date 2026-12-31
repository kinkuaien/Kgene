import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, parts, tol } from "./variant-kit.ts";
import { bars, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics12: Topic[] = [
  numeric({
    key: "C12-U01/x-coverage",
    title: "覆盖率给成区间，还能排出总长度的先后吗",
    intro:
      "转座相关注释所占的百分比要乘以各自的图谱全长，才得到可比较的覆盖长度。两个独立区间相减时，要把一方的低端和另一方的高端配在一起。",
    boundary:
      "假定两图使用同一注释口径，各区间包含端点，两图的端点可独立取到。注释可能含残片，覆盖更长不能直接推出拷贝更多或完整拷贝更多。",
    task: "设甲图 1000 Mb，范围 30% 至 40%。把乙图依次调到 1100、1200、1300 Mb，看差值下界何时恰好为零，何时跨过零。",
    metric: "甲减乙的指定界值",
    refs: { slides: [5], zh: [312, 349], en: [412, 413] },
    axes: [
      range("甲图全长", 600, 1400, 100, 800, "Mb"),
      range("乙图全长", 800, 1600, 100, 1200, "Mb"),
      choose("甲覆盖率", ["20% 至 30%", "25% 至 35%", "30% 至 40%"], 2),
      choose("所求端点", ["最小差值", "最大差值"]),
    ],
    formula: "[a,b]-[c,d]=[a-d,b-c]",
    solve: ([a, b, band, max]) => {
      const start = 20 + 5 * band;
      const a0 = (a * start) / 100,
        a1 = (a * (start + 10)) / 100,
        b0 = (b * 22) / 100,
        b1 = b / 4;
      const lo = a0 - b1,
        hi = a1 - b0;
      const answer = max ? hi : lo;
      const target = max ? "最大" : "最小";
      const conclusion =
        lo > 0
          ? "甲的覆盖长度一定更大。"
          : hi < 0
            ? "乙的覆盖长度一定更大。"
            : lo === 0
              ? "甲不短于乙，但可能等长。"
              : hi === 0
                ? "甲不长于乙，但可能等长。"
                : "差值有正有负，无法严格排序。";
      const proof = table(
        "交叉配对求差值界限（Mb）",
        ["甲长度", "乙长度", "甲减乙"],
        [
          ["下界", [a0, b1, max ? lo : lo + "*"]],
          ["上界", [a1, b0, max ? hi + "*" : hi]],
        ],
      );
      return {
        prompt: `两张虚构图谱的转座相关注释口径相同。甲全长 ${a} Mb，覆盖率在 ${start}% 至 ${start + 10}% 之间。乙全长 ${b} Mb，覆盖率在 22% 至 25% 之间。区间含两端，两图的取值互不制约。以甲覆盖长度减去乙覆盖长度，差值${target}为多少 Mb？填整数，负值要带负号。`,
        figure: pairs("各自的全长与覆盖率", [
          ["甲全长", a + " Mb"],
          ["甲覆盖率", `${start}% 至 ${start + 10}%`],
          ["乙全长", b + " Mb"],
          ["乙覆盖率", "22% 至 25%"],
          ["甲减乙", target + "值"],
        ]),
        unit: "Mb",
        answer,
        tolerance: 0,
        hint: "先把两张图各自的比例换算成长度。在甲不动时，乙越长，甲减乙的差值就越小。",
        guide: [
          decide(
            `求${target}差值时，乙应该取哪一端？`,
            ["覆盖率低端", "覆盖率高端"],
            max ? 0 : 1,
            [2, 3, 4],
            "乙是减数。",
            `要使差值${target}，减数取${max ? "较小的 22%" : "较大的 25%"}对应的长度。`,
          ),
        ],
        steps: [
          `甲的两端分别为 ${a} × ${start}% = ${a0} Mb 和 ${a} × ${start + 10}% = ${a1} Mb。`,
          `乙的两端分别为 ${b} × 22% = ${b0} Mb 和 ${b} × 25% = ${b1} Mb。求${target}差值时，甲取${max ? "高" : "低"}端，乙取${max ? "低" : "高"}端。`,
          `所求为 ${max ? a1 : a0} − ${max ? b0 : b1} = ${answer} Mb。全部可能的差值从 ${lo} 到 ${hi} Mb。${conclusion}`,
        ],
        stepFigures: [
          bars("甲图的覆盖长度", "Mb", [
            ["低端", a0],
            ["高端", a1],
          ]),
          table(
            "选取使差值" + target + "的端点",
            ["低端", "高端"],
            [
              ["甲（Mb）", [max ? a0 : a0 + "*", max ? a1 + "*" : a1]],
              ["乙（Mb）", [max ? b0 + "*" : b0, max ? b1 : b1 + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [max ? a1 - b1 : a0 - b0, "两图取了同一侧的端点。差值达到极端时，被减数和减数应取相反方向的端点。"],
        ],
      };
    },
  }),
  reason({
    key: "C12-U02/x-distribution",
    title: "四类逆转座子的分布能说明哪些原因",
    intro:
      "在不少谷类中，带长末端重复的类群占比较高。哺乳动物图谱中也常见大量非 LTR 的长、短散在重复。是否有 LTR 和是否自主是两条分类轴。比较分布后，还要问附带记录究竟涉及哪种解释。",
    boundary:
      "只读虚构汇总表。四类注释互斥，百分数以各自的整张图谱为分母。分布是长期积累的结果，单类证据无法确定唯一原因。截短的 LINE 不会仅因失去自主性就改称 SINE。",
    task: "先合并有 LTR 的两类，再按自主性重新分组。保持主表不变，比较四种附表能支持哪些讨论。",
    refs: { slides: [13, 15, 16], zh: [310, 311, 312], en: [412, 413] },
    axes: [
      choose("待判断的图谱", ["甲", "乙", "丙"]),
      choose("附带记录", ["只有覆盖率", "功能依赖", "沉默差异", "谱系追踪", "保留历史"], 2),
      choose("待讨论原因", ["功能依赖", "宿主沉默", "传递机会", "长期保留"], 1),
    ],
    solve: ([sample, evidence, claim]) => {
      const names = ["甲", "乙", "丙"];
      const data = [
        [32, 8, 4, 1],
        [6, 2, 17, 11],
        [10, 4, 9, 5],
      ];
      const items = [
        "无其他记录",
        "历史注释列有相容功能的依赖关系",
        "另有独立的宿主沉默状态对照",
        "有记录区分体细胞分支和可传递分支",
        "有跨时期的存留与丢失记录",
      ];
      const causes = ["相容功能的依赖关系", "宿主沉默差异", "进入可传递谱系的机会", "长期保留与丢失"];
      const [x, y, z, w] = data[sample];
      const ltr = x + y,
        other = z + w;
      const relation = ltr > other ? "高于" : ltr === other ? "等于" : "低于";
      const relevant = evidence === claim + 1;
      const line =
        evidence === 0
          ? "没有覆盖率以外的证据。"
          : `附表直接涉及${causes[evidence - 1]}，${relevant ? "与所问原因相关，但没有证明因果" : "没有直接回答所问原因"}。`;
      const result = `${names[sample]}图中，有 LTR 的两类合计 ${ltr}%，${relation}非 LTR 的 ${other}%。${line}`;
      const proof = table(
        "用不同口径重排同一行",
        ["依据一", "依据二", "比较结果"],
        [
          ["按结构", [`LTR ${ltr}%`, `非 LTR ${other}%`, relation + "*"]],
          [
            "按自主性",
            [`自主 ${x + z}%`, `非自主 ${y + w}%`, x + z > y + w ? "高于" : x + z === y + w ? "等于" : "低于"],
          ],
          [
            "附表与所问",
            [
              ["无附表", "功能依赖", "沉默差异", "谱系追踪", "保留历史"][evidence],
              ["功能依赖", "沉默差异", "传递机会", "长期保留"][claim],
              relevant ? "相关*" : "证据不足*",
            ],
          ],
        ],
      );
      return {
        prompt: `四类逆转座子按 LTR 自主、LTR 非自主、非 LTR 自主、非 LTR 非自主列出，覆盖不重叠。甲图为 32%、8%、4%、1%，乙图为 6%、2%、17%、11%，丙图为 10%、4%、9%、5%。本次${items[evidence]}。对于${names[sample]}图，能否同时说有 LTR 的两类合计比非 LTR 的两类合计覆盖率更高，且有覆盖率以外的证据直接涉及“${causes[claim]}”？`,
        figure: table(
          "各类占全图的百分比",
          ["LTR 自主", "LTR 非自主", "非 LTR 自主", "非 LTR 非自主"],
          data.map((row, i) => [names[i], row]),
        ),
        check: {
          ask: "分布判断和附表证据这两项都成立吗？",
          options: ["都成立", "未同时成立"],
          answer: ltr > other && relevant ? 0 : 1,
          why: result,
        },
        steps: [
          `按末端特征归并${names[sample]}图。有 LTR 的两类占 ${x}% + ${y}% = ${ltr}%，非 LTR 的两类占 ${z}% + ${w}% = ${other}%，前者${relation}后者。`,
          `改按自主性归并，自主类合计 ${x}% + ${z}% = ${x + z}%，非自主类合计 ${y}% + ${w}% = ${y + w}%。两个方向的合计都应为 ${ltr + other}%。`,
          `所问的是${causes[claim]}。${line}不能把覆盖率差异本身当作某一种机制的证明。`,
        ],
        stepFigures: [
          bars("按有无 LTR 合计", "%", [
            ["有 LTR", ltr],
            ["无 LTR", other],
          ]),
          bars("按自主性合计", "%", [
            ["自主", x + z],
            ["非自主", y + w],
          ]),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  reason({
    key: "C12-U02/x-maternal",
    title: "组织差异能解释正反交的方向差吗",
    intro:
      "同一转录本在不同组织中的加工可以不同，这能解释两种组织为何出现不同产物。若两组的组织差别相同，正反交方向的差异还需要另一条线索，例如来自卵的沉默信息。",
    boundary:
      "只看既有的虚构汇总记录。假设两组核内标记可比，母源相关小 RNA 较少的一组预期沉默较弱。方向相符只支持关联，不能据此认定印记或排除其他母源因素。",
    task: "先让甲乙两组的生殖系表现相同，再读两组表现不同的记录。比较有、无母源信息时能下什么结论。",
    refs: { slides: [12], zh: [309, 310, 319], guide: [224, 226, 227] },
    axes: [
      choose("生殖系异常记录", ["仅甲组", "仅乙组", "两组都有", "两组都无"]),
      choose("卵中相关小 RNA", ["甲较少", "乙较少", "两组相近", "未知"]),
    ],
    solve: ([record, maternal]) => {
      const names = ["甲", "乙"];
      const signs = [record === 0 || record === 2, record === 1 || record === 2];
      const levels = [
        ["少", "多"],
        ["多", "少"],
        ["相近", "相近"],
        ["?", "?"],
      ][maternal];
      const note = ["甲较少", "乙较少", "两组相近", "未记录"][maternal];
      const abnormal = ["仅甲组异常", "仅乙组异常", "两组均异常", "两组均未见异常"][record];
      const supports = record < 2 && record === maternal;
      const prediction = maternal < 2 ? names[maternal] + "组沉默较弱" : maternal === 2 ? "无明确方向" : "未定";
      const result =
        record >= 2
          ? "两组没有表现出方向差，不能用这组记录支持方向性解释。"
          : maternal === 3
            ? "两组确有方向差，但缺少母源读数，假说尚无法核对。"
            : maternal === 2
              ? "母源读数相近，不能用读数高低解释已有的方向差。"
              : supports
                ? "异常只见于母源读数较少的一组，符合题设的方向性预期。"
                : "异常只见于母源读数较多的一组，与题设预期方向相反。";
      const proof = table(
        "区分组织内和组间证据",
        ["甲组", "乙组", "能否区分两组"],
        [
          ["体细胞", ["短型", "短型", "不能"]],
          ["生殖系产物", ["长型", "长型", "不能"]],
          ["生殖系表现", [signs[0] ? "异常" : "常规", signs[1] ? "异常" : "常规", record < 2 ? "能*" : "不能"]],
          ["母源读数", [...levels, maternal < 2 ? "能*" : maternal === 2 ? "不能" : "未定"]],
        ],
      );
      return {
        prompt: `两组正反交后代的核内相关标记相近。两组体细胞均见短型产物、表现常规，生殖系均见长型产物，生殖系表现为${abnormal}。卵中相关小 RNA 的记录为${note}。若母源读数较少的一组沉默较弱且更易见异常，这些记录是否既有方向差，又与该预期同向？`,
        figure: table(
          "两组已有的观察",
          ["体细胞", "生殖系", "生殖系表现", "母源读数"],
          names.map((name, i) => [name, ["短型", "长型", signs[i] ? "异常" : "常规", levels[i]]]),
        ),
        check: {
          ask: "是否观察到了符合母源假说的方向差？",
          options: ["观察到了", "证据不足或方向不符"],
          answer: supports ? 0 : 1,
          why: result,
        },
        steps: [
          "在每组内比较，体细胞为短型，生殖系为长型。这与组织特异加工相容，但两组加工记录相同，不能靠这条差别解释组间差异。",
          `只在同一种组织里横向比较。生殖系${abnormal}，${record < 2 ? "存在方向差。" : "看不出方向差。"}`,
          `母源读数为${note}，按题设得到的预期是${prediction}。${result}`,
        ],
        stepFigures: [
          tracks("两组共有的组织差异", [
            ["组织", ["体细胞", "生殖系"]],
            ["甲", ["短型", "长型*"]],
            ["乙", ["短型", "长型*"]],
          ]),
          table(
            "只比较生殖系",
            ["产物", "表现"],
            names.map((name, i) => [name, ["长型", signs[i] ? "异常*" : "常规"]]),
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C12-U03/x-nested-marks",
    title: "怎样从两层标记读出整臂方向",
    intro:
      "一条插入序列自身两端可以是反向重复。复合结构中，两侧各有一条这样的臂，整臂之间既可能同向也可能反向。只认出一对短的反向边界，还不足以确认两条完整的臂。",
    boundary:
      "只读图中已有的层级标注。这里把复合结构的两臂和仅有整体短边界的复杂结构分开。缺一侧记录时保留未知，不从箭头推断功能或历史次数。",
    task: "对照两张都有双臂的记录。先看臂内的小箭头，再读圆和方的先后，判断哪一层随记录改变。",
    refs: { slides: [19, 22, 24, 25], zh: [305, 306] },
    axes: [
      choose("注释图", ["甲图", "乙图", "丙图", "丁图"]),
      choose("待核对说法", ["两条完整臂", "两臂方向相反"]),
    ],
    solve: ([sample, claim]) => {
      const complete = sample < 2;
      const missing = sample === 3;
      const orientation = ["同向", "反向", "不适用", "未知"][sample];
      const request = claim ? "有两条完整臂且整臂方向相反" : "两侧各有一条完整臂";
      const evidence = [
        "左侧和右侧均为圆后接方",
        "左侧圆后接方，右侧方后接圆",
        "两侧各只有一个短端，不见圆方标记",
        "左侧圆后接方，右侧未记录",
      ][sample];
      const supported = complete && (!claim || sample === 1);
      const upper = [
        ["● □", "中区", "● □"],
        ["● □", "中区", "□ ●"],
        ["·", "中区", "·"],
        ["● □", "中区", "?"],
      ][sample];
      const lower = [
        ["→ ←", "·", "→ ←"],
        ["→ ←", "·", "→ ←"],
        ["→", "·", "←"],
        ["→ ←", "·", "?"],
      ][sample];
      const result = complete
        ? `两侧都是完整臂，整臂${orientation}。臂内的两个短端仍然反向。`
        : missing
          ? "右侧未记录，不能确认双臂，也不能断言右臂不存在。"
          : "图中只有整体的一对短端，没有复合结构要求的两条完整臂。";
      const proof = table(
        "分别核对两层注释",
        ["双臂", "整臂方向", "所问有依据"],
        [["判读", [complete ? "有" : missing ? "未知" : "无", orientation, supported ? "是*" : "否*"]]],
      );
      return {
        prompt: `一张课堂图用一对圆方标记代表一条完整臂。圆在前与方在前表示两个相反方向。小箭头仅表示短端，每条完整臂的两个短端反向，整体短端不能算作完整臂。本图记录为${evidence}。是否有充分依据断定“${request}”？`,
        figure: tracks("圆方标记与短端分层读", [
          ["整臂", upper],
          ["短端", lower],
        ]),
        check: { ask: `能否确认${request}？`, options: ["能", "不能"], answer: supported ? 0 : 1, why: result },
        steps: [
          `先看短端。${sample === 2 ? "细箭头分处整个区段的两端，不能把每一端当成一条臂。" : missing ? "左臂内有一对反向短端，右侧未知。" : "每条臂各有一对反向短端，这一层没有给出两条臂的相对方向。"}`,
          `再看整臂标注。${evidence}，${complete ? "可确认双臂，二者" + orientation : "无法从图中读出两条臂的相对方向"}。`,
          `核对的说法是“${request}”。${result}`,
        ],
        stepFigures: [
          tracks("只读细箭头", [["短端", lower]]),
          tracks("只读圆方标记", [["整臂", upper]]),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  reason({
    key: "C12-U03/x-polarity",
    title: "下游读数也变低，就有两次独立事件吗",
    intro:
      "在同一个连续转录单位中，局部改变可以连带影响下游本身完整的部分，表现为极性效应。判断这种解释是否合适，要先确认方向和共同转录的范围，再比较下游的记录。",
    boundary:
      "这里只判断给定证据是否符合下游连带降低的模式。读数下降的项目数不能代替独立事件数，结构记录完整也不能排除其他调节因素。",
    task: "读甲、乙、丙三个位置的汇总表。只改变丙的读数或共转录范围，比较何时证据够用、何时仍缺一项。",
    refs: { guide: [210] },
    axes: [
      choose("共转录记录", ["甲乙丙同一单位", "丙为独立单位", "范围未知"]),
      choose("丙的相对读数", ["100%", "30%", "未记录"], 1),
      choose("丙自身结构", ["完整", "未知"]),
    ],
    solve: ([unit, level, structure]) => {
      const scope = ["甲乙丙共转录", "甲乙共转录，丙独立", "甲乙共转录，丙是否同属该单位未记录"][unit];
      const reading = ["100%", "30%", "未知"][level];
      const intact = structure ? "未知" : "完整";
      const supports = unit === 0 && level === 1 && structure === 0;
      const result =
        unit === 1
          ? "丙另属一个转录单位，不符合题设的同单位连带效应。"
          : level === 0
            ? "丙与参照一样高，没有观察到下游下降。"
            : unit === 2
              ? "还不知道乙、丙是否共转录，不能把物理先后直接当作转录上的上下游。"
              : level === 2
                ? "缺少丙的读数，不能判断有无下游下降。"
                : structure
                  ? "丙读数较低，但其自身结构未知，尚未满足完整性这一前提。"
                  : "丙自身完整，且与乙共转录并位于下游。丙的降低符合极性效应，不能据此断定有两次独立改变。";
      const proof = table(
        "连带降低的三项依据",
        ["题给记录", "符合条件"],
        [
          ["乙丙共转录", [["同一单位", "分属两组", "未知"][unit], ["是", "否", "未定"][unit]]],
          ["丙自身完整", [intact, structure ? "未定" : "是"]],
          ["丙读数下降", [reading, ["否", "是", "未定"][level]]],
        ],
      );
      return {
        prompt: `纸面图从左到右为甲、乙、丙，转录方向向右。已知乙有一处局部变化，甲、乙两项的功能读数分别为各自参照的 100%、0%，丙的读数为 ${reading}，自身结构记录为${intact}。${scope}。判断标准是丙与乙共转录、丙自身完整且读数下降。这三项是否齐全，足以说与极性效应相容？`,
        figure: table(
          "三段相对各自参照的记录",
          ["甲", "乙", "丙"],
          [
            ["功能读数", ["100%", "0%", reading]],
            ["局部结构", ["完整", "有改变", intact]],
            ["转录单位", ["一", "一", ["一", "二", "?"][unit]]],
          ],
        ),
        check: {
          ask: "是否已具备三项相容证据？",
          options: ["齐全", "不齐全"],
          answer: supports ? 0 : 1,
          why: result,
        },
        steps: [
          `按转录方向，甲在乙前，丙在乙后。${scope}。只有同一转录单位才符合这里讨论的连带影响。`,
          `乙的读数为零，丙的读数为 ${reading}。${level === 1 ? "丙比参照少 70 个百分点。" : level === 0 ? "丙没有下降。" : "问号不能当作零。"}丙自身结构记录为${intact}。`,
          `${result}仅凭这张表无法清点独立改变的次数。`,
        ],
        stepFigures: [
          tracks("从甲向丙读转录范围", [
            ["位置", ["甲", "乙*", "丙"]],
            ["单位", ["一", "一", ["一", "二", "?"][unit]]],
          ]),
          table(
            "丙的两项独立记录",
            ["参照", "当前"],
            [
              ["读数", ["100%", reading]],
              ["结构", ["完整", intact]],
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
    key: "C12-U03/x-double-total",
    title: "由分子总数和拷贝总数还原三种状态",
    intro:
      "共整合体的示意图中，分子数和标记份数记的是两件事。相连状态只有一个分子，却已有两份标记。分开后仍是两份标记，分子数则回到两个。",
    boundary:
      "只按三种已知状态核对纸面合计，每组最初有两个分子和一份标记，至多经历一次变化，无其他增减。仍相连的组数不能超过已经多出一份标记的组数，否则汇总不自洽。",
    task: "固定组数和拷贝合计，改变分子总数。比较哪些状态之间会重新分配，哪一组的数量始终不变。",
    metric: "已分开的组数",
    refs: { slides: [26, 27], guide: [216] },
    axes: [
      range("独立组数", 11, 13, 1, 12, "组"),
      range("分子合计", 19, 22, 1, 21, "个"),
      range("标记合计", 20, 22, 1, 20, "份"),
    ],
    formula: "D=(C-n)-(2n-M)",
    solve: ([n, m, c]) => {
      const changed = c - n,
        joined = 2 * n - m;
      const untouched = n - changed,
        answer = changed - joined;
      const proof = table(
        "把三种状态放回汇总表",
        ["组数", "分子数", "标记份数"],
        [
          ["初态", [untouched, 2 * untouched, untouched]],
          ["仍相连", [joined, joined, 2 * joined]],
          ["已分开", [answer + "*", 2 * answer, 2 * answer]],
          ["合计", [n, m, c]],
        ],
      );
      return {
        prompt: `一张共整合体课堂统计表有 ${n} 组。每组只有三种可能，初态为两个分子、一份标记，仍相连为一个分子、两份标记，已分开为两个分子、两份标记。表内共有 ${m} 个分子和 ${c} 份标记，无其他增减。处于已分开状态的有几组？填整数。`,
        figure: pairs("每组的分子数／标记份数", [
          ["初态", "2／1"],
          ["仍相连", "1／2"],
          ["已分开", "2／2"],
          ["总组数", n],
          ["分子合计", m],
          ["标记合计", c],
        ]),
        unit: "组",
        answer,
        tolerance: 0,
        hint: "从每组至少一份标记算出有两份的组数，再找出其中只有一个分子的组数。",
        guide: [
          decide(
            "只看标记总数，哪两种状态无法区分？",
            ["初态和已分开", "仍相连和已分开"],
            1,
            [0, 1, 2, 5],
            "比较每种状态的第二个数。",
            "仍相连和已分开都各有两份标记。",
          ),
          amount(
            "若所有组都各有两个分子，一共应有几个分子？",
            2 * n,
            "个",
            [0, 2, 3],
            "先算没有相连组时的分子总量。",
            `2 × ${n} = ${2 * n} 个。`,
          ),
        ],
        steps: [
          `每组先计一份标记，余下 ${c} − ${n} = ${changed} 份。每多一份对应一个双标记组，故初态有 ${n} − ${changed} = ${untouched} 组。`,
          `每组按两个分子算应有 ${2 * n} 个，实际少了 ${2 * n} − ${m} = ${joined} 个。每个仍相连的组少一个分子，所以有 ${joined} 组仍相连。`,
          `双标记组中扣掉仍相连的部分，已分开 ${changed} − ${joined} = ${answer} 组。三类的组数相加为 ${untouched} + ${joined} + ${answer} = ${n}，分子与标记合计也分别还原为 ${m} 个和 ${c} 份。`,
        ],
        stepFigures: [
          parts("先按标记份数分组", "组", [
            ["一份", untouched],
            ["两份", changed],
          ]),
          table("相连造成的分子数差", ["全按两个", "实际", "少了"], [["分子数", [2 * n, m, joined + "*"]]]),
          proof,
        ],
        proof,
        pitfalls: [
          joined
            ? [changed, "有两份标记的组还包括仍相连的部分。"]
            : [0, "当前没有仍相连的组，要把所有双标记组都计入已分开状态。"],
        ],
      };
    },
  }),
  reason({
    key: "C12-U03/x-history",
    title: "两支很相似，能看出特征变化的方向吗",
    intro:
      "现存两支共享许多特征，可以提示它们有亲缘关系。若一支还多一个特征，它可能后来获得，也可能是另一支后来丢失。把外群放回有根树，才能比较这两种解释需要的最少变化数。",
    boundary:
      "只比较一个抽象特征，有和无两种状态，获得与丢失各计一步。系统树已给定。简约性提供相对支持，不能排除重复变化，也不能推出一类元件的统一起源。",
    task: "先遮住外群记录，再分别读外群有、无该特征的两张表。对调甲乙的状态，观察哪一支发生变化。",
    refs: { slides: [31], guide: [217, 218] },
    axes: [
      choose("姐妹支记录", ["甲有乙无", "甲无乙有"]),
      choose("外群状态", ["未知", "无", "有"]),
      choose("待比较解释", ["后来获得", "后来丢失"]),
    ],
    solve: ([tips, outgroup, claim]) => {
      const present = tips ? "乙" : "甲",
        absent = tips ? "甲" : "乙";
      const out = ["未知", "无", "有"][outgroup];
      const gain = 1 + Number(outgroup === 2),
        loss = 1 + Number(outgroup === 1);
      const favored = claim ? loss < gain : gain < loss;
      const result =
        gain === loss
          ? "两种解释各只需一步，现有记录不足以判定方向。"
          : gain < loss
            ? `${present}支后来获得只需一步，比${absent}支后来丢失更简约。`
            : `${absent}支后来丢失只需一步，比${present}支后来获得更简约。`;
      const proof = table(
        "同一棵树上的最少变化数",
        ["姐妹祖先", "支内", "外群侧补计", "总步数"],
        [
          [present + "支获得", ["无", 1, gain - 1, gain < loss ? gain + "*" : gain]],
          [absent + "支丢失", ["有", 1, loss - 1, loss < gain ? loss + "*" : loss]],
        ],
      );
      const question = claim ? absent + "支后来丢失" : present + "支后来获得";
      return {
        prompt: `有根树先分出外群，再分成甲乙两个姐妹支。一个特征在${present}支有，在${absent}支无，外群状态为${out}。祖先状态未知，获得和丢失各计一步，未知记录不强加变化。比较姐妹祖先无该特征和有该特征两种解释，是否“${question}”所需的最少变化严格更少？`,
        figure: tree("外群先分出，甲乙为姐妹支", "根状态未知", [
          ["外群", "先分出", out],
          ["姐妹支", "甲乙共同祖先", tips ? "甲无、乙有" : "甲有、乙无"],
        ]),
        check: {
          ask: `“${question}”是否严格更简约？`,
          options: ["是", "否"],
          answer: favored ? 0 : 1,
          why: result,
        },
        steps: [
          `若姐妹祖先无此特征，只需在${present}支获得一次。若祖先有此特征，只需在${absent}支丢失一次。只看这两支时两者各需一步。`,
          `外群状态为${out}。${outgroup ? "若它与姐妹祖先的假定状态不同，连接这两者的路径上至少再有一步变化。" : "外群未知，两种假定都可让外群与姐妹祖先一致。"}`,
          `获得解释至少需 1 + ${gain - 1} = ${gain} 步，丢失解释至少需 1 + ${loss - 1} = ${loss} 步。${result}`,
        ],
        stepFigures: [
          table(
            "只在姐妹支内比较",
            ["假定祖先无", "假定祖先有"],
            [
              [present, ["获得", "不变"]],
              [absent, ["不变", "丢失"]],
            ],
          ),
          table(
            "加上通往外群的路径",
            ["外群", "补计步数"],
            [
              ["祖先无", [out, gain - 1]],
              ["祖先有", [out, loss - 1]],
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
    key: "C12-U04/x-kernel-evidence",
    title: "无色底褐斑和褐底紫斑来自同一种变化吗",
    intro:
      "玉米糊粉层有两份母源和一份父源信息。显性抑制标记存在时底色无色。没有抑制时，紫色功能有效则呈紫色，否则呈褐色。相邻标记能帮助区分整段丢失和原有功能恢复。",
    boundary:
      "这是两种历史解释的简化对照，只判断能否解释已有记录。相容不等于证实，两种解释也不穷尽所有情形。斑的大小不能单独说明是哪种变化。",
    task: "对照甲、丁、戊图。三张图的底色和斑色相同，相邻标记如何影响对整段丢失的判断？",
    refs: { slides: [36, 37], zh: [307, 308], guide: [217] },
    axes: [
      choose("籽粒记录", ["甲图", "乙图", "丙图", "丁图", "戊图"]),
      choose("待核对假说", ["父源整段丢失", "仅紫色功能恢复"]),
    ],
    solve: ([sample, model]) => {
      const inhibitor = sample !== 1;
      const active = sample !== 1;
      const base = inhibitor ? "无色" : "褐色";
      const patch = ["褐色", "紫色", "紫色", "褐色", "褐色"][sample];
      const nearby = ["丢失", "保留", "保留", "未知", "保留"][sample];
      const hypothesis = model
        ? "仅原来受阻的紫色功能恢复，其余不变"
        : "仅父源整段丢失，段内抑制、紫色功能和相邻标记一并消失";
      const possible = !model || !active;
      const predicted = model ? (inhibitor ? "无色" : "紫色") : "褐色";
      const predictedMarker = model ? "保留" : "丢失";
      const consistent = possible && predicted === patch && (nearby === "未知" || nearby === predictedMarker);
      const result = !possible
        ? "原来的紫色功能已经有效，底色无色源于抑制，不能归因于紫色功能恢复。"
        : predicted !== patch
          ? `该假说预期${predicted}斑，与实际的${patch}斑不符。`
          : nearby === "未知"
            ? "斑色与整段丢失相符，但没有相邻标记记录，仍缺独立佐证。"
            : consistent
              ? `斑色和相邻标记均相符，支持${model ? "原有紫色功能恢复" : "父源整段丢失"}这一解释。`
              : "颜色可以相符，但相邻标记记录与假说矛盾。";
      const proof = table(
        "逐项核对父源记录",
        ["起初", "假说预期", "斑内记录"],
        [
          ["颜色", [base, possible ? predicted : "前提不符", patch + "*"]],
          ["相邻标记", ["保留", predictedMarker, nearby + "*"]],
          ["假说相容", ["—", "—", consistent ? "是*" : "否*"]],
        ],
      );
      return {
        prompt: `某籽粒糊粉层两份母源都不提供抑制和紫色功能。父源有相邻标记，${inhibitor ? "有显性抑制且紫色功能有效" : "无抑制但紫色功能受阻"}。有抑制时无色，无抑制时有紫色功能则紫，否则褐。记录显示${base}底出现${patch}斑，斑中父源相邻标记${nearby}。假说为“${hypothesis}”。它与全部已知记录相容吗？`,
        figure: table(
          "底色与斑内的来源记录",
          ["抑制", "紫色功能", "相邻标记"],
          [
            ["母一", ["无", "无", "—"]],
            ["母二", ["无", "无", "—"]],
            ["父源", [inhibitor ? "有" : "无", active ? "有效" : "受阻", "保留"]],
            [patch + "斑", ["?", "?", nearby]],
          ],
        ),
        check: {
          ask: "这一个假说能解释所有已知记录吗？",
          options: ["相容", "不相容"],
          answer: consistent ? 0 : 1,
          why: result,
        },
        steps: [
          `两份母源都不供抑制或紫色功能。父源${inhibitor ? "有一份显性抑制，即使紫色功能有效也不显色" : "没有抑制，唯一可能提供紫色的功能又受阻"}，所以底色为${base}。`,
          model
            ? active
              ? "父源紫色功能原本就有效，谈不上恢复。若抑制仍在，颜色仍应为无色。"
              : "仅恢复紫色功能时，没有抑制，预期呈紫色且相邻标记保留。"
            : "若整段丢失，就不再有抑制，也没有紫色功能，预期呈褐色且相邻标记丢失。",
          `实际为${patch}斑，相邻标记${nearby}。${result}`,
        ],
        stepFigures: [
          tree("底色先由抑制决定", "三份来源", [
            ["母源两份", "无抑制", "不供紫色"],
            ["父源一份", inhibitor ? "有抑制" : "无抑制", active ? "功能有效" : "功能受阻"],
          ]),
          table(
            "只读假说的预测",
            ["预期颜色", "相邻标记"],
            [["斑内", [possible ? predicted : "前提不符", predictedMarker]]],
          ),
          proof,
        ],
        result,
        proof,
      };
    },
  }),
  numeric({
    key: "C12-U04/x-visible-spots",
    title: "从标记组合到肉眼可见的斑粒",
    intro:
      "一粒籽粒先要具备题给的标记组合，其中一部分出现颜色功能恢复，恢复粒中又只有一部分能看清色斑。每一步的分母都在缩小。统计的是有斑籽粒，同一粒有多块斑也只计一次。",
    boundary:
      "只读虚构群体的汇总比例，不能据此推断真实事件率。只有明确独立时才把两种标记的边际概率相乘。直接给出联合比例时就用联合比例。",
    task: "对照两种标记各占一半但联合比例不同的统计表。先看具备组合的粒数，再看最终可辨的粒数。",
    refs: { slides: [36, 37], zh: [307, 308, 312], guide: [217] },
    metric: "可辨斑粒的期望数",
    axes: [
      range("总粒数", 800, 4000, 800, 800, "粒"),
      choose("标记记录", ["各半且独立", "联合占 40%", "联合占 10%"]),
      range("组合内恢复", 10, 90, 10, 40, "%"),
      range("恢复粒中可辨", 25, 100, 25, 75, "%"),
    ],
    formula: "E=N\\,P(A\\cap B)\\,P(R\\mid A\\cap B)\\,P(V\\mid R)",
    solve: ([n, profile, recovery, visible]) => {
      const joint = [25, 40, 10][profile];
      const condition = profile ? `两者兼有的占全体 ${joint}%` : "两标记相互独立";
      const eligible = (n * joint) / 100;
      const restored = (eligible * recovery) / 100;
      const answer = (restored * visible) / 100;
      const proof = table(
        "每一行换一个分母",
        ["分母（粒）", "条件比例", "期望（粒）"],
        [
          ["兼有标记", [n, joint + "%", eligible]],
          ["功能恢复", [eligible, recovery + "%", restored]],
          ["可辨有斑", [restored, visible + "%", answer + "*"]],
        ],
      );
      return {
        prompt: `一份虚构的 ${n} 粒籽粒汇总表中，甲、乙标记各占一半，${condition}。只有兼有两标记者才可能出现颜色功能恢复，其中 ${recovery}% 至少有一处恢复。恢复粒中 ${visible}% 的籽粒可辨认出色斑。每粒至多计一次，预计共有多少粒可辨有斑？填整数。`,
        figure: pairs("全体和逐层的条件比例", [
          ["总粒数", n],
          ["甲、乙各占", "1/2"],
          ["两者关系", profile ? `联合 ${joint}%` : "相互独立"],
          ["组合内恢复", recovery + "%"],
          ["恢复粒可辨", visible + "%"],
        ]),
        unit: "粒",
        answer,
        tolerance: 0,
        hint: "先求兼有两标记的粒数。恢复率只对这一组有效，可辨率又只针对恢复粒。",
        guide: [
          decide(
            "兼有两标记的概率该怎样取？",
            ["把两个一半相乘", "直接取联合比例"],
            profile ? 1 : 0,
            [1, 2],
            "有边际比例还要看独立性或联合记录。",
            profile ? `表中已给联合比例 ${joint}%，不能再乘两个一半。` : "独立时可乘，1/2 × 1/2 = 1/4。",
          ),
          amount(
            "兼有两标记的预计有多少粒？",
            eligible,
            "粒",
            [0, 1, 2],
            "用总粒数乘上联合概率。",
            `${n} × ${joint}% = ${eligible} 粒。`,
          ),
        ],
        steps: [
          `${profile ? "联合比例已给出，为 " + joint + "%。" : "相互独立，联合概率为 1/2 × 1/2 = 25%。"}兼有标记者预计 ${n} × ${joint}% = ${eligible} 粒。`,
          `在这 ${eligible} 粒中，预计至少有一处恢复的有 ${eligible} × ${recovery}% = ${restored} 粒，未恢复的有 ${eligible - restored} 粒。`,
          `只在恢复粒中取可辨部分，${restored} × ${visible}% = ${answer} 粒。另有 ${restored - answer} 粒虽恢复却看不清，不能由未见斑断定缺少标记。`,
        ],
        stepFigures: [
          parts("全体中先按标记组合划分", "粒", [
            ["两者兼有", eligible],
            ["未同时具备", n - eligible],
          ]),
          tree("只读兼有标记的籽粒", eligible + " 粒", [
            ["有恢复", recovery + "%", restored + " 粒"],
            ["未恢复", 100 - recovery + "%", eligible - restored + " 粒"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [
            (n * recovery * visible) / 10000,
            "恢复率的分母是有两种标记的籽粒。直接从总粒数起算会漏掉第一层条件。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C12-U04/x-residual",
    title: "眼色恢复后，原位长度也恢复了吗",
    intro:
      "杏色眼的历史图把原位结构、成熟转录本和眼色并列。回复图中仍有一段长末端重复留在内含区。只要这一段不在成熟产物里，正常长度的转录本就可以重新出现。",
    boundary:
      "格数只表示虚构纸图的长度。图中左右两段重复等长，除标明的区段外没有其他长度差异。外观恢复或成熟产物等长，都不能证明原位结构完全相同。",
    task: "保持异常图的总长度不变，比较中段所占格数不同的记录。留意回复图的内含区和成熟产物是否同向变化。",
    metric: "回复图内含区的长度",
    refs: { slides: [43], zh: [311, 312], en: [340, 341] },
    axes: [
      range("起始内含区", 600, 1000, 100, 900, "格"),
      range("异常图比起始图多", 400, 600, 50, 500, "格"),
      range("额外部分的中段", 220, 360, 20, 360, "格"),
    ],
    formula: "L_{\\mathrm{rev}}=L_0+\\frac{(L_1-L_0)-C}{2}",
    solve: ([initial, extra, center]) => {
      const abnormal = initial + extra;
      const end = (extra - center) / 2;
      const answer = initial + end;
      const proof = table(
        "内含区和成熟产物分行读",
        ["起始图", "异常图", "回复图"],
        [
          ["额外格数", [0, extra, end]],
          ["内含区总格数", [initial, abnormal, answer + "*"]],
          ["正常长产物", ["常见", "减少", "再现"]],
          ["眼色", ["原色", "杏色", "原色"]],
        ],
      );
      return {
        prompt: `三张眼色记录的纸面图中，起始图的内含区共 ${initial} 格，杏色图共 ${abnormal} 格。多出的部分由等长的左右两段重复和中间 ${center} 格组成。眼色回复图只比起始图多留一段重复，其他部分等长。正常长度的成熟产物重新出现，且不含这段内含区。回复图的内含区共多少格？填整数。`,
        figure: pairs("三张原位记录的已知量", [
          ["起始内含区", initial + " 格"],
          ["杏色内含区", abnormal + " 格"],
          ["多出部分的中段", center + " 格"],
          ["左右段", "等长"],
          ["回复图", "留一端"],
        ]),
        unit: "格",
        answer,
        tolerance: 0,
        hint: "先用两幅已知图的内含区相减。扣去中间部分后，余数还包含两段等长重复。",
        guide: [
          amount(
            "杏色图比起始图多几格？",
            extra,
            "格",
            [0, 1],
            "只比较同一层次的内含区总长。",
            `${abnormal} − ${initial} = ${extra} 格。`,
          ),
          amount(
            "一段末端重复有几格？",
            end,
            "格",
            [0, 1, 2, 3],
            "多出的部分扣掉中段，再平分。",
            `(${extra} − ${center}) ÷ 2 = ${end} 格。`,
          ),
        ],
        steps: [
          `杏色图比起始图多 ${abnormal} − ${initial} = ${extra} 格。这是两端重复和中段合起来的长度。`,
          `两端合计 ${extra} − ${center} = ${2 * end} 格，两段等长，所以每段占 ${2 * end} ÷ 2 = ${end} 格。`,
          `回复图还留一段，内含区总长为 ${initial} + ${end} = ${answer} 格。这 ${end} 格位于成熟产物不包含的区域，不能再加到成熟长度上。`,
        ],
        stepFigures: [
          bars("两幅图的内含区总长", "格", [
            ["起始", initial],
            ["杏色", abnormal],
          ]),
          parts("把额外长度分成三部分", "格", [
            ["左段", end],
            ["中段", center],
            ["右段", end],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [initial, "眼色回复不等于原位长度完全恢复，记录明确还留一段。"],
          [initial + 2 * end, "这是把左右两端都保留的长度，回复图只剩一端。"],
        ],
      };
    },
  }),
  reason({
    key: "C12-U05/x-block-origin",
    title: "新连接出现在原位图、异位副本还是成熟产物中",
    intro:
      "宿主区段一起重排时，未进入成熟产物的间隔与邻近标记也可能随行。加工后形成的副本则可能保留成熟产物的连接次序。只在成熟产物中看到新连接，还应考虑加工差异。",
    boundary:
      "用方块表示既有记录。只比较题列的几种解释，不把一种图样当成唯一历史。没有间隔不能证明副本没有功能，读数改变也不能直接指认特定调控机制。",
    task: "先看相邻标记和间隔是否一同出现，再把成熟产物的新连接与 DNA 层对照。若 DNA 记录缺失，还能把变化定位在哪一层？",
    refs: { slides: [47, 48, 49, 50], zh: [312, 346, 347], guide: [194, 214] },
    axes: [
      choose("观察表", ["甲表", "乙表", "丙表", "丁表", "戊表"]),
      choose("待核对解释", ["区段随行", "加工后副本", "仅加工差异", "新生量变化"]),
    ],
    solve: ([sample, claim]) => {
      const source = ["旁", "甲", "隔", "乙", "隔", "丙"];
      const mature = ["甲", "乙", "丙"];
      const dna = [source.join(""), mature.join(""), "未见新连接", "未见新连接", "未记录"][sample];
      const product = sample === 2 || sample === 4 ? ["甲", "丙"] : mature;
      const material = [
        "新位置有旁甲隔乙隔丙",
        "新位置只有相连的甲乙丙，未见旁和隔",
        "全图未见 DNA 新连接",
        "全图未见 DNA 新连接",
        "没有 DNA 记录",
      ][sample];
      const nascent = ["未报", "未报", "不变", "增加", "未报"][sample];
      const options = [
        "带着邻近标记的宿主区段随行",
        "新位置更像加工后的副本",
        "本次新连接仅见于成熟产物，支持加工差异",
        "结构次序未见改变，变化体现在新生量",
      ];
      const evidence = [
        "旁标和两个间隔都出现在新位置，支持较大宿主区段随行。",
        "新位置按成熟次序连接，并未保留旁标和间隔，支持加工后副本的解释。",
        "DNA 没有新连接，甲丙相邻只见于成熟产物，更符合加工差异。",
        "已知结构和成熟次序不变，只有新生量增加，支持表达量发生变化。",
        "成熟产物出现甲丙连接，DNA 层却无记录，不能断定变化只发生在加工层。",
      ][sample];
      const fits = sample === claim;
      const proof = table(
        "把三层证据放回同一张表",
        ["异位 DNA", "成熟次序", "新生量"],
        [
          ["参照", ["无副本", "甲乙丙", "基准"]],
          [
            "观察",
            [["带旁、隔", "只见甲乙丙", "无新连接", "无新连接", "未知"][sample], product.join(""), nascent],
          ],
          ["所问有依据", [fits ? "是*" : "不足*", "—", "—"]],
        ],
      );
      return {
        prompt: `参照 DNA 的纸面顺序为旁甲隔乙隔丙，旁为未转录的邻标，隔为成熟产物不含的间隔，成熟次序为甲乙丙。观察表中${material}，成熟次序为${product.join("")}，新生转录量${nascent}。仅据表中直接证据，是否支持“${options[claim]}”？未报不能当作不变。`,
        figure: table(
          "分别核对两层记录",
          ["观察到的区块或结论"],
          [
            ["参照 DNA", [source.join("")]],
            ["参照成熟", [mature.join("")]],
            ["异位记录", [dna]],
            ["本次成熟", [product.join("")]],
          ],
        ),
        check: {
          ask: `记录是否直接支持“${options[claim]}”？`,
          options: ["支持", "依据不足"],
          answer: fits ? 0 : 1,
          why: evidence,
        },
        steps: [
          `先核对 DNA 层。${material}。${sample === 4 ? "未记录不能等同于已知没有。" : "旁标和间隔是区分整段记录与成熟式连接的线索。"}`,
          `再核对成熟层。${product.length === 2 ? "本次甲丙相邻，参照的乙没有出现在两者之间。" : "本次甲乙丙的顺序与参照相同。"}新生转录量${nascent}。`,
          `${evidence}所以对“${options[claim]}”的判断是${fits ? "有直接依据" : "依据不足"}。`,
        ],
        stepFigures: [
          table(
            "先核对旁标和间隔",
            ["区块或结论", "同带旁、隔"],
            [
              ["参照", [source.join(""), "有"]],
              ["异位", [dna, ["有", "无", "未见", "未见", "未记录"][sample] + "*"]],
            ],
          ),
          tracks("再读成熟层的次序", [
            ["参照", ["甲", "乙*", "丙"]],
            ["本次", product.length === 2 ? ["甲", "—", "丙"] : product],
          ]),
          proof,
        ],
        result: evidence,
        proof,
      };
    },
  }),
  numeric({
    key: "C12-U05/x-zero-recombinants",
    title: "没见重组，能排除紧密连锁吗",
    intro:
      "一个插入标记在样本中始终与某性状同现，既可能与性状直接相关，也可能只是靠近真正的影响因素。若每次可判传递的重组概率为 r，那么连续 n 次未见重组的概率是 n 个未重组概率的乘积。",
    boundary:
      "假设各次独立、两类记录的保留机会相同，且不可判与重组无关。只计算给定重组率时得到零重组记录的概率，不能把它解释为标记致因的概率。",
    task: "保留一组观察到零重组的汇总记录，比较不同连锁假说。再看没有可判记录和假设重组率为零为何都给出 100%。",
    metric: "样本中零次重组的概率",
    refs: { slides: [53, 58], guide: [214], en: [162, 467, 468] },
    axes: [
      range("汇总记录", 10, 60, 5, 25, "份"),
      range("其中不可判", 0, 10, 5, 5, "份"),
      range("假设重组率", 0, 10, 1, 5, "%"),
    ],
    formula: "P(X=0\\mid r,n)=(1-r)^n",
    solve: ([total, missing, r]) => {
      const n = total - missing;
      const answer = 100 * ((100 - r) / 100) ** n;
      const note =
        n === 0
          ? "样本没有提供连锁信息。"
          : r === 0
            ? "按这个假说，每一次都不会重组。"
            : "在这个非零重组率假说下，有限样本也可能没有重组记录。";
      const proof = table(
        "至少一次与零次互为补集",
        ["可判数", "概率"],
        [
          ["未见重组", [n, answer.toFixed(2) + "%*"]],
          ["至少一次", [n, (100 - answer).toFixed(2) + "%"]],
        ],
      );
      return {
        prompt: `虚构家系统计中有 ${total} 份传递记录，其中 ${missing} 份不可判，其余没有一份显示插入标记与性状重组。各次独立，可判性与重组无关。若每次重组概率为 ${r}%，在同样多的可判记录中恰好零次重组的概率是多少？没有可判记录时按空样本计。填百分号前的数，保留两位小数。`,
        figure: pairs("记录数和待比较的假说", [
          ["全部记录", total],
          ["不可判", missing],
          ["观察到重组", 0],
          ["假设重组率", r + "%"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "把不可判者从试验次数中扣除。求每次都没有重组，先求单次未重组的概率。",
        guide: [
          amount(
            "有多少份记录能用于这次判断？",
            n,
            "份",
            [0, 1],
            "不可判不能当作未重组。",
            `${total} − ${missing} = ${n} 份。`,
          ),
          decide(
            "有多次独立记录时，求全部未重组用哪条规则？",
            ["各次未重组概率相乘", "各次重组概率相加"],
            0,
            [2, 3],
            "零次意味着每次都未出现。",
            "各次同时满足且彼此独立，应用乘法规则。",
          ),
        ],
        steps: [
          `可判数为 ${total} − ${missing} = ${n} 份。不可判的记录不进入指数。`,
          `在给定假说下，单次未重组的概率是 100% − ${r}% = ${100 - r}%。${n === 0 ? "这里没有可判的传递供逐次判断。" : "要让每一份可判记录都满足这个条件。"}`,
          `${n === 0 ? "空样本必然没有重组记录，概率为 100.00%。" : `将 ${100 - r}% 连乘 ${n} 次，换成百分数并保留两位小数得 ${answer.toFixed(2)}%。`}${note}`,
        ],
        stepFigures: [
          parts("只在可判部分计重组", "份", [
            ["可判", n],
            ["不可判", missing],
          ]),
          parts("假说下的单次概率", "%", [
            ["未重组", 100 - r],
            ["重组", r],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[100 - answer, "这对应至少有一次重组的概率。题目要求它的补事件。"]],
      };
    },
  }),
];
