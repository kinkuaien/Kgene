import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, path, tol } from "./variant-kit.ts";
import { parts, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

export const topics08: Topic[] = [
  numeric({
    key: "C08-U01/x-signal-bounds",
    title: "去向不明的信号会改变结论吗",
    intro:
      "历史示踪证据比较了不同成分的主要去向。对同一种标记，分别用 C、E、U 记下确定随细胞、确定在外部和未定位的信号量。未定位部分分给哪一边，会影响随细胞的比例 p 能取到的范围。",
    boundary:
      "假定初始信号总量守恒，去向只有随细胞和留在外部两类。随细胞只表示位置相关。判断是否传到子代，还需要子代的独立记录。",
    task: "固定两项已知读数，增加未定位信号。比较上下界，找出仍能断言随细胞的信号过半的条件。",
    metric: "随细胞的信号占初始总量的比例",
    refs: { slides: [20, 21, 22], zh: [95, 96], en: [214, 215, 236] },
    axes: [
      range("确定随细胞", 90, 150, 10, 110, "格"),
      range("确定在外部", 35, 85, 5, 65, "格"),
      range("未定位", 10, 50, 10, 30, "格"),
      choose("所求界限", ["至少", "至多"]),
    ],
    formula: String.raw`\frac{C}{C+E+U}\leq p\leq\frac{C+U}{C+E+U}`,
    solve: ([inside, outside, unknown, upper]) => {
      const found = inside + outside,
        total = found + unknown;
      const count = upper ? inside + unknown : inside;
      const limit = upper ? "至多" : "至少",
        side = upper ? "随细胞" : "在外部";
      const pct = (n: number) => (100 * n) / total;
      const answer = pct(count);
      const proof = table(
        "未定位信号的两种极端归属",
        ["随细胞", "外部", "随细胞占比"],
        [
          ["全归外部", [inside, outside + unknown, pct(inside).toFixed(2) + "%" + (upper ? "" : "*")]],
          [
            "全随细胞",
            [inside + unknown, outside, pct(inside + unknown).toFixed(2) + "%" + (upper ? "*" : "")],
          ],
        ],
      );
      return {
        prompt: `一份虚构示踪档案只统计一种标记，确定随细胞的有 ${inside} 格，确定在外部的有 ${outside} 格，另有 ${unknown} 格未定位。三项合起来是全部初始信号，未定位部分也只可能属于上述两类。随细胞的信号${limit}占初始总量的百分之几？填百分号前的数，保留两位小数。`,
        figure: bars("同一标记的三项读数", "格", [
          ["随细胞", inside],
          ["在外部", outside],
          ["未定位", unknown],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先确定初始总量。再想想把未定位的格子全归到哪边，能达到所求的界限。",
        guide: [
          amount(
            "初始信号共有多少格？",
            total,
            "格",
            [0, 1, 2],
            "未定位的部分也来自原有信号。",
            `三栏互不重叠，共 ${inside} + ${outside} + ${unknown} = ${total} 格。`,
          ),
          decide(
            `要求出比例的${upper ? "上" : "下"}界，未定位部分应如何归类？`,
            ["全归外部", "全随细胞"],
            upper ? 1 : 0,
            [0, 2],
            "总量固定，只看分子如何变化。",
            `把这 ${unknown} 格都算作${side}，随细胞的格数就达到${upper ? "最大" : "最小"}值。`,
          ),
        ],
        steps: [
          `已定位 ${inside} + ${outside} = ${found} 格。初始总量还包括未定位部分，共 ${found} + ${unknown} = ${total} 格。`,
          upper
            ? `求上界时，允许未定位的 ${unknown} 格全随细胞，分子最多为 ${inside} + ${unknown} = ${count} 格。`
            : `求下界时，允许未定位的 ${unknown} 格全在外部。随细胞的信号仍有确定的 ${inside} 格。`,
          `用同一个总量作分母，${count} ÷ ${total} × 100% ≈ ${answer.toFixed(2)}%。${inside * 2 > total ? "即使取下界，随细胞的信号仍过半。" : "下界没有超过一半，不能肯定随细胞的信号过半。"}`,
        ],
        stepFigures: [
          parts(
            "合并已定位的两类信号",
            "格",
            [
              ["已定位", found],
              ["未定位", unknown],
            ],
            [0],
          ),
          parts(
            "按所求界限分配全部信号",
            "格",
            [
              ["随细胞", count],
              ["在外部", total - count],
            ],
            [upper ? 0 : 1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [(100 * inside) / found, "这个比例只以已定位部分为分母。初始总量还要加上未定位的格数。"],
          [pct(upper ? inside : inside + unknown), "这对应另一端的界限。保持分母不变，重新分配未定位部分。"],
        ],
      };
    },
  }),
  reason({
    key: "C08-U02/x-fold-history",
    title: "次序相同的两种折法能延续吗",
    intro:
      "判断蛋白质的构象是否延续，要分别读两栏证据。一栏比较氨基酸排列次序，另一栏记录初次和后来出现的折叠形态。同样的外形也可能由不同的次序形成。",
    boundary:
      "这里只比较匿名档案中的次序与形态。即使不同构象在后续记录中延续，也没有观察到由蛋白质逐位指定核酸次序的过程。",
    task: "先保留两轮形态记录，再遮住次序核对栏。看看哪一部分判断失去了依据。",
    refs: { slides: [26, 28], guide: [152, 153] },
    axes: [
      choose("两组的次序", ["已核对相同", "未核对"]),
      choose("后续形态", ["各自保持", "都为圆形", "没有记录"]),
    ],
    solve: ([blind, follow]) => {
      const same = blind === 0,
        stable = follow === 0,
        supported = same && stable;
      const seq = same ? "相同" : "未核对",
        later = follow === 2 ? ["未记", "未记"] : ["圆", stable ? "折" : "圆"];
      const history = stable
        ? "后续仍见两种形态，各与本组起初的形态一致。"
        : follow === 1
          ? "后续都呈圆形，乙组改变了形态。"
          : "缺少后续记录，无法判断两种形态能否保持。";
      const why = same
        ? "各轮中已有记录的分子都已核对，氨基酸排列次序相同。"
        : "没有核对氨基酸次序，无法排除两组原本就有次序差异。";
      const result = supported
        ? "记录支持同一次序的两种构象分别延续。"
        : !same
          ? "无法把这两种折法归给同一氨基酸次序。"
          : follow === 1
            ? "同一次序出现过不同构象，但这次没有分别保持。"
            : "同一次序出现过不同构象，是否延续尚不清楚。";
      const proof = table(
        "两项证据要同时满足",
        ["次序相同", "各自保持"],
        [
          ["可否确认", [same ? "能*" : "未知*", stable ? "能*" : follow === 1 ? "未保持*" : "未知*"]],
          ["依据", [seq, stable ? "两组不变" : follow === 1 ? "乙组改变" : "后续缺失"]],
        ],
      );
      return {
        prompt: `两组匿名蛋白质档案用圆形和折角形表示两种构象。起初甲呈圆形、乙呈折角形。${follow === 0 ? "后续甲仍呈圆形、乙仍呈折角形。" : follow === 1 ? "后续两组都呈圆形。" : "后续两组均未记录。"}${same ? "所有已记录分子的氨基酸次序相同。" : "两组的氨基酸次序均未核对。"}这些记录能否支持同一次序的两种构象在两组中分别保持？`,
        figure: table(
          "两组的构象档案",
          ["起初", "后来", "次序核对"],
          [
            ["甲", ["圆", later[0], seq]],
            ["乙", ["折", later[1], seq]],
          ],
        ),
        check: {
          ask: "同一次序和形态延续这两个条件都得到支持了吗？",
          options: ["都有支持", "未同时满足"],
          answer: supported ? 0 : 1,
          why: why + history,
        },
        steps: [why, history, result + "构象描述空间形态，不能据此画出从蛋白质到核酸的次序箭头。"],
        stepFigures: [
          table("先看次序证据", ["核对范围", "次序关系"], [["甲与乙", ["已有记录", seq + "*"]]]),
          tracks("再沿每一组追踪构象", [
            ["甲", ["圆", "→", later[0] + "*"]],
            ["乙", ["折", "→", later[1] + "*"]],
          ]),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  reason({
    key: "C08-U03/x-pair-test",
    title: "互补碱基等量能证明双链吗",
    intro:
      "标准配对中，每个 AT 对给整段贡献一个 A 和一个 T，每个 GC 对也各贡献一个 G 和一个 C。只统计其中一条链，就不再有这两条等量约束。",
    boundary:
      "用精确计数检验完整、无错配的双链模型。单链也可能恰好符合两条等式。实测数据还有测量与舍入误差，微小差距不能直接判定链型。",
    task: "先让两对碱基都等量，再改动几格。切换统计范围，看同一张表何时能排除完整配对。",
    refs: { slides: [36, 37], zh: [101, 102, 135], en: [221, 236, 237], guide: [135, 136, 140] },
    axes: [
      choose("表格的统计范围", ["整段合计", "仅一条链"]),
      range("T 的个数", 18, 32, 2, 26, "个"),
      range("A 比 T 少", 0, 6, 1, 2, "个"),
    ],
    solve: ([single, t, d]) => {
      // 固定嘌呤总量，避免只检查总量就能区分两类记录。
      const a = t - d,
        c = 50 - t,
        g = c + d;
      const out = !single && d !== 0;
      const scope = single ? "只统计一条链" : "统计整段的所有链";
      const constraint = single
        ? "一条链中 A 的搭档在另一条链上，单链内不必等量。"
        : "完整双链中，每一对的两端都被计入，所以 A 与 T、G 与 C 应分别等量。";
      const result = single
        ? "仅凭这一条链的组成，不能排除它另有一条互补链。"
        : out
          ? "整段的两组计数都有差异，排除完整标准配对。"
          : "两组都等量，与完整双链相容，但也可能是碰巧等量的单链。";
      const proof = single
        ? table(
            "一条可能的互补链",
            ["A", "T", "G", "C"],
            [
              ["已知链", [a, t, g, c]],
              ["互补链", [t + "*", a + "*", c + "*", g + "*"]],
              ["合计", [a + t, t + a, c + g, c + g]],
            ],
          )
        : table(
            "分别核对两组计数",
            ["一种", "另一种", "相差"],
            [
              ["A 与 T", [a, t, d + "*"]],
              ["G 与 C", [g, c, d + "*"]],
              ["嘌呤与嘧啶", [a + g, t + c, 0]],
            ],
          );
      return {
        prompt: `虚构 DNA 组成表${scope}，精确记下 A 有 ${a} 个、T 有 ${t} 个、G 有 ${g} 个、C 有 ${c} 个。假定只考虑标准配对。能排除整段是完全配对的双链吗？`,
        figure: table(
          "统计范围为" + (single ? "一条链" : "整段"),
          ["A", "T", "G", "C"],
          [["个数", [a, t, g, c]]],
        ),
        check: {
          ask: "现有计数能排除完全配对吗？",
          options: ["可以排除", "不能排除"],
          answer: out ? 0 : 1,
          why: constraint + result,
        },
        steps: [
          `先看大类。嘌呤共 ${a} + ${g} = 50 个，嘧啶共 ${t} + ${c} = 50 个。两类总数相等，还要逐对核对各自的数目。`,
          `再逐对比较。T 与 A 相差 ${t} − ${a} = ${d} 个，G 与 C 相差 ${g} − ${c} = ${d} 个。${constraint}`,
          single
            ? `若另一条链的 A、T、G、C 分别为 ${t}、${a}、${c}、${g} 个，合计后两组都相等。${result}`
            : result,
        ],
        stepFigures: [
          table(
            "先合并成两大类",
            ["加数一", "加数二", "总数"],
            [
              ["嘌呤", [a, g, "50*"]],
              ["嘧啶", [t, c, "50*"]],
            ],
          ),
          table(
            "同一张表中两组计数的差",
            ["A 与 T", "G 与 C"],
            [
              ["大数", [t, g]],
              ["小数", [a, c]],
              ["差值", [d + "*", d + "*"]],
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
    key: "C08-U03/x-opposite-ratio",
    title: "互补链上的哪两个和交换了位置",
    intro:
      "每个 GC 对在第一条链上恰有一个位置，所以整段的 GC 百分比也等于单链中 G 和 C 的合计百分比。把两条链的组成对齐后，试着把 A 与 C 圈为一组，看它们的搭档落在哪一组。",
    boundary:
      "这里只统计两条等长、完全互补的链。两条链的分母都不为零时，换链会使 (A+C)/(G+T) 取倒数，而 (A+T)/(G+C) 保持不变。单条链的比值和双链合计的比值要分开。",
    task: "固定整段 GC 含量，提高第一链的 G 个数。观察第二链的两组合计分别往哪个方向变化。",
    refs: { slides: [35, 36, 37], zh: [101, 102, 135], en: [237] },
    axes: [
      range("整段 GC 含量", 36, 60, 3, 48, "%"),
      range("第一链 A", 12, 30, 3, 24, "个"),
      range("第一链 G", 12, 30, 3, 18, "个"),
    ],
    metric: "第二链的 (A+C)/(G+T)",
    formula: String.raw`R_2=\frac{A_2+C_2}{G_2+T_2}=\frac{T_1+G_1}{C_1+A_1}`,
    solve: ([gc, a, g]) => {
      const c = gc - g,
        t = 100 - gc - a;
      const top = t + g,
        bottom = c + a,
        answer = top / bottom;
      const proof = table(
        "两组之和在换链后互换",
        ["A+C", "G+T", "比值"],
        [
          ["第一链", [bottom, top, (bottom / top).toFixed(3)]],
          ["第二链", [top + "*", bottom + "*", answer.toFixed(3) + "*"]],
          ["两链合计", [100, 100, 1]],
        ],
      );
      return {
        prompt: `一段完全互补的双链 DNA 长 100 bp，整段 G 和 C 合计占全部核苷酸的 ${gc}%。第一链有 ${a} 个 A 和 ${g} 个 G。只看第二链，用 A 与 C 的个数之和除以 G 与 T 的个数之和，结果是多少？保留三位小数。`,
        figure: pairs("整段组成与第一链读数", [
          ["整段长度", "100 bp"],
          ["整段 G+C", gc + "%"],
          ["第一链 A", a],
          ["第一链 G", g],
        ]),
        answer,
        unit: "",
        tolerance: tol(3),
        hint: "先用整段 GC 含量补齐第一链，再把每一种碱基的个数交给第二链的搭档。",
        guide: [
          amount(
            "第一链有多少个 C？",
            c,
            "个",
            [0, 1, 3],
            "每个 GC 对恰有一个位置在第一链。",
            `第一链有 ${gc} 个 G 或 C，其中 G 有 ${g} 个，C 有 ${gc} − ${g} = ${c} 个。`,
          ),
          amount(
            "第二链中 G 与 T 合计多少个？",
            bottom,
            "个",
            [2, 3, 1],
            "第二链的 G 和 T 在第一链上分别对应 C 和 A。",
            `第一链的 C 与 A 共 ${c} + ${a} = ${bottom} 个，与第二链的分母相等。`,
          ),
        ],
        steps: [
          `两链各有 100 个位置，第一链的 G 与 C 共 ${gc} 个。C 有 ${gc} − ${g} = ${c} 个，T 有 100 − ${gc} − ${a} = ${t} 个。`,
          `按互补关系，第二链的 A 与 C 对应第一链的 T 与 G，共 ${t} + ${g} = ${top} 个。另两类共 ${c} + ${a} = ${bottom} 个。`,
          `只取第二链这一行，${top} ÷ ${bottom} ≈ ${answer.toFixed(3)}。若把两条链合并，两组各有 100 个，原来的差别就被抵消了。`,
        ],
        stepFigures: [
          table("补齐第一链", ["A", "T", "G", "C"], [["第一链", [a, t + "*", g, c + "*"]]]),
          table(
            "对照互补的两列",
            ["A", "T", "G", "C"],
            [
              ["第一链", [a, t + "*", g + "*", c]],
              ["第二链", [t + "*", a, c, g + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [bottom / top, "核对分子和分母是否还沿用了第一链的顺序。第二链的 A 与 C 分别对应第一链的 T 和 G。"],
          [1, "两条链合计时两组才必然等量。本题的分子和分母都只取第二链。"],
        ],
      };
    },
  }),
  numeric({
    key: "C08-U03/x-helix-turns",
    title: "从轴向刻度反推完整圈数",
    intro:
      "双螺旋图上有三把尺。直径横跨双螺旋，步距沿轴跨过相邻两对的中心，螺距沿轴走完一圈。经典 B 型示意图取步距 3.4 Å、螺距 34 Å，折合每圈 10 对。",
    boundary:
      "轴向距离 L 除以步距 h 得间隔数。端点修正量 δ 取 0 或 1。用总对数 N 除以每圈对数 b，舍去不足一圈的部分。平均每圈 10.4 对是另一种近似。A 型与 B 型均右旋，Z 型左旋，不能仅凭长度判定旋向。",
    task: "保持读数不变，切换尺子的两个端点。再比较两种每圈对数，观察何时会跨过整圈的界线。",
    refs: { slides: [39, 42, 44, 45], zh: [102, 103, 135], en: [222, 236, 237] },
    axes: [
      range("轴向读数", 306, 714, 17, 442, "Å"),
      choose("量到哪里", ["整段外缘", "首尾对中心"], 1),
      choose("每圈平均", ["10 对", "10.4 对"], 1),
    ],
    metric: "按整段对数折算的完整圈数",
    formula: String.raw`N=\frac{L}{h}+\delta,\qquad k=\left\lfloor\frac{N}{b}\right\rfloor`,
    solve: ([length, centres, average]) => {
      const pitch = average ? 10.4 : 10;
      const tenths = average ? 104 : 100;
      const gaps = (length * 10) / 34,
        bp = gaps + centres;
      const answer = Math.floor((bp * 10) / tenths);
      const used = (answer * tenths) / 10,
        rest = (bp * 10 - answer * tenths) / 10;
      const ends = centres ? "第一对与最后一对的中心" : "整段两端的外缘";
      const reason = centres
        ? "从中心量到中心，两端都要计入，总对数比间隔数多一。"
        : "两端各含半个步距，合起来正好补足一格，整段每对占一格。";
      const proof = table(
        "圈数换回对数",
        ["圈数", "折合对数"],
        [
          ["已走完", [answer + "*", used]],
          ["再走一圈", [answer + 1, ((answer + 1) * tenths) / 10]],
          ["本段总量", ["—", bp + "*"]],
        ],
      );
      return {
        prompt: `一段笔直的 B 型双螺旋图上，每对占一格，格宽 0.34 nm。图上${ends}之间的轴向距离为 ${length} Å，10 Å 等于 1 nm。先还原整段对数，再按平均每圈 ${pitch} 对折算，包含几整圈？不足一圈的部分舍去，填整数。`,
        figure: pairs("沿轴读数的约定", [
          ["读数", length + " Å"],
          ["每步", "0.34 nm"],
          ["两端", centres ? "对中心" : "格外缘"],
          ["每圈", pitch + " 对"],
        ]),
        answer,
        unit: "圈",
        tolerance: 0,
        hint: "先把两种长度换到同一单位。三个相邻格子的首尾中心之间有几个步距？",
        guide: [
          amount(
            "读数相当于多少个步距？",
            gaps,
            "个",
            [0, 1],
            "把 0.34 nm 换成 Å，再用总读数除以步距。",
            `每步 3.4 Å，${length} ÷ 3.4 = ${gaps} 个步距。`,
          ),
          decide(
            "求整段对数时，需要在步距数上加一吗？",
            ["不加", "加一"],
            centres ? 1 : 0,
            [2],
            "比较格子外缘和格子中心的位置。",
            reason,
          ),
        ],
        steps: [
          `每个步距为 0.34 × 10 = 3.4 Å。轴向读数覆盖 ${length} ÷ 3.4 = ${gaps} 个步距。`,
          reason + `本段有 ${centres ? gaps + " + 1 = " : ""}${bp} 对。两条链沿同一根轴盘绕。`,
          `按每圈 ${pitch} 对折算，${answer} 圈占 ${used} 对，${rest === 0 ? "恰好用完整段" : "剩余折合 " + rest + " 对，不足一圈"}。因此有 ${answer} 整圈。`,
        ],
        stepFigures: [
          table(
            "先统一长度单位",
            ["Å", "nm"],
            [
              ["轴向读数", [length, length / 10]],
              ["一个步距", ["3.4*", "0.34"]],
            ],
          ),
          table(
            "从步距数还原对数",
            ["步距", "加回", "总对数"],
            [[centres ? "两中心" : "两外缘", [gaps, centres, bp + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            Math.floor((2 * bp * 10) / tenths),
            "一圈的刻度按碱基对计。两条链并行，不能把两条链的单体数相加后再除。",
          ],
          [gaps, "这个数是尺子跨过的步距数。还要按端点还原总对数，再折算整圈。"],
        ],
      };
    },
  }),
  numeric({
    key: "C08-U03/x-curve-midpoint",
    title: "在解链曲线上找到一半",
    intro:
      "双链分开时，碱基之间的配对解除，沿链连接的共价骨架仍可保持完整。读理想解链曲线时，先找信号从基线升到平台的总变化，再找走完一半变化时对应的横坐标。",
    boundary:
      "这里只有无量纲的课堂曲线。信号假定与解链比例成线性关系，两个读点之间也按直线估读。若只知道读点而不知道中间走势，通常只能给区间。",
    task: "把平台固定在 86 格，基线从 12 提到 16 格。半程信号从两个读点中值的哪一侧移到哪一侧？",
    refs: { zh: [103], en: [232, 237] },
    axes: [
      range("起始基线", 4, 16, 4, 12, "格"),
      range("最终平台", 82, 94, 4, 86, "格"),
      range("左读点横坐标", 3, 7, 1, 3),
      range("两读点横向间隔", 12, 24, 6, 12),
    ],
    metric: "半数解链时的横坐标",
    formula: String.raw`y_{1/2}=\frac{y_0+y_1}{2},\quad x_{1/2}=x_L+(x_R-x_L)\frac{y_{1/2}-y_L}{y_R-y_L}`,
    solve: ([base, plateau, left, span]) => {
      const mid = (base + plateau) / 2,
        right = left + span,
        rise = mid - 20;
      const move = (span * rise) / 60,
        answer = left + move;
      const proof = table(
        "在两读点间插入半程点",
        ["横坐标", "信号格数"],
        [
          ["左读点", [left, 20]],
          ["半程", [answer.toFixed(1) + "*", mid + "*"]],
          ["右读点", [right, 80]],
        ],
      );
      return {
        prompt: `虚构解链图的信号从 ${base} 格起，最终到 ${plateau} 格，信号增加量与解链比例成正比。横坐标 ${left} 和 ${right} 处分别读到 20 格和 80 格，两点之间为直线。半数解链时横坐标是多少？保留一位小数。`,
        figure: pairs("信号与横轴读点", [
          ["基线", base + " 格"],
          ["平台", plateau + " 格"],
          ["横坐标 " + left, "20 格"],
          ["横坐标 " + right, "80 格"],
        ]),
        answer,
        unit: "",
        tolerance: tol(1),
        hint: "半程指整个信号变化的一半。先在纵轴定位，再沿直线找横坐标。",
        guide: [
          amount(
            "半数解链对应多少格信号？",
            mid,
            "格",
            [0, 1],
            "先去掉起始基线，把变化量平分后再加回基线。",
            `(${base} + ${plateau}) ÷ 2 = ${mid} 格。`,
          ),
          decide(
            "半程点在两读点的横向中点哪一侧？",
            ["左侧", "右侧"],
            mid < 50 ? 0 : 1,
            [2, 3],
            "直线中点的信号是两个读数的平均值。",
            `直线中点是 50 格，${mid} 格比它${mid < 50 ? "低" : "高"}，应向${mid < 50 ? "左" : "右"}找。`,
          ),
        ],
        steps: [
          `基线与平台相差 ${plateau} − ${base} = ${plateau - base} 格。基线加上一半变化量，得到 ${base} + ${(plateau - base) / 2} = ${mid} 格。`,
          `从左读点还要上升 ${mid} − 20 = ${rise} 格。两读点间共上升 60 格，横向跨 ${right} − ${left} = ${span}。`,
          `直线段上，横向也走过 ${rise}/60。由左端出发，${left} + ${span} × ${rise}/60 = ${answer.toFixed(1)}。`,
        ],
        stepFigures: [
          table("看完整的信号变化", ["基线", "半程", "平台"], [["信号格数", [base, mid + "*", plateau]]]),
          table(
            "只看两个读点之间",
            ["左端", "目标", "右端"],
            [
              ["信号", [20, mid + "*", 80]],
              ["横坐标", [left, "?", right]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [left + span / 2, "这是两读点的中点。应平分从整条曲线基线到平台的信号变化。"],
          [move, "算到的是从左读点走出的距离。题目问的是横坐标，还要加上左读点的横坐标。"],
        ],
      };
    },
  }),
  numeric({
    key: "C08-U04/x-backbone-links",
    title: "把折叠图摊开，数清骨架连接",
    intro:
      "一条 RNA 可以折回，让同一条链上相隔很远的两格配成一对。把图摊开，沿骨架仍能从一个端点走到另一个。转运 RNA 的三叶草图和立体图也能这样对读，辨认反密码子环和携带氨基酸的 3′ 端。",
    boundary:
      "这里只数线性链内相邻核苷酸之间的磷酸二酯连接，每处算一次。配对所形成的氢键另计。若有闭环，就不能从总格数中为每条链都减去一格。",
    task: "保持配对数和未配对格数不变。把一条折回的链换成两条相对的链，看看哪里少了一处连接。",
    refs: { slides: [47, 49, 50, 51], zh: [100, 101, 377, 378], en: [314, 315] },
    axes: [
      range("配对数", 2, 4, 1, 3, "对"),
      range("未配对位置", 3, 4, 1, 4, "格"),
      choose("骨架走向", ["一条链折回", "两条链相对"]),
    ],
    metric: "链内相邻格之间的连接数",
    formula: String.raw`B=2p+u-s`,
    solve: ([p, u, two]) => {
      const n = 2 * p + u,
        s = two + 1,
        answer = n - s;
      const arm = Array.from({ length: p }, (_, i) => "对" + (i + 1));
      const other = arm.slice().reverse();
      const free = Array<string>(u).fill("散");
      const cut = Math.floor(u / 2);
      const strands: [string, string[]][] = two
        ? [
            ["甲链", [...arm, ...free.slice(0, cut)]],
            ["乙链", [...free.slice(cut), ...other]],
          ]
        : [["单链", [...arm, ...free, ...other]]];
      const layout = two
        ? `两条线性链相对，未配对的格子分别有 ${cut} 格和 ${u - cut} 格，都在末梢`
        : "一条线性链折回，未配对的格子都在转弯处";
      const proof = table(
        "沿每条链逐格复算",
        ["格数", "首格", "连接数"],
        [
          ...strands.map(([name, row]): [string, number[]] => [name, [row.length, 1, row.length - 1]]),
          ["合计", [n, s, answer + "*"]],
        ],
      );
      return {
        prompt: `一张 RNA 示意图中，${layout}。每格代表一个核苷酸，共有 ${p} 对配对的格子和 ${u} 格未配对。沿骨架数相邻格间的磷酸二酯连接，合计有多少处？填整数。`,
        figure: pairs("折叠图的三项记录", [
          ["配对", p + " 对"],
          ["未配对", u + " 格"],
          ["形态", two ? "两链相对" : "单链折回"],
        ]),
        answer,
        unit: "处",
        tolerance: 0,
        hint: "把配对的两格分开看。沿每条链向前走，只有首格没有前一格。",
        guide: [
          amount(
            "参与配对的共有多少格？",
            2 * p,
            "格",
            [0],
            "同一个配对符号标出两个位置。",
            `${p} 对分别占两格，合计 ${2 * p} 格。`,
          ),
          decide(
            "摊开后，有几格找不到链内的前一格？",
            ["一格", "两格"],
            two ? 1 : 0,
            [2],
            "折回处的骨架仍然相连。",
            `每条线性链有一个首格。这里有 ${s} 条链，就有 ${s} 个首格。`,
          ),
        ],
        steps: [
          `同号的两格配对，“散”表示未配对。配对数 p 为 ${p}，未配对格数 u 为 ${u}，合计 2 × ${p} + ${u} = ${n} 格。`,
          `每行沿一条链从头读到尾。共有 ${s} 条线性链，链数 s 就是没有前一格的首格数，其余每格都连向前一格。`,
          `从 ${n} 格减去 ${s} 个首格，得到 ${n} − ${s} = ${answer} 处连接。${two ? "两条链的端点之间没有这类连接。" : "折回处仍在同一条链上，不用再减一次。"}`,
        ],
        stepFigures: [
          tracks("沿骨架摊开，同号格互相配对", strands),
          tracks(
            "标出每行的首格",
            strands.map(([name, row]) => [name, row.map((v, i) => (i ? v : v + "*"))]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [n, "这是单体总数。每条线性链都有一格不用向前连接。"],
          [
            n - (two ? 1 : 2),
            two ? "两条链各有一个首格，不能跨过链端继续计数。" : "两臂在转弯处相连，沿骨架只走出一条链。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C08-U05/x-genome-mass",
    title: "从 DNA 总质量推回细胞核数",
    intro:
      "把一套未复制的单倍体核 DNA 当作一份。先把碱基对数换成一份的质量，再看每个核含几份。二倍体从 G₁ 进入 G₂ 后，每条染色体已有两条姐妹染色单体，每核 DNA 量加倍，倍性保持不变。",
    boundary:
      "题中各核处在同一阶段，倍性相同，只计核 DNA 的质量。组蛋白等不计入。给出的平均摩尔质量和常数按题设使用。若各阶段混合且比例未知，单凭总质量通常求不出唯一的核数。",
    task: "保持总质量和每份大小不变，把二倍体的记录从 G₁ 切到 G₂。比较每核质量和对应核数各怎样变化。",
    refs: { slides: [58, 61], zh: [94, 95], en: [236, 237, 238] },
    axes: [
      range("一份的大小", 2, 6, 1, 3, "亿 bp"),
      range("核 DNA 总质量", 132, 792, 132, 132, "pg"),
      choose("倍性与阶段", ["单倍体 G₁", "二倍体 G₁", "二倍体 G₂"], 1),
    ],
    metric: "总质量对应的细胞核数",
    formula: String.raw`m_{1C}=\frac{N_{\rm bp} \times 660}{6\times10^{23}}\times 10^{12}\ {\rm pg},\qquad n=\frac{M}{k\,m_{1C}}`,
    solve: ([size, total, stage]) => {
      const phase = ["单倍体 G₁", "二倍体 G₁", "二倍体 G₂"][stage];
      const k = [1, 2, 4][stage],
        hundredths = 11 * size;
      const one = (hundredths / 100).toFixed(2),
        per = ((k * hundredths) / 100).toFixed(2);
      const answer = (total * 100) / (k * hundredths);
      const copies =
        stage === 2
          ? "二倍体原有两份，复制完成后每份都有两份拷贝。"
          : stage === 1
            ? "二倍体有两套，G₁ 期尚未复制。"
            : "单倍体有一套，G₁ 期尚未复制。";
      const proof = table(
        "用核数乘回质量",
        ["核数", "每核份数", "每核 pg", "合计 pg"],
        [[phase, [answer + "*", k, per, total]]],
      );
      return {
        prompt: `虚构统计中所有核均为${phase} 期，核 DNA 总质量为 ${total} pg。一份未复制的单倍体核 DNA 长 ${size} × 10⁸ bp。每摩尔碱基对按 660 g 算，每摩尔按 6 × 10²³ 个计，1 g = 10¹² pg。按这些约定，共有多少个细胞核？填整数。`,
        figure: pairs("核 DNA 的质量记录", [
          ["一份大小", size + " 亿 bp"],
          ["每摩尔碱基对", "660 g"],
          ["每摩尔对数", "6 × 10²³"],
          ["核的类型", phase],
          ["总质量", total + " pg"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先算一份的皮克数。总质量除以一份质量得到的份数，还需按每个核的份数分组。",
        guide: [
          amount(
            "一份未复制的单倍体核 DNA 重多少 pg？",
            hundredths / 100,
            "pg",
            [0, 1, 2],
            "把每摩尔的质量换算成一对的质量，再乘碱基对数。",
            `一亿对的质量为 0.11 pg，${size} 亿对的质量为 ${one} pg。`,
            2,
          ),
        ],
        steps: [
          `每对的平均质量为 660 ÷ (6 × 10²³) = 1.1 × 10⁻²¹ g。乘 ${size} × 10⁸ 对，再乘 10¹² 换成 pg，一份重 0.11 × ${size} = ${one} pg。`,
          `${copies}每核份数 k 为 ${k}，所以每核 DNA 重 ${k} × ${one} = ${per} pg。`,
          `把总质量 M 按每核质量等分，${total} ÷ ${per} = ${answer} 个核。反过来算，${answer} 个核共有 ${answer * k} 份，质量正好是 ${total} pg。`,
        ],
        stepFigures: [
          table(
            "把碱基对换算成质量",
            ["亿 bp", "质量（pg）"],
            [
              ["单位大小", [1, "0.11"]],
              ["一份", [size, one + "*"]],
            ],
          ),
          table(
            "复制阶段影响每核份数",
            ["套数", "每套拷贝", "每核份数", "每核 pg"],
            [[phase, [stage ? 2 : 1, stage === 2 ? 2 : 1, k + "*", per + "*"]]],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [answer / 2, "若把每对再按两条链算两次，每份质量会多算一倍。660 g 已经对应一摩尔碱基对。"],
          [
            answer * 2,
            stage === 2
              ? "按二倍体 G₁ 期折算会得到这个值。G₂ 期每核的 DNA 已复制完毕。"
              : "若把 660 g 减半，每核质量就会少算一半。题中已经按整对计量。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C08-U05/x-axis-writhe",
    title: "少绕一圈，轴就一定会盘起来吗",
    intro:
      "用两条纸带表示双螺旋。先看纸带怎样绕着一根直轴转，再看轴本身是否盘曲。相对于松弛状态，少绕对应负偏差，多绕对应正偏差。若端点不能相对转动，盘曲可以分担这种偏差。",
    boundary:
      "只讨论理想模型中端点的转动约束。偏差的正负不能用来判定局部双螺旋的左右手性。即使偏差保持不变，也不能直接把它当成轴实际盘出的圈数。",
    task: "先把记录设为 4 圈。切换端点状态，判断少掉的一圈是否仍受约束。再试 5 圈和 6 圈。",
    refs: { slides: [54, 55], en: [222, 223, 224, 225], zh: [110] },
    axes: [range("直轴上的记录", 3, 7, 1, 4, "圈"), choose("端点状态", ["两端锁定", "一端自由"])],
    solve: ([turns, free]) => {
      const diff = turns - 5,
        delta = diff > 0 ? "+" + diff : String(diff);
      const type = diff < 0 ? "少绕" : diff > 0 ? "多绕" : "恰好松弛";
      const ends = free ? "一端能自由回转" : "两端的相对方向锁定，不能回转";
      const held = !free && diff !== 0;
      const why = free
        ? "自由端可以转动，经过充分松弛，额外的转动约束消失。"
        : "两端锁定，纸带不能靠端点回转消除原有偏差。";
      const result = held
        ? `仍有${diff < 0 ? "负" : "正"}偏差，轴可能盘曲来分担${type}带来的约束。`
        : diff === 0
          ? "记录与松弛状态一致，没有多绕或少绕造成的约束。"
          : "起初的偏差可以随自由端回转而消失，不能据此预计轴仍须盘曲。";
      const proof = tree("分开判断圈数和端点", "直轴记录", [
        ["相对松弛态", delta + " 圈", type],
        ["端点", free ? "可以回转" : "不能回转", held ? "保留偏差" : "无额外约束"],
      ]);
      return {
        prompt: `两条理想纸带绕直轴自然松弛时为 5 圈。某张图上仍为直轴，纸带同向绕了 ${turns} 圈。此后${ends}，轴可以弯曲，纸带之间不能穿越。允许充分松弛后，多绕或少绕造成的额外约束还在吗？`,
        figure: tracks("每格表示纸带绕直轴一圈", [
          ["自然", Array<string>(5).fill("圈")],
          ["记录", Array<string>(turns).fill("圈")],
          ["端点", ["锁定", free ? "自由" : "锁定"]],
        ]),
        check: {
          ask: "松弛后是否还保留非零的圈数偏差约束？",
          options: ["保留", "不保留"],
          answer: held ? 0 : 1,
          why: `直轴上相差 ${delta} 圈。${why}${result}`,
        },
        steps: [
          `先比较直轴上的两幅图。记录减去自然圈数为 ${turns} − 5 = ${delta} 圈，${diff ? type + Math.abs(diff) + " 圈" : "没有偏差"}。`,
          why + `此时总体偏差为 ${free ? "0" : delta} 圈。`,
          result + "这里判断的是总体约束。要区分局部缠绕和轴的盘曲，还需要知道松弛后的形状。",
        ],
        stepFigures: [
          table("以自然圈数为零点", ["记录", "自然", "差值"], [["圈数", [turns, 5, delta + "*"]]]),
          table(
            "回转会改变总体偏差",
            ["起初", "消去的偏差", "最终"],
            [[free ? "一端自由" : "两端锁定", [delta, free ? delta : 0, (free ? "0" : delta) + "*"]]],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  numeric({
    key: "C08-U05/x-compaction",
    title: "压缩倍数是相对哪一层说的",
    intro:
      "把同一段 DNA 的裸链长度记为 L。若第一层缩短到原长的七分之一，第二层又缩短到上一层的六分之一，终长就是原长的四十二分之一。读到一个倍数，先找它用哪两个长度相除。",
    boundary:
      "各层只比较同一段材料的轴向长度。双螺旋直径约 2 nm，不能用它代替轴长。这里的高阶包装用分层模型表示，倍数是题设值，实际染色质未必逐层形成同样的规则结构。",
    task: "第一层取 7 倍，第二层读数取 42 倍。保持数字不变，只改第二层的参照，比较终长相差多少倍。",
    refs: { slides: [61, 63, 64, 65, 66], zh: [342, 343], en: [229, 230, 231, 237] },
    axes: [
      range("裸链长度", 840, 5040, 840, 1680, "nm"),
      range("第一层倍数", 4, 8, 1, 7, "倍"),
      range("第二层读数", 12, 42, 6, 42, "倍"),
      choose("第二层参照", ["上一层", "裸链"], 1),
    ],
    metric: "第二层的轴向长度",
    formula: String.raw`K=\frac{L}{L_2}=\frac{L}{L_1}\cdot\frac{L_1}{L_2},\qquad L_2=\frac{L}{K}`,
    solve: ([length, first, second, cumulative]) => {
      const from = cumulative ? "裸链" : "第一层";
      const middle = length / first;
      const base = cumulative ? length : middle;
      const factor = cumulative ? second : first * second,
        answer = base / second;
      const reason = cumulative
        ? `${second} 倍已经从裸链起算，其中包含第一层的缩短。`
        : `${second} 倍只描述第一层到第二层的变化，要从裸链起算还得乘 ${first}。`;
      const proof = table(
        "比较同一段材料的三个长度",
        ["长度（nm）", "相对裸链倍数"],
        [
          ["裸链", [length, 1]],
          ["第一层", [middle, first]],
          ["第二层", [answer.toFixed(3) + "*", factor + "*"]],
        ],
      );
      return {
        prompt: `一段裸链的轴向长度是 ${length} nm。压缩倍数等于参照长度除以压缩后的长度。第一层相对裸链压缩 ${first} 倍，第二层相对${from}压缩 ${second} 倍。第二层的轴向长度是多少 nm？保留三位小数。`,
        figure: path("两层压缩记录", [
          ["裸链", length + " nm"],
          ["第一层", first + " 倍"],
          ["第二层", second + " 倍"],
          ["第二层参照", from],
        ]),
        answer,
        unit: "nm",
        tolerance: tol(3),
        hint: "写出第二层读数对应的分式，先确定分子用哪一层的长度。",
        guide: [
          amount(
            "第一层的轴向长度是多少 nm？",
            middle,
            "nm",
            [0, 1],
            "倍数越大，压缩后的长度越短。",
            `${length} ÷ ${first} = ${middle} nm。`,
          ),
          decide(
            "求总压缩倍数 K 时，第二层读数还要乘第一层倍数吗？",
            ["需要", "不需要"],
            cumulative ? 1 : 0,
            [1, 2, 3],
            "看第二层的参照是原长还是已经压缩过的长度。",
            reason,
          ),
        ],
        steps: [
          `第一层用裸链长度作参照，长度为 ${length} ÷ ${first} = ${middle} nm。`,
          reason +
            `第二层的参照长度是 ${base} nm，总压缩倍数 K 为 ${cumulative ? second : first + " × " + second + " = " + factor}。`,
          `第二层长 ${base} ÷ ${second} ≈ ${answer.toFixed(3)} nm。也可从裸链长 ${length} nm 直接除以总倍数 ${factor}，结果相同。`,
        ],
        stepFigures: [
          bars("第一层与裸链", "nm", [
            ["裸链", length],
            ["第一层", middle],
          ]),
          table(
            "找到第二层的参照",
            ["长度（nm）", "用于第二层"],
            [
              ["裸链", [length, cumulative ? "是*" : "否"]],
              ["第一层", [middle, cumulative ? "否" : "是*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            (cumulative ? middle : length) / second,
            `这个数使用了${cumulative ? "第一层" : "裸链"}长度。题中 ${second} 倍的参照是${from}。`,
          ],
          [
            length / (first + second),
            "倍数是两个长度的比。分层倍数可以相乘，累计倍数直接用，两种口径都不能相加。",
          ],
        ],
      };
    },
  }),
  reason({
    key: "C08-U06/x-silencing-front",
    title: "两项沉默总数能由连续扩展解释吗",
    intro:
      "在位置效应的简化图里，异染色质从起点向一侧扩展。不同区域的扩展距离可以不同。若沉默不能跳过中间的标记，那么远点沉默的每个区域都应包含在近点沉默的区域中。",
    boundary:
      "只考虑一个起点、一个方向和完全阻断扩展的屏障。两点没有其他沉默来源，已经经过的标记都保持沉默。总数相容时只能说存在一种分配，实际是否有跳跃还要看逐区记录。",
    task: "固定甲、乙的两个总数，互换它们离起点的远近。再把屏障移到两点之间，看看哪些原来可能的分配被排除了。",
    refs: { slides: [69, 71, 72, 73], zh: [404], en: [520] },
    axes: [
      choose("从起点往外", ["先甲后乙", "先乙后甲"]),
      choose("屏障位置", ["远点之外", "两点之间"]),
      range("甲沉默", 0, 40, 5, 20, "区"),
      range("乙沉默", 0, 40, 5, 10, "区"),
    ],
    solve: ([reverse, barrier, a, b]) => {
      const [near, far] = reverse ? ["乙", "甲"] : ["甲", "乙"];
      const [n, f] = reverse ? [b, a] : [a, b];
      const limit = barrier ? 0 : n;
      const possible = f <= limit;
      const route = barrier ? ["起点", near, "屏障", far] : ["起点", near, far, "屏障"];
      const rule = barrier
        ? `屏障夹在两点之间，沉默最多到达${near}，不能到达${far}。`
        : `每个${far}沉默的区域里，${near}也必须沉默。${far}的沉默区最多有 ${n} 个。`;
      const result = possible
        ? `两项总数相容，可以分成两点都沉默 ${f} 区、仅${near}沉默 ${n - f} 区、仅${far}沉默 0 区、都未沉默 ${40 - n} 区。`
        : barrier
          ? `记录中有 ${f} 个区的${far}沉默，超过屏障允许的范围。`
          : `至少有 ${f - n} 个区的${far}沉默而${near}未沉默，与连续扩展矛盾。`;
      const proof = possible
        ? table(
            "一种符合记录的分配",
            ["都未", "仅" + near, "仅" + far, "两点都"],
            [["区域数", [40 - n, n - f, "0*", f + "*"]]],
          )
        : table(
            "远点总数超过上限",
            ["记录", "允许上限", "超出"],
            [[far + "沉默", [f, limit, f - limit + "*"]]],
          );
      return {
        prompt: `40 个虚构区域中，每区的排列都是${route.join(" → ")}。沉默只能从起点连续向右扩展，所经标记都沉默，遇屏障停止。各区的扩展距离可以不同，有的可以在到达第一个标记前就停下。甲在 ${a} 区沉默，乙在 ${b} 区沉默，同一区可以计入两项。两项总数能同时出现吗？`,
        figure: table(
          "同一批区域中的两个标记",
          ["近点", "远点", "屏障"],
          [
            ["位置", [near, far, barrier ? "两点之间" : "远点之外"]],
            ["沉默区数", [n, f, "—"]],
          ],
        ),
        check: {
          ask: "能为 40 个区域分配出符合条件的状态吗？",
          options: ["能分配", "有矛盾"],
          answer: possible ? 0 : 1,
          why: rule + result,
        },
        steps: [
          `从起点看，近点是${near}，在 ${n} 个区沉默。远点是${far}，在 ${f} 个区沉默。两项可能重叠，不能直接相加求区域数。`,
          rule + `记录中${far}沉默的区数为 ${f}，${possible ? "没有超过" : "超过了"}上限 ${limit}。`,
          result +
            (possible
              ? `这四类相加为 40。把共同沉默的 ${f} 区算回两边，就能还原两项总数。`
              : "至少有一项模型假设或记录需要重新核对。"),
        ],
        stepFigures: [
          tracks("从起点沿一个方向读图", [["排列", route.map((v) => (v === near ? v + "*" : v))]]),
          table(
            "先推断远点允许的范围",
            ["近点沉默", "远点最少", "远点最多"],
            [["区域数", [n, 0, limit + "*"]]],
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
  reason({
    key: "C08-U06/x-end-protection",
    title: "长度不变，末端就一定受到保护吗",
    intro:
      "端粒有两类可以分开观察的现象。一类是多轮复制后保留了多少末端材料，另一类是染色体末端能否避免异常相连。在一种保护模型中，末端折回形成环，并有蛋白质参与保护。",
    boundary:
      "长度记录反映损失与补偿的净结果，不能据此指定补偿机制。异常连接可以提示保护出了问题，未见异常也不能保证保护完整。这里只解释虚构图中的两项观察。",
    task: "先保持首末两轮等长，切换异常连接的记录。再让中间一轮变短，分别判断整个时期的净变化和保护证据。",
    refs: { slides: [78, 80, 81, 82, 84], en: [234, 235, 237], guide: [132, 133] },
    axes: [
      choose("三轮长度", ["逐轮缩短", "保持不变", "先短后恢复"], 2),
      choose("异常连接", ["图中可见", "图中未见", "缺少图像"]),
      choose("要判断的说法", ["全程有净损失", "有保护异常线索"], 1),
    ],
    solve: ([trend, record, claim]) => {
      const middle = trend === 1 ? 18 : 15,
        last = trend === 0 ? 12 : 18;
      const observed = ["图中可见", "图中未见", "缺少图像"][record];
      const ask = claim ? "末端保护可能异常" : "第三轮相对第一轮有净损失";
      const supported = claim ? record === 0 : last < 18;
      const changes =
        last < 18
          ? "首末两轮相差 6 格，有净损失。"
          : trend === 2
            ? "第二轮少了 3 格，第三轮又补回 3 格，首末两轮等长。"
            : "三轮都是 18 格，没有观察到净损失。";
      const evidence = [
        "图中出现两个末端异常相连的现象，提示保护可能异常。",
        "图中没有看到异常连接，这项记录没有给出保护异常的直接线索。",
        "没有记录连接状况，无法用它判断保护。",
      ][record];
      const result = claim ? evidence : changes;
      const proof = tree("让两项观察分别回答问题", "末端记录", [
        ["长度", `18 → ${last} 格`, last < 18 ? "净损失 6 格" : "净变化为零"],
        ["异常连接", observed, record === 0 ? "有异常线索" : record === 1 ? "未见线索" : "尚无记录"],
      ]);
      return {
        prompt: `三轮示意图用相同刻度，末端长度依次为 18、${middle}、${last} 格。另有一栏独立记录染色体末端之间的异常连接，标注为“${observed}”。现有记录能支持“${ask}”吗？`,
        figure: table(
          "三轮长度和独立的连接记录",
          ["第一轮", "第二轮", "第三轮", "异常连接"],
          [["档案", [18, middle, last, observed]]],
        ),
        check: {
          ask: `“${ask}”有相应的观察支持吗？`,
          options: ["有支持", "依据不足"],
          answer: supported ? 0 : 1,
          why: changes + evidence,
        },
        steps: [
          `用第三轮减第一轮，${last} − 18 = ${last - 18} 格。${changes}`,
          evidence + "这一栏只看末端之间是否异常相连。",
          `所问的是${claim ? "末端保护，要看连接记录" : "全程净损失，要看首末长度"}。${result}即使长度相同，连接状况也可能不同。`,
        ],
        stepFigures: [
          bars("三轮末端长度", "格", [
            ["第一轮", 18],
            ["第二轮", middle],
            ["第三轮", last],
          ]),
          tracks("连接记录独立于长度", [
            ["观察", record === 2 ? ["左端", "?", "右端"] : ["左端", record === 0 ? "相连*" : "未见*", "右端"]],
          ]),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
];
