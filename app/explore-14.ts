import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, round, tol } from "./variant-kit.ts";
import { parts, path, table, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

function binomialRow(n: number) {
  const row = [1];
  for (let k = 1; k <= n; k++) row.push((row[k - 1] * (n - k + 1)) / k);
  return row;
}

const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
const signed = (x: number) => (x > 0 ? "+" + x : String(x));

// Standard normal right-tail cutoffs and conditional means, rounded as given in the problem.
const rightTail = [
  { pct: 4, z: 1.75069, mean: 2.15434 },
  { pct: 5, z: 1.64485, mean: 2.06271 },
  { pct: 6, z: 1.55477, mean: 1.98538 },
  { pct: 7, z: 1.47579, mean: 1.91811 },
  { pct: 8, z: 1.40507, mean: 1.85833 },
  { pct: 10, z: 1.28155, mean: 1.75498 },
];

export const topics14: Topic[] = [
  numeric({
    key: "C14-U01/x-backcross",
    title: "由 F₂ 单端频率还原回交分布",
    intro:
      "两端纯系在 n 对位点上都有差别。F₂ 要重现指定一端，每个位点都得凑齐同一端的两份拷贝。回交时纯系已经给定一份，只有来自 F₁ 的那一份还会变化。",
    boundary:
      "两端花长记作 L 和 H，回交亲本固定供给 c 份。用理论频率反推位点数，要求独立分配、等效相加且没有环境扰动。有限样本中没有观察到某一端，不能直接判定这一端不可达。",
    task: "固定目标花长，切换回交亲本。再找出哪些长度两侧都能达到，哪些长度落在两个等级之间。",
    metric: "该花长的期望株数",
    refs: { slides: [6, 7], en: [561], guide: [69, 70] },
    axes: [
      range("目标花长", 18, 30, 2, 20, "mm"),
      choose("F₂ 单端频率", ["1/64", "1/256", "1/1024"]),
      choose("回交亲本", ["短花纯系", "长花纯系"]),
      choose("亲本花长", ["较近", "中等", "较远"], 2),
    ],
    formula: String.raw`p_{\rm end}=4^{-n},\quad k=\frac{x-L}{(H-L)/(2n)}-c,\quad P(X=x)=\binom nk 2^{-n}\ (k=0,\ldots,n)`,
    solve: ([target, index, side, span]) => {
      const n = index + 3,
        den = 4 ** n,
        delta = span + 2,
        lo = 24 - n * delta,
        hi = 24 + n * delta;
      const parent = side ? hi : lo,
        fixed = side * n,
        paths = 2 ** n,
        ways = binomialRow(n);
      const k = (target - lo) / delta - fixed,
        possible = Number.isInteger(k) && k >= 0 && k <= n;
      const start = lo + fixed * delta,
        end = start + n * delta;
      const count = possible ? ways[k] : 0,
        answer = (count * 96) / paths;
      const verdict =
        target < start || target > end
          ? `目标在 ${start} 至 ${end} mm 之外。`
          : !Number.isInteger(k)
            ? `${target - start} 不能被 ${delta} 整除，目标落在等级之间。`
            : `恰有 ${k} 个位点贡献增效拷贝，共有 ${count} 种走法。`;
      const proof = table(
        "回交分布与目标花长",
        ["花长 mm", "路径数", "期望株数"],
        [
          ...ways.map((w, i): [string, (number | string)[]] => [
            `F₁ 给 ${i} 份`,
            [start + i * delta, w, `${(96 * w) / paths}${i === k ? "*" : ""}`],
          ]),
          ...(!possible ? [["目标", [target, 0, "0*"]] as [string, (number | string)[]]] : []),
        ],
      );
      return {
        prompt: `两纯系花长为 ${lo} 和 ${hi} mm，在所有相关位点相反纯合。各位点独立、每份效应相加且相等，无其他变异。F₁ 自交得到 F₂，短花亲本这一端的理论频率为 1/${den}。另有 F₁ 与 ${parent} mm 纯系的回交记录共 96 株。花长恰为 ${target} mm 的期望株数是多少？填整数。`,
        figure: pairs("亲本与两种后代", [
          ["短花", lo + " mm"],
          ["长花", hi + " mm"],
          ["F₂ 短花端", "1/" + den],
          ["回交亲本", parent + " mm"],
          ["回交总数", "96 株"],
          ["目标", target + " mm"],
        ]),
        unit: "株",
        answer,
        tolerance: 0,
        hint: "先求每份增效量。纯系给的份数固定，再看 F₁ 需要给几份。",
        guide: [
          amount(
            "有多少对位点在两亲本之间不同？",
            n,
            "对",
            [2],
            "只算指定一端，每对都要取到概率为 1/4 的纯合型。",
            `4 的 ${n} 次方为 ${den}，所以有 ${n} 对。`,
          ),
          amount(
            "每份增效拷贝使花长增加多少？",
            delta,
            "mm",
            [0, 1, 2],
            "从低端到高端，每对位点要换两份。",
            `两端相差 ${hi - lo} mm，分给 ${2 * n} 份，每份 ${delta} mm。`,
          ),
        ],
        steps: [
          `F₂ 每对位点与短花端一致的概率为 1/4。各对独立，1/${den} = (1/4) 的 ${n} 次方，得到 ${n} 对位点。`,
          `两端相差 ${hi} − ${lo} = ${hi - lo} mm。总差对应 ${2 * n} 份，每份使花长增加 ${delta} mm。`,
          `回交纯系给定 ${fixed} 份，起点为 ${start} mm。F₁ 可给 0 到 ${n} 份，所需份数为 (${target} − ${start}) ÷ ${delta}。${verdict}`,
          `F₁ 的 ${n} 次独立二选一对应 ${paths} 条等可能路径。目标占 ${count}/${paths}，所以期望为 96 × ${count}/${paths} = ${answer} 株。`,
        ],
        stepFigures: [
          path(
            "逐对加上纯合条件",
            Array.from({ length: n }, (_, i) => [`${i + 1} 对`, `1/${4 ** (i + 1)}`]),
            [n - 1],
          ),
          path(
            "两端差值的分摊",
            [
              ["亲本差", hi - lo + " mm"],
              ["拷贝差", 2 * n + " 份"],
              ["每份", delta + " mm"],
            ],
            [2],
          ),
          table(
            "先核对可达区间",
            ["固定份数", "最短 mm", "最长 mm"],
            [
              ["短端回交", [0, lo, 24].map((v) => (side === 0 ? v + "*" : v))],
              ["长端回交", [n, 24, hi].map((v) => (side === 1 ? v + "*" : v))],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: possible
          ? [[(96 * count) / den, "核对分母。回交只有 F₁ 一方提供随机的拷贝，不能沿用 F₂ 的路径总数。"]]
          : [[96 / paths, "一条路径也要落在可达等级上。先检查区间，再检查份数是否为整数。"]],
      };
    },
  }),
  numeric({
    key: "C14-U02/x-frequency-sem",
    title: "从频数表算均值的标准误",
    intro:
      "一行频数表示这个测值出现了几次。把每个测值按频数计入总和与离差平方和，就能从压缩的表里还原样本方差。标准差描述个体散布，均值的标准误还取决于样本量。",
    boundary:
      "各行给出精确测值。若给的是区间中点，行内差异会丢失。独立观测少于两次时，不能用样本方差估计标准误。",
    task: "把某一行的频数调到零，再增加两端的频数。观察样本量和个体散布怎样一起影响标准误。",
    metric: "平均叶长的标准误",
    refs: { slides: [11, 12], zh: [218, 219, 236], guide: [68, 69, 71], en: [537, 538] },
    axes: [
      range("10 cm 的株数", 1, 10, 1, 2, "株"),
      range("7 cm 的株数", 0, 8, 1, 2, "株"),
      range("6 cm 的株数", 1, 6, 1, 1, "株"),
    ],
    formula: String.raw`N=\sum f_i,\quad \mathrm{SE}(\bar x)=\sqrt{\frac{\sum f_i x_i^2-(\sum f_i x_i)^2/N}{N(N-1)}}`,
    solve: ([ten, seven, six]) => {
      const x = [6, 7, 8, 10],
        freq = [six, seven, 1, ten],
        n = sum(freq);
      const fx = x.map((v, i) => v * freq[i]),
        fx2 = x.map((v, i) => v * fx[i]);
      const total = sum(fx),
        sq = sum(fx2),
        ss = sq - total ** 2 / n,
        variance = ss / (n - 1),
        sd = Math.sqrt(variance),
        answer = sd / Math.sqrt(n);
      const proof = table(
        "个体散布与均值精度",
        ["操作或除数", "结果", "单位"],
        [
          ["样本方差", [n - 1, variance.toFixed(4), "cm²"]],
          ["标准差", ["开平方", sd.toFixed(6), "cm"]],
          ["标准误", ["√" + n, answer.toFixed(4) + "*", "cm"]],
        ],
      );
      return {
        prompt: `独立抽到的植株各记录一次叶长，精确值 6、7、8、10 cm 分别有 ${freq.join("、")} 株。用分母 N−1 的样本方差估计平均叶长的标准误，结果以 cm 计，保留四位小数。`,
        figure: bars(
          "各叶长对应的株数",
          "株",
          x.map((v, i) => [v + " cm", freq[i]]),
        ),
        answer,
        unit: "cm",
        tolerance: tol(4),
        hint: "把各行看成同一数值重复出现的次数。先算个体的样本方差，再求均值的方差。",
        guide: [
          amount(
            "总共记录了多少株？",
            n,
            "株",
            [0, 1, 2, 3],
            "频数相加，空行贡献为零。",
            `${freq.join(" + ")} = ${n} 株。`,
          ),
          amount(
            "所有植株的叶长相加是多少？",
            total,
            "cm",
            [0, 1, 2, 3],
            "将每个叶长乘以它出现的次数。",
            `四行分别贡献 ${fx.join("、")} cm，合计 ${total} cm。`,
          ),
        ],
        steps: [
          `按频数还原样本量 N = ${freq.join(" + ")} = ${n}。叶长之和为 ${total} cm，均值为 ${total}/${n} cm。`,
          `先平方测值再乘频数，合计 ${sq} cm²。减去均值造成的部分，离差平方和为 ${sq} − ${total}²/${n} ≈ ${ss.toFixed(4)} cm²。`,
          `用同一组数据估计了均值，剩下 ${n - 1} 个自由度。离差平方和除以 ${n - 1} 得样本方差约 ${variance.toFixed(4)} cm²，开方得标准差约 ${sd.toFixed(6)} cm。`,
          `独立观测的均值方差为个体方差的 1/${n}。用未舍入的标准差除以 √${n}，标准误为 ${answer.toFixed(4)} cm。`,
        ],
        stepFigures: [
          table(
            "每行按频数加权",
            ["频数 f", "fx（cm）"],
            x.map((v, i) => [v + " cm", [freq[i], fx[i] + "*"]]),
          ),
          table(
            "先平方测值",
            ["x²", "f", "fx²"],
            x.map((v, i) => [v + " cm", [v * v, freq[i], fx2[i] + "*"]]),
          ),
          path(
            "从平方和到个体散布",
            [
              ["离差平方和", ss.toFixed(4) + " cm²"],
              ["自由度", n - 1],
              ["标准差", sd.toFixed(6) + " cm"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [sd, "这个数描述单株之间的散布。均值的标准误还要除以样本量的平方根。"],
          [sd / n, "均值的方差要除以 N。若从标准差出发，应除以 √N。"],
        ],
      };
    },
  }),
  numeric({
    key: "C14-U02/x-paired-correlation",
    title: "保持配对，求协方差与相关系数",
    intro:
      "同株的两个性状构成一对。两项离差同号时乘积为正，异号时为负。把乘积求和得到交叉和，用两个性状各自的散布把它标准化，便能比较不同计量尺度的线性相关。",
    boundary:
      "任一列恒定时，相关系数没有定义。零相关只说明正负离差乘积抵消，不能排除非线性关系。两列分别排序会改变配对。",
    task: "保持两列的取值不变，只调换配对顺序。再改变叶宽的单位，比较协方差与相关系数各自的变化。",
    metric: "Pearson 相关系数",
    refs: { slides: [13, 14], en: [553, 554, 556] },
    axes: [
      range("两项宽度距均值", 1, 5, 1, 1, "mm"),
      choose("配对顺序", ["原顺序", "互换中间", "倒序", "交错"], 1),
      choose("叶宽单位", ["mm", "0.1 mm"]),
    ],
    formula: String.raw`S_{xy}=\sum (x_i-\bar x)(y_i-\bar y),\quad r=\frac{S_{xy}}{\sqrt{S_{xx}S_{yy}}}`,
    solve: ([gap, order, fine]) => {
      const x = [2, 4, 6, 8],
        scale = fine ? 10 : 1,
        unit = fine ? "0.1 mm" : "mm",
        names = ["甲", "乙", "丙", "丁"];
      const raw = [4, 10 - gap, 10 + gap, 16],
        indices = [
          [0, 1, 2, 3],
          [0, 2, 1, 3],
          [3, 2, 1, 0],
          [1, 3, 0, 2],
        ][order];
      const y = indices.map((i) => raw[i] * scale),
        mx = sum(x) / 4,
        my = sum(y) / 4,
        dx = x.map((v) => v - mx),
        dy = y.map((v) => v - my);
      const products = dx.map((v, i) => v * dy[i]),
        xy = sum(products),
        xx = sum(dx.map((v) => v * v)),
        yy = sum(dy.map((v) => v * v)),
        cov = xy / 3,
        // Calculate r in the original units so rescaling cannot produce a false trend.
        answer = xy / scale / Math.sqrt(xx * (yy / scale ** 2));
      const covUnit = fine ? "cm × 0.1 mm" : "cm × mm";
      const proof = table(
        "用样本方差复算 r",
        ["分子", "除数", "结果"],
        [
          ["长方差", [xx, 3, round(xx / 3, 4)]],
          ["宽方差", [yy, 3, round(yy / 3, 4)]],
          ["协方差", [xy, 3, round(cov, 4)]],
          ["相关系数", [round(cov, 4), "两标准差之积", answer.toFixed(3) + "*"]],
        ],
      );
      return {
        prompt: `四株植物的叶长 x 以 cm 计，叶宽 y 以 ${unit} 为单位。按株配对的 (x, y) 为 ${x.map((v, i) => "(" + v + ", " + y[i] + ")").join("、")}。求两列的 Pearson 相关系数，保留正负号和三位小数，无量纲。`,
        figure: pairs(
          `同株叶长（cm）与叶宽（${unit}）`,
          names.map((name, i) => [name, `${x[i]}，${y[i]}`]),
        ),
        answer,
        unit: "",
        tolerance: tol(3),
        hint: "先分别中心化。每行的两个离差相乘，最后把交叉和除以两列离差平方和之积的平方根。",
        guide: [
          amount(
            "交叉和 Sxy 是多少？",
            xy,
            covUnit,
            [0, 1, 2, 3],
            "保持行号，分别减去各自列均值后逐行相乘。",
            `两列均值为 ${mx} 和 ${my}。四个乘积依次为 ${products.join("、")}，和为 ${xy}。`,
          ),
          amount(
            "样本协方差是多少？保留三位小数。",
            cov,
            covUnit,
            [0, 1, 2, 3],
            "样本协方差的分母是配对数减一。",
            `共有四对，${xy} ÷ 3 ≈ ${cov.toFixed(3)}。`,
            3,
          ),
        ],
        steps: [
          `长的均值为 ${sum(x)}/4 = ${mx} cm，宽的均值为 ${sum(y)}/4 = ${my}（单位 ${unit}）。每一列减去自己的均值，离差和都应为零。`,
          `按株相乘后交叉和为 ${xy}，除以 4 − 1 得样本协方差约 ${cov.toFixed(3)}（${covUnit}）。换单位时，叶宽的离差与协方差会按相同比例缩放。`,
          `两列的离差平方和分别为 ${xx} 和 ${yy}。协方差除以两个样本标准差的乘积时，上下的因子 1/3 抵消，单位也抵消。`,
          `r = ${xy} ÷ √(${xx} × ${yy}) ≈ ${answer.toFixed(3)}。${xy === 0 ? "同向和反向的乘积恰好抵消，仍须留意曲线关系。" : xy > 0 ? "同向偏离的贡献更大。" : "反向偏离的贡献更大。"}`,
        ],
        stepFigures: [
          table(
            "沿列中心化",
            ["长离差", "宽离差"],
            names.map((v, i) => [v, [signed(dx[i]), signed(dy[i])]]),
          ),
          table(
            "沿行保留配对",
            ["长离差", "宽离差", "乘积"],
            names.map((v, i) => [v, [dx[i], dy[i], products[i] + "*"]]),
          ),
          table(
            "平方和与交叉和",
            ["长离差²", "宽离差²", "乘积"],
            [
              ...names.map((v, i): [string, number[]] => [v, [dx[i] ** 2, dy[i] ** 2, products[i]]]),
              ["合计", [xx + "*", yy + "*", xy]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls:
          xy === 0
            ? [[1, "分别排序会改变同株记录。回到原行，检查正负乘积有没有抵消。"]]
            : [
                [cov, "这是带单位的样本协方差。还要用两列的样本标准差消去尺度。"],
                [-answer, "核对两列离差是否都用观测值减均值。只颠倒一列会反转符号。"],
              ],
      };
    },
  }),
  numeric({
    key: "C14-U03/x-six-variances",
    title: "用两组回交分开加性与显性方差",
    intro:
      "两亲本纯系和 F₁ 各自内部遗传组成一致，它们的组内方差可估计环境分量 E。把两组回交的方差取平均，方向相反的交叉项抵消，留下 E、显性分量 D 和 F₂ 加性分量 A 的一半。",
    boundary:
      "这里的 A、D 都指 F₂ 中的方差分量。假设各组的环境方差相同，位点独立，无上位作用和基因型与环境互作。估出负分量时要复核假设与抽样误差。",
    task: "固定 F₂ 方差，只改变两组回交记录。分别观察广义遗传率、狭义遗传率和两者的差。",
    metric: "广义减狭义遗传率",
    refs: { slides: [20, 21, 26], zh: [221, 222, 223, 224, 225, 236, 237], guide: [70, 71] },
    axes: [
      range("F₂ 方差", 12, 14, 1, 12, "cm²"),
      choose("两回交方差（cm²）", ["8、10", "9、11", "10、12"]),
      choose("两纯系与 F₁（cm²）", ["1、3、2", "2、4、3"], 1),
    ],
    formula: String.raw`A=2V_{F_2}-V_{B_1}-V_{B_2},\quad H^2-h^2=\frac{V_{F_2}-E-A}{V_{F_2}}`,
    solve: ([v, b, s]) => {
      const p1 = s + 1,
        p2 = s + 3,
        f1 = s + 2,
        b1 = b + 8,
        b2 = b + 10;
      const env = (p1 + p2 + f1) / 3,
        meanB = (b1 + b2) / 2,
        a = 2 * (v - meanB),
        d = v - env - a;
      const broad = (100 * (v - env)) / v,
        narrow = (100 * a) / v,
        answer = (100 * d) / v;
      const proof = table(
        "以同一个 F₂ 方差为分母",
        ["分子 cm²", "分母 cm²", "占比"],
        [
          ["广义 H²", [a + d, v, broad.toFixed(2) + "%"]],
          ["狭义 h²", [a, v, narrow.toFixed(2) + "%"]],
          ["显性份额", [d, v, answer.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt: `花梗长度的组内方差均以 cm² 计。两纯系为 ${p1}、${p2}，F₁ 为 ${f1}，F₂ 为 ${v}，向两端回交的 B₁、B₂ 为 ${b1}、${b2}。取前面三个遗传一致组的平均方差估计共同的 E。位点独立，无上位作用和基因型与环境互作。F₂ 方差为 E + A + D，两回交方差的均值为 E + A/2 + D。F₂ 广义遗传率比狭义遗传率高多少个百分点？保留两位小数。`,
        figure: bars("六组花梗长度的方差", "cm²", [
          ["P₁", p1],
          ["P₂", p2],
          ["F₁", f1],
          ["F₂", v],
          ["B₁", b1],
          ["B₂", b2],
        ]),
        answer,
        unit: "个百分点",
        tolerance: tol(2),
        hint: "先估环境方差。再比较 F₂ 和回交均值，两式相减只剩一半的加性方差。",
        guide: [
          amount(
            "共同环境方差 E 估计为多少？",
            env,
            "cm²",
            [0, 1, 2],
            "两纯系及 F₁ 各组内遗传组成一致，等权平均它们的方差。",
            `(${p1} + ${p2} + ${f1}) ÷ 3 = ${env} cm²。`,
          ),
          amount(
            "F₂ 的加性分量 A 是多少？",
            a,
            "cm²",
            [3, 4, 5],
            "F₂ 方差减去两回交的平均方差，差值是 A/2。",
            `2 × ${v} − ${b1} − ${b2} = ${a} cm²。`,
          ),
        ],
        steps: [
          `三组内部都没有遗传分离。用组内方差等权平均，E = (${p1} + ${p2} + ${f1}) ÷ 3 = ${env} cm²。`,
          `两回交方差的均值为 (${b1} + ${b2}) ÷ 2 = ${meanB} cm²。与 F₂ 相减消去 E 和 D，所以 A = 2 × (${v} − ${meanB}) = ${a} cm²。`,
          `在本模型中遗传方差为 ${v} − ${env} = ${v - env} cm²。再扣除加性部分，D = ${v - env} − ${a} = ${d} cm²。回代可得 ${env} + ${a}/2 + ${d} = ${meanB} cm²。`,
          `H² = ${v - env}/${v} ≈ ${broad.toFixed(2)}%，h² = ${a}/${v} ≈ ${narrow.toFixed(2)}%。直接用未舍入的差 ${d}/${v} 乘 100，得到 ${answer.toFixed(2)} 个百分点。`,
        ],
        stepFigures: [
          path(
            "组内变异估计 E",
            [
              ["纯系一", p1],
              ["纯系二", p2],
              ["F₁", f1],
              ["均值", env + " cm²"],
            ],
            [3],
          ),
          table(
            "两式相减（cm²）",
            ["分量", "方差"],
            [
              ["F₂", ["E + A + D", v]],
              ["回交均值", ["E + A/2 + D", meanB]],
              ["差", ["A/2", v - meanB + "*"]],
            ],
          ),
          parts(
            "F₂ 表型方差分解",
            "cm²",
            [
              ["环境", env],
              ["加性", a],
              ["显性", d],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [[broad, "这里算出了广义遗传率。两种定义都含加性分量，求差时这部分会抵消。"]],
      };
    },
  }),
  numeric({
    key: "C14-U03/x-generation-response",
    title: "逐代更新均值，读懂响应停滞",
    intro:
      "一代的选择差 S 以当代群体均值为基准。狭义遗传率 h² 把这段差距换算为下一代的预期变化 R。后一次计算要从更新后的均值出发，先前的偏移仍然保留。",
    boundary:
      "这些是假设环境均值稳定的虚构历史记录。逐代给定 h² 和 S，仅在相应代内使用。零响应也可能来自 S 为零，单凭平台不能断定遗传变异耗尽。",
    task: "切换三组遗传率记录。对照逐代复算表，找出相邻两代均值相同的地方，检查该轮的 S 和 h²。再把第二次选择差改为负值。",
    metric: "第三代平均株高",
    refs: { slides: [22, 23], en: [543, 544, 545, 562] },
    axes: [
      range("第二次 S", -6, 6, 2, 4, "cm"),
      choose("三次 h²", ["恒为 50%", "50%、25%、25%", "50%、25%、0%"], 2),
      choose("第三次 S", ["−4 cm", "+4 cm"], 1),
    ],
    formula: String.raw`R_t=h_t^2 S_t,\qquad \mu_{t+1}=\mu_t+R_t`,
    solve: ([middle, mode, last]) => {
      const h = [
          [50, 50, 50],
          [50, 25, 25],
          [50, 25, 0],
        ][mode],
        s = [4, middle, last ? 4 : -4];
      const r = s.map((v, i) => (v * h[i]) / 100),
        means = [50];
      for (const change of r) means.push(means[means.length - 1] + change);
      const answer = means[3];
      const rows = (n: number) =>
        table(
          "逐代换用新基准（cm）",
          ["起点", "S", "h²", "终点"],
          s
            .slice(0, n)
            .map((v, i) => [
              `第 ${i + 1} 次`,
              [means[i], signed(v), h[i] + "%", means[i + 1] + (i === n - 1 ? "*" : "")],
            ]),
        );
      const proof = table(
        "按每段的响应核对（cm）",
        ["起点", "响应 R", "下一代"],
        r.map((v, i) => [`第 ${i + 1} 次`, [means[i], signed(v), means[i + 1] + "*"]]),
      );
      return {
        prompt: `某虚构植物群体第 0 代平均株高 50 cm。三次历史选择差 S 依次为 ${s.map(signed).join("、")} cm，均相对于各自当代均值。对应狭义遗传率依次为 ${h.join("%、")}%。假设环境均值稳定，按 R = h²S 逐代推算第 3 代平均株高，以 cm 计，保留一位小数。`,
        figure: pairs("各次记录的选择差和狭义遗传率", [
          ["第 0 代", "50 cm"],
          ...s.map((v, i): [string, string] => [`第 ${i + 1} 次`, `${signed(v)} cm，${h[i]}%`]),
        ]),
        answer,
        unit: "cm",
        tolerance: tol(1),
        hint: "每次只将当代差值的 h² 倍加到当代均值。负号表示这一次的变化向下。",
        guide: [
          amount(
            "第二次的响应 R 是多少？变化向下时填负数。",
            r[1],
            "cm",
            [2],
            "把这一行的百分率换成小数，再乘同一行的 S。",
            `${h[1]}% × (${s[1]}) = ${r[1]} cm。`,
            1,
          ),
          decide(
            "第二次响应应加在哪个基准上？",
            ["第 0 代均值", "第 1 代均值"],
            1,
            [0, 1, 2],
            "看清每次 S 采用的参照群体。",
            `第一次响应为 4 × 50% = 2 cm，因此第二次要从 52 cm 出发。`,
          ),
        ],
        steps: [
          `第一次变化为 4 × 50% = 2 cm。由第 0 代的 50 cm 出发，第 1 代均值为 52 cm。`,
          `第二次的基准是 52 cm。响应为 (${middle}) × ${h[1]}% = ${r[1]} cm，第 2 代均值为 ${means[2]} cm。${middle === 0 ? "这一段走平是因为 S 为零。" : middle < 0 ? "负的选择差使均值回落。" : "前一次的增量保留在基准里。"}`,
          `第三次变化为 (${s[2]}) × ${h[2]}% = ${r[2]} cm。${h[2] === 0 ? "这次差值非零，但狭义遗传率为零，模型预期均值不变。" : "把这次变化加到第 2 代均值。"}`,
          `三次响应依次为 ${r.map(signed).join("、")} cm。累计变化为 ${signed(answer - 50)} cm，第 3 代平均株高为 ${answer.toFixed(1)} cm。`,
        ],
        stepFigures: [
          rows(1),
          rows(2),
          path(
            "第三次只计算增量",
            [
              ["差值", signed(s[2]) + " cm"],
              ["狭义遗传率", h[2] + "%"],
              ["响应", signed(r[2]) + " cm"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [[answer + 2, "检查第一次是否把全部 4 cm 加到了起点。该代只有 50% 的差值计入响应。"]],
      };
    },
  }),
  numeric({
    key: "C14-U04/x-threshold-table",
    title: "由两组频数查阈值与尾部均值",
    intro:
      "把花斑的潜在倾向看成正态分布，超过同一阈值才显斑。右尾面积越大，阈值离本组均值越近。查表时，阈值距离 X 描述分界位置，尾均值 a 描述越过分界的个体平均偏离多少。",
    boundary:
      "采用等方差、共同阈值和加性亲缘回归近似，忽略共享环境。基线须来自总体。没有总体基线、右尾为零或一、亲缘系数为零时不能照此计算。估计超出 0 到 1 时先查模型。",
    task: "固定总体频数，改变显斑株的亲属组记录。比较同一列的两个阈值，再找出回归分母所用的那一格。",
    metric: "阈值模型估计的 h²",
    refs: { slides: [27, 28, 29, 30, 31, 32], zh: [215, 216], en: [536, 555] },
    axes: [
      choose("亲属组显斑数", ["14 / 200", "16 / 200", "20 / 200"], 2),
      range("总体样本显斑数", 40, 60, 10, 50, "株"),
      choose("亲属关系", ["全同胞", "半同胞"]),
    ],
    formula: String.raw`q=P(Z>X),\quad a=E[Z\mid Z>X],\quad b=\frac{X_g-X_r}{a_g},\quad h^2=\frac{b}{r}`,
    solve: ([index, count, kind]) => {
      const g = rightTail[count / 10 - 4],
        rel = rightTail[index + 3],
        other = 2 * rel.pct,
        r = kind ? 0.25 : 0.5,
        name = kind ? "半同胞" : "全同胞";
      const diff = (Math.round(g.z * 1e5) - Math.round(rel.z * 1e5)) / 1e5,
        b = diff / g.mean,
        answer = (100 * b) / r;
      const lookup = rightTail.map(
        (row) => [row.pct + "%", row.z.toFixed(5) + " / " + row.mean.toFixed(5)] as [string, string],
      );
      const proof = table(
        "核对位移与两次除法",
        ["被除数", "除数", "商"],
        [
          ["回归 b", [diff.toFixed(5), g.mean, b.toFixed(6)]],
          ["h²", ["b", r, (answer / 100).toFixed(6)]],
          ["百分数", [`${diff.toFixed(5)} × 100`, `${g.mean} × ${r}`, answer.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt: `虚构的花斑记录中，总体样本 1000 株有 ${count} 株显斑，显斑株的${name}样本 200 株有 ${other} 株显斑。两组的潜在倾向正态、等方差、阈值相同，忽略共享环境。全同胞的加性亲缘系数为 0.5，半同胞为 0.25。按右尾比例查 X 和尾均值 a，表中依次为 X / a，${lookup.map(([p, v]) => p + " 对应 " + v).join("，")}。以所给表值为准，按 h² = (X总体 − X亲属) ÷ (a总体 × 亲缘系数) 估计遗传率。填百分号前的数，保留两位小数。`,
        figure: pairs("显斑计数与右尾表（X / a）", [
          ["总体", `${count} / 1000`],
          [name, `${other} / 200`],
          ...lookup,
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先分别确定两组的右尾百分率。取两行的第一列相减，再取总体那一行的第二列作分母的一部分。",
        guide: [
          amount(
            "亲属组的显斑率是百分之几？",
            rel.pct,
            "%",
            [1],
            "只用亲属组自己的总株数作分母。",
            `${other} ÷ 200 = ${rel.pct}%。`,
          ),
          amount(
            "两组阈值距离之差 X总体 − X亲属 是多少？",
            diff,
            "",
            [0, 1, count / 10 - 2, index + 5],
            "先用总体的右尾率查第一列，再减去亲属组同一列的值。",
            `两行的右尾率为 ${g.pct}% 和 ${rel.pct}%，${g.z} − ${rel.z} = ${diff.toFixed(5)}。`,
            5,
          ),
        ],
        steps: [
          `两组分母不同。总体显斑率为 ${count}/1000 = ${g.pct}%，亲属组为 ${other}/200 = ${rel.pct}%。后者的右尾较大。`,
          `查右尾表第一列，总体和亲属组的 X 分别为 ${g.z}、${rel.z}。阈值相同，亲属组均值向阈值靠近了 ${diff.toFixed(5)} 个标准差。`,
          `显斑株来自总体的右尾，故用该行尾均值 ${g.mean}。回归系数 b = ${diff.toFixed(5)} ÷ ${g.mean} ≈ ${b.toFixed(6)}。`,
          `${name}的加性亲缘系数为 ${r}。用未舍入的 b 除以 ${r}，再乘 100，得到 h² 约为 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          table(
            "各用各的分母",
            ["显斑", "总数", "右尾率"],
            [
              ["总体", [count, 1000, g.pct + "%*"]],
              [name, [other, 200, rel.pct + "%*"]],
            ],
          ),
          table(
            "查相同的 X 列",
            ["右尾率", "X", "a"],
            [
              ["总体", [g.pct + "%", g.z + "*", g.mean]],
              [name, [rel.pct + "%", rel.z + "*", rel.mean]],
            ],
          ),
          path(
            "从总体显斑株到亲属组",
            [
              ["总体尾均值", g.mean],
              ["亲属组位移", diff.toFixed(5)],
              ["回归系数", b.toFixed(6)],
            ],
            [0, 2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [100 * b, "这是回归系数换成的百分数。还要按题中的亲属关系折算。"],
          [(100 * diff) / (rel.mean * r), "核对尾均值所在的行。作为参照的显斑株来自总体右尾。"],
        ],
      };
    },
  }),
  numeric({
    key: "C14-U05/x-shared-environment",
    title: "从同养与分养相关估计遗传率上界",
    intro:
      "在连续性状上，遗传组成相同的两只动物分开饲养时，配对相关可估计广义遗传率 H²。同养多出的相关可估计共享环境份额 C²。普通全同胞的相关还可能含非加性贡献，因此只能给狭义遗传率划出上界。",
    boundary:
      "采用相同总体、方差标准化、遗传与环境独立的课堂模型。两类同养配对共享相同的环境分量，分养配对不共享环境。这里用连续测值的相关系数，二分类性状的同现率不能直接代入。",
    task: "保持全同胞的同养相关不变，提高同卵同养相关。看看扣除共享环境后，h² 的上界如何改变。",
    metric: "狭义遗传率上界",
    refs: { slides: [33, 35], en: [555, 556, 560, 562] },
    axes: [range("同卵同养相关 × 100", 66, 74, 2, 72), range("全同胞同养相关 × 100", 30, 36, 1, 35)],
    formula: String.raw`C^2=r_{\rm MZT}-r_{\rm MZA},\quad h^2\leq \min\{H^2,\,2(r_{\rm sib}-C^2)\}`,
    solve: ([same, sib]) => {
      const apart = 60,
        c = same - apart,
        net = sib - c,
        answer = Math.min(apart, 2 * net);
      const dec = (v: number) => (v / 100).toFixed(2);
      const proof = table(
        "两条上限取较小者",
        ["依据", "上限"],
        [
          ["同卵分养", ["H²", dec(apart)]],
          ["全同胞同养", [`2 × (${dec(sib)} − ${dec(c)})`, dec(2 * net)]],
          ["合并判断", ["h² 至多", answer + "%*"]],
        ],
      );
      return {
        prompt: `虚构羊群的体长配对相关为同卵分养 0.60、同卵同养 ${dec(same)}、普通全同胞同养 ${dec(sib)}。各组方差标准化，遗传与环境独立。同卵分养相关等于 H²，两类同养相关都额外含相同的 C²。全同胞扣除 C² 后的相关为 h²/2 加上非负的非加性贡献，且 h² ≤ H²。按这两个限制，狭义遗传率上界为百分之几？填百分号前的整数。`,
        figure: pairs("体长的配对相关", [
          ["同卵分养", dec(apart)],
          ["同卵同养", dec(same)],
          ["全同胞同养", dec(sib)],
        ]),
        answer,
        unit: "%",
        tolerance: 0,
        hint: "先用同卵两行的差估计共享环境份额，从全同胞同养相关中扣除后，再考虑一半的加性贡献。",
        guide: [
          amount(
            "共享环境份额 C² 是多少？填小数。",
            c / 100,
            "",
            [0, 1],
            "两类同卵配对的遗传相关相同。",
            `${dec(same)} − 0.60 = ${dec(c)}。`,
            2,
          ),
          amount(
            "全同胞相关中扣除共享环境后还剩多少？填小数。",
            net / 100,
            "",
            [0, 1, 2],
            "同养给两种配对多添了相同的一项。",
            `${dec(sib)} − ${dec(c)} = ${dec(net)}。`,
            2,
          ),
        ],
        steps: [
          `分养组没有共享环境项，同卵分养相关给出 H² = 0.60。同卵同养相关多出 ${dec(same)} − 0.60 = ${dec(c)}，据此估计 C²。`,
          `普通全同胞同养相关也含这 ${dec(c)}。扣除后得到 ${dec(sib)} − ${dec(c)} = ${dec(net)}，其中仍可能有非加性贡献。`,
          `非加性贡献非负，因此 h²/2 ≤ ${dec(net)}。把右侧全部算作加性贡献，得到 h² ≤ 2 × ${dec(net)} = ${dec(2 * net)}。`,
          `再与 H² = 0.60 比较，取两个限制中较小的值，得到上界 ${answer}%。若部分相关来自非加性效应，实际 h² 还可以更小。`,
        ],
        stepFigures: [
          parts(
            "同卵同养相关的来源",
            "",
            [
              ["分养相关", apart / 100],
              ["共享环境", c / 100],
            ],
            [1],
          ),
          parts(
            "全同胞同养相关的来源",
            "",
            [
              ["扣除后", net / 100],
              ["共享环境", c / 100],
            ],
            [0],
          ),
          tree("剩余相关的两种成分", dec(net), [
            ["加性", "h² 的一半", "至多 " + dec(net)],
            ["非加性", "贡献非负", "可能为零"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [2 * sib, "把全同胞同养相关直接加倍，会把共享环境也算进去。先对照同卵分养记录。"],
          [net, "扣掉共享环境后，全同胞相关中只含一半的加性份额。"],
        ],
      };
    },
  }),
  reason({
    key: "C14-U05/x-family-strata",
    title: "家系条件表中，哪两格能直接比较",
    intro:
      "表格的行按双亲中显斑的株数分层，列按另两株同胞中显斑的株数分层。每格记录焦点株显斑的比例。要描述同胞记录改变时的差异，先固定双亲所在的行。",
    boundary:
      "这里只比较给定样本中的条件比例。合并行由各层的构成决定，即便数值与某一层巧合相同，也不能互相替换。表内相关无法单独分开遗传与共同环境。",
    task: "先让两格落在同一行，再把第二格移到别行或合并行。看看原来的差值还能回答哪个问题。",
    refs: { slides: [36, 37, 38, 39, 40, 41], zh: [216, 226], en: [536, 555, 556] },
    axes: [
      choose("甲格显斑亲本数", ["0 株", "1 株", "2 株"], 1),
      choose("乙格显斑亲本数", ["0 株", "1 株", "2 株", "合并"], 3),
      choose("显斑同胞数", ["0 对 1 株", "1 对 2 株"]),
    ],
    solve: ([a, b, first]) => {
      const labels = ["亲本 0 株", "亲本 1 株", "亲本 2 株", "亲本合并"],
        last = first + 1;
      const rates = [
        [4, 7, 11],
        [9, 13, 19],
        [14, 22, 30],
      ];
      rates.push([0, 1, 2].map((i) => sum(rates.map((row) => row[i])) / 3));
      const left = rates[a][first],
        right = rates[b][last],
        matched = rates[a][last],
        gap = matched - left,
        ok = a === b;
      const why = ok
        ? `两格都在“${labels[a]}”这一行，只改变了已显斑的同胞数。`
        : b === 3
          ? `乙格把三种亲本条件合并，甲格只取“${labels[a]}”，两格的分母所指不同。`
          : `从甲到乙，显斑亲本数也从 ${a} 变为 ${b}，两种条件同时改变。`;
      const columns = ["同胞 0 株", "同胞 1 株", "同胞 2 株"];
      const grid = (selection: number, title: string) =>
        table(
          title,
          columns,
          rates.map((row, i) => [
            labels[i],
            row.map(
              (v, j) => v + "%" + ((i === a && j === first) || (i === selection && j === last) ? "*" : ""),
            ),
          ]),
        );
      const proof = table(
        "固定显斑亲本数后比较",
        [columns[first], columns[last], "差（百分点）"],
        [
          ["原取两格", [left + "%", right + "%", signed(right - left)]],
          [labels[a], [left + "%", matched + "%", signed(gap) + "*"]],
        ],
      );
      return {
        prompt: `虚构植物家系中，每家记录一株焦点株、双亲和另两株同胞。表中每格为焦点株显斑率，三个亲本层在每列的样本量相同。甲格取${labels[a]}、显斑同胞 ${first} 株，乙格取${labels[b]}、显斑同胞 ${last} 株。这样能直接比较固定显斑亲本数时，显斑同胞多一株对应的比例差吗？`,
        figure: grid(b, "甲乙两格的焦点株显斑率"),
        check: {
          ask: "两格是否固定了同一显斑亲本数？",
          options: ["已固定，可直接比较", "未固定，需要换格"],
          answer: ok ? 0 : 1,
          why,
        },
        steps: [
          `甲格是“${labels[a]}”与“${columns[first]}”的交点，焦点株显斑率为 ${left}%。焦点株本身没有计入同胞数。`,
          `乙格在“${labels[b]}”与“${columns[last]}”的交点，读到 ${right}%。${why}`,
          `沿甲格所在行从左向右读，第二个比例应取 ${matched}%。同层差值为 ${matched}% − ${left}% = ${gap} 个百分点。${ok ? "这个差值描述同层样本的关联。" : "原取两格用乙减甲得到 " + signed(right - left) + " 个百分点，混入了亲本构成的差别。"}`,
        ],
        stepFigures: [
          path(
            "定位甲格",
            [
              ["显斑亲本", a + " 株"],
              ["另两株同胞", first + " 株显斑"],
              ["焦点株显斑率", left + "%"],
            ],
            [2],
          ),
          tree("比较所处行", "显斑条件", [
            ["甲", labels[a], columns[first]],
            ["乙", labels[b], columns[last]],
          ]),
          grid(a, "保留甲行，移动一列"),
        ],
        proof,
        result: `${ok ? "甲乙两格可直接比较。" : "应沿甲格所在行重新读表。"}在显斑亲本为 ${a} 株的层内，焦点株显斑率相差 ${gap} 个百分点。`,
      };
    },
  }),
  numeric({
    key: "C14-U06/x-dominance",
    title: "从杂合组偏离中点推到 F₂ 方差",
    intro:
      "两纯合组的中点 m 是比较杂合组的基准。纯合组半差 a 表示加性对比，杂合组减去中点得到显性偏差 d。F₂ 中杂合组占一半，所以它会把总体均值拉向自己。",
    boundary:
      "按单个位点的 1∶2∶1 理论分布计算组间方差，组内没有额外变异。真实标记组均值也可能受邻近位点影响，仅凭三组均值不能确定因果位点。",
    task: "让杂合组先落在中点，再与一个纯合组重合，最后移到两端之外。比较均值和方差对偏离方向的反应。",
    metric: "F₂ 理论方差",
    refs: { slides: [43, 46], en: [547, 549], zh: [220, 221, 236, 237], guide: [71] },
    axes: [range("杂合组花长", 8, 20, 1, 16, "mm"), range("两纯合组之差", 4, 12, 2, 8, "mm")],
    formula: String.raw`m=\frac{L+H}{2},\quad a=\frac{H-L}{2},\quad d=M-m,\quad V_{F_2}=\frac{a^2}{2}+\frac{d^2}{4}`,
    solve: ([het, span]) => {
      const low = 14 - span / 2,
        high = 14 + span / 2,
        mid = (low + high) / 2,
        a = span / 2,
        d = het - mid;
      const mu = mid + d / 2,
        va = (a * a) / 2,
        vd = (d * d) / 4,
        answer = va + vd;
      const names = ["aa", "Aa", "AA"],
        values = [low, het, high],
        weights = [1, 2, 1];
      const location =
        d === 0
          ? "杂合组恰在中点。"
          : Math.abs(d) === a
            ? "杂合组与一个纯合组重合，合并后该花长占 3/4。"
            : Math.abs(d) > a
              ? "杂合组落在两纯合组之外。"
              : "杂合组偏向" + (d > 0 ? "长花" : "短花") + "端，仍在两端之间。";
      const proof = table(
        "按理论概率复算方差",
        ["概率", "离差 mm", "加权平方 mm²"],
        [
          ...values.map((v, i): [string, (number | string)[]] => [
            names[i],
            [weights[i] + "/4", signed(v - mu), (weights[i] * (v - mu) ** 2) / 4],
          ]),
          ["合计", [1, "加权和为 0", answer.toFixed(2) + "*"]],
        ],
      );
      return {
        prompt: `虚构花长记录中 aa、Aa、AA 三组的值分别为 ${low}、${het}、${high} mm。各组内部没有变异，F₂ 中三组的理论概率依次为 1/4、1/2、1/4。求 F₂ 花长的总体方差，以 mm² 计，保留两位小数。`,
        figure: bars(
          "三组花长",
          "mm",
          names.map((name, i) => [name, values[i]]),
        ),
        answer,
        unit: "mm²",
        tolerance: tol(2),
        hint: "先给杂合组两份权重，算出 F₂ 均值。每组相对该均值的离差平方也要带上相同的权重。",
        guide: [
          amount(
            "杂合组相对两纯合组中点的有符号偏差 d 是多少？",
            d,
            "mm",
            [0, 1, 2],
            "先求两纯合组均值，再用杂合组减它。",
            `${het} − (${low} + ${high})/2 = ${d} mm。`,
          ),
          amount(
            "F₂ 的理论均值是多少？",
            mu,
            "mm",
            [0, 1, 2],
            "按 1∶2∶1 加权，杂合组占一半。",
            `(${low} + 2 × ${het} + ${high}) ÷ 4 = ${mu} mm。`,
            1,
          ),
        ],
        steps: [
          `两纯合组中点为 (${low} + ${high})/2 = ${mid} mm，半差 a = ${a} mm。杂合组偏差 d = ${het} − ${mid} = ${d} mm。${location}`,
          `杂合组占一半，F₂ 均值是中点加上 d/2，即 ${mid} + (${d})/2 = ${mu} mm。围绕这个均值求离差。`,
          `两个纯合组的离差分别为 ${low - mu}、${high - mu} mm，杂合组为 ${het - mu} mm。各自平方后按 1∶2∶1 加权。对称的两端使交叉项抵消，留下 a²/2 和 d²/4。`,
          `总体方差为 ${a}²/2 + (${d})²/4 = ${va} + ${vd} = ${answer.toFixed(2)} mm²。改变 d 的正负号只会把均值移向另一侧，方差不变。`,
        ],
        stepFigures: [
          path(
            "以两纯合组为基准",
            [
              ["中点", mid + " mm"],
              ["半差 a", a + " mm"],
              ["显性偏差 d", signed(d) + " mm"],
            ],
            [2],
          ),
          table(
            "花长的加权平均",
            ["花长 mm", "权重", "贡献 mm"],
            names.map((v, i) => [v, [values[i], weights[i] + "/4", (weights[i] * values[i]) / 4]]),
          ),
          table(
            "偏离 F₂ 均值",
            ["离差 mm", "平方 mm²", "概率"],
            names.map((v, i) => [v, [values[i] - mu, (values[i] - mu) ** 2, weights[i] + "/4"]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[(4 * answer) / 3, "这里的四份是概率权重。求理论方差时不需要样本方差的自由度校正。"]],
      };
    },
  }),
  numeric({
    key: "C14-U07/x-genotype-table",
    title: "等位频率相同，三种基因型也一样多吗",
    intro:
      "两个纯合组各减少一株、杂合组增加两株时，A 和 a 的总拷贝数都不变。按植株逐个计入三种基因型，才能检验两组的基因型构成是否相同。",
    boundary:
      "每株独立且只入一格，边际非空，所有期望数都足够大。使用未校正的 Pearson 检验，再按比较次数调整显著性阈值。组间构成有差别也不能确定因果关系。",
    task: "逐渐拉大两组杂合子数的差距。再切换总检验数，看哪些表的单次 P 值不变，整体判断却改变了。",
    metric: "六格表的 χ²",
    refs: { slides: [47, 48, 49, 50], zh: [431, 432], en: [550, 551, 552] },
    axes: [
      range("甲组 AA 比两组平均多", 1, 14, 1, 10, "株"),
      range("两组平均 AA 数", 25, 35, 5, 30, "株"),
      choose("总检验数", ["1", "10 万", "100 万"], 1),
    ],
    formula: String.raw`E_{ij}=\frac{n_{i\cdot}n_{\cdot j}}{N},\quad\chi^2=\sum_{i,j}\frac{(O_{ij}-E_{ij})^2}{E_{ij}},\quad P_{\mathrm{df}=2}=e^{-\chi^2/2}`,
    solve: ([t, base, m]) => {
      const tests = [1, 100000, 1000000][m],
        threshold = 0.05 / tests,
        labels = ["AA", "Aa", "aa"];
      const obs = [base + t, base - t].map((v) => [v, 100 - 2 * v, v]),
        names = ["甲", "乙"];
      const expected = obs[0].map((v, i) => (v + obs[1][i]) / 2);
      const terms = obs.map((row) => row.map((v, i) => (v - expected[i]) ** 2 / expected[i]));
      const answer = sum(terms.flat()),
        p = Math.exp(-answer / 2);
      const decision = p <= threshold ? "达到" : "未达到";
      const proof = table(
        "用未舍入的 χ² 比较阈值",
        ["计算依据", "结果"],
        [
          ["χ²", [terms.map((row) => sum(row).toFixed(4)).join(" + "), answer.toFixed(2) + "*"]],
          ["自由度", ["(2 − 1) × (3 − 1)", 2]],
          ["P 值", ["exp(−χ²/2)", p.toExponential(3)]],
          ["校正阈值", ["0.05 ÷ " + tests, threshold.toExponential(0)]],
          ["显著性", ["P ≤ 校正阈值", decision + "*"]],
        ],
      );
      return {
        prompt: `两个独立的植物样本各 100 株，按 AA、Aa、aa 排列，甲为 ${obs[0].join("、")} 株，乙为 ${obs[1].join("、")} 株。按株检验两组基因型构成是否相同。求未校正的 Pearson χ²，无量纲，保留两位小数。解读时按总共 ${tests} 次检验、整体显著性水平 0.05 作等额校正，自由度为 2 时 P = exp(−χ²/2)。`,
        figure: pairs("按植株计数（AA，Aa，aa）", [
          ["甲", obs[0].join("，")],
          ["乙", obs[1].join("，")],
          ["总检验数", tests],
          ["整体水平", 0.05],
        ]),
        answer,
        unit: "",
        tolerance: tol(2),
        hint: "两行总数相等，各列的期望数恰好是一列总数的一半。每个格子的偏差平方要除以本格期望数。",
        guide: [
          amount(
            "在两组构成相同的假设下，甲组 Aa 的期望数是多少？",
            expected[1],
            "株",
            [0, 1],
            "合并两行的 Aa 数，按两组样本量分摊。",
            `(${obs[0][1]} + ${obs[1][1]}) × 100/200 = ${expected[1]} 株。`,
          ),
          amount(
            "这张表有几个自由度？",
            2,
            "",
            [0, 1],
            "固定边际后，最后一行与最后一列由其他格决定。",
            "两行三列给出 (2 − 1) × (3 − 1) = 2 个自由度。",
          ),
        ],
        steps: [
          `每组有 200 份等位拷贝。甲组 A 有 2 × ${obs[0][0]} + ${obs[0][1]} = 100 份，乙组有 2 × ${obs[1][0]} + ${obs[1][1]} = 100 份。两组 A 频率均为 50%，杂合组却相差 ${4 * t} 株。`,
          `按株计的列合计为 ${expected.map((v) => v * 2).join("、")}。甲、乙各占一半，每行期望为 ${expected.join("、")} 株。最小期望为 ${Math.min(...expected)} 株，可以用常规近似。`,
          `甲行的偏差为 ${[t, -2 * t, t].map(signed).join("、")} 株，乙行反号。平方后两行贡献相同，所以 χ² = 2 × (${t}²/${base} + ${2 * t}²/${expected[1]} + ${t}²/${base}) ≈ ${answer.toFixed(2)}。`,
          `自由度为 (2 − 1) × (3 − 1) = 2。用未舍入的 χ² 得 P ≈ ${p.toExponential(3)}。阈值 0.05 ÷ ${tests} = ${threshold.toExponential(0)}，这张表${decision}该标准。`,
        ],
        stepFigures: [
          table(
            "拷贝相同，组合不同",
            ["A 份数", "总份数", "Aa 株数"],
            names.map((v, i) => [v, [100, 200, obs[i][1] + "*"]]),
          ),
          table("按列分摊到两行", labels, [
            ["列合计", expected.map((v) => v * 2)],
            ["甲期望", expected.map((v) => v + "*")],
            ["乙期望", expected],
          ]),
          table(
            "各格对 χ² 的贡献",
            labels,
            names.map((v, i) => [v, terms[i].map((n) => n.toFixed(4) + "*")]),
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [0, "相同的等位频率会掩盖杂合子数的差别。这里比较的是三种基因型的构成。"],
          [answer / 2, "检查是否只累加了一行。两行贡献相等，都要计入统计量。"],
        ],
      };
    },
  }),
  numeric({
    key: "C14-U07/x-haplotype-ld",
    title: "用已知相位的记录判断连锁不平衡",
    intro:
      "把两处标记放在同一份单倍型记录中读。若 A 和 B 独立出现，AB 的频率应为两边际频率的乘积。用观察频率减去这个基准，得到带方向的连锁不平衡系数 D。",
    boundary:
      "记录已经定相。仅知道个体是双杂合子，不能直接把两份记录写成 AB 和 ab。D 的符号依赖标记命名，大小也受边际频率限制，不能读作家系重组率或物理距离。",
    task: "先固定 A 和 B 的总数，增减 AB 的份数。再保持 AB 不变，看看改变边际频率能否使 D 换号。",
    metric: "连锁不平衡系数 D",
    refs: { slides: [51], zh: [429, 430, 433, 435], en: [549, 551] },
    axes: [
      range("AB 份数", 5, 40, 5, 25, "份"),
      range("含 A 的份数", 40, 50, 5, 50, "份"),
      range("含 B 的份数", 40, 50, 5, 50, "份"),
    ],
    formula: String.raw`D=f_{AB}-p_Ap_B,\quad p_A=f_{AB}+f_{Ab},\quad p_B=f_{AB}+f_{aB}`,
    solve: ([ab, a, b]) => {
      const labels = ["AB", "Ab", "aB", "ab"],
        counts = [ab, a - ab, b - ab, 100 - a - b + ab];
      const expected = [a * b, a * (100 - b), (100 - a) * b, (100 - a) * (100 - b)];
      const deviations = counts.map((v, i) => (100 * v - expected[i]) / 10000),
        answer = deviations[0];
      const proof = table(
        "四种组合对照独立预期",
        ["观察频率", "独立预期", "观察减预期"],
        labels.map((label, i) => [
          label,
          [
            (counts[i] / 100).toFixed(2),
            (expected[i] / 10000).toFixed(4),
            deviations[i].toFixed(4) + (i === 0 ? "*" : ""),
          ],
        ]),
      );
      return {
        prompt: `某虚构植物群体的 100 份已定相单倍型记录中，AB、Ab、aB、ab 依次有 ${counts.join("、")} 份。以 A、B 为指定标记，计算 D = f(AB) − p(A)p(B)。填有符号的小数，保留四位小数，无量纲。`,
        figure: bars(
          "同一份记录的两个标记",
          "份",
          labels.map((v, i) => [v, counts[i]]),
        ),
        answer,
        unit: "",
        tolerance: tol(4),
        hint: "先合并所有含 A 的记录，再合并所有含 B 的记录。两次计算都以全部单倍型份数为分母。",
        guide: [
          amount(
            "含 A 的记录占多少？填小数。",
            a / 100,
            "",
            [0, 1],
            "第二处标记可以是 B 或 b。",
            `(${ab} + ${a - ab})/100 = ${(a / 100).toFixed(2)}。`,
            2,
          ),
          amount(
            "含 B 的记录占多少？填小数。",
            b / 100,
            "",
            [0, 2],
            "第一处标记可以是 A 或 a。",
            `(${ab} + ${b - ab})/100 = ${(b / 100).toFixed(2)}。`,
            2,
          ),
        ],
        steps: [
          `含 A 的是 AB 和 Ab，共 ${ab} + ${a - ab} = ${a} 份。含 B 的是 AB 和 aB，共 ${ab} + ${b - ab} = ${b} 份。分母都是 100。`,
          `保持两边际不变，若彼此独立，AB 的预期频率为 ${a / 100} × ${b / 100} = ${((a * b) / 10000).toFixed(4)}，相当于 100 份中的 ${(a * b) / 100} 份。`,
          `观察频率为 ${ab}/100。D = ${ab / 100} − ${((a * b) / 10000).toFixed(4)} = ${answer.toFixed(4)}。${answer === 0 ? "四种组合的观察频率都符合独立预期。" : "AB 比独立预期" + (answer > 0 ? "多" : "少") + "，Ab 与 aB 的偏差方向和 AB 相反。"}`,
        ],
        stepFigures: [
          table(
            "把单倍型排成两行两列",
            ["B", "b", "行和"],
            [
              ["A", [ab, a - ab, a + "*"]],
              ["a", [b - ab, counts[3], 100 - a]],
              ["列和", [b + "*", 100 - b, 100]],
            ],
          ),
          table(
            "独立时的预期份数",
            ["B", "b"],
            [
              ["A", [(a * b) / 100 + "*", (a * (100 - b)) / 100]],
              ["a", [((100 - a) * b) / 100, ((100 - a) * (100 - b)) / 100]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[ab / 100, "这是 AB 的观察频率。D 还要减去两标记独立时的预期频率。"]],
      };
    },
  }),
  reason({
    key: "C14-U08/x-standardization",
    title: "统一来源构成后，开花率的排序还在吗",
    intro:
      "两组植物来自两个地区。即使在各地区内开花率相同，来自高开花率地区的样本越多，合并率也会越高。把两组都按相同的地区权重重新计算，可以检验原来的排序是否依赖样本构成。",
    boundary:
      "两组在每个来源层都要有记录。各占一半是本题指定的参照构成，换成其他权重可能得到不同的率。统一这一项条件，仍然不能排除其他差异或直接推出因果关系。",
    task: "先让两组在各地区内开花率相同，再让乙在两地都略高。调整两组来源构成，找出合并比较发生反转的位置。",
    refs: { slides: [55, 56], zh: [428, 429, 431, 432], en: [533, 550] },
    axes: [
      range("甲组来自北区", 50, 90, 10, 80, "%"),
      choose("乙在各区的开花率", ["低 10 个百分点", "与甲相同", "高 10 个百分点"], 1),
    ],
    formula: String.raw`p_{\rm raw}=\frac{\sum_i n_i p_i}{\sum_i n_i},\qquad p_{\rm std}=\frac{p_1+p_2}{2}`,
    solve: ([north, mode]) => {
      const delta = (mode - 1) * 10,
        names = ["甲", "乙"],
        sizes = [
          [north, 100 - north],
          [100 - north, north],
        ];
      const percentages = [
          [50, 10],
          [50 + delta, 10 + delta],
        ],
        counts = sizes.map((row, i) => row.map((v, j) => (v * percentages[i][j]) / 100));
      const raw = counts.map((row) => sum(row)),
        std = percentages.map((row) => sum(row) / 2);
      const order = (v: number[]) => (v[0] === v[1] ? "两组相同" : v[0] > v[1] ? "甲较高" : "乙较高");
      const same = order(raw) === order(std);
      const result = same
        ? `统一来源构成后仍是${order(std)}。`
        : `合并时${order(raw)}，统一来源构成后${order(std)}。`;
      const why =
        result +
        `甲有 ${north}% 来自北区，乙有 ${100 - north}%。两组按各区各占一半计算时，地区权重的差异消失。`;
      const cell = (i: number, j: number) => `${counts[i][j]}/${sizes[i][j]}`;
      const proof = table(
        "同一批记录，两种权重",
        ["北区率", "南区率", "合并率", "统一后"],
        names.map((name, i) => [
          name,
          [percentages[i][0] + "%", percentages[i][1] + "%", raw[i] + "%", std[i] + "%*"],
        ]),
      );
      return {
        prompt: `在同一周观察两个植物群体，各 100 株。按开花株数/总株数记录，甲组北区 ${cell(0, 0)}、南区 ${cell(0, 1)}，乙组北区 ${cell(1, 0)}、南区 ${cell(1, 1)}。先合并各自记录，再把每组北区和南区的开花率各按一半加权。两组开花率的高低或相等关系保持不变吗？`,
        figure: table(
          "各区开花株数 / 总株数",
          ["北区", "南区"],
          names.map((name, i) => [name, [cell(i, 0), cell(i, 1)]]),
        ),
        contrast: {
          conditions: ["合并", "各区等权"],
          unit: "%",
          series: [
            ["甲", raw[0], std[0]],
            ["乙", raw[1], std[1]],
          ],
        },
        check: {
          ask: "两种权重下的高低或相等关系是否一致？",
          options: ["一致", "发生改变"],
          answer: same ? 0 : 1,
          why,
        },
        steps: [
          `先合并株数。甲有 ${counts[0].join(" + ")} = ${raw[0]} 株开花，乙有 ${counts[1].join(" + ")} = ${raw[1]} 株开花。各除以 100，合并率分别为 ${raw[0]}% 和 ${raw[1]}%。`,
          `改用各地区自己的分母。北区甲、乙分别为 ${percentages[0][0]}%、${percentages[1][0]}%，南区分别为 ${percentages[0][1]}%、${percentages[1][1]}%。北区的开花率较高，不能忽略两组的地区构成。`,
          `给两区相同权重，甲为 (50% + 10%)/2 = ${std[0]}%，乙为 (${percentages[1][0]}% + ${percentages[1][1]}%)/2 = ${std[1]}%。${result}`,
        ],
        stepFigures: [
          table(
            "先合并分子和分母",
            ["开花", "总数", "合并率"],
            names.map((v, i) => [v, [raw[i], 100, raw[i] + "%*"]]),
          ),
          table(
            "同一地区内比较",
            ["甲", "乙"],
            ["北区", "南区"].map((v, j) => [v, [percentages[0][j] + "%", percentages[1][j] + "%"]]),
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),
];
