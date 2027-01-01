import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, path } from "./variant-kit.ts";
import { parts, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics09: Topic[] = [
  numeric({
    key: "C09-U01/x-color-history",
    title: "新链逐轮换色，哪些双链一深一浅",
    intro:
      "用两格纸片代表一份双链。按半保留模型，每格表示一条单链。每个旧格都和本轮的一个新格组成一份。旧格保留自己的颜色。一次复制所得的两份还可以看作一对姐妹染色单体，每条姐妹染色单体各含一份双链。",
    boundary:
      "颜色只记单链来源，整轮新格同色。所有后代都计入，没有交换和丢失。只要有一个深格就说这条染色单体有色，这和一份双链中有几个深格是两个问题。D₂、L₂ 是第二轮结束时的深、浅单格数。第三轮新格全深时 b₃ 取 1，全浅时取 0。M₃ 是第三轮深浅各一格的双链数。",
    formula: String.raw`M_3=D_2(1-b_3)+L_2 b_3`,
    task: "先让三轮新格依次为深、浅、浅，观察第二轮的一对姐妹。只改变第三轮的颜色，比较能形成混合双链的旧格数。",
    refs: { slides: [6, 7, 8, 9], zh: [105, 106, 107], en: [241, 242, 243, 245, 269, 270] },
    axes: [
      range("起初全浅", 1, 8, 1, 3, "份"),
      choose("第一轮新格", ["浅", "深"], 1),
      choose("第二轮新格", ["浅", "深"]),
      choose("第三轮新格", ["浅", "深"]),
    ],
    metric: "第三轮结束时一深一浅的双链数",
    solve: ([start, first, second, third]) => {
      const color = (i: number) => (i ? "深" : "浅");
      const d1 = 2 * start * first,
        d2 = d1 + 4 * start * second,
        all = 8 * start;
      const older = third ? all - d2 : d2,
        other = all - older;
      const both = second === 1,
        sisters = both ? 2 : first;
      const why = both
        ? "第二轮每个新格都为深色，两条姐妹各有一个新格。"
        : first
          ? "第一轮的一深一浅分到两条姐妹，第二轮新格均浅，只有继承深格的那条有色。"
          : "前两轮都没有深格，所以两条姐妹均无色。";
      const proof = table(
        "按每份双链的两格归类",
        ["全浅", "一深一浅", "全深", "共计"],
        [
          ["第一轮", [2 * start - d1, d1, 0, 2 * start]],
          ["第二轮", [second ? 0 : 4 * start - d1, second ? 4 * start - d1 : d1, second ? d1 : 0, 4 * start]],
          ["第三轮", [third ? 0 : other, older + "*", third ? other : 0, all]],
        ],
      );
      return {
        prompt: `起初有 ${start} 份全浅双链。按半保留模型，每轮每份拆为两个旧格，每个旧格都保留原色并配上一个新格。三轮新格的颜色依次为${color(first)}、${color(second)}、${color(third)}。每轮都计入全部后代，不发生交换或丢失。第三轮结束时，一深一浅的双链有多少份？填整数。`,
        figure: path("每轮只给新格着色", [
          ["起初", start + " 份全浅"],
          ["第一轮", color(first)],
          ["第二轮", color(second)],
          ["第三轮", color(third)],
        ]),
        answer: older,
        unit: "份",
        tolerance: 0,
        hint: "每轮只增加新格。先统计第二轮末有多少个深格和浅格，再找能与第三轮新格组成混合双链的旧格。",
        guide: [
          decide(
            "把第一轮的任一份复制成两条姐妹，第二轮的两条姐妹都含深格吗？",
            ["都含深格", "至少一条不含"],
            both ? 0 : 1,
            [0, 1, 2],
            "一条姐妹只要含一个深格就能显色。",
            why,
          ),
          decide(
            "第三轮形成混合双链时，旧格应是什么颜色？",
            ["浅", "深"],
            third ? 0 : 1,
            [3],
            "混合双链的两格颜色相反。",
            `第三轮的新格为${color(third)}色，必须和${color(1 - third)}色旧格相配。`,
          ),
        ],
        steps: [
          `第一轮每份都有一个原来的浅格和一个${color(first)}格，一共 ${2 * start} 份。第二轮由其中一份产生一对姐妹，含深格的有 ${sisters} 条。${why}`,
          `第一轮新增 ${2 * start} 格，其中深格有 ${d1} 个。第二轮新增 ${4 * start} 格，其中深格有 ${4 * start * second} 个。算上最初的 ${2 * start} 个浅格，这时共 ${all} 格，深格 ${d1} + ${4 * start * second} = ${d2} 个，浅格 ${all - d2} 个。`,
          `第三轮每个${color(1 - third)}色旧格配一个${color(third)}色新格，正好得到 ${older} 份混合双链。剩余 ${other} 份同色，合计 ${all} 份。`,
        ],
        stepFigures: [
          tracks("第二轮的一对姐妹，左旧右新", [
            ["姐妹甲", ["浅", color(second) + "*"]],
            ["姐妹乙", [color(first), color(second) + "*"]],
          ]),
          parts("第二轮结束时的全部单链", "格", [
            ["浅格", all - d2],
            ["深格", d2],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [2 * all, "这是第三轮末的单链总格数。每两格为一份，还要检查两格是否异色。"],
          ...(other === older
            ? []
            : [[other, "若让旧格与新格同色，得到的是同色双链数。这里需要一深一浅。"] as [number, string]]),
        ],
      };
    },
  }),
  numeric({
    key: "C09-U01/x-new-counts",
    title: "最后一轮新增和累计新增差在哪里",
    intro:
      "每条旧链各配上一条互补的新链。把这两条新链的计数合起来，恰好相当于原来一整份双链的组成。因此，可以先把新增量折成整份，再按每份中某类碱基的个数换算。",
    boundary:
      "从 M 份相同的双链出发，每份含 c 个 C。各轮都完整复制，无丢失或错配。n 表示已完成的轮数。累计新增要扣掉最初的存量，最后一轮新增则要扣掉上一轮末的存量。",
    task: "固定初始份数和组成，先看第 2 轮，再看第 5 轮。切换三种统计范围，找出哪两个数始终只差最初的存量。",
    refs: { slides: [6, 7, 8, 9], zh: [101, 102, 105, 106], en: [240, 241, 242] },
    axes: [
      range("起初份数", 1, 5, 1, 2, "份"),
      range("每份 T", 28, 64, 6, 46, "个"),
      range("完成轮数", 2, 6, 1, 4, "轮"),
      choose("统计范围", ["末轮新增", "累计新增", "终局全部"], 1),
    ],
    metric: "指定范围的 C 个数",
    formula: String.raw`N_{\rm last}=Mc\,2^{n-1},\quad N_{\rm added}=Mc(2^n-1),\quad N_{\rm all}=Mc\,2^n`,
    solve: ([m, t, n, scope]) => {
      const c = 120 - t,
        final = m * 2 ** n,
        prior = final / 2;
      const skip = [prior, m, 0][scope],
        included = final - skip;
      const counts = [prior * c, (final - m) * c, final * c];
      const labels = [`第 ${n} 轮新增`, `前 ${n} 轮累计新增`, `第 ${n} 轮末全部`];
      const reason = [
        `只取末轮，扣掉第 ${n - 1} 轮末已有的 ${prior} 份。`,
        `只取新增，扣掉起初的 ${m} 份。`,
        "终局存量包括起初的所有格子，不用扣除。",
      ][scope];
      const proof = table(
        "同一份记录的三种读法",
        ["折合份数", "每份 C", "C 总数"],
        [
          ["末轮新增", [prior, c, counts[0] + (scope === 0 ? "*" : "")]],
          ["累计新增", [final - m, c, counts[1] + (scope === 1 ? "*" : "")]],
          ["终局全部", [final, c, counts[2] + (scope === 2 ? "*" : "")]],
        ],
      );
      return {
        prompt: `起初有 ${m} 份相同的完整双链 DNA，每份长 120 bp，两条链合计有 ${t} 个 T。按标准配对，每轮全部双链各复制一次，无错配和丢失。求${labels[scope]}的 C 有多少个。填整数。`,
        figure: pairs("起初的组成与计数范围", [
          ["双链", m + " 份"],
          ["每份长度", "120 bp"],
          ["每份 T", t + " 个"],
          ["轮数", n],
          ["要统计的量", labels[scope]],
        ]),
        answer: counts[scope],
        unit: "个",
        tolerance: 0,
        hint: "先分清每份双链中有多少个含 T 的碱基对，再用终局存量扣除不在统计范围内的部分。",
        guide: [
          amount(
            "一整份双链有多少个 C？",
            c,
            "个",
            [1, 2],
            "一个 AT 对含一个 T，其余的 GC 对每对含一个 C。",
            `120 − ${t} = ${c} 个 GC 对，含 ${c} 个 C。`,
          ),
          amount(
            "本次范围折合几整份双链的组成？",
            included,
            "份",
            [0, 3, 4],
            "每轮翻倍。根据范围决定要从终局扣除哪一笔存量。",
            `终局共 ${final} 份。${reason}要计 ${included} 份。`,
          ),
        ],
        steps: [
          `每份有 ${t} 个 AT 对，余下 120 − ${t} = ${c} 个 GC 对，每对各含一个 C。一次复制新增的两条链合计也有 ${c} 个 C。`,
          `份数逐轮翻倍，第 ${n} 轮末共 ${m} × 2${["⁰", "¹", "²", "³", "⁴", "⁵", "⁶"][n]} = ${final} 份。${reason}本次折合 ${final} − ${skip} = ${included} 份。`,
          `每份含 ${c} 个 C，${labels[scope]}的 C 共 ${included} × ${c} = ${counts[scope]} 个。累计新增与终局全部相差起初的 ${m * c} 个。`,
        ],
        stepFigures: [
          parts(
            "一份双链的配对组成",
            "对",
            [
              ["AT", t],
              ["GC", c],
            ],
            [1],
          ),
          table(
            "按轮追踪存量与新增",
            ["存量（份）", "新增（份）"],
            [
              ["起初", [m, "—"]],
              ...Array.from({ length: n }, (_, i): [string, number[]] => [
                `第 ${i + 1} 轮`,
                [m * 2 ** (i + 1), m * 2 ** i],
              ]),
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: counts.flatMap((v, i): [number, string][] =>
          i === scope ? [] : [[v, `这个数对应${labels[i]}的 C。请按“${labels[scope]}”重新确定要扣掉哪部分。`]],
        ),
      };
    },
  }),
  numeric({
    key: "C09-U02/x-last-point",
    title: "两个起点同时展开，最后到达哪里",
    intro:
      "把双向复制画成纸带上从起点向左右展开的色块。相邻起点之间，最后着色的是中点。若是直条，还要检查两头。若首尾相连，跨过零点的那段也有两侧同时靠近。",
    boundary:
      "按固定起点同时开始、各方向等速的理想图计算。色块可在一拍中途相遇，到末端或相遇处停止。全长 L 除以一个起点在 T 拍内可走的总距离 2vT，向上取整给出起点数的下界。这里 v 是单向速度。下界没有考虑位置，还须逐段检查。",
    task: "把两个起点靠向同一侧，观察哪段最晚着色。保持坐标不变，改成环形，看看跨过零点的空段怎样计时。",
    refs: { slides: [11, 12, 13], zh: [108], en: [263, 264, 270, 272] },
    axes: [
      range("起点甲坐标", 10, 34, 4, 14),
      range("起点乙坐标", 63, 87, 4, 67),
      range("单向速度", 3, 7, 1, 5, "格/拍"),
      choose("纸带形状", ["直条", "首尾相连"]),
    ],
    metric: "首次全覆盖的整拍数",
    formula: String.raw`t=\left\lceil\frac{D}{v}\right\rceil,\qquad N\geq\left\lceil\frac{L}{2vT}\right\rceil`,
    solve: ([a, b, speed, ring]) => {
      const gap = b - a,
        right = 100 - b,
        outside = a + right;
      const mid = gap / 2,
        outer = ring ? outside / 2 : Math.max(a, right);
      const d = Math.max(mid, outer),
        answer = Math.ceil(d / speed);
      const capacity = 2 * speed * 5,
        minimum = Math.ceil(100 / capacity);
      const shape = ring ? "环形，刻度 0 与 100 重合" : "直条，刻度 0 和 100 是两个端点";
      const compare = ring
        ? `跨零点还有 ${right} + ${a} = ${outside} 格，两侧分担，最远要走 ${outer} 格。`
        : `左端距甲 ${a} 格，右端距乙 100 − ${b} = ${right} 格。两头都只能从一侧着色，较远的一头要走 ${outer} 格。`;
      const proof = table(
        "哪一拍能到达最远处",
        ["单向可走", "需走（格）", "全部到达"],
        [
          [`第 ${answer - 1} 拍`, [(answer - 1) * speed, d, "否"]],
          [`第 ${answer} 拍`, [answer * speed, d, "是*"]],
        ],
      );
      return {
        prompt: `纸带全长 100 格，形状为${shape}。刻度 ${a} 和 ${b} 处同时开始着色，每个起点都向两侧展开，单向速度为每拍 ${speed} 格，遇到端点或另一色块就停止。每拍结束检查一次。先用 5 拍估算覆盖总量，再按图中位置判断，第几拍末首次全部着色？填整数。`,
        figure: pairs("纸带上的两处起点", [
          ["全长", "100 格"],
          ["甲", a],
          ["乙", b],
          ["单向速度", speed + " 格/拍"],
          ["形状", ring ? "环形" : "直条"],
          ["另作比较", "5 拍"],
        ]),
        answer,
        unit: "拍",
        tolerance: 0,
        hint: "找离最近起点最远的位置。中间一段从两侧靠近，两端或跨零点的那段要按形状分别看。",
        guide: [
          amount(
            "仅按覆盖总量，5 拍内盖满纸带的起点数下界是多少？",
            minimum,
            "个",
            [0, 3, 5],
            "单向速度乘以 5，再把两个方向的行程合在一起。总量不够时必须向上取整。",
            `一个起点 5 拍最多覆盖 2 × ${speed} × 5 = ${capacity} 格。100 ÷ ${capacity} 向上取整为 ${minimum}，达到这个数也要检查位置。`,
          ),
          decide(
            "取整前，甲直接向右到乙这一段的完成时刻是否严格晚于外侧所有位置？",
            ["是", "否"],
            mid > outer ? 0 : 1,
            [0, 1, 2, 4],
            "将甲乙间距的一半和外侧最远的路程比较。",
            `中间最远 ${mid} 格。${compare}`,
          ),
        ],
        steps: [
          `先看总量。5 拍内一个起点最多覆盖 ${capacity} 格，要覆盖 100 格，起点数至少为 ${minimum}。图中有两个起点，${minimum > 2 ? "总量已知不足。" : "还须检查色块是否过早相遇或到端。"}`,
          `甲向右到乙共 ${b} − ${a} = ${gap} 格，最远需走一半，即 ${mid} 格。${compare}故全图最远距离 D 为 ${d} 格。`,
          `用 D 除以单向速度 ${speed} 格/拍，再向上取整。${answer - 1} 拍最多走 ${(answer - 1) * speed} 格，${answer} 拍能走 ${answer * speed} 格，故第 ${answer} 拍末首次全部着色。`,
        ],
        stepFigures: [
          table(
            "忽略重叠和端点的 5 拍总行程",
            ["一个起点", "两个起点", "需覆盖"],
            [["格数", [capacity, capacity * 2, 100]]],
          ),
          table(
            "每段最远处距最近起点多少格",
            ["段长", "最远距离"],
            [
              ["甲到乙", [gap, mid + (mid > outer ? "*" : "")]],
              ...(ring
                ? [["跨零点", [outside, outer + (outer > mid ? "*" : "")]] as [string, (number | string)[]]]
                : [
                    ["左端", [a, a + (a === d ? "*" : "")]] as [string, (number | string)[]],
                    ["右端", [right, right + (right === d ? "*" : "")]] as [string, (number | string)[]],
                  ]),
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            Math.floor(d / speed) + (d % speed === 0 ? 1 : 0),
            d % speed === 0
              ? "整拍末恰好到达，不能再多等一拍。"
              : "舍去小数会遗漏最后一段。应找第一次能够走完最远距离的整拍。",
          ],
          [Math.ceil(100 / speed), "这是单个方向走完全长的拍数。纸带上有两个起点，且每个起点同时向两侧展开。"],
        ],
      };
    },
  }),
  numeric({
    key: "C09-U02/x-separate-runs",
    title: "两段各自起步，余下的格子能合并吗",
    intro:
      "把复制叉旁的新链画成两条轨道。前导链用一整条表示，滞后链用几段短条表示，每一短条对应一个冈崎片段，都有自己的起步标记。两条分段轨道长 L₁、L₂，每片至多 b 格，各自向上取整。若还要统计连续轨道，再加上对应的起步数 s。",
    boundary:
      "只有已知每片长度上限时，才能据此算出片数的下界。若给的是平均长度，只能估计。末端错配涉及校对，缺格涉及补缺，相邻格齐全但骨架未连涉及连接，三种标记都不另算作片段起步。",
    task: "分别给两张图的分段轨道计数，再把长度相加后试算。改变每片上限，找出合并计算刚好相同和少算一片的情形。",
    refs: { slides: [13, 14], zh: [109, 110, 111], en: [250, 251, 259, 270, 273], guide: [142, 143] },
    axes: [
      range("甲图分段轨道", 31, 55, 4, 43, "格"),
      range("乙图分段轨道", 36, 60, 4, 56, "格"),
      range("每片至多", 8, 20, 4, 16, "格"),
      choose("起步统计", ["只数分段", "含连续轨道"], 1),
    ],
    metric: "图中至少需要的起步标记数",
    formula: String.raw`S=\left\lceil L_1/b\right\rceil+\left\lceil L_2/b\right\rceil+s`,
    solve: ([a, b, limit, include]) => {
      const na = Math.ceil(a / limit),
        nb = Math.ceil(b / limit),
        extra = include * 2;
      const pooled = Math.ceil((a + b) / limit),
        pieces = na + nb,
        answer = pieces + extra;
      const tailA = a - (na - 1) * limit,
        tailB = b - (nb - 1) * limit;
      const scope = include ? "两张图上全部轨道" : "两张图上仅分段轨道";
      const proof = table(
        "逐图核对起步下界",
        ["片数", "另计连续", "本图合计"],
        [
          ["甲", [na, include, na + include]],
          ["乙", [nb, include, nb + include]],
          ["两图", [pieces, extra, answer + "*"]],
        ],
      );
      return {
        prompt: `甲、乙两张独立纸带图各有一条连续轨道和一条分段轨道。分段轨道分别长 ${a} 格和 ${b} 格。每片含 1 至 ${limit} 格，各段恰好铺满所在轨道，不重叠也不跨图。每片各有一个起步标记。连续轨道各有一个起步标记。按题意统计${scope}，合计至少有几个起步标记？填整数。`,
        figure: pairs("两张独立纸带的读数", [
          ["甲分段", a + " 格"],
          ["乙分段", b + " 格"],
          ["每片上限", limit + " 格"],
          ["连续轨道", "每图一条"],
          ["计数口径", include ? "全部" : "只数分段"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "分别考虑一张图里少用一片能否盖满。两图算完，再看是否还要计入连续轨道。",
        guide: [
          amount(
            "只看甲图，分段轨道至少分几片？",
            na,
            "片",
            [0, 2],
            "每片不能超过上限，哪怕只剩一格也要独占一片。",
            `${na - 1} 片至多占 ${(na - 1) * limit} 格，还差 ${tailA} 格，所以至少有 ${na} 片。`,
          ),
          decide(
            "合并长度后只向上取整一次，这次会少算片数吗？",
            ["会少算", "恰好相同"],
            pooled < pieces ? 0 : 1,
            [0, 1, 2],
            "比较两图最后一片所占的格数之和与一片上限。",
            `前面的片都按上限画，最后两片分别占 ${tailA}、${tailB} 格。它们合计${pooled < pieces ? "不超过" : "超过"} ${limit} 格，合并计算${pooled < pieces ? "会少算一片" : "这次恰好一样"}。`,
          ),
        ],
        steps: [
          `甲图用 ${na - 1} 片至多盖 ${(na - 1) * limit} 格，余下 ${tailA} 格还要一片，故至少 ${na} 片。乙图同理，${b} = ${nb - 1} × ${limit} + ${tailB}，至少 ${nb} 片。`,
          `不能跨图拼接，分段轨道合计至少 ${na} + ${nb} = ${pieces} 片。若先把两段相加再除以 ${limit}，向上取整为 ${pooled}，${pooled === pieces ? "这次与逐图结果一致。" : "少算了一个起步。"}`,
          `${include ? "两条连续轨道各计一次，还要加 2 个。" : "只数分段轨道，连续轨道不计入。"}起步标记最少为 ${pieces} + ${extra} = ${answer} 个。`,
        ],
        stepFigures: [
          table(
            "每图保留自己的最后一片",
            ["前面片数", "前面格数", "末片格数"],
            [
              ["甲", [na - 1, (na - 1) * limit, tailA + "*"]],
              ["乙", [nb - 1, (nb - 1) * limit, tailB + "*"]],
            ],
          ),
          table(
            "比较两种算法",
            ["逐图取整", "合并取整", "相差"],
            [["片数", [pieces + "*", pooled, pieces - pooled]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            pieces + 2 - extra,
            include
              ? "只数了分段轨道。另有两条连续轨道各起步一次。"
              : "这会把连续轨道也算进去。题中只数分段轨道。",
          ],
          [
            pooled < pieces ? pooled + extra : 2 * pieces + extra,
            pooled < pieces
              ? "两图分开的余量不能拼在同一片里。分别向上取整，再合计。"
              : "每图只有一条分段轨道。另一条是连续轨道，不要把片数乘二。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C09-U03/x-aligned-blocks",
    title: "对齐两张记录后，给定的解释能成立吗",
    intro:
      "把初生 RNA 与成熟本按来源对齐。整个内部块缺席可由剪接解释，末端多出的非模板部分要另看加尾。若保留块中同一位置的内容变了，即使长度没变，也要考虑 RNA 编辑。",
    boundary:
      "编号代表来源唯一的块，符号代表已核对的位置。只比较整块剪接、末端加尾和不改长度的同位编辑，忽略帽和记录误差。只有完整对齐且内部空段彼此分开时，才可按空段数读出图中缺了几段。",
    task: "让尾长恰好抵消内部缺失，再改变第 3 块的记号。先只允许剪接，之后允许加尾，找出仍解释不了的现象。",
    refs: { slides: [19, 20, 21], zh: [343, 344, 391, 392], en: [290, 291, 292, 299, 300, 301] },
    axes: [
      choose("内部缺失", ["仅第 2 块", "第 2 和 4 块"], 1),
      choose("第 3 块记号", ["同为圆", "圆变三角", "未核对"]),
      choose("非模板尾", ["无尾", "补足原长"], 1),
      choose("允许的解释", ["仅剪接", "剪接和可选加尾"]),
    ],
    solve: ([two, mark, tail, allowTail]) => {
      const missing = two ? 20 : 11,
        extra = tail ? missing : 0,
        final = 70 - missing + extra;
      const change = mark === 1,
        tailConflict = tail === 1 && allowTail === 0;
      const reject = change || tailConflict;
      const model = allowTail ? "剪接和可选的加尾" : "仅有剪接";
      const gap = two ? "第 2 和第 4 块" : "第 2 块";
      const detail = ["第 3 块同一位置仍为圆形。", "第 3 块的圆形变成三角形。", "第 3 块对应位置没有核对。"][
        mark
      ];
      const sign = ["3○", "3△", "3?"][mark];
      const comparison = change
        ? "同一个保留位置从圆形变成三角形，剪接和加尾都不能改写这一格，需考虑编辑。"
        : mark === 2
          ? "该位置未核对，既不能说发生了编辑，也不能排除编辑。"
          : "已核对的位置没有变化，看不出必须引入编辑的证据。";
      const end = tailConflict
        ? "末端另有非模板尾，单靠剪接不能增加这段。"
        : tail
          ? "模型允许加尾，可以解释额外的末端部分。"
          : "没有额外尾段，末端与假设相容。";
      const result = reject
        ? `可以排除“${model}”。${tailConflict ? "非模板尾需要额外解释。" : ""}${change ? "保留块内部还有同位变化。" : ""}`
        : `不能排除“${model}”，但相容并不证明只发生过这些变化。`;
      const proof = table(
        "逐项核对假设",
        ["观察", "能否解释"],
        [
          ["内部缺失", [missing + " 格", "能"]],
          ["末端增加", [extra + " 格", tailConflict ? "不能*" : "能"]],
          ["保留位置", [["相同", "改变", "未知"][mark], change ? "不能*" : mark === 2 ? "待核对" : "能"]],
        ],
      );
      return {
        prompt: `初生 RNA 图中 5 个有唯一编号的块依次长 16、11、20、9、14 格。成熟图中${gap}缺席，其余块保留原长，${extra ? "另有 " + extra + " 格非模板尾" : "没有非模板尾"}。${detail}只考虑整块剪接、末端加尾和同位记号改变，已记录的内容准确。现有观察能排除“${model}”吗？`,
        figure: tracks("同列同来源，横线表示缺席", [
          ["初生", ["1", "2", "3○", "4", "5", "—"]],
          ["成熟", ["1", "—", sign, two ? "—" : "4", "5", tail ? "尾" : "—"]],
        ]),
        check: {
          ask: `“${model}”与记录有明确矛盾吗？`,
          options: ["有矛盾", "尚无矛盾"],
          answer: reject ? 0 : 1,
          why: end + comparison,
        },
        steps: [
          `初生图共 70 格。对齐后有 ${two ? 2 : 1} 个内部空段，缺${gap}，共 ${missing} 格。剪接可解释这部分，留下 ${70 - missing} 格。`,
          `再算末端，${70 - missing} + ${extra} = ${final} 格。${tail ? "总长刚好恢复，但增加和缺失发生在不同位置。" : ""}${end}`,
          comparison + result,
        ],
        stepFigures: [
          tracks("先圈出成熟图中缺席的来源块", [
            ["来源", ["1", "2*", "3", two ? "4*" : "4", "5"]],
            ["成熟", ["1", "—", "3", two ? "—" : "4", "5"]],
          ]),
          table(
            "把内部缺失和加尾分开",
            ["原长", "缺失", "另加", "总长"],
            [["格数", [70, missing, extra, final + "*"]]],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C09-U03/x-reading-span",
    title: "从成熟本的两端找回翻译边界",
    intro:
      "对齐一段转录区的示意图，成熟 RNA 的 5′ 到 3′ 方向与编码链同向，与模板链反向。先用箭头找对候选图，再从总长中扣掉额外尾段和两端非翻译区，才知道读框占多少格。",
    boundary:
      "假设成熟本只有一个完整读框，所给两端边界准确。起始组贡献一个残基，首个同框终止组占三格却不贡献残基。其他读框的停号不能截断这条记录。若只知全长，通常推不出初译长度。",
    task: "保持成熟本总长、尾长和 3′ 非翻译区不变，翻转读向。比较所选模板、扣除的 5′ 区和初译长度怎样一起改变。",
    refs: { slides: [18, 19, 20, 21], zh: [392, 393, 415], en: [300, 333], guide: [146] },
    axes: [
      range("成熟本全长", 211, 271, 3, 241, "格"),
      range("其中的尾长", 10, 28, 3, 19, "格"),
      range("3′ 非翻译区", 18, 42, 6, 30, "格"),
      choose("成熟本的 5′ 端", ["在左", "在右"]),
    ],
    metric: "未加工的初译产物残基数",
    formula: String.raw`n=\frac{L-t-U_{5'}-U_{3'}}{3}-1`,
    solve: ([length, tail, u3, leftward]) => {
      const u5 = leftward ? 33 : 18,
        body = length - tail,
        span = body - u5 - u3;
      const groups = span / 3,
        answer = groups - 1;
      const template = leftward ? "上链" : "下链",
        coding = leftward ? "下链" : "上链";
      const direction = leftward ? "向左" : "向右",
        side = leftward ? "右端" : "左端";
      const why = `从${side}的 5′ 出发，${direction}读到 3′。${coding}与它同向，所以反向的${template}是模板。`;
      const proof = table(
        "把各段拼回成熟本",
        ["5′ 区", "有义区", "终止组", "3′ 区及尾"],
        [
          ["格数", [u5, 3 * answer, 3, u3 + tail]],
          ["残基数", [0, answer + "*", 0, 0]],
        ],
      );
      return {
        prompt: `对齐图中，上链的 5′ 到 3′ 向右，下链相反。成熟本的 5′ 在${side}，总长 ${length} 格，含非模板尾 ${tail} 格，不计帽。两种候选读向中，向右时 5′ 非翻译区长 18 格，向左时长 33 格。3′ 非翻译区均长 ${u3} 格，不含尾。中间只有一个完整读框，从起始组到首个同框终止组末端，每组三格。初译产物未经加工，有多少个残基？填整数。`,
        figure: pairs("读向和两端的候选记录", [
          ["上链 5′→3′", "向右"],
          ["下链 5′→3′", "向左"],
          ["成熟本 5′", side],
          ["向右的 5′ 区", "18 格"],
          ["向左的 5′ 区", "33 格"],
          ["3′ 区", u3 + " 格"],
          ["非模板尾", tail + " 格"],
          ["全长", length + " 格"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先确定读向，选对应的 5′ 区。尾段和 3′ 非翻译区分别扣除，最后检查终止组。",
        guide: [
          decide(
            "按图中的方向，哪一条是转录模板链？",
            ["上链", "下链"],
            leftward ? 0 : 1,
            [0, 1, 2],
            "沿 5′ 到 3′ 比较箭头。模板链的箭头与成熟本相反。",
            why,
          ),
          amount(
            "从起始组到终止组末端一共多少格？",
            span,
            "格",
            [2, leftward ? 4 : 3, 5, 6, 7],
            "全长依次扣除尾、所选方向的 5′ 区和 3′ 区。",
            `${length} − ${tail} − ${u5} − ${u3} = ${span} 格，已包括终止组。`,
          ),
        ],
        steps: [
          why + `选${direction}的记录，5′ 非翻译区长 ${u5} 格。`,
          `先扣尾段，${length} − ${tail} = ${body} 格。再扣两端非翻译区，${body} − ${u5} − ${u3} = ${span} 格。`,
          `${span} ÷ 3 = ${groups} 组。首组计入，末组只表示终止，共 ${groups} − 1 = ${answer} 个残基。复算全长为 ${u5} + ${3 * answer} + 3 + ${u3 + tail} = ${length} 格。`,
        ],
        stepFigures: [
          tracks("从 5′ 端沿箭头核对方向", [
            ["上链", ["5′", leftward ? "→*" : "→", "3′"]],
            ["下链", ["3′", leftward ? "←" : "←*", "5′"]],
            ["成熟本", leftward ? ["3′", "←", "5′"] : ["5′", "→", "3′"]],
          ]),
          parts(
            "全长的四个组成部分",
            "格",
            [
              ["5′ 区", u5],
              ["含终止的读框", span],
              ["3′ 区", u3],
              ["尾", tail],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [groups, "这是含终止组的组数。终止本身不贡献残基。"],
          [
            answer + (leftward ? 5 : -5),
            "采用相反读向的 5′ 区会相差 15 格，也就是 5 组。先核对成熟本的 5′ 在哪边。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C09-U04/x-phase-cycle",
    title: "能装下多少种含义，几步回到原位",
    intro:
      "容量和读组周期回答两个问题。每格有 q 种选择，连续 k 格的写法数为 q 的 k 次方。纸带的图案若每 p 格重复一次，每读一组就跨过 k 格，看累计跨距何时第一次是 p 的倍数。把 p 除以它与 k 的最大公约数，也能算出回到原位的步数 r。",
    boundary:
      "这是一套虚构的等长符号规则，题目特意选能容纳所有含义的最短组长。容量只能给出下界，不能证明自然界按几格一读。回到同一图案位置也不代表读过同样多种不同产物。",
    task: "每格用 3 种符号，记录 26 种含义，图案每 4 格重复。把起始信号从兼用改为独占，比较最短组长和回到原位的步数。",
    refs: { slides: [26, 30, 31, 32], en: [324, 325, 332, 333] },
    axes: [
      range("每格符号种数", 2, 5, 1, 3, "种"),
      range("普通含义", 12, 30, 1, 26, "种"),
      choose("专用写法", ["仅终止", "起止各一"]),
      range("图案周期", 2, 8, 1, 4, "格"),
    ],
    metric: "起始刻度首次重合时已读的组数",
    formula: String.raw`k=\min\{j\ge1:q^j\ge N\},\qquad r=\frac{p}{\gcd(p,k)}`,
    solve: ([q, ordinary, separate, p]) => {
      const needed = ordinary + 1 + separate;
      let k = 1;
      while (q ** k < needed) k++;
      const suffix = ["", "¹", "²", "³", "⁴", "⁵"];
      const positions = [0];
      do {
        positions.push((positions.at(-1)! + k) % p);
      } while (positions.at(-1) !== 0);
      const answer = positions.length - 1;
      const rule = separate ? "起始和终止各另占一种写法" : "起始兼用一种普通写法，只有终止另占一种";
      const proof = tracks("从零步开始追踪下一组的位置", [
        ["已读组数", positions.map((_, i) => i + (i === answer ? "*" : ""))],
        ["累计格数", positions.map((_, i) => String(i * k))],
        ["下组刻度", positions.map((v) => (v === 0 ? "0*" : String(v)))],
      ]);
      return {
        prompt: `虚构符号表每格可用 ${q} 种符号，每格独立、允许重复，不同含义必须用不同写法。有 ${ordinary} 种普通含义，${rule}。所有组等长，选能容纳全部含义的最短组长。纸带图案每 ${p} 格重复，刻度从 0 到 ${p - 1}。从 0 开始连续按组读，不重叠、不停顿。读完几组后，下一组的起点首次回到刻度 0？填正整数。`,
        figure: pairs("符号表和图案刻度", [
          ["每格选择", q + " 种"],
          ["普通含义", ordinary + " 种"],
          ["专用写法", separate ? "起止各一" : "只有终止"],
          ["图案周期", p + " 格"],
          ["起始刻度", 0],
        ]),
        answer,
        unit: "组",
        tolerance: 0,
        hint: "先逐格增加组长，直到写法足够。再按这个组长在循环刻度上前进，数回到起点前走了几步。",
        guide: [
          amount(
            "至少要区分多少种写法？",
            needed,
            "种",
            [1, 2],
            "专用信号另占写法，兼用的起始信号不重复计入。",
            `${ordinary} + ${1 + separate} = ${needed} 种。`,
          ),
          decide(
            "只考虑容量，三格够用吗？",
            ["够用", "不够"],
            q ** 3 >= needed ? 0 : 1,
            [0, 1, 2],
            "三格的写法数等于每格选择数相乘。",
            `${q}³ = ${q ** 3}，${q ** 3 >= needed ? "达到" : "未达到"}所需的 ${needed} 种。`,
          ),
        ],
        steps: [
          `普通含义有 ${ordinary} 种，另计 ${1 + separate} 种专用写法，共需 N = ${needed} 种。`,
          `${q}${suffix[k - 1]} = ${q ** (k - 1)} 种还不够，${q}${suffix[k]} = ${q ** k} 种已足够，所以最短组长 k 为 ${k} 格。`,
          `每次跨 ${k} 格，越过 ${p - 1} 后从 0 接着数。刻度依次为 ${positions.join(" → ")}。第一处重复的 0 对应 ${answer * k} 格，正好是 ${p} 的 ${(answer * k) / p} 倍，共读 ${answer} 组。`,
        ],
        stepFigures: [
          parts("需要区分的写法", "种", [
            ["普通", ordinary],
            ["专用", 1 + separate],
          ]),
          table(
            "逐格比较容量",
            ["写法数", "够用吗"],
            Array.from({ length: k }, (_, i) => [`${i + 1} 格`, [q ** (i + 1), i === k - 1 ? "够*" : "不够"]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[answer + 1, "起点是第零步。记录里包含出发时的刻度，要数相邻记录之间走了几步。"]],
      };
    },
  }),
  reason({
    key: "C09-U04/x-reader-coverage",
    title: "每种写法都能认，就一定带对了吗",
    intro:
      "简并指同一含义有多种密码子写法。摆动指一种转运 RNA 在允许范围内能识别多种写法，涉及密码子的第三位。识别哪几种写法和实际携带什么，来自两项不同的记录。",
    boundary:
      "四个编号只代表同一含义的四种抽象写法，卡片代表读者，图形表示所带类别。仅按题给关系判读。覆盖有重叠时，不能用写法数除以单张卡的最大覆盖数来断定需要多少种读者。",
    task: "先让四种写法都能被认出，再把甲卡所带的圆换成方。分别检查认位覆盖和每次带回的类别。最后撤去只认第四格的卡。",
    refs: { slides: [33, 34, 35, 36, 37], zh: [377, 378], en: [328, 329, 332], guide: [152] },
    axes: [
      choose("甲卡认位", ["1、2、3", "1、2", "2、3"]),
      choose("丙卡记录", ["有丙卡", "无丙卡"]),
      choose("甲卡携带", ["圆", "方"], 1),
      choose("核对事项", ["认位全覆盖", "全覆盖且无错"], 1),
    ],
    solve: ([mode, absent, wrong, strict]) => {
      const first = [
        [1, 2, 3],
        [1, 2],
        [2, 3],
      ][mode];
      const cargo = wrong ? "方" : "圆";
      const readers = [first, [2, 3], ...(absent ? [] : [[4]])];
      const cells = [1, 2, 3, 4];
      const hits = cells.map((x) => readers.filter((set) => set.includes(x)).length);
      const missing = cells.filter((x) => hits[x - 1] === 0);
      const complete = missing.length === 0;
      const valid = complete && (!strict || !wrong);
      const claim = strict ? "四种写法都有人认，且每一种允许的读法都带回圆" : "四种写法各有至少一张卡能认";
      const coverage = complete
        ? "四列都有记录，没有漏认。"
        : `第 ${missing.join("、")} 列没有卡能认，其他列重复认位也补不上。`;
      const load = wrong
        ? `甲卡能认 ${first.join("、")}，但带回方。这些位置即使还有别的卡能带回圆，也不能保证每次都对。`
        : "所有卡都带圆，凡是有人认的位置都不会带错。";
      const count = !complete
        ? "现有卡不能覆盖四列。"
        : mode === 0
          ? "只看认位，甲和丙两张已覆盖全部，乙的覆盖与甲重叠。"
          : "只看认位，第 1、3、4 列各有唯一的读者，三张卡缺一不可。";
      const result = !complete
        ? "存在无人识别的写法，不能通过覆盖检查。"
        : !strict
          ? "四种写法都有读者。覆盖判断不取决于卡上携带的类别。"
          : wrong
            ? "认位已经齐全，但甲卡会带回错误的类别。"
            : "四种写法都能认，所有允许的读法也都带回圆。";
      const proof = table(
        "逐列核对认位和携带",
        ["1", "2", "3", "4"],
        [
          ["读者数", hits.map((h) => h || "0*")],
          [
            "所带类别",
            cells.map((x, i) =>
              !hits[i] ? "—" : wrong && first.includes(x) ? (hits[i] > 1 ? "圆或方*" : "方*") : "圆",
            ),
          ],
        ],
      );
      return {
        prompt: `四种编号写法都表示圆。甲卡能认 ${first.join("、")}，带${cargo}。乙卡能认 2、3，带圆。${absent ? "只有这两张卡。" : "另有丙卡只认 4，带圆。"}可以重复用卡，任何能认该格的卡都可能读到它。能否断定“${claim}”？`,
        figure: table(
          "每张卡的两项记录",
          ["能认的编号", "携带"],
          [
            ["甲", [first.join("、"), cargo]],
            ["乙", ["2、3", "圆"]],
            ["丙", absent ? ["—", "—"] : ["4", "圆"]],
          ],
        ),
        check: {
          ask: `能确认“${claim}”吗？`,
          options: ["能确认", "不能确认"],
          answer: valid ? 0 : 1,
          why: coverage + load + (strict ? "本题同时要求覆盖和携带正确。" : "本题只问认位。"),
        },
        steps: [
          `先忽略所带类别，逐列数能认的卡。四列的读者数依次为 ${hits.join("、")}。${coverage}`,
          count + load,
          `本题${strict ? "两项都要核对" : "只看有没有卡能认"}。${result}`,
        ],
        stepFigures: [
          table(
            "只看每张卡能认哪一列",
            ["1", "2", "3", "4"],
            readers.map((set, i) => [["甲", "乙", "丙"][i], cells.map((x) => (set.includes(x) ? "能*" : "—"))]),
          ),
          table(
            "在每个认位处填入所带类别",
            ["1", "2", "3", "4"],
            readers.map((set, i) => [
              ["甲", "乙", "丙"][i],
              cells.map((x) => (set.includes(x) ? (i === 0 ? cargo + "*" : "圆") : "—")),
            ]),
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C09-U05/x-mass-basis",
    title: "平均质量指游离单体还是链内残基",
    intro:
      "未加工的单条线性肽链有 n 个残基，只含 n − 1 个肽键。第一种算法用游离单体均值 m，每个肽键要在质量账上扣去一份水，求得链质量 M₁。第二种算法用整链质量按残基均摊的值 m，链质量 M₂ 就等于 n 乘以 m。",
    boundary:
      "把题给质量看作精确的课堂数值，连接造成的质量差按每处 18 Da 计。若只给近似均值或链经过加工，通常只能估计。这里求的是指定读框跨度，不能据此补出非翻译区和成熟本全长。",
    task: "总质量和平均值都不改，只切换平均值的含义。比较反推的残基数，再看看是否计入终止组会改变哪个量。",
    refs: { slides: [41, 42, 43], zh: [372], guide: [136], en: [331, 332] },
    // 126 + 756j 在两种约定下分别对应 1 + 7j 和 1 + 6j 个残基。
    axes: [
      range("整链质量", 2394, 15246, 756, 4662, "Da"),
      choose("126 Da 的含义", ["游离单体均值", "整链按残基均摊"]),
      choose("报告范围", ["仅有义组", "含一个终止组"], 1),
    ],
    metric: "所报范围的核苷酸格数",
    formula: String.raw`M_1=nm-18(n-1),\qquad M_2=nm`,
    solve: ([mass, shared, stop]) => {
      const freeCount = (mass - 18) / 108,
        sharedCount = mass / 126;
      const n = shared ? sharedCount : freeCount,
        answer = 3 * (n + stop);
      const scope = stop ? "从起始组首格到终止组末格" : "仅编码残基的所有有义组";
      const basis = shared ? "整链质量除以残基数所得的均摊值" : "组成这条链的游离单体平均质量";
      const setup = shared
        ? "126 Da 已把连接的影响计入平均值，不能再扣一次水的质量。"
        : "若先按游离单体求和，每个肽键少 18 Da。n 个残基有 n − 1 个肽键，总质量为 126n − 18(n − 1) = 108n + 18 Da。";
      const calculation = shared
        ? `直接均分，${mass} ÷ 126 = ${n} 个残基。`
        : `先减去常数项，再除以 108，得到 (${mass} − 18) ÷ 108 = ${n} 个残基。`;
      const proof = table(
        "将两种解释分别代回总质量",
        ["残基数", "先乘 126", "另扣质量", "整链 Da"],
        [
          ["游离均值", [freeCount + (shared ? "" : "*"), freeCount * 126, (freeCount - 1) * 18, mass]],
          ["整链均摊", [sharedCount + (shared ? "*" : ""), sharedCount * 126, 0, mass]],
        ],
      );
      return {
        prompt: `虚构记录中，一条未加工的线性肽链质量为 ${mass} Da。${basis}为 126 Da，连接前后的质量差按每个肽键 18 Da 计，题给数值均视作精确。每个残基对应三格，另有一个不编码残基的三格终止组。求${scope}的长度。每格为一个核苷酸，填整数。`,
        figure: pairs("读清这张质量表的口径", [
          ["总质量", mass + " Da"],
          ["平均值", "126 Da"],
          ["平均对象", shared ? "整链均摊" : "游离单体"],
          ["每处质量差", "18 Da"],
          ["范围", stop ? "含终止" : "仅有义组"],
        ]),
        answer,
        unit: "格",
        tolerance: 0,
        hint: "先按给定平均质量的定义列总质量等式。求出残基数之后，再考虑终止组。",
        guide: [
          decide(
            "用残基数 n 表示总质量，整理后 n 的系数是多少？",
            ["108 Da", "126 Da"],
            shared ? 1 : 0,
            [1, 2, 3],
            "若要扣除连接差额，被减去的是 18 乘以 n − 1。",
            setup,
          ),
          amount(
            "这条链有多少个残基？",
            n,
            "个",
            [0, 1, 2, 3],
            "检查常数项。整链均摊时无需另扣质量差。",
            calculation,
          ),
        ],
        steps: [
          setup,
          calculation,
          `有义组占 ${n} × 3 = ${n * 3} 格。${stop ? "另计终止组的 3 格" : "终止组在本题范围外"}，所求长度为 ${answer} 格。反算时应选质量表里与题意相符的一行。`,
        ],
        stepFigures: [
          table(
            "质量式中两项的来源",
            ["n 的系数", "常数项"],
            [["Da", [shared ? "126*" : "108*", shared ? 0 : 18]]],
          ),
          proof,
          parts(
            "读框内两类格子",
            "格",
            [
              ["有义组", n * 3],
              ["终止组", 3],
            ],
            stop ? [0, 1] : [0],
          ),
        ],
        proof: table(
          "从所报格数还原整链质量",
          ["所报格数", "残基数", "另扣 Da", "总质量 Da"],
          [[shared ? "均摊" : "游离", [answer + "*", n, shared ? 0 : (n - 1) * 18, mass]]],
        ),
        pitfalls: [
          [
            3 * (shared ? freeCount : sharedCount) + 3 * stop,
            shared
              ? "这会再次扣去已经计入均值的质量差。用整链均摊值时应直接相除。"
              : "直接相除会漏掉肽键对应的质量差。连接数比残基数少一。",
          ],
          [
            3 * (n + 1 - stop),
            stop
              ? "本题还要计入终止组。它占三格，但不多出一个残基。"
              : "这个数包含终止组。所求范围只含有义组。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C09-U05/x-ribosome-progress",
    title: "同一张多核糖体图，能直接比较肽长吗",
    intro:
      "多核糖体图表示几颗核糖体同时沿同一条 mRNA 读取。若都从同一组开始，越靠近 3′ 的一颗读过的组越多。起点不同则要各自量路程。另一个容易误读的标记是 S，它表示沉降系数，不能把两个亚基的读数直接相加。",
    boundary:
      "只用经典细菌和真核细胞质核糖体的示意值。30S 与 50S 对应完整的 70S，40S 与 60S 对应完整的 80S。假定两颗均刚移位，标记指向刚读完的有义组，每组贡献一个残基，肽链尚未加工。",
    task: "先核对完整颗粒的图签，再观察共用起点时谁读得更远。改成各用一个起点，看看只凭图中左右顺序会得出什么判断。",
    refs: { slides: [39, 40, 41, 42], zh: [379, 380, 381, 393], en: [312, 313, 318, 319, 332] },
    axes: [
      choose("图中来源", ["细菌", "真核细胞质"]),
      choose("完整核糖体图签", ["70S", "80S", "100S"]),
      choose("起点记录", ["共用起点", "各有起点", "起点缺失"]),
      choose("读向", ["向右", "向左"]),
    ],
    solve: ([kind, label, starts, back]) => {
      const small = kind ? 40 : 30,
        large = kind ? 60 : 50,
        whole = kind ? 80 : 70;
      const source = kind ? "真核细胞质" : "细菌",
        stated = [70, 80, 100][label];
      const matching = whole === stated;
      const known = starts !== 2;
      const a0 = back ? (starts === 1 ? 36 : 100) : 10,
        b0 = back ? 100 : starts === 1 ? 74 : 10;
      const lenA = Math.abs(a0 - 30) + 1,
        lenB = Math.abs(b0 - 80) + 1;
      const longer = known && lenB > lenA;
      const direction = back ? "从右向左" : "从左向右";
      const origin = known
        ? starts === 1
          ? `甲从 ${a0} 开始，乙从 ${b0} 开始`
          : `两颗都从 ${a0} 开始`
        : "两颗的起点均未记录，也不知是否共用起点";
      const identity = `${source}的 ${small}S 与 ${large}S 亚基组成 ${whole}S 核糖体。相加得到 ${small + large}S，会把沉降系数当成可加的质量。图签${matching ? "相符" : "不符"}。`;
      const progress = known
        ? `起始组也计入。甲读过 ${Math.abs(a0 - 30)} + 1 = ${lenA} 组，乙读过 ${Math.abs(b0 - 80)} + 1 = ${lenB} 组，所以${longer ? "乙" : "甲"}的肽链更长。`
        : "起点缺失。两颗可能共用起点，也可能各有起点，仅凭坐标不能比较各自读过的组数。";
      const result =
        matching && longer
          ? "完整核糖体的图签与经典值相符，乙的肽链也更长，两句话都得到支持。"
          : (matching ? "图签相符" : "图签有误") +
            (known ? (longer ? "，乙的肽链确实更长。" : "，实际是甲的肽链更长。") : "，肽长顺序缺少依据。");
      const proof = table(
        "两项图注分别核对",
        ["图注", "由记录得到", "支持吗"],
        [
          ["整颗", [stated + "S", whole + "S", matching ? "是*" : "否*"]],
          [
            "肽长",
            [
              "乙较长",
              known ? (longer ? "乙较长" : "甲较长") : "不能比较",
              longer ? "是*" : known ? "否*" : "未知*",
            ],
          ],
        ],
      );
      return {
        prompt: `一幅${source}的多核糖体图标出 ${small}S 和 ${large}S 两个亚基，完整核糖体的图签写着 ${stated}S。同一条 mRNA 的组号自左向右递增，读取方向是${direction}。${origin}。甲刚读完第 30 组，乙刚读完第 80 组。两颗都刚移位，从各自起点起每组都贡献一个残基，均未终止或加工。图签和“乙的肽链更长”都能确认吗？`,
        figure: table(
          "图中两颗核糖体的标记",
          ["各自起点", "刚读完", "读向", "图签"],
          [
            ["甲", [known ? a0 : "?", 30, back ? "←" : "→", stated + "S"]],
            ["乙", [known ? b0 : "?", 80, back ? "←" : "→", stated + "S"]],
          ],
        ),
        check: {
          ask: "完整核糖体的读数和乙链较长这两项结论都成立吗？",
          options: ["都成立", "不能同时确认"],
          answer: matching && longer ? 0 : 1,
          why: identity + progress,
        },
        steps: [
          identity,
          `沿 5′ 到 3′ ${direction}读。${origin}。${progress}`,
          result + "同一条模板上有多颗核糖体，并不能单独证明存在多个读框。",
        ],
        stepFigures: [
          table(
            "比较亚基和完整核糖体的读数",
            ["小亚基", "大亚基", "整颗"],
            [[source, [small + "S", large + "S", whole + "S*"]]],
          ),
          table(
            "沿各自读向数有义组",
            ["起始", "读至", "残基数"],
            [
              ["甲", [known ? a0 : "?", 30, known ? lenA + "*" : "?"]],
              ["乙", [known ? b0 : "?", 80, known ? lenB + "*" : "?"]],
            ],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C09-U05/x-retained-links",
    title: "加工前后，哪些肽键还在统计范围内",
    intro:
      "初译产物是一条线性链。比较加工前后的图，先找还保留哪些残基，再沿骨架数出几条独立的链。只加一个装饰标签不改变骨架。中间一段缺席时，除了边界上的连接，那一段内部的肽键也离开了统计范围。",
    boundary:
      "图中各段按原次序排列。移出的片段不计入保留产物，两侧没有重新连上，也不另计侧链间的连接。每条保留链都非空。只根据给定的前后两幅图清点。",
    task: "先比较只加标签与在中段后断开，再让中段整个缺席。观察断开处数目和不再计入的肽键数为何可能不同。",
    refs: { slides: [42, 43], zh: [372, 393], guide: [139, 140, 149] },
    axes: [
      range("初译残基数", 68, 92, 4, 76, "个"),
      range("首端不再保留", 0, 12, 3, 9, "个"),
      range("中段长度", 4, 12, 2, 8, "个"),
      choose("中段记录", ["仅加标签", "后缘断开", "整段缺席"], 2),
    ],
    metric: "保留产物的肽键总数",
    formula: String.raw`B=\sum_{i=1}^{s}(n_i-1)=N_{\rm kept}-s`,
    solve: ([total, head, mid, mode]) => {
      const right = total - head - 22 - mid;
      const removed = mode === 2 ? mid : 0;
      const kept = total - head - removed,
        chains = mode ? 2 : 1,
        answer = kept - chains;
      const note = [
        "中段只多了装饰标签，骨架相连",
        "中段后缘处断开，左右两条链都保留",
        "整个中段缺席，左、右段分开保留，未重新连接",
      ][mode];
      const sizes = mode ? [22 + mid - removed, right] : [kept];
      const check = sizes.map((n) => n - 1).join(" + ");
      const explanation =
        mode === 0
          ? "标签没有分开骨架，图中仍是一条链。"
          : mode === 1
            ? "中段后缘断开，但中段仍连在左段上。图中保留两条链。"
            : `中段缺席，两侧没有接合，保留两条链。中段内部的 ${mid - 1} 个肽键也不计。`;
      const proof = table(
        "分别沿保留链清点",
        ["残基数", "肽键数"],
        [
          ...sizes.map((n, i): [string, number[]] => [`链 ${i + 1}`, [n, n - 1]]),
          ["合计", [kept, answer + "*"]],
        ],
      );
      return {
        prompt: `初译时一条线性肽链有 ${total} 个残基。${head ? "首端 " + head + " 个不再保留。其余部分" : "全链"}依次是左段 22 个、中段 ${mid} 个和右段。加工后图中，${note}，其他骨架连接不变。只数保留链内部相邻残基间的肽键，共有多少个？填整数。`,
        figure: pairs("初译链与加工记录", [
          ["初译总数", total],
          ["首端移出", head],
          ["左段", 22],
          ["中段", mid],
          ["中段状态", ["只加标签", "后缘断开", "整段缺席"][mode]],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先划出不再计入的残基。再分别找到每条保留链没有前一个邻居的首残基。",
        guide: [
          amount(
            "初译链的右段有多少个残基？",
            right,
            "个",
            [0, 1, 2, 3],
            "只看原图，先从总数中扣除右段之前的所有残基。",
            `${total} − ${head} − 22 − ${mid} = ${right} 个。中段后来的去留不改变右段本身的长度。`,
          ),
          decide(
            "沿保留骨架能找到几个独立的链首？",
            ["一个", "两个"],
            mode ? 1 : 0,
            [2, 3, 4],
            "只要相邻片段还连着，就属于同一条链。",
            explanation,
          ),
        ],
        steps: [
          `原图右段长 ${total} − ${head} − 22 − ${mid} = ${right} 个残基。按图中去留，保留的残基共 ${total} − ${head} − ${removed} = ${kept} 个。`,
          explanation + `各链残基数为 ${sizes.join("、")}。每条链的首残基都没有前一个邻居。`,
          `从 ${kept} 个残基中扣掉 ${chains} 个链首，得到 ${answer} 个肽键。${chains === 2 ? "逐条相加也得 " + check + " = " + answer + " 个。" : ""}初译时有 ${total - 1} 个，现在少计 ${total - 1 - answer} 个。`,
        ],
        stepFigures: [
          table(
            "逐段核对去留",
            ["首端", "左段", "中段", "右段"],
            [
              ["原有", [head, 22, mid, right]],
              ["保留", [0, 22, mid - removed + "*", right]],
            ],
          ),
          tracks(
            "每行表示一条保留链",
            mode
              ? [
                  ["链 1", mode === 1 ? ["首*", "左段", "中段", "末"] : ["首*", "左段", "末"]],
                  ["链 2", ["首*", "右段", "末"]],
                ]
              : [["链 1", ["首*", "左段", "中段", "右段", "末"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            kept - (mode ? 1 : 2),
            mode
              ? "只扣了一个链首。图中两条保留链需要各扣一次。"
              : "装饰标签不会分开骨架，左段和右段仍通过中段相连。",
          ],
          [
            mode === 2 ? total - head - 3 : kept,
            mode === 2
              ? "若只扣中段两侧断开的连接，会把已移出的中段内部肽键误计进去。"
              : "这是保留残基的数目。每条线性链的肽键数比残基数少一。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C09-U06/x-template-evidence",
    title: "从 RNA 的去向能推回哪些信息",
    intro:
      "先问哪一种聚合酶转录出这类 RNA，再问这段 RNA 是否给另一个产物指定了次序。前者看产物类别，后者要有模板证据。RNA 可以参与催化，即使催化作用明确，也未必是给产物排次序的模板。",
    boundary:
      "这里采用常见动物细胞核内三类 RNA 聚合酶的主要分工，不推广到细胞器或其他体系。箭头只表示次序信息的传递。逆转录的模板仍是 RNA，不能由此倒推出蛋白质向核酸传递次序。",
    task: "先只给出核糖体 RNA 这个名称，再换成 5S 或大前体，比较酶的归属。把另一张图的模板证据换成催化记录，看看箭头还能否保留。",
    refs: {
      slides: [45, 46, 48, 49, 50, 52],
      zh: [368, 369, 388],
      en: [277, 285, 286, 295, 299, 301],
      guide: [137, 140],
    },
    axes: [
      choose("甲的产物", ["主要 rRNA 大前体", "前体 mRNA", "tRNA", "5S rRNA", "未分型 rRNA"], 4),
      choose("甲标注的酶", ["Ⅰ", "Ⅱ", "Ⅲ"]),
      choose("乙的作用", ["规定肽链次序", "催化 RNA 加工", "规定 DNA 次序"]),
      choose("乙标注的箭头", ["RNA → 蛋白质", "RNA → DNA"]),
    ],
    solve: ([product, enzyme, role, arrow]) => {
      const ids = ["Ⅰ", "Ⅱ", "Ⅲ"];
      const label = [
        "含 18S、5.8S 和 28S 来源段的共同前体",
        "前体 mRNA",
        "tRNA",
        "5S rRNA",
        "未说明具体种类的 rRNA",
      ][product];
      const expected = [0, 1, 2, 2, -1][product],
        unknown = expected < 0;
      const matched = expected === enzyme;
      const possible = unknown && enzyme !== 1;
      const assignment = unknown ? "Ⅰ 或 Ⅲ" : ids[expected];
      const explanation = [
        "18S、5.8S 和 28S 来自共同的大前体，该前体主要由聚合酶Ⅰ转录。",
        "核内前体 mRNA 主要由聚合酶Ⅱ转录，加工后才成为成熟 mRNA。",
        "核内 tRNA 的前体主要由聚合酶Ⅲ转录。",
        "5S 虽属 rRNA，却单独转录，主要由聚合酶Ⅲ负责。",
        "只写 rRNA 没有区分共同大前体来源的种类与单独转录的 5S，可能涉及聚合酶Ⅰ或Ⅲ。",
      ][product];
      const observed = [
        "RNA 上各组的排列规定了新生肽链的残基次序",
        "只记录到 RNA 催化了另一段 RNA 的加工",
        "RNA 作为模板规定了新生 DNA 的次序",
      ][role];
      const direction = ["RNA → 蛋白质", "RNA → DNA"][arrow];
      const implication = ["RNA → 蛋白质", "未定", "RNA → DNA"][role];
      const follows = implication === direction;
      const action = [
        "这支持翻译的次序箭头，指向蛋白质。",
        "催化记录只说明它参与了反应，没有说明产物的次序来自它。",
        "这支持逆转录的次序箭头，指向 DNA。",
      ][role];
      const result =
        matched && follows
          ? "两处标注都有相应证据。"
          : (matched
              ? "甲的归属成立"
              : possible
                ? "甲的归属有可能，但不能唯一确认"
                : "甲的酶标注与主要分工不符") +
            (follows ? "，乙的箭头成立。" : role === 1 ? "，乙缺少模板证据。" : "，乙的箭头指向了另一种产物。");
      const proof = table(
        "把图注和证据逐项对齐",
        ["原标注", "证据支持", "可确认"],
        [
          ["甲的酶", [ids[enzyme], assignment, matched ? "是*" : possible ? "未知*" : "否*"]],
          [
            "乙的箭头",
            [
              arrow ? "指向 DNA" : "指向蛋白质",
              ["指向蛋白质", "未定", "指向 DNA"][role],
              follows ? "是*" : role === 1 ? "未知*" : "否*",
            ],
          ],
        ],
      );
      return {
        prompt: `两张图彼此独立。甲图采用常见动物细胞核内的主要分工，把“${label}”的转录归给 RNA 聚合酶${ids[enzyme]}。乙图的观察是“${observed}”，图注写“${direction}”，箭头只表示次序信息的传递。现有资料能同时确认两处标注吗？`,
        figure: table(
          "两张图分别记录了什么",
          ["观察对象", "图注"],
          [
            [
              "甲",
              [["大前体", "前体 mRNA", "tRNA", "5S rRNA", "rRNA 未分型"][product], "聚合酶" + ids[enzyme]],
            ],
            ["乙", [["指定肽链", "参与催化", "指定 DNA"][role], direction]],
          ],
        ),
        check: {
          ask: "两处标注都能从现有记录确定吗？",
          options: ["都能确定", "不能都确定"],
          answer: matched && follows ? 0 : 1,
          why: explanation + action + result,
        },
        steps: [
          explanation +
            `甲标的是聚合酶${ids[enzyme]}，${matched ? "与归属相符。" : possible ? "只是一种可能。" : "与给定范围内的分工不合。"}`,
          `乙的记录是“${observed}”。${action}${role === 1 ? "不能把参与催化画成指定次序。" : "所以能画出的箭头是 " + implication + "。"}`,
          result + "聚合酶负责转录与 RNA 充当信息模板，是两种不同的关系。",
        ],
        stepFigures: [
          table(
            "按产物找主要转录来源",
            ["主要产物"],
            [
              ["Ⅰ", ["rRNA 大前体" + (expected === 0 || unknown ? "*" : "")]],
              ["Ⅱ", ["前体 mRNA" + (expected === 1 ? "*" : "")]],
              ["Ⅲ", ["tRNA、5S" + (expected === 2 || unknown ? "*" : "")]],
            ],
          ),
          tree("先分清模板与催化", "乙的记录", [
            [
              "模板证据",
              role === 1 ? "未提供" : "已提供",
              role === 1 ? "方向未定" : role === 0 ? "指向蛋白质" : "指向 DNA",
            ],
            ["催化证据", role === 1 ? "已提供" : "未说明", "不能推定次序"],
          ]),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
];
