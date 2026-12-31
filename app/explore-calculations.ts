// Cross-checks that combine numerical evidence from a worked table with a
// second question from a reading. Scope, units and assumptions are explicit.
import { choose, numeric, range, type Topic } from "./explore-kit.ts";
import { pairs, bars as givenBars, tol, round } from "./variant-kit.ts";
import { bars, path, table, parts } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const distanceRefs = { slides: [63, 68, 71], zh: [169, 170, 171] };
const pct = (v: number) => round(v * 100, 4) + "%";
const distanceLimit =
  "只在题设的 Haldane 模型下换算。理论重组率趋近于 50% 时，图距可继续增加。若报告值刚好是 50%，不能据此确定一个有限的图距，也不能区分相距很远与独立分配。";

export const calculationTopics: Topic[] = [
  numeric({
    key: "C05-U06/x-map-rate",
    title: "越过中间标记，两端的重组率多大",
    intro:
      "两个相邻区间的图距可以相加。一次沿途切换会改变外侧组合，两次又回到原组合。假定交换无干涉，沿一条染色单体的交换次数服从泊松分布，Haldane 作图函数把这种奇偶效应算进了重组率。",
    task: "固定左段，逐步加长右段。看看两端的重组率为何越来越难接近 50%。把左段降为零，再看短区间里的近似。",
    boundary: distanceLimit,
    metric: "两端重组率",
    refs: distanceRefs,
    formula: "d=d_1+d_2\\ (\\mathrm{cM}),\\qquad r=\\frac{1-e^{-d/50}}{2}",
    axes: [range("左段图距", 0, 60, 5, 20, "cM"), range("右段图距", 0, 90, 5, 30, "cM")],
    solve: ([a, b]) => {
      const d = a + b;
      const recomb = (u: number) => -Math.expm1(-u / 50) / 2;
      const l = recomb(a),
        r = recomb(b),
        ans = 100 * recomb(d);
      const proof = table(
        "同一模型下的两种读数",
        ["图距（cM）", "重组率"],
        [
          ["左段", [a, pct(l)]],
          ["右段", [b, pct(r)]],
          ["全程", [d, ans.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt:
          "三标记依次为甲、乙、丙，图距分别为 " +
          a +
          " cM 和 " +
          b +
          " cM。假定交换独立、无干涉，按 Haldane 公式 r = (1 − exp(−d/50))/2，d 用 cM。甲丙间理论重组率是多少？填百分号前的数，保留两位小数。",
        figure: pairs("相邻的两段", [
          ["甲至乙", a + " cM"],
          ["乙至丙", b + " cM"],
        ]),
        answer: ans,
        unit: "%",
        tolerance: tol(2),
        hint: "先在图距的尺度上相加，再算一次两端的重组率。指数用自然常数 e 为底。",
        guide: [
          amount(
            "从甲到丙，累计图距是多少？",
            d,
            "cM",
            [0, 1],
            "乙是两段共有的端点。",
            a + " + " + b + " = " + d + " cM。",
          ),
          a === 0 || b === 0
            ? decide(
                "加入一段图距为零的区间，会改变两端的重组率吗？",
                ["不会", "会"],
                0,
                [0, 1],
                "先比较加上零前后的总图距。",
                "这段的交换次数为零，总图距没变。两段图距都是零时，重组率也为零。",
              )
            : decide(
                "两段都切换一次，两端组合恢复了吗？",
                ["恢复", "没有恢复"],
                0,
                [0, 1],
                "想象甲、乙、丙三点各自的来源。",
                "二色记录中连续变两次回到原色。",
              ),
        ],
        steps: [
          "先加图距，d = " + a + " + " + b + " = " + d + " cM，即 " + d / 100 + " M。",
          "代入指数，−d/50 = " + -d / 50 + "，exp(−d/50) 约为 " + Math.exp(-d / 50).toFixed(6) + "。",
          "按未舍入的指数值算 (1 − exp(−d/50))/2，再乘 100%，约为 " +
            ans.toFixed(2) +
            "%。也可用左右两段各自的重组率 r₁、r₂ 复核，恰有一段重组的概率是 r₁(1 − r₂) + (1 − r₁)r₂。",
        ],
        stepFigures: [
          bars(
            "相邻图距与总长",
            "cM",
            [
              ["左段", a],
              ["右段", b],
              ["总长", d],
            ],
            [2],
          ),
          path("长度进入指数", [
            ["累计图距", d + " cM"],
            ["除以 −50", -d / 50],
            ["指数函数值", Math.exp(-d / 50).toFixed(6)],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [d, "数值已经是 cM，还需要把图距换算成两端重组率。"],
          [100 * (l + r), "两段都改变时，首尾组合会恢复。左右两项直接相加多计了这一部分。"],
          [2 * ans, "核对作图函数最前面的二分之一。"],
        ],
      };
    },
  }),
  numeric({
    key: "C05-U06/x-map-length",
    title: "从重组率倒推图距",
    intro:
      "若题目给出无干涉模型，重组率 r 和图距 d 的关系可以反过来用。先把概率还原成指数项，再取自然对数。相同的重组率增量，在曲线末端对应更大的图距增量。",
    task: "从 10% 调到 12%，再从 46% 调到 48%。每次只增加两个百分点，观察图距分别增加多少。",
    boundary: distanceLimit,
    metric: "校正后的图距",
    refs: distanceRefs,
    formula: "d=-50\\ln(1-2r)\\ (\\mathrm{cM}),\\qquad 0\\le r<0.5",
    axes: [range("理论重组率", 0, 48, 2, 40, "%")],
    solve: ([p]) => {
      const r = p / 100,
        z = (100 - 2 * p) / 100,
        log = Math.log(z),
        ans = p ? -50 * log : 0;
      const proof = table(
        "短区间近似和模型换算",
        ["图距（cM）"],
        [
          ["线性近似", [p]],
          ["Haldane", [ans.toFixed(2) + "*"]],
          ["相差", [(ans - p).toFixed(2)]],
        ],
      );
      return {
        prompt:
          "两标记理论重组率为 " +
          p +
          "%。按无干涉的 Haldane 模型，d = −50 ln(1 − 2r) cM，r 填 0 至 0.5 之间的小数。图距是多少 cM？保留两位小数。",
        figure: pairs("明确取值单位", [
          ["重组率", p + "%"],
          ["换算尺度", "cM"],
        ]),
        answer: ans,
        unit: "cM",
        tolerance: tol(2),
        hint: "先把百分数改成小数。对数内部须为正，取自然对数。",
        guide: [
          amount(
            "括号内 1 − 2r 为多少？",
            z,
            "",
            [0],
            "先除以 100 再代入 r。",
            "1 − 2 × " + r + " = " + z + "。",
            2,
          ),
        ],
        steps: [
          p + "% 写成小数是 " + r + "，1 − 2r = " + z + "，可以取对数。",
          "用自然对数，ln(" + z + ") 约为 " + log.toFixed(6) + "。",
          "以未舍入值乘 −50，d 约为 " + ans.toFixed(2) + " cM。代回 (1 − exp(−d/50))/2 应得到 " + r + "。",
        ],
        stepFigures: [
          path("先还原概率", [
            ["重组率", p + "%"],
            ["小数", r],
            ["1 − 2r", z],
          ]),
          path("自然对数", [
            ["真数", z],
            ["对数", log.toFixed(6)],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [p, "重组率的百分数值只在短区间近似于图距。"],
          [ans / 100, "这里要用厘摩。1 M 等于 100 cM。"],
          [-50 * Math.log10(z), "ln 表示自然对数，试试用 e 作底。"],
          [-ans, "自然对数前还有一个负号。"],
        ],
      };
    },
  }),
  numeric({
    key: "C14-U03/x-reference-mean",
    title: "同一个子代均值，比双亲高多少",
    intro:
      "中亲优势用双亲的算术平均值作参照，超亲优势用表现更好的亲本作参照。相对增幅等于子代均值减去参照值，再除以同一个参照值。先说清所比较的性状和方向，再解释正负号。",
    task: "先保留 80、100、99 这组三个均值。切换分母，观察结论的符号是否改变。再找出两个相对增幅都大于零的条件。",
    boundary:
      "题设是分数越高表现越好，两个参照量都为正，仅计算虚构资料中的相对差异。仅凭一组均值不能区分显性互补、超显性与上位作用等解释。",
    refs: { zh: [231, 232], en: [99] },
    metric: "相对参照的增幅",
    formula: "H(B)=\\frac{F_1-B}{B}\\times100\\%,\\quad B=\\frac{P_1+P_2}{2}\\;\\text{或}\\;\\max(P_1,P_2)",
    axes: [
      choose("参照", ["双亲平均", "较优亲本"]),
      range("甲亲本均值", 60, 90, 5, 80, "分"),
      range("乙亲本均值", 95, 110, 5, 100, "分"),
      range("子代均值", 75, 123, 3, 99, "分"),
    ],
    solve: ([mode, a, b, f]) => {
      const mid = (a + b) / 2,
        base = mode ? b : mid,
        diff = f - base;
      const value = (u: number) => (100 * (f - u)) / u;
      const ans = value(base),
        name = mode ? "超亲优势" : "中亲优势";
      const proof = table(
        "差值与相对差异",
        ["参照", "差值", "相对增幅"],
        [
          ["中亲", [mid, f - mid, value(mid).toFixed(2) + "%" + (!mode ? "*" : "")]],
          ["较优亲本", [b, f - b, value(b).toFixed(2) + "%" + (mode ? "*" : "")]],
        ],
      );
      return {
        prompt:
          "一个虚构性状的分数越高越好。甲乙亲本的均值依次为 " +
          a +
          " 分和 " +
          b +
          " 分，F₁ 的均值为 " +
          f +
          " 分。求以" +
          (mode ? "较优亲本" : "双亲平均") +
          "为参照的相对" +
          name +
          "。若低于参照，答案为负。填百分号前的数，保留两位小数。",
        figure: givenBars("同一量表下的均值", "分", [
          ["甲", a],
          ["乙", b],
          ["F₁", f],
        ]),
        answer: ans,
        tolerance: tol(2),
        unit: "%",
        hint: "先把参照值写下来。差值有正负，求相对增幅时仍除以这个参照值。",
        guide: [
          amount(
            "本题所选的参照值是多少？",
            base,
            "分",
            [0, 1],
            "中亲用两者的平均，更优亲本用较大的值。",
            mode ? "乙的 " + b + " 分更高。" : "(" + a + " + " + b + ") ÷ 2 = " + mid + " 分。",
            1,
          ),
          amount(
            "子代减去参照值，差几分？",
            diff,
            "分",
            [0, 1, 2],
            "保留正负号。",
            f + " − " + base + " = " + diff + " 分。",
            1,
          ),
        ],
        steps: [
          "双亲平均为 (" + a + " + " + b + ") ÷ 2 = " + mid + " 分，较优亲本为乙，得 " + b + " 分。",
          "计算" +
            name +
            "，取 " +
            base +
            " 分作参照。子代与它的差为 " +
            f +
            " − " +
            base +
            " = " +
            diff +
            " 分。",
          diff +
            " ÷ " +
            base +
            " × 100% 约为 " +
            ans.toFixed(2) +
            "%。" +
            (f > mid && f < b
              ? "子代超过双亲均值但仍低于乙，两个相对量符号不同。"
              : ans === 0
                ? "子代恰好等于该参照值。"
                : "相对该参照，子代均值更" + (ans > 0 ? "高。" : "低。")),
        ],
        stepFigures: [
          bars(
            "两个不同的基准",
            "分",
            [
              ["双亲平均", mid],
              ["较优亲本", b],
            ],
            [mode],
          ),
          bars("本次所用的两项", "分", [
            ["参照", base],
            ["子代", f],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [value(mode ? mid : b), "你可能用了另一个参照值。中亲和超亲的分母不同。"],
          [diff, "差值的单位还是分，需要换成相对于参照的百分数。"],
          [(100 * f) / base, "这是子代相当于参照的百分之几，求增幅还要扣除参照本身。"],
        ],
      };
    },
  }),
  numeric({
    key: "C14-U07/x-copy-counts",
    title: "把四格都加倍，卡方值会变吗",
    intro:
      "第 48 页的表按等位拷贝计数。把每格都乘同一个权重，组内比例保持不变。独立性假设下的期望也乘这个权重，因而每格对 χ² 的贡献只扩大同样的倍数。",
    boundary:
      "默认数据按课件表整理。其他条件是纸面换算。两份拷贝可能属于同一个体，表内权重也可能是分数。这里只核算统计量，不能把重复计数当成新增的独立证据。",
    refs: { slides: [47, 48], zh: [431, 432] },
    task: "先保持原始计数，在一半、原值与两倍之间切换。再调第一格的计数，观察行列合计不变时，哪一档的观察值最接近期望值。",
    metric: "换算后的 Pearson χ²",
    formula: "E_{ij}=\\frac{R_iC_j}{N},\\quad \\sum \\frac{(wO-wE)^2}{wE}=w\\chi^2",
    axes: [
      range("甲组的 G 计数", 1576, 2076, 20, 1716, "份"),
      choose("每格统一乘", ["0.5 倍", "1 倍", "2 倍"], 1),
    ],
    solve: ([a, k]) => {
      const factor = [0.5, 1, 2][k];
      const b = 4805 - a,
        c = 3848 - a,
        d = 5872 - b;
      const o = [a, b, c, d],
        e = [4805 * 3848, 4805 * 5872, 4915 * 3848, 4915 * 5872].map((v) => v / 9720);
      const x = o.map((v, i) => (v - e[i]) ** 2 / e[i]);
      const raw = x.reduce((s, n) => s + n, 0),
        ans = raw * factor;
      const proof = table(
        "完整精度求和后再舍入",
        ["总数", "甲组 G 占比", "χ²"],
        [
          ["换算前", [9720, pct(a / 3848), raw.toFixed(2)]],
          ["换算后", [9720 * factor, pct(a / 3848), ans.toFixed(2) + "*"]],
        ],
      );
      return {
        prompt:
          "四格表的列为甲、乙组。G 行为 " +
          a +
          "、" +
          b +
          "，C 行为 " +
          c +
          "、" +
          d +
          "，单位是拷贝。把所有格统一乘 " +
          factor +
          "，按换算后的行列合计重算期望。求换算后未作连续性校正的 Pearson 独立性检验 χ²，不作显著性推断。中途不要舍入，答案保留两位小数。",
        figure: pairs("换算前的四格计数", [
          ["G · 甲", a],
          ["G · 乙", b],
          ["C · 甲", c],
          ["C · 乙", d],
        ]),
        answer: ans,
        tolerance: tol(2),
        unit: "",
        hint: "先用原表得到期望和各格贡献，再看每格乘同一倍数时，分子和分母分别扩大几倍。",
        guide: [
          amount(
            "换算前，G 这一行合计多少份？",
            4805,
            "份",
            [0, 1],
            "只沿同一行相加。",
            a + " + " + b + " = 4805。",
          ),
          amount(
            "换算前，甲组 G 这一格的期望数是多少？",
            e[0],
            "份",
            [0, 1, 2, 3],
            "甲组总数乘以 G 的合计比例。",
            "3848 × 4805 ÷ 9720 ≈ " + e[0].toFixed(5) + "，后面按原式保留精度。",
            5,
          ),
        ],
        steps: [
          "原表 G 和 C 的行合计为 4805、4915，列合计为 3848、5872，总数为 9720。",
          "独立性假设下，甲组 G 的期望为 4805 × 3848 ÷ 9720 ≈ " +
            e[0].toFixed(5) +
            "，其余三格同理。用未舍入的期望计算。",
          "按行列顺序，各格的 (观察 − 期望)² ÷ 期望 约为 " +
            x.map((v) => v.toFixed(4)).join("、") +
            "。原表总和约为 " +
            raw.toFixed(6) +
            "。",
          "每格统一乘 " +
            factor +
            "，期望同步乘 " +
            factor +
            "。分子中的平方与分母约去一个因子，最终 χ² 约为 " +
            ans.toFixed(2) +
            "。两组的组内比例不变。",
        ],
        stepFigures: [
          table(
            "先合计原表的边际",
            ["甲", "乙", "合计"],
            [
              ["G", [a, b, 4805]],
              ["C", [c, d, 4915]],
              ["合计", [3848, 5872, 9720]],
            ],
          ),
          table(
            "独立性假设下的期望",
            ["甲", "乙"],
            [
              ["G", [e[0].toFixed(5) + "*", e[1].toFixed(5)]],
              ["C", [e[2].toFixed(5), e[3].toFixed(5)]],
            ],
          ),
          table(
            "各格的贡献",
            ["甲", "乙"],
            [
              ["G", x.slice(0, 2).map((v) => v.toFixed(4))],
              ["C", x.slice(2).map((v) => v.toFixed(4))],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [raw, "这是换算前的值，别漏掉最后的权重。"],
          [raw * factor ** 2, "分子有平方，但期望也在分母中出现。"],
          [x[0] * factor, "这只是一格的贡献，四项都要纳入。"],
          [factor * e[0], "这是换算后第一格的期望数，还没计算偏差。"],
        ],
      };
    },
  }),
  numeric({
    key: "C17-U02/x-abo",
    title: "把三种等位基因配成四种血型",
    intro:
      "在简化的 ABO 模型中，A 和 B 共显性，O 对它们都隐性。把两次独立抽取放在方格的行列上。对角线的一格代表一个纯合型，杂合型的两种次序在对角线两侧。",
    task: "先固定 p = 38%、q = 11%，分别看 AB 型和 A 型。再保持 p 不变、提高 q，比较这两类的变化方向。与反推频率的专题互相核对。",
    boundary:
      "虚构的平衡群体。只考虑一个常染色体位点，假定随机结合，成年各型比例等于合子比例。这里用 A、B、O 简记三个等位基因，不涉及个体判定。",
    refs: { slides: [16], zh: [82, 493, 513], en: [581, 582, 583] },
    metric: "所选表型占比",
    formula: "p+q+r=1,\\quad (f_A,f_B,f_{AB},f_O)=(p^2+2pr,q^2+2qr,2pq,r^2)",
    axes: [
      range("A 等位基因 p", 20, 56, 2, 38, "%"),
      range("B 等位基因 q", 5, 35, 2, 11, "%"),
      choose("表型", ["A 型", "B 型", "AB 型", "O 型"], 2),
    ],
    solve: ([p, q, t]) => {
      const r = 100 - p - q;
      const names = ["A 型", "B 型", "AB 型", "O 型"];
      const expr = ["p² + 2pr", "q² + 2qr", "2pq", "r²"];
      const match = ["AA、AO、OA", "BB、BO、OB", "AB、BA", "OO"];
      const f = [p, q, r],
        ids = ["A", "B", "O"];
      const terms = [[p * p, p * r, r * p], [q * q, q * r, r * q], [p * q, q * p], [r * r]][t];
      const shares = [p * p + 2 * p * r, q * q + 2 * q * r, 2 * p * q, r * r].map((v) => v / 100),
        ans = shares[t];
      const proof = parts(
        "四种表型合计为 100%",
        "%",
        names.map((s, i) => [s, shares[i]]),
        [t],
      );
      return {
        prompt:
          "一个虚构群体处于哈迪–温伯格平衡。只看 A、B、O 三个等位基因，A 和 B 共显性，O 对二者均隐性。A 和 B 的频率分别是 " +
          p +
          "% 和 " +
          q +
          "%。" +
          names[t] +
          "占全部个体的百分之几？填百分号前的数，保留两位小数。",
        figure: pairs("已知等位基因频率与所求表型", [
          ["A", p + "%"],
          ["B", q + "%"],
          ["求", names[t]],
        ]),
        answer: ans,
        unit: "%",
        tolerance: tol(2),
        hint: "先求 O 的频率，再列出形成所问表型的有序配对。相同的两个字母只占一格。",
        guide: [
          amount(
            "O 等位基因占百分之几？",
            r,
            "%",
            [0, 1],
            "同一位点三种频率之和为 1。",
            "100 − " + p + " − " + q + " = " + r + "。",
          ),
          amount(
            "3 × 3 的有序配对表中，有几格属于所求表型？",
            terms.length,
            "格",
            [2],
            "AO 和 OA 是同一个基因型的两种次序，分别占一格。",
            match[t] + "，共有 " + terms.length + " 格。",
          ),
        ],
        steps: [
          "先求第三个频率。r = 1 − " + p / 100 + " − " + q / 100 + " = " + r / 100 + "。",
          "每格概率等于行频率乘列频率。" + names[t] + "来自 " + match[t] + "，相加对应 " + expr[t] + "。",
          "各格按百分点计算，" +
            terms.map((v) => (v / 100).toFixed(2)).join(" + ") +
            " = " +
            ans.toFixed(2) +
            "。四类不重不漏，合计应为 100%。",
        ],
        stepFigures: [
          parts(
            "三种等位基因",
            "%",
            ids.map((s, i) => [s, f[i]]),
            [2],
          ),
          table(
            "九格的概率（%），突出所求格",
            ids,
            ids.map((s, i) => [
              s,
              ids.map(
                (z, j) => ((f[i] * f[j]) / 100).toFixed(2) + (match[t].split("、").includes(s + z) ? "*" : ""),
              ),
            ]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [t === 3 ? r : t === 1 ? q : p, "先区分单个等位基因的频率与两份拷贝组合成的表型频率。"],
          [terms[0] / 100, "再检查其余各格，杂合子要计入两种次序。"],
          [(2 * p * r) / 100, "2pr 给出的是 AO 杂合型的合计。核对本题要求的表型。"],
          [(2 * r * r) / 100, "OO 在对角线上，只有一种次序。"],
        ],
      };
    },
  }),
  numeric({
    key: "C17-U03/x-shared-x",
    title: "沿两条亲缘路径追溯同一份 X",
    intro:
      "从一对堂表亲各随机取一份 X 上的位点拷贝。要同祖同源，两份拷贝都得经过家系中有亲缘的那一侧，并且追溯到共同祖辈的同一份拷贝。先判路径能否经过，再计算概率。",
    task: "保持甲乙均为 XY，先让两人的母亲是姐妹，再把其中一人的亲缘支系换到父方。观察哪条路径断开。再把甲乙都换成 XX 比较。",
    boundary:
      "虚构系谱。只看 X 的非假常染色体区的一个位点，XX 为母方、XY 为父方。各次传递独立，祖辈不近交且相互无亲缘，其余支系无亲缘。这里求两人各随机抽一份拷贝同祖的概率，不等于共享区段的长度或表型相同的概率。",
    refs: { slides: [18, 19], zh: [139, 227, 237, 238], en: [119] },
    metric: "随机两份 X 拷贝同祖的概率",
    formula: "\\phi_X=w_1w_2\\left(\\frac{v_1v_2}{2}+(1-v_1)(1-v_2)\\right)",
    axes: [
      choose("甲的亲缘支系", ["母方", "父方"]),
      choose("乙的亲缘支系", ["母方", "父方"]),
      choose("甲的性染色体", ["XX", "XY"], 1),
      choose("乙的性染色体", ["XX", "XY"], 1),
    ],
    solve: ([a, b, c, d]) => {
      const sex = ["XX", "XY"],
        rel = ["母亲", "父亲"];
      const w = (parent: number, child: number) => (child === 0 ? 0.5 : parent === 0 ? 1 : 0);
      const left = w(a, c),
        right = w(b, d),
        v1 = a ? 1 : 0.5,
        v2 = b ? 1 : 0.5;
      const fromMother = (v1 * v2) / 2,
        fromFather = (1 - v1) * (1 - v2),
        sib = fromMother + fromFather;
      const ans = 100 * left * right * sib;
      const who = ["甲的" + rel[a], "乙的" + rel[b]];
      const proof = table(
        "两条祖辈途径分别计入",
        ["两亲本间", "甲乙间"],
        [
          ["共同女祖辈", [pct(fromMother), pct(left * right * fromMother)]],
          ["共同男祖辈", [pct(fromFather), pct(left * right * fromFather)]],
          ["合计", [pct(sib), ans.toFixed(3) + "%*"]],
        ],
      );
      return {
        prompt:
          "虚构系谱中，甲为 " +
          sex[c] +
          "，乙为 " +
          sex[d] +
          "。" +
          who[0] +
          "和" +
          who[1] +
          "是同父同母的手足。这对祖辈无亲缘且均不近交，其他支系无关。按正常独立分离，在 X 非假常染色体区的同一位点，从甲、乙各随机取一份拷贝。两份来自祖辈同一份拷贝的概率是多少？填百分号前的数，保留三位小数。",
        figure: pairs("共同祖辈的两支后代", [
          ["甲", sex[c]],
          ["甲经", rel[a]],
          ["乙", sex[d]],
          ["乙经", rel[b]],
        ]),
        answer: ans,
        tolerance: tol(3),
        unit: "%",
        hint: "XY 的 X 只来自母方。XX 的两份 X 各来自一侧。经过女祖辈还要判断两条路径是否选中同一份。",
        guide: [
          amount(
            "从甲随机取一份 X，经过" + who[0] + "的概率是百分之几？",
            100 * left,
            "%",
            [0, 1],
            "只看甲所拥有的 X 来自哪一方。",
            sex[c] +
              " 的 " +
              (c ? "唯一一份 X 来自母方。" : "两份 X 分属双亲，随机抽一份。") +
              "经过" +
              rel[a] +
              "的概率为 " +
              pct(left) +
              "。",
          ),
          amount(
            "从乙抽取的 X 经过" + who[1] + "的概率是百分之几？",
            100 * right,
            "%",
            [2, 3],
            "查乙的性染色体及亲缘支系。",
            sex[d] + " 经" + rel[b] + "的概率为 " + pct(right) + "。",
          ),
        ],
        steps: [
          "把甲乙各自随机取到的拷贝传自指定亲本的概率记作 w₁、w₂。XX 取任一侧的概率是 1/2，XY 只取母方。本题为 " +
            left +
            " 和 " +
            right +
            "。",
          "在两位有亲缘的亲本中，各自 X 拷贝来自共同女祖辈的概率 v₁、v₂ 为 " +
            v1 +
            " 和 " +
            v2 +
            "。两份都选中她后还需同一份，贡献为 " +
            v1 +
            " × " +
            v2 +
            " × 1/2 = " +
            fromMother +
            "。",
          "共同男祖辈只有一份 X，传给女儿。经他的贡献为 " +
            (1 - v1) +
            " × " +
            (1 - v2) +
            " = " +
            fromFather +
            "。所以两位亲本之间随机两份 X 同祖的概率为 " +
            sib +
            "。",
          "乘回两条下行路径，" +
            left +
            " × " +
            right +
            " × " +
            sib +
            " × 100% = " +
            ans.toFixed(3) +
            "%。" +
            (ans === 0
              ? "至少有一支必须从父亲向 XY 后代传 X，因而无法贯通。"
              : "若改看常染色体，同样两位堂表亲各取一份时，同祖概率固定为 1/16。"),
        ],
        stepFigures: [
          table(
            "随机取一份，先看经过哪位亲本",
            ["指定一侧", "经过的概率"],
            [
              ["甲", [rel[a], pct(left)]],
              ["乙", [rel[b], pct(right)]],
            ],
          ),
          path("共同女祖辈有两份 X", [
            ["都经过她", pct(v1 * v2)],
            ["还需选中同一份", "1/2"],
            ["计入", pct(fromMother)],
          ]),
          path("再看共同男祖辈", [
            ["都经过他", pct(fromFather)],
            ["只有一份 X", "1"],
            ["两途径合计", pct(sib)],
          ]),
          proof,
        ],
        sketch: {
          kind: "family",
          title: "随机一份 X 在系谱中经过哪一支",
          parents: [a, b],
          children: [c, d],
          weights: [left, right],
          caption:
            "从下往上读。数字表示抽中的 X 经过该支亲本的概率，虚线表示不能经过。图中省去无亲缘的另一侧亲本。",
        },
        proof,
        pitfalls: [
          [6.25, "这是这对堂表亲的常染色体同祖概率。这里要看 X 能经哪一侧。"],
          [100 * sib, "已经追溯了两位手足，还要乘甲乙抽中相应支系的概率。"],
          [100 * left * right, "都经过手足后，仍要追溯到同一位祖辈的同一份拷贝。"],
          [200 * left * right * sib, "题目各抽一份，不要再给同祖概率乘二。"],
        ],
      };
    },
  }),
];
