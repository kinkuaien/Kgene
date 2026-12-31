import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks, tree } from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const signed = (v: number) => (v > 0 ? "+" + v : String(v));

export const topics13: Topic[] = [
  numeric({
    key: "C13-U01/x-unseen-records",
    title: "记录多，所占比例就高吗",
    intro:
      "不同组织的记录总量可能不同。先把目标条数除以本栏总条数，再比较它们的相对丰度。即使某类记录在总体中占有一定比例，有限次抽取也可能一次都没碰到。",
    boundary:
      "记录的归类与计数口径相同。纸卡练习把乙栏比例当作给定概率，独立有放回抽取。真实样本的比例有不确定性，未检出不能证明该基因不存在。",
    task: "让乙的目标条数多于甲，同时让它的占比低于甲。保持这个占比，看看不同大小的记录表里完全未见的概率。",
    metric: "目标一次未见的概率",
    refs: { slides: [5, 7], en: [419, 420, 421, 437] },
    axes: [
      range("新表记录数", 8, 24, 4, 20, "条"),
      range("乙栏目标数", 10, 50, 5, 25, "条"),
      choose("乙栏总数", ["250 条", "500 条", "1000 条"], 1),
    ],
    formula: String.raw`p=\frac{k}{N},\qquad P(X=0)=(1-p)^n`,
    solve: ([n, k, scale]) => {
      const total = [250, 500, 1000][scale],
        p = k / total,
        pc = (100 * k) / total,
        ratio = (1000 * k) / total;
      const answer = 100 * (1 - p) ** n;
      const relation = pc > 10 ? "较高" : pc < 10 ? "较低" : "相同";
      const proof = table(
        "用互补事件复算",
        ["条件", "概率"],
        [
          ["一次未中", ["1 − " + pc + "%", (1000 - pc * 10) / 10 + "%"]],
          ["全程未中", [`${n} 次都未中`, answer.toFixed(2) + "%*"]],
          ["至少一次", ["取补集", (100 - answer).toFixed(2) + "%"]],
        ],
      );
      return {
        prompt: `同一目标在甲组织的记录中占 20/200，乙组织中占 ${k}/${total}。两栏计数口径相同。课堂纸卡按乙栏的相对丰度设定每次抽中目标的概率，独立有放回抽 ${n} 次。新表完全未见目标的概率为百分之几？填百分号前的数，保留两位小数。`,
        figure: pairs("先核对两栏的分母", [
          ["甲栏目标 / 总数", "20 / 200"],
          ["乙栏目标 / 总数", `${k} / ${total}`],
          ["新表", n + " 次"],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "乙栏定的是单次抽中概率。先取一次未中的概率，再按独立性让它重复相乘。",
        guide: [
          amount(
            "乙栏的目标记录占百分之几？",
            pc,
            "%",
            [1],
            "用乙栏自己的总条数作分母。",
            `${k} ÷ ${total} = ${pc}%。`,
            1,
          ),
          amount(
            "乙栏的目标占比是甲栏的百分之几？",
            ratio,
            "%",
            [0, 1],
            "先分别求比例，再用乙的比例除以甲的比例。",
            `甲占 10%，乙占 ${pc}%，相对比例为 ${ratio}%。`,
          ),
        ],
        steps: [
          `甲栏比例为 20/200 = 10%，乙栏为 ${k}/${total} = ${pc}%，是甲的 ${ratio}%。按占比比较，${relation === "相同" ? "两者相同" : "乙" + relation}。`,
          `纸卡沿用乙栏的比例。一次抽中目标的概率为 ${pc}%，一次未中为 1 − ${pc}% = ${(1000 - pc * 10) / 10}%。`,
          `各次独立且概率不变，连续 ${n} 次未中的概率是 (${total - k}/${total}) 的 ${n} 次方，换成百分数约为 ${answer.toFixed(2)}%。`,
          `取补集，至少有一次目标记录的概率约为 ${(100 - answer).toFixed(2)}%。即使每次有 ${pc}% 的机会抽中，整张表也可能没有这一类记录。`,
        ],
        stepFigures: [
          table(
            "把条数换成比例",
            ["目标", "全部", "占比"],
            [
              ["甲", [20, 200, "10%"]],
              ["乙", [k, total, pc + "%*"]],
            ],
          ),
          parts(
            "一次抽取的两种结果",
            "条",
            [
              ["目标", k],
              ["其他", total - k],
            ],
            [1],
          ),
          path(
            "重复乘同一概率",
            [
              ["一次未中", `${total - k}/${total}`],
              ["独立次数", n],
              ["始终未中", answer.toFixed(2) + "%"],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [100 - answer, "这个百分数对应至少见到一次。题目问完全未见，应取它的补集。"],
          [100 * (1 - p), "这是单次未中的概率。每次都要未中，还需按独立性连乘。"],
        ],
      };
    },
  }),
  numeric({
    key: "C13-U02/x-genome-capacity",
    title: "从二倍体总量估算单套基因容量",
    intro:
      "未复制二倍体的两套染色体对应两份单套容量。先求一套的 DNA 总量，再依次扣去重复部分和其余未分配给基因的部分。分配比例的分母不同，不能把两个百分数直接相减。",
    boundary:
      "限定同源染色体等长、未复制的二倍体，单套 DNA 量对应 1C。题中把基因放在非重复部分，平均跨度固定且互不重叠。容量估算依赖这些假设，C 值本身不能给出真实基因数或复杂程度。",
    task: "固定单套长度，改变非重复部分中划给基因的比例。比较当前估算值与把非重复部分全部排满时的上限。",
    metric: "单套模型容量",
    refs: { slides: [12, 13, 14, 15], zh: [366], guide: [235, 236, 240, 241, 244], en: [429, 430, 436] },
    axes: [
      range("二倍体染色体数", 8, 16, 2, 10, "条"),
      range("每条长度", 6, 24, 6, 12, "Mb"),
      range("重复部分", 15, 55, 10, 25, "%"),
      range("非重复部分用于基因", 20, 80, 10, 40, "%"),
    ],
    formula: String.raw`G=\frac{N}{2}L,\qquad K=\frac{1000G(1-r)f}{s}`,
    solve: ([n, len, repeat, pct]) => {
      const genome = (n / 2) * len,
        unique = genome * 10 * (100 - repeat),
        allocated = (unique * pct) / 100,
        limit = unique / 6,
        answer = allocated / 6;
      const proof = table(
        "按单套长度回算",
        ["容量", "跨度 kb", "占用 kb"],
        [
          ["非重复全排满", [limit, 6, unique]],
          ["按给定比例", [answer + "*", 6, allocated]],
          ["未分配", ["—", "—", unique - allocated]],
        ],
      );
      return {
        prompt: `未复制的虚构二倍体细胞有 ${n} 条等长染色体，每条 ${len} Mb。每套中重复部分占 ${repeat}%，非重复部分的 ${pct}% 划给互不重叠的基因，恰好排满，平均跨度 6 kb。1 Mb = 1000 kb。按这个模型，一套染色体能容纳多少个基因座？填整数。`,
        figure: pairs("总量和两层分配比例", [
          ["二倍体", n + " 条"],
          ["每条", len + " Mb"],
          ["重复占单套", repeat + "%"],
          ["基因占非重复", pct + "%"],
          ["平均跨度", "6 kb"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先折算成一套。后一层百分数只作用于非重复部分。最后把 Mb 换为 kb 再除以跨度。",
        guide: [
          amount(
            "单套 DNA 的总长是多少？",
            genome,
            "Mb",
            [0, 1],
            "体细胞未复制且有两套。",
            `${n} × ${len} ÷ 2 = ${genome} Mb。`,
          ),
          amount(
            "一套中非重复部分长多少？",
            unique,
            "kb",
            [0, 1, 2],
            "先取重复比例的补数，再换成 kb。",
            `${genome} × 1000 × ${100 - repeat}% = ${unique} kb。`,
          ),
        ],
        steps: [
          `未复制二倍体共有 ${n} × ${len} = ${n * len} Mb。一套只计其中一半，1C = ${genome} Mb，即 ${genome * 1000} kb。`,
          `扣去重复部分的 ${repeat}%，非重复部分为 ${genome * 1000} × ${100 - repeat}% = ${unique} kb。若这部分全部排满，最多可放 ${limit} 个平均跨度为 6 kb 的基因座。`,
          `题目把非重复部分中的 ${pct}% 分给基因，实际可计入的长度为 ${unique} × ${pct}% = ${allocated} kb。`,
          `用分配到的长度除以平均跨度，${allocated} ÷ 6 = ${answer} 个基因座。反乘 6 kb 后，剩下的 ${unique - allocated} kb 非重复部分仍未计入。`,
        ],
        stepFigures: [
          path(
            "折算为单套",
            [
              ["两套总长", n * len + " Mb"],
              ["一套条数", n / 2],
              ["1C", genome + " Mb"],
            ],
            [2],
          ),
          parts(
            "单套 DNA 的两部分",
            "kb",
            [
              ["重复", genome * 1000 - unique],
              ["非重复", unique],
            ],
            [1],
          ),
          parts(
            "只在非重复部分内分配",
            "kb",
            [
              ["给基因", allocated],
              ["其他", unique - allocated],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        pitfalls:
          limit === 2 * answer
            ? [[limit, "核对是否已经折为一套，也要检查是否把非重复部分全部算作基因跨度。"]]
            : [
                [limit, "这是把全部非重复部分都排满的上限，还要乘题给的分配比例。"],
                [answer * 2, "检查是否把未复制二倍体的两套都计入了容量。"],
              ],
      };
    },
  }),
  reason({
    key: "C13-U02/x-copy-history",
    title: "假基因的结构能说明副本来源吗",
    intro:
      "有的假基因源于一段保留内含子的副本，有的源于已去除内含子的成熟转录本。比较祖先结构时，先问原来有没有间隔可供辨认。相邻的家族成员可以形成基因簇，共同转录还需要另一类证据。",
    boundary:
      "以下只比较两个简化的副本来源，保留间隔或成熟连接只是线索。祖先若本来就没有内含子，这条线索就无法区分两种来源。失去原编码功能仍可能保留转录或其他作用。",
    task: "先换祖先和副本的结构，再只改转录记录。观察哪些结论随结构变化，哪些必须另找转录证据。",
    refs: { slides: [16, 17, 18], zh: [345, 346, 347, 366], guide: [244, 245, 246] },
    axes: [
      choose("结构档案", ["保留两段间隔", "只留成熟连接", "祖先无间隔"]),
      choose("两成员的转录记录", ["未记录", "各自独立", "共同初级转录本"]),
      choose("待检主张", ["支持加工后来源", "存在共同转录"]),
    ],
    solve: ([context, evidence, query]) => {
      const multiple = context !== 2,
        ancestor = multiple ? ["甲", "间", "乙", "间", "丙"] : ["甲", "乙", "丙"];
      const copy = context === 0 ? ancestor : ["甲", "乙", "丙"];
      const descriptions = [
        "祖先有两段内含子，副本仍保留两段和原有的邻近标志",
        "祖先有两段内含子，副本只保留成熟转录本中相邻的三个块",
        "祖先和副本原本都没有内含子",
      ];
      const observations = [
        "没有这两个成员的转录记录",
        "在规定条件下只见两份相互独立的初级转录本",
        "有同一条初级转录本跨越两个成员的完整记录",
      ];
      const history = [
        "副本连同两段间隔和相邻标志一起保留，倾向于整段复制后失活。",
        "祖先原有间隔，副本却只保留成熟连接，较支持加工后来源。",
        "祖先本来就没有间隔，两种来源都能产生这个结构。",
      ][context];
      const together = [
        "相邻只说明位置接近，缺少共同转录的证据。",
        "本次只见各自转录，不能用相邻关系代替共同转录。",
        "跨越两个成员的同一条初级转录本支持本次共同转录。",
      ][evidence];
      const ask = query ? "现有记录是否支持这两个成员共同转录？" : "现有结构是否更支持副本来自加工后的转录本？";
      const ok = query ? evidence === 2 : context === 1;
      const proof = table(
        "按结论查证据",
        ["所需证据", "本次判断"],
        [
          ["家族关系", ["共同祖先", "已给定"]],
          ["基因簇", ["同源且相邻", "已给定"]],
          ["副本来源", ["比较间隔", ["偏向整段复制", "偏向加工后", "不能区分"][context] + (query ? "" : "*")]],
          ["共同转录", ["初级转录本", ["未知", "未获支持", "有记录"][evidence] + (query ? "*" : "")]],
        ],
      );
      return {
        prompt: `印刷图册中两个相邻的同源成员有共同祖先，其中一个副本已失去原编码功能。图上的甲、乙、丙是保留块，“间”表示内含子。${descriptions[context]}。${observations[evidence]}。${ask}`,
        figure: tracks("从左到右读结构块", [
          ["祖先", ancestor],
          ["成熟记录", ["甲", "乙", "丙"]],
          ["副本", copy],
        ]),
        check: {
          ask,
          options: ["有相应证据", "证据不支持或不足"],
          answer: ok ? 0 : 1,
          why: query ? together : history,
        },
        steps: [
          `先核对祖先。祖先有 ${multiple ? 2 : 0} 段间隔，成熟记录都只留下甲、乙、丙。要用间隔缺失作证据，必须先有可比较的间隔。`,
          `副本中可见 ${context === 0 ? 2 : 0} 段间隔。${history}仅凭原编码功能已丧失，还不能区分这两种来源。`,
          `再独立查看转录记录。${observations[evidence]}。${together}即便成员相邻，也不能仅凭基因簇的名称把它们当作一个操纵子。`,
        ],
        stepFigures: [
          tracks("祖先与成熟记录对照", [
            ["祖先", ancestor.map((v) => (v === "间" ? "间*" : v))],
            ["成熟记录", ["甲", "乙", "丙"]],
          ]),
          tracks("查副本保留的结构", [
            ["祖先", ancestor],
            ["副本", copy.map((v) => v + "*")],
          ]),
          proof,
        ],
        proof,
        result: history + together,
      };
    },
  }),
  numeric({
    key: "C13-U03/x-chain-pairs",
    title: "两条链配对后，有多少记录对应同一产物",
    intro:
      "用纸牌表示两条链的片段选择。先数允许的搭配，再让两条链配对。若还有多个不参与翻译的首段，转录本记录可以继续增加，翻译得到的链对却可能完全相同。",
    boundary:
      "纸牌代表抽象类别。只有允许的编码组合都能区分、两条链独立配对时，才可将两条链的种数相乘。这里不另计翻译后的加工状态。",
    task: "先限制乙链中段和末段的搭配，再增加非翻译首段的选项。观察哪一种变化只影响记录数。",
    metric: "按产物合并后减少的记录数",
    refs: { slides: [22, 23, 26, 27, 28], zh: [449], en: [508] },
    axes: [
      range("甲链首组", 2, 5, 1, 3, "种"),
      range("乙链首组", 2, 4, 1, 2, "种"),
      choose("乙链中末段搭配", ["全允许", "各禁一项", "末段随中段定"], 1),
      range("非翻译首段", 2, 4, 1, 3, "种"),
    ],
    formula: String.raw`A=2a,\quad B=b\sum_i m_i,\quad N_{\rm records}-N_{\rm pairs}=AB(u-1)`,
    solve: ([a, b, group, u]) => {
      const options = [
        [
          [1, 2, 3],
          [1, 2, 3],
        ],
        [
          [1, 2],
          [2, 3],
        ],
        [[1], [3]],
      ][group];
      const combos = options[0].length + options[1].length,
        alpha = 2 * a,
        beta = b * combos,
        products = alpha * beta,
        records = products * u,
        answer = records - products;
      const proof = table(
        "同一批纸牌，两种去重口径",
        ["甲链", "乙链", "首段倍数", "合计"],
        [
          ["转录本对", [alpha, beta, u, records]],
          ["产物链对", [alpha, beta, 1, products]],
          ["多出记录", [alpha, beta, u - 1, answer + "*"]],
        ],
      );
      return {
        prompt: `甲链有两组编码纸牌，分别有 ${a} 种和 2 种，每组各取一种。乙链先取 ${b} 种首牌之一，再取中牌一或二。中牌一允许搭配的末牌为 ${options[0].join("、")}，中牌二允许搭配的末牌为 ${options[1].join("、")}。所有编码组合都能区分，两链可自由配对。乙另有 ${u} 种不参与翻译的首段，每个链对都对应这 ${u} 种转录本对记录。每种记录各列一次，按翻译产物链对合并后，记录数减少多少？填整数。`,
        figure: pairs("纸牌选择与搭配限制", [
          ["甲的两组", `${a} 种、2 种`],
          ["乙的首牌", b + " 种"],
          ["乙中牌一可接", options[0].join("、")],
          ["乙中牌二可接", options[1].join("、")],
          ["非翻译首段", u + " 种"],
        ]),
        answer,
        unit: "种",
        tolerance: 0,
        hint: "把乙链中牌分成两种互斥情形。每个不同的产物链对保留一条记录，扣掉同一链对多写的那些。",
        guide: [
          amount(
            "乙链中牌和末牌一共有多少种合法搭配？",
            combos,
            "种",
            [2, 3],
            "两种中牌互斥，分别数完再相加。",
            `${options[0].length} + ${options[1].length} = ${combos} 种。`,
          ),
          amount(
            "乙链共有多少种不同的编码组合？",
            beta,
            "种",
            [1, 2, 3],
            "首牌与后面两组的合法搭配独立。",
            `${b} × ${combos} = ${beta} 种。`,
          ),
        ],
        steps: [
          `甲的两组独立，得到 ${a} × 2 = ${alpha} 种。乙的两种中牌分别能接 ${options[0].length}、${options[1].length} 种末牌，合法搭配共 ${combos} 种。`,
          `乙的首牌独立于后两组，乙链有 ${b} × ${combos} = ${beta} 种。两链自由配对，产物共 ${alpha} × ${beta} = ${products} 种。`,
          `每种产物都对应 ${u} 种非翻译首段，所以纸上有 ${products} × ${u} = ${records} 种转录本对记录。首段差异并未改变编码组合。`,
          `对应同一产物的记录只留一条，共减少 ${records} − ${products} = ${answer} 种。也可以按每组少 ${u - 1} 种来复核。`,
        ],
        stepFigures: [
          table(
            "逐行数允许的末牌",
            ["末牌 1", "末牌 2", "末牌 3", "合计"],
            options.map((list, i) => [
              i === 0 ? "中牌一" : "中牌二",
              [...[1, 2, 3].map((v) => (list.includes(v) ? "可" : "禁")), list.length + "*"],
            ]),
          ),
          path(
            "按编码部分计数",
            [
              ["甲链", alpha],
              ["乙链", beta],
              ["链对", products],
            ],
            [2],
          ),
          tree("首段只区分转录本记录", products + " 种链对", [
            ["按首段区分", "每组 " + u + " 种", records + " 种"],
            ["只看产物", "每组 1 种", products + " 种"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[records, "这是按非翻译首段分开的全部记录数。合并时，每种不同产物仍需留一条。"]],
      };
    },
  }),
  numeric({
    key: "C13-U04/x-random-match",
    title: "两次随机同型与符合指定型别",
    intro:
      "第一张已经指定为蓝色时，只需问第二张是不是蓝色。若两张都随机，红红、蓝蓝、黄黄都算匹配。三种事件互斥，先算各自的有序抽法，再把它们相加。",
    boundary:
      "每张卡等可能。放回时两次抽取独立，公式中 d 取 0。不放回时第二次少一张，d 取 1。不能把单个标记的同型率当作来源相同的概率，也不能在未说明独立时直接连乘多个标记。",
    task: "固定三种卡的张数，切换放回和不放回。比较第二张符合指定蓝型与两张随机同型的概率。",
    metric: "两张随机同型的概率",
    refs: { slides: [34, 38, 39], en: [454, 456, 457], zh: [366] },
    axes: [
      range("红卡", 2, 8, 1, 5, "张"),
      range("蓝卡", 2, 6, 1, 3, "张"),
      range("黄卡", 2, 5, 1, 2, "张"),
      choose("第一张抽出后", ["放回", "不放回"]),
    ],
    formula: String.raw`P(\mathrm{match})=\frac{\sum_i n_i(n_i-d)}{N(N-d)},\quad d\in\{0,1\}`,
    solve: ([red, blue, yellow, d]) => {
      const counts = [red, blue, yellow],
        labels = ["红", "蓝", "黄"],
        total = sum(counts),
        den = total * (total - d);
      const ways = counts.map((v) => v * (v - d)),
        favorable = sum(ways),
        answer = (100 * favorable) / den;
      const mode = d ? "不放回" : "放回";
      const proof = table(
        "按第一次的颜色分组",
        ["首张", "同色次张", "同型抽法"],
        [
          ...labels.map((label, i): [string, number[]] => [label, [counts[i], counts[i] - d, ways[i]]]),
          ["合计", [total, "分颜色计", favorable + "*"]],
        ],
      );
      return {
        prompt: `虚构档案卡仅有红、蓝、黄三型，各有 ${red}、${blue}、${yellow} 张。随机连抽两次，第一张抽出后${mode}。每次在可抽的卡中等概率取一张，第一张没有指定型别。两次同型的概率为百分之几？填百分号前的数，保留三位小数。`,
        figure: pairs("三种型别与抽取规则", [
          ["红", red + " 张"],
          ["蓝", blue + " 张"],
          ["黄", yellow + " 张"],
          ["首张抽后", mode],
        ]),
        answer,
        unit: "%",
        tolerance: tol(3),
        hint: "即使颜色相同也把每张卡分开编号。先数所有有序对，再分别数三种同色有序对。",
        guide: [
          amount(
            "连抽两次共有多少个等可能的有序对？",
            den,
            "对",
            [0, 1, 2, 3],
            "第一张有全部张数种选法，第二张是否少一种由放回规则决定。",
            `共有 ${total} 张，第二次可抽 ${total - d} 张，合计 ${den} 对。`,
          ),
          amount(
            "两次都是蓝型的有序对有多少？",
            ways[1],
            "对",
            [1, 3],
            "两次都限于蓝卡，按同样的规则决定第二次可选张数。",
            `蓝卡先有 ${blue} 种选法，第二次有 ${blue - d} 种，合计 ${ways[1]} 对。`,
          ),
        ],
        steps: [
          `共有 ${red} + ${blue} + ${yellow} = ${total} 张卡。首张${mode}，第二次可抽 ${total - d} 张，等可能有序对共有 ${total} × ${total - d} = ${den} 对。`,
          `若首张已知为蓝，次张也蓝的概率为 ${blue - d}/${total - d}。本题首张也随机，两次都是蓝的抽法为 ${blue} × ${blue - d} = ${ways[1]} 对。`,
          `红红、蓝蓝、黄黄不会同时发生，可以相加。有利抽法共 ${ways.join(" + ")} = ${favorable} 对。`,
          `同型概率为 ${favorable}/${den}，换成百分数约为 ${answer.toFixed(3)}%。${d ? "同一张卡不能在两次抽取中重复出现。" : "第二次可以再次抽到刚才那张卡。"}`,
        ],
        stepFigures: [
          path(
            "按抽取次序计数",
            [
              ["第一次", total + " 张"],
              ["第二次", total - d + " 张"],
              ["全部有序对", den + " 对"],
            ],
            [2],
          ),
          tree("先看蓝色这一支", "首张蓝色", [
            ["次张蓝", blue - d + " 张", "匹配"],
            ["次张其他", total - blue + " 张", "不匹配"],
          ]),
          proof,
          parts(
            "核对全部有序对",
            "对",
            [
              ["同型", favorable],
              ["不同型", den - favorable],
            ],
            [0],
          ),
        ],
        proof,
        pitfalls: [[(100 * ways[1]) / den, "这个值只计入了两次都是蓝型。两次都是红型或黄型也符合要求。"]],
      };
    },
  }),
  reason({
    key: "C13-U04/x-paper-boundaries",
    title: "同一条纸带能否解释三张分段表",
    intro:
      "只看红线、只看蓝线和同时看两色，得到的是同一张纸带的三种分段记录。长度合计相同是必要条件。还要检查每段出现的次数，以及忽略一种颜色时，相邻小段能否合回单色记录。",
    boundary:
      "每种颜色只有一个界标，两标不同位。直条反向视为同一种图，纸环另允许旋转。清单没有方向，不能把印刷顺序当作实际次序。",
    task: "先在直条上找出两个都能解释单色表的摆法。再切换纸环，检查等长重复段和总长不符的记录。",
    refs: { zh: [366], guide: [236, 239, 240, 241], en: [436] },
    axes: [
      choose("纸带形状", ["直条", "纸环"]),
      choose("两色分段清单", ["3、4、5", "1、4、7", "4、4、4", "3、4、4", "5、7", "6、6"]),
    ],
    solve: ([loop, index]) => {
      const pieces = [
          [3, 4, 5],
          [1, 4, 7],
          [4, 4, 4],
          [3, 4, 4],
          [5, 7],
          [6, 6],
        ][index],
        length = sum(pieces);
      const red = loop ? "12" : "4、8",
        blue = loop ? "12" : "5、7",
        required = loop ? 2 : 3;
      const valid = length === 12 && pieces.length === required && (loop === 1 || index < 2);
      const order = loop ? pieces.join("、") : index === 0 ? "4、3、5" : "4、1、7";
      const why =
        length !== 12
          ? `两色清单共 ${length} 格，比单色记录的 12 格少 ${12 - length} 格。`
          : pieces.length !== required
            ? `${loop ? "纸环" : "直条"}上两处不同界标应分出 ${required} 段，清单却有 ${pieces.length} 段。`
            : !valid
              ? "三段都是 4 格，合并后只能得到 4 格和 8 格，无法还原蓝线的 5 格和 7 格。"
              : loop
                ? `两条弧长为 ${order} 格。忽略任一界标，沿环一周都回到 12 格。`
                : `按 ${order} 格排列，红线在左起第 4 格后，蓝线在左起第 ${index === 0 ? 7 : 5} 格后。两张单色表都能还原。`;
      const proof = table(
        "逐项核对两色清单",
        ["应满足", "记录", "核对"],
        [
          ["总长", ["12 格", length + " 格", length === 12 ? "相同" : "冲突*"]],
          ["段数", [required, pieces.length, pieces.length === required ? "相同" : "冲突*"]],
          [
            "单色表",
            [
              loop ? "各为 12" : "红 4、8 与蓝 5、7",
              valid ? order : "无相容排列",
              valid ? "可还原*" : "不能还原*",
            ],
          ],
        ],
      );
      return {
        prompt: `一张总长 12 格的${loop ? "纸环" : "直纸条"}上只有一条红线和一条蓝线，位置不同。单看红线得到的段长为 ${red} 格，单看蓝线为 ${blue} 格，同时看两色的段长清单为 ${pieces.join("、")} 格。清单无序，重复项按次数保留。三张记录能同时成立吗？`,
        figure: table(
          "三张无序清单",
          ["段长（格）"],
          [
            ["只看红线", [red]],
            ["只看蓝线", [blue]],
            ["两色同看", [pieces.join("、")]],
          ],
        ),
        check: { ask: "能否用同一张纸带还原全部记录？", options: ["能", "不能"], answer: valid ? 0 : 1, why },
        steps: [
          `每张清单都应覆盖整条纸带。红、蓝单色表各有 12 格，两色表的合计为 ${pieces.join(" + ")} = ${length} 格。重复长度也逐项相加。`,
          loop
            ? "纸环没有固定端点。一条界线只标出整圈的起点，两条不同的界线才把一圈分为两段。"
            : "直条两端固定，两条界线分成三段。利用镜像先把红线放在左起第 4 格后。蓝线只能在左起第 5 或第 7 格后。",
          (loop
            ? "两段弧长只要合计为 12 格，就能恢复单色表。"
            : "两种位置分别给出 4、1、7 格或 4、3、5 格。比较时只看长度和重数。") + why,
        ],
        stepFigures: [
          path(
            "总长守恒",
            [
              ["红", 12],
              ["蓝", 12],
              ["两色", length],
            ],
            [2],
          ),
          loop
            ? tracks("两条弧首尾相接", [["沿环", ["红线", "弧一", "蓝线", "弧二", "回红线"]]])
            : tracks("固定红线后只剩两个摆法", [
                ["蓝在 5", ["4", "红", "1*", "蓝", "7"]],
                ["蓝在 7", ["4", "红", "3*", "蓝", "5"]],
              ]),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C13-U05/x-depth-and-breadth",
    title: "平均深度相同，覆盖范围可以差多少",
    intro:
      "把图谱分成八个等宽格，每格填写该处出现的次数。同一格出现五次，总次数就增加五次，覆盖范围却只增加一格。均匀随机模型给出平均意义上的覆盖比例，某一张印刷图表的实际覆盖要逐格读。",
    boundary:
      "仅在题设的均匀泊松模型中，单格为零的概率为 exp(−d)。已有表格不必符合该模型。零次记录表示缺少观察，不能用来断言这一格没有差异。",
    task: "固定总次数，改变有记录的格数。观察实测覆盖率何时高于模型期望，何时低于期望。",
    metric: "实测减期望覆盖率",
    refs: { slides: [41, 42, 43], zh: [361, 362, 366], en: [411, 436] },
    axes: [
      range("表内总次数", 8, 40, 8, 16, "次"),
      choose("出现记录的格", ["第一格", "前两格", "前四格", "全部八格"], 2),
    ],
    formula: String.raw`d=\frac{\sum_i x_i}{L},\quad C_{\rm obs}=\frac{\#\{i:x_i>0\}}{L},\quad E(C)=1-e^{-d}`,
    solve: ([total, index]) => {
      const k = [1, 2, 4, 8][index],
        depth = total / 8,
        values = Array.from({ length: 8 }, (_, i) => (i < k ? total / k : 0));
      const observed = (100 * k) / 8,
        zero = Math.exp(-depth),
        model = 100 * (1 - zero),
        answer = observed - model;
      const proof = table(
        "同一深度，两种覆盖口径",
        ["零记录比例", "覆盖率"],
        [
          ["印刷表", [100 - observed + "%", observed + "%"]],
          ["模型", [(100 * zero).toFixed(2) + "%", model.toFixed(2) + "%"]],
          ["实测减期望", ["按百分点", answer.toFixed(2) + "*"]],
        ],
      );
      return {
        prompt: `一张八格等宽图表从左到右记录 ${values.join("、")} 次。实际覆盖率按至少出现一次的格数除以 8 计算。另给均匀泊松模型，单格平均深度 d 为总次数除以 8，零记录概率为 exp(−d)。用实际覆盖率减去模型期望覆盖率，差多少个百分点？保留两位小数，若低于期望填负数。`,
        figure: bars(
          "已有表格每格的次数",
          "次",
          values.map((v, i) => [`格 ${i + 1}`, v]),
        ),
        answer,
        unit: "个百分点",
        tolerance: tol(2),
        hint: "先用全部次数求深度，再把每格改写成有记录或无记录。模型给的是零记录概率，求期望覆盖要取补集。",
        guide: [
          amount(
            "八格的平均深度是多少？",
            depth,
            "次/格",
            [0, 1, 2, 3, 4, 5, 6, 7],
            "空格也占图谱宽度，分母始终是八格。",
            `总次数 ${total}，平均每格 ${total}/8 = ${depth} 次。`,
          ),
          amount(
            "这张表的实际覆盖率为百分之几？",
            observed,
            "%",
            [0, 1, 2, 3, 4, 5, 6, 7],
            "每个正数格都只贡献一个覆盖格。",
            `有 ${k} 格出现过，${k}/8 = ${observed}%。`,
            1,
          ),
        ],
        steps: [
          `把八格的记录次数相加，共 ${total} 次。平均深度 d = ${total}/8 = ${depth} 次/格。即使把 ${total} 次全部集中到一格，这个均值也不变。`,
          `把正数改记为 1、零次记为 0，共 ${k} 格有记录。实际覆盖率为 ${k}/8 = ${observed}%。`,
          `泊松模型给出单格为零的概率 exp(−${depth}) ≈ ${zero.toFixed(6)}。取补集，期望覆盖率约为 ${model.toFixed(2)}%。`,
          `用未舍入的期望作差，${observed} − 100 × (1 − exp(−${depth})) ≈ ${answer.toFixed(2)} 个百分点。该表的实际覆盖率${answer > 0 ? "高于" : "低于"}模型期望。`,
        ],
        stepFigures: [
          tracks("总次数相同的两行", [
            ["原表", values.map(String)],
            ["均摊", values.map(() => String(depth))],
          ]),
          tracks("把次数转成有无", [
            ["次数", values.map(String)],
            ["覆盖", values.map((v) => (v ? "1*" : "0"))],
          ]),
          parts(
            "均匀泊松模型的期望",
            "%",
            [
              ["零次", Number((100 * zero).toFixed(4))],
              ["至少一次", Number(model.toFixed(4))],
            ],
            [1],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [-answer, "差值方向颠倒了。应从印刷表的实际覆盖率中减去模型期望。"],
          [observed, "这是实际覆盖率。还需计算均匀泊松模型下的期望并作差。"],
        ],
      };
    },
  }),
  reason({
    key: "C13-U05/x-overlap-order",
    title: "连续纸条能否给出唯一地标顺序",
    intro:
      "把甲、乙、丙、丁四个地标各写一次，排成一行。每张小纸条抄自连续的一段。若纸条只含两个地标，其余都确认缺席，这两个地标就必须相邻。若某一栏没有看清，纸条中间可能还夹有它。",
    boundary:
      "限定线性排列、地标不重复，整行反向视作同一种顺序。问号表示未知，不能按零处理。即使顺序唯一，纸条也没有给出地标间的距离。",
    task: "先只看两张短条，再查看中间一条是否读全。加入末张纸条后，区分仍有多解、恰好一解和互相冲突。",
    refs: { slides: [41, 43, 44], zh: [360, 361, 362, 363], en: [405, 408, 435, 436, 437] },
    axes: [
      choose("乙丙记录", ["没有", "仅乙丙", "乙丙有，丁未知"], 1),
      choose("另有仅甲丁的纸条", ["没有", "有"]),
    ],
    solve: ([middle, extra]) => {
      const orders = ["甲乙丙丁", "甲乙丁丙", "乙甲丙丁", "乙甲丁丙"];
      const midOK = orders.map((_, i) => middle === 0 || (middle === 1 ? i === 0 : i < 2));
      const endOK = orders.map((_, i) => extra === 0 || i === 3);
      const possible = orders.filter((_, i) => midOK[i] && endOK[i]),
        unique = possible.length === 1;
      const record = ["没有乙丙记录", "乙丙记录只含乙、丙", "乙丙记录确定有乙、丙，确定无甲，丁未知"][middle];
      const why = unique
        ? `只剩“${possible[0]}”及其反向，按约定为一个顺序。`
        : possible.length === 0
          ? "没有排列能满足所有纸条。线性模型与记录冲突，不能从中指定顺序。"
          : `还允许 ${possible.join("、")}，共 ${possible.length} 种非镜像排列。`;
      const rows: [string, string[]][] = [
        ["纸条一", ["有", "有", "无", "无"]],
        ["纸条二", ["无", "无", "有", "有"]],
      ];
      if (middle) rows.push(["乙丙记录", ["无", "有", "有", middle === 1 ? "无" : "?"]]);
      if (extra) rows.push(["甲丁条", ["有", "无", "无", "有"]]);
      const proof = table(
        "逐行排除不合记录的顺序",
        ["乙丙记录", "甲丁条", "合并"],
        orders.map((name, i) => [
          name,
          [
            middle ? (midOK[i] ? "相容" : "冲突") : "—",
            extra ? (endOK[i] ? "相容" : "冲突") : "—",
            midOK[i] && endOK[i] ? "保留*" : "排除",
          ],
        ]),
      );
      return {
        prompt: `甲、乙、丙、丁各出现一次，排成直线。每张纸条覆盖一段连续地标，内部次序未记。前两张分别只含甲乙、只含丙丁。${record}。${extra ? "另有一条只含甲丁。" : "没有其他纸条。"}整行反向视作同一种。已有记录能否确定恰好一种相容顺序？`,
        figure: table("纸条的范围，问号为未知", ["甲", "乙", "丙", "丁"], rows),
        check: {
          ask: "忽略整行镜像后，是否恰有一个解？",
          options: ["恰有一个", "不能确定唯一解"],
          answer: unique ? 0 : 1,
          why,
        },
        steps: [
          "前两条要求甲乙相邻、丙丁相邻。利用整行反向的等价性，让甲乙这块在左。两块内部各有两个方向，先列出 2 × 2 = 4 种。",
          [
            "没有乙丙记录，四种都还相容。",
            "若乙丙记录只含乙丙，两块相接处必须是乙和丙，只有甲乙丙丁符合。",
            "乙丙记录确认无甲，故甲不能夹在乙和丙之间。丁却可以在中间，因此甲乙丙丁和甲乙丁丙都应保留。",
          ][middle],
          (extra
            ? "甲丁条要求两块相接处为甲和丁，单看这条约束只允许乙甲丁丙。"
            : "没有甲丁条，无需再加相邻约束。") + why,
        ],
        stepFigures: [
          tracks(
            "每块的两个方向",
            orders.map((s, i) => [`排法 ${i + 1}`, s.split("")]),
          ),
          table(
            "乙丙记录能否排除该排法",
            ["乙丙之间", "判断"],
            orders.map((s, i) => [s, [["无", "丁", "甲", "甲丁"][i], midOK[i] ? "保留*" : "排除"]]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C13-U06/x-contact-bounds",
    title: "两处接触能在多少个细胞中同时出现",
    intro:
      "同一批细胞的两项接触记录分别给出各自的总数，却没有交叉表。把两组尽量错开，可以找到不可避免的重叠。让较小的一组全落在另一组里，就得到同时出现的上限。",
    boundary:
      "题中的 100 个虚构细胞都对两项各作一次有无判定。普通群体接触图的信号强度没有这个计数分母，不能直接代入。即使确有重叠，也不能据此断定调控关系。",
    task: "先让两项计数之和小于 100，再让它超过 100。切换上下界，看哪一种情况下能排除完全不重叠。",
    metric: "同时出现的细胞数界限",
    refs: { slides: [48, 50], zh: [342, 343, 364] },
    axes: [
      range("甲乙接触", 15, 85, 5, 65, "个"),
      range("甲丙接触", 15, 85, 5, 55, "个"),
      choose("所求界限", ["最少", "最多"]),
    ],
    formula: String.raw`\max(0,a+b-N)\le |A\cap B|\le\min(a,b)`,
    solve: ([a, b, upper]) => {
      const both = a + b,
        lo = Math.max(0, both - 100),
        hi = Math.min(a, b),
        answer = upper ? hi : lo,
        word = upper ? "最多" : "最少";
      const categories = (n: number) => [a - n, b - n, n, 100 - a - b + n];
      const proof = table(
        "两种都能达到的分配（个）",
        ["仅甲乙", "仅甲丙", "两者都有", "两者都无"],
        [lo, hi].map((value, i) => [
          i ? "重叠最多" : "重叠最少",
          categories(value).map((v, j) => (j === 2 && i === upper ? v + "*" : v)),
        ]),
      );
      const partsFor = (n: number) =>
        parts(
          "同一批细胞的四种状态",
          "个",
          [
            ["仅甲乙", a - n],
            ["仅甲丙", b - n],
            ["同时有", n],
            ["都没有", 100 - a - b + n],
          ],
          [2],
        );
      return {
        prompt: `同一批 100 个虚构细胞中，每个都判读了两项接触，每项各记一次有或无。甲乙接触有 ${a} 个，甲丙接触有 ${b} 个。没有两项的交叉记录，也未假设独立。同时具有这两项接触的细胞${word}有多少个？填整数。`,
        figure: bars("同批细胞的两项计数", "个", [
          ["全部", 100],
          ["甲乙", a],
          ["甲丙", b],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "想象在同一排 100 个格子里放两色标记。两个总数是否挤得下？重叠格数又能否超过较少一种标记的个数？",
        guide: [
          amount(
            "把两项的出现次数相加，一共记录了多少次接触？",
            both,
            "次",
            [1, 2],
            "暂时不去重，同一个细胞可以贡献两次。",
            `${a} + ${b} = ${both} 次，细胞总数仍为 100。`,
          ),
          decide(
            "能否用两项频率的乘积唯一确定重叠数？",
            ["能", "不能"],
            1,
            [0, 1, 2],
            "同批判读不意味着两项彼此独立。",
            "边际计数没有给出两项之间的依赖，乘积只能描述另加独立假设时的期望。",
          ),
        ],
        steps: [
          `把两项分别计数，共有 ${a} + ${b} = ${both} 次。有两项的细胞被计了两次。如果重叠 x 个，至少有一项的细胞为 ${both} − x 个。`,
          `至少有一项的细胞不能超过 100 个，重叠也不能为负。最少为 max(0, ${both} − 100) = ${lo} 个。此时两项都没有的有 ${100 - both + lo} 个。`,
          `同时有两项的细胞必须属于较小的那组。让较小组全部重叠，最多为 min(${a}, ${b}) = ${hi} 个。此时两项都没有的有 ${100 - both + hi} 个。`,
          `两种分配下四类计数均非负，行和都是 100。重叠范围为 ${lo} 至 ${hi} 个，题目问${word}，取 ${answer} 个。`,
        ],
        stepFigures: [
          path(
            "从次数转回细胞数",
            [
              ["计数相加", both + " 次"],
              ["重复计入", "x 次"],
              ["至少有一项", both + " − x 个"],
            ],
            [1],
          ),
          partsFor(lo),
          partsFor(hi),
          proof,
        ],
        proof,
        pitfalls: [
          [(a * b) / 100, "这是另加独立假设得到的期望数。上下界由可实现的分配决定。"],
          [upper ? lo : hi, "你给出了另一端的界限。核对本题问的是最少还是最多。"],
        ],
      };
    },
  }),
  reason({
    key: "C13-U07/x-unknown-phase",
    title: "两处都有标记，能断定它们在同一条色带上吗",
    intro:
      "参考图给出共同的位置，单倍型记录还要说明哪些标记在同一条带上。一个双杂合记录可以是两标记同侧，也可以分居两条带。未定相的记录越多，联合频率允许的范围往往越宽。",
    boundary:
      "这里只检查一张有限样表中联合频率能否恰等于边际频率乘积。相容不能证明总体独立，偏离也不说明标记具有某种功能。功能注释需要另一类记录。",
    task: "先固定已定相记录中同侧所占比例，再增加已定相的对数。检查还有没有一种补全方式能让两项频率恰好相乘。",
    refs: { slides: [52, 56, 58, 59], zh: [364, 366, 367], en: [417, 418], guide: [234, 235, 243, 244] },
    axes: [
      range("已定相的色带对", 8, 20, 4, 16, "对"),
      choose("其中同侧所占比例", ["0%", "25%", "50%", "75%", "100%"], 3),
    ],
    formula: String.raw`\frac{k}{2N}\le f_{AB}\le\frac{k+u}{2N},\qquad f_{\rm ind}=p_Ap_B`,
    solve: ([known, level]) => {
      const k = (known * level) / 4,
        separate = known - k,
        u = 20 - known,
        hi = k + u;
      const needed = 10 - k,
        allowed = needed >= 0 && needed <= u;
      const why = !allowed
        ? k > 10
          ? `已确认有 ${k} 条双标记色带，超过所需的 10 条。`
          : `即使未定相的 ${u} 对全部同侧，也只有 ${hi} 条双标记色带，达不到 10 条。`
        : u === 0
          ? "全部定相，恰有 10 条双标记色带，样表中两种频率相等。"
          : `在 ${u} 对未定相记录中，若有 ${needed} 对同侧、${u - needed} 对异侧，就恰有 10 条双标记色带。`;
      const proof = table(
        "同一条色带上双标记的范围",
        ["条数", "占 40 条的比例"],
        [
          ["下界", [k, k * 2.5 + "%"]],
          ["边际乘积", [10, "25%*"]],
          ["上界", [hi, hi * 2.5 + "%"]],
        ],
      );
      return {
        prompt: `图册共 20 对色带，每对有两条，其中恰有一条带甲标记，也恰有一条带乙标记。两种标记可同侧或异侧。已知 ${k} 对同侧、${separate} 对异侧，另有 ${u} 对未知。以 40 条单独色带为分母，是否能排除“同时带甲乙的频率恰好等于两个边际频率的乘积”？`,
        figure: table("每对色带的相位记录", ["同侧", "异侧", "未知"], [["对数", [k, separate, u]]]),
        check: {
          ask: "是否已能排除样表中的联合频率等于边际乘积？",
          options: ["可以排除", "不能排除"],
          answer: allowed ? 1 : 0,
          why,
        },
        steps: [
          "每对各有一个甲、一个乙，共 40 条色带。两项边际频率都是 20/40，乘积为 1/4，对应 40 × 1/4 = 10 条双标记色带。",
          `每对同侧贡献 1 条双标记色带，异侧贡献 0 条。已确认 ${k} 条，未知的 ${u} 对还能补上 0 到 ${u} 条，可能的总数为 ${k} 到 ${hi} 条。`,
          why + "参考坐标或功能注释本身都没有补充同一条色带上的组合信息。",
        ],
        stepFigures: [
          tracks("边际相同的两种排法", [
            ["同侧", ["甲乙", "都无"]],
            ["异侧", ["仅甲", "仅乙"]],
          ]),
          tree("未定相记录的两个极端", `${u} 对未知`, [
            ["都异侧", "多 0 条", k + " 条"],
            ["都同侧", "多 " + u + " 条", hi + " 条"],
          ]),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C13-U07/x-parental-bias",
    title: "两份都在时，怎样读亲本来源偏倚",
    intro:
      "同一细胞里两版 DNA 各一份，记录系统却可能偏向其中一版。若这项偏差在 DNA 和 RNA 读数中相同，可以用 DNA 比值校正 RNA 比值。再按本代亲本来源排列，比较父源与母源的相对表达。",
    boundary:
      "只在共同乘性偏差模型中这样校正，分母为零时不可直接相除。来源印记在代际传递中可重置。一张偏倚表不足以证明印记，还要看来源互换时优势是否跟着亲本走。",
    task: "固定两个版本的记录，切换本代来源，观察父源与母源比值的方向。再寻找 RNA 原始记录不同、校正后却相等的条件。",
    metric: "校正后父源表达相对母源的倍数",
    refs: { slides: [62, 63, 64, 65], zh: [407, 408, 409], en: [524, 525], guide: [201, 202] },
    axes: [
      range("甲版 RNA 记录", 10, 120, 10, 60, "条"),
      choose("乙版 RNA 记录", ["20 条", "40 条", "60 条"]),
      range("甲版 DNA 记录", 30, 60, 10, 30, "条"),
      choose("本代甲版来自", ["父方", "母方"]),
    ],
    formula: String.raw`\frac{E_p}{E_m}=\frac{R_p/R_m}{D_p/D_m}=\frac{R_pD_m}{R_mD_p}`,
    solve: ([a, index, d, source]) => {
      const dna = [d, 20],
        rna = [a, 20 * (index + 1)],
        versions = ["甲", "乙"],
        father = source,
        mother = 1 - source;
      const dp = dna[father],
        dm = dna[mother],
        rp = rna[father],
        rm = rna[mother],
        ratio = rp / rm;
      const num = rp * dm,
        den = rm * dp,
        answer = num / den;
      const conclusion =
        num === den ? "两种来源校正后的表达相等。" : num > den ? "本次父源表达较高。" : "本次母源表达较高。";
      const proof = table(
        "在同一版本内校正",
        ["RNA", "DNA", "RNA / DNA"],
        [
          ["父源" + versions[father], [rp, dp, rp + "/" + dp]],
          ["母源" + versions[mother], [rm, dm, rm + "/" + dm]],
          ["父源比母源", [rp + "/" + rm, dp + "/" + dm, answer.toFixed(3) + "*"]],
        ],
      );
      return {
        prompt: `课堂图册中甲、乙两版 DNA 各有一份。甲版在上一位携带者那里来自母方，这次由${source ? "母" : "父"}方传给子代，乙版来自另一方。本代甲、乙的 DNA 记录各为 ${d}、20 条，RNA 记录各为 ${a}、${rna[1]} 条。假定某一版本相对另一版本的记录偏差在 DNA 与 RNA 中是同一个乘性因子。按各版 RNA 记录除以自身 DNA 记录校正，父源表达是母源的多少倍？保留三位小数。`,
        figure: pairs("两版拷贝都在，按本代来源读表", [
          ["本代甲版", source ? "母源" : "父源"],
          ["DNA 甲、乙", `${d}，20`],
          ["RNA 甲、乙", `${a}，${rna[1]}`],
        ]),
        answer,
        unit: "倍",
        tolerance: tol(3),
        hint: "先确定本代哪一版的读数放在比值的分子上。把两个版本的 RNA 比值除以同方向的 DNA 比值，或者分别校正后再相除。",
        guide: [
          amount(
            "按父源在前，DNA 记录之比是多少？",
            dp / dm,
            "倍",
            [0, 1],
            "本代来源决定分子的版本，不沿用上一代的来源标签。",
            `本代父源为${versions[father]}版，母源为${versions[mother]}版，DNA 比为 ${dp}/${dm}。`,
            3,
          ),
          amount(
            "尚未校正时，父源 RNA 记录是母源的多少倍？",
            ratio,
            "倍",
            [0, 2],
            "RNA 也按相同的版本方向作比。",
            `父源 ${rp} 条，母源 ${rm} 条，原始比值为 ${rp}/${rm}。`,
            3,
          ),
        ],
        steps: [
          `甲版在上一位携带者中来自母方。本代要按这次传递重新标明来源，父源为${versions[father]}版，母源为${versions[mother]}版。两份 DNA 都在。`,
          `父源与母源的 DNA 记录比为 ${dp}/${dm}。两版实际各有一份，故按题设，这个比反映记录偏差。RNA 的原始比为 ${rp}/${rm}。`,
          `两种记录含同一个乘性偏差。用原始分数相除，(${rp}/${rm}) ÷ (${dp}/${dm}) = ${num}/${den}，父源表达约为母源的 ${answer.toFixed(3)} 倍。`,
          `${conclusion}逐版核对可得父源的相对量为 ${rp}/${dp}，母源为 ${rm}/${dm}。比较两者仍得同一倍数。单凭这一组不能区分亲本来源效应和版本自身的差别。`,
        ],
        stepFigures: [
          tree("本代重新标来源", "两个版本", [
            [versions[father] + "版", "父方传入", "父源"],
            [versions[mother] + "版", "母方传入", "母源"],
          ]),
          table(
            "两栏保持同一方向",
            ["父源", "母源", "原始比"],
            [
              ["DNA", [dp, dm, dp + "/" + dm + "*"]],
              ["RNA", [rp, rm, rp + "/" + rm + "*"]],
            ],
          ),
          path(
            "用共同偏差校正",
            [
              ["RNA 原始比", rp + "/" + rm],
              ["除以 DNA 比", dp + "/" + dm],
              ["表达倍数", answer.toFixed(3)],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [ratio, "这是 RNA 原始记录之比。注意两版 DNA 实际各有一份，记录却不相等，题目要求消去这种偏差。"],
        ],
      };
    },
  }),
  numeric({
    key: "C13-U08/x-rna-velocity",
    title: "成熟 RNA 正在增加还是减少",
    intro:
      "拟时序按状态相似性排出相对位置，变化方向还需要额外信息。把成熟 RNA 看作一项存量，单位时间由未剪接部分转入的量减去成熟部分移出的量，就是这个简化模型中的局部速度。",
    boundary:
      "转入率和移出率都是纸面题给定的每单位时间系数。若图上把转入率归一为 1，才可把未剪接量直接写作流入项。局部速度只描述当前方向，不能确定真实时间、谱系或长期终点。",
    task: "保持成熟存量不变，调节未剪接存量，寻找净变化为零的点。再改变移出率，看同一份存量能否对应相反的方向。",
    metric: "成熟 RNA 的局部速度",
    refs: { slides: [70, 71], zh: [343, 344, 363], en: [419, 420, 421] },
    axes: [
      range("未剪接存量 U", 2, 20, 2, 12, "份"),
      range("成熟存量 S", 10, 50, 10, 30, "份"),
      choose("转入率 β", ["0.25", "0.50", "0.75"], 1),
      choose("移出率 γ", ["0.10", "0.20", "0.30"]),
    ],
    formula: String.raw`v=\frac{dS}{dt}=\beta U-\gamma S,\qquad S(t+\Delta t)\approx S(t)+v\Delta t`,
    solve: ([u, s, i, j]) => {
      const beta = (i + 1) / 4,
        gamma = (j + 1) / 10,
        enter = u * beta,
        leave = (s * (j + 1)) / 10,
        answer = enter - leave;
      const direction = answer > 0 ? "增加" : answer < 0 ? "减少" : "暂时持平",
        next = s + answer / 5;
      const proof = table(
        "按 0.2 个时间单位复算",
        ["每单位时间", "这段变化量"],
        [
          ["转入", [signed(enter), signed(enter / 5)]],
          ["移出", [-leave, -leave / 5]],
          ["净变化", [answer.toFixed(1) + "*", (answer / 5).toFixed(1)]],
        ],
      );
      return {
        prompt: `虚构的 RNA 快照中，未剪接存量 U 为 ${u} 份，成熟存量 S 为 ${s} 份。每单位时间按 β = ${beta.toFixed(2)} 乘 U 计入成熟部分，按 γ = ${gamma.toFixed(2)} 乘 S 移出。只有这两项。此刻成熟 RNA 的净变化速度是多少份/单位时间？减少时填负数，保留一位小数。`,
        figure: pairs("同一时点的存量与系数", [
          ["未剪接 U", u + " 份"],
          ["成熟 S", s + " 份"],
          ["转入率 β", beta.toFixed(2)],
          ["移出率 γ", gamma.toFixed(2)],
        ]),
        answer,
        unit: "份/单位时间",
        tolerance: tol(1),
        hint: "先把两种存量分别乘以对应速率，得到相同单位的流入和流出。以成熟部分为参照决定正负号。",
        guide: [
          amount(
            "每单位时间转入成熟部分多少份？",
            enter,
            "份",
            [0, 2],
            "转入量来自未剪接存量，用 β 乘 U。",
            `${beta.toFixed(2)} × ${u} = ${enter} 份。`,
            1,
          ),
          amount(
            "每单位时间移出成熟部分多少份？填非负值。",
            leave,
            "份",
            [1, 3],
            "移出量与当前成熟存量成正比。",
            `${gamma.toFixed(2)} × ${s} = ${leave} 份。`,
          ),
        ],
        steps: [
          `当前有 ${u} 份未剪接 RNA。每单位时间转入成熟部分的量为 ${beta.toFixed(2)} × ${u} = ${enter} 份，方向为正。`,
          `有 ${s} 份成熟 RNA，移出量按成熟存量计算，每单位时间为 ${gamma.toFixed(2)} × ${s} = ${leave} 份，记入净变化时取负号。`,
          `流入减流出，v = ${enter} − ${leave} = ${answer.toFixed(1)} 份/单位时间，成熟存量${direction}。${answer === 0 ? "此刻两项相抵，转入和移出仍在发生。" : "符号描述变化方向，不能从存量高低直接读出。"}`,
          `只作短时核对。若暂用当前速度估算 0.2 个时间单位后的存量，约为 ${s} + 0.2 × (${answer.toFixed(1)}) = ${next.toFixed(1)} 份。这个存量与所求的速度单位不同。`,
        ],
        stepFigures: [
          path(
            "从 U 到转入速度",
            [
              ["未剪接", u + " 份"],
              ["乘转入率", beta.toFixed(2)],
              ["每单位时间转入", enter + " 份"],
            ],
            [2],
          ),
          path(
            "从 S 到移出速度",
            [
              ["成熟", s + " 份"],
              ["乘移出率", gamma.toFixed(2)],
              ["每单位时间移出", leave + " 份"],
            ],
            [2],
          ),
          tree("成熟存量的两股变化", s + " 份", [
            ["流入", signed(enter), "增加"],
            ["流出", String(-leave), "减少"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [
          [enter, "这是转入速度，还没有扣掉移出量。"],
          [enter + leave, "两项方向相反。相加得到的是双向流动量之和。"],
        ],
      };
    },
  }),
];
