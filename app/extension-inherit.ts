import { amount, decide } from "./guide.ts";
import * as graph from "./frame-kit.ts";
import { int, pairs, path, pick, tol, type Variants } from "./variant-kit.ts";

const exact = (answer: number, unit: string) => ({ answer, unit, tolerance: 0 });
const percentage = "填百分号前的数，结果为整数。";

export const inheritExtras: Variants = {
  "C01-U03": {
    title: "由重组率反推单类期望数",
    make(r) {
      const n = 100 * int(r, 2, 9),
        rate = 2 * int(r, 1, 25),
        target = pick(r, ["Ab", "aB"]),
        total = (n * rate) / 100;
      return {
        prompt: `模拟测交表按配子组合记名，亲本型为 AB 和 ab。模型重组率为 ${rate}%，两类重组型等可能，各型记录机会相同。共 ${n} 条记录，单独一类 ${target} 的期望条数是多少？填整数。`,
        figure: pairs("测交表条件", [
          ["亲本型", "AB、ab"],
          ["重组率", rate + "%"],
          ["记录", n + " 条"],
          ["所求类别", target],
        ]),
        ...exact(total / 2, "条"),
        guide: [
          amount(
            `把 ${target} 和另一类重组型放在一起，期望有多少条记录？`,
            total,
            "条",
            [1, 2],
            "题给的重组率覆盖所有重组型，先按全表记录数计算。",
            `Ab 和 aB 合计的期望数为 ${n} × ${rate}% ＝ ${total} 条。`,
          ),
        ],
        proof: graph.parts(
          "两类重组记录的期望分配",
          "条",
          [
            ["Ab", total / 2],
            ["aB", total / 2],
          ],
          [target === "Ab" ? 0 : 1],
        ),
        pitfalls: [[total, "检查所求是一类还是全部重组记录。"]],
        hint: "重组率包含两类记录，先找出这两类的名称。",
        steps: [
          `Ab 与 aB 都是重组型，合计期望有 ${n} × ${rate}% ＝ ${total} 条。`,
          `两类等可能，${target} 的期望数为 ${total} ÷ 2 ＝ ${total / 2} 条。`,
        ],
      };
    },
  },
  "C01-U04": {
    title: "按轮次计算中间格积累量",
    make(r) {
      const n = 16 * int(r, 2, 10),
        rate = 25 * int(r, 1, 3),
        first = (n * rate) / 100,
        second = (n - first) / 2;
      return {
        prompt: `用 P → I → Z 三格表示单向通路。起初 P 有 ${n} 枚筹码，另两格为空。首轮 P 的 ${rate}% 移入 I，I 到 Z 暂时阻断。次轮按轮初数量同时移动，P 的一半移入 I，I 的四分之一移入 Z。每枚每轮最多移动一次。次轮结束时 I 有多少枚？填整数。`,
        figure: path("两轮转移", [
          ["起初", `P 有 ${n} 枚`],
          ["首轮", `P → I 转 ${rate}%，I → Z 暂停`],
          ["次轮", "P 转一半，I 转四分之一"],
        ]),
        ...exact((3 * first) / 4 + second, "枚"),
        guide: [
          amount(
            "次轮刚开始时，I 格中有多少枚筹码？",
            first,
            "枚",
            [0, 1],
            "首轮只看从 P 移入的数量，留意通往 Z 的路径是否开放。",
            `首轮没有筹码离开 I，所以次轮开始时 I 中有 ${n} × ${rate}% ＝ ${first} 枚。`,
          ),
          amount(
            "次轮中，有多少枚筹码从 I 移到 Z？",
            first / 4,
            "枚",
            [0, 1, 2],
            "按轮初数量计算。刚从 P 来的筹码本轮已经移动过一次。",
            `只有次轮开始时的 ${first} 枚参与转出，移到 Z 的有 ${first} × 1/4 ＝ ${first / 4} 枚。`,
          ),
        ],
        proof: graph.table(
          "逐轮核对筹码守恒",
          ["P（枚）", "I（枚）", "Z（枚）"],
          [
            ["首轮末", [n - first, first, 0]],
            ["次轮末", [second, (3 * first) / 4 + second + "*", first / 4]],
          ],
        ),
        pitfalls: [
          [first + second, "检查次轮是否有旧筹码离开中间格。"],
          [(3 * (first + second)) / 4, "检查次轮新到的筹码是否也被移走了一部分。"],
        ],
        hint: "先写出次轮开始时 P 和 I 的数量。新到 I 的筹码本轮还能移走吗？",
        steps: [
          `首轮 I 收到 ${n} × ${rate}% ＝ ${first} 枚，P 余 ${n - first} 枚。`,
          `次轮 I 的旧筹码留下 ${first} × 3/4 ＝ ${(3 * first) / 4} 枚，P 又送来 ${n - first} ÷ 2 ＝ ${second} 枚。`,
          `新到的筹码本轮不再移动。I 共有 ${(3 * first) / 4} + ${second} ＝ ${(3 * first) / 4 + second} 枚。`,
        ],
      };
    },
  },
  "C01-U05": {
    title: "从等位基因频率还原杂合数",
    make(r) {
      const n = 20 * int(r, 3, 10),
        freq = 5 * int(r, 8, 12),
        aa = (n * int(r, 4, 7)) / 20,
        copies = (2 * n * (100 - freq)) / 100,
        answer = copies - 2 * aa;
      return {
        prompt: `图册收录了 ${n} 株二倍体植物，常染色体某位点只有 A 和 a。按全部拷贝计算，A 的频率恰为 ${freq}%。图册中 aa 植株有 ${aa} 株。Aa 植株有多少株？填整数。`,
        figure: pairs("群体记录", [
          ["总数", n + " 株"],
          ["A 的频率", freq + "%"],
          ["aa", aa + " 株"],
        ]),
        ...exact(answer, "株"),
        guide: [
          amount(
            "全图册中，小写 a 一共有多少份拷贝？",
            copies,
            "份",
            [0, 1],
            "先由 A 的频率求出 a 的频率，再从每株两份的总拷贝中分配。",
            `a 的频率为 100% − ${freq}% ＝ ${100 - freq}%，共有 2 × ${n} × ${100 - freq}% ＝ ${copies} 份 a。`,
          ),
        ],
        proof: graph.path(
          "从 a 的拷贝还原 Aa 株数",
          [
            ["全部 a", copies + " 份"],
            ["aa 中的 a", 2 * aa + " 份"],
            ["Aa 中的 a", answer + " 份"],
            ["杂合植株", answer + " 株"],
          ],
          [3],
        ),
        pitfalls: [[copies - aa, "检查扣除 aa 时每株应扣几份 a。"]],
        hint: "先数小写 a 的全部拷贝，再扣除纯合个体中的 a。",
        steps: [
          `a 的频率为 ${100 - freq}%，全部 ${2 * n} 份拷贝中有 ${2 * n} × ${100 - freq}% ＝ ${copies} 份 a。`,
          `aa 占去 2 × ${aa} ＝ ${2 * aa} 份 a。其余每份各对应一株 Aa，共 ${copies} − ${2 * aa} ＝ ${answer} 株。`,
        ],
      };
    },
  },
  "C02-U01": {
    title: "由测交比例还原杂合份额",
    make(r) {
      const rate = int(r, 1, 24) * 2;
      return {
        prompt: `亲本卡只有 AA 和 Aa 两种，每张被抽到的机会相同。每次抽一张，与固定的 aa 配对生成一个模拟子代。正常分离、随机受精、各型等存活。已知子代为 aa 的理论概率恰为 ${rate}%。亲本卡中 Aa 占百分之多少？${percentage}`,
        figure: pairs("随机配对", [
          ["亲本卡", "AA 或 Aa"],
          ["固定一方", "aa"],
          ["子代 aa 概率", rate + "%"],
        ]),
        ...exact(2 * rate, "%"),
        guide: [
          decide(
            `设 Aa 卡的比例为 x，哪条等式能解释子代中 ${rate}% 的 aa？`,
            [`x × 1/2 ＝ ${rate}%`, `x × 1/4 ＝ ${rate}%`],
            0,
            [0, 1, 2],
            "先看 AA 卡能否产生 aa，再想固定的 aa 一方传出 a 的概率。",
            "AA 卡无法产生 aa。抽到 Aa 卡时，这一方有一半机会传 a，固定的 aa 一方必传 a，故要用 x 乘 1/2。",
          ),
        ],
        proof: graph.path(
          "由子代概率反推卡片比例",
          [
            ["aa 概率", rate + "%"],
            ["给定 Aa 卡", "aa 概率为 1/2"],
            ["Aa 卡占比", 2 * rate + "%"],
          ],
          [2],
        ),
        pitfalls: [[rate, "检查抽到 Aa 卡是否一定得到 aa 子代。"]],
        hint: "先分别考虑抽到两种卡时，子代为 aa 的机会。",
        steps: [
          "AA × aa 不产生 aa。Aa × aa 的子代有一半为 aa。",
          `设 Aa 卡占比为 x，则 x × 1/2 ＝ ${rate}%。因此 x ＝ ${2 * rate}%。这是由理论概率反推的卡片占比。`,
        ],
      };
    },
  },
  "C02-U04": {
    title: "外显不全时恰显一种标志的期望数",
    make(r) {
      const n = 64 * int(r, 2, 10),
        rate = 25 * int(r, 1, 3),
        a = (3 * rate) / 25,
        answer = (n * (a + 3 * (16 - a))) / 64;
      return {
        prompt: `模拟 AaBb × AaBb 的 ${n} 张子代卡。两位点独立，正常分离、随机受精，各型等存活。每种含 A 的双位点基因型均有 ${rate}% 的概率显示星形，aa 从不显示星形。含 B 必显示圆形，bb 不显示圆形。恰好显示一种标志的期望卡数是多少？填整数。`,
        figure: pairs("标志显示规则", [
          ["双亲", "AaBb × AaBb"],
          ["含 A 时显示星形", rate + "%"],
          ["含 B 时显示圆形", "一定"],
          ["子代", n + " 张"],
        ]),
        ...exact(answer, "张"),
        guide: [
          amount(
            "先不管圆形，全部子代卡中期望有多少张显示星形？",
            (n * a) / 16,
            "张",
            [0, 1, 3],
            "先从 Aa × Aa 中找出含 A 的比例，再用星形的显示概率筛一次。",
            `含 A 的占 3/4，其中 ${rate}% 显示星形。期望有 ${n} × 3/4 × ${rate}% ＝ ${(n * a) / 16} 张显示星形。`,
          ),
          amount(
            "期望有多少张卡只显示圆形？",
            (n * 3 * (16 - a)) / 64,
            "张",
            [0, 1, 2, 3],
            "从全部不显示星形的卡中找含 B 的。带 A 却没显示星形的卡也要保留。",
            `不显示星形的卡期望有 ${n} − ${(n * a) / 16} ＝ ${(n * (16 - a)) / 16} 张，其中含 B 的占 3/4。只有圆形的期望数为 ${(n * (16 - a)) / 16} × 3/4 ＝ ${(n * 3 * (16 - a)) / 64} 张。`,
          ),
        ],
        proof: graph.parts(
          "单标志卡期望共 " + answer + " 张",
          "张",
          [
            ["只有星形", (n * a) / 64],
            ["只有圆形", (n * 3 * (16 - a)) / 64],
          ],
          [0, 1],
        ),
        pitfalls: [[(n * 6) / 16, "检查含 A 的子代是否一定显示星形。"]],
        hint: "没有星形也可能带 A。把只有星形和只有圆形分开计算。",
        steps: [
          `出现星形的概率为 3/4 × ${rate}% ＝ ${a}/16，不出现为 ${16 - a}/16。出现圆形的概率为 3/4。`,
          `只有星形的概率为 ${a}/16 × 1/4，只有圆形的概率为 ${16 - a}/16 × 3/4。`,
          `两类互斥，合计期望 ${n} × (${a} + ${16 - a} × 3)/64 ＝ ${answer} 张。`,
        ],
      };
    },
  },
  "C02-U05": {
    title: "至少命中一次所需的最少次数",
    make(r) {
      const d = pick(r, [2, 4]),
        goal = pick(r, d === 2 ? [50, 60, 70, 75, 80, 85, 90] : [50, 55, 60, 65, 70, 75]);
      let n = 1;
      while (100 * (d - 1) ** n > (100 - goal) * d ** n) n++;
      const chance = (k: number) => `${d ** k - (d - 1) ** k}/${d ** k}`;
      return {
        prompt: `课堂转盘每次命中目标的概率为 1/${d}，各次独立。预先定好转动次数，要使至少命中一次的概率达到或超过 ${goal}%，最少转多少次？填整数。`,
        figure: pairs("转盘条件", [
          ["单次命中", `1/${d}`],
          ["至少一次的概率下限", goal + "%"],
        ]),
        ...exact(n, "次"),
        guide: [
          amount(
            `至少命中一次的概率不能低于 ${goal}%，那么全不中的概率最多是百分之多少？`,
            100 - goal,
            "%",
            [1],
            "至少命中一次和一次也不中互为补集，留意恰好达到下限的情况。",
            `两种情况的概率合计为 100%，全不中的概率至多为 100% − ${goal}% ＝ ${100 - goal}%，等于上限也符合要求。`,
          ),
        ],
        proof: graph.table(
          "相邻次数与 " + goal + "% 下限比较",
          ["至少一次", "是否达标"],
          [
            [n - 1 + " 次", [chance(n - 1), "否"]],
            [n + " 次", [chance(n), "是*"]],
          ],
        ),
        pitfalls: [[n + 1, "检查少转一次是否已达到下限，恰好相等也达标。"]],
        hint: "用一次都不中的概率反推，并检查少转一次能否达标。",
        steps: [
          `转 k 次全不中的概率为 (${d - 1}/${d})^k，至少命中一次的概率为 1 − (${d - 1}/${d})^k，随次数递增。`,
          `转 ${n - 1} 次时为 ${chance(n - 1)}，低于 ${goal}%。转 ${n} 次时为 ${chance(n)}，已达到或超过 ${goal}%。`,
          `因此最少转 ${n} 次。`,
        ],
      };
    },
  },
  "C02-U06": {
    title: "比例不变时的卡方值",
    make(r) {
      const e = 10 * int(r, 2, 8),
        delta = int(r, 1, 8),
        scale = int(r, 2, 6),
        answer = Math.round((200 * scale * delta ** 2) / e) / 100;
      return {
        prompt: `甲表两类计数为 ${e + delta} 和 ${e - delta}。另一批独立观察的乙表中，两类计数分别恰为甲表对应计数的 ${scale} 倍。两表均按预先给定的 1∶1 模型计算未校正的 Pearson χ²。乙表的 χ² 是多少？中间不取整，最后保留两位小数。`,
        figure: pairs("两表关系", [
          ["甲表第一类", e + delta],
          ["甲表第二类", e - delta],
          ["乙表各类", scale + " 倍"],
          ["理论比", "1∶1"],
        ]),
        answer,
        unit: "无量纲",
        tolerance: tol(),
        guide: [
          amount(
            "按理论比，乙表的每一类期望数是多少？",
            e * scale,
            "个",
            [0, 1, 2, 3],
            "由甲表换算出乙表总数，再按两类的理论权重分配。",
            `乙表两类等权，每类的期望数为 (${e + delta} + ${e - delta}) × ${scale} ÷ 2 ＝ ${e * scale} 个。`,
          ),
          amount(
            "乙表第一类的实测数与期望数之差的平方是多少？",
            (delta * scale) ** 2,
            "个²",
            [0, 2],
            "先把第一类的实测数换成乙表的计数，再与乙表的期望数比较。",
            `乙表第一类实测 ${e + delta} × ${scale} ＝ ${(e + delta) * scale} 个，偏差平方为 (${(e + delta) * scale} − ${e * scale})² ＝ ${(delta * scale) ** 2} 个²。`,
          ),
        ],
        proof: graph.table(
          "乙表 χ² ≈ " + answer.toFixed(2),
          ["每格期望数", "偏差平方", "单格贡献"],
          [
            ["甲表", [e, delta ** 2, delta ** 2 + "/" + e]],
            ["乙表", [e * scale, (delta * scale) ** 2, (delta * scale) ** 2 + "/" + e * scale + "*"]],
          ],
        ),
        pitfalls: [
          [Math.round((200 * delta ** 2) / e) / 100, "检查比例不变时，计数偏差和期望数是否也保持不变。"],
          [Math.round((200 * (scale * delta) ** 2) / e) / 100, "检查乙表的期望数是否也按相同倍数放大。"],
        ],
        hint: "计数同倍放大后，偏差的平方与期望数各变为原来的多少倍？",
        steps: [
          `甲表每格期望为 ${e}，偏差分别为 +${delta} 和 −${delta}，甲表 χ² ＝ 2 × ${delta}² / ${e}。`,
          `乙表偏差平方变为 ${scale ** 2} 倍，期望数变为 ${scale} 倍，每格贡献因此变为 ${scale} 倍。`,
          `乙表 χ² ＝ ${scale} × 2 × ${delta}² / ${e} ≈ ${answer.toFixed(2)}。`,
        ],
      };
    },
  },
  "C03-U03": {
    title: "由参照色反推合并色期望数",
    make(r) {
      const dominant = pick(r, [false, true]),
        unit = int(r, 5, 24),
        ref = 3 * unit,
        weight = dominant ? 12 : 4;
      const rule = dominant
        ? "含 A 一律白色，aa 且含 B 为黄色，aabb 为绿色"
        : "bb 一律白色，aa 且含 B 为黄色，同时含 A 和 B 为绿色";
      return {
        prompt: `模拟 AaBb × AaBb，两位点独立，正常分离、随机受精，各型等存活。${rule}。表中黄色的理论期望数为 ${ref} 株。同一张表中白色的期望数是多少株？填整数。`,
        figure: pairs("颜色归类", [
          ["双亲", "AaBb × AaBb"],
          ["白色条件", dominant ? "含 A" : "bb"],
          ["黄色条件", "aa 且含 B"],
          ["黄色期望", ref + " 株"],
        ]),
        ...exact(weight * unit, "株"),
        guide: [
          amount(
            "把全部子代按理论比例分成 16 份，平均每份期望有多少株？",
            unit,
            "株",
            [0, 2, 3],
            "先看黄色条件。aa 和含 B 在各自的四个等权格中各占几格？",
            `黄色占 1/4 × 3/4 ＝ 3/16，${ref} 株对应三份，每份期望有 ${ref} ÷ 3 ＝ ${unit} 株。`,
          ),
          amount(
            `按本题“${dominant ? "含 A" : "bb"}”的白色条件，16 份中白色共占几份？`,
            weight,
            "份",
            [0, 1],
            "只要满足白色条件，另一个位点的两类表现都要保留。",
            dominant
              ? "含 A 的两类为 A_B_ 和 A_bb，共占 9 + 3 ＝ 12 份。"
              : "满足 bb 的两类为 A_bb 和 aabb，共占 3 + 1 ＝ 4 份。",
          ),
        ],
        proof: graph.parts(
          "白色期望共 " + weight * unit + " 株",
          "株",
          dominant
            ? [
                ["A_B_", 9 * unit],
                ["A_bb", 3 * unit],
              ]
            : [
                ["A_bb", 3 * unit],
                ["aabb", unit],
              ],
          [0, 1],
        ),
        pitfalls: [[dominant ? 9 * unit : 3 * unit, "检查是否还有另一类基因型也符合白色条件。"]],
        hint: "先把四类按颜色合并。黄色的期望数对应几份？",
        steps: [
          "A_B_、A_bb、aaB_、aabb 的理论份数依次为 9、3、3、1，下划线表示另一份不限。",
          `黄色 aaB_ 占 3 份，每份期望 ${ref} ÷ 3 ＝ ${unit} 株。`,
          `白色合并${dominant ? " A_B_ 与 A_bb，占 9 + 3" : " A_bb 与 aabb，占 3 + 1"} ＝ ${weight} 份，期望 ${weight} × ${unit} ＝ ${weight * unit} 株。`,
        ],
      };
    },
  },
  "C03-U04": {
    title: "由不互补对数反推群大小",
    make(r) {
      const a = int(r, 2, 5),
        b = int(r, 2, 5),
        c = int(r, 1, 8);
      const pairsIn = (k: number) => (k * (k - 1)) / 2;
      const known = pairsIn(a) + pairsIn(b),
        total = known + pairsIn(c);
      return {
        prompt: `白花卡恰好分成甲、乙、丙三个非空互补群。每张卡代表一个不同纯系。按经典模型，同群不互补，跨群均互补。所有不同卡片两两配对，不计顺序，共 ${total} 对不互补。甲群有 ${a} 张，乙群有 ${b} 张。丙群有多少张？填整数。`,
        figure: pairs("互补群账本", [
          ["不互补合计", total + " 对"],
          ["甲群", a + " 张"],
          ["乙群", b + " 张"],
          ["丙群", "非空"],
        ]),
        ...exact(c, "张"),
        guide: [
          amount(
            "丙群内部有多少对不互补的卡片？",
            total - known,
            "对",
            [0, 1, 2],
            "从总数中扣掉甲、乙各自的群内配对。同一对卡调换顺序只计一次。",
            `甲群有 ${a} × ${a - 1} ÷ 2 ＝ ${pairsIn(a)} 对，乙群有 ${b} × ${b - 1} ÷ 2 ＝ ${pairsIn(b)} 对。丙群有 ${total} − ${pairsIn(a)} − ${pairsIn(b)} ＝ ${total - known} 对。`,
          ),
        ],
        proof: graph.table(
          "各群内部不互补的配对",
          ["卡数（张）", "不互补（对）"],
          [
            ["甲", [a, pairsIn(a)]],
            ["乙", [b, pairsIn(b)]],
            ["丙", [c + "*", total - known]],
          ],
        ),
        pitfalls: [[total - known, "检查剩余的配对数是否还需要换算为卡片数。"]],
        hint: "先扣除甲群和乙群内部的配对。只有一张卡的群能形成几对？",
        steps: [
          `有 k 张卡的群贡献 k(k−1)/2 对。甲乙两群共贡献 ${pairsIn(a)} + ${pairsIn(b)} ＝ ${known} 对。`,
          `丙群内部有 ${total} − ${known} ＝ ${total - known} 对。`,
          `在正整数中，k(k−1)/2 随 k 严格递增。${c} × ${c - 1} ÷ 2 ＝ ${total - known}，故丙群有 ${c} 张。`,
        ],
      };
    },
  },
  "C03-U05": {
    title: "由合计表现数反推分组外显率",
    make(r) {
      const a = 20 * int(r, 2, 6),
        b = 20 * int(r, 7, 12),
        rate = 5 * int(r, 3, 10),
        answer = 5 * int(r, 0, 20),
        shown = (a * rate) / 100,
        total = shown + (b * answer) / 100;
      return {
        prompt: `两组虚构个体均为 Gg，按同一标准判定有斑即表现。甲组 ${a} 个，乙组 ${b} 个，两组不重叠。甲组样本外显率恰为 ${rate}%，两组合计 ${total} 个有斑。乙组的样本外显率为百分之多少？${percentage}`,
        figure: pairs("斑点记录", [
          ["甲组", a + " 个"],
          ["乙组", b + " 个"],
          ["甲组外显率", rate + "%"],
          ["合计有斑", total + " 个"],
        ]),
        ...exact(answer, "%"),
        guide: [
          amount(
            "合计有斑的个体中，有多少个来自乙组？",
            total - shown,
            "个",
            [0, 2, 3],
            "先把甲组的外显率换算成有斑个体数，再从合计数中扣除。",
            `甲组有斑 ${a} × ${rate}% ＝ ${shown} 个，乙组有斑 ${total} − ${shown} ＝ ${total - shown} 个。`,
          ),
        ],
        proof: graph.table(
          "分组核对有斑比例",
          ["总数（个）", "有斑（个）", "外显率"],
          [
            ["甲", [a, shown, rate + "%"]],
            ["乙", [b, total - shown, answer + "%*"]],
          ],
        ),
        pitfalls: [[Math.round((10000 * total) / (a + b)) / 100, "检查合并外显率与乙组外显率的分母是否相同。"]],
        hint: "把甲组的百分数换成个体数，再从合计表现数里扣除。",
        steps: [
          `甲组有斑 ${a} × ${rate}% ＝ ${shown} 个，乙组有斑 ${total} − ${shown} ＝ ${total - shown} 个。`,
          `只用乙组全部 Gg 作分母，乙组样本外显率为 ${total - shown} ÷ ${b} × 100% ＝ ${answer}%。`,
        ],
      };
    },
  },
};
