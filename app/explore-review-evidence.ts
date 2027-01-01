import { numeric, range, type NumericTopic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks } from "./frame-kit.ts";
import { amount } from "./guide.ts";
import { seq } from "../labs/math.ts";

// 页码指向课程原理，题中的图和计数均为自拟。
export const evidenceReview: NumericTopic[] = [
  numeric({
    key: "C07-U01/x-branch-mix",
    title: "带标记的分支中有几条大支",
    intro:
      "同一张谱系图可以按分支记，也可以按末端个体记。小支有两个末端，大支有四个。把两种统计放在一起，能反推带标记的分支里有多少条大支。",
    boundary:
      "假设各支互不重叠，支内末端的标记状态一致。课本页提供标记与谱系的背景。分支数只描述图中可区分的来源，不能据此认定标记独立出现了几次。M 是带标记的分支数，T 是这些分支的末端总数，L 是其中的大支数。",
    formula: String.raw`L=\frac{T-2M}{4-2}`,
    task: "把带标记的末端固定为 20 个，提高带标记的分支比例。为什么需要的大支反而变少？比例达到多少时，带标记的分支全是小支？",
    refs: { slides: [13, 14, 15, 16, 17, 18, 19], zh: [188] },
    axes: [range("带标记的分支占比", 30, 50, 5, 40, "%"), range("带标记的末端", 20, 24, 2, 20, "个")],
    metric: "带标记的大支数",
    solve: ([p, m]) => {
      const marked = (20 * p) / 100,
        base = 2 * marked,
        extra = m - base,
        big = extra / 2,
        small = marked - big;
      const proof = table(
        "按两种单位分别合计",
        ["支数", "每支末端", "末端数"],
        [
          ["标记小支", [small, 2, small * 2]],
          ["标记大支", [big + "*", 4, big * 4]],
          ["合计", [marked, "—", m]],
        ],
      );
      return {
        prompt: `虚构谱系图有 20 条互不重叠的分支，每条小支有 2 个末端，大支有 4 个。支内标记状态一致。全部分支的 ${p}% 带标记，带标记的末端共 ${m} 个。其中有几条大支带标记？填整数。`,
        figure: pairs("谱系图上的两种计数", [
          ["全部分支", "20 支"],
          ["标记支占比", p + "%"],
          ["标记末端", m + " 个"],
          ["小支和大支", "2、4 个末端"],
        ]),
        unit: "支",
        answer: big,
        tolerance: 0,
        hint: "先用分支比例求出带标记的支数。把它们暂时全看成小支，再解释多出来的末端。",
        guide: [
          amount(
            "若带标记的分支全是小支，共会有多少个带标记末端？",
            base,
            "个",
            [0, 1, 3],
            "按分支计的百分比只乘总支数。再换算成小支的末端数。",
            `20 × ${p}% = ${marked} 支，每支先计 2 个末端，共 ${base} 个。`,
          ),
        ],
        steps: [
          `先按分支计数。20 × ${p}% = ${marked} 支带标记，其余 ${20 - marked} 支不进入末端核算。`,
          `每支先计两个末端，合计 ${marked} × 2 = ${base} 个。实际有 ${m} 个，差额为 ${m} − ${base} = ${extra} 个。`,
          `每条大支比小支多 4 − 2 = 2 个末端，所以带标记的大支有 ${extra} ÷ 2 = ${big} 支。用 ${small} 条小支和 ${big} 条大支复核，恰有 ${m} 个末端。`,
        ],
        stepFigures: [
          parts(
            "按标记拆分全部 20 支",
            "支",
            [
              ["带标记", marked],
              ["未带标记", 20 - marked],
            ],
            [0],
          ),
          path(
            "末端个数的差额",
            [
              ["全按小支", base],
              ["实记", m],
              ["差额", extra],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [m / 2, "用来除以二的应是比全按小支时多出的末端数。先核对总支数，再看差额。"],
          extra === 0
            ? [m / 4, "直接把末端数除以四，等于假设所有带标记的支都是大支。用分支比例检查这个假设。"]
            : extra === m / 2
              ? [small, "检查求出的是小支数还是大支数。四个末端才对应一条大支。"]
              : [extra, "多出的数量按末端计，每条大支比小支多两个末端。"],
        ],
      };
    },
  }),

  numeric({
    key: "C07-U04/x-ring-origin",
    title: "两张环图反向编号，怎样换算同一点的坐标",
    intro:
      "两张图画的是同一只十二格圆环，起点可不同，编号方向相反。用同一个参照点对齐两张图，先在乙图数出相对位移，再把位移带回甲图。",
    boundary:
      "等距纸面刻度只表示相对位置，两图都用 0 至 11 编号。甲图减到 0 后再退一格是 11。这里不把格数换算成物理长度或重组率。参照点在甲、乙图的编号分别是 a₀、b₀，目标点是 a、b。取模后用 0 到 11 表示余数。",
    formula: String.raw`a=\big(a_0-(b-b_0)\big)\bmod 12`,
    task: "保持乙图两个坐标不动，让甲图参照点从 11 向 0 逐格移动。目标点何时刚好落在 0，何时越过 0 回到较大的编号？",
    refs: { slides: [53, 54, 55], zh: [192], en: [197] },
    axes: [
      range("甲图参照点", 0, 11, 1, 3, "号"),
      range("乙图参照点", 1, 3, 1, 2, "号"),
      range("乙图目标点", 4, 6, 1, 6, "号"),
    ],
    metric: "目标点在甲图的编号",
    solve: ([a, b, target]) => {
      const d = target - b,
        raw = a - d,
        answer = (raw + 12) % 12;
      const proof = tracks("同列是同一点，末列落在目标处", [
        ["乙正读", seq(d + 1).map((i) => String(b + i) + (i === d ? "*" : ""))],
        ["甲反读", seq(d + 1).map((i) => String((a - i + 12) % 12) + (i === d ? "*" : ""))],
      ]);
      return {
        prompt: `甲乙两图画同一只等分为 12 格的环，都从 0 编到 11，编号方向相反。参照点在甲图为 ${a} 号，在乙图为 ${b} 号。乙图 ${target} 号的目标点在甲图是几号？填 0 至 11 的整数。`,
        figure: pairs("同一环上的两套坐标", [
          ["甲图参照", a],
          ["乙图参照", b],
          ["乙图目标", target],
          ["编号方向", "相反"],
        ]),
        unit: "号",
        answer,
        tolerance: 0,
        hint: "先在乙图从参照点沿编号递增方向走到目标。带回甲图时，同一段路的编号往哪边变？",
        guide: [
          amount(
            "从乙图参照点沿编号递增方向到目标，跨过几个间隔？",
            d,
            "格",
            [1, 2],
            "两点都在乙图上，目标的编号更大。数间隔时不计出发点。",
            `从 ${b} 号走到 ${target} 号，沿递增方向走 ${target} − ${b} = ${d} 格。`,
          ),
        ],
        steps: [
          `乙图从 ${b} 号走向 ${target} 号，相对参照点前进 ${target} − ${b} = ${d} 格。两个编号的差才是这段路的格数。`,
          `同一参照点在甲图为 ${a} 号。乙图递增时甲图递减，暂不绕回，算得 ${a} − ${d} = ${raw}。`,
          raw < 0
            ? `临时读数小于 0，加回一圈的 12 格，${raw} + 12 = ${answer}。甲图目标点为 ${answer} 号。`
            : `${raw} 已在 0 至 11 的范围内，目标点就是甲图 ${answer} 号。${answer === 0 ? "恰好到 0 时不必再退一格。" : "按两行相反的方向逐格核对，末列是同一点。"}`,
        ],
        stepFigures: [
          tracks("乙图从参照点数到目标", [
            ["编号", seq(d + 1).map((i) => String(b + i))],
            ["已走格数", seq(d + 1).map((i) => String(i) + (i === d ? "*" : ""))],
          ]),
          table("甲图反向计数，先不绕回", ["起点", "减去格数", "临时值"], [["甲图", [a, d, raw + "*"]]]),
          proof,
        ],
        proof,
        pitfalls: [
          [(a + d) % 12, "检查是否把两图都当成了沿同一方向递增。"],
          [(a - target + 12) % 12, "乙图的目标编号从乙图零点起算，先扣去参照点的编号。"],
        ],
      };
    },
  }),

  numeric({
    key: "C08-U02/x-match-margin",
    title: "从命中差还原异型栏中支持 RNA 的记录数",
    intro:
      "亲代 RNA 和外壳同型时，两种来源假说对子代外壳的预测也相同。若两者异型，且只分甲乙两型，每栏就恰好有一条规则猜中。利用这一点，可从总命中差还原异型栏中的支持数。",
    boundary:
      "自拟的纸面亲子卡只练习比较预测。所有栏目均有记录，命中差按随 RNA 减随外壳计算，允许为负。这些虚构计数不代表历史实验的原始结果。N 是异型栏数，R、C 分别为其中随 RNA 和随外壳命中的栏数。Δ 是整张表两种规则的命中差。",
    formula: String.raw`R+C=N,\quad R-C=\Delta,\quad R=\frac{N+\Delta}{2}`,
    task: "先让命中差为零，再分别取正负相反的差值。固定同型栏数，两种规则在异型栏中的命中数怎样互换？",
    refs: { slides: [23, 25], zh: [94], en: [215] },
    axes: [range("亲代同型", 20, 44, 4, 32, "栏"), range("命中差（RNA 减外壳）", -24, 24, 4, 12, "栏")],
    metric: "异型栏中随 RNA 的命中数",
    solve: ([same, diff]) => {
      const different = 80 - same,
        twice = different + diff,
        rna = twice / 2,
        coat = different - rna;
      const pooled = (80 + diff) / 2;
      const proof = table(
        "只核对异型栏的两种预测",
        ["随 RNA", "随外壳", "合计", "前减后"],
        [["命中栏数", [rna + "*", coat, different, diff]]],
      );
      return {
        prompt: `80 栏虚构亲子记录均完整，只分甲乙两型。亲代 RNA 与外壳同型的有 ${same} 栏，其余异型。两条规则分别预测子代外壳随亲代 RNA 或随亲代外壳。前者总命中数减后者得 ${diff} 栏。只看异型栏，有几栏与随 RNA 的预测相符？填整数。`,
        figure: pairs("虚构档案的汇总数", [
          ["全部", "80 栏"],
          ["亲代同型", same + " 栏"],
          ["RNA 减外壳", diff + " 栏"],
          ["可能类型", "甲或乙"],
        ]),
        unit: "栏",
        answer: rna,
        tolerance: 0,
        hint: "同型栏对两条规则的命中差有何贡献？异型栏中两条规则的命中数之和又由什么决定？",
        guide: [
          amount(
            "异型栏中，两种规则的命中数合起来有多少栏？",
            different,
            "栏",
            [0, 1, 3],
            "先排除同型栏。异型时两种预测不同，且子代只能是甲或乙。",
            `每个异型栏恰有一个预测命中。两项命中数的和是 80 − ${same} = ${different} 栏。`,
          ),
        ],
        steps: [
          `同型栏的两个预测总是相同，要么都中，要么都不中，命中差相抵。剩下 80 − ${same} = ${different} 栏异型，保留全部命中差 ${diff}。`,
          `记异型栏中随 RNA、随外壳的命中数分别为 R、C。每栏恰中一次，所以 R + C = ${different}。再用 R − C = ${diff}，两式相加得到 2R = ${twice}。`,
          `R = ${twice} ÷ 2 = ${rna} 栏，另有 ${coat} 栏随外壳。复核差值为 ${rna} − ${coat} = ${diff}。${diff === 0 ? "两条规则在异型栏中各中一半。" : diff > 0 ? "异型栏中随 RNA 命中更多。" : "负差表示随外壳命中更多。"}`,
        ],
        stepFigures: [
          table(
            "同型栏不影响命中差",
            ["栏数", "命中差"],
            [
              ["同型", [same, 0]],
              ["异型", [different + "*", diff + "*"]],
            ],
          ),
          table(
            "相加消去外壳规则的命中数",
            ["RNA 项", "外壳项", "数值"],
            [
              ["和", ["R", "C", different]],
              ["差", ["R", "−C", diff]],
              ["相加", ["2R*", "0", twice + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            pooled,
            coat === pooled
              ? "核对两处。用异型栏数作和，差值则按随 RNA 减随外壳计算。"
              : "异型栏中两种命中数之和等于异型栏数，不能把同型栏也当作一栏只中一次。",
          ],
          diff !== 0 && coat !== pooled
            ? [coat, "核对差值方向。随 RNA 的命中数在减号前。"]
            : [rna + same, "所问只限异型记录，不能把同型栏再加进来。"],
        ],
      };
    },
  }),

  numeric({
    key: "C08-U06/x-copy-partition",
    title: "从子细胞记录反推已复制片段的错分比例",
    intro:
      "一个子细胞没有分到片段，可能是复制前后只有一份，也可能是两份都去了另一边。先用拷贝总数还原完成复制的母细胞数，再判断其中有多少次分配异常。",
    boundary:
      "每个母细胞原有一份片段，最多复制一次，随后分成两个子细胞。只计未复制、复制后均分、复制后两份同去三类，片段不降解也不融合。记录只定位到分配环节。M 是母细胞数，T 是分裂后片段的总份数，S 是只含一份的子细胞数。T 大于 M 时才有可作分母的已复制者。f 表示其中两份同去的比例。",
    formula: String.raw`f=\frac{T-S}{2(T-M)}`,
    task: "固定母细胞数和子细胞中的拷贝总数。恰有一份的子细胞增加时，完成复制的次数与两份同去的次数各怎样变？",
    refs: { slides: [76, 77, 84, 85, 86], en: [233] },
    axes: [
      range("母细胞", 48, 60, 6, 54, "个"),
      range("子细胞中拷贝总数", 84, 96, 6, 90, "份"),
      range("恰有一份的子细胞", 36, 84, 6, 60, "个"),
    ],
    metric: "已复制者中两份同去的比例",
    solve: ([m, c, single]) => {
      const copied = c - m,
        left = c - single,
        together = left / 2,
        equal = copied - together;
      const answer = (100 * together) / copied,
        shown = answer.toFixed(2);
      const proof = table(
        "按母细胞核对分母",
        ["均分", "两份同去", "合计", "同去占比"],
        [["已复制", [equal, together, copied, shown + "%*"]]],
      );
      const pitfalls: [number, string][] =
        together === 0
          ? [[100, "恰有一份的子细胞已经占去全部拷贝。检查是否把均分比例填成了同去比例。"]]
          : [[(100 * together) / (2 * m), "分母要用完成复制的母细胞数。每次分裂会留下两个子细胞。"]];
      if (together > 0 && copied !== m)
        pitfalls.push([(100 * together) / m, "全部母细胞中还有未复制者，分母应先排除它们。"]);
      return {
        prompt: `虚构图中 ${m} 个母细胞原来各有一份片段。每个母细胞分为两个子细胞。片段最多复制一次，只可能未复制、复制后均分或复制后两份同去，无降解。全部子细胞合计 ${c} 份，其中 ${single} 个子细胞恰有一份。完成复制的母细胞中，两份同去的占百分之几？填百分号前的数值，保留两位小数。`,
        figure: pairs("分裂前后的片段记录", [
          ["母细胞", m + " 个"],
          ["原有", "每个 1 份"],
          ["子细胞总拷贝", c + " 份"],
          ["恰有一份", single + " 个子细胞"],
        ]),
        unit: "%",
        answer,
        tolerance: tol(2),
        hint: "每次复制只让总份数增加一份。在全部拷贝中扣除单份子细胞所占的部分，剩余拷贝集中在哪里？",
        guide: [
          amount(
            "有多少个母细胞完成了片段复制？",
            copied,
            "个",
            [0, 1, 2],
            "比较两次清点的拷贝总数，分裂只改变分配，不改变总量。",
            `每个复制过的母细胞贡献一份净增量，共 ${c} − ${m} = ${copied} 个母细胞完成复制。`,
          ),
          amount(
            "两个拷贝都进入同一子细胞的情况有几次？",
            together,
            "次",
            [2, 3],
            "先扣掉恰有一份的子细胞里的拷贝，再将剩下的拷贝两两归回分裂记录。",
            `余下 ${left} 份全部在双份子细胞里。每个双份子细胞对应一次两份同去，计 ${left} ÷ 2 = ${together} 次。`,
          ),
        ],
        steps: [
          `最初有 ${m} 份。复制一次净增一份，故 ${c} − ${m} = ${copied} 个母细胞完成复制。以它们作分母。`,
          `恰有一份的子细胞占去 ${single} 份，剩下 ${c} − ${single} = ${left} 份。每个双份子细胞对应一次同去，合计 ${left} ÷ 2 = ${together} 次。`,
          `在完成复制的 ${copied} 次中，${equal} 次均分，${together} 次同去。同去占 ${together}/${copied}${(10000 * together) % copied === 0 ? " = " : " ≈ "}${shown}%。`,
        ],
        stepFigures: [
          path(
            "从拷贝净增量看复制",
            [
              ["原有", m + " 份"],
              ["实记", c + " 份"],
              ["完成复制", copied + " 次"],
            ],
            [2],
          ),
          table(
            "再按子细胞还原同去次数",
            ["拷贝合计", "每个份数", "细胞数"],
            [
              ["单份", [single, 1, single]],
              ["双份", [left + "*", 2, together + "*"]],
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
    key: "C09-U03/x-retained-junctions",
    title: "跳过一段后，还能看到多少处原有接点",
    intro:
      "一条成熟转录本上，相邻外显子之间各有一个接点。若从中间连续跳过几段，留下的两侧会形成新接点。逐张比较记录时，要把这个新接点与完整本中已有的接点分开。",
    boundary:
      "虚构图上的外显子按原顺序编号，首尾始终保留。只有编号相同、次序相同的相邻两段才算同一接点。同一接点在不同转录本上分别计数。完整本有 n 段，短本从内部连续跳过 k 段。F、S 是两类的份数。短本多出一个新接点，不能计入原有接点总次数 J。",
    formula: String.raw`J=F(n-1)+S(n-k-2)`,
    task: "把完整本设为五段，从第 2 段起跳过三段。短本仍有一个接点，为什么它对原有接点的计数贡献为零？",
    refs: { slides: [20, 21, 22, 24], zh: [391, 392], en: [279, 299, 300, 301] },
    axes: [
      range("完整本外显子", 5, 8, 1, 6, "段"),
      range("从第 2 段起连续跳过", 1, 3, 1, 2, "段"),
      range("12 份中的短本", 1, 10, 1, 5, "份"),
    ],
    metric: "保留原有接点的总次数",
    solve: ([n, skip, short]) => {
      const full = 12 - short,
        original = n - 1,
        remaining = n - skip,
        kept = remaining - 2;
      const fromFull = full * original,
        fromShort = short * kept,
        answer = fromFull + fromShort;
      const labels = seq(n).map((i) => String(i + 1));
      const proof = table(
        "只合计两端编号仍相邻的旧接点",
        ["份数", "每份旧接点", "合计"],
        [
          ["完整本", [full, original, fromFull]],
          ["短本", [short, kept, fromShort]],
          ["总计", [12, "—", answer + "*"]],
        ],
      );
      return {
        prompt: `12 份虚构成熟转录本中，完整本依次保留第 1 到第 ${n} 段外显子。${short} 份是短本，从第 2 段起连续跳过 ${skip} 段，其他段原序保留，其余各份都是完整本。只数仍与完整本相同的相邻外显子接点，每份分别计数。共能数到几处？填整数。`,
        figure: pairs("两类转录本的分段记录", [
          ["总数", "12 份"],
          ["完整本", n + " 段"],
          ["短本数", short + " 份"],
          ["短本跳过", "从第 2 段起 " + skip + " 段"],
        ]),
        unit: "处",
        answer,
        tolerance: 0,
        hint: "先数完整本相邻两段之间的接点，再看短本中哪两个原来不相邻的编号现在接到了一起。",
        guide: [
          amount(
            "一份完整本有几处相邻外显子接点？",
            original,
            "处",
            [1],
            "沿编号从头向后走，数从一段跨到下一段的次数。",
            `${n} 段首尾排成一行，只跨过 ${n} − 1 = ${original} 个接点。`,
          ),
          amount(
            "一份短本中，与完整本相同的接点还有几处？",
            kept,
            "处",
            [1, 3],
            "先数短本全部接点。跳过的是连续内部区段，检查跨过缺口的那个接点是否原来就有。",
            `短本有 ${remaining} 段和 ${remaining - 1} 个接点。第 1 段与第 ${skip + 2} 段新相邻，扣除这一处后还剩 ${kept} 处。`,
          ),
        ],
        steps: [
          `完整本有 12 − ${short} = ${full} 份。每份 ${n} 段之间有 ${n} − 1 = ${original} 个旧接点，合计 ${full} × ${original} = ${fromFull} 处。`,
          `短本剩 ${n} − ${skip} = ${remaining} 段，有 ${remaining - 1} 个接点。第 1 段和第 ${skip + 2} 段之间是新接点，所以每份只计 ${remaining - 1} − 1 = ${kept} 处。`,
          `短本共贡献 ${short} × ${kept} = ${fromShort} 处。两类合计 ${fromFull} + ${fromShort} = ${answer} 处。若把新接点也算进去，会多出 ${short} 处。`,
        ],
        stepFigures: [
          table(
            "完整本的接点数",
            ["份数", "每份段数", "每份接点", "合计"],
            [["完整本", [full, n, original + "*", fromFull + "*"]]],
          ),
          tracks("短本按原编号对齐，突出新相邻的两段", [
            ["完整本", labels],
            [
              "短本",
              labels.map((label, i) => (i === 0 || i === skip + 1 ? label + "*" : i <= skip ? "—" : label)),
            ],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [answer + short, "检查是否把短本中新相邻的那两段也当成了原有接点。"],
          [12 * original, "短本少了内部区段，不能把每份都按完整本的接点数计算。"],
        ],
      };
    },
  }),

  numeric({
    key: "C09-U05/x-completed-shifts",
    title: "肽键已经形成，核糖体就一定移位了吗",
    intro:
      "一张翻译快照里，肽链已经加长，核糖体却可能还没完成本轮移位。先从各条链的残基总数还原成键次数，再扣除仍停在成键后、移位前的记录。",
    boundary:
      "只读虚构的三位点示意图。每颗核糖体从一个起始残基开始，正常延伸每次成一个肽键，随后移位三格。所有肽链仍在延伸，未终止、未切割，无其他移动。R 是各条链的残基总数，n 是链数，u 是已成键但本轮尚未移位的记录数。d 用格数表示累计位移。",
    formula: String.raw`d=3(R-n-u)`,
    task: "固定核糖体数与总残基数，逐个增加成键后尚未移位的记录。总肽键数和累计移位格数各会怎样变？",
    refs: { slides: [39, 40, 41], zh: [380, 381], en: [320] },
    axes: [
      range("核糖体", 4, 8, 1, 6, "颗"),
      range("各链合计残基", 24, 54, 6, 36, "个"),
      range("刚成键尚未移位", 0, 4, 1, 2, "颗"),
    ],
    metric: "已完成移位的累计格数",
    solve: ([n, residues, waiting]) => {
      const bonds = residues - n,
        moves = bonds - waiting,
        answer = 3 * moves;
      const proof = path(
        "从各自的起点合计走过的格数",
        [
          ["已成键", bonds + " 次"],
          ["尚未移位", waiting + " 次"],
          ["已移位", moves + " 次"],
          ["走过", answer + " 格"],
        ],
        [3],
      );
      return {
        prompt: `虚构快照中 ${n} 颗核糖体各有一条尚未终止的肽链，共 ${residues} 个残基。每条从一个起始残基开始，之后每次成键增加一个残基，再移位 3 格。恰有 ${waiting} 颗刚成键但尚未完成本轮移位，其他成键均已对应一次移位。从各自起始位置算，所有核糖体累计移过几格？填整数。`,
        figure: pairs("翻译快照中的独立计数", [
          ["核糖体", n + " 颗"],
          ["总残基", residues + " 个"],
          ["成键未移", waiting + " 颗"],
          ["每次移位", "3 格"],
        ]),
        unit: "格",
        answer,
        tolerance: 0,
        hint: "起始残基不对应一次延伸。把已经发生的成键和已经完成的移位分开数。",
        guide: [
          amount(
            "所有新生链一共经历了几次成键？",
            bonds,
            "次",
            [0, 1],
            "每条链只有首个残基不需要加到已有残基后面。",
            `共有 ${n} 个起始残基，后续 ${residues} − ${n} = ${bonds} 个残基各对应一次成键。`,
          ),
          amount(
            "已经完成的移位共有几次？",
            moves,
            "次",
            [0, 1, 2],
            "每颗停在成键后、移位前的核糖体，只欠当前这一次移位。",
            `${bonds} 次成键中有 ${waiting} 次尚未移位，已完成 ${bonds} − ${waiting} = ${moves} 次。`,
          ),
        ],
        steps: [
          `每颗核糖体的起始残基已经在 P 位，不需要先成键。扣去 ${n} 个起始残基，共成键 ${residues} − ${n} = ${bonds} 次。`,
          `成键时肽链转移到 A 位的 tRNA 上，随后才移位。扣去尚未完成本轮移位的 ${waiting} 次，得到 ${bonds} − ${waiting} = ${moves} 次已完成的移位。`,
          `一次移位跨过一个三联体。各颗累计移过 ${moves} × 3 = ${answer} 格。这里逐颗相加，不需要它们共用一条转录本。`,
        ],
        stepFigures: [
          parts(
            "逐链扣除起始残基",
            "个",
            [
              ["起始残基", n],
              ["成键加入", bonds],
            ],
            [1],
          ),
          table(
            "逐次区分成键和移位",
            ["已成键", "成键未移", "已移位"],
            [["次数", [bonds, waiting + "*", moves + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [moves, "这是完成的移位次数，每次跨过一个三联体。"],
          waiting
            ? [3 * bonds, "成键后还可能停在移位前。只给已完成移位的那些轮次计路程。"]
            : [3 * residues, "每条链已有一个起始残基，不应给它单独计一次移位。"],
        ],
      };
    },
  }),

  numeric({
    key: "C10-U06/x-flank-events",
    title: "从交换和转换的产物数还原事件数",
    intro:
      "一对参与重组的染色单体发生一次互惠交换，会留下两条侧翼搭配改变的产物。局部转换却可能只改变其中一条。把产物清单还原为事件清单时，这两类标记不能都按两条一组来数。",
    boundary:
      "限定在虚构双产物图。每次事件至多有一次互惠交换、一次单向局部转换，只收录至少有一种改变的事件。两条产物都已记录。这里的计数关系不能套用到缺失一条产物的档案。X 是侧翼改变的产物数，C 是有局部转换的产物数，B 是两项都改变的产物数。N 按事件去重。",
    formula: String.raw`N=\frac{X}{2}+C-B`,
    task: "固定两种改变各自的产物条数，增加兼有两种改变的条数。交换事件数会变吗？两类事件合计去重后又怎样变？",
    refs: { slides: [53, 54, 55], zh: [301, 319], en: [360, 363, 364] },
    axes: [
      range("侧翼搭配改变", 12, 24, 2, 18, "条"),
      range("局部转换", 7, 13, 1, 10, "条"),
      range("兼有两种改变", 0, 5, 1, 3, "条"),
    ],
    metric: "有任一种改变的事件数",
    solve: ([flank, local, both]) => {
      const exchanges = flank / 2,
        localOnly = local - both,
        exchangeOnly = exchanges - both;
      const answer = exchanges + localOnly;
      const proof = table(
        "按事件分成互斥的三组",
        ["仅交换", "两者兼有", "仅转换", "总计"],
        [["事件数", [exchangeOnly, both, localOnly, answer + "*"]]],
      );
      return {
        prompt: `虚构档案中每次事件的两条产物都在。一次互惠交换使两条产物的侧翼搭配都改变，一次局部转换只改变一条。每次事件这两类变化各至多一次。侧翼搭配改变的有 ${flank} 条，局部转换的有 ${local} 条，其中 ${both} 条两者兼有。至少有一种改变的事件共几次？填整数。`,
        figure: bars("两份产物清单及其重合部分", "条", [
          ["侧翼改变", flank],
          ["局部转换", local],
          ["兼有两者", both],
        ]),
        unit: "次",
        answer,
        tolerance: 0,
        hint: "分别把两种产物计数还原成事件数。再想一想，兼有两种改变的一条产物能代表几次同时发生两种改变的事件。",
        guide: [
          amount(
            "有侧翼交换的事件共几次？",
            exchanges,
            "次",
            [0],
            "一次互惠交换的两条产物都会出现在侧翼改变清单里。",
            `每次贡献两条，${flank} 条对应 ${flank} ÷ 2 = ${exchanges} 次交换。`,
          ),
          amount(
            "只有局部转换、没有侧翼交换的事件有几次？",
            localOnly,
            "次",
            [1, 2],
            "先找出有局部转换却没有改变侧翼搭配的产物，再按每次转换影响的条数计数。",
            `每次转换只影响一条。排除兼有两者的 ${both} 条，余下 ${local} − ${both} = ${localOnly} 次只有转换。`,
          ),
        ],
        steps: [
          `侧翼交换留下成对的互惠产物，${flank} 条代表 ${flank} ÷ 2 = ${exchanges} 次事件。这一步把伴随转换和不伴随转换的交换一起计数。`,
          `转换每次只改变一条，故 ${local} 条对应 ${local} 次转换。兼有两种改变的 ${both} 条对应 ${both} 次已计入的事件，另有 ${local} − ${both} = ${localOnly} 次仅有转换。`,
          `把全部交换和仅有转换的事件合起来，共 ${exchanges} + ${localOnly} = ${answer} 次。复核其中仅交换的有 ${exchanges} − ${both} = ${exchangeOnly} 次。`,
        ],
        stepFigures: [
          table(
            "成对出现的侧翼改变",
            ["产物条数", "每次条数", "事件数"],
            [["交换", [flank, 2, exchanges + "*"]]],
          ),
          table(
            "转换按单条产物核算",
            ["全部转换", "已有交换", "仅有转换"],
            [["次数", [local, both, localOnly + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [flank + local - both, "这是有改变的产物条数。互惠交换的两条侧翼重组产物属于同一次事件。"],
          both
            ? [exchanges + local, "伴随交换的局部转换在两个计数中各出现一次，需要扣除重合部分。"]
            : [exchanges, "没有兼有两种改变的记录时，仍需把仅有转换的事件另行计入。"],
        ],
      };
    },
  }),

  numeric({
    key: "C10-U07/x-hidden-blocks",
    title: "已知最前和最后的阻断，中间还有几种可能",
    intro:
      "一条纸面单向通路上，第 i 步从状态 i−1 通向状态 i。积累位置指出最前面的阻断，最早能绕过全部阻断的状态指出最后面的阻断。两头都知道了，中间的阻断却可能还没有定位。",
    boundary:
      "图上从状态 0 走到 12，各次阻断完全且位于不同的步骤。假定各状态均可利用，没有反馈、降解或旁路。只按受阻步骤的集合计数，互换同一组编号的书写顺序不另计。最前和最后的受阻步骤编号分别为 a、b，a 小于 b。共有 k 步受阻，扣去已知的两端，在中间 b−a−1 步里选出其余各步。",
    formula: String.raw`N=\binom{b-a-1}{k-2}`,
    task: "固定积累位置和最早能绕过全部阻断的状态。把阻断总数从三处改为四处，为什么可行的位置组合反而增加了？",
    refs: { slides: [62, 63], zh: [115], en: [338] },
    axes: [
      range("积累状态编号", 0, 2, 1, 1, "号"),
      range("最早绕过全部的状态", 9, 12, 1, 10, "号"),
      range("受阻步骤总数", 3, 4, 1, 4, "处"),
    ],
    metric: "可行的阻断位置组合数",
    solve: ([start, end, count]) => {
      const first = start + 1,
        span = end - start,
        inside = span - 2,
        left = count - 2;
      const ways = (available: number) => (left === 1 ? available : (available * (available - 1)) / 2);
      const answer = ways(inside);
      const proof = table(
        "两端固定，中间只按位置集合计数",
        ["可选步数", "要选几步", "组合数"],
        [["内部", [inside, left, answer + "*"]]],
      );
      return {
        prompt: `纸面路径从状态 0 依次到 12，第 i 步从 i−1 到 i。共有 ${count} 个不同步骤完全受阻，无反馈、旁路或降解，各状态均可利用。从 0 出发积累在状态 ${start}，最早能绕过全部阻断的是状态 ${end}。符合记录的受阻步骤集合有几种？不计排列顺序，填整数。`,
        figure: pairs("路径上的两项观察", [
          ["状态范围", "0 到 12"],
          ["积累状态", start],
          ["最早可绕过", end],
          ["受阻总数", count + " 处"],
        ]),
        unit: "种",
        answer,
        tolerance: 0,
        hint: "积累发生在第一道障碍前，能绕过最后一道障碍的状态在它之后。圈定这两步，再数中间可选的位置。",
        guide: [
          amount(
            "把最先和最后受阻的两步都算上，这段共跨过几步？",
            span,
            "步",
            [0, 1, 2],
            "从积累状态走到最早能绕过全部阻断的状态，数两个状态之间的箭头。",
            `从第 ${first} 步算到第 ${end} 步，含两端，共 ${end} − ${start} = ${span} 步。`,
          ),
          amount(
            "扣除已经定位的两步，还要确定几处阻断？",
            left,
            "处",
            [1, 2, 3],
            "两端各占去一个受阻步骤，其他阻断都在两者之间。",
            `共有 ${count} 处阻断，扣掉两端，还需定位 ${count} − 2 = ${left} 处。`,
          ),
        ],
        steps: [
          `积累在状态 ${start}，说明紧接着的第 ${first} 步最先受阻。状态 ${end} 刚好越过全部障碍，最后受阻的是进入它的第 ${end} 步。`,
          `从第 ${first} 到第 ${end} 步含两端共 ${span} 步。排除两端，中间有 ${span} − 2 = ${inside} 个位置，还须安排 ${count} − 2 = ${left} 处阻断。`,
          left === 1
            ? `内部只需选一处。第 ${first + 1} 至第 ${end - 1} 步每一步都可能，共 ${answer} 种集合。`
            : `内部选两处，先后选有 ${inside} × ${inside - 1} 种。每对位置交换次序仍是同一集合，故有 ${inside} × ${inside - 1} ÷ 2 = ${answer} 种。`,
        ],
        stepFigures: [
          table(
            "积累看后一步，绕过看前一步",
            ["状态号", "受阻步号"],
            [
              ["最先", [start, first + "*"]],
              ["最后", [end, end + "*"]],
            ],
          ),
          tracks("按步号排列，突出可选的内部步骤", [
            ["步号", seq(12).map((i) => String(i + 1))],
            [
              "位置",
              seq(12).map((i) =>
                i + 1 === first ? "首" : i + 1 === end ? "末" : i + 1 > first && i + 1 < end ? "选*" : "—",
              ),
            ],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [ways(inside + 1), "检查两个已知阻断是否都从可选位置中去掉了。积累状态本身也不能当作一步。"],
          left === 1
            ? [span, "整段包含两端已经固定的阻断，只能在严格位于两者之间的步骤中选。"]
            : [2 * answer, "同一对受阻位置换个顺序仍是同一组，应消去顺序造成的重复。"],
        ],
      };
    },
  }),

  numeric({
    key: "C09-U06/x-synonym-gaps",
    title: "已知格数相同，整表候选数相差多少",
    intro:
      "只知道一格的含义时，多种同义写法都可能是原来的写法。若另有记录指明了原写法，这格就只剩一种可能。同样多的已知格，落在同义数不同的两类位置上，能排除的组合数也不同。",
    boundary:
      "甲、乙只表示两类抽象符号。各格位置和类别已定，写法相互独立。两页各自提供部分信息，分开计数。这里只比较可能性，不判断哪种写法更常见。m 个甲格各有 2 种写法，n 个乙格各有 3 种。左页已确定 k 个甲格，右页已确定 k 个乙格。Δ 按左页候选数减右页计算。",
    formula: String.raw`\Delta=2^{m-k}3^n-2^m3^{n-k}`,
    task: "把甲、乙都设为三格，每页已知的格数从两格增加到三格。为什么差距缩小了，两页却都无法唯一还原整表？",
    refs: { slides: [45, 46, 47], zh: [368, 377], en: [275, 328] },
    axes: [
      range("甲格总数", 3, 5, 1, 4, "格"),
      range("乙格总数", 3, 4, 1, 3, "格"),
      range("每页已知原写法", 2, 3, 1, 2, "格"),
    ],
    metric: "左页比右页多出的候选数",
    solve: ([a, b, known]) => {
      const openA = a - known,
        openB = b - known;
      const leftA = 2 ** openA,
        leftB = 3 ** b;
      const rightA = 2 ** a,
        rightB = 3 ** openB;
      const left = leftA * leftB,
        right = rightA * rightB;
      const answer = left - right;
      const labels = [...seq(a).map((i) => "甲" + (i + 1)), ...seq(b).map((i) => "乙" + (i + 1))];
      const leftCounts = [...seq(a).map((i) => (i < known ? "1*" : "2")), ...seq(b).map(() => "3")];
      const rightCounts = [...seq(a).map(() => "2"), ...seq(b).map((i) => (i < known ? "1*" : "3"))];
      const proof = table(
        "分别计数，再比较整表候选数",
        ["甲格组合", "乙格组合", "整表"],
        [
          ["左页", [leftA, leftB, left]],
          ["右页", [rightA, rightB, right]],
          ["左减右", ["—", "—", answer + "*"]],
        ],
      );
      return {
        prompt: `一张虚构表有 ${a} 个甲格、${b} 个乙格，位置已定。每个甲格有 2 种同义写法，每个乙格有 3 种，各格独立。左页只记明前 ${known} 个甲格的原写法，右页只记明前 ${known} 个乙格的原写法，其余格只知类别。两页分开看，左页比右页多几种可能的整表写法？填整数。`,
        figure: pairs("同一张表的两页记录", [
          ["甲格", `${a} 格，每格 2 种`],
          ["乙格", `${b} 格，每格 3 种`],
          ["左页已知", `前 ${known} 个甲格`],
          ["右页已知", `前 ${known} 个乙格`],
        ]),
        unit: "种",
        answer,
        tolerance: 0,
        hint: "分开看两页。圈出已知原写法的格子，再看每页有哪些格子仍保留全部同义写法。",
        guide: [
          amount(
            "只看左页，整张表有几种可能的写法？",
            left,
            "种",
            [0, 1, 2],
            "左页标明原写法的甲格只计一种，再看乙格是否受限。把各格的种数相乘。",
            `左页还剩 ${openA} 个甲格和 ${b} 个乙格未定。两类分别有 ${leftA} 和 ${leftB} 种组合，共 ${leftA} × ${leftB} = ${left} 种。`,
          ),
          amount(
            "换成只看右页，整张表还有几种可能的写法？",
            right,
            "种",
            [0, 1, 3],
            "放下左页，重新检查甲格。右页只给出了乙格的原写法。",
            `右页全部 ${a} 个甲格都未定，另有 ${openB} 个乙格未定。两类合起来有 ${rightA} × ${rightB} = ${right} 种。`,
          ),
        ],
        steps: [
          `左页有 ${a} − ${known} = ${openA} 个甲格未定。${openA ? "这些格各有两种写法。" : "甲格全部已知，合起来只有一种写法。"}乙格有 ${b} 个，每格三种。各格的种数相乘，整表共有 ${leftA} × ${leftB} = ${left} 种。`,
          `单看右页，${a} 个甲格各有两种写法。乙格还有 ${b} − ${known} = ${openB} 个未定。${openB ? "每个未定乙格有三种写法。" : "乙格全部已知，合起来只有一种写法。"}整表共有 ${rightA} × ${rightB} = ${right} 种。`,
          `左页多 ${left} − ${right} = ${answer} 种。确定一个乙格会把候选数缩到原来的三分之一，确定一个甲格只缩到一半。即使只看候选较少的右页，也还有 ${right} 种可能，无法唯一逆推原写法。`,
        ],
        stepFigures: [
          tracks("左页每格的可能数，已知格只计一种", [
            ["格号", labels],
            ["左页", leftCounts],
          ]),
          tracks("按列比较两页各自已知的格子", [
            ["格号", labels],
            ["左页", leftCounts],
            ["右页", rightCounts],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [0, "已知格数相同，但甲格原有两种写法，乙格原有三种。核对两页各自固定的是哪一类。"],
          [leftA * rightB, "这是同时利用两页信息后剩下的组合数。题目要分别计数，再比较两页的差。"],
          [left + right, "两页分别得到一个候选数，所求是左页多出的数量。"],
        ],
      };
    },
  }),

  numeric({
    key: "C08-U03/x-opposite-index",
    title: "两条纸带反向编号，圈出的区间怎样换算",
    intro:
      "两条纸带逐格对齐。向右移一格，上带编号加一，下带编号减一，所以同列两数的和不变。记每条纸带有 N 格，上带从 a 号起向右圈 w 格，末号为 b。两条纸带的区间都按编号从小到大写。",
    boundary:
      "只看等长的直纸带，格子等宽，两端对齐。上下两带各从自己的 1 号开始，区间两端都计入，计数时没有第 0 格。",
    task: "固定纸带长度和上带圈选起点，把圈内格数从 3 改为 5。下带对应区间的哪一个端点不动？另一个端点的编号怎样变？",
    refs: { slides: [35, 37], en: [217] },
    formula: String.raw`b=a+w-1,\quad [a,b]\mapsto[N+1-b,\,N+1-a]`,
    axes: [
      range("每条纸带长度", 8, 12, 2, 10, "格"),
      range("上带圈选起点", 1, 4, 1, 3, "号"),
      range("圈内格数", 3, 5, 2, 5, "格"),
    ],
    metric: "下带圈内的最小编号",
    solve: ([n, first, width]) => {
      const last = first + width - 1,
        sameColumn = n + 1;
      const high = sameColumn - first,
        low = sameColumn - last;
      const top = seq(n).map((i) => i + 1);
      const inside = (i: number) => first <= i && i <= last;
      const marked = (i: number, value: number) => String(value) + (inside(i) ? "*" : "");
      const selected = top.map((i) => marked(i, i));
      const proof = tracks("两带逐列对齐，框出同一段", [
        ["上带", selected],
        ["下带", top.map((i) => marked(i, sameColumn - i))],
      ]);
      return {
        prompt: `两条纸带各有 ${n} 格，两端对齐，每列上下各一格。两带都从 1 编到 ${n}，上带从左往右编号，下带从右往左编号。上带从 ${first} 号起向右连续圈 ${width} 格，起点也算一格。找出下带同列的编号区间，只填其中最小的编号。`,
        figure: pairs("两条直纸带的编号与圈选范围", [
          ["每条长度", n + " 格"],
          ["上带编号", `左端 1，右端 ${n}`],
          ["下带编号", `左端 ${n}，右端 1`],
          ["上带圈选", `${first} 号起向右共 ${width} 格`],
        ]),
        unit: "号",
        answer: low,
        tolerance: 0,
        hint: "先数圈内从第一格到最后一格跨了几个间隔。再从纸带的两端看起，检查同列的两个编号相加有什么规律。",
        guide: [
          amount(
            "上带圈内最右一格是几号？",
            last,
            "号",
            [1, 3],
            "起点已占一格。每向右跨一个间隔，上带编号才增加一。",
            `圈内 ${width} 格只有 ${width - 1} 个间隔。在上带从 ${first} 号走过 ${width - 1} 个间隔，就到了 ${last} 号。`,
          ),
          amount(
            "上带圈选起点正对下带的几号？",
            high,
            "号",
            [0, 1, 2, 3],
            "从整条纸带的最左端看，上带每前进一格，下带编号就减一。留意起点与最左端相隔几格。",
            `下带最左端为 ${n} 号。上带起点距左端 ${first - 1} 个间隔，正对下带 ${n} − ${first - 1} = ${high} 号。这是对应区间的最大编号。`,
          ),
        ],
        steps: [
          `上带从 ${first} 号开始，圈内有 ${width} 格，首尾相隔 ${width - 1} 个间隔。最右一格的编号为 ${first} + ${width} − 1 = ${last}。`,
          `最右一列的两个编号之和为 ${n} + 1 = ${sameColumn}。向左走时上带编号减一，下带编号加一，各列的和不变。上带 ${first} 号正对下带 ${sameColumn} − ${first} = ${high} 号。`,
          `下带从右往左编号，圈内最小编号在右端，正对上带 ${last} 号，算得 ${sameColumn} − ${last} = ${low}。下带区间为 ${low} 至 ${high} 号，核对共 ${high} − ${low} + 1 = ${width} 格。`,
        ],
        stepFigures: [
          tracks("从上带起点开始数，第一格记作 1", [
            ["上带", selected],
            ["圈内次序", top.map((i) => (inside(i) ? String(i - first + 1) : "—"))],
          ]),
          table(
            "同列编号的和固定",
            ["上带", "下带", "和"],
            [
              ["整带右端", [n, 1, sameColumn + "*"]],
              ["圈内左端", [first, high + "*", sameColumn]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [high, "这是下带圈内较大的编号。下带的编号向右递减，再核对圈内右端。"],
          [low - 1, "结果少了一格。两带都从 1 起算，先检查同列编号和，再确认圈选起点已算进格数。"],
          [low + 1, "从这个编号数到圈内最大编号，两端都算也少了一格。再核对圈内格数和间隔数。"],
        ],
      };
    },
  }),
];
