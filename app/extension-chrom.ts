import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { int, pick, pairs, parts, tol, type Variants } from "./variant-kit.ts";

const count = (answer: number, unit: string) => ({ answer, unit, tolerance: 0 });
const percentInput = "填百分号前的数，保留两位小数。";
const percent = (hits: number, total: number) => ({
  answer: Math.round((10000 * hits) / total) / 100,
  unit: "%",
  tolerance: tol(2),
});

export const chromExtras: Variants = {
  "C04-U02": {
    title: "从核 DNA 总量分辨分裂阶段",
    make(r) {
      const c = int(r, 2, 6),
        early = 2 * int(r, 2, 9),
        late = 4 * int(r, 2, 8),
        n = early + late,
        total = c * (2 * early + late);
      return {
        prompt: `一幅图混排了同一物种在正常减Ⅰ和减Ⅱ刚结束时的两类单核细胞，共 ${n} 个，核 DNA 合计 ${total} pg。该物种二倍体 G₁ 期每核 DNA 为 ${2 * c} pg，两轮分裂间不复制。图中有多少个细胞刚完成减Ⅰ、尚未进入减Ⅱ？填整数。`,
        figure: pairs("混合图的读数", [
          ["细胞", n + " 个"],
          ["核 DNA 总量", total + " pg"],
          ["G₁ 每核", 2 * c + " pg"],
        ]),
        ...count(early, "个"),
        guide: [
          amount(
            "按减Ⅱ刚结束时的每核 DNA 量计算，图中所有细胞合起来应有多少 pg？",
            n * c,
            "pg",
            [0, 2],
            "从 G₁ 期出发，核 DNA 先复制一次，再经过两轮均分。",
            `减Ⅱ刚结束时每核有 ${2 * c} × 2 ÷ 2 ÷ 2 = ${c} pg。按这个基准，${n} 个细胞合计 ${n} × ${c} = ${n * c} pg。`,
          ),
        ],
        proof: graph.table(
          "两阶段核 DNA 复核",
          ["细胞（个）", "每核 pg", "合计 pg"],
          [
            ["减Ⅰ后", [early + "*", 2 * c, early * 2 * c]],
            ["减Ⅱ后", [late, c, late * c]],
            ["合计", [n, "—", total]],
          ],
        ),
        pitfalls: [[total / c, "检查是否把两种阶段都按减Ⅱ后的每核量折算。"]],
        hint: "先假设所有细胞都已完成减Ⅱ。实际总量多出的部分来自哪些细胞？",
        steps: [
          `复制后每核为 ${4 * c} pg，两次均分后，减Ⅰ末和减Ⅱ末每核分别为 ${2 * c} 和 ${c} pg。`,
          `若全是减Ⅱ末细胞，合计 ${n} × ${c} ＝ ${n * c} pg。实际多出 ${total} − ${n * c} ＝ ${early * c} pg。`,
          `每个减Ⅰ末细胞多 ${c} pg，所以有 ${early * c} ÷ ${c} ＝ ${early} 个。`,
        ],
      };
    },
  },
  "C04-U03": {
    title: "在保留的组合中求初级例外概率",
    make(r) {
      const k = int(r, 1, 10),
        normal = 100 - 2 * k,
        kept = 200 - 2 * k,
        result = percent(k, kept);
      return {
        prompt: `果蝇纸牌模型中，母方 XʷXʷ 的卵牌 Xʷ、XʷXʷ、O（无性染色体）分别占 ${normal}%、${k}%、${k}%。父方 X⁺ 和 Y 两种牌等可能，双方独立抽取。只剔除 XXX 和无 X 的组合，其余全部保留。随机一个保留组合是初级例外红眼雄蝇 X⁺O 的概率是多少？${percentInput}`,
        figure: parts("母方卵牌", "%", [
          ["Xʷ", normal],
          ["XʷXʷ", k],
          ["O", k],
        ]),
        ...result,
        guide: [
          amount(
            "按母牌比例列出 100 张母牌，每张各配一次 X⁺ 和 Y。200 个等权组合中能保留几个？",
            kept,
            "个",
            [0, 1, 2],
            "分别检查哪种父牌会让 XʷXʷ 和 O 两类卵牌形成被剔除的组合。",
            `Xʷ 配两种父牌都保留。XʷXʷ 配 X⁺ 得到 XXX，O 配 Y 则没有 X。剔除两类后保留 200 − ${k} − ${k} = ${kept} 个。`,
          ),
        ],
        proof: graph.path(
          "初级例外的条件分母",
          [
            ["等权组合", 200],
            ["剔除", 2 * k],
            ["保留", kept],
            ["目标占比", k + "/" + kept + " ≈ " + result.answer.toFixed(2) + "%"],
          ],
          [3],
        ),
        pitfalls: [
          [k / 2, "检查分母是否已排除无 X 和三条 X 的组合。"],
          [percent(2 * k, kept).answer, "检查保留的两种例外是否都符合指定性别与眼色。"],
        ],
        hint: "把每种母牌分别配上两种父牌，先确定哪些组合能进入分母。",
        steps: [
          `按 100 张母牌各配一次 X⁺ 和一次 Y 计，共 200 个等权组合。O 配 X⁺ 得到目标，共 ${k} 个。`,
          `XʷXʷ 配 X⁺ 和 O 配 Y 各剔除 ${k} 个，保留 200 − 2 × ${k} ＝ ${kept} 个。`,
          `所求概率为 ${k} ÷ ${kept} × 100% ≈ ${result.answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C04-U05": {
    title: "由无斑儿子反推母蝇携带概率",
    make(r) {
      const a = int(r, 2, 7),
        b = int(r, 3, 9),
        n = int(r, 1, 5),
        factor = 2 ** n,
        result = percent(a, a + b * factor);
      return {
        prompt: `虚构果蝇模型中，从 ${a} 只 X⁺Xᵐ 和 ${b} 只 X⁺X⁺ 雌蝇中等可能选一只。m 为伴 X 隐性标记，儿子仅在得到 Xᵐ 时有斑。对选中的母蝇，固定记录前 ${n} 只儿子。正常分离，无突变，各型等存活，母方给定后各次传递独立。所选母蝇的记录全部无斑，它携带 m 的概率是多少？${percentInput}`,
        figure: pairs("候选母方与观察", [
          ["X⁺Xᵐ", a + " 只"],
          ["X⁺X⁺", b + " 只"],
          ["无斑儿子", n + " 只"],
        ]),
        ...result,
        guide: [
          amount(
            `若选中 X⁺Xᵐ 母蝇，前 ${n} 只儿子全部无斑的概率是多少？用 0 到 1 的数表示。`,
            1 / factor,
            "概率",
            [0, 2],
            "记录已经限定为儿子。逐次考虑母方要传哪条 X，再把各次概率相乘。",
            `每次传 X⁺ 的概率是 1/2，连续 ${n} 次都传 X⁺ 的概率为 (1/2)^${n} = 1/${factor} = ${1 / factor}。`,
            n,
          ),
          amount(
            `从全部候选母蝇中随机选一只，前 ${n} 只儿子都无斑的概率是多少？用 0 到 1 的数表示。`,
            (a + b * factor) / ((a + b) * factor),
            "概率",
            [0, 1, 2],
            "按两类母蝇的初始占比加权。未携带母蝇的儿子一定无斑。",
            `把两种来源相加，概率为 ${a}/${a + b} × 1/${factor} + ${b}/${a + b} × 1 = ${a + b * factor}/${(a + b) * factor}。后续计算保留这个分数。`,
            6,
          ),
        ],
        proof: graph.table(
          "全无斑记录下的相对权重",
          ["初始", "记录概率", "更新权重 ×" + factor, "后验占比"],
          [
            ["携带", [a, "1/" + factor, a, "≈" + result.answer.toFixed(2) + "%*"]],
            ["未携带", [b, "1", b * factor, b * factor + "/" + (a + b * factor)]],
          ],
        ),
        pitfalls: [
          [percent(a, a + b).answer, "检查是否用整份无斑记录更新了初始比例。"],
          [percent(a, a * factor + b * factor).answer, "检查分母是否也只包含符合观察的记录。"],
        ],
        hint: "已经限定是儿子。比较两种母方产生整份无斑记录的概率。",
        steps: [
          `携带者每次传 X⁺ 的概率为 1/2，连续 ${n} 次均传 X⁺ 的概率为 1/${factor}。不携带者的儿子一定无斑。`,
          `把初始权重 ${a}∶${b} 分别乘以 1/${factor} 和 1，再同乘 ${factor}，得到 ${a}∶${b * factor}。`,
          `携带概率为 ${a} ÷ (${a} ＋ ${b * factor}) × 100% ≈ ${result.answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C05-U03": {
    title: "限定一个标记后估计互惠类数量",
    make(r) {
      const rate = 2 * int(r, 3, 18),
        n = 100 * int(r, 2, 9),
        trans = pick(r, [true, false]),
        phase = trans ? "Ab/aB" : "AB/ab",
        share = trans ? rate : 100 - rate,
        answer = (n * share) / 100;
      return {
        prompt: `两点测交中，杂合方为 ${phase}，另一方为 ab/ab。重组率 ${rate}%，每对互惠配子等频，随机结合，各型等存活。记录仅保留杂合方传出 A 的 ${n} 个子代。预计其中有多少个来自 AB 配子？填整数。`,
        figure: pairs("筛选后的记录", [
          ["连锁相", phase],
          ["重组率", rate + "%"],
          ["传出 A", n + " 个"],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            "筛选之前，AB 在杂合方的全部配子中占百分之几？",
            share / 2,
            "%",
            [0, 1],
            "先判断 AB 和 ab 在当前连锁相中的类别，再把这一类的总比例平分。",
            `${phase} 中 AB 和 ab 是${trans ? "重组" : "亲本"}型，两者合占 ${trans ? "" : "100% − " + rate + "% = "}${share}%。AB 占 ${share}% ÷ 2 = ${share / 2}%。`,
          ),
          decide(
            "只保留杂合方传出 A 的记录后，哪两种配子构成新的分母？",
            ["AB 和 ab", "AB 和 Ab"],
            1,
            [0, 2],
            "逐个检查第一个字母。同一对互惠配子未必都通过筛选。",
            `AB 和 Ab 都带 A，各自的互惠类型 ab 和 aB 都带 a。保留的 ${n} 个子代只来自前两种配子。`,
          ),
        ],
        proof: graph.table(
          "限定传出 A 后的期望",
          ["占全体", "占 A 组", "预计（个）"],
          [
            ["AB", [share / 2 + "%", share + "%", answer + "*"]],
            ["Ab", [(100 - share) / 2 + "%", 100 - share + "%", n - answer]],
            ["合计", ["50%", "100%", n]],
          ],
        ),
        pitfalls: [
          [answer / 2, "检查保留组的分母是否只含传出 A 的记录。"],
          [n - answer, "检查 AB 在当前连锁相中是亲本型还是重组型。"],
        ],
        hint: "先求 AB 在全部配子中的比例，再把分母改为 AB 与 Ab 的合计。",
        steps: [
          `AB 属于${trans ? "重组" : "亲本"}型，与 ab 平分 ${share}%，在全部配子中占 ${share / 2}%。`,
          `AB 和 Ab 各取自一对互惠类，合计占 50%。限定传出 A 后，AB 占 ${share / 2}% ÷ 50% ＝ ${share}%。`,
          `预计有 ${n} × ${share}% ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C05-U04": {
    title: "由分段图距推回外侧重组率",
    make(r) {
      const left = int(r, 8, 15),
        right = int(r, 16, 22),
        k = int(r, 4, 10),
        n = 100 * k,
        d = int(r, 3, 20),
        outer = (left + right) * k - 2 * d,
        result = percent(outer, n);
      return {
        prompt: `同一批 ${n} 个三点测交子代的图为 A—${left} cM—B—${right} cM—C。每段至多交换一次，图距数值直接取该段重组百分数，未经舍入。其中 ${d} 个子代在两段都重组。只看 A、C，重组率是多少？${percentInput}`,
        figure: pairs("分段图与双交换", [
          ["A—B", left + " cM"],
          ["B—C", right + " cM"],
          ["总数", n + " 个"],
          ["双交换型", d + " 个"],
        ]),
        ...result,
        guide: [
          amount(
            "把 A—B 和 B—C 两段的重组次数直接相加，共有多少次？",
            (left + right) * k,
            "次",
            [0, 1, 2],
            "题中图距数值等于各段重组百分数。先按区间计次，暂不合并重复出现的子代。",
            `左段有 ${n} × ${left}% = ${left * k} 次，右段有 ${n} × ${right}% = ${right * k} 次，合计 ${left * k} + ${right * k} = ${(left + right) * k} 次。`,
          ),
          amount(
            "只比较 A 和 C 时，双交换型贡献的那部分要从分段合计中扣掉多少次？",
            2 * d,
            "次",
            [3],
            "追踪同一个子代连续两次切换来源后，A 和 C 是否仍来自同一亲本组合。",
            `双交换型在两段各计一次，两端却恢复亲本组合，所以应扣除 ${d} × 2 = ${2 * d} 次。`,
          ),
        ],
        proof: graph.path(
          "外侧标记只计单交",
          [
            ["两段合计", (left + right) * k + " 次"],
            ["扣双交", "−" + 2 * d + " 次"],
            ["外侧重组", outer + " 个"],
            ["占全体", outer + "/" + n + " ≈ " + result.answer.toFixed(2) + "%"],
          ],
          [3],
        ),
        pitfalls: [
          [left + right, "检查分段相加时双交换被计了几次。"],
          [percent(outer + d, n).answer, "检查双交换在两段都计入、在两端是否还应保留一次。"],
        ],
        hint: "同一个双交换型在相邻两段合计出现几次？它改变两端的组合吗？",
        steps: [
          `两段重组数相加为 ${n} × (${left}% ＋ ${right}%) ＝ ${(left + right) * k}。`,
          `双交换恢复两端的亲本组合，却已计入两段。外侧重组数为 ${(left + right) * k} − 2 × ${d} ＝ ${outer}。`,
          `外侧重组率为 ${outer} ÷ ${n} × 100% ≈ ${result.answer.toFixed(2)}%，比分段百分数之和少 2 × ${d} ÷ ${n} × 100 个百分点。`,
        ],
      };
    },
  },
  "C05-U05": {
    title: "由并发系数估计双交换型数量",
    make(r) {
      const n = 2000 * int(r, 1, 2),
        l = 5 * int(r, 1, 3),
        b = 5 * int(r, 3, 5),
        tenths = pick(r, [0, 4, 8, 10, 12, 16]),
        coef = tenths / 10,
        expected = (n * l * b) / 10000,
        answer = (expected * tenths) / 10;
      return {
        prompt: `三点测交模型中，两相邻区间的重组率为 ${l}% 和 ${b}%，并发系数 C 为 ${coef}。每段至多交换一次，各型等存活。${n} 个子代中预计有多少个双交换型？填整数。`,
        figure: pairs("两段重组模型", [
          ["左段", l + "%"],
          ["右段", b + "%"],
          ["并发系数", coef],
          ["子代", n + " 个"],
        ]),
        ...count(answer, "个"),
        guide: [
          amount(
            "先按两个区间独立计算，双交换型的基准概率是百分之几？",
            (l * b) / 100,
            "%",
            [0, 1],
            "独立时两段同时重组的概率等于各段重组率的乘积。此处先不乘并发系数。",
            `把两段的百分数相乘，再写回百分数，得到 ${l}% × ${b}% = ${(l * b) / 100}%。`,
            (l * b) % 100 === 0 ? undefined : (l * b) % 10 === 0 ? 1 : 2,
          ),
        ],
        proof: graph.path(
          "双交换型期望数校正",
          [
            ["独立概率", l * b + "/10000"],
            ["独立期望", expected + " 个"],
            ["乘并发系数", "× " + coef],
            ["模型期望", answer + " 个"],
          ],
          [3],
        ),
        pitfalls: [[coef === 1 ? 0 : expected, "检查题目给的是并发系数还是干涉，是否已用并发系数校正。"]],
        hint: "先按两段独立计算基准。题目给的是并发系数 C，干涉则是 1 − C。",
        steps: [
          `独立时双交换型期望为 ${n} × ${l}% × ${b}% ＝ ${expected} 个。`,
          `按给定模型，双交换型期望为独立期望乘 C，得到 ${expected} × ${coef} ＝ ${answer} 个。`,
        ],
      };
    },
  },
  "C05-U07": {
    title: "合并连锁相不同的家系记录",
    make(r) {
      const a = 100 * int(r, 1, 3),
        b = 100 * int(r, 4, 7),
        x = int(r, 5, 14),
        y = int(r, 18, 30),
        ra = (a * x) / 100,
        rb = (b * y) / 100,
        result = percent(ra + rb, a + b);
      return {
        prompt: `同一对标记的两份家系记录均可判读，无重复。甲的杂合方为 AB/ab，${a} 次传递中 AB 与 ab 合占 ${100 - x}%。乙的杂合方为 Ab/aB，${b} 次传递中 AB 与 ab 合占 ${y}%。比例均精确。每次传递等权，合并重组率是多少？${percentInput}`,
        figure: pairs("各家系的 AB 与 ab 合计", [
          ["甲 AB/ab", a + " 次"],
          ["甲占比", 100 - x + "%"],
          ["乙 Ab/aB", b + " 次"],
          ["乙占比", y + "%"],
        ]),
        ...result,
        guide: [
          amount(
            "只看甲家系，其中有多少次重组传递？",
            ra,
            "次",
            [0, 1],
            "先把 AB 和 ab 与甲的连锁相对照，再确定是否要取补数。",
            `甲的 AB 和 ab 都是亲本型，所以重组传递有 ${a} × (100% − ${100 - x}%) = ${ra} 次。`,
          ),
          amount(
            "换到乙家系，其中有多少次重组传递？",
            rb,
            "次",
            [2, 3],
            "乙的连锁相变了，重新判断 AB 和 ab 是否属于亲本型。",
            `乙的原有组合是 Ab 和 aB，AB 和 ab 都是重组型，重组传递有 ${b} × ${y}% = ${rb} 次。`,
          ),
        ],
        proof: graph.table(
          "以传递次数加权",
          ["总次数", "重组次数", "重组率"],
          [
            ["甲", [a, ra, x + "%"]],
            ["乙", [b, rb, y + "%"]],
            ["合并", [a + b, ra + rb, "≈" + result.answer.toFixed(2) + "%*"]],
          ],
        ),
        pitfalls: [
          [(x + y) / 2, "检查两家记录数是否相等，能否直接平均百分数。"],
          [percent(a - ra + rb, a + b).answer, "检查 AB 与 ab 在两家是否都属于重组型。"],
        ],
        hint: "同一组标记组合在两个家系中的分类不同。先还原各家的重组次数。",
        steps: [
          `甲的 AB 与 ab 是亲本型，重组有 ${a} × (100% − ${100 - x}%) ＝ ${ra} 次。`,
          `乙的 AB 与 ab 是重组型，重组有 ${b} × ${y}% ＝ ${rb} 次。`,
          `按传递次数加权，合并率为 (${ra} ＋ ${rb}) ÷ (${a} ＋ ${b}) × 100% ≈ ${result.answer.toFixed(2)}%。`,
        ],
      };
    },
  },
  "C06-U01": {
    title: "按带区核对缺失的信号总数",
    make(r) {
      const start = int(r, 2, 6),
        end = start + int(r, 0, 5),
        n = int(r, 3, 9),
        missing = (end - start + 1) * n;
      return {
        prompt: `核型图册有 ${n} 张图，每张画一对同源染色体。每条短臂原有 1 至 12 号带，每带对应一个信号。每张图中甲完整，乙缺失${start === end ? `第 ${start} 号带` : `第 ${start} 至第 ${end} 号带（含两端）`}，其余信号均清晰。与两条都完整相比，整本图册少了几个信号？填整数。`,
        figure: pairs("短臂带区", [
          ["图数", n + " 张"],
          ["甲", "完整"],
          ["乙缺失起点", start + " 号"],
          ["乙缺失终点", end + " 号"],
        ]),
        ...count(missing, "个"),
        guide: [
          amount(
            "每张图中，乙的短臂还保留几个信号？",
            12 - (end - start + 1),
            "个",
            [2, 3],
            "带号从 1 到 12。先数缺失范围内的带，起点和终点都要计入。",
            `乙缺失 ${end} − ${start} + 1 = ${end - start + 1} 个带，每带一个信号，还剩 12 − ${end - start + 1} = ${12 - (end - start + 1)} 个信号。`,
          ),
        ],
        proof: graph.table(
          "按每张图核对信号数（个）",
          ["甲", "乙", "合计"],
          [
            ["完整", [12, 12, 24]],
            ["实际", [12, 12 - (end - start + 1), 24 - (end - start + 1)]],
            ["每张缺少", [0, end - start + 1, end - start + 1]],
            ["全册缺少", [0, missing, missing + "*"]],
          ],
        ),
        pitfalls: [
          [(end - start) * n, "检查带区的两个端点是否都计入。"],
          [2 * missing, "检查每张图中是否只有一条短臂缺带。"],
        ],
        hint: "带号指一个个位置。若起点和终点相同，也有一带缺失。",
        steps: [
          `端点都计入，每条乙缺少 ${end} − ${start} ＋ 1 ＝ ${end - start + 1} 个信号。`,
          `每张只有乙缺带，合计少 ${n} × ${end - start + 1} ＝ ${missing} 个信号。`,
        ],
      };
    },
  },
  "C06-U06": {
    title: "由两种倍性的条数差反推基本数",
    make(r) {
      const x = int(r, 4, 12),
        k = pick(r, [6, 8, 10]),
        diff = (k - 2) * x;
      return {
        prompt: `两种虚拟植物具有相同的基本数 x。甲的体细胞为 4x，正常配子由均等分离形成。乙的体细胞为 ${k}x，比甲的一个正常配子多 ${diff} 条染色体。每个基本组有多少条染色体？填整数。`,
        figure: pairs("比较的两个对象", [
          ["甲体细胞", "4x"],
          ["乙体细胞", k + "x"],
          ["乙体细胞比甲配子多", diff + " 条"],
        ]),
        ...count(x, "条"),
        guide: [
          amount(
            "乙的体细胞比甲的正常配子多几个基本组？",
            k - 2,
            "组",
            [0, 1],
            "先把甲体细胞的组数减半。乙比较的是体细胞，组数保持不变。",
            `甲的正常配子含 4 ÷ 2 = 2 组，乙的体细胞比它多 ${k} − 2 = ${k - 2} 组。`,
          ),
        ],
        proof: graph.table(
          "组数差与条数差",
          ["基本组数", "染色体（条）"],
          [
            ["甲配子", [2, 2 * x]],
            ["乙体细胞", [k, k * x]],
            ["相差", [k - 2, diff]],
            ["每组", [1, x + "*"]],
          ],
        ),
        pitfalls: [[2 * x, "检查甲配子的条数是否还需换算成一个基本组的条数。"]],
        hint: "先把甲的体细胞组数换成配子组数，再比较两者。",
        steps: [
          "甲的体细胞有 4 个基本组，均等分离后每个配子有 2 个基本组。",
          `相差 ${k} − 2 ＝ ${k - 2} 个基本组，所以 x ＝ ${diff} ÷ ${k - 2} ＝ ${x} 条。`,
        ],
      };
    },
  },
  "C06-U07": {
    title: "从融合标记总量反推配子类别",
    make(r) {
      const only = int(r, 3, 12),
        extra = int(r, 1, 8),
        plain = int(r, 4, 14),
        n = only + extra + plain,
        t = only + extra,
        b = n + extra;
      return {
        prompt: `融合易位纸牌中，T 同时带甲、乙标记各一份，普通牌 A 只带甲一份，B 只带乙一份。${n} 份配子记录只可能是单张 T、T 加 B、A 加 B 三类。合计有 ${t} 张 T，乙标记共 ${b} 份。只有单张 T 的记录有多少份？填整数。`,
        figure: pairs("全册合计", [
          ["记录", n + " 份"],
          ["融合牌", t + " 张"],
          ["乙标记", b + " 份"],
        ]),
        ...count(only, "份"),
        guide: [
          amount(
            "同时带 T 和 B 的配子记录有多少份？",
            b - n,
            "份",
            [0, 2],
            "先给每份记录记一份乙标记，再找出哪一类会多出一份乙。",
            `单张 T 和 A 加 B 各带一份乙，只有 T 加 B 带两份。因此多出的 ${b} − ${n} = ${b - n} 份乙各对应一份 T 加 B 记录。`,
          ),
        ],
        proof: graph.table(
          "按类别核对乙标记份数",
          ["记录数", "T 张数", "乙总份数"],
          [
            ["单张 T", [only + "*", only, only]],
            ["T 加 B", [extra, extra, 2 * extra]],
            ["A 加 B", [plain, 0, plain]],
            ["合计", [n, t, b]],
          ],
        ),
        pitfalls: [[t, "检查含 T 的记录中是否还有同时带 B 的一类。"]],
        hint: "先为每份记录记一份乙标记。哪类记录会多出一份？",
        steps: [
          `单张 T 和 A 加 B 都有一份乙，T 加 B 有两份。多出的 ${b} − ${n} ＝ ${extra} 份乙对应 ${extra} 份 T 加 B 记录。`,
          `所有含 T 的记录都恰有一张 T。去掉 T 加 B，单张 T 有 ${t} − ${extra} ＝ ${only} 份。`,
        ],
      };
    },
  },
};
