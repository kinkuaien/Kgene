import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { floralWhorls, responseEdge, vulvaPattern } from "../labs/development-math.ts";
import { fmt, seq } from "../labs/math.ts";
import { isolation, mixFrequency, nextFrequency, proportions, xPath } from "../labs/population-math.ts";
import { bars, int, pairs, parts, path, round, tol, type Variants } from "./variant-kit.ts";

const percentInput = "填百分号前的数，保留两位小数。";
const pointsInput = "填正数，保留两位小数。";

const percentDigits = (value: number) => (Number.isInteger(value) ? 0 : Number.isInteger(value * 10) ? 1 : 2);

export const evolution: Variants = {
  "C16-U01/q0": {
    title: "数出同步卵裂后的细胞",
    make(r) {
      const start = 2 ** int(r, 1, 5);
      const rounds = int(r, 2, 7);
      const factor = 2 ** rounds;
      const answer = start * factor;
      return {
        guide: [
          amount(
            `经过 ${rounds} 轮卵裂，细胞数是首帧的多少倍？`,
            factor,
            "倍",
            [1],
            "把首帧看作 1 倍，每过一轮就把倍数翻一番。",
            `每轮乘一次 2，连续 ${rounds} 轮就是 2^${rounds} ＝ ${factor} 倍。`,
          ),
        ],
        proof: graph.path(
          "同步翻倍后的细胞数",
          [
            ["首帧", start + " 个"],
            ["末轮前", answer / 2 + " 个"],
            ["末轮后", answer + " 个"],
          ],
          [2],
        ),
        pitfalls: [[factor, "检查首帧是否已经有多个细胞，翻倍倍数还要乘什么？"]],
        prompt: `给卵裂动画的末帧配说明。首帧有 ${start} 个细胞，此后每轮所有细胞都同步一分为二，没有细胞流失。再过 ${rounds} 轮，末帧应画多少个细胞？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: pairs("动画记录", [
          ["首帧", `${start} 个`],
          ["后续卵裂", `${rounds} 轮`],
        ]),
        hint: "从首帧已有的细胞数起算。每过一轮，上一帧的数量翻倍。",
        steps: [
          `第一轮后有 ${start} × 2 ＝ ${start * 2} 个细胞。`,
          `包括第一轮在内，共翻倍 ${rounds} 次，末帧数量是首帧的 2^${rounds} ＝ ${factor} 倍。`,
          `末帧应画 ${start} × ${factor} ＝ ${answer} 个细胞。`,
        ],
      };
    },
  },
  "C16-U02/q2": {
    title: "核算发育区剩余细胞",
    make(r) {
      const start = int(r, 16, 36) * 10;
      const divisions = int(r, 12, 45);
      const lost = int(r, 51, 78);
      const before = start + divisions;
      const answer = before - lost;
      return {
        guide: [
          amount(
            "分裂刚结束、还没清除细胞时，区域内共有多少个细胞？",
            before,
            "个",
            [0, 1],
            "把未分裂的细胞和分裂产生的子细胞分开数。",
            `未分裂的有 ${start} − ${divisions} ＝ ${start - divisions} 个，另有 ${divisions} × 2 ＝ ${2 * divisions} 个子细胞，共 ${before} 个。`,
          ),
        ],
        proof: graph.path(
          "从分裂净增到末图余量",
          [
            ["净增加", divisions + " 个"],
            ["清除前", before + " 个"],
            ["清除后", answer + " 个"],
          ],
          [2],
        ),
        pitfalls: [[start + 2 * divisions - lost, "检查分裂前的母细胞是否已在起始数中计过。"]],
        prompt: `指间区域的发育示意图上起初有 ${start} 个细胞。其中 ${divisions} 个各分裂一次，每次一分为二。随后有 ${lost} 个细胞被清除，期间没有其他增减。末图还剩多少个细胞？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: bars("指间区域记录", "个", [
          ["起初", start],
          ["参与分裂", divisions],
          ["被清除", lost],
        ]),
        hint: "分裂前的母细胞已计入起始数。先求净增加量，再扣去清除量。",
        steps: [
          `每次分裂用两个细胞替代一个，净增 ${divisions} × (2 − 1) ＝ ${divisions} 个。`,
          `清除前有 ${start} + ${divisions} ＝ ${before} 个。`,
          `扣除被清除的细胞，末图剩 ${before} − ${lost} ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C16-U03/q0": {
    title: "在线性梯度上定位表达后界",
    make(r) {
      const back = int(r, 4, 12);
      const front = back + int(r, 56, 88);
      const threshold = back + int(r, 14, 43);
      // Subtract the rear baseline before applying the zero-ended gradient model.
      const answer = round(responseEdge(front - back, threshold - back)!);
      return {
        guide: [
          amount(
            "从前端走到后端，信号一共下降了多少单位？",
            front - back,
            "单位",
            [0, 1],
            "先比较轴的两个端点，留意后端仍有信号。",
            `全轴降幅为 ${front} − ${back} ＝ ${front - back} 单位。把到达阈值前的降幅与它相比，才能定位后界。`,
          ),
        ],
        proof: graph.path(
          "用降幅定位后界",
          [
            ["全轴降幅", front - back + " 单位"],
            ["到后界降幅", front - threshold + " 单位"],
            ["距前端", "≈ " + answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [
          [round((100 * (front - threshold)) / front), "检查后端读数是否为零，总降幅应扣除后端基线。"],
        ],
        prompt: `课堂挂图上，信号从前端的 ${front} 单位沿轴线性降至后端的 ${back} 单位。信号达到 ${threshold} 单位或更高的区域着色。从前端到着色后界的距离占全轴的多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("轴上信号与着色阈值", "单位", [
          ["前端", front],
          ["后端", back],
          ["阈值", threshold],
        ]),
        hint: "线性下降时，走过的距离占比等于已下降的信号量占总降幅的比例。",
        steps: [
          `后端仍有信号，全轴总降幅为 ${front} − ${back} ＝ ${front - back} 单位。`,
          `到着色后界时，信号已下降 ${front} − ${threshold} ＝ ${front - threshold} 单位。`,
          `后界距前端占全轴的 ${front - threshold} ÷ ${front - back} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C16-U03/q2": {
    title: "按上下限筛选表达位置",
    make(r) {
      const gap = int(r, 5, 13);
      const first = int(r, 80, 99);
      const signals = seq(6).map((i) => first - gap * i);
      const upper = signals[int(r, 0, 2)];
      const lower = signals[int(r, 3, 5)];
      const hits = signals.filter((x) => x >= lower && x < upper);
      const answer = hits.length;
      return {
        guide: [
          decide(
            "图中两处读数分别等于上下限，哪一处应保留表达标记？",
            [`读数为 ${upper} 单位的位置`, `读数为 ${lower} 单位的位置`],
            1,
            [signals.indexOf(upper), signals.indexOf(lower)],
            "把两个边界值分别代入，分清“至少”和“严格低于”。",
            `条件是 ${lower} ≤ 读数 < ${upper}。读数等于 ${lower} 时符合条件，等于 ${upper} 时不符合。`,
          ),
        ],
        proof: graph.table(
          "逐点核对下限与上限",
          ["读数", "≥ " + lower, "< " + upper, "表达"],
          signals.map((v, i) => [
            "位置 " + (i + 1),
            [v, v >= lower ? "是" : "否", v < upper ? "是" : "否", hits.includes(v) ? "是*" : "否"],
          ]),
        ),
        pitfalls: [
          [answer + 1, "检查恰好等于上限的位置能否计入。"],
          [answer - 1, "检查等于下限的位置是否也符合条件。"],
        ],
        prompt: `轴线图上从前往后六处的信号读数依次为 ${signals.join("、")} 单位。只有读数至少为 ${lower} 单位且严格低于 ${upper} 单位的位置才显示表达标记。图上应有几个位置带标记？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: bars(
          "从前到后的信号",
          "单位",
          signals.map((v, i) => [`位置${i + 1}`, v]),
        ),
        hint: "把两个端点分别代入条件，注意等于上限时怎样判断。",
        steps: [
          `下限允许取等号，读数为 ${lower} 的位置保留，比它小的都排除。`,
          `上限不允许取等号，读数为 ${upper} 的位置和更高的读数都排除。`,
          `同时满足 ${lower} ≤ 读数 < ${upper} 的有 ${hits.join("、")}，共 ${answer} 个位置。`,
        ],
      };
    },
  },
  "C16-U04/q1": {
    title: "数出交替出现的条纹",
    make(r) {
      const total = int(r, 11, 36);
      const first = int(r, 1, 2);
      const jumps = Math.floor((total - first) / 2);
      const answer = jumps + 1;
      return {
        guide: [
          amount(
            "从首条表达带出发，每次向右走两个单元，最多能走几次？",
            jumps,
            "次",
            [0, 1, 2],
            "先算起点之后还能前进多少个单元，只数完整的间隔。",
            `还可前进 ${total} − ${first} ＝ ${total - first} 个单元。${total - first} ÷ 2 取整数部分，得到 ${jumps} 个完整间隔。`,
          ),
        ],
        proof: graph.path(
          "从相邻间隔数还原带数",
          [
            ["可前进", total - first + " 个单元"],
            ["完整间隔", jumps + " 个"],
            ["末条编号", first + 2 * jumps],
            ["含首条", answer + " 条"],
          ],
          [3],
        ),
        pitfalls: [[jumps, "检查数的是相邻间隔还是表达带，首条是否已计入？"]],
        prompt: `体节图纸上有 ${total} 个等距单元，自左端一号起顺序编号。第一条表达带在第 ${first} 单元，此后每隔一个单元出现一条，即相邻两条带的编号相差 2，直到纸条末端。共能标出几条表达带？填整数。`,
        unit: "条",
        answer,
        tolerance: 0,
        figure: pairs("纸条标记", [
          ["全长", `${total} 个单元`],
          ["首条位置", `第 ${first} 单元`],
          ["间距", "2 个单元"],
        ]),
        hint: "从第一条带起，每次前进两个单元。最后要把起点本身算进去。",
        steps: [
          `前三条带在第 ${first}、${first + 2}、${first + 4} 单元。`,
          `起点后还剩 ${total} − ${first} ＝ ${total - first} 个单元，能完整前进 ⌊${total - first} ÷ 2⌋ ＝ ${jumps} 次。`,
          `末条在第 ${first + 2 * jumps} 单元，连同首条共有 ${jumps} + 1 ＝ ${answer} 条。`,
        ],
      };
    },
  },
  "C16-U05/q0": {
    title: "由编码区长度推算氨基酸数",
    make(r) {
      const left = 3 * int(r, 6, 11);
      const right = 3 * int(r, 23, 35);
      const total = left + right;
      const answer = total / 3;
      return {
        guide: [
          amount(
            "只看左块，编码链上能读出几个完整的三联密码子？",
            left / 3,
            "个",
            [0],
            "每个碱基对在编码链上只占一个位置，按三个位置一组来数。",
            `左块的 ${left} 个碱基对在编码链上对应 ${left} 个碱基，可读出 ${left} ÷ 3 ＝ ${left / 3} 个密码子。`,
          ),
        ],
        proof: graph.parts(
          "两块分别对应的氨基酸",
          "个",
          [
            ["左块", left / 3],
            ["右块", right / 3],
          ],
          [0, 1],
        ),
        pitfalls: [[answer * 2, "检查是否把互补两条链都当成了编码长度。"]],
        prompt: `同源框示意图中，一段连续编码区被分成相邻且不重叠的两块，分别长 ${left} 和 ${right} 个碱基对。整段由完整的三联密码子组成，不含内含子和终止密码子。图中这段共对应多少个氨基酸？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: parts("图中编码区", "碱基对", [
          ["左块", left],
          ["右块", right],
        ]),
        hint: "按一条链的长度计数。每三个编码碱基对应一个氨基酸。",
        steps: [
          `两块合计 ${left} + ${right} ＝ ${total} 个碱基对。`,
          `每对在编码链上只占一个位置，共读 ${total} 个碱基。`,
          `没有终止密码子，故对应 ${total} ÷ 3 ＝ ${answer} 个氨基酸。`,
        ],
      };
    },
  },
  "C16-U06/q1": {
    title: "按花轮组合统计花瓣轮数",
    make(r) {
      const full = int(r, 3, 15);
      const noC = int(r, 2, 12);
      const normal = floralWhorls("完整").filter((w) => w.organ === "花瓣").length;
      const changed = floralWhorls("缺 C").filter((w) => w.organ === "花瓣").length;
      const answer = full * normal + noC * changed;
      return {
        guide: [
          amount(
            "展板上所有缺 C 型的花合计有几轮花瓣？",
            noC * changed,
            "轮",
            [1],
            "在缺 C 型的四轮中逐轮比较 A 和 B，只数二者重叠的轮。",
            `缺 C 型的 A 覆盖四轮，和 B 在第二、三轮重叠。每朵有 ${changed} 轮花瓣，共 ${noC} × ${changed} ＝ ${noC * changed} 轮。`,
          ),
        ],
        proof: graph.table(
          "按花型累计花瓣轮数",
          ["朵数", "每朵花瓣轮数", "合计（轮）"],
          [
            ["完整型", [full, normal, full * normal + "*"]],
            ["缺 C 型", [noC, changed, noC * changed + "*"]],
          ],
        ),
        pitfalls: [[full + noC, "检查缺 C 型中 A 与 B 是否仍只在第二轮重叠。"]],
        prompt: `花器官模型展板上有 ${full} 朵完整型和 ${noC} 朵缺 C 型。只看每朵由外到内的前四轮。完整型的 A 在第一、二轮，C 在第三、四轮。缺 C 型的 A 覆盖四轮。两型的 B 都只在第二、三轮。按经典 ABC 模型，A 与 B 共同出现的轮呈花瓣身份。展板共有多少轮花瓣？填整数。`,
        unit: "轮",
        answer,
        tolerance: 0,
        figure: parts("展板上的模型花", "朵", [
          ["完整型", full],
          ["缺 C 型", noC],
        ]),
        hint: "先分别找出每种花中 A 和 B 覆盖范围的交集，再按朵数累计。",
        steps: [
          `完整型只有第二轮同时有 A 和 B，合计 ${full} × ${normal} ＝ ${full * normal} 轮。`,
          `缺 C 型的第二、三轮都有 A 和 B，合计 ${noC} × ${changed} ＝ ${noC * changed} 轮。`,
          `展板上共有 ${full * normal} + ${noC * changed} ＝ ${answer} 轮花瓣。`,
        ],
      };
    },
  },
  "C16-U07/q1": {
    title: "合计初级与次级前体",
    make(r) {
      const page1 = int(r, 5, 18);
      const page2 = int(r, 6, 20);
      const count = page1 + page2;
      const per = vulvaPattern(6, true).filter((v) => v.identity === "初级" || v.identity === "次级").length;
      const answer = count * per;
      return {
        guide: [
          amount(
            "只数初级前体两侧的次级前体，两页合起来有多少个？",
            2 * count,
            "个",
            [0, 1],
            "先看一个个体，数清初级前体左右各有几个紧邻的前体。",
            `每个个体左右各有 1 个次级前体，两页共 (${page1} + ${page2}) × 2 ＝ ${2 * count} 个次级前体。`,
          ),
        ],
        proof: graph.table(
          "按页汇总目标前体",
          ["初级", "次级", "合计（个）"],
          [
            ["第一页", [page1, 2 * page1, 3 * page1 + "*"]],
            ["第二页", [page2, 2 * page2, 3 * page2 + "*"]],
            ["两页", [count, 2 * count, answer + "*"]],
          ],
        ),
        pitfalls: [[count, "检查是否把左右相邻的次级前体也计入了。"]],
        prompt: `线虫发育图册的两页分别画了 ${page1} 个和 ${page2} 个不同个体。每个个体有六个外阴前体，其中一个为初级，它左右紧邻的各一个为次级，其余为三级。两页的初级和次级前体合起来有多少个？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: parts("图册中的个体", "个", [
          ["第一页", page1],
          ["第二页", page2],
        ]),
        hint: "同一个体中，中心前体和左右两个邻居各算一次。",
        steps: [
          `每个个体有 1 个初级、2 个次级，合计 1 + 2 ＝ ${per} 个目标前体。`,
          `两页共画了 ${page1} + ${page2} ＝ ${count} 个个体。`,
          `初级与次级前体共有 ${count} × ${per} ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C16-U08/q1": {
    title: "比较两组小眼样结构出现率",
    make(r) {
      const a = int(r, 23, 38);
      const b = int(r, 6, 22);
      const rateA = (100 * a) / 40;
      const rateB = (100 * b) / 50;
      const answer = round(rateA - rateB);
      return {
        guide: [
          amount(
            "甲组前体中，小眼样结构的出现率是多少？",
            rateA,
            "%",
            [0, 1],
            "只看甲组，用出现小眼样结构的前体数除以本组前体总数。",
            `甲组 40 个前体中有 ${a} 个出现小眼样结构，出现率为 ${a} ÷ 40 × 100% ＝ ${rateA}%。`,
            percentDigits(rateA),
          ),
        ],
        proof: graph.table(
          "先按各组分母求出现率",
          ["出现", "组内总数", "出现率"],
          [
            ["甲", [a, 40, rateA + "%*"]],
            ["乙", [b, 50, rateB + "%*"]],
          ],
        ),
        pitfalls: [[round((100 * (rateA - rateB)) / rateB), "检查题目要百分点差还是相对乙组的增长率。"]],
        prompt: `两张眼发育示意图的早期信号相同。甲组 40 个前体中有 ${a} 个出现小眼样结构，乙组 50 个中有 ${b} 个出现。甲组出现率比乙组高多少个百分点？${pointsInput}`,
        unit: "个百分点",
        answer,
        tolerance: tol(),
        figure: bars("前体与出现记录", "个", [
          ["甲总数", 40],
          ["甲出现", a],
          ["乙总数", 50],
          ["乙出现", b],
        ]),
        hint: "两组总数不同。先分别算出百分率，再求差。",
        steps: [
          `甲组出现率为 ${a} ÷ 40 × 100% ＝ ${rateA}%。`,
          `乙组出现率为 ${b} ÷ 50 × 100% ＝ ${rateB}%。`,
          `甲组比乙组高 ${rateA} − ${rateB} ＝ ${answer.toFixed(2)} 个百分点。`,
        ],
      };
    },
  },

  "C17-U01/q0": {
    title: "从基因型卡片统计等位基因频率",
    make(r) {
      const AA = int(r, 9, 27);
      const Aa = int(r, 24, 49);
      const aa = int(r, 31, 56);
      const copies = 2 * (AA + Aa + aa);
      const target = Aa + 2 * aa;
      const answer = round((100 * target) / copies);
      return {
        guide: [
          amount(
            "全盒卡片一共代表多少份小写 a 的拷贝？",
            target,
            "份",
            [1, 2],
            "逐张看 Aa 和 aa 各有几个小写 a，分清拷贝数和个体数。",
            `Aa 每张有 1 份 a，aa 每张有 2 份，AA 没有。合计 ${Aa} + 2 × ${aa} ＝ ${target} 份。`,
          ),
        ],
        proof: graph.parts(
          "全盒 " + copies + " 份等位基因拷贝",
          "份",
          [
            ["Aa 中的 a", Aa],
            ["aa 中的 a", 2 * aa],
            ["全部 A", copies - target],
          ],
          [0, 1],
        ),
        pitfalls: [[round((100 * (Aa + aa)) / (AA + Aa + aa)), "检查所数的是带 a 的个体还是 a 的拷贝。"]],
        prompt: `一盒卡片每张代表一个二倍体个体，常染色体上的同一位点只有 A 和 a。清点得到 AA ${AA} 张、Aa ${Aa} 张、aa ${aa} 张。这盒卡片代表的样本中，a 的频率是多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: parts("基因型卡片", "张", [
          ["AA", AA],
          ["Aa", Aa],
          ["aa", aa],
        ]),
        hint: "先算每类卡片带来多少份小写 a，再数全盒的等位基因拷贝。",
        steps: [
          `每张卡代表两份拷贝，共有 2 × (${AA} + ${Aa} + ${aa}) ＝ ${copies} 份。`,
          `AA 没有 a，Aa 有一份，aa 有两份，故 a 共 ${Aa} + 2 × ${aa} ＝ ${target} 份。`,
          `样本中 a 的频率为 ${target} ÷ ${copies} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U01/q2": {
    title: "计算外来份额带来的频率降幅",
    make(r) {
      const local = int(r, 61, 85);
      const away = int(r, 15, 36);
      const share = int(r, 7, 29);
      const mixed = 100 * mixFrequency(local / 100, away / 100, share / 100);
      const answer = round(local - mixed);
      return {
        guide: [
          amount(
            "合并后的配子库中，带 B 的配子占百分之几？",
            round(mixed),
            "%",
            [0, 1, 2],
            "用各地配子在合并后所占的份额作权重，将两地带 B 的贡献相加。",
            `本地占 100% − ${share}% ＝ ${100 - share}%，合并后 B 的频率为 ${100 - share}% × ${local}% + ${share}% × ${away}% ＝ ${fmt(mixed)}%。`,
            percentDigits(round(mixed)),
          ),
        ],
        proof: graph.path(
          "两地频率差按外来份额折算",
          [
            ["两地相差", local - away + " 个百分点"],
            ["外来份额", share + "%"],
            ["降幅", answer.toFixed(2) + " 个百分点"],
          ],
          [2],
        ),
        pitfalls: [[round(mixed), "检查合并后的频率是否还要与本地原频率相减。"]],
        prompt: `黑板上的配子库模型中，本地配子有 ${local}% 带 B，外来配子有 ${away}% 带 B。合并后外来配子占 ${share}%，其余来自本地。只考虑这次混合，B 的频率比原本地频率下降多少个百分点？${pointsInput}`,
        unit: "个百分点",
        answer,
        tolerance: tol(),
        figure: bars("两地频率与外来占比", "%", [
          ["本地 B", local],
          ["外地 B", away],
          ["外来占比", share],
        ]),
        hint: "先按来源份额求合并频率。题目问的是本地原频率减去合并频率。",
        steps: [
          `本地配子占合并配子库的 100% − ${share}% ＝ ${100 - share}%。`,
          `合并后 B 的频率为 ${100 - share}% × ${local}% + ${share}% × ${away}% ＝ ${fmt(mixed)}%。`,
          `与原本地频率相比，下降了 ${local} − ${fmt(mixed)} ＝ ${answer.toFixed(2)} 个百分点。`,
        ],
      };
    },
  },
  "C17-U02/q0": {
    title: "估算随机结合后的杂合子数",
    make(r) {
      const p = 5 * int(r, 2, 17);
      const q = 100 - p;
      const total = 200 * int(r, 2, 12);
      const frequency = proportions(p / 100)[1];
      const answer = Math.round(total * frequency);
      return {
        guide: [
          amount(
            "只算雌配子袋抽到 A、雄配子袋抽到 a 这一种组合，概率是多少？",
            (p * q) / 100,
            "%",
            [0],
            "先求雄配子袋中 a 所占的比例，再用两袋独立抽签的规则。",
            `雄配子袋中 a 占 100% − ${p}% ＝ ${q}%。这个组合的概率是 ${p}% × ${q}% ＝ ${(p * q) / 100}%。`,
            percentDigits((p * q) / 100),
          ),
        ],
        proof: graph.parts(
          "杂合配对的两种来源顺序",
          "对",
          [
            ["先 A 后 a", answer / 2],
            ["先 a 后 A", answer / 2],
          ],
          [0, 1],
        ),
        pitfalls: [[answer / 2, "检查是否只计了一种抽签顺序。"]],
        prompt: `课堂抽签模型用两袋签分别代表雌雄配子。一个常染色体位点只有 A 和 a，两袋中 A 都占 ${p}%。每次从两袋各独立抽一签配成一对，放回后继续。共配成 ${total} 对，预计有多少对是 Aa？填整数。`,
        unit: "对",
        answer,
        tolerance: 0,
        figure: pairs("配对记录", [
          ["每袋 A", `${p}%`],
          ["配对总数", `${total} 对`],
        ]),
        hint: "两袋中任一袋都能提供 A。把两种互斥的配对顺序都计入。",
        steps: [
          `每袋中 a 占 100% − ${p}% ＝ ${q}%。`,
          `两种顺序的概率相加，Aa 占 2 × ${p}% × ${q}% ＝ ${fmt(100 * frequency)}%。`,
          `预计有 ${total} × ${fmt(100 * frequency)}% ＝ ${answer} 对 Aa。`,
        ],
      };
    },
  },
  "C17-U02/q1": {
    title: "由花色推算紫花中的杂合比例",
    make(r) {
      const k = int(r, 3, 16);
      const size = 400 * int(r, 2, 7);
      const white = (size * k * k) / 400;
      const purple = size - white;
      const q = Math.sqrt(white / size);
      const hetero = Math.round(size * proportions(1 - q)[1]);
      const answer = round((100 * hetero) / purple);
      return {
        guide: [
          amount(
            "在整个花群中，等位基因 a 的频率是多少？",
            Math.round(100 * q),
            "%",
            [0, 1],
            "平衡时，白花占全部花的比例对应 a 频率的平方。",
            `白花全是 aa，所以 a 的频率为 √[${white} ÷ (${purple} + ${white})] ＝ ${fmt(q)} ＝ ${Math.round(100 * q)}%。`,
          ),
          amount(
            "按全群体的平衡比例，图中有多少朵 Aa 紫花？",
            hetero,
            "朵",
            [0, 1],
            "用全体花的朵数乘以杂合子频率。两种配子来源顺序都能形成 Aa。",
            `A 的频率为 1 − ${fmt(q)} ＝ ${fmt(1 - q)}。全图有 ${size} × 2 × ${fmt(1 - q)} × ${fmt(q)} ＝ ${hetero} 朵 Aa 花，它们都是紫花。`,
          ),
        ],
        proof: graph.parts(
          "仅在 " + purple + " 朵紫花中分组",
          "朵",
          [
            ["Aa", hetero],
            ["AA", purple - hetero],
          ],
          [0],
        ),
        pitfalls: [[round((100 * hetero) / size), "检查分母是否还包含白花。"]],
        prompt: `一幅理想花群图有紫花 ${purple} 朵、白花 ${white} 朵，每朵代表一株。花色只由一个处于哈迪–温伯格平衡的常染色体位点决定。AA 和 Aa 为紫花，aa 为白花，图中比例恰等于理论比例。只看紫花，其中 Aa 占多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: parts("图中花色", "朵", [
          ["紫花", purple],
          ["白花", white],
        ]),
        hint: "先用全部花中白花的比例开平方，再把杂合子数与紫花数相比。",
        steps: [
          `图中共 ${purple} + ${white} ＝ ${size} 朵，白花比例等于 a 频率的平方。`,
          `a 频率为 √(${white}/${size}) ＝ ${fmt(q)}，A 频率为 1 − ${fmt(q)} ＝ ${fmt(1 - q)}。`,
          `Aa 对应 ${size} × 2 × ${fmt(1 - q)} × ${fmt(q)} ＝ ${hetero} 朵，全部在紫花中。`,
          `紫花中的杂合比例为 ${hetero} ÷ ${purple} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U03/q0": {
    title: "推算下一代雌性中 aa 的比例",
    make(r) {
      const f = int(r, 18, 47);
      const m = int(r, 53, 85);
      const answer = round((f * m) / 100);
      return {
        guide: [
          decide(
            "求下一代雌性中 aa 的比例，怎样合并双亲的两个频率？",
            [`将 ${f}% 和 ${m}% 相乘`, `取 ${f}% 和 ${m}% 的平均值`],
            0,
            [0, 1],
            "区分随机抽一条 X 带 a 和同一个体的两条 X 都带 a。",
            `女儿从母方和父方各得一条 X，带 a 的概率分别为 ${f}% 和 ${m}%。随机交配下，两条都带 a 要用乘法，平均值只描述单条 X。`,
          ),
        ],
        proof: graph.path(
          "女儿两条 X 同时带 a",
          [
            ["母方概率", f + "%"],
            ["父方概率", m + "%"],
            ["独立相乘", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[(f + m) / 2, "检查两组频率的平均值描述的是单条 X 还是两条同时带 a。"]],
        prompt: `课堂遗传图采用雌性 XX、雄性 XY 模型。某位点只在 X 上，亲代雌性和雄性的 X 中分别有 ${f}% 和 ${m}% 带 a。假定随机交配、传递无偏且没有其他进化作用。下一代雌性中 aa 占多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("亲代 X 上的 a 频率", "%", [
          ["雌性", f],
          ["雄性", m],
        ]),
        hint: "下一代雌性的两条 X 来源不同，分别考虑各自带 a 的概率。",
        steps: [
          `下一代雌性从母方获得一条 X，它带 a 的概率为 ${f}%。`,
          `父方也提供一条 X，它带 a 的概率为 ${m}%。`,
          `两条来源独立，雌性中 aa 占 ${f}% × ${m}% ＝ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U03/q1": {
    title: "追踪两性间的 X 连锁频率差",
    make(r) {
      const low = int(r, 8, 27);
      const gap = 4 * int(r, 5, 16);
      const [f, m] = r() < 0.5 ? [low, low + gap] : [low + gap, low];
      const n = int(r, 2, 4);
      const { female, male } = xPath(f / 100, m / 100, n);
      const answer = round(100 * Math.abs(female[n] - male[n]));
      return {
        guide: [
          amount(
            "起始群体繁殖一代后，雌雄两组 X 上 a 的频率相差多少个百分点？",
            gap / 2,
            "个百分点",
            [0, 1],
            "第一代雌性的 X 来自双亲，雄性的 X 全来自母方。求差时取绝对值。",
            `第一代雌性频率为 (${f}% + ${m}%) ÷ 2 ＝ ${(f + m) / 2}%，雄性为 ${f}%。两者相差 |${(f + m) / 2} − ${f}| ＝ ${gap / 2} 个百分点。`,
          ),
        ],
        proof: graph.table(
          "两性频率差逐代减半",
          ["雌减雄（百分点）", "绝对差（百分点）"],
          seq(n + 1).map((i) => [
            "第 " + i + " 代",
            [(f - m) / (-2) ** i, gap / 2 ** i + (i === n ? "*" : "")],
          ]),
        ),
        pitfalls: [[gap / 2 ** (n - 1), "检查从起始代算起是否少减半了一次。"]],
        prompt: `课堂曲线图记录一个只在 X 上的位点。雌性 XX、雄性 XY，起始雌性和雄性的 X 中分别有 ${f}% 和 ${m}% 带 a。假定群体无限大、随机交配、传递无偏，无其他进化作用。再过 ${n} 代，两性 X 上 a 的频率相差多少个百分点？${pointsInput}`,
        unit: "个百分点",
        answer,
        tolerance: tol(),
        figure: pairs("曲线起点与跨度", [
          ["起始雌性", `${f}%`],
          ["起始雄性", `${m}%`],
          ["跨度", `${n} 代`],
        ]),
        hint: "每代雄性的 X 都来自母方，雌性的 X 各有一半来自父母双方。比较两条曲线的距离。",
        steps: [
          `起始差的绝对值为 |${f} − ${m}| ＝ ${gap} 个百分点。`,
          `下一代雌性频率为 (${f}% + ${m}%) ÷ 2 ＝ ${(f + m) / 2}%，雄性为 ${f}%，相差 ${gap / 2} 个百分点。`,
          `每代有符号的差都反向并减半，故 ${n} 代后相差 ${gap} ÷ 2^${n} ＝ ${answer.toFixed(2)} 个百分点。`,
        ],
      };
    },
  },
  "C17-U04/q0": {
    title: "求两岛同时丢失 A 的概率",
    make(r) {
      const a = int(r, 2, 4);
      const b = int(r, 5, 7);
      const p = int(r, 6, 27);
      const copies = 2 * (a + b);
      const answer = round(100 * ((100 - p) / 100) ** copies);
      return {
        guide: [
          amount(
            "两岛都没抽到 A，需要多少份独立抽取的拷贝全部避开 A？",
            copies,
            "份",
            [0, 1],
            "按二倍体棋子的拷贝数确定独立抽取的次数。",
            `甲岛抽 ${a} × 2 ＝ ${2 * a} 份，乙岛抽 ${b} × 2 ＝ ${2 * b} 份，共 ${2 * a} + ${2 * b} ＝ ${copies} 份。`,
          ),
          amount(
            "只看一次抽取，这份拷贝不带 A 的概率是多少？",
            100 - p,
            "%",
            [2],
            "单次抽取中，带 A 与不带 A 是互补事件。",
            `单次避开 A 的概率为 100% − ${p}% ＝ ${100 - p}%。每次抽取都要满足这个条件。`,
          ),
        ],
        proof: graph.path(
          "两岛全落空的独立次数",
          [
            ["甲岛", 2 * a + " 份"],
            ["乙岛", 2 * b + " 份"],
            ["共同落空", 100 - p + "% 的 " + copies + " 次方"],
            ["概率", "≈ " + answer.toFixed(2) + "%"],
          ],
          [3],
        ),
        pitfalls: [[round(100 * ((100 - p) / 100) ** (a + b)), "检查每个二倍体对应几份独立抽取的拷贝。"]],
        prompt: `漂变棋盘上，甲岛有 ${a} 个二倍体棋子，乙岛有 ${b} 个。每个棋子的同一常染色体位点有两份拷贝，全部拷贝都从同一来源独立抽取，抽到中性等位基因 A 的概率是 ${p}%。两岛都没有抽到 A 的概率是多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: pairs("两岛与共同来源", [
          ["甲岛", `${a} 个`],
          ["乙岛", `${b} 个`],
          ["来源 A", `${p}%`],
        ]),
        hint: "把两岛需要的拷贝数加起来。每一份都要避开 A。",
        steps: [
          `两岛一共独立抽取 2 × (${a} + ${b}) ＝ ${copies} 份拷贝。`,
          `每份不带 A 的概率为 100% − ${p}% ＝ ${100 - p}%。`,
          `两岛同时没有 A 的概率为 (${100 - p}%)^${copies} ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U04/q2": {
    title: "比较两个群体的单代漂变方差",
    make(r) {
      const small = int(r, 9, 15);
      const large = int(r, 47, 98);
      const answer = round(large / small);
      return {
        guide: [
          decide(
            "起始频率相同，抽取的拷贝数怎样影响下一代频率的方差？",
            ["方差与拷贝数成正比", "方差与拷贝数成反比"],
            1,
            [0, 1],
            "先区分抽到某种拷贝的份数和它占全部拷贝的比例。",
            `设起始频率为 p。带该等位基因的拷贝记作 1，其余记作 0。频率是这些数的平均值，独立抽取时方差为 p(1 − p) 除以拷贝数。两组分母分别为 2 × ${small} ＝ ${2 * small} 和 2 × ${large} ＝ ${2 * large}。`,
          ),
        ],
        proof: graph.path(
          "约去共同的频率因子",
          [
            ["小群体分母", 2 * small + " 份"],
            ["大群体分母", 2 * large + " 份"],
            ["小方差除以大方差", "≈ " + answer.toFixed(2) + " 倍"],
          ],
          [2],
        ),
        pitfalls: [[round(small / large), "检查拷贝数在方差公式的分子还是分母，倍数方向是否一致。"]],
        prompt: `课堂模拟中的两个二倍体群体，下一代分别有 ${small} 个和 ${large} 个个体。某中性等位基因的起始频率相同，既未丢失也未固定，下一代每份常染色体拷贝独立抽取。小群体下一代该频率的方差是大群体的多少倍？保留两位小数。`,
        unit: "倍",
        answer,
        tolerance: tol(),
        figure: bars("下一代个体数", "个", [
          ["小群体", small],
          ["大群体", large],
        ]),
        hint: "比较的是方差。两个群体的起始频率因子相同，可以约去。",
        steps: [
          `设起始频率为 p，独立抽样下频率方差等于 p(1 − p) 除以拷贝数。小群体有 2 × ${small} ＝ ${2 * small} 份拷贝。`,
          `大群体有 2 × ${large} ＝ ${2 * large} 份拷贝，两个方差的分子相同且非零。`,
          `小群体方差除以大群体方差，得到 ${2 * large} ÷ ${2 * small} ≈ ${answer.toFixed(2)} 倍。`,
        ],
      };
    },
  },
  "C17-U05/q0": {
    title: "求隐性纯合子零贡献时的频率降幅",
    make(r) {
      const initial = int(r, 16, 68);
      const q = initial / 100;
      const next = nextFrequency(q, [1, 1, 0])!;
      const answer = round(initial - 100 * next.q);
      const hetPercent = (2 * initial * (100 - initial)) / 100;
      return {
        guide: [
          amount(
            "选择前，能向配子库作出贡献的个体占群体的百分之几？",
            round(100 * next.avg),
            "%",
            [0, 1, 2, 3],
            "先找出适合度为零的基因型，再用随机结合比例求出它所占的份额。",
            `只有 aa 没有贡献，AA 和 Aa 都有贡献。两者合计占 100% − ${initial}% × ${initial}% ＝ ${fmt(100 * next.avg)}%。`,
            percentDigits(round(100 * next.avg)),
          ),
          amount(
            "仍以选择前的全群体为分母，Aa 个体占百分之几？",
            hetPercent,
            "%",
            [0, 2],
            "只有杂合子还能传下 a。用选择前 A 和 a 的频率计算两种配对顺序。",
            `A 的频率为 ${100 - initial}%，Aa 占 2 × ${100 - initial}% × ${initial}% ＝ ${hetPercent}%。这些个体传出的拷贝中有一半是 a。`,
            percentDigits(hetPercent),
          ),
        ],
        proof: graph.path(
          "从重新加权到频率降幅",
          [
            ["原频率", initial + "%"],
            ["新频率", initial + "/" + (100 + initial)],
            ["降幅", "≈ " + answer.toFixed(2) + " 个百分点"],
          ],
          [2],
        ),
        pitfalls: [[round(100 * next.q), "检查选择后的频率和频率下降的百分点数是否需要区分。"]],
        prompt: `纸面模型中，常染色体位点只有 A 和 a，选择前各型符合随机结合比例，a 占 ${initial}%。AA、Aa、aa 的相对适合度依次为 1、1、0。假定两性选择相同、正常分离且无其他作用。下一代配子库中 a 的频率比选择前下降多少个百分点？${pointsInput}`,
        unit: "个百分点",
        answer,
        tolerance: tol(),
        figure: pairs("初始频率和相对适合度", [
          ["初始 a", `${initial}%`],
          ["AA", 1],
          ["Aa", 1],
          ["aa", 0],
        ]),
        hint: "aa 没有贡献，但 Aa 仍会传下 a。先求加权后的频率，再算降幅。",
        steps: [
          `记初始 a 频率为 q ＝ ${q}。扣除 aa 后，总贡献为 1 − ${q}² ＝ ${fmt(next.avg, 4)}。`,
          `只有 Aa 贡献 a，且只占其贡献的一半，即 2 × ${fmt(1 - q)} × ${q} ÷ 2 ＝ ${fmt(q * (1 - q), 4)}。`,
          `新频率为 q(1 − q)/(1 − q²) ＝ q/(1 + q) ＝ ${initial}/${100 + initial}。`,
          `降幅为 ${initial} − 100 × ${initial}/${100 + initial} ≈ ${answer.toFixed(2)} 个百分点。`,
        ],
      };
    },
  },
  "C17-U05/q1": {
    title: "求杂合优势下的平衡频率",
    make(r) {
      const s = int(r, 8, 31);
      const t = int(r, 34, 62);
      const answer = round((100 * s) / (s + t));
      return {
        guide: [
          amount(
            "以杂合子为参照，AA 的相对适合度少了几分？",
            s,
            "分",
            [0, 1],
            "量两根柱子顶端的高度差，别把 AA 的柱高当成损失。",
            `AA 的损失为 100 − ${100 - s} ＝ ${s} 分。只有 A 与 A 配对才会出现这项损失。`,
          ),
          decide(
            "设 a 的频率为 q。平衡时，两种等位基因的平均损失应满足哪个等式？",
            [`${s}(1 − q) ＝ ${t}q`, `${s}q ＝ ${t}(1 − q)`],
            0,
            [0, 1, 2],
            "对每种等位基因，先看它和哪一种配对时才会损失分数。",
            `AA 少 ${s} 分，aa 少 100 − ${100 - t} ＝ ${t} 分。A 遇到 A 的概率为 1 − q，a 遇到 a 的概率为 q，所以平均损失分别为 ${s}(1 − q) 和 ${t}q。`,
          ),
        ],
        proof: graph.parts(
          "平衡频率的分母为两项损失之和",
          "分",
          [
            ["AA 相对损失", s],
            ["aa 相对损失", t],
          ],
          [0],
        ),
        pitfalls: [[round((100 * t) / (s + t)), "检查求的是 a 还是 A，平衡式移项后分子对应哪种纯合型的损失？"]],
        prompt: `黑板上的相对适合度表中，AA、Aa、aa 分别为 ${100 - s}、100、${100 - t} 分。这个常染色体位点只有 A 和 a。假设无限大群体随机交配、两性选择相同、正常分离且无其他进化作用。两种等位基因共存的平衡点上，a 的频率是多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: bars("相对适合度", "分", [
          ["AA", 100 - s],
          ["Aa", 100],
          ["aa", 100 - t],
        ]),
        hint: "用杂合子的分数分别减去两个纯合子的分数。平衡时两种等位基因的平均适合度相同。",
        steps: [
          `相对 Aa，AA 少 100 − ${100 - s} ＝ ${s} 分，aa 少 100 − ${100 - t} ＝ ${t} 分。`,
          `记 a 的频率为 q。A 遇到 A 才少分，平均少 ${s}(1 − q) 分。a 遇到 a 才少分，平均少 ${t}q 分。`,
          `令 ${s}(1 − q) ＝ ${t}q，得到 (${s} + ${t})q ＝ ${s}。`,
          `所以 a 的平衡频率为 ${s} ÷ ${s + t} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U06/q0": {
    title: "数出指定一代的祖先位置",
    make(r) {
      const charts = int(r, 3, 9);
      const n = int(r, 3, 7);
      const per = 2 ** n;
      const answer = charts * per;
      return {
        guide: [
          amount(
            `只看一张家谱，向上第 ${n} 代要留多少个祖先位置？`,
            per,
            "个",
            [1],
            "从起点向上，每个位置引出两个亲代位置。只数指定的那一层。",
            `双亲是第一代。从起点翻倍 ${n} 次，一张图的这一层有 2^${n} ＝ ${per} 个位置。`,
          ),
        ],
        proof: graph.path(
          "只合计指定世代的位置",
          [
            ["每图上一层", per / 2 + " 个"],
            ["每图指定层", per + " 个"],
            ["全部图合计", answer + " 个"],
          ],
          [2],
        ),
        pitfalls: [[charts * (2 * per - 2), "检查是否把指定层之前的祖先位置也累计了。"]],
        prompt: `展板上有 ${charts} 张完整家谱，每张从一个个体开始，每代都画出双亲，祖先没有重复。双亲算向上第一代。只数向上第 ${n} 代，所有家谱合计要留多少个祖先位置？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: pairs("家谱展板", [
          ["家谱数", `${charts} 张`],
          ["指定层", `向上第 ${n} 代`],
        ]),
        hint: "每向上一代，位置数都翻倍。只数指定的那一层。",
        steps: [
          `每张图的第一代有 2 个位置，第二代有 2 × 2 ＝ 4 个。`,
          `从起点连续翻倍 ${n} 次，每张图该层有 2^${n} ＝ ${per} 个位置。`,
          `合计需留 ${charts} × ${per} ＝ ${answer} 个祖先位置。`,
        ],
      };
    },
  },
  "C17-U06/q2": {
    title: "区分家谱祖先与位点来源",
    make(r) {
      const n = int(r, 3, 12);
      const total = 2 ** n;
      const answer = total - 2;
      return {
        guide: [
          amount(
            `先不追踪位点，向上第 ${n} 代共有多少个不同的家谱祖先？`,
            total,
            "个",
            [0],
            "每向上一代都沿双亲展开。题中祖先没有重复。",
            `从一个个体开始，每代祖先数翻倍，第 ${n} 代共有 2^${n} ＝ ${total} 个祖先。家谱上的每个位置都要计入。`,
          ),
        ],
        proof: graph.parts(
          "第 " + n + " 代的 " + total + " 个祖先位置",
          "个",
          [
            ["来源祖先上限", 2],
            ["至少未贡献", answer],
          ],
          [1],
        ),
        pitfalls: [[total, "检查指定层的全部祖先中是否还应扣除两份拷贝的来源。"]],
        prompt: `一张双亲家谱从一个二倍体个体开始，双亲记作向上第一代，各代祖先均不重复。只追溯当前一个常染色体位点的 2 份拷贝，每份在上一代只有一个来源，无复制异常。向上第 ${n} 代的祖先中，至少有多少个没有传下这两份拷贝中的任何一份？填整数。`,
        unit: "个",
        answer,
        tolerance: 0,
        figure: pairs("追溯范围", [
          ["指定层", `向上第 ${n} 代`],
          ["当前拷贝", "2 份"],
        ]),
        hint: "先数指定世代的所有祖先，再想两份拷贝最多能追到其中多少个不同的祖先。",
        steps: [
          `祖先没有重复，向上第 ${n} 代有 2^${n} ＝ ${total} 个不同祖先。`,
          `每份拷贝在该代只对应一个来源，两份分别沿父系和母系追溯，最多有 2 个来源祖先。`,
          `因此至少有 ${total} − 2 ＝ ${answer} 个祖先没有贡献这两份拷贝。此结论只针对该位点。`,
        ],
      };
    },
  },
  "C17-U07/q1": {
    title: "计算隔离各阶段的总通过率",
    make(r) {
      const pair = 10 * int(r, 4, 9);
      const survive = 5 * int(r, 7, 17);
      const fertile = 2 * int(r, 12, 41);
      const { all } = isolation(1, pair / 100, survive / 100, fertile / 100);
      const answer = round(100 * all);
      const adult = (pair * survive) / 100;
      return {
        guide: [
          amount(
            "先不区分是否可育，从一次相遇算起，得到成体的概率是多少？",
            adult,
            "%",
            [0, 1],
            "成体来自已经形成的合子，第二关的通过率只针对第一关的通过者。",
            `相遇后有 ${pair}% 形成合子，其中 ${survive}% 发育为成体。两关都通过的概率为 ${pair}% × ${survive}% ＝ ${adult}%。`,
            percentDigits(adult),
          ),
        ],
        proof: graph.path(
          "统一以相遇为分母",
          [
            ["形成合子", pair + "%"],
            ["长成成体", adult + "%"],
            ["可育成体", answer.toFixed(2) + "%"],
          ],
          [2],
        ),
        pitfalls: [[adult, "检查成体中是否还要筛出可育部分。"]],
        prompt: `生殖隔离示意图把每次相遇记作一次机会。其中 ${pair}% 形成合子，合子中 ${survive}% 发育为成体，成体中 ${fertile}% 可育。从一次相遇算起，最终得到可育成体的概率是多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: path("各阶段的条件通过率", [
          ["形成合子", `${pair}%`],
          ["成为成体", `${survive}%`],
          ["具有育性", `${fertile}%`],
        ]),
        hint: "每一关的分母是上一关通过的那一组。把各关的条件概率依次相乘。",
        steps: [
          `以所有相遇为起点，形成合子的占 ${pair}%。`,
          `到成体的比例为 ${pair}% × ${survive}% ＝ ${adult}%。`,
          `再乘成体中的可育比例，最终通过率为 ${adult}% × ${fertile}% ＝ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C17-U08/q0": {
    title: "用等长区段估算外来来源份额",
    make(r) {
      const local = int(r, 210, 480);
      const a = int(r, 7, 21);
      const b = int(r, 4, 17);
      const total = local + a + b;
      const answer = round((100 * (a + b)) / total);
      return {
        guide: [
          amount(
            "用等长纸条的条数表示长度，计算全图占比时分母应有多少条？",
            total,
            "条",
            [0, 1, 2],
            "纸条等长且互不重叠，检查分母是否也包括两支外来的纸条。",
            `全图包括本地和两支外来的纸条，各部分互不重叠，分母为 ${local} + ${a} + ${b} ＝ ${total} 条。`,
          ),
        ],
        proof: graph.parts(
          "全图 " + total + " 条纸条的来源",
          "条",
          [
            ["两支外来合计", a + b],
            ["本地", local],
          ],
          [0],
        ),
        pitfalls: [[round((100 * (a + b)) / local), "检查全图总长度是否包含外来部分。"]],
        prompt: `课堂上的基因组来源拼图用等长、互不重叠的纸条覆盖全图。每条只归入一个来源，模型判为本地支系的有 ${local} 条，外来甲支系 ${a} 条，外来乙支系 ${b} 条。按总长度估算，两支外来来源合计占全图多少？${percentInput}`,
        unit: "%",
        answer,
        tolerance: tol(),
        figure: parts("等长纸条的来源", "条", [
          ["本地", local],
          ["外来甲", a],
          ["外来乙", b],
        ]),
        hint: "纸条等长，可以直接用条数代替长度。分母要包括本地和两支外来来源。",
        steps: [
          `全图由 ${local} + ${a} + ${b} ＝ ${total} 条等长纸条组成。`,
          `两支外来来源没有重叠，合计 ${a} + ${b} ＝ ${a + b} 条。`,
          `因此外来来源的长度份额估计为 ${a + b} ÷ ${total} × 100% ≈ ${answer.toFixed(2)}%。`,
        ],
      };
    },
  },
};
