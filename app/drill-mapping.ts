import { amount, decide } from "./guide.ts";
import { table, parts as resultParts, bars as resultBars } from "./frame-kit.ts";
import { bars, parts, pairs, path } from "./variant-kit.ts";
import type { DrillBook } from "./drill-types.ts";
import { choose, fmt, sum } from "../labs/math.ts";
import { fromClasses, linkedGametes, predictThree, twoPoint } from "../labs/linkage-math.ts";
import { components, effectiveLoci } from "../labs/quantitative-math.ts";
import { alleleFrequency, mixFrequency, nextFrequency, proportions, xPath } from "../labs/population-math.ts";

const draw = (random: () => number, low: number, high: number) => low + Math.floor(random() * (high - low + 1));

// 按百分位四舍五入，补偿恰好落在舍入边界时的浮点误差。
const round2 = (value: number) => Math.round(value * 100 + 1e-9) / 100;
const tolerance = 0.00500001;
const exactPercent = "填百分号前的准确数值。";
const roundedPercent = "填百分号前的数值，保留两位小数。";

export const mapping: DrillBook = {
  "C05-U01": (random) => {
    const trans = random() < 0.5;
    const parents = trans ? "AAbb 和 aaBB" : "AABB 和 aabb";
    const phase = trans ? "Ab/aB" : "AB/ab";
    const rate = 2 * draw(random, 0, 25);
    // 与 linkedGametes 的返回顺序一致。
    const index = draw(random, 0, 3);
    const gamete = ["AB", "ab", "Ab", "aB"][index];
    const target = ["AABB", "aabb", "AAbb", "aaBB"][index];
    const parental = phase.split("/").includes(gamete);
    const share = Math.round(100 * linkedGametes(trans, rate / 100)[index]);
    const answer = (share * share) / 100;
    return {
      guide: [
        decide(
          `形成 ${target} 时双方都需提供 ${gamete}。它在 F₁ 中属于哪一类？`,
          ["亲本型", "重组型"],
          parental ? 0 : 1,
          [0],
          "由两株纯合亲本分别写出它们传给 F₁ 的组合。",
          `F₁ 的连锁相为 ${phase}。${gamete} ${parental ? "保留" : "改变"}了亲本的搭配。`,
        ),
        amount(
          `单看一方，${gamete} 配子占百分之多少？`,
          share,
          "%",
          [0, 1],
          "对应类别包含两种等频的互惠配子。",
          `这类配子共占 ${parental ? 100 - rate : rate}%，两种均分。${gamete} 占 ${parental ? 100 - rate : rate}% ÷ 2 = ${share}%。`,
        ),
      ],
      proof: resultParts(
        "雌雄各自的配子分布，标出 " + gamete,
        "%",
        ["AB", "ab", "Ab", "aB"].map((g, i) => [g, Math.round(100 * linkedGametes(trans, rate / 100)[i])]),
        [index],
      ),
      pitfalls: [
        [share, "求出单方的这种配子比例后，还要考虑另一方。"],
        [
          (share * share) / 25,
          "一对互惠配子中，只有哪一种能组成题中的双纯合子？检查是否把整类配子都算进去了。",
        ],
      ],
      figure: pairs("双亲与重组率", [
        ["双亲", parents],
        ["雌雄重组率", `${rate}%`],
      ]),
      prompt: `F₁ 的双亲为 ${parents}。F₁ 自交时，雌雄双方的重组率均为 ${rate}%，每对互惠配子中的两种类型等频。配子随机结合，各类后代存活率相同。F₂ 中 ${target} 的理论比例是多少？${exactPercent}`,
      unit: "%",
      answer,
      tolerance: 0,
      hint: "先根据双亲确定连锁相，再看目标纯合子需要哪两枚配子。",
      steps: [
        `F₁ 的连锁相为 ${phase}，${target} 需要雌雄双方各提供一枚 ${gamete} 配子。`,
        `${gamete} 是${parental ? "亲本" : "重组"}型，单方给出它的概率为 ${parental ? `(100% − ${rate}%)` : `${rate}%`} ÷ 2 = ${share}%。`,
        `两枚配子随机结合，${target} 占 ${share}% × ${share}% = ${answer}%。`,
      ],
    };
  },

  "C05-U03": (random) => {
    const trans = random() < 0.5;
    const p1 = draw(random, 200, 380);
    const p2 = p1 + draw(random, -12, 12);
    const r1 = draw(random, 9, 27);
    const r2 = r1 + draw(random, 1, 8);
    const counts = trans ? [r1, p1, p2, r2] : [p1, r1, r2, p2];
    const { n, rec, r } = twoPoint(counts, trans);
    const answer = round2(100 * r);
    return {
      guide: [
        amount(
          "两类重组型合计有多少个？",
          rec,
          "个",
          trans ? [0, 3] : [1, 2],
          "对照连锁相找出改变原先搭配的两种配子。",
          `${trans ? "Ab/aB 的新组合是 AB 和 ab" : "AB/ab 的新组合是 Ab 和 aB"}，共 ${r1} + ${r2} = ${rec} 个。`,
        ),
        amount(
          "估计重组率时，分母包含多少个测交后代？",
          n,
          "个",
          [0, 1, 2, 3],
          "亲本型和重组型都在抽样范围内。",
          `四类互斥，合计 ${counts.join(" + ")} = ${n} 个。`,
        ),
      ],
      proof: resultParts(
        "合并同类后，只用重组型作分子",
        "个",
        [
          ["亲本型", n - rec],
          ["重组型", rec],
        ],
        [1],
      ),
      pitfalls: [
        [(100 * (n - rec)) / n, "核对亲本的连锁相。频数较高的一对是不是亲本型？"],
        [(100 * r1) / n, "重组型有两类，检查是否只计入了一类。"],
        [(100 * r2) / n, "互惠的另一类也属于重组型。"],
      ],
      figure: parts("两点测交计数", "个", [
        ["AB", counts[0]],
        ["Ab", counts[1]],
        ["aB", counts[2]],
        ["ab", counts[3]],
      ]),
      prompt: `连锁相为 ${trans ? "Ab/aB" : "AB/ab"}。两点测交记录按配子 AB、Ab、aB、ab 排列，计数依次为 ${counts.join("、")}。各类存活率相同，忽略多重交换。按短区间近似法估计 A—B 的图距，保留两位小数。`,
      unit: "cM",
      answer,
      tolerance,
      hint: "把两种新组合的实测数相加，再用全部四类的总数作分母。",
      steps: [
        `重组型为 ${trans ? "AB 和 ab" : "Ab 和 aB"}，共 ${r1} + ${r2} = ${rec} 个。`,
        `四类合计 ${counts.join(" + ")} = ${n} 个。`,
        `按重组率估算图距，100 × ${rec} ÷ ${n} ≈ ${answer.toFixed(2)} cM。`,
      ],
    };
  },

  "C05-U04": (random) => {
    const parent = draw(random, 450, 950);
    const left = draw(random, 25, 70);
    const right = draw(random, 25, 70);
    const d1 = draw(random, 0, 5);
    const d2 = draw(random, 1, 5);
    const data = fromClasses(parent, left, right, d1 + d2);
    const { n, dco } = data;
    const answer = round2(100 * (data.left + data.right));
    return {
      guide: [
        amount(
          "两个区间都发生交换的子代共有多少个？",
          dco,
          "个",
          [3, 4],
          "寻找两端沿用亲本组合、只有中间一位不同的两类。",
          `AbC 与 aBc 各自只改变了中间一位，双交换共有 ${d1} + ${d2} = ${dco} 个。`,
        ),
        amount(
          "分别统计 A–B 和 B–C，再把两个重组数相加，共计几次重组？",
          left + right + 2 * dco,
          "次",
          [1, 2, 3, 4],
          "把同一批双交换子代分别放回两个区间中。",
          `左段有 ${left} + ${dco} = ${left + dco} 次，右段有 ${right} + ${dco} = ${right + dco} 次。两段共计 ${left + right + 2 * dco} 次，分母中的子代仍只数一次。`,
        ),
      ],
      proof: table(
        "同一批双交换子代进入两段",
        ["单交", "双交", "重组数"],
        [
          ["A–B", [left, dco + "*", left + dco]],
          ["B–C", [right, dco + "*", right + dco]],
          ["合计", [left + right, 2 * dco + "*", left + right + 2 * dco]],
        ],
      ),
      pitfalls: [
        [
          (100 * (left + right)) / n,
          "这是只比较两个外侧标记时会得到的数。求分段图距之和时，想想双交换在哪几段发生过。",
        ],
        [(100 * (left + right + dco)) / n, "检查是否把双交换只算了一次。它在相邻的两个区间各贡献了一次重组。"],
        [
          (100 * (left + right + 2 * dco)) / (n + dco),
          "两段的分子都可计入双交换，但总子代数中每个个体只能计一次。",
        ],
      ],
      figure: bars("三点测交计数", "个", [
        ["亲本型", parent],
        ["Abc、aBC", left],
        ["ABc、abC", right],
        ["AbC", d1],
        ["aBc", d2],
      ]),
      prompt: `图序为 A—B—C，亲本相为 ABC/abc。三点测交中，亲本型共 ${parent} 个，Abc 与 aBC 共 ${left} 个，ABc 与 abC 共 ${right} 个，AbC 有 ${d1} 个，aBc 有 ${d2} 个。各类存活率相同，忽略各区间内的多次交换。用两段图距之和估计 A—C 的图距，保留两位小数。`,
      unit: "cM",
      answer,
      tolerance,
      hint: "沿图序找出来源切换两次的组合，分别核对它们在左右两段的贡献。",
      steps: [
        `AbC 和 aBc 只在中间一位与相近的亲本型不同，双交换型共 ${d1} + ${d2} = ${dco} 个。`,
        `总数为 ${parent} + ${left} + ${right} + ${dco} = ${n} 个。`,
        `两段各计一次双交换，A—B 重组数为 ${left} + ${dco} = ${left + dco}，B—C 为 ${right} + ${dco} = ${right + dco}。`,
        `两段图距合计 100 × (${left + dco} + ${right + dco}) ÷ ${n} ≈ ${answer.toFixed(2)} cM。`,
      ],
    };
  },

  "C05-U05": (random) => {
    const n = 1000;
    const left = 10 * draw(random, 8, 18);
    const right = 10 * draw(random, 12, 22);
    // 将双交换数限制在独立期望以内，干涉估计就不会为负。
    const dco = draw(random, 0, Math.floor((left * right) / n));
    const singleL = left - dco;
    const singleR = right - dco;
    const { expected, I } = fromClasses(n - singleL - singleR - dco, singleL, singleR, dco);
    const answer = round2(I);
    return {
      guide: [
        amount(
          "左区的重组型共有多少个？",
          left,
          "个",
          [0, 2],
          "发生左区重组时，右区也可能发生重组。",
          `仅左区 ${singleL} 个，双交换 ${dco} 个，合计 ${left} 个。`,
        ),
        amount(
          "假定两区交换独立，期望观察到多少个双交换型？",
          (left * right) / n,
          "个",
          [0, 1, 2],
          "把两区的重组率相乘，再乘子代总数。",
          `两区的重组数分别为 ${left} 和 ${singleR} + ${dco} = ${right}。期望为 ${left} × ${right} ÷ ${n} = ${fmt(expected)} 个。`,
          1,
        ),
      ],
      proof: resultBars(
        "独立发生时的期望与实际双交换数",
        "个",
        [
          ["期望", round2(expected)],
          ["实际", dco],
        ],
        [1],
      ),
      pitfalls: [
        [1 - I, "检查是否停在了并发系数。干涉要比较实际与独立期望相差的比例。"],
        [1 - (dco * n) / (singleL * singleR), "估计两个单区重组率时，两边都要包括双交换。"],
      ],
      figure: bars(`共 ${n} 个后代`, "个", [
        ["仅左区", singleL],
        ["仅右区", singleR],
        ["双交换", dco],
      ]),
      prompt: `三点测交的 ${n} 个后代中，仅左区重组的有 ${singleL} 个，仅右区重组的有 ${singleR} 个，双交换型有 ${dco} 个，其余为亲本型。求干涉 I，用小数表示，保留两位小数。`,
      unit: "",
      answer,
      tolerance,
      hint: "先把双交换计入两区的重组数，再比较双交换的实测数与独立期望数。",
      steps: [
        `左区重组数为 ${singleL} + ${dco} = ${left}，右区为 ${singleR} + ${dco} = ${right}。`,
        `两区独立时，预计双交换型有 ${left} × ${right} ÷ ${n} = ${fmt(expected)} 个。`,
        `并发系数为实测数与期望数之比，干涉 I = 1 − ${dco} ÷ ${fmt(expected)} ≈ ${answer.toFixed(2)}。`,
      ],
    };
  },

  "C05-U07": (random) => {
    // 总数取 2000 的倍数，单个互惠类的期望数最多有两位小数。
    const n = 2000 * draw(random, 1, 4);
    const l = draw(random, 5, 20);
    const r = draw(random, 5, 20);
    const interference = draw(random, 0, 9) / 10;
    const [parent, , , double] = predictThree(n, l / 100, r / 100, 1 - interference);
    const answer = round2(parent / 2);
    return {
      guide: [
        amount(
          "暂不计干涉，若两区独立，双交换期望有多少个？",
          (n * l * r) / 10000,
          "个",
          [0, 1],
          "两个重组率同时化成小数后相乘，再乘后代总数。",
          `独立期望为 ${n} × ${l}% × ${r}% = ${fmt((n * l * r) / 10000)} 个。`,
          1,
        ),
        amount(
          "考虑题中的干涉后，双交换期望有多少个？",
          round2(double),
          "个",
          [0, 1],
          "干涉系数 I 表示相对独立期望减少的比例。",
          `并发系数为 1 − ${interference} = ${fmt(1 - interference)}，期望数为 ${fmt((n * l * r) / 10000)} × ${fmt(1 - interference)} = ${fmt(double)} 个。`,
          2,
        ),
      ],
      proof: resultParts(
        "把亲本型再拆成两种等频配子",
        "个",
        [
          ["ABC", answer],
          ["abc", answer],
          ["仅左区", round2((n * l) / 100 - double)],
          ["仅右区", round2((n * r) / 100 - double)],
          ["双交换", round2(double)],
        ],
        [0],
      ),
      pitfalls: [
        [parent, "两个互惠的亲本型合在一起才是全部亲本型。题目只问其中一种。"],
        [(n - (n * (l + r)) / 100) / 2, "把两个单区重组率直接相加时，哪类子代被扣了两遍？"],
      ],
      figure: bars("相邻区间重组率", "%", [
        ["A—B", l],
        ["B—C", r],
      ]),
      prompt: `图序 A—B—C，亲本相为 ABC/abc。A—B 和 B—C 的重组率分别为 ${l}% 和 ${r}%，干涉 I 为 ${interference}。每对互惠类中的两种配子等频。${n} 个三点测交后代中，预计有多少个来自 ABC 配子？填精确值，期望数不取整。`,
      unit: "个",
      answer,
      tolerance: 0,
      hint: "从总数扣除两段的重组数时，留意双交换被扣了几次。",
      steps: [
        `双交换期望数为 ${n} × ${l}% × ${r}% × (1 − ${interference}) = ${fmt(double)}。`,
        `两区重组数分别为 ${n} × ${l}% = ${(n * l) / 100} 和 ${n} × ${r}% = ${(n * r) / 100}。`,
        `补回重复扣除的双交换，亲本型合计 ${n} − ${(n * l) / 100} − ${(n * r) / 100} + ${fmt(double)} = ${fmt(parent)} 个。`,
        `ABC 和 abc 等概率，ABC 一类预计有 ${fmt(parent)} ÷ 2 = ${answer} 个。`,
      ],
    };
  },

  "C14-U01": (random) => {
    const loci = draw(random, 2, 5);
    const copies = draw(random, 0, 2 * loci);
    const base = draw(random, 20, 40);
    const effect = draw(random, 2, 4);
    const height = base + effect * copies;
    const outcomes = 4 ** loci;
    const plants = outcomes * draw(random, 2, 9);
    const ways = choose(2 * loci, copies);
    const answer = (plants * ways) / outcomes;
    return {
      guide: [
        amount(
          `要长到 ${height} 厘米，需要几份增效拷贝？`,
          copies,
          "份",
          [0, 1, 2],
          "先去掉基础高度，再按每份贡献的高度折算。",
          `超过基础株高 ${height} − ${base} = ${height - base} 厘米，每份增加 ${effect} 厘米，所以需要 ${copies} 份。`,
        ),
        amount(
          `${loci} 个位点有 ${2 * loci} 个传递位置。恰好传入所需份数，有几种位置组合？`,
          ways,
          "种",
          [1, 2],
          "每个位点由两方各传一份。挑出携带增效拷贝的位置，不区分挑选顺序。",
          `从 ${2 * loci} 个不同位置中选出 ${copies} 个，组合数为 ${ways}。全选或全不选也各有一种组合。`,
        ),
      ],
      proof: resultParts(
        "增效拷贝按少于、等于、多于目标分组",
        "株",
        [
          [
            "少于 " + copies,
            (plants *
              Array.from({ length: copies }, (_, i) => choose(2 * loci, i)).reduce((s, v) => s + v, 0)) /
              outcomes,
          ],
          [height + " 厘米", answer],
          [
            "多于 " + copies,
            (plants *
              Array.from({ length: 2 * loci - copies }, (_, i) => choose(2 * loci, i)).reduce(
                (s, v) => s + v,
                0,
              )) /
              outcomes,
          ],
        ],
        [1],
      ),
      pitfalls: [
        [plants / outcomes, "同一高度可能有多种拷贝排列。检查是否只算了一种。"],
        [ways, "先分清排法数和期望株数，最后还需用到群体大小。"],
      ],
      figure: bars("株高条件", "厘米", [
        ["基础株高", base],
        ["每份增高", effect],
        ["目标株高", height],
      ]),
      prompt: `F₁ 在 ${loci} 个独立位点上各有一份增效和一份非增效拷贝，均按孟德尔规律分离。没有增效拷贝时株高 ${base} 厘米，每份增效拷贝增加 ${effect} 厘米，效应相加且无环境差异。F₁ 自交时配子随机结合。${plants} 株 F₂ 中，预计有多少株恰好高 ${height} 厘米？填整数。`,
      unit: "株",
      answer,
      tolerance: 0,
      hint: "先把目标株高换成增效拷贝数，再数有多少种传递组合能凑出这些拷贝。",
      steps: [
        `达到 ${height} 厘米需要 (${height} − ${base}) ÷ ${effect} = ${copies} 份增效拷贝。`,
        `${loci} 个位点共传递 ${2 * loci} 份拷贝，每份有一半机会增效，共有 2^${2 * loci} = ${outcomes} 种等可能的组合。`,
        `其中恰有 ${copies} 份增效的组合有 C(${2 * loci}, ${copies}) = ${ways} 种，预计 ${plants} × ${ways} ÷ ${outcomes} = ${answer} 株。`,
      ],
    };
  },

  "C14-U02": (random) => {
    const plants = 10 * draw(random, 20, 90);
    const count = draw(random, 1, 12);
    const ends = random() < 0.5 ? 1 : 2;
    const record = ends === 1 ? "达到重果亲本水平的有" : "达到轻果或重果亲本水平的合计有";
    const denominator = ends * plants;
    const answer = round2(effectiveLoci(plants, count, ends)!);
    return {
      guide: [
        decide(
          "这份记录统计了几个亲本极端？",
          ["只统计一端", "把两端合计"],
          ends === 1 ? 0 : 1,
          [1],
          "看记录里是否包含轻果亲本型。",
          ends === 1
            ? "只记录重果一端，可以直接用这一端的频率。"
            : "轻果和重果都计入记录。模型下两端等频，估计指定一端时要平分。",
        ),
        amount(
          "估计指定重果一端在 F₂ 中的频率，用小数或分数表示。",
          count / denominator,
          "",
          [0, 1],
          "把极端型总频率除以记录中包含的端数。",
          `指定一端的频率估计为 ${count} ÷ (${plants} × ${ends}) = ${count}/${denominator} ≈ ${(count / denominator).toFixed(6)}。`,
          6,
        ),
      ],
      proof: table(
        ends === 1 ? "单端记录直接估计单端频率" : "两端合计折算回单端",
        ["分子", "分母"],
        [
          ["原记录", [count, plants]],
          ["单端频率", [count, denominator + "*"]],
        ],
      ),
      pitfalls: [
        [
          effectiveLoci(plants, count, ends === 1 ? 2 : 1)!,
          "先检查记录是一个极端还是两个极端的合计。每个位点的 1/4 指指定的一端。",
        ],
        [answer * 2, "在 F₂ 中恢复一个指定纯合亲本型，每个位点需要从双方各得到一份。核对对数的底。"],
      ],
      figure: bars("果重记录", "株", [
        ["F₂ 总数", plants],
        [ends === 1 ? "重果端" : "轻重两端合计", count],
      ]),
      prompt: `重果纯系在各相关位点只含增效拷贝，轻果纯系只含非增效拷贝。两纯系的 F₁ 自交产生 ${plants} 株 F₂，其中${record} ${count} 株。假定位点独立分离，效应等量相加，两端亲本型都能准确辨认。用极端型频率估计分离位点数，保留两位小数。`,
      unit: "个",
      answer,
      tolerance,
      hint: "先辨认记录包含一端还是两端，再考虑一个位点恢复指定亲本纯合型的概率。",
      steps: [
        ends === 1
          ? `只统计重果端，单侧频率估计为 ${count}/${plants}。`
          : `两端理论上等频，单侧频率估计为 (${count}/${plants}) ÷ 2 = ${count}/${denominator}。`,
        `每个位点恢复指定亲本型的概率为 1/4，故用 (1/4)^n = ${count}/${denominator} 估计位点数 n。`,
        `取对数得 n = ln(${denominator}/${count}) ÷ ln(4) ≈ ${answer.toFixed(2)} 个。`,
      ],
    };
  },

  "C14-U03": (random) => {
    const additive = draw(random, 5, 25);
    const dominance = draw(random, 2, 10);
    const environment = draw(random, 11, 28);
    const mean = draw(random, 50, 90);
    const change = draw(random, 4, 14) * (random() < 0.5 ? -1 : 1);
    const selected = mean + change;
    const { total, response } = components(additive, dominance, environment, change);
    const answer = round2(mean + response);
    return {
      guide: [
        amount(
          "群体的表型方差为多少？",
          total,
          "平方克",
          [0, 1, 2],
          "把题中三个互不重复的方差分量合起来。",
          `加性、显性和环境方差相加，${additive} + ${dominance} + ${environment} = ${total} 平方克。`,
        ),
        amount(
          "预测选择响应时，用到的狭义遗传率是多少？",
          additive / total,
          "",
          [0, 1, 2],
          "表型方差放在分母。哪一项反映可加的遗传效应？",
          `只用加性方差作分子，h² = ${additive}/${total} ≈ ${(additive / total).toFixed(4)}。算响应时保留原分数。`,
          4,
        ),
      ],
      proof: resultBars(
        "子代均值在原群体与入选亲本之间",
        "克",
        [
          ["原群体", mean],
          ["入选亲本", selected],
          ["子代", answer],
        ],
        [2],
      ),
      pitfalls: [
        [response, "检查是否只算出了选择响应。题目问子代均值，还要考虑原群体的起点。"],
        [
          mean + ((additive + dominance) * change) / total,
          "预测响应时用狭义遗传率。核对分子中是否混入了显性方差。",
        ],
        [selected + response, "选择响应从哪一代的均值开始计算？检查起点是否误用了入选均值。"],
      ],
      figure: parts("果重方差分量", "平方克", [
        ["加性", additive],
        ["显性", dominance],
        ["环境", environment],
      ]),
      prompt: `某群体的平均果重为 ${mean} 克，入选亲本的平均果重为 ${selected} 克。表型方差仅由加性、显性和环境方差相加而成，三项依次为 ${additive}、${dominance}、${environment} 平方克。世代间环境可比，按单代线性选择模型预测子代平均果重，保留两位小数。`,
      unit: "克",
      answer,
      tolerance,
      hint: "用加性方差所占的比例估计选择响应，注意选择差的方向和子代均值的起点。",
      steps: [
        `表型方差为 ${additive} + ${dominance} + ${environment} = ${total} 平方克，狭义遗传率为 ${additive}/${total}。`,
        `选择差为 ${selected} − ${mean} = ${change} 克。`,
        `原群体均值加上预期响应，得到子代均值 ${mean} ${change < 0 ? "−" : "+"} ${Math.abs(change)} × ${additive}/${total} ≈ ${answer.toFixed(2)} 克。`,
      ],
    };
  },

  "C17-U01": (random) => {
    const AA = draw(random, 25, 50);
    const aa = draw(random, 10, 24);
    const Aa = 100 - AA - aa;
    const migrant = draw(random, 5, 35);
    const share = 2 * draw(random, 3, 18);
    const copies = 2 * sum([AA, Aa, aa]);
    const local = alleleFrequency(AA, Aa, aa)!;
    const answer = round2(100 * mixFrequency(local, migrant / 100, share / 100));
    return {
      guide: [
        amount(
          "本地个体中，A 一共有多少份拷贝？",
          2 * AA + Aa,
          "份",
          [0, 1],
          "AA 和 Aa 对 A 的计数贡献不同。",
          `每个 AA 贡献两份，每个 Aa 贡献一份，共 2 × ${AA} + ${Aa} = ${2 * AA + Aa} 份。`,
        ),
        amount(
          "合并前，本地配子中 A 占百分之多少？",
          (100 * (2 * AA + Aa)) / copies,
          "%",
          [0, 1, 2],
          "分母是群体中这个位点的全部拷贝数。",
          `本地共 2 × (${AA} + ${Aa} + ${aa}) = ${copies} 份拷贝，A 占 ${2 * AA + Aa} ÷ ${copies} × 100% = ${fmt(100 * local)}%。`,
          1,
        ),
      ],
      proof: table(
        "两地对合并配子库的 A 贡献",
        ["来源权重", "当地 A", "贡献"],
        [
          ["本地", [100 - share + "%", round2(local * 100) + "%", round2(local * (100 - share)) + "%*"]],
          ["外地", [share + "%", migrant + "%", round2((migrant * share) / 100) + "%*"]],
        ],
      ),
      pitfalls: [
        [100 * local, "这是本地合并前的频率。检查外地配子是否也贡献了 A。"],
        [(100 * local + migrant) / 2, "只有两地各占一半时才能直接取平均。核对配子来源的权重。"],
      ],
      figure: parts("本地基因型计数", "个", [
        ["AA", AA],
        ["Aa", Aa],
        ["aa", aa],
      ]),
      prompt: `本地二倍体群体某常染色体位点的基因型计数为 AA ${AA} 个、Aa ${Aa} 个、aa ${aa} 个。本地配子中的 A 频率与该群体相同。合并配子库中 ${share}% 来自外地，其余来自本地。外地配子中 A 占 ${migrant}%。合并后 A 的频率是多少？${exactPercent}`,
      unit: "%",
      answer,
      tolerance: 0,
      hint: "先按拷贝数算出本地频率，再用两个来源各自贡献的配子份额加权。",
      steps: [
        `本地共有 2 × (${AA} + ${Aa} + ${aa}) = ${copies} 份拷贝，其中 A 有 2 × ${AA} + ${Aa} = ${2 * AA + Aa} 份。`,
        `本地 A 频率为 ${2 * AA + Aa}/${copies} = ${fmt(local * 100)}%，本地配子占合并配子库的 ${100 - share}%。`,
        `合并后的 A 频率为 ${100 - share}% × ${fmt(local * 100)}% + ${share}% × ${migrant}% = ${answer}%。`,
      ],
    };
  },

  "C17-U02": (random) => {
    const qPercent = draw(random, 5, 85);
    const aaPercent = (qPercent * qPercent) / 100;
    const q = Math.sqrt(aaPercent / 100);
    const [, heterozygote, recessive] = proportions(1 - q);
    const answer = round2((100 * heterozygote) / (1 - recessive));
    return {
      guide: [
        amount(
          "全群体中等位基因 a 的频率为百分之多少？",
          qPercent,
          "%",
          [0],
          "平衡时 aa 所占比例等于 a 频率的平方，先把百分数化为比例。",
          `q = √(${aaPercent}/100) = ${qPercent / 100}，换成百分数为 ${qPercent}%。`,
        ),
        amount(
          "至少含一份 A 的个体占整个群体的百分之多少？",
          (10000 - qPercent * qPercent) / 100,
          "%",
          [0, 1],
          "只有一种基因型会被排除在这次统计之外。",
          `从全体中去掉 aa，保留 AA 和 Aa，共占 100% − ${aaPercent}% = ${(100 - aaPercent).toFixed(2)}%。`,
          2,
        ),
      ],
      proof: resultParts(
        "全群体拆分，分母只保留 AA 和 Aa",
        "%",
        [
          ["AA", round2(100 * (1 - q) ** 2)],
          ["Aa", round2(100 * heterozygote)],
          ["aa", aaPercent],
        ],
        [0, 1],
      ),
      pitfalls: [
        [100 * heterozygote, "检查是否仍以全群体作分母。只在含 A 的个体中比较时，要排除 aa。"],
        [qPercent, "核对目标是一个等位基因的频率，还是符合条件的个体中杂合子的比例。"],
      ],
      figure: pairs("平衡群体的统计范围", [
        ["全群体中 aa", `${aaPercent}%`],
        ["考察对象", "至少一份 A"],
      ]),
      prompt: `某常染色体位点只有 A 和 a，群体处于哈迪–温伯格平衡。已知 aa 占全群体的 ${aaPercent}%。在至少含一份 A 的个体中，Aa 占多少？${roundedPercent}`,
      unit: "%",
      answer,
      tolerance,
      hint: "先由 aa 的比例求等位基因频率，最后把分母限定在题目指定的个体中。",
      steps: [
        `平衡时 aa 的比例为 a 频率的平方，所以 a 频率为 √(${aaPercent}%) = ${qPercent}%，A 频率为 ${100 - qPercent}%。`,
        `Aa 占全群体的 2 × ${100 - qPercent}% × ${qPercent}% = ${fmt(100 * heterozygote)}%。`,
        `含 A 的个体占 100% − ${aaPercent}% = ${fmt(100 - aaPercent)}%，其中 Aa 占 ${fmt(100 * heterozygote)}% ÷ ${fmt(100 - aaPercent)}% ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },

  "C17-U03": (random) => {
    const low = 2 * draw(random, 1, 24);
    const high = 2 * draw(random, 26, 49);
    const [f, m] = random() < 0.5 ? [low, high] : [high, low];
    const { female, male } = xPath(f / 100, m / 100, 1);
    const answer = round2(100 * female[1] * male[1]);
    return {
      guide: [
        amount(
          "第 1 代雌性的 X 上，a 占百分之多少？",
          (f + m) / 2,
          "%",
          [0, 1],
          "雌性后代从双亲各获得一条 X。",
          `两种来源各占一半，频率为 (${f}% + ${m}%) ÷ 2 = ${(f + m) / 2}%。`,
        ),
        decide(
          "第 1 代雄性的 X 全部来自哪一组？",
          ["第 0 代雌性", "第 0 代雄性"],
          0,
          [0, 1],
          "先判断父方给雄性后代传了哪条性染色体。",
          `父方提供 Y，雄性后代的 X 来自母方，所以第 1 代雄性的 a 频率是 ${f}%。`,
        ),
      ],
      proof: table(
        "第二代雌性从第一代双亲各得一条 X",
        ["雌性 a", "雄性 a"],
        [
          ["第 0 代", [f + "%", m + "%"]],
          ["第 1 代", [(f + m) / 2 + "%*", f + "%*"]],
        ],
      ),
      pitfalls: [
        [(f * m) / 100, "若直接相乘最初两性频率，得到的是哪一代雌性的 aa 比例？"],
        [100 * female[1] ** 2, "第一代雌雄的频率尚未相等。核对父方传来的 X 来自哪一组。"],
      ],
      figure: bars("第 0 代 X 上的 a 频率", "%", [
        ["雌性", f],
        ["雄性", m],
      ]),
      prompt: `某群体雌性为 XX，雄性为 XY。等位基因 a 位于 X 染色体的非假常染色体区。第 0 代雌性和雄性的 X 上，a 的频率分别为 ${f}% 和 ${m}%。假定随机交配、正常分离、配子贡献无偏且无其他进化作用。第 2 代雌性中 aa 占多少？${exactPercent}`,
      unit: "%",
      answer,
      tolerance: 0,
      hint: "分别追踪第 1 代雌雄两组的 X 来源，再看第 2 代雌性得到的两条 X 来自哪两组。",
      steps: [
        `第 1 代雄性的 X 全来自母方，a 频率为 ${f}%。`,
        `第 1 代雌性从父母双方各获得一条 X，a 频率为 (${f}% + ${m}%) ÷ 2 = ${fmt(100 * female[1])}%。`,
        `第 2 代雌性两条 X 都带 a 的概率为 ${fmt(100 * female[1])}% × ${fmt(100 * male[1])}% = ${answer}%。`,
      ],
    };
  },

  "C17-U04": (random) => {
    const size = draw(random, 2, 12);
    const frequency = draw(random, 4, 25);
    const copies = 2 * size;
    const absent = (1 - frequency / 100) ** copies;
    const answer = round2(100 * (1 - absent));
    return {
      guide: [
        amount(
          "建群时共独立抽取多少份等位基因拷贝？",
          copies,
          "份",
          [1],
          "这是常染色体位点，每个二倍体有两份。",
          `${size} 个二倍体共 2 × ${size} = ${copies} 份拷贝。`,
        ),
        amount(
          "全部抽取都没有得到 A 的概率是多少？用小数表示。",
          absent,
          "",
          [0, 1],
          "把每次落空的概率连乘，次数等于拷贝数。",
          `一次落空的概率为 ${(100 - frequency) / 100}，全部落空的概率为 ${(100 - frequency) / 100}^${copies} ≈ ${absent.toFixed(6)}。`,
          6,
        ),
      ],
      proof: resultParts(
        "全部落空与至少保留一份互为补集",
        "%",
        [
          ["全部落空", round2(100 - answer)],
          ["至少一份", answer],
        ],
        [1],
      ),
      pitfalls: [
        [100 * absent, "核对问题问的是落空还是至少保留一份。两者为互补事件。"],
        [
          100 * (1 - (1 - frequency / 100) ** size),
          "每个二倍体贡献两份该位点的拷贝。检查指数是否只用了个体数。",
        ],
      ],
      figure: path("建群抽样条件", [
        ["来源群体", `A 占 ${frequency}%`],
        ["新群体", `${size} 个二倍体`],
      ]),
      prompt: `来源群体的常染色体上，中性等位基因 A 的频率为 ${frequency}%。新群体由 ${size} 个二倍体组成，假定该位点的每份拷贝都从来源群体独立抽取。建群时至少有一份 A 的概率是多少？${roundedPercent}`,
      unit: "%",
      answer,
      tolerance,
      hint: "先数新群体中的拷贝总数，从一份 A 也没有的情况入手。",
      steps: [
        `${size} 个二倍体共抽取 2 × ${size} = ${copies} 份拷贝。`,
        `每次未抽到 A 的概率为 100% − ${frequency}% = ${100 - frequency}%，全部落空的概率为 (${100 - frequency}%)^${copies}。`,
        `至少抽到一份 A 的概率为 1 − (${100 - frequency}%)^${copies} ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },

  "C17-U05": (random) => {
    const q = draw(random, 1, 9) / 10;
    const fitness = [draw(random, 5, 9) / 10, 1, draw(random, 0, 9) / 10];
    const initial = proportions(1 - q);
    const weighted = initial.map((v, i) => v * fitness[i]);
    const { avg, q: next } = nextFrequency(q, fitness)!;
    const answer = round2(100 * next);
    const show = (v: number) => fmt(v, 3);
    return {
      guide: [
        amount(
          "选择前，杂合子占全部合子的比例是多少？",
          +initial[1].toFixed(2),
          "",
          [1],
          "A 和 a 可以沿两个不同的亲本方向组合。",
          `Aa 的初始比例为 2 × ${fmt(1 - q)} × ${q} = ${show(initial[1])}。`,
          2,
        ),
        amount(
          "三种基因型的初始比例各乘以其相对适合度，再相加。群体平均适合度是多少？",
          +avg.toFixed(3),
          "",
          [0, 1, 2],
          "对每类分别求比例与适合度的乘积，再合并三项。",
          `按 AA、Aa、aa 的顺序加权，平均适合度为 ${weighted.map(show).join(" + ")} = ${show(avg)}。`,
          3,
        ),
      ],
      proof: table(
        "先按适合度加权，再数 a 的贡献",
        ["选择前", "加权后", "贡献给 a"],
        ["AA", "Aa", "aa"].map((name, j) => [
          name,
          [show(initial[j]), show(weighted[j]), show((weighted[j] * j) / 2) + (j ? "*" : "")],
        ]),
      ),
      pitfalls: [
        [100 * (weighted[2] + weighted[1] / 2), "检查是否遗漏了归一化。加权后的总贡献一般不再等于一。"],
        [(100 * (weighted[2] + weighted[1])) / avg, "杂合子会传出两种等位基因。核对计入 a 的份额。"],
      ],
      figure: bars("基因型相对适合度", "", [
        ["AA", fitness[0]],
        ["Aa", fitness[1]],
        ["aa", fitness[2]],
      ]),
      prompt: `某常染色体位点只有 A 和 a。选择前合子呈随机结合比例，a 频率为 ${fmt(q * 100)}%。AA、Aa、aa 的相对适合度依次为 ${fitness.join("、")}。假定两性所受选择相同，正常分离且无其他进化作用。选择后的配子库中 a 的频率是多少？${roundedPercent}`,
      unit: "%",
      answer,
      tolerance,
      hint: "先按适合度给三类基因型加权，再判断杂合子的贡献中有多少应计入 a。",
      steps: [
        `A 和 a 的频率分别为 ${fmt(1 - q)} 和 ${q}，按随机结合计算，AA、Aa、aa 依次占 ${initial.map(show).join("、")}。`,
        `各类比例乘以对应适合度，总贡献为 ${weighted.map(show).join(" + ")} = ${show(avg)}。`,
        `取 aa 的全部贡献和 Aa 的一半贡献，除以总贡献，得 a 的频率为 (${show(weighted[2])} + ${show(weighted[1])} ÷ 2) ÷ ${show(avg)} ≈ ${answer.toFixed(2)}%。`,
      ],
    };
  },
};

export const mappingTitles: Record<string, string> = {
  "C05-U01": "双亲组合与纯合子比例",
  "C05-U03": "四类测交计数估图距",
  "C05-U04": "三点测交两段图距之和",
  "C05-U05": "单区重组与双交换干涉",
  "C05-U07": "干涉下单类亲本型期望数",
  "C14-U01": "指定株高的预期株数",
  "C14-U02": "果重极端型估计位点数",
  "C14-U03": "方差分量与子代平均果重",
  "C17-U01": "两地配子合并后的频率",
  "C17-U02": "平衡群体的条件杂合率",
  "C17-U03": "第二代雌性伴性纯合率",
  "C17-U04": "建群时等位基因保留概率",
  "C17-U05": "适合度与选择后配子频率",
};
