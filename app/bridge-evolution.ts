import { amount } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { responseEdge } from "../labs/development-math.ts";
import { proportions, xPath } from "../labs/population-math.ts";
import { fmt } from "../labs/math.ts";
import type { Bridges } from "./bridge-kit.ts";
import { bars, int, pairs, round, tol } from "./variant-kit.ts";

export const evolutionBridges: Bridges = {
  "C16-U01": {
    ask: "五轮全裂中，哪个量保持不变？",
    options: ["所有细胞的总体积", "单个细胞的平均体积"],
    answer: 0,
    why: "题设没有生长或流失。每轮分裂把原有体积分给更多细胞，即使大小不同也能求平均。",
    practice: {
      title: "求同步全裂后的平均体积",
      make(r) {
        const n = int(r, 2, 7),
          total = 128 * int(r, 5, 20),
          count = 2 ** n,
          answer = total / count;
        return {
          guide: [
            amount(
              `从一个细胞开始，完成 ${n} 轮同步全裂后共有多少个细胞？`,
              count,
              "个",
              [0, 2],
              "每轮所有细胞都一分为二。先求末轮后分摊总体积的细胞数。",
              `起点有 1 个细胞，连续翻倍 ${n} 次，末轮后共有 1 × 2^${n} ＝ ${count} 个细胞。`,
            ),
          ],
          proof: graph.path(
            "总体积不变时的均分",
            [
              ["末轮细胞", count + " 个"],
              ["总体积", total + " 体积单位"],
              ["平均体积", answer + " 体积单位"],
            ],
            [2],
          ),
          pitfalls: [[total / (count / 2), "检查细胞数是否只算到倒数第二轮，末轮还要翻倍。"]],
          prompt: `模型从一个体积为 ${total} 个体积单位的细胞开始，经历 ${n} 轮同步全裂。每轮每个细胞一分为二，无生长或流失。末轮后每个细胞平均有多少个体积单位？填整数。`,
          figure: pairs("全裂起点与轮次", [
            ["起始细胞", "1 个"],
            ["总体积", `${total} 个体积单位`],
            ["同步全裂", `${n} 轮`],
          ]),
          unit: "体积单位",
          answer,
          tolerance: 0,
          hint: "每轮细胞数都翻倍。求平均时要用末轮的细胞数。",
          steps: [
            `从一个细胞起，翻倍 ${n} 次后共有 2^${n} ＝ ${count} 个细胞。`,
            `没有生长或流失，总体积仍为 ${total} 个体积单位。`,
            `平均体积为 ${total} ÷ ${count} ＝ ${answer} 个体积单位。`,
          ],
        };
      },
    },
  },
  "C16-U02": {
    ask: "同期未决定细胞的记录能确认什么？",
    options: ["乙已有收缩结构", "表皮信号仍有效"],
    answer: 1,
    why: "同期对照能响应，说明信号仍起作用。乙当时的结构要看乙自身的记录。",
  },
  "C16-U03": {
    ask: "从前端走到全长的 45%，对应哪一项？",
    options: ["信号下降的比例", "信号剩余的比例"],
    answer: 0,
    why: "信号沿轴匀速降到零。走过的轴长比例对应已降去的比例，判断启动还要看剩余信号。",
    practice: {
      title: "求仅乙启动的区段占比",
      make(r) {
        const front = int(r, 6, 15) * 10,
          high = (int(r, 5, 9) * front) / 10,
          low = (int(r, 1, 4) * front) / 10;
        const a = responseEdge(front, high)!,
          b = responseEdge(front, low)!,
          answer = b - a;
        return {
          guide: [
            amount(
              "从前端量起，甲的启动区延伸到全长的百分之几？",
              a,
              "%",
              [0, 1, 2],
              "信号线性下降，先求降到甲阈值时的降幅占全轴降幅的比例。",
              `降到甲阈值时信号减少了 ${front} − ${high} ＝ ${front - high} 单位。甲的后界在 ${front - high} ÷ (${front} − 0) × 100% ＝ ${a}% 处。`,
            ),
            amount(
              "仍从前端量起，乙的整个启动区占全长的百分之几？",
              b,
              "%",
              [0, 1, 3],
              "乙的阈值更低。先保留甲乙都启动的部分，找到乙的后界。",
              `降到乙阈值时信号减少了 ${front} − ${low} ＝ ${front - low} 单位。乙的后界在 ${front - low} ÷ (${front} − 0) × 100% ＝ ${b}% 处。`,
            ),
          ],
          proof: graph.parts(
            "两道后界划分全轴",
            "%",
            [
              ["甲乙都开", a],
              ["仅乙开", answer],
              ["都关", 100 - b],
            ],
            [1],
          ),
          pitfalls: [[b, "检查乙的整个表达区中是否还包含甲乙同时启动的部分。"]],
          prompt: `图中信号从前端 ${front} 单位线性降至后端 0 单位。甲、乙分别在信号达到或超过 ${high}、${low} 单位时启动。只有乙启动的区段占全长的百分之几？填百分号前的整数。`,
          figure: bars("端点信号与启动阈值", "单位", [
            ["前端", front],
            ["后端", 0],
            ["甲阈值", high],
            ["乙阈值", low],
          ]),
          unit: "%",
          answer,
          tolerance: 0,
          hint: "从前端量出两条后界。乙启动的范围里还包含甲乙同时启动的部分。",
          steps: [
            `甲的后界在全长的 (${front} − ${high}) ÷ ${front} × 100% ＝ ${a}% 处。`,
            `乙的后界在全长的 (${front} − ${low}) ÷ ${front} × 100% ＝ ${b}% 处。`,
            `越过甲的后界，直到乙的后界，区段占比为 ${b}% − ${a}% ＝ ${answer}%。`,
          ],
        };
      },
    },
  },
  "C16-U04": {
    ask: "图丙记录的缺失发生在哪个尺度？",
    options: ["整个单元消失", "单元内部缺标记"],
    answer: 1,
    why: "每个位置都还留有前标记。要把同一单元内的前后差异与整段空缺分开看。",
  },
  "C16-U05": {
    ask: "判断是否多出胸节，哪项记录更直接？",
    options: ["翅样附肢的对数", "胸节的实际数目"],
    answer: 1,
    why: "原有胸节上的附肢也可能改变形态。判断是否新增胸节，要核对附肢所在的节位。",
  },
  "C16-U06": {
    ask: "四轮原基都在，应怎样对照正常花？",
    options: ["逐轮比较器官身份", "把相同器官合为一轮"],
    answer: 0,
    why: "相邻两轮即使都长出萼片，也各有自己的轮位。保留轮位才能查出哪种组合发生了变化。",
  },
  "C16-U07": {
    ask: "甲乙的 LIN-12 强弱记录属于哪一阶段？",
    options: ["六个前体接受诱导时", "锚细胞竞争时"],
    answer: 1,
    why: "甲乙是早期的两个候选细胞。P6.p 和两侧近邻的信号记录来自后一个阶段。",
  },
  "C16-U08": {
    ask: "比较下游响应时，哪两组都有早期信号？",
    options: ["甲组和乙组", "甲组和丙组"],
    answer: 0,
    why: "甲乙的早期信号相同，下游响应不同。换成丙组，早期信号也跟着变了。",
  },
  "C17-U01": {
    ask: "本地每只 Aa 甲虫贡献几份 A 拷贝？",
    options: ["两份 A", "一份 A"],
    answer: 1,
    why: "二倍体在该位点共有两份拷贝，Aa 中另一份是 a。统计分母时两份都要计入。",
    practice: "C17-U01",
  },
  "C17-U02": {
    ask: "若 a 的频率为 q，图中的万分之一代表什么？",
    options: ["纯合子频率 q²", "等位基因频率 q"],
    answer: 0,
    why: "图中数的是 aa 个体。平衡时形成 aa 需要两份配子都带 a，因此要区分个体比例和单份拷贝的频率。",
    practice: {
      title: "由隐性比例推算杂合子数",
      make(r) {
        const scale = int(r, 1, 5),
          total = 10000 * scale,
          aa = int(r, 1, 35) ** 2 * scale;
        const q = Math.sqrt(aa / total),
          het = proportions(1 - q)[1],
          answer = Math.round(total * het);
        return {
          guide: [
            amount(
              "全群体中，等位基因 a 的频率是多少？",
              Math.round(100 * q),
              "%",
              [0, 1],
              "隐性表型对应 aa。按平衡关系，先求 aa 的比例，再取非负平方根。",
              `aa 占全群体的 ${aa}/${total}，所以 a 的频率为 √(${aa} ÷ ${total}) ＝ ${fmt(q)} ＝ ${Math.round(100 * q)}%。`,
            ),
          ],
          proof: graph.parts(
            "平衡群体三类个体",
            "个",
            [
              ["AA", total - aa - answer],
              ["Aa", answer],
              ["aa", aa],
            ],
            [1],
          ),
          pitfalls: [[answer / 2, "检查两种配子来源顺序是否都能形成杂合子。"]],
          prompt: `理想群体有 ${total} 个个体，常染色体位点只有 A 和 a，处于哈迪–温伯格平衡。完全隐性表型仅见于 aa，所有 aa 都表现该表型。隐性个体有 ${aa} 个，比例恰等于理论值。全群体预计有多少个 Aa？填整数。`,
          figure: pairs("平衡群体的个体数", [
            ["全群体", `${total} 个`],
            ["隐性表型", `${aa} 个`],
          ]),
          unit: "个",
          answer,
          tolerance: 0,
          hint: "隐性个体占比对应两份 a 同时出现的概率。求杂合子数时用全群体作基数。",
          steps: [
            `a 的频率 q ＝ √(${aa} ÷ ${total}) ＝ ${fmt(q)}。`,
            `A 的频率 p ＝ 1 − ${fmt(q)} ＝ ${fmt(1 - q)}。`,
            `两种配子顺序都产生杂合子，合计 2pq ＝ ${fmt(het, 4)}。`,
            `预计有 ${total} × ${fmt(het, 4)} ＝ ${answer} 个 Aa。`,
          ],
        };
      },
    },
  },
  "C17-U03": {
    ask: "追踪第一代儿子的 X，要看哪一方？",
    options: ["只看母方", "只看父方"],
    answer: 0,
    why: "在 XX、XY 模型中，儿子从父方得到 Y。女儿才从双亲各得到一条 X。",
    practice: {
      title: "求两性共同趋近的频率",
      make(r) {
        const f = int(r, 0, 45),
          m = int(r, 55, 100),
          { female, male, target } = xPath(f / 100, m / 100, 2),
          answer = round(target * 100);
        return {
          guide: [
            amount(
              "按起始频率折算，每 100 只雌性和 100 只雄性合计有多少条带 a 的 X？",
              2 * f + m,
              "条",
              [0, 1],
              "先把两性的个体数换成各自的 X 条数，再分别乘以带 a 的比例。",
              `雌性有 200 条 X，雄性有 100 条 X。带 a 的 X 合计为 200 × ${f}% + 100 × ${m}% ＝ ${2 * f + m} 条。`,
            ),
          ],
          proof: graph.table(
            "两性 X 上的频率向共同值靠近",
            ["雌性", "雄性"],
            [
              ["起始", [f + "%", m + "%"]],
              ["第一代", [fmt(female[1] * 100, 2) + "%", fmt(male[1] * 100, 2) + "%"]],
              ["第二代", [fmt(female[2] * 100, 2) + "%", fmt(male[2] * 100, 2) + "%"]],
              ["极限（约）", [answer.toFixed(2) + "%*", answer.toFixed(2) + "%*"]],
            ],
          ),
          pitfalls: [[(f + m) / 2, "检查等数雌雄是否贡献了相同数量的 X 拷贝。"]],
          prompt: `无限大群体中雌性 XX 与雄性 XY 等数。某位点只在 X 上，起始雌性和雄性的 X 中分别有 ${f}% 和 ${m}% 带 a。随机交配、传递无偏且无其他进化作用。两性 X 上的 a 频率长期共同趋近多少？填百分号前的数，保留两位小数。`,
          figure: bars("起始时各组 X 中带 a 的比例", "%", [
            ["雌性 XX", f],
            ["雄性 XY", m],
          ]),
          unit: "%",
          answer,
          tolerance: tol(),
          hint: "一雌一雄共有几条 X？两性个体数相同，各自拥有的 X 总数却不同。",
          steps: [
            `女儿从双亲各得一条 X，儿子只从母方得 X。第一代雌、雄频率依次为 ${fmt(female[1] * 100)}%、${fmt(male[1] * 100)}%。`,
            `按同一规则，第二代依次为 ${fmt(female[2] * 100)}%、${fmt(male[2] * 100)}%。两性频率差每代反号并减半。`,
            `每对雌雄有两条雌方 X 和一条雄方 X，按拷贝数加权的总频率代代不变。`,
            `两性趋近同一频率，约为 (2 × ${f}% + ${m}%) ÷ 3 ≈ ${answer.toFixed(2)}%。`,
          ],
        };
      },
    },
  },
  "C17-U04": {
    ask: "十份全落空时，每次连乘的是哪个概率？",
    options: ["单份抽中目标的概率", "单份避开目标的概率"],
    answer: 1,
    why: "全落空要求每份都避开目标。各份独立，连乘命中概率算的是每份都抽中。",
    practice: "C17-U04/q0",
  },
  "C17-U05": {
    ask: "以 AS 为基准，怎样读出 AA 的适合度损失？",
    options: ["用 AS 值减 AA 值", "直接取 AA 值"],
    answer: 0,
    why: "柱高给出各型的相对适合度。损失对应纯合子比杂合子低的那一段。",
    practice: "C17-U05/q1",
  },
  "C17-U06": {
    ask: "哪种衍生状态能区分三者内部的分支？",
    options: ["三个样本都具有", "恰有两个样本共有"],
    answer: 1,
    why: "若一次变化由三个样本共同继承，它就早于三者的分开。只有部分样本共享的变化才有助于划分内部支系。",
  },
  "C17-U07": {
    ask: "计算合子后存活率，该用哪个分母？",
    options: ["全部相遇次数", "已形成的合子数"],
    answer: 1,
    why: "这一关只追踪已形成的合子。若从相遇算起，就把配对阶段的损失也算进去了。",
    practice: "C17-U07",
  },
  "C17-U08": {
    ask: "叶端换序后，怎样比较共同祖先的远近？",
    options: ["沿枝向根找汇合点", "量叶端之间的距离"],
    answer: 0,
    why: "旋转分支会改变叶端间距，却保留节点连接。沿枝回溯才能判断哪个节点更晚出现。",
  },
};
