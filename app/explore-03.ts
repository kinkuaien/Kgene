import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { path, table, tracks, tree, type Table } from "./frame-kit.ts";
import { bars, pairs, tol } from "./variant-kit.ts";
import { amount, decide } from "./guide.ts";
import { cross, seq, sum } from "../labs/math.ts";

const percentInput = "填百分号前的数，保留两位小数。";
const percent = { unit: "%", tolerance: tol(2) };
const pct = (p: number, digits = 2) => (100 * p).toFixed(digits) + "%";
const decimal = (n: number, digits = 4) => String(+n.toFixed(digits));

export const topics03: Topic[] = [
  numeric({
    key: "C03-U01/x-group-expression",
    title: "杂合子在两组中的表现不同，怎样合计",
    intro:
      "两组的 AA、Aa、aa 可以有完全相同的分布，带纹比例却不同。先问各组的杂合子像哪一端，再看组内有没有任何一种基因型能表现。合并时，每组的分量取决于它占总体的份额。",
    boundary:
      "常染色体位点，组别与基因型独立，记录完整。只针对有纹与无纹这一判据。若甲乙代表两种性别，杂合型随性别改变显性表现是从性遗传的例子，只有一个性别能表现是限性遗传的例子。组间差异本身不能证明是伴性遗传。",
    task: "让甲占 60%，先看乙组只有 AA 有纹的情况。再让乙组全无纹，观察哪种基因型改变了表现，哪一列频率没变。",
    metric: "总体有纹比例",
    refs: { slides: [14, 15, 18, 107, 110], zh: [78, 79], guide: [55, 59], en: [107] },
    axes: [range("甲组份额", 10, 90, 5, 60, "%"), choose("乙组表现", ["仅 AA 有纹", "均无纹"], 0)],
    formula: String.raw`P(T)=wP(T\mid \text{甲})+(1-w)P(T\mid \text{乙})`,
    solve: ([w, limited]) => {
      const rule = limited ? "三型均无纹" : "仅 AA 有纹";
      const left = (w * 3) / 4,
        right = limited ? 0 : (100 - w) / 4,
        answer = left + right;
      const proof = table(
        "各组对总体的贡献",
        ["组别占比", "组内有纹", "占总体"],
        [
          ["甲", [w + "%", "75%", left + "%"]],
          ["乙", [100 - w + "%", limited ? "0%" : "25%", right + "%"]],
          ["合计", ["100%", "—", answer.toFixed(2) + "%*"]],
        ],
      );
      return {
        prompt: `模拟 Aa × Aa，常染色体位点正常分离、随机结合，各型等存活。甲乙分组与基因型独立，甲占 ${w}%，其余为乙。甲组只有 AA 和 Aa 有纹，乙组${rule}。随机一张子代卡有纹的理论概率是多少？${percentInput}`,
        figure: pairs("同一位点的两组读法", [
          ["双亲", "Aa × Aa"],
          ["甲占总体", w + "%"],
          ["甲组", "AA、Aa 有纹"],
          ["乙组", rule],
        ]),
        ...percent,
        answer,
        hint: "先写出每组的四个等可能格，在格内标出有纹和无纹。组内频率还要乘以该组的份额。",
        guide: [
          amount(
            "单看乙组，AA 占百分之几？",
            25,
            "%",
            [0, 3],
            "组别不会改变两份版本的结合概率。",
            "双亲各传 A 的概率都是 1/2，AA 在两组中都占 1/4。",
          ),
          decide(
            "要合计有纹比例，应当怎样给两组加权？",
            ["按总体中各组份额", "按组内有纹率分配权重"],
            0,
            [1, 2, 3],
            "先确定随机记录来自哪一组。",
            "先按组别占比分配，再乘该组出现纹样的条件概率。",
          ),
        ],
        steps: [
          "双亲各有一半机会传 A。四格为 AA、Aa、Aa、aa，各占 1/4。甲乙分组与基因型独立，所以任一组中 Aa 都占 50%。",
          `甲组有纹占 3/4。乙组${limited ? "连 AA 也不表现，有纹占 0，符合只在甲组表现的规则" : "只有 AA 表现，有纹占 1/4。Aa 在甲组像 AA，在乙组像 aa"}。`,
          `甲组有纹占总体 ${w}% × 75% = ${left}%，乙组有纹占总体 ${100 - w}% × ${limited ? 0 : 25}% = ${right}%。两组互斥，合计 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          tracks("组别不改变分离", [
            ["甲", ["AA", "Aa*", "Aa*", "aa"]],
            ["乙", ["AA", "Aa*", "Aa*", "aa"]],
          ]),
          tracks("同一列是同一基因型", [
            ["基因型", ["AA", "Aa", "Aa", "aa"]],
            ["甲", ["纹*", "纹*", "纹*", "无"]],
            ["乙", [limited ? "无" : "纹*", "无", "无", "无"]],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[75, "这是甲组内有纹的比例。总体还包括乙组，两组有纹率不同。"]],
      };
    },
  }),
  reason({
    key: "C03-U02/x-dominance-order",
    title: "几张杂合记录能排出一条显性系列吗",
    intro:
      "同一位点的四个版本，先逐对比较杂合体和两种纯合体。若两种标志同时可辨，这一对就不能用完全显性的箭头表示。若缺一项观察，只有明确假定顺序可以传递，才可试着补出关系。",
    boundary:
      "所有卡片都用同一条件和同一判据。这里检验的是严格全序假设，即前面的版本在每一对中都完全显性。没有一种排序满足记录，只能否定这个假设，不等于原始记录一定出错。",
    task: "先让 QR 像 Q、RS 像 R，留空 QS。再让 QS 像 S 或让 QR 同时显示两个标志，看看哪一条记录与候选顺序冲突。",
    refs: { slides: [17, 24, 25, 41, 42], zh: [80, 81, 92], en: [87, 104, 106], guide: [43] },
    axes: [
      choose("QR", ["像 Q", "像 R", "双标", "未记"], 0),
      choose("RS", ["像 R", "像 S", "双标", "未记"], 0),
      choose("QS", ["像 Q", "像 S", "双标", "未记"], 3),
    ],
    solve: (x) => {
      const pairs = ["QR", "RS", "QS"],
        orders = ["QRS", "QSR", "RQS", "RSQ", "SQR", "SRQ"];
      const readings = pairs.map(([a, b], i) => ["像 " + a, "像 " + b, "双标", "未记"][x[i]]);
      const conflicts = orders.map((order) =>
        pairs.filter(([a, b], i) => {
          const first = order.indexOf(a) < order.indexOf(b) ? 0 : 1;
          return x[i] !== 3 && x[i] !== first;
        }),
      );
      const possible = orders.filter((_, i) => conflicts[i].length === 0);
      const label = (order: string) => "P > " + order.split("").join(" > ");
      const why =
        possible.length === 1
          ? `在严格全序下，唯一能解释记录的是 ${label(possible[0])}。`
          : possible.length
            ? `还有 ${possible.length} 种顺序可行，现有记录不能决定唯一顺序。`
            : x.includes(2)
              ? "双标表示这对杂合体同时显示两种标志，严格全序无法容纳它。"
              : "这些两两关系首尾成环，不能排成可传递的顺序。";
      const proof = table(
        "逐一核对六个顺序",
        ["冲突卡", "判定"],
        orders.map((order, i) => [
          label(order),
          [conflicts[i].join("、") || "无", conflicts[i].length ? "排除" : "保留*"],
        ]),
      );
      return {
        prompt: `虚构同一位点的 P、Q、R、S 四个版本各有一种可辨的纯合标志。P 与其余任一版本杂合都只显 P。其余杂合记录为 ${pairs.map((p, i) => p + " " + readings[i]).join("，")}。双标表示两种标志同时可辨，未记表示无信息。若尝试按严格全序解释，即每对都只显示排在前面的那种，是否恰有一种顺序符合全部已知记录？`,
        figure: table(
          "同一判据下的记录",
          ["卡面"],
          [["PQ、PR、PS", ["像 P"]], ...pairs.map((pair, i): Table["rows"][number] => [pair, [readings[i]]])],
        ),
        check: {
          ask: "能找到且只找到一种完全显性的排序吗？",
          options: ["恰有一种", "无解或不唯一"],
          answer: possible.length === 1 ? 0 : 1,
          why,
        },
        steps: [
          "P 在三种杂合体中都单独出现。若严格全序成立，P 必须排第一。余下三种版本有 3 × 2 × 1 = 6 种候选顺序。",
          `把每张杂合卡写成约束。${pairs.map((p, i) => p + " " + readings[i]).join("，")}。像某一端，就要求那一端排在前面。双标与单方完全显性冲突，未记则不加约束。`,
          `六个候选中排除 ${6 - possible.length} 个，留下 ${possible.length} 个。${why}`,
        ],
        stepFigures: [
          tracks(
            "固定 P 后列出余下三位",
            orders.map((order, i) => ["候选 " + (i + 1), ["P*", ...order]]),
          ),
          table(
            "直接观察给出的约束",
            ["记录", "对排序的要求"],
            pairs.map(([a, b], i) => [
              a + b,
              [readings[i], [a + " > " + b, b + " > " + a, "单向关系不成立", "暂无约束"][x[i]]],
            ]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C03-U02/x-surviving-grid",
    title: "从存活四类倒推少了哪些格",
    intro:
      "带一份 A 就看得见甲标志，是否存活却可能要看有没有两份 A。先用存活者中两种标志各自的比例判断哪一处纯合型缺失，再把两处的损失放回同一张十六格表。",
    boundary:
      "两个位点独立分配，计数前只有 AA、BB 这两种纯合条件可能导致不存活，符合任一生效条件就退出。给出的比例是精确理论比。有限样本略有偏差时，不能照此直接锁定损失类型。",
    task: "固定存活数，依次查看三种比例。两处都影响存活时，找到同时属于两项损失的一格，核对它被扣了几次。",
    metric: "存活者中双杂合子的期望数",
    refs: { slides: [19, 20, 21, 22, 43, 81], zh: [79, 80, 92, 93], guide: [44, 45], en: [106, 107] },
    axes: [choose("存活标志比", ["6∶2∶3∶1", "6∶3∶2∶1", "4∶2∶2∶1"], 2), range("已存活", 36, 540, 36, 180, "个")],
    formula: String.raw`E(N_{AaBb}\mid N_S)=N_S\frac{4}{16-L_A-L_B+L_{AB}}`,
    solve: ([scenario, n]) => {
      const ratio = [
        [6, 2, 3, 1],
        [6, 3, 2, 1],
        [4, 2, 2, 1],
      ][scenario];
      const markedA = ratio[0] + ratio[1],
        plainA = ratio[2] + ratio[3],
        markedB = ratio[0] + ratio[2],
        plainB = ratio[1] + ratio[3];
      const lostA = markedA === 2 * plainA ? 4 : 0,
        lostB = markedB === 2 * plainB ? 4 : 0,
        both = lostA && lostB ? 1 : 0;
      const surviving = 16 - lostA - lostB + both,
        answer = (n * 4) / surviving;
      const cause = both ? "AA 和 BB 各自都导致退出" : lostA ? "只有 AA 导致退出" : "只有 BB 导致退出";
      const grid = ["AA", "Aa", "Aa", "aa"].map((a, i): Table["rows"][number] => [
        a + " · " + (i + 1),
        ["BB", "Bb", "Bb", "bb"].map((b) => {
          const x = lostA && a === "AA",
            y = lostB && b === "BB";
          return x && y ? "重叠*" : x ? "缺 AA" : y ? "缺 BB" : a + b === "AaBb" ? "AaBb*" : a + b;
        }),
      ]);
      const proof = table(
        both ? "AA 和 BB 都影响存活" : "只缺 " + (lostA ? "AA" : "BB") + " 的存活表",
        ["格数", "存活中占比", "期望个数"],
        [
          ["AaBb", [4, "4/" + surviving, answer + "*"]],
          ["其他存活型", [surviving - 4, surviving - 4 + "/" + surviving, n - answer]],
          ["存活合计", [surviving, "100%", n]],
        ],
      );
      return {
        prompt: `虚构 AaBb × AaBb，两处正常分离、独立分配、随机结合。带 A 显甲标志，带 B 显乙标志。计数前的损失只有三种假设，分别是所有 AA 不存活、所有 BB 不存活、满足任一条件就不存活。其余合子都存活。存活者中双标、仅甲、仅乙、无标的理论比为 ${ratio.join("∶")}。已知有 ${n} 个存活者，其中 AaBb 的条件期望是多少个？填整数。`,
        figure: pairs("只给存活时的权重", [
          ["双标", ratio[0]],
          ["仅甲", ratio[1]],
          ["仅乙", ratio[2]],
          ["无标", ratio[3]],
          ["存活总数", n + " 个"],
          ["双亲", "AaBb × AaBb"],
        ]),
        answer,
        unit: "个",
        tolerance: 0,
        hint: "先把有甲标志的两格合在一起，与没有甲标志的两格比。再对乙标志做同样的事。双标并不总是双杂合。",
        guide: [
          decide(
            "甲标志在存活者中的有无比，支持 AA 在计数前退出吗？",
            ["支持", "不支持"],
            lostA ? 0 : 1,
            [0, 1, 2, 3],
            "没有损失时有无比是 3∶1，去掉 AA 后是 2∶1。",
            `有甲与无甲为 ${markedA}∶${plainA}，化成 ${markedA / plainA}∶1。乙位点的独立损失不会改变这个比。`,
          ),
          amount(
            "计数前的 16 个等权合子格里有几格是 AaBb？",
            4,
            "格",
            [0, 5],
            "每处四格中有两格杂合。",
            "两处都杂合有 2 × 2 = 4 格，不会因 AA 或 BB 规则退出。",
          ),
        ],
        steps: [
          `存活者中有甲与无甲为 ${markedA}∶${plainA} = ${markedA / plainA}∶1，有乙与无乙为 ${markedB}∶${plainB} = ${markedB / plainB}∶1。每处原本为 3∶1，缺大写纯合格才变成 2∶1。由此知道${cause}。`,
          `在 16 个等权格中，按 AA 条件扣 ${lostA} 格，按 BB 条件扣 ${lostB} 格。${both ? "AABB 同时满足两条，重扣的一格要加回。" : "没有格子被重复扣除。"}存活格为 16 − ${lostA} − ${lostB} + ${both} = ${surviving}。`,
          `Aa 和 Bb 各有两条来路，双杂合占 2 × 2 = 4 格且全部存活。题给 ${n} 个已经是存活总数，期望为 ${n} × 4/${surviving} = ${answer} 个。反算 ${answer} × ${surviving}/4 = ${n}，回到存活总数。`,
        ],
        stepFigures: [
          table(
            "先按每种标志合并",
            ["有标", "无标", "缺失型"],
            [
              ["甲", [markedA, plainA, lostA ? "AA*" : "无"]],
              ["乙", [markedB, plainB, lostB ? "BB*" : "无"]],
            ],
          ),
          table("两处的四格相乘", ["BB", "Bb ①", "Bb ②", "bb"], grid),
          proof,
        ],
        proof,
        pitfalls: [[n / 4, "这是按全部合子的 16 格计算的结果。题中给的是存活总数，要在剩下的格子中分配。"]],
      };
    },
  }),
  reason({
    key: "C03-U02/x-compatibility",
    title: "相容规则看的是哪一边的版本",
    intro:
      "用编号卡表示同一位点的不同版本。接收方先亮出自己的两个编号，另一方只亮出随机的一份。若这一份与接收方任一编号相同，本次就没有组合。交换两方，比较的对象也跟着换。",
    boundary:
      "这里只演示配子体型不亲和的简化规则，两边各自的两个版本等机会传递，彼此独立。成功配对的概率和已配对条件下的分布要分开。当没有相容项时，后一个分布没有定义。",
    task: "甲为 1、2，乙为 2、3，查看 1·2 能否出现。交换接收方，再看乙与甲编号完全相同时，为什么不能给出一张条件比例表。",
    refs: { slides: [24, 25, 26], zh: [87], en: [106] },
    axes: [
      choose("乙的编号", ["1、2", "2、3", "3、4"], 1),
      choose("接收方", ["甲", "乙"], 0),
      choose("关心的组合", ["1·2", "1·3", "2·3", "2·4"], 0),
    ],
    solve: ([index, side, query]) => {
      const a = ["1", "2"],
        b = [
          ["1", "2"],
          ["2", "3"],
          ["3", "4"],
        ][index];
      const [receiver, other] = side ? [b, a] : [a, b],
        name = side ? "乙" : "甲";
      const target = ["1·2", "1·3", "2·3", "2·4"][query];
      const allowed = other.filter((v) => !receiver.includes(v));
      const combo = (x: string, y: string) => [x, y].sort().join("·");
      const possible = receiver.flatMap((x) => allowed.map((y) => combo(x, y)));
      const yes = possible.includes(target);
      const why = possible.length
        ? `相容的 ${possible.length} 个等权格中${yes ? "有一格是" : "没有"} ${target}，条件概率为 ${yes ? "1/" + possible.length : "0"}。`
        : "两个编号都与接收方重合，没有任何配对。此时不能把无定义的条件概率写成零。";
      const proof = table(
        name + "接收，查找 " + target,
        other.map((v) => "传 " + v),
        receiver.map((x) => [
          "接收方传 " + x,
          other.map((y) => {
            if (!allowed.includes(y)) return "不相容";
            const pair = combo(x, y);
            return pair + (pair === target ? "*" : "");
          }),
        ]),
      );
      return {
        prompt: `虚构复等位卡甲持有 1、2，乙持有 ${b.join("、")}。本次由${name}接收。双方各独立等概率传出一个编号。若另一方传出的编号与接收方持有的任一个相同，就不形成组合。否则记下双方传出的两个编号，顺序不限。能出现 ${target} 吗？`,
        figure: tracks("每方持有两份", [
          ["甲" + (side ? "" : "（接收）"), a],
          ["乙" + (side ? "（接收）" : ""), b],
        ]),
        check: { ask: `这些卡能形成 ${target} 吗？`, options: ["可以", "不可以"], answer: yes ? 0 : 1, why },
        steps: [
          `${name}是接收方，要用它持有的 ${receiver.join("、")} 两个编号做比较。另一方可能传 ${other.join(" 或 ")}，各占 1/2。`,
          `${allowed.length ? "未与接收方重复的编号为 " + allowed.join("、") : "另一方的两个编号都重复了"}，所以相容的机会是 ${allowed.length}/2。接收方自己传哪一个编号，不改变相容判断。`,
          (possible.length
            ? `每个相容编号都能与接收方传出的两个版本分别组合。结果有 ${possible.join("、")}。`
            : "两列都不相容。") + why,
        ],
        stepFigures: [
          table(
            "逐一比对两个编号",
            ["与 " + receiver[0] + " 相同", "与 " + receiver[1] + " 相同"],
            other.map((v) => ["传 " + v, receiver.map((x) => (x === v ? "是*" : "否"))]),
          ),
          table(
            "相容性按整列确定",
            ["原机会", "判定"],
            other.map((v) => ["传 " + v, ["1/2", allowed.includes(v) ? "相容*" : "不相容"]]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
  numeric({
    key: "C03-U03/x-blank-origin",
    title: "同样是空白，哪些卡其实带有标志版本",
    intro:
      "有前体时，P 和 Q 能分别显示标志，i 不显示。缺前体时，即使带有 P 或 Q，卡面也会空白。把两个位点交叉列成四格，看两种空白原因在哪里重合。式中 B 指空白，M 指带 P 或 Q。H_ 表示有前体，hh 表示缺前体，ii 表示不带标志版本。",
    boundary:
      "虚构的单一观察渠道。H 只决定前体是否存在，两个位点独立，版本能显示时一定能读到。这里只能利用题设规则解释空白，不能将一个渠道的结果外推到其他渠道。",
    task: "先看 P/i × Q/i 和 Hh × Hh。依次查看空白卡中缺前体的格数和带标志版本的格数，两次为什么相差一格？",
    metric: "空白组中符合追查条件的比例",
    refs: { slides: [27, 28, 29, 73, 75], zh: [83, 84], guide: [31] },
    axes: [
      choose("标志位点", ["P/i × Q/i", "P/i × i/i"], 0),
      choose("前体位点", ["Hh × Hh", "Hh × hh", "HH × hh"], 0),
      choose("空白中追查", ["缺前体", "带 P 或 Q"], 1),
    ],
    formula: String.raw`P(B)=P(hh)+P(H\_)\,P(ii),\quad P(hh\mid B)=\frac{P(hh)}{P(B)},\quad P(M\mid B)=\frac{P(hh)P(M)}{P(B)}`,
    solve: ([marker, gate, query]) => {
      const markPair = marker ? "P/i × i/i" : "P/i × Q/i",
        hPair = ["Hh × Hh", "Hh × hh", "HH × hh"][gate];
      const empty = marker ? 2 : 1,
        missing = [1, 2, 0][gate];
      const hidden = missing * (4 - empty),
        both = missing * empty,
        plain = (4 - missing) * empty,
        visible = (4 - missing) * (4 - empty);
      const blank = both + hidden + plain,
        hits = query ? hidden : both + hidden,
        answer = hits / blank;
      const target = query ? "带 P 或 Q（至少一种）" : "缺前体";
      const proof = table(
        query ? "空白中有标志版本的格数" : "空白中缺前体的格数",
        ["空白格", "符合追查"],
        [
          ["hh 且有标志版本", [hidden, hidden]],
          ["hh 且 ii", [both, query ? 0 : both]],
          ["有前体且 ii", [plain, 0]],
          ["空白合计", [blank, hits + "*"]],
          ["所求比例", [hits + "/" + blank, pct(answer) + "*"]],
        ],
      );
      return {
        prompt: `虚构卡片的两处亲本组合为 ${markPair} 和 ${hPair}。每处正常分离，独立分配、随机结合、等存活。至少一份 H 就有前体。有前体时，P、Q 各自显示标志，ii 空白。hh 缺前体，一律空白。随机一张空白子代卡${target}的概率是多少？${percentInput}`,
        figure: pairs("两个位点与卡面", [
          ["标志位点", markPair],
          ["前体位点", hPair],
          ["有前体", "P、Q 可见"],
          ["没有前体", "全部空白"],
          ["追查", target],
        ]),
        ...percent,
        answer: 100 * answer,
        hint: "把没有任何标志版本的 ii 和看不见标志的空白分开。既是 hh 又是 ii 的格子只登记一次。",
        guide: [
          amount(
            "标志位点的四个等权格中有几格是 ii？",
            empty,
            "格",
            [0],
            "双方都要传出 i。",
            `左方传 i 的机会为 1/2，右方为 ${marker ? "1" : "1/2"}，所以 ii 占 ${empty}/4。`,
          ),
          amount(
            "前体位点的四个等权格中有几格是 hh？",
            missing,
            "格",
            [1, 3],
            "逐方检查能否传出 h。",
            `${hPair} 下，hh 占 ${missing}/4。只有 hh 缺前体。`,
          ),
        ],
        steps: [
          `两个位点各画四个等权格。标志位点有 ${empty} 格是 ii，另外 ${4 - empty} 格带 P 或 Q。前体位点有 ${missing} 格为 hh，另外 ${4 - missing} 格有前体。`,
          `两处独立，合起来有 16 格。缺前体的 ${4 * missing} 格都空白，其中 ${both} 格同时为 ii。再加有前体但为 ii 的 ${plain} 格，共 ${blank} 格空白。另有 ${visible} 格可见，两者相加应为 16。`,
          `${query ? "空白中带 P 或 Q 的只能是缺前体且不为 ii 的 " + hidden + " 格。" : "缺前体的还包括同时为 ii 的 " + both + " 格，共 " + hits + " 格。"}把分母换成空白格，得 ${hits}/${blank} ≈ ${pct(answer)}。`,
        ],
        stepFigures: [
          table(
            "每个位点各四格",
            ["第一类", "第二类"],
            [
              ["标志", ["有标志版本 " + (4 - empty), "ii " + empty]],
              ["前体", ["有 " + (4 - missing), "缺 " + missing]],
            ],
          ),
          table(
            "高亮三格合计为空白总数",
            ["有 P 或 Q", "ii"],
            [
              ["有前体", [visible, plain + "*"]],
              ["缺前体", [hidden + "*", both + "*"]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [25 * empty, "这是 ii 占全部记录的比例。先找出所有空白卡，再按题目指定的来源取其中一部分。"],
        ],
      };
    },
  }),
  numeric({
    key: "C03-U03/x-family-followup",
    title: "从双显性 F₂ 追到同一家系的 F₃",
    intro:
      "双显性的 F₂ 可能只在一处分离，也可能两处都分离。只有 AaBb 能在自交记录里留下 aabb。一个家系的几张 F₃ 卡共享同一个 F₂ 亲本，因此先抽亲本，再在这个条件下累计观察。",
    boundary:
      "两个位点完全显性，四种外观可以区分，独立分配、等存活。给定亲本后每张卡独立。双显性 F₂ 亲本只要有一张后代卡为 aabb，就可确定它是 AaBb。有限记录中未见 aabb，只能降低 AaBb 的可能性，不能将其排除。",
    task: "先求同一家中至少见到一次双隐性的概率，再切到全未见时反查亲本。增加家系记录张数，看两个概率向哪个方向变化。",
    metric: "当前家系问题的概率",
    refs: { slides: [55, 56, 57, 58], zh: [31], en: [65, 66, 67] },
    axes: [range("同一家记录", 1, 12, 1, 4, "张"), choose("所求事件", ["见过双隐", "全未见后反查"], 0)],
    formula: String.raw`q=(15/16)^m,\quad P(\text{见过})=\tfrac49(1-q),\quad P(AaBb\mid\text{未见})=\frac{4q}{5+4q}`,
    solve: ([m, inverse]) => {
      const miss = (15 / 16) ** m,
        found = (4 * (1 - miss)) / 9,
        unobserved = (5 + 4 * miss) / 9;
      const posterior = (4 * miss) / (5 + 4 * miss),
        answer = inverse ? posterior : found;
      const question = inverse
        ? "已知整家全未见 aabb，原来抽到的亲本是 AaBb 的条件概率是多少"
        : "同一家中至少出现一次 aabb 的概率是多少";
      const families = table(
        "把九份亲本权重按记录拆开",
        ["见过", "全未见"],
        [
          ["其他亲本", [0, 5]],
          ["AaBb", [decimal(4 * (1 - miss), 6), decimal(4 * miss, 6)]],
          ["合计", [decimal(9 * found, 6), decimal(9 * unobserved, 6)]],
        ],
      );
      const proof = table(
        "观察结果决定分母",
        ["分子权重", "分母权重", "条件概率"],
        [
          ["见过双隐", [decimal(9 * found, 6), 9, pct(found) + (inverse ? "" : "*")]],
          [
            "全未见后反查",
            [decimal(4 * miss, 6), decimal(9 * unobserved, 6), pct(posterior) + (inverse ? "*" : "")],
          ],
        ],
      );
      return {
        prompt: `模拟植物 AaBb 自交得 F₂。两个位点完全显性，四种外观可辨，各代正常分离、独立分配、随机结合、各型等存活。从双显性的 F₂ 等概率抽一个亲本并固定，查看它自交形成的 ${m} 张 F₃ 子代卡，给定亲本后各张独立。${question}？${percentInput}`,
        figure: pairs("只抽一次亲本", [
          ["初代", "AaBb 自交"],
          ["F₂ 范围", "双显性"],
          ["亲本", "固定同一个"],
          ["F₃ 张数", m],
          ["观察", inverse ? "全未见 aabb" : "是否见到 aabb"],
        ]),
        ...percent,
        answer: 100 * answer,
        hint: "先把双显性的九格按亲本分组。对不能产生双隐性的亲本，整家全未见的概率是多少？",
        guide: [
          amount(
            "双显性 F₂ 的九格中，有几格亲本可能留下 aabb？",
            4,
            "格",
            [0, 1],
            "亲本必须既有 a 又有 b。",
            "A 位点的三格有两格 Aa，B 位点同理。两处同时杂合有 2 × 2 = 4 格。",
          ),
          amount(
            "只在 AaBb 亲本的自交十六格中，有几格不是 aabb？",
            15,
            "格",
            [0, 2, 3],
            "每处隐性纯合占四分之一。",
            "只有 1 格同时为 aa 和 bb，余下 15 格均不是 aabb。",
          ),
        ],
        steps: [
          "每处显性三格中，纯合与杂合的权重为 1∶2。双显性九格依次是 AABB、AABb、AaBB、AaBb，权重为 1、2、2、4。不分离、只分离一处、两处都分离的家系分别占 1/9、4/9、4/9。",
          `只有 AaBb 自交能出现 aabb，单张概率为 1/16。给定这个亲本，${m} 张全未见的概率 q = (15/16)^${m} ≈ ${pct(miss, 5)}。其余五份亲本权重下，全未见的概率为 1。`,
          `在九份亲本权重中，见过的有 4(1−q) ≈ ${decimal(9 * found, 6)} 份，全未见的有 5 + 4q ≈ ${decimal(9 * unobserved, 6)} 份。两者相加为 9，计算时保留原精度。`,
          inverse
            ? `分母只取全未见的家系，分子是其中来自 AaBb 的 4q 份。所以 4q/(5+4q) ≈ ${pct(posterior)}，低于观察前的 4/9。`
            : `亲本在九份中抽一次，至少见一次的概率为 4(1−q)/9 ≈ ${pct(found)}。增加同一家记录张数，只会让它逐渐接近 4/9。`,
        ],
        stepFigures: [
          table(
            "双显组内的四种亲本",
            ["权重", "可分离的位点"],
            [
              ["AABB", [1, "无"]],
              ["AABb", [2, "B"]],
              ["AaBB", [2, "A"]],
              ["AaBb", ["4*", "A 和 B"]],
            ],
          ),
          tree("固定亲本再看整家", "9 份", [
            ["其他 5 份", "全未见", "100%"],
            ["AaBb 4 份", "全未见", pct(miss, 5)],
            ["AaBb 4 份", "见过", pct(1 - miss, 5)],
          ]),
          families,
          proof,
        ],
        proof,
        pitfalls: [
          inverse
            ? [400 / 9, "这是没读家系记录之前的亲本比例。全未见会减小双杂合亲本的相对权重。"]
            : [100 * (1 - miss), "这个计算已经假定亲本是 AaBb，还需计入它在双显性 F₂ 中所占的比例。"],
        ],
      };
    },
  }),
  numeric({
    key: "C03-U03/x-masking-fit",
    title: "同样三种颜色，哪两格被合并了",
    intro:
      "把双杂合自交的四格固定为 A_B_、A_bb、aaB_、aabb。若有 A 就显深色，前两格合并。若 bb 会遮盖 A，第二格就和末格同为浅色。两种解释都给三类，却只有一格的颜色归属不同。",
    boundary:
      "按深、中、浅的固定次序比较两个事先给定的模型，各有两个自由度。两项 χ² 的差只用来比较本表的偏离大小，不能把差值另当 χ² 查表，也不能断定偏差小的机制就是真实原因。",
    task: "固定总数和中色偏差，增加浅色所占的份额。找出 χ² 差改变正负的位置，再查看两个模型各自能否通过同一项拟合检查。",
    metric: "χ² 差（甲减乙）",
    refs: {
      slides: [64, 65, 66, 69, 70, 71, 78, 82],
      zh: [90, 91, 92, 93],
      guide: [39, 44],
      en: [74, 95, 96, 108],
    },
    axes: [
      range("总记录数", 96, 176, 16, 160, "条"),
      range("浅色占十六分之几", 1, 4, 1, 1),
      range("中色偏离 3/16", -5, 5, 1, 5, "条"),
    ],
    formula: String.raw`\Delta=\chi^2_{\text{甲}}-\chi^2_{\text{乙}},\qquad \chi^2=\sum_i\frac{(O_i-E_i)^2}{E_i}`,
    solve: ([n, s, d]) => {
      const m = n / 16,
        labels = ["深", "中", "浅"];
      const obs = [(13 - s) * m - d, 3 * m + d, s * m];
      const first = [12 * m, 3 * m, m],
        second = [9 * m, 3 * m, 4 * m];
      const terms = (e: number[]) => e.map((v, i) => (obs[i] - v) ** 2 / v);
      const a = terms(first),
        b = terms(second),
        x = sum(a),
        y = sum(b),
        answer = x - y;
      const decideFit = (v: number) => (v > 5.991 ? "拒绝" : "不拒绝");
      const proof = table(
        "分别检验，再比偏差",
        ["χ²", "自由度", "0.05 水平"],
        [
          ["甲", [decimal(x, 6), 2, decideFit(x)]],
          ["乙", [decimal(y, 6), 2, decideFit(y)]],
          ["甲减乙", [answer.toFixed(3) + "*", "—", answer < 0 ? "甲偏差小" : "乙偏差小"]],
        ],
      );
      return {
        prompt: `模拟 AaBb 自交，两处正常分离、独立分配、随机结合、各型等存活。${n} 条独立记录按深、中、浅依次为 ${obs.join("、")}。两模型都把 A_B_ 记深、aaB_ 记中、aabb 记浅，A_bb 在甲中记深、乙中记浅。下划线表示另一份不限。分别求未校正 Pearson χ²，填甲减乙的差（无量纲，保留三位小数，可为负数）。`,
        figure: bars(
          "按固定色序记录",
          "条",
          labels.map((name, i) => [name, obs[i]]),
        ),
        answer,
        unit: "",
        tolerance: tol(3),
        hint: "两张期望表只在深、浅两类有差异。先按颜色归并权重，再用各自的期望作分母。",
        guide: [
          amount(
            "按甲模型，每 16 份中深色占几份？",
            12,
            "份",
            [0],
            "把 A_B_ 与 A_bb 两格相加。",
            "双杂合自交的四格权重为 9、3、3、1，甲把前两格合并，深色占 9 + 3 = 12 份。",
          ),
          decide(
            "两项 χ² 相减时，哪一类的贡献必然抵消？",
            ["中色", "浅色"],
            0,
            [1, 2],
            "对两种解释检查同一类的观察和期望。",
            `中色在两表均为 aaB_，期望均为 ${3 * m} 条，单格贡献完全相同。`,
          ),
        ],
        steps: [
          "四格原始权重为 9∶3∶3∶1。甲把 A_bb 并入深色，得到 12∶3∶1。乙把 A_bb 并入浅色，得到 9∶3∶4。两种解释对中色预期相同。",
          `每份理论权重对应 ${n} ÷ 16 = ${m} 条。按深、中、浅，甲期望为 ${first.join("、")} 条，乙为 ${second.join("、")} 条。两表都按原色序与观察数配对。`,
          `逐格用偏差的平方除以各自期望。甲的三项为 ${a.map((v) => decimal(v, 6)).join(" + ")}，乙为 ${b.map((v) => decimal(v, 6)).join(" + ")}。保留原精度求和，分别约为 ${decimal(x, 6)} 和 ${decimal(y, 6)}。`,
          `甲减乙约为 ${answer.toFixed(3)}，所以${answer < 0 ? "甲" : "乙"}的偏差较小。两表都没有估参，自由度为 3 − 1 = 2。分别与 0.05 水平的临界值 5.991 比较，${decideFit(x)}甲，${decideFit(y)}乙。差值本身不用于查表。`,
        ],
        stepFigures: [
          table(
            "只有一格改了颜色",
            ["权重", "甲", "乙"],
            [
              ["A_B_", [9, "深", "深"]],
              ["A_bb", [3, "深*", "浅*"]],
              ["aaB_", [3, "中", "中"]],
              ["aabb", [1, "浅", "浅"]],
            ],
          ),
          table(
            "按色序对齐两张表",
            ["观察", "甲期望", "乙期望"],
            labels.map((l, i) => [l, [obs[i], first[i], second[i]]]),
          ),
          table(
            "两张表的各格贡献",
            ["甲", "乙"],
            labels.map((l, i) => [l, [decimal(a[i], 6), decimal(b[i], 6)]]),
          ),
          proof,
        ],
        proof,
        pitfalls: [[-answer, "两种顺序会得到相反数。核对题目指定的甲减乙，保留差值的正负。"]],
      };
    },
  }),
  numeric({
    key: "C03-U03/x-branch-colors",
    title: "经过两道共同条件后，怎样分出两种单色",
    intro:
      "一张颜色卡先看 A，再看 B。两者都通过，才读末端的 C 和 D。末端标志可以同时出现，所以只显一种颜色必须拆成两条互斥的路，混色要另记。",
    boundary:
      "虚构的颜色判读图。四项相互独立，各卡按同一组概率产生。共同条件决定后面的标志能否看见，不改变标志本身的概率。各类给出理论期望，实际计数会波动。",
    task: "把 C 和 D 都调到 3/4。试着直接相加两种标志的概率，再沿末端四格检查混色被多算了几次。",
    metric: "恰有一种末端颜色的期望数",
    refs: { slides: [51, 52, 57, 58, 66, 68, 77], zh: [93], en: [97, 108] },
    axes: [
      choose("A 通过", ["1/4", "1/2", "3/4"], 1),
      choose("B 通过", ["1/4", "1/2", "3/4"], 2),
      choose("C 出现", ["1/4", "1/2", "3/4"], 1),
      choose("D 出现", ["1/4", "1/2", "3/4"], 2),
    ],
    formula: String.raw`E=Np_Ap_B[p_C(1-p_D)+(1-p_C)p_D]`,
    solve: (x) => {
      const [a, b, c, d] = x.map((i) => (i + 1) / 4),
        labels = ["A 通过", "B 通过", "C 出现", "D 出现"];
      const n = 256,
        first = n * a,
        both = first * b,
        none = both * (1 - c) * (1 - d);
      const onlyC = both * c * (1 - d),
        onlyD = both * d * (1 - c),
        mix = both * c * d,
        answer = onlyC + onlyD;
      const proof = table(
        "六个互斥终点",
        ["期望张数", "计入单色"],
        [
          ["未过 A", [n - first, "否"]],
          ["只过 A", [first - both, "否"]],
          ["无末标", [none, "否"]],
          ["仅 C", [onlyC, "是*"]],
          ["仅 D", [onlyD, "是*"]],
          ["混色", [mix, "否"]],
          ["合计", [n, answer + " 张*"]],
        ],
      );
      return {
        prompt: `有 256 张虚构色卡，每张的四项彼此独立，A、B 通过和 C、D 出现的概率依次为 ${x.map((i) => ["1/4", "1/2", "3/4"][i]).join("、")}。未过 A 记白，过 A 未过 B 记黄。A、B 都过才读 C、D，分别显示蓝、红，同时出现记混色，两者都无记灰。预计有多少张只显蓝色或只显红色？填整数，单位为张。`,
        figure: pairs("共同条件和两种末标", [
          ["总计", n + " 张"],
          ...labels.map((l, i): [string, string] => [l, ["1/4", "1/2", "3/4"][x[i]]]),
        ]),
        answer,
        unit: "张",
        tolerance: 0,
        hint: "先算有多少卡能读末端颜色。只显蓝色还要求红色标志没有出现。",
        guide: [
          amount(
            "预计有多少张能读到末端这一层？",
            both,
            "张",
            [0, 1, 2],
            "只有两道共同条件都通过才进入末端。",
            `独立条件相乘，256 × ${a} × ${b} = ${both} 张。`,
          ),
          decide(
            "在可读末端的卡中，只显蓝色应满足什么？",
            ["有 C 即可", "有 C 且没有 D"],
            1,
            [3, 4],
            "先排除混色。",
            "C 与 D 可以同时出现，这部分要归在混色里。",
          ),
        ],
        steps: [
          `过 A 的期望为 256 × ${a} = ${first} 张，再过 B 的有 ${first} × ${b} = ${both} 张。先分出去的白、黄分别为 ${n - first}、${first - both} 张。`,
          `余下 ${both} 张中，仅 C 有 ${both} × ${c} × ${1 - d} = ${onlyC} 张，仅 D 有 ${both} × ${1 - c} × ${d} = ${onlyD} 张。两者都有的 ${mix} 张只算混色。`,
          `两种单色互斥，合计 ${onlyC} + ${onlyD} = ${answer} 张。反查全部终点，白 ${n - first}、黄 ${first - both}、灰 ${none}、单色 ${answer}、混色 ${mix}，恰好合回 256 张。`,
        ],
        stepFigures: [
          tree("先判断两道共同条件", "256 张", [
            ["未过 A", "白", n - first + " 张"],
            ["过 A", "未过 B · 黄", first - both + " 张"],
            ["过 A", "再过 B", both + " 张"],
          ]),
          table(
            "两种标志可以共存",
            ["有 D", "无 D"],
            [
              ["有 C", [mix, onlyC + "*"]],
              ["无 C", [onlyD + "*", none]],
            ],
          ),
          proof,
        ],
        proof,
        pitfalls: [[both * (c + d), "把有 C 和有 D 的记录直接相加，混色会算两次。题目要求混色一次也不计。"]],
      };
    },
  }),
  numeric({
    key: "C03-U04/x-phenotype-axes",
    title: "双杂合子占同外观组的多少",
    intro:
      "AaBb 自交有九种基因型，能看到多少类取决于两个观察项目。若一项能认出杂合子，另一项把杂合子并到纯合端，就剩六类。还要回到原来的格数，才能判断同一外观里有多少双杂合子。",
    boundary:
      "按 AA、Aa、aa 和 BB、Bb、bb 的顺序逐轴读表。每轴两种纯合型始终可辨，杂合型可单列或只与一端合并。给的是精确理论比。仅凭 1∶2∶1 不能区分共显性和不完全显性。",
    task: "先让行分三类、列分两类。把列从 3∶1 改成 1∶3，找出哪一列包含 Bb。再让两轴都分三类，观察双杂合子是否还有外观相同的伙伴。",
    metric: "同一外观组中 AaBb 的比例",
    refs: { slides: [82, 83, 84, 115], guide: [42, 43], en: [85], zh: [31] },
    axes: [choose("行的理论比", ["3∶1", "1∶2∶1", "1∶3"], 1), choose("列的理论比", ["3∶1", "1∶2∶1", "1∶3"], 0)],
    formula: String.raw`P(AaBb\mid\text{同外观})=\frac{2\times2}{w_\text{行}w_\text{列}}`,
    solve: ([r, c]) => {
      const split = (mode: number, letter: string) => {
        const forms = [letter + letter, letter + letter.toLowerCase(), letter.toLowerCase().repeat(2)];
        const members = [
          [[0, 1], [2]],
          [[0], [1], [2]],
          [[0], [1, 2]],
        ][mode];
        const names = members.map((g) => g.map((i) => forms[i]).join("、"));
        const weights = members.map((g) => sum(g.map((i) => [1, 2, 1][i])));
        const at = members.findIndex((g) => g.includes(1));
        return { names, weights, at, ratio: weights.join("∶"), weight: weights[at] };
      };
      const row = split(r, "A"),
        col = split(c, "B"),
        classes = row.names.length * col.names.length;
      const size = row.weight * col.weight,
        answer = 4 / size;
      const merged = table(
        "外观表中的等权格数",
        col.names,
        row.names.map((name, i) => [
          name,
          col.weights.map((w, j) => String(row.weights[i] * w) + (i === row.at && j === col.at ? "*" : "")),
        ]),
      );
      const proof = path(
        "从同外观组回到双杂合",
        [
          ["Aa 所在行", row.names[row.at]],
          ["Bb 所在列", col.names[col.at]],
          ["同外观", size + " 格"],
          ["其中 AaBb", "4 格"],
          ["条件比例", pct(answer)],
        ],
        [4],
      );
      return {
        prompt: `虚构 AaBb 自交，正常分离、独立分配、随机结合、等存活。两个观察项目分别按 AA、Aa、aa 的顺序排成行，按 BB、Bb、bb 的顺序排成列。每轴两端不同，杂合型可单列或与一端合并，外观由行列共同确定。合并后行的理论比为 ${row.ratio}，列为 ${col.ratio}。在与 AaBb 外观相同的子代中，随机一个确为 AaBb 的概率是多少？${percentInput}`,
        figure: pairs("合并后的两条边际", [
          ["亲本", "AaBb 自交"],
          ["行", row.ratio],
          ["列", col.ratio],
          ["目标外观", "与 AaBb 相同"],
        ]),
        ...percent,
        answer: 100 * answer,
        hint: "每轴合并前的三种基因型各占 1、2、1 份。找出含杂合型的那一行、那一列。",
        guide: [
          amount(
            "按四份权重计，含 Aa 的整行占几份？",
            row.weight,
            "份",
            [0, 1],
            "三行时看中行，两行时找并入杂合型的一端。",
            `${row.names[row.at]} 在同一行，共 ${row.weight} 份。`,
          ),
          amount(
            "同理，含 Bb 的整列占几份？",
            col.weight,
            "份",
            [0, 2],
            "看列的理论比是否在一端合并了两份。",
            `${col.names[col.at]} 在同一列，共 ${col.weight} 份。`,
          ),
        ],
        steps: [
          "每处的三种基因型权重都是 1∶2∶1。两处独立相乘得九种基因型、十六个等权格，正中的 AaBb 来自 2 × 2 = 4 格。",
          `按行比 ${row.ratio}，Aa 在第 ${row.at + 1} 行，行内有 ${row.names[row.at]}。按列比 ${col.ratio}，Bb 在第 ${col.at + 1} 列，列内有 ${col.names[col.at]}。两轴可分出 ${row.names.length} × ${col.names.length} = ${classes} 种外观。`,
          `同一外观落在这行与这列的交点，占 ${row.weight} × ${col.weight} = ${size} 格。四格 AaBb 全在其中，所以所求为 4/${size} ≈ ${pct(answer)}。${size === 4 ? "两轴都能把杂合子单列，这个外观唯一对应 AaBb。" : "其余 " + (size - 4) + " 格与 AaBb 外观相同，但基因型不同。"}`,
        ],
        stepFigures: [
          table(
            "九种基因型的权重",
            ["BB", "Bb", "bb"],
            [
              ["AA", [1, 2, 1]],
              ["Aa", [2, "4*", 2]],
              ["aa", [1, 2, 1]],
            ],
          ),
          merged,
          proof,
        ],
        proof,
        pitfalls: [[25, "这是 AaBb 在所有子代中的比例。观察已经限定了一个外观组，分母要随合并方式改变。"]],
      };
    },
  }),
  numeric({
    key: "C03-U04/x-light-families",
    title: "同为浅色的 F₂，会留下相同的记录吗",
    intro:
      "浅色和深色纯系的 F₁ 全是中色，可以有两种解释。单个位点的杂合子显中色。另一种解释中，cc 让不同的 B 位点组合都呈浅色。浅色组中看不出的差别，会在下一代的家系记录里显出来。",
    boundary:
      "用虚构颜色卡比较两个给定模型。F₂ 来自 F₁ 自交。每次重抽时按同一条件分布独立放回抽取。固定亲本时，只有给定其基因型，后代卡才相互独立。有限记录全为中色不能排除双位点模型。",
    task: "先看固定一张浅色亲本卡的四个后代，再换成每个后代都重抽亲本。比较全为中色的机会，解释哪一种会随着张数增加而接近 1/4。",
    metric: "双位点下全为中色的概率",
    refs: { slides: [84, 89, 90, 91, 92, 93, 98], zh: [93], en: [104, 108] },
    axes: [range("后代记录", 2, 5, 1, 4, "张"), choose("浅色亲本卡", ["固定一次", "逐张重抽"], 0)],
    formula: String.raw`P_{\text{固定}}=\sum_i w_ip_i^m,\qquad P_{\text{重抽}}=\left(\sum_i w_ip_i\right)^m`,
    solve: ([m, redraw]) => {
      const parents = ["BB", "Bb", "bb"];
      const mid = parents.map((g) => cross(g, "bb").filter((r) => r.g === "Bb").length / 4);
      const single = (mid[0] + 2 * mid[1] + mid[2]) / 4,
        fixed = sum(mid.map((v, i) => v ** m * [1, 2, 1][i])) / 4,
        renewed = single ** m;
      const answer = redraw ? renewed : fixed;
      const rule = redraw
        ? "每张后代卡都独立重抽一张浅色 F₂ 亲本卡，抽后放回"
        : "整组只随机抽一次浅色 F₂ 亲本卡并固定";
      const proof = table(
        "同一外观，两种抽法",
        ["一张中色", m + " 张全为中色"],
        [
          ["单个位点", ["100%", "100%"]],
          ["两处 · 固定", [pct(single), pct(fixed, 4) + (redraw ? "" : "*")]],
          ["两处 · 重抽", [pct(single), pct(renewed, 4) + (redraw ? "*" : "")]],
        ],
      );
      return {
        prompt: `模拟两位点模型中 B_C_ 为中色，bbC_ 深色，所有 cc 均浅色，下划线表示另一份不限。BbCc 自交得 F₂，各代正常分离、独立分配、随机结合且等存活。只从浅色 F₂ 中等概率抽亲本，另一方恒为 bbCC。${rule}。给定亲本后每张后代卡独立。${m} 张后代卡全部为中色的概率是多少？填百分号前的数，保留四位小数。`,
        figure: pairs("浅色组的下一代", [
          ["F₂ 来源", "BbCc 自交"],
          ["亲本范围", "浅色 cc"],
          ["另一方", "bbCC"],
          ["抽亲本", redraw ? "逐张重抽" : "固定一张"],
          ["后代卡", m + " 张"],
        ]),
        answer: 100 * answer,
        unit: "%",
        tolerance: tol(4),
        hint: "浅色只能确定 cc。先在浅色组里找出 B 位点的三种可能，再决定在哪一步取幂。",
        guide: [
          amount(
            "在浅色 F₂ 中，Bbcc 占百分之几？",
            50,
            "%",
            [0, 1],
            "两个位点独立，只看 cc 不改变 B 位点的分布。",
            "Bb 自交四格中有两格是 Bb，所以浅色组中 Bbcc 占 1/2。",
          ),
          decide(
            "若本次浅色亲本为 BBcc，和 bbCC 对应的子代是什么颜色？",
            ["必为中色", "深色和中色各半"],
            0,
            [1, 2],
            "两处都要看哪一方能提供大写版本。",
            "两方分别只传 Bc 和 bC，合在一起是 BbCc，必为中色。",
          ),
        ],
        steps: [
          "单个位点下，浅色 LL 与深色 DD 的子代都是中色 DL，DL 自交的中、深、浅为 2∶1∶1。双位点下，浅色 BBcc 与深色 bbCC 的子代都是中色 BbCc，BbCc 自交的中、深、浅为 9∶3∶4。浅色的四份是 BBcc 一份、Bbcc 两份、bbcc 一份。",
          "另一方 bbCC 总传 bC，后代都有 C。能否为中色只取决于浅色亲本传不传 B。按 BBcc、Bbcc、bbcc 的顺序，一张中色的概率分别为 1、1/2、0，按 1∶2∶1 加权得 1/2。",
          redraw
            ? `每张都重抽亲本，重新按 1∶2∶1 平均。当次为中色的概率是 1/2。各张独立，所以 ${m} 张全为中色的概率是 (1/2)^${m} = ${pct(renewed, 4)}。`
            : `整组用同一亲本，先把各自的概率取 ${m} 次幂，再按亲本权重平均。全为中色的概率为 1/4 × 1 + 1/2 × (1/2)^${m} + 1/4 × 0 = ${pct(fixed, 4)}。`,
          `同样观察 ${m} 张，固定亲本得到 ${pct(fixed, 4)}，逐张重抽得到 ${pct(renewed, 4)}。固定时有 1/4 的亲本是 BBcc，它们整家必为中色。两种抽法下全为中色都有可能，单凭这一结果不能决定模型。`,
        ],
        stepFigures: [
          tracks("两种模型下的浅色来源", [
            ["单个位点", ["LL", "LL", "LL", "LL"]],
            ["两位点", ["BBcc", "Bbcc*", "Bbcc*", "bbcc"]],
          ]),
          tree("浅色亲本给一张中色卡的机会", "cc", [
            ["BBcc", "必传 B", "100%"],
            ["Bbcc", "传 B 或 b", "50%"],
            ["bbcc", "只能传 b", "0%"],
          ]),
          redraw
            ? tracks("每张重新平均后再相乘", [
                ["后代序号", seq(m).map((i) => String(i + 1))],
                ["中色概率", seq(m).map(() => "1/2")],
              ])
            : table(
                "固定后按整家加权",
                ["亲本份额", "全为中色", "加权贡献"],
                parents.map((g, i) => [
                  g + "cc",
                  [[1, 2, 1][i] + "/4", pct(mid[i] ** m, 4), pct(([1, 2, 1][i] * mid[i] ** m) / 4, 4)],
                ]),
              ),
          proof,
        ],
        proof,
        pitfalls: [
          [
            100 * (redraw ? fixed : renewed),
            redraw
              ? "这是整组只抽一次亲本的结果。每张重抽时，各张都要重新混合三类亲本。"
              : "这相当于每张都换亲本。固定亲本时先算各类家系全为中色的概率，再加权。",
          ],
        ],
      };
    },
  }),
  numeric({
    key: "C03-U05/x-phenocopy",
    title: "看到相同斑纹，怎样反查来源",
    intro:
      "外显率以指定基因型为分母。若另一种基因型也能因环境出现同样斑纹，这些拟表型会进入有纹组。看到斑纹后反查基因型，就要把两条来源都算进分母。",
    boundary:
      "仅用虚构课堂分布，Gg 和 gg 是全部类型。题设明确 gg 的同样外观由环境引起，才称为拟表型。观察口径固定，有纹组非空。相同外观本身不能证明成因相同。",
    task: "先让两组有纹率相同，再将拟表型率降到零。看有纹记录中 Gg 的份额何时与原来一样，何时达到 100%。",
    metric: "有纹组中 Gg 的比例",
    refs: { slides: [104, 105, 106, 108, 110, 114], zh: [73, 74], en: [91, 92, 93] },
    axes: [
      range("Gg 原占比", 20, 80, 10, 40, "%"),
      range("Gg 外显率", 20, 100, 5, 75, "%"),
      range("gg 拟表型率", 0, 40, 10, 10, "%"),
    ],
    formula: String.raw`P(Gg\mid T)=\frac{pf}{pf+(1-p)b}`,
    solve: ([P, F, B]) => {
      const g = 10 * P,
        rest = 1000 - g,
        left = (g * F) / 100,
        right = (rest * B) / 100,
        all = left + right;
      const prob = left / all;
      const proof = table(
        "把理论分布折成千份",
        ["有纹", "无纹", "总份数"],
        [
          ["Gg", [left + "*", g - left, g]],
          ["gg", [right, rest - right, rest]],
          ["总计", [all + "*", 1000 - all, 1000]],
          ["其中 Gg", [pct(prob) + "*", "—", P + "%"]],
        ],
      );
      const conclusion =
        F === B
          ? "两组有纹率相同，观察斑纹没有改变 Gg 的比例。"
          : B === 0
            ? "gg 不会有纹，所以这里的有纹卡全是 Gg。"
            : F > B
              ? "Gg 更常表现，因而它在有纹组中的份额上升。"
              : "gg 在本题中更常有纹，所以在有纹组中 Gg 的份额反而下降。";
      return {
        prompt: `虚构卡片只有 Gg 和 gg，Gg 占 ${P}%。Gg 的斑纹外显率为 ${F}%，gg 因环境出现相同斑纹的概率为 ${B}%。把这些比例视为确切概率。随机一张卡已经观察到有纹，它是 Gg 的条件概率是多少？${percentInput}`,
        figure: pairs("两类来源共用一个外观", [
          ["Gg 占全体", P + "%"],
          ["Gg 中有纹", F + "%"],
          ["gg 中有纹", B + "%"],
        ]),
        ...percent,
        answer: 100 * prob,
        hint: "把全体折成 1000 份，分别从 Gg 和 gg 中取出有纹的部分。只在这两部分中重新求比例。",
        guide: [
          amount(
            "若全体折成 1000 份，Gg 且有纹占多少份？",
            left,
            "份",
            [0, 1],
            "先分出 Gg，再乘它的外显率。",
            `1000 × ${P}% × ${F}% = ${left} 份。`,
          ),
          amount(
            "同一千份中，gg 且有纹占多少份？",
            right,
            "份",
            [0, 2],
            "gg 所占比例和 Gg 互补。",
            `1000 × ${100 - P}% × ${B}% = ${right} 份。`,
          ),
        ],
        steps: [
          `把全体按理论权重折成 1000 份。Gg 占 p = ${P}%，共 ${g} 份。gg 占 ${100 - P}%，共 ${rest} 份。`,
          `Gg 的外显率 f = ${F}%，其中 ${g} × ${F}% = ${left} 份有纹。gg 的拟表型率 b = ${B}%，其中 ${rest} × ${B}% = ${right} 份有纹。有纹事件 T 共 ${all} 份，占全体 ${decimal(all / 10)}%。`,
          `观察到有纹后只看这 ${all} 份，其中 ${left} 份来自 Gg，条件概率为 ${left}/${all} ≈ ${pct(prob)}。${conclusion}`,
        ],
        stepFigures: [
          table(
            "先按基因型分组",
            ["总体份额", "折合份数"],
            [
              ["Gg", [P + "%", g]],
              ["gg", [100 - P + "%", rest]],
            ],
          ),
          tree("组内有纹的两条来路", "1000 份", [
            ["Gg " + g + " 份", F + "% 有纹", left + " 份"],
            ["gg " + rest + " 份", B + "% 有纹", right + " 份"],
          ]),
          proof,
        ],
        proof,
        pitfalls: [[left / 10, "这是在全部记录里同时为 Gg 且有纹的比例。这里取的是有纹记录中的份额。"]],
      };
    },
  }),
  reason({
    key: "C03-U06/x-origin-reset",
    title: "同一份 A 到了下一代还会沉默吗",
    intro:
      "在一个有基因组印记的核位点，拷贝是否表达可以取决于它从哪一方传来。追踪同一份 A，要分开记它在中间代的来源和它传给下一代时的新来源。版本没变，表达状态却可能改变。",
    boundary:
      "只讨论指定观察阶段、指定组织的简化模型，每代按直接传递方重置印记，只有指定来源的拷贝表达。版本按常染色体规律分离。这里追踪核拷贝，与核外遗传和母体基因型影响子代表型的模型分开。",
    task: "设定只表达父源，让中间代的 A 来自母方。切换中间代在下一代中的角色，比较得到 A 的机会和得到且表达 A 的机会。",
    refs: { slides: [116, 117, 118], en: [524, 525], guide: [85] },
    axes: [
      choose("中间代 A 来自", ["母方", "父方"], 0),
      choose("中间代传给子代时是", ["母方", "父方"], 1),
      choose("只表达", ["母源", "父源"], 1),
    ],
    solve: ([origin, role, express]) => {
      const sides = ["母方", "父方"],
        source = sides[origin],
        from = sides[role],
        active = sides[express];
      const current = origin === express,
        next = role === express,
        switchedOn = !current && next;
      const state = (v: boolean) => (v ? "表达" : "沉默");
      const why = `中间代的 A 来自${source}，处于${state(current)}状态。子代收到的 A 来自${from}，处于${state(next)}状态。`;
      const proof = table(
        "分开看传到和表达",
        ["A 的直接来源", "A 的状态", "占全部子代"],
        [
          ["中间代 Aa", [source, state(current), "—"]],
          ["子代 Aa", [from, state(next) + "*", "1/2"]],
          ["子代 aa", ["无 A", "无 A", "1/2"]],
          ["得到且表达 A", [from, next ? "表达" : "无此类子代", next ? "1/2*" : "0*"]],
        ],
      );
      return {
        prompt: `某虚构常染色体核位点每代都按直接传递方重置印记，指定组织中只表达${active}传来的那份。中间代 Aa 的 A 来自${source}。下一代的${from}是这一个 Aa 个体，另一方为 aa。假定正常分离、等存活。已知某个子代收到了这份 A。与中间代相比，A 是从沉默转为表达吗？`,
        figure: table(
          "两次传递的已知条件",
          ["记录"],
          [
            ["中间代", ["Aa"]],
            ["A 原来来自", [source]],
            ["现在传递方", [from]],
            ["另一方", ["aa"]],
            ["每代只表达", [active + "传来的一份"]],
          ],
        ),
        check: {
          ask: "在这两代之间，A 是否由沉默转为表达？",
          options: ["是", "否"],
          answer: switchedOn ? 0 : 1,
          why,
        },
        steps: [
          `先看中间代。A 由${source}传来，题设只表达${active}的拷贝。两者${current ? "相同，所以 A 表达" : "不同，所以 A 沉默，表达的是 a"}。`,
          `Aa 正常分离，传 A 和传 a 各占 1/2。另一方为 aa，所以子代为 Aa 和 aa 的机会各半。中间代 A 的表达状态不影响传到的机会。`,
          `子代已经收到 A，按本代的直接来源判断表达。${why}${switchedOn ? "因此这次是从沉默转为表达。" : current === next ? "两代的表达状态相同。" : "这次是从表达转为沉默。"}若改看全部子代，得到且表达 A 的比例为 1/2 × ${next ? 1 : 0} = ${next ? "1/2" : "0"}。`,
        ],
        stepFigures: [
          table(
            "先读中间代的两份拷贝",
            ["直接来源", "表达状态"],
            [
              ["A", [source, state(current) + "*"]],
              ["a", [sides[1 - origin], state(!current)]],
            ],
          ),
          tree("传递机会不随沉默而变", "Aa", [
            ["传 A", "另一方传 a", "Aa · 1/2"],
            ["传 a", "另一方传 a", "aa · 1/2"],
          ]),
          proof,
        ],
        proof,
        result: why + `在全部子代中，得到 A 的机会为 1/2，得到且表达 A 的机会为 ${next ? "1/2" : "0"}。`,
      };
    },
  }),
];
