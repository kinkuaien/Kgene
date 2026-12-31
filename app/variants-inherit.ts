import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { choose } from "../labs/math.ts";
import { fitCounts } from "../labs/mendel-math.ts";
import { bars, int, pairs, parts, tol, type Variants } from "./variant-kit.ts";

const normal = "假设正常分离、随机受精，各型等存活。";
const independent = "各位点独立，正常分离、随机受精，各型等存活。";
const percentInput = "填百分号前的数，保留两位小数。";
const percent = { unit: "%", tolerance: tol() };
const count = (answer: number, unit: string) => ({ answer, unit, tolerance: 0 });
// Round integer ratios only at the last division, including exact half-way cases.
const pct = (hits: number, total: number) => Math.round((10000 * hits) / total) / 100;

export const inherit: Variants = {
  "C01-U01/q1": {
    title: "合并两组记录求杂合比例",
    make(r) {
      const mixed = int(r, 110, 180),
        pure = int(r, 120, 220);
      const total = mixed + pure,
        answer = pct(mixed, total);
      return {
        prompt: `豌豆图册中，AA × aa 一栏有 ${mixed} 株子代，AA × AA 一栏有 ${pure} 株子代。每株从双亲各得一个等位基因，无突变。合并两栏，Aa 占百分之多少？${percentInput}`,
        figure: parts("两栏子代", "株", [
          ["AA × aa", mixed],
          ["AA × AA", pure],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "计算 Aa 在两栏子代中的占比，分母是多少株？",
            total,
            "株",
            [0, 1],
            "只产生 AA 的一栏也属于调查范围。",
            `两栏子代都要计入，共 ${mixed} + ${pure} ＝ ${total} 株。`,
          ),
        ],
        proof: graph.path(
          "两栏合并后数 Aa",
          [
            ["Aa", mixed + " 株"],
            ["全体", total + " 株"],
            ["杂合占比", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[pct(pure, total), "检查哪一栏的子代都能得到一份 a。"]],
        hint: "先确定每栏的双亲各能传什么，再看哪些子代应计入分子。",
        steps: [
          `AA 只传 A，aa 只传 a，所以第一栏 ${mixed} 株全是 Aa。`,
          `第二栏双亲都只传 A，${pure} 株全是 AA。两栏共 ${mixed} + ${pure} ＝ ${total} 株。`,
          `杂合子占 ${mixed} ÷ ${total} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C01-U02/q1": {
    title: "按分离模型预测白花数",
    make(r) {
      const east = 2 * int(r, 15, 42),
        west = 2 * int(r, 45, 78);
      const n = east + west,
        answer = n / 2;
      return {
        prompt: `校园花圃的模拟图中，东区有 ${east} 株、西区有 ${west} 株，都是 Rr × rr 的子代。RR 红花、Rr 粉花、rr 白花。${normal}两区合计期望有多少株白花？填整数。`,
        figure: parts("花圃分区", "株", [
          ["东区", east],
          ["西区", west],
        ]),
        ...count(answer, "株"),
        guide: [
          amount(
            "只看东区，期望有多少株开白花？",
            east / 2,
            "株",
            [0],
            "白花需要两份 r，分别看 Rr 和 rr 传出 r 的机会。",
            `rr 必传 r，Rr 有一半机会传 r。东区期望有 ${east} × 1/2 ＝ ${east / 2} 株白花。`,
          ),
        ],
        proof: graph.parts(
          "两区白花期望共 " + answer + " 株",
          "株",
          [
            ["东区", east / 2],
            ["西区", west / 2],
          ],
          [0, 1],
        ),
        pitfalls: [[n / 4, "检查另一方为 rr 时传出 r 的概率是否仍按一半算。"]],
        hint: "白花需要两份 r，先看哪一方一定能传 r。",
        steps: [
          "rr 一方只传 r，Rr 一方传 r 的机会为 1/2，所以每株开白花的概率为 1/2。",
          `两个区采用相同的分离模型，共有 ${east} + ${west} ＝ ${n} 株。`,
          `白花的期望数为 ${n} × 1/2 ＝ ${answer} 株。`,
        ],
      };
    },
  },
  "C01-U03/q2": {
    title: "合计两类重组型求重组率",
    make(r) {
      const a = int(r, 11, 19),
        b = int(r, 12, 22),
        p = int(r, 380, 510);
      const hits = a + b,
        n = p + hits,
        answer = pct(hits, n);
      return {
        prompt: `课堂模拟测交表中，每张子代卡都能直接反映一份配子。亲本型共 ${p} 张，重组型 Ab 有 ${a} 张、aB 有 ${b} 张。按全表估计重组率是多少？${percentInput}`,
        figure: parts("子代卡分类", "张", [
          ["亲本型", p],
          ["Ab", a],
          ["aB", b],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "估计重组率时，分子应计入多少张卡？",
            hits,
            "张",
            [1, 2],
            "看看哪些配子组合都归为重组型。",
            `Ab 和 aB 是两类不同的重组型，合计 ${a} + ${b} ＝ ${hits} 张。`,
          ),
        ],
        proof: graph.path(
          "合并重组型再除以全表",
          [
            ["Ab 与 aB", hits + " 张"],
            ["全表", n + " 张"],
            ["重组率", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [
          [pct(hits, p), "检查分母是否还要加上重组型。"],
          [pct(a, n), "检查另一类重组型是否也计入分子。"],
        ],
        hint: "两类重组记录都要计入，分母要覆盖整张表。",
        steps: [
          `两类重组型互斥，合计 ${a} + ${b} ＝ ${hits} 张。`,
          `加上亲本型，全表共 ${p} + ${hits} ＝ ${n} 张。`,
          `估计重组率为 ${hits} ÷ ${n} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C01-U04/q0": {
    title: "由配对规则推算胞嘧啶数",
    make(r) {
      const n = 2 * int(r, 200, 350),
        a = int(r, 46, 95);
      const answer = (n - 2 * a) / 2;
      return {
        prompt: `双链 DNA 的纸面配对图只含 A、T、G、C，所有碱基都按 A 与 T、G 与 C 配对。两条链共 ${n} 个碱基，其中 A 有 ${a} 个。图中共有多少个胞嘧啶 C？填整数。`,
        figure: bars("两链合计", "个", [
          ["全部碱基", n],
          ["其中 A", a],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            "两条链上留给 G 和 C 的位置共有多少个？",
            n - 2 * a,
            "个",
            [0, 1],
            "每扣除一个 A，别忘了同时扣除和它配对的 T。",
            `A 与 T 各有 ${a} 个，扣除后剩 ${n} − 2 × ${a} ＝ ${n - 2 * a} 个位置。`,
          ),
        ],
        proof: graph.parts(
          "两链全部碱基的分配",
          "个",
          [
            ["A", a],
            ["T", a],
            ["G", answer],
            ["C", answer],
          ],
          [3],
        ),
        pitfalls: [[n - 2 * a, "检查扣除 A 和 T 后，剩下的是否还包含 G。"]],
        hint: "图上给的是两链的碱基总数，每对要占两个位置。",
        steps: [
          `每个 A 都对应一个 T，所以 T 也有 ${a} 个，二者共 ${2 * a} 个。`,
          `留给 G 和 C 的位置有 ${n} − ${2 * a} ＝ ${n - 2 * a} 个。`,
          `G 与 C 等多，C 有 ${n - 2 * a} ÷ 2 ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C01-U05/q1": {
    title: "从基因型统计等位基因频率",
    make(r) {
      const dominant = int(r, 8, 32),
        het = int(r, 18, 54),
        other = int(r, 12, 41);
      const copies = 2 * dominant + het,
        n = dominant + het + other;
      const answer = Math.round((1000 * copies) / (2 * n)) / 1000;
      return {
        prompt: `班级图鉴收录了二倍体野花，常染色体某位点有 AA ${dominant} 株、Aa ${het} 株、aa ${other} 株。每株只计一次。A 的频率是多少？用 0 到 1 的数表示，保留三位小数。`,
        figure: parts("野花基因型", "株", [
          ["AA", dominant],
          ["Aa", het],
          ["aa", other],
        ]),
        unit: "无量纲",
        tolerance: tol(3),
        answer,
        guide: [
          amount(
            "三种基因型合起来，共有多少份 A？",
            copies,
            "份",
            [0, 1],
            "比较 AA 与 Aa，每株携带的 A 份数相同吗？",
            `AA 每株有两份 A，Aa 每株有一份，aa 没有。共 2 × ${dominant} + ${het} ＝ ${copies} 份。`,
          ),
          amount(
            "计算频率时，分母要计入这个位点的多少份等位基因？",
            2 * n,
            "份",
            [0, 1, 2],
            "二倍体的每株野花都提供两份，分母也要包括 a。",
            `所有植株共提供 2 × (${dominant} + ${het} + ${other}) ＝ ${2 * n} 份等位基因。`,
          ),
        ],
        proof: graph.path(
          "从个体换算为拷贝",
          [
            ["AA 提供 A", 2 * dominant + " 份"],
            ["Aa 提供 A", het + " 份"],
            ["A 占全部", copies + "/" + 2 * n],
            ["频率", answer.toFixed(3)],
          ],
          [3],
        ),
        pitfalls: [
          [
            Math.round((1000 * (dominant + het)) / n) / 1000,
            "检查分母是否按拷贝计，携带 A 的株数和 A 的份数含义不同。",
          ],
        ],
        hint: "每株提供两份等位基因，杂合子只贡献一份 A。",
        steps: [
          `共 ${dominant} + ${het} + ${other} ＝ ${n} 株，等位基因总数为 2 × ${n} ＝ ${2 * n} 份。`,
          `AA 每株贡献两份 A，Aa 每株一份，aa 没有 A，共 2 × ${dominant} + ${het} ＝ ${copies} 份。`,
          `A 的频率为 ${copies} ÷ ${2 * n} ≈ ${answer.toFixed(3)}。`,
        ],
      };
    },
  },

  "C02-U01/q1": {
    title: "数清隐性等位基因的份数",
    make(r) {
      const pure = int(r, 5, 18),
        het = int(r, 12, 31),
        rec = int(r, 6, 22);
      const answer = het + 2 * rec;
      return {
        prompt: `黑板上的二倍体豌豆卡每张代表一株。按常染色体基因型分为 AA ${pure} 张、Aa ${het} 张、aa ${rec} 张。a 是隐性等位基因，所有卡上合计有多少份 a？填整数。`,
        figure: parts("豌豆卡", "张", [
          ["AA", pure],
          ["Aa", het],
          ["aa", rec],
        ]),
        ...count(answer, "份"),
        guide: [
          amount(
            "只数 aa 这一叠卡，一共有多少份 a？",
            2 * rec,
            "份",
            [2],
            "逐个数一张 aa 卡上的小写字母。",
            `每张 aa 卡有两份 a，这一叠有 ${rec} × 2 ＝ ${2 * rec} 份。`,
          ),
        ],
        proof: graph.table(
          "逐类清点 a 的份数",
          ["卡数", "每张", "共计（份）"],
          [
            ["AA", [pure, 0, 0]],
            ["Aa", [het, 1, het]],
            ["aa", [rec, 2, 2 * rec]],
            ["合计", [pure + het + rec, "—", answer + "*"]],
          ],
        ),
        pitfalls: [
          [het + rec, "检查 aa 每张卡贡献几份 a。"],
          [2 * rec, "检查杂合型是否也带有 a。"],
        ],
        hint: "逐个数小写字母，别漏掉杂合子中的那一份。",
        steps: [
          `${pure} 张 AA 不含 a，${het} 张 Aa 共含 ${het} 份 a。`,
          `每张 aa 含两份 a，这一叠有 2 × ${rec} ＝ ${2 * rec} 份。`,
          `合计有 ${het} + ${2 * rec} ＝ ${answer} 份 a。`,
        ],
      };
    },
  },
  "C02-U02/q1": {
    title: "只在第二代统计白花比例",
    make(r) {
      const first = int(r, 50, 90),
        purple = int(r, 100, 170),
        white = int(r, 29, 48);
      const n = purple + white,
        answer = pct(white, n);
      return {
        prompt: `小组给花色相册写图注。F₁ 有紫花 ${first} 株，F₂ 有紫花 ${purple} 株、白花 ${white} 株，各株都只拍了一次。白花占 F₂ 的百分之多少？${percentInput}`,
        figure: bars("相册记录", "株", [
          ["F₁ 紫", first],
          ["F₂ 紫", purple],
          ["F₂ 白", white],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "按题目指定的世代，计算白花比例的分母是多少株？",
            n,
            "株",
            [1, 2],
            "先按世代筛选，再合并这一代的两种花色。",
            `只看 F₂，紫花与白花共 ${purple} + ${white} ＝ ${n} 株。`,
          ),
        ],
        proof: graph.path(
          "只用 F₂ 计算白花比例",
          [
            ["白花", white + " 株"],
            ["F₂ 合计", n + " 株"],
            ["白花占比", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[pct(white, n + first), "检查分母中是否混入了第一代植株。"]],
        hint: "先按世代划定统计范围，再按颜色分类。",
        steps: [
          `题目只问 F₂，F₁ 的 ${first} 株紫花不参加计算。`,
          `F₂ 共有 ${purple} + ${white} ＝ ${n} 株，其中白花 ${white} 株。`,
          `白花比例为 ${white} ÷ ${n} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U03/q0": {
    title: "显性子代全为杂合子的概率",
    make(r) {
      const n = int(r, 2, 12);
      const answer = pct(2 ** n, 3 ** n);
      return {
        prompt: `豌豆模拟器设定双亲为 Aa × Aa，A 对 a 完全显性。${normal}各子代相互独立。已知屏幕上的 ${n} 株子代都显性，它们全是 Aa 的概率是多少？${percentInput}`,
        figure: pairs("屏幕记录", [
          ["双亲", "Aa × Aa"],
          ["全显性", `${n} 株`],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            `给每株画四个等权格。限定显性后，每株各选一格，${n} 株共有多少种选法？`,
            3 ** n,
            "种",
            [0, 1],
            "两种来源的 Aa 各占一格。先去掉隐性格，再把各株的选择数相乘。",
            `每株保留 AA、Aa、Aa 三格，各株独立，共有 3^${n} ＝ ${3 ** n} 种等可能的组合。`,
          ),
        ],
        proof: graph.path(
          "显性组内逐株相乘",
          [
            ["单株为 Aa", "2/3"],
            [n + " 株全为 Aa", `${2 ** n}/${3 ** n}`],
            ["联合概率", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[pct(1, 2 ** n), "检查每株均显性时，是否还应保留 aa 格。"]],
        hint: "先从每株的可能基因型中去掉隐性纯合子，再考虑整组。",
        steps: [
          "Aa × Aa 的 AA、Aa、aa 各占 1/4、2/4、1/4。",
          "已知显性就只剩 AA 和 Aa，单株为 Aa 的条件概率是 2 ÷ (1 + 2) ＝ 2/3。",
          `双亲基因型已定，逐株限定显性后仍独立。${n} 株全为 Aa 的概率为 (2/3)^${n} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U03/q2": {
    title: "预测首个测交子代为 aa 的家系数",
    make(r) {
      const n = 3 * int(r, 12, 112),
        answer = n / 3;
      return {
        prompt: `A 对 a 完全显性。从 Aa × Aa 的显性子代中独立随机选取 ${n} 株，各与 aa 测交，每个家系只记录首个子代。${normal}预计多少个家系记录到 aa？填整数。`,
        figure: pairs("每家只看首个子代", [
          ["入选来源", "Aa × Aa"],
          ["另一亲本", "aa"],
          ["显性亲本", n + " 株"],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            `入选的 ${n} 株显性亲本中，期望有多少株是 Aa？`,
            (2 * n) / 3,
            "株",
            [0, 2],
            "先按显性筛掉 aa，再看其余格子中 Aa 占几格。",
            `显性组中 AA 与 Aa 的理论比为 1∶2，Aa 的期望数为 ${n} × 2/3 ＝ ${(2 * n) / 3} 株。`,
          ),
        ],
        proof: graph.path(
          "首个子代为 aa 的家系期望数",
          [
            ["家系", n + " 个"],
            ["入选株为 Aa", (2 * n) / 3 + " 个（期望）"],
            ["首个子代为 aa", answer + " 个（期望）"],
          ],
          [2],
        ),
        pitfalls: [[(2 * n) / 3, "检查入选株为 Aa 后，首个子代是否一定为 aa。"]],
        hint: "先在显性亲本中找出可能传出 a 的一类，再看它实际传出 a 的机会。",
        steps: [
          "Aa × Aa 产生的显性个体中，AA 与 Aa 的理论比为 1∶2，所以入选株是 Aa 的概率为 2/3。",
          "另一亲本 aa 必传 a。入选株必须是 Aa 且传出 a，首个子代为 aa 的概率是 2/3 × 1/2 ＝ 1/3。",
          `每个家系只有一条记录。预计有 ${n} × 1/3 ＝ ${answer} 个家系首个子代为 aa。`,
        ],
      };
    },
  },
  "C02-U04/q0": {
    title: "只出现一种显性性状的期望数",
    make(r) {
      const a = 4 * int(r, 10, 28),
        b = 4 * int(r, 30, 60);
      const n = a + b,
        answer = n / 2;
      return {
        prompt: `两组同学分别拿到 ${a} 张和 ${b} 张虚拟子代卡，均来自 AaBb × aabb。A、B 分别使花呈紫色和叶带斑点，均完全显性。${independent}合起来，恰有一种显性性状的卡期望有多少张？填整数。`,
        figure: parts("两组子代卡", "张", [
          ["甲组", a],
          ["乙组", b],
        ]),
        ...count(answer, "张"),
        guide: [
          amount(
            "合并两组卡片，期望有多少张是紫花且叶片无斑点？",
            n / 4,
            "张",
            [0, 1],
            "aabb 只传 ab，另一方应传哪一组字母才能只显示紫花？",
            `AaBb 传 Ab 的概率为 1/4。只显示紫花的期望数为 (${a} + ${b}) × 1/4 ＝ ${n / 4} 张。`,
          ),
        ],
        proof: graph.parts(
          "恰有一项显性的期望共 " + answer + " 张",
          "张",
          [
            ["两项显性", n / 4],
            ["仅花色", n / 4],
            ["仅叶斑", n / 4],
            ["均隐性", n / 4],
          ],
          [1, 2],
        ),
        pitfalls: [[n / 4, "检查恰有一项显性是否有两种位置。"]],
        hint: "只开紫花和只有叶斑是两种不同的合格情形。",
        steps: [
          "aabb 只能传 ab，AaBb 传 AB、Ab、aB、ab 的机会各为 1/4。",
          "Ab 对应只有紫花，aB 对应只有叶斑，合计概率为 1/4 + 1/4 ＝ 1/2。",
          `两组合计 ${a} + ${b} ＝ ${n} 张，期望符合条件的有 ${n} × 1/2 ＝ ${answer} 张。`,
        ],
      };
    },
  },
  "C02-U04/q2": {
    title: "三种性状中恰有两种显性",
    make(r) {
      const pages = int(r, 4, 20),
        size = 64;
      const n = pages * size,
        answer = (n * 27) / 64;
      return {
        prompt: `植物图册用三栏分别记花色、叶形和果色。每株都是 AaBbCc × AaBbCc 的模拟子代，三个位点分别决定这三种性状，大写均完全显性。${independent}图册有 ${pages} 页，每页 ${size} 株且不重复。恰有两栏显性的期望株数是多少？填整数。`,
        figure: pairs("图册容量", [
          ["页数", `${pages} 页`],
          ["每页", `${size} 株`],
        ]),
        ...count(answer, "株"),
        guide: [
          amount(
            "全册中，只有花色隐性、其余两栏显性的期望株数是多少？",
            9 * pages,
            "株",
            [0, 1],
            "先固定隐性所在的栏，把这一栏和另外两栏各自的概率相乘。",
            `仅花色隐性的概率为 1/4 × 3/4 × 3/4 ＝ 9/64。全册期望有 ${pages} × ${size} × 9/64 ＝ ${9 * pages} 株。`,
          ),
        ],
        proof: graph.parts(
          "恰有两项显性的期望共 " + answer + " 株",
          "株",
          [
            ["仅花色隐性", 9 * pages],
            ["仅叶形隐性", 9 * pages],
            ["仅果色隐性", 9 * pages],
          ],
          [0, 1, 2],
        ),
        pitfalls: [[9 * pages, "检查唯一的隐性性状是否可以落在不同栏。"]],
        hint: "先指定哪一栏隐性，再考虑这一栏有几种选法。",
        steps: [
          "每栏显性的概率为 3/4，隐性的概率为 1/4。只在花色一栏隐性的概率为 1/4 × 3/4 × 3/4 ＝ 9/64。",
          "隐性栏也可以是叶形或果色，三种情况互斥，合计为 3 × 9/64 ＝ 27/64。",
          `全册有 ${pages} × ${size} ＝ ${n} 株，期望有 ${n} × 27/64 ＝ ${answer} 株恰有两栏显性。`,
        ],
      };
    },
  },
  "C02-U05/q0": {
    title: "恰有指定个数为隐性纯合子",
    make(r) {
      const n = int(r, 6, 14),
        k = int(r, 2, 4);
      const ways = choose(n, k),
        answer = pct(ways, 2 ** n);
      return {
        prompt: `遗传棋盘上有 ${n} 个空格，各格独立显示一个 Aa × aa 的模拟子代，Aa 与 aa 等可能。恰好有 ${k} 格显示 aa 的概率是多少？${percentInput}`,
        figure: pairs("棋盘条件", [
          ["总格数", `${n} 格`],
          ["要求 aa", `${k} 格`],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            `只看 aa 所在的位置，从 ${n} 格中选出 ${k} 格共有多少种选法？`,
            ways,
            "种",
            [0, 1],
            "交换已选格子的先后顺序，棋盘显示的结果不会变。",
            `其余格子都显示 Aa，选定位置就确定了整盘。共有 C(${n}, ${k}) ＝ ${ways} 种选法。`,
          ),
        ],
        proof: graph.path(
          "按 aa 出现的位置计数",
          [
            ["选 " + k + " 格", ways + " 种"],
            ["全部排列", 2 ** n + " 种"],
            ["恰好命中", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[pct(1, 2 ** n), "检查是否只计算了某一种固定排列。"]],
        hint: "先固定 aa 占哪些格，再数有多少种位置组合。",
        steps: [
          `固定 ${k} 格为 aa，其余 ${n - k} 格为 Aa。每种指定排法的概率是 (1/2)^${n} ＝ 1/${2 ** n}。`,
          `从 ${n} 格中选 ${k} 格，共有 C(${n}, ${k}) ＝ ${ways} 种排法。`,
          `各排法互斥，恰有 ${k} 格为 aa 的概率为 ${ways}/${2 ** n} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U05/q1": {
    title: "至少看到一次隐性表型",
    make(r) {
      const n = int(r, 2, 15);
      const answer = pct(4 ** n - 3 ** n, 4 ** n);
      return {
        prompt: `课堂转盘有 4 个等大扇区，分别写着 AA、Aa、Aa、aa，只有 aa 这 1 个扇区画白花。每次独立等概率停在一个扇区。转 ${n} 次，至少看到一次白花的概率是多少？${percentInput}`,
        figure: pairs("转盘规则", [
          ["等大扇区", "4 个"],
          ["白花扇区", "1 个"],
          ["次数", `${n} 次`],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            `转 ${n} 次都没看到白花的概率是多少？用 0 到 1 的数表示。`,
            (3 / 4) ** n,
            "无量纲",
            [0, 1, 2],
            "每次都得停在没有白花的扇区。独立重复时，把这些概率相乘。",
            `有 4 − 1 ＝ 3 个扇区没有白花，连续 ${n} 次都不见白花的概率是 (3/4)^${n} ＝ ${3 ** n}/${4 ** n}。取补集时用这个分数。`,
            6,
          ),
        ],
        proof: graph.path(
          "从全部结果中去掉零次",
          [
            ["全部", 4 ** n + " 种"],
            ["从未见白花", 3 ** n + " 种"],
            ["至少一次", 4 ** n - 3 ** n + " 种"],
            ["所占比例", answer.toFixed(2) + "%"],
          ],
          [2, 3],
        ),
        pitfalls: [[pct(3 ** n, 4 ** n), "检查算出的是否是一次也没看到的概率。"]],
        hint: "与至少一次相反的情形是一次都没看到。",
        steps: [
          "四个扇区中有三个没有白花，单次不见白花的概率为 3/4。",
          `各次独立，${n} 次都不见白花的概率为 (3/4)^${n}。`,
          `取补集，至少一次见到白花的概率为 1 − (3/4)^${n} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U06/q0": {
    title: "核对四类等比例的卡方值",
    make(r) {
      const e = int(r, 32, 72),
        a = int(r, 0, 10),
        b = int(r, 0, 9);
      const obs = [e + a, e - a, e + b, e - b];
      const { n, statistic } = fitCounts(obs, [1, 1, 1, 1], false)!;
      const answer = Math.round(statistic * 100) / 100;
      return {
        prompt: `模拟测交的独立记录中，黄圆、黄皱、绿圆、绿皱依次为 ${obs.join("、")} 粒。按事先指定的 1∶1∶1∶1 模型，未校正的 Pearson χ² 是多少？结果无量纲，保留两位小数。`,
        figure: parts("四类种子", "粒", [
          ["黄圆", obs[0]],
          ["黄皱", obs[1]],
          ["绿圆", obs[2]],
          ["绿皱", obs[3]],
        ]),
        unit: "无量纲",
        tolerance: tol(),
        answer,
        guide: [
          amount(
            "按四类等比例的模型，每一类期望有多少粒？",
            e,
            "粒",
            [0, 1, 2, 3],
            "先求四类总粒数，再按模型给的份数分配。",
            `四类权重相同，每类期望为 (${obs.join(" + ")}) ÷ 4 ＝ ${e} 粒。`,
          ),
          amount(
            "把每一类的实测数减去期望数，四个偏差的平方和是多少？",
            2 * (a * a + b * b),
            "粒²",
            [0, 1, 2, 3],
            "正负偏差会抵消，先逐格平方再相加。",
            `四格偏差依次为 ${[a, -a, b, -b].join("、")}，平方和为 2 × ${a}² + 2 × ${b}² ＝ ${2 * (a * a + b * b)} 粒²。`,
          ),
        ],
        proof: graph.table(
          "各格偏差平方同除以 " + e + "，χ² ≈ " + answer.toFixed(2),
          ["实测（粒）", "偏差", "偏差平方"],
          ["黄圆", "黄皱", "绿圆", "绿皱"].map((label, i) => [
            label,
            [obs[i], obs[i] - e, (obs[i] - e) ** 2 + "*"],
          ]),
        ),
        pitfalls: [[2 * (a * a + b * b), "检查平方偏差是否还需除以每格期望数。"]],
        hint: "每格都要用实测数与期望数的差的平方除以期望数。",
        steps: [
          `合计 ${obs.join(" + ")} ＝ ${n} 粒，每格期望数为 ${n} ÷ 4 ＝ ${e} 粒。`,
          `按题中顺序，实测数减去 ${e} 得到的偏差为 ${[a, -a, b, -b].join("、")}。`,
          `四格贡献相加，χ² ＝ (${a * a} + ${a * a} + ${b * b} + ${b * b}) ÷ ${e} ≈ ${answer.toFixed(2)}。`,
        ],
      };
    },
  },
  "C02-U06/q2": {
    title: "补足最小类别的期望数",
    make(r) {
      const current = int(r, 41, 70),
        minimum = 5;
      const required = 16 * minimum,
        answer = required - current;
      return {
        prompt: `统计课上已有 ${current} 张虚拟子代卡。按预设的 9∶3∶3∶1 模型，老师要求每类期望数至少为 ${minimum} 张。整套卡最少还缺多少张？填整数。`,
        figure: pairs("卡片清单", [
          ["已有", `${current} 张`],
          ["理论比", "9∶3∶3∶1"],
          ["每类下限", `${minimum} 张`],
        ]),
        ...count(answer, "张"),
        guide: [
          amount(
            `按现有的 ${current} 张卡计算，理论比例最小的一类期望有多少张？`,
            current / 16,
            "张",
            [0, 1],
            "找出最小一类在全部理论份数中占的比例。期望数可以是小数。",
            `四类共 9 + 3 + 3 + 1 ＝ 16 份，最小一类的期望数为 ${current} ÷ 16 ＝ ${current / 16} 张。`,
            current % 16 ? 4 : undefined,
          ),
        ],
        proof: graph.parts(
          "达到每格下限共需 " + required + " 张",
          "张",
          [
            ["已有", current],
            ["还缺", answer],
          ],
          [1],
        ),
        pitfalls: [[required, "检查求的是总量还是需要补的数量。"]],
        hint: "先用比例最小的一类确定总数下限，再扣掉已有的卡。",
        steps: [
          "四类共 9 + 3 + 3 + 1 ＝ 16 份，最小一类的期望数是总数的 1/16。",
          `要让这一类期望数至少为 ${minimum} 张，总数至少为 ${minimum} × 16 ＝ ${required} 张，此时其余三类也达标。`,
          `已有 ${current} 张，还缺 ${required} − ${current} ＝ ${answer} 张。该标准只约束期望数。`,
        ],
      };
    },
  },
  "C02-U07/q1": {
    title: "合并携带与性别条件求概率",
    make(r) {
      const carrier = int(r, 30, 75),
        other = 100 - carrier;
      const answer = pct(carrier, 400);
      return {
        prompt: `虚构小兽的系谱卡中，${carrier} 张的母方为 X⁺Xᵐ，${other} 张为 X⁺X⁺，父方均为 X⁺Y。斑纹为完全外显的 X 连锁隐性性状，只有 XᵐY 或 XᵐXᵐ 有斑纹。无突变，亲本各等概率传出一条性染色体，双方独立。等概率抽一张卡，其一个随机子代既为 XY 又有斑纹的概率是多少？${percentInput}`,
        figure: parts("按母方分类", "张", [
          ["X⁺Xᵐ", carrier],
          ["X⁺X⁺", other],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "随机抽卡后，先不限制父方传什么，母方传出 Xᵐ 的概率是百分之多少？",
            carrier / 2,
            "%",
            [0, 1],
            "先看哪类卡上的母方有 Xᵐ，再考虑它传出这条染色体的机会。",
            `只有 X⁺Xᵐ 母方能传 Xᵐ，概率为 ${carrier} ÷ (${carrier} + ${other}) × 1/2 ＝ ${carrier / 2}%。`,
            carrier % 2 ? 1 : undefined,
          ),
        ],
        proof: graph.path(
          "按卡片与子代组合计数",
          [
            ["每张卡", "4 格"],
            ["全部卡", 4 * (carrier + other) + " 格"],
            ["有斑纹且 XY", carrier + " 格"],
            ["联合概率", answer.toFixed(2) + "%"],
          ],
          [2, 3],
        ),
        pitfalls: [[carrier / 2, "检查是否同时计入父方传出 Y 的机会。"]],
        hint: "抽到哪类卡、父方传什么、母方传什么，这三件事都要考虑。",
        steps: [
          `只有 X⁺Xᵐ 母方可能传 Xᵐ，抽中这类卡的概率为 ${carrier}/(${carrier} + ${other}) ＝ ${carrier}/100。`,
          "在这类卡上，父方传 Y 和母方传 Xᵐ 的概率各为 1/2，同时发生的概率为 1/4。",
          `计入抽卡机会，所求概率为 ${carrier}/100 × 1/4 ＝ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U07/q2": {
    title: "同一家系至少一个子代表现隐性",
    make(r) {
      const n = int(r, 2, 13);
      const answer = pct(4 * (4 ** n - 3 ** n), 9 * 4 ** n);
      return {
        prompt: `虚拟家系中，甲、乙各自来自独立的 Aa × Aa 家系，都没有条纹。常染色体上只有 aa 有条纹，完全外显，无突变。${normal}甲乙作为同一对亲本，基因型给定后各子代独立。其 ${n} 个子代中至少一个有条纹的概率是多少？${percentInput}`,
        figure: pairs("两支家系", [
          ["甲的双亲", "Aa × Aa"],
          ["乙的双亲", "Aa × Aa"],
          ["子代", `${n} 个`],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "已知甲、乙都没有条纹，双方均为 Aa 的概率是多少？用 0 到 1 的数表示。",
            4 / 9,
            "无量纲",
            [0, 1],
            "先在每支家系中排除 aa，再合并两支独立家系的概率。",
            "各自都只剩 AA、Aa、Aa 三个等权格，双方均为 Aa 的概率为 2/3 × 2/3 ＝ 4/9。后续计算保留分数。",
            4,
          ),
          amount(
            `若甲、乙都是 Aa，${n} 个子代全都没有条纹的概率是多少？用 0 到 1 的数表示。`,
            (3 / 4) ** n,
            "无量纲",
            [2],
            "固定这对亲本后，各子代独立。先看一个子代无条纹的概率。",
            `每个子代有四格，其中三格无条纹。整组都无条纹的概率是 (3/4)^${n} ＝ ${3 ** n}/${4 ** n}。后续计算保留分数。`,
            6,
          ),
        ],
        proof: graph.path(
          "同一对亲本只筛选一次",
          [
            ["双方均携带", "4/9"],
            ["此时全无条纹", `(3/4)^${n}`],
            ["此时至少一名", `1 − (3/4)^${n}`],
            ["联合概率", answer.toFixed(2) + "%"],
          ],
          [0, 3],
        ),
        pitfalls: [[pct(4 ** n - 3 ** n, 4 ** n), "检查双亲是否已确定都携带，还是还需要计入这一条件的概率。"]],
        hint: "甲乙是否都携带 a 只需判断一次。先在双方都携带的条件下考虑整组子代。",
        steps: [
          "无条纹排除了 aa，甲、乙各有 2/3 的概率为 Aa，两者都是 Aa 的概率为 2/3 × 2/3 ＝ 4/9。",
          `只有双方都是 Aa 才可能出现条纹。此时每个子代无条纹的概率为 3/4，${n} 个全无条纹的概率为 (3/4)^${n}。`,
          `用条件概率乘双方携带的概率，至少一个有条纹的概率为 4/9 × [1 − (3/4)^${n}] ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C02-U08/q1": {
    title: "按两方实际比例预测双隐性数",
    make(r) {
      const a = 5 * int(r, 3, 8),
        b = 5 * int(r, 3, 9),
        n = 400 * int(r, 5, 10);
      const answer = (n * a * b) / 10000;
      return {
        prompt: `遗传模拟游戏中，每个子代由甲乙两个转盘各独立转一次决定。甲盘出现 ab 的概率为 ${a}%，乙盘为 ${b}%，其余结果均不是 ab。只有两盘都出现 ab 才记作 aabb。共记录 ${n} 个子代，aabb 的期望数是多少？填整数。`,
        figure: pairs("转盘与记录", [
          ["甲盘 ab", `${a}%`],
          ["乙盘 ab", `${b}%`],
          ["子代", `${n} 个`],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            "只看甲盘，期望有多少个子代从甲盘得到 ab？",
            (n * a) / 100,
            "个",
            [0, 2],
            "暂时不对乙盘的结果加限制，每个子代都对应一次甲盘转动。",
            `甲盘每次出现 ab 的概率为 ${a}%，期望对应 ${n} × ${a}% ＝ ${(n * a) / 100} 个子代。`,
          ),
        ],
        proof: graph.path(
          "双盘同时出现 ab 的期望数",
          [
            ["全部", n + " 个"],
            ["甲盘符合", (n * a) / 100 + " 个（期望）"],
            ["两盘符合", answer + " 个（期望）"],
          ],
          [2],
        ),
        pitfalls: [[n / 16, "检查应使用题给的两个转盘概率，还是默认两盘都为四分之一。"]],
        hint: "题目给了各自的 ab 比例，不必假定每种组合等可能。",
        steps: [
          `甲盘给出 ab 的概率为 ${a}/100，乙盘给出的概率为 ${b}/100。`,
          `两盘独立，一次得到 aabb 的概率为 ${a}/100 × ${b}/100 ＝ ${a * b}/10000。`,
          `在 ${n} 个子代中，aabb 的期望数为 ${n} × ${a * b}/10000 ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C02-U08/q2": {
    title: "待定记录能改变多少个百分点",
    make(r) {
      const dark = int(r, 112, 160),
        light = int(r, 41, 70),
        pending = int(r, 3, 19);
      const n = dark + light + pending,
        answer = pct(pending, n);
      return {
        prompt: `花色相册有深色 ${dark} 张、浅色 ${light} 张，还有 ${pending} 张待定。已分类照片保持原样，待定照片最终都归入深色或浅色。按全部照片计算，浅色比例的最大值和最小值相差多少个百分点？保留两位小数。`,
        figure: parts("照片分类", "张", [
          ["深色", dark],
          ["浅色", light],
          ["待定", pending],
        ]),
        unit: "个百分点",
        tolerance: tol(),
        answer,
        guide: [
          amount(
            "全部待定照片归类后，浅色照片最多有多少张？",
            light + pending,
            "张",
            [1, 2],
            "已确定的深色照片不变。想让浅色最多，待定照片该归到哪一类？",
            `把待定照片全部归入浅色，浅色最多有 ${light} + ${pending} ＝ ${light + pending} 张。`,
          ),
        ],
        proof: graph.table(
          "浅色占比相差 " + answer.toFixed(2) + " 个百分点",
          ["浅色（张）", "总数（张）"],
          [
            ["待定全深", [light, n]],
            ["待定全浅", [light + pending, n]],
            ["增加", [pending + "*", 0]],
          ],
        ),
        pitfalls: [[pct(pending, dark + light), "检查分母是否包含待定照片。"]],
        hint: "让待定照片分别全归深色和全归浅色，两种情形的总张数相同。",
        steps: [
          `照片共 ${dark} + ${light} + ${pending} ＝ ${n} 张，两种极端情形都用这个分母。`,
          `浅色最少有 ${light} 张，最多有 ${light} + ${pending} ＝ ${light + pending} 张。`,
          `两端比例之差换成百分点为 (${light + pending} − ${light}) ÷ ${n} × 100 ≈ ${answer.toFixed(2)} 个百分点。`,
        ],
      };
    },
  },

  "C03-U01/q1": {
    title: "合并两组花色记录预测浅花数",
    make(r) {
      const a = 2 * int(r, 18, 45),
        b = int(r, 98, 150);
      const answer = a / 2 + b;
      return {
        prompt: `花展的虚拟展板上，RR 开深色花，RW 开浅色花，WW 开白花。甲区记录 RW × WW 的子代 ${a} 株，乙区记录 RR × WW 的子代 ${b} 株。${normal}两区合计期望有多少株开浅色花？填整数。`,
        figure: parts("展板子代", "株", [
          ["RW × WW", a],
          ["RR × WW", b],
        ]),
        ...count(answer, "株"),
        guide: [
          amount(
            "只看甲区，开浅色花的期望株数是多少？",
            a / 2,
            "株",
            [0],
            "浅色花需要 RW。WW 一方只能传 W，再看 RW 一方传出 R 的机会。",
            `RW 传 R 的概率为 1/2，甲区浅色花期望有 ${a} × 1/2 ＝ ${a / 2} 株。`,
          ),
        ],
        proof: graph.parts(
          "两区浅色期望共 " + answer + " 株",
          "株",
          [
            ["甲区", a / 2],
            ["乙区", b],
          ],
          [0, 1],
        ),
        pitfalls: [[(a + b) / 2, "检查乙区亲本是否与甲区一样只有一半机会得到 RW。"]],
        hint: "两个区都有一方只传 W，分别看另一方给 R 的机会。",
        steps: [
          `甲区 RW 有一半机会传 R，浅色 RW 的期望数为 ${a} × 1/2 ＝ ${a / 2} 株。`,
          `乙区 RR 一定传 R，WW 一定传 W，${b} 株全是浅色 RW。`,
          `两区合计期望有 ${a / 2} + ${b} ＝ ${answer} 株开浅色花。`,
        ],
      };
    },
  },
  "C03-U01/q2": {
    title: "由甲标志推算双标志概率",
    make(r) {
      const a = int(r, 10, 42),
        b = int(r, 12, 46);
      const both = 2 * (a + b),
        marked = 3 * a + 4 * b,
        answer = pct(both, marked);
      return {
        prompt: `课堂卡盒有 ${a} 张 AB × AB 和 ${b} 张 AB × AA 的亲本卡。等概率抽一张，再按卡面随机生成一个子代。${normal}同一位点共显性，AA 仅有甲标志，AB 兼有甲乙，BB 仅有乙。已知该子代带甲标志，也带乙的概率是多少？${percentInput}`,
        figure: parts("亲本卡", "张", [
          ["AB × AB", a],
          ["AB × AA", b],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "每张亲本卡都画成四个等权格，全盒共有多少格带甲标志？",
            marked,
            "格",
            [0, 1],
            "AA 和 AB 都带甲。比较两种亲本卡各能产生几格 BB。",
            `AB × AB 每卡排除一格 BB，AB × AA 全部保留。带甲的共有 3 × ${a} + 4 × ${b} ＝ ${marked} 格。`,
          ),
        ],
        proof: graph.table(
          "每卡四格，带甲者中双标志占 " + answer.toFixed(2) + "%",
          ["带甲格数", "双标志格数"],
          [
            ["AB × AB", [3 * a, 2 * a]],
            ["AB × AA", [4 * b, 2 * b]],
            ["合计", [marked + "*", both + "*"]],
          ],
        ),
        pitfalls: [[pct(both, 4 * (a + b)), "检查已知带甲后分母中是否还含只带乙的格子。"]],
        hint: "每张卡都画成四个等权格，只在带甲的格子中数双标志。",
        steps: [
          `每张 AB × AB 卡的四格是 AA、AB、AB、BB，带甲的有三格，双标志有两格。${a} 张卡贡献 ${3 * a} 格带甲。`,
          `每张 AB × AA 卡的四格有两个 AA、两个 AB，全部带甲。${b} 张卡贡献 ${4 * b} 格带甲。`,
          `带甲共 ${3 * a} + ${4 * b} ＝ ${marked} 格，其中兼有乙的有 2 × (${a} + ${b}) ＝ ${both} 格。`,
          `条件概率为 ${both}/${marked} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C03-U02/q0": {
    title: "按存活总数预测非黄色个体数",
    make(r) {
      const n = 3 * int(r, 21, 95);
      const answer = n / 3;
      return {
        prompt: `虚拟小鼠家系图中，双亲为 Yy × Yy，正常分离、随机受精。YY 在计数前均不存活，Yy 黄色、yy 非黄色且两型均存活。图上有 ${n} 只存活子代，其中非黄色的条件期望数是多少只？填整数。`,
        figure: pairs("家系计数条件", [
          ["双亲", "Yy × Yy"],
          ["计数前排除", "YY"],
          ["存活", `${n} 只`],
        ]),
        ...count(answer, "只"),
        guide: [
          amount(
            `在这 ${n} 只存活子代中，黄色 Yy 的期望数是多少只？`,
            (2 * n) / 3,
            "只",
            [0, 1, 2],
            "存活记录不含 YY，先把四格中的 YY 去掉再分配。",
            `留下 Yy、Yy、yy 三个等权格，黄色期望有 ${n} × 2/3 ＝ ${(2 * n) / 3} 只。`,
          ),
        ],
        proof: graph.parts(
          "存活组内的条件期望数",
          "只",
          [
            ["黄色 Yy", (2 * n) / 3],
            ["非黄色 yy", answer],
          ],
          [1],
        ),
        pitfalls: [[n / 4, "检查是否把计数前已排除的 YY 也放进了分母。"]],
        hint: "给出的是存活数，要先在存活的基因型之间重新分配概率。",
        steps: [
          "Yy × Yy 的四个等权格中有一个 YY、两个 Yy 和一个 yy。",
          "排除 YY 后，三个存活格中有一个非黄色 yy，所以存活条件下非黄色占 1/3。",
          `图上的 ${n} 只都已存活，非黄色的条件期望数为 ${n} × 1/3 ＝ ${answer} 只。`,
        ],
      };
    },
  },
  "C03-U02/q1": {
    title: "新增等位基因能多出几种杂合型",
    make(r) {
      const old = int(r, 4, 15),
        extra = int(r, 2, 7);
      const n = old + extra,
        before = choose(old, 2),
        after = choose(n, 2);
      const answer = after - before;
      return {
        prompt: `二倍体模型的符号表原有 ${old} 种等位基因，新版又列入 ${extra} 种不同的新等位基因，都在同一常染色体位点。所有组合都可行，交换亲本来源算同一种。理论上比原来多出多少种杂合基因型？填整数。`,
        figure: parts("等位基因种类", "种", [
          ["原有", old],
          ["新增", extra],
        ]),
        ...count(answer, "种"),
        guide: [
          amount(
            "恰好含一种原有等位基因和一种新增等位基因的杂合型有多少种？",
            old * extra,
            "种",
            [0, 1],
            "从原有和新增两组各选一个，每对只会被选到一次。",
            `每个原有符号都能与 ${extra} 个新符号配对，共 ${old} × ${extra} ＝ ${old * extra} 种。`,
          ),
        ],
        proof: graph.parts(
          "新增杂合型共 " + answer + " 种",
          "种",
          [
            ["新旧搭配", old * extra],
            ["两种新版本", choose(extra, 2)],
          ],
          [0, 1],
        ),
        pitfalls: [
          [old * extra, "检查两个不同新版本之间的组合是否也应计入。"],
          [after, "检查是否扣除了原有的杂合型。"],
        ],
        hint: "一个杂合型对应两个不同符号组成的无序对。分别数新版和旧版。",
        steps: [
          `旧版选两个不同符号，交换顺序只计一次，共 ${old} × ${old - 1} ÷ 2 ＝ ${before} 种。`,
          `新版有 ${old} + ${extra} ＝ ${n} 种符号，可组成 ${n} × ${n - 1} ÷ 2 ＝ ${after} 种杂合型。`,
          `因此多出 ${after} − ${before} ＝ ${answer} 种杂合型。`,
        ],
      };
    },
  },
  "C03-U03/q0": {
    title: "在黄色组内推算杂合概率",
    make(r) {
      const a = int(r, 110, 240),
        b = int(r, 105, 185);
      const answer = pct(a + 2 * b, 2 * (a + b));
      return {
        prompt: `虚拟毛色图册只收录黄色子代。甲册有 ${a} 张，来自 BbEe × BbEe，乙册有 ${b} 张，来自 BBEe × bbEe。ee 一律黄色，含 E 均不黄。${independent}每张都按相应家系的黄色条件分布独立生成。合并后等概率抽一张，抽到 Bbee 的概率是多少？${percentInput}`,
        figure: parts("黄色子代卡", "张", [
          ["甲册", a],
          ["乙册", b],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "甲册的黄色子代卡中，Bbee 的期望张数是多少？",
            a / 2,
            "张",
            [0],
            "甲册已经限定为 ee。两位点独立，单独考虑 Bb × Bb。",
            `Bb 在四格中占两格，甲册期望有 ${a} × 2/4 ＝ ${a / 2} 张 Bbee 卡。`,
            a % 2 ? 1 : undefined,
          ),
        ],
        proof: graph.table(
          "每张按两份计，Bbee 占 " + answer.toFixed(2) + "%",
          ["等权份数", "其中 Bbee"],
          [
            ["甲册", [2 * a, a]],
            ["乙册", [2 * b, 2 * b]],
            ["合计", [2 * (a + b) + "*", a + 2 * b + "*"]],
          ],
        ),
        pitfalls: [[75, "检查两册张数是否相同，能否直接平均两个比例。"]],
        hint: "黄色只限定了 E 位点。先在每册内判断 Bb 的机会，再按黄色卡张数加权。",
        steps: [
          "黄色已限定 ee。两位点独立，甲册的 Bb × Bb 仍按 1∶2∶1 分离，Bb 占 1/2。",
          "乙册的 BB × bb 只能给出 Bb，所以乙册的黄色子代一定是 Bbee。",
          `两册共有 ${a} + ${b} ＝ ${a + b} 张。按抽中各册的概率加权，所求概率为 (${a} × 1/2 + ${b}) ÷ ${a + b} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C03-U03/q2": {
    title: "先排除白色再算黄色南瓜数",
    make(r) {
      const rows = int(r, 8, 26),
        per = 16;
      const n = rows * per,
        answer = (n * 3) / 8;
      return {
        prompt: `南瓜园的模拟地图有 ${rows} 行，每行 ${per} 株，均为 AaBb × Aabb 的子代。有 B 就结白果，bb 且有 A 结黄果，aabb 结绿果。${independent}结黄果的期望株数是多少？填整数。`,
        figure: pairs("地图布局", [
          ["行数", `${rows} 行`],
          ["每行", `${per} 株`],
        ]),
        ...count(answer, "株"),
        guide: [
          amount(
            "先排除白果，整张地图上期望有多少株为 bb？",
            n / 2,
            "株",
            [0, 1],
            "B 位点的双亲是 Bb 与 bb。先忽略 A 位点。",
            `得到 bb 的概率为 1/2，地图上期望有 ${rows} × ${per} × 1/2 ＝ ${n / 2} 株不结白果。`,
          ),
        ],
        proof: graph.parts(
          "按果色分配期望株数",
          "株",
          [
            ["白果 B_", n / 2],
            ["黄果 A_bb", answer],
            ["绿果 aabb", n / 8],
          ],
          [1],
        ),
        pitfalls: [[(n * 3) / 16, "检查 B 位点的另一方是杂合还是隐性纯合。"]],
        hint: "黄色必须同时避开 B 的遮盖并得到至少一个 A。",
        steps: [
          "B 位点为 Bb × bb，得到 bb 的概率为 1/2，这些植株才可能结黄果。",
          "A 位点为 Aa × Aa，至少有一个 A 的概率是 3/4。两条件同时满足的概率是 1/2 × 3/4 ＝ 3/8。",
          `地图上共 ${rows} × ${per} ＝ ${n} 株，期望有 ${n} × 3/8 ＝ ${answer} 株结黄果。`,
        ],
      };
    },
  },
  "C03-U04/q0": {
    title: "用黄茧的补集预测白茧数",
    make(r) {
      const a = 8 * int(r, 6, 10),
        b = 8 * int(r, 20, 38);
      const n = a + b,
        answer = (n * 5) / 8;
      return {
        prompt: `展柜的两页模拟蚕茧图分别画有 ${a} 个和 ${b} 个子代，均来自 IiYy × iiYy。只要有 I 就是白茧，yy 也为白茧，只有 ii 且带 Y 才为黄茧。${independent}两页合计期望有多少个白茧？填整数。`,
        figure: parts("两页子代", "个", [
          ["上页", a],
          ["下页", b],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            "两页合起来，同时满足 ii 和带 Y 的黄茧期望有多少个？",
            (3 * n) / 8,
            "个",
            [0, 1],
            "分别考虑 Ii × ii 得到 ii 和 Yy × Yy 至少得到一份 Y 的概率。",
            `两条件独立，黄茧期望有 (${a} + ${b}) × 1/2 × 3/4 ＝ ${(3 * n) / 8} 个。`,
          ),
        ],
        proof: graph.parts(
          "用黄色的补集清点期望数",
          "个",
          [
            ["黄茧 iiY_", (3 * n) / 8],
            ["白茧", answer],
          ],
          [1],
        ),
        pitfalls: [[(3 * n) / 8, "检查当前结果对应黄茧还是白茧。"]],
        hint: "两种白茧条件会重叠，先算唯一能显黄色的情形。",
        steps: [
          "Ii × ii 得到 ii 的概率为 1/2，Yy × Yy 得到至少一个 Y 的概率为 3/4。",
          "黄茧占 1/2 × 3/4 ＝ 3/8，白茧占 1 − 3/8 ＝ 5/8。",
          `两页共 ${a} + ${b} ＝ ${n} 个，白茧期望数为 ${n} × 5/8 ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C03-U04/q2": {
    title: "数出互补群之间的配对",
    make(r) {
      const a = int(r, 1, 6),
        b = int(r, 1, 5),
        c = int(r, 1, 4);
      const answer = a * b + a * c + b * c;
      return {
        prompt: `课堂白花卡片按互补群分成甲、乙、丙三组，各有 ${a}、${b}、${c} 张，每张代表一个不同的纯系。按经典互补模型，只有跨群配对才恢复紫花。任选两张不同卡，不计顺序，预期能恢复紫花的配对有多少组？填整数。`,
        figure: parts("互补群", "张", [
          ["甲", a],
          ["乙", b],
          ["丙", c],
        ]),
        ...count(answer, "组"),
        guide: [
          amount(
            "只看甲群和乙群，能恢复紫花的跨群配对有多少组？",
            a * b,
            "组",
            [0, 1],
            "每张甲群卡都能与任意一张乙群卡配对，调换顺序不另计。",
            `从甲、乙各选一张，共有 ${a} × ${b} ＝ ${a * b} 组。`,
          ),
        ],
        proof: graph.parts(
          "跨群配对共 " + answer + " 组",
          "组",
          [
            ["甲乙", a * b],
            ["甲丙", a * c],
            ["乙丙", b * c],
          ],
          [0, 1, 2],
        ),
        pitfalls: [[2 * answer, "检查交换两张卡的次序是否重复计数。"]],
        hint: "先选两个不同的群，再从每群各取一张卡。",
        steps: [
          `甲乙两群各取一张，有 ${a} × ${b} ＝ ${a * b} 组。反过来选不再重复计数。`,
          `甲丙有 ${a} × ${c} ＝ ${a * c} 组，乙丙有 ${b} × ${c} ＝ ${b * c} 组。`,
          `同群不恢复紫花，跨群合计 ${a * b} + ${a * c} + ${b * c} ＝ ${answer} 组。`,
        ],
      };
    },
  },
  "C03-U05/q0": {
    title: "结合外显率预测斑点出现概率",
    make(r) {
      const rate = int(r, 35, 95),
        answer = pct(rate, 200);
      return {
        prompt: `虚构瓢虫的图鉴把 Gg × gg 子代按同一标准记录斑点。${normal}Gg 的斑点外显率为 ${rate}%，gg 的斑点外显率为 0%。一个随机子代有斑点的概率是多少？${percentInput}`,
        figure: pairs("图鉴设定", [
          ["双亲", "Gg × gg"],
          ["Gg 外显率", `${rate}%`],
          ["gg 外显率", "0%"],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            `给 Gg × gg 画四个等权格，有几格要按 ${rate}% 的外显率计算？`,
            2,
            "格",
            [0, 1],
            "先找出能得到 G 的格子。即使传出的字母相同，两个位置也都保留。",
            `gg 一方两个位置都是 g，Gg 一方只有一个位置是 G。共有 1 × 2 ＝ 2 格为 Gg，适用 ${rate}% 的外显率。`,
          ),
        ],
        proof: graph.path(
          "先限定 Gg 再计算有斑概率",
          [
            ["Gg 占比", "1/2"],
            ["其中有斑", rate + "%"],
            ["全部子代中有斑", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[rate, "检查外显率对应的是 Gg 还是全部子代。"]],
        hint: "先求子代为 Gg 的概率，再考虑其中有多大比例能看到斑点。",
        steps: [
          "gg 只传 g，Gg 传 G 的机会为 1/2，子代中 Gg 和 gg 的概率各为 1/2。",
          `在 Gg 中有 ${rate}% 表现斑点，gg 表现斑点的概率为 0。`,
          `合并两类，出现斑点的概率为 1/2 × ${rate}% + 1/2 × 0 ＝ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C03-U05/q2": {
    title: "由未表现反推杂合概率",
    make(r) {
      const g = int(r, 20, 49),
        rate = int(r, 55, 90);
      const hidden = g * (100 - rate),
        other = (100 - g) * 100;
      const answer = pct(hidden, hidden + other);
      return {
        prompt: `虚拟花园里有 ${g}% 的植株是 Gg，其余都是 gg。Gg 的斑纹外显率为 ${rate}%，gg 的斑纹外显率为 0%。在没有斑纹的植株中随机选一株，它是 Gg 的概率是多少？${percentInput}`,
        figure: pairs("花园设定", [
          ["Gg 占比", `${g}%`],
          ["Gg 外显率", `${rate}%`],
          ["gg 外显率", "0%"],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "把全园比例按 10000 份计算，无斑纹的 Gg 占多少份？",
            hidden,
            "份",
            [0, 1],
            "先按 Gg 的占比分配，再从这部分扣掉表现斑纹的份额。",
            `Gg 中未表现的比例为 ${100 - rate}%，无斑纹的 Gg 占 10000 × ${g}% × ${100 - rate}% ＝ ${hidden} 份。`,
          ),
          amount(
            "仍把全园看作 10000 份，所有无斑纹植株共占多少份？",
            hidden + other,
            "份",
            [0, 1, 2],
            "无斑纹组还要包括未表现的 gg。",
            `gg 全部无斑纹，占 10000 × ${100 - g}% ＝ ${other} 份。加上无斑纹的 Gg，共 ${hidden} + ${other} ＝ ${hidden + other} 份。`,
          ),
        ],
        proof: graph.path(
          "按一万份权重筛出无斑纹组",
          [
            ["无斑纹 Gg", hidden + " 份"],
            ["无斑纹 gg", other + " 份"],
            ["无斑纹合计", hidden + other + " 份"],
            ["其中 Gg", answer.toFixed(2) + "%"],
          ],
          [2, 3],
        ),
        pitfalls: [[pct(hidden, 10000), "检查所求是否限定在无斑纹个体中。"]],
        hint: "未显斑纹的植株来自两类。把总权重设为一万份，分别算出各自留下多少份。",
        steps: [
          `按 10000 份计，Gg 有 10000 × ${g}% ＝ ${100 * g} 份，gg 有 ${other} 份。`,
          `Gg 中无斑纹的有 ${100 * g} × (1 − ${rate}%) ＝ ${hidden} 份。gg 全无斑纹，合计 ${hidden} + ${other} ＝ ${hidden + other} 份。`,
          `在无斑纹的条件下，Gg 的概率为 ${hidden}/${hidden + other} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C03-U06/q0": {
    title: "按增效份数预测各分值株数",
    make(r) {
      const k = int(r, 1, 3),
        n = 64 * int(r, 4, 22);
      const ways = choose(6, k),
        answer = (n * ways) / 64;
      return {
        prompt: `班级给 ${n} 株虚拟植物的花色深浅计分。双亲都是 AaBbCc，每份大写等位基因加一分，小写不加分，从零分起算，无其他影响。${independent}恰得 ${k} 分的期望株数是多少？填整数。`,
        figure: pairs("花色计分", [
          ["子代", `${n} 株`],
          ["目标", `${k} 分`],
        ]),
        ...count(answer, "株"),
        guide: [
          amount(
            `把双亲传来的六份等位基因按来源和位点区分，恰得 ${k} 分有多少种大写字母的排法？`,
            ways,
            "种",
            [1],
            "每份大写都加一分。同一位点的两个位置可以同时放大写。",
            `从 2 × 3 ＝ 6 个位置中选 ${k} 个放大写，共 C(6, ${k}) ＝ ${ways} 种排法。`,
          ),
        ],
        proof: graph.path(
          "按增效位置分配期望株数",
          [
            ["恰得 " + k + " 分", ways + "/64"],
            ["每份", n / 64 + " 株"],
            ["期望", answer + " 株"],
          ],
          [2],
        ),
        pitfalls: [[n / 64, "检查增效版本能否出现在不同的传递位置。"]],
        hint: "同一位点的两份大写都能加分。把双亲各传的三份分别看成三个位置。",
        steps: [
          "三个位点各有两份，共 3 × 2 ＝ 6 个独立位置。每个位置得到大写的概率为 1/2，所有指定排法等可能，共 2⁶ ＝ 64 种。",
          `恰得 ${k} 分需要 ${k} 个位置为大写，符合的排法有 C(6, ${k}) ＝ ${ways} 种。`,
          `每株符合的概率为 ${ways}/64，期望有 ${n} × ${ways}/64 ＝ ${answer} 株。`,
        ],
      };
    },
  },
  "C03-U06/q2": {
    title: "同时满足母系标记与核基因型",
    make(r) {
      const maternal = 2 * int(r, 35, 92),
        paternal = 2 * int(r, 105, 156);
      const answer = maternal / 2;
      return {
        prompt: `植物家系画册中，甲有叶绿体星形标记，核基因型 Aa，乙无标记，核基因型 aa。甲为母方、乙为父方的子代有 ${maternal} 株，反过来有 ${paternal} 株。子代叶绿体标记与母方完全一致，核位点正常分离、随机受精，各型等存活。两组合计期望有多少株既有星形标记又是 aa？填整数。`,
        figure: parts("按母方分组", "株", [
          ["甲为母方", maternal],
          ["乙为母方", paternal],
        ]),
        ...count(answer, "株"),
        guide: [
          decide(
            "要在带星形标记的子代中推算 aa，先保留哪组记录？",
            [`两组都保留，共 ${maternal + paternal} 株`, `只保留甲为母方的 ${maternal} 株`],
            1,
            [0, 1],
            "分别追踪叶绿体标记和核位点，看看哪一项取决于亲本方向。",
            `叶绿体标记随母方。甲有标记，乙没有，所以乙为母方的 ${paternal} 株都要排除。`,
          ),
        ],
        proof: graph.table(
          "同时带标记且为 aa 的期望共 " + answer + " 株",
          ["带标记（株）", "其中 aa 期望（株）"],
          [
            ["甲为母方", [maternal, answer + "*"]],
            ["乙为母方", [0, 0]],
          ],
        ),
        pitfalls: [[(maternal + paternal) / 2, "检查两个方向的子代是否都带有母方标记。"]],
        hint: "先按母方筛选可能有标记的记录，再看核位点的分离。",
        steps: [
          `甲为母方的 ${maternal} 株都有标记。乙为母方的 ${paternal} 株均无标记，不能计入。`,
          "甲为 Aa，传 a 的概率为 1/2，乙为 aa，必传 a，所以带标记组内 aa 的概率为 1/2。",
          `两组合计期望有 ${maternal} × 1/2 + ${paternal} × 0 ＝ ${answer} 株同时符合。`,
        ],
      };
    },
  },
};

// Keep the reverse inference separate from the forward prediction.
export const extensions: Variants = {
  "C02-U03": {
    title: "由测交子代反推杂合概率",
    make(r) {
      const n = int(r, 1, 11);
      const answer = pct(2, 2 ** n + 2);
      return {
        prompt: `纸上家系中，A 对 a 完全显性。从 Aa × Aa 的显性子代中随机选一株。它与 aa 的测交记录共 ${n} 株，全部显性。各代正常分离、随机受精、等存活，亲本给定后各子代独立。入选株为 Aa 的概率是多少？${percentInput}`,
        figure: pairs("测交记录", [
          ["入选来源", "Aa × Aa"],
          ["另一亲本", "aa"],
          ["全显性", `${n} 株`],
        ]),
        ...percent,
        answer,
        guide: [
          amount(
            "看测交记录前，入选株为 Aa 的概率是它为 AA 的多少倍？",
            2,
            "倍",
            [0],
            "先用入选来源画四格，再保留显性格。",
            "显性组有一格 AA 和两格 Aa，入选株为 Aa 的概率是它为 AA 的 2 ÷ 1 ＝ 2 倍。",
          ),
          amount(
            `测交的 ${n} 株子代全显性，这种结果在 AA 亲本下出现的概率是 Aa 亲本下的多少倍？`,
            2 ** n,
            "倍",
            [1, 2],
            "分别固定入选株的基因型，比较两种情况下所有子代都显性的概率。",
            `AA × aa 必定全显性，Aa × aa 连续 ${n} 株显性的概率为 (1/2)^${n}。前者是后者的 1 ÷ (1/2)^${n} ＝ ${2 ** n} 倍。`,
          ),
        ],
        proof: graph.table(
          "全显性后 Aa 占 " + answer.toFixed(2) + "%",
          ["初始权重", "全显性概率", "更新权重×" + 2 ** n],
          [
            ["AA", [1, "1", 2 ** n]],
            ["Aa", [2, "1/" + 2 ** n, "2*"]],
            ["总权重", [3, "—", 2 ** n + 2 + "*"]],
          ],
        ),
        pitfalls: [
          [pct(2, 3), "检查是否已利用全显性记录更新入选株的权重。"],
          [pct(1, 2 ** n), "检查给定亲本后的观察概率与给定观察后的亲本概率是否混淆。"],
        ],
        hint: "同一株的基因型贯穿整份记录。比较它为 AA 和 Aa 时出现这份记录的机会。",
        steps: [
          "在 Aa × Aa 的显性子代中，AA 和 Aa 的初始权重为 1∶2。",
          `AA × aa 必然全显性。Aa × aa 每株显性的概率为 1/2，连续 ${n} 株全显性的概率为 1/${2 ** n}。`,
          `两种权重分别乘上记录出现的概率，得到 1 和 2/${2 ** n}，同乘 ${2 ** n} 后为 ${2 ** n}∶2。`,
          `因此入选株为 Aa 的概率为 2 ÷ (${2 ** n} + 2) ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
};
