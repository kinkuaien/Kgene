import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import * as graph from "./frame-kit.ts";
import { amount, decide } from "./guide.ts";
import { floralWhorls, flowerVariants } from "../labs/development-math.ts";

const movements = [
  {
    name: "内陷",
    other: "内卷",
    record: "连续细胞片的中部凹向深处，边缘仍在原处。",
    clue: "连续的片层在中间折弯，形成一个凹窝。没有细胞越过边缘。",
    before: "●●●●●●●",
    after: ["●●···●●", "··●·●··", "···●···"],
  },
  {
    name: "内卷",
    other: "内陷",
    record: "一片连续的细胞从右缘转向内部，沿内表面继续向左延伸。",
    clue: "要跟踪片层的前缘。它绕过边缘后仍连成一片，沿内表面铺开。",
    before: "●●●●●●●",
    after: ["●●●●●●●", "······●", "···●●●●"],
  },
  {
    name: "内移",
    other: "分层",
    record: "一些细胞分别脱离表面，独自在内部移动，没有连成新片层。",
    clue: "进入深处的是分散的单细胞，彼此没有保持片状连接。",
    before: "●●●●●●●",
    after: ["●·●●●·●", "·●·····", "·····●·"],
  },
  {
    name: "分层",
    other: "内移",
    record: "原来的一片细胞变成上下近乎平行的两片，两片内部都保持连接。",
    clue: "比较前后连续片层的数目。从一片变成两片，单凭剖面无法判定细胞分裂次数。",
    before: "●●●●●●●",
    after: ["●●●●●●●", "●●●●●●●", "·······"],
  },
  {
    name: "外包",
    other: "分层",
    record: "表层细胞片向两侧铺展，覆盖更多深层区域，仍留在外表面。",
    clue: "覆盖范围扩大，表层始终连续。没有出现第二片平行的上皮。",
    before: "··●●●··",
    after: ["●●●●●●●", "·······", "·······"],
  },
];
const layers = ["外胚层", "中胚层", "内胚层"];
const tissues = ["表皮细胞", "脑神经元", "骨骼肌细胞", "肾小管上皮", "肠道上皮", "肺泡上皮"];
const lineages = ["体表上皮", "中枢神经系统", "肌组织", "泌尿系统的肾小管部分", "消化管内衬", "呼吸道内衬"];
const dotRow = (s: string) => Array.from(s, (c) => (c === "●" ? "●*" : "·"));

export const topics16: Topic[] = [
  reason({
    key: "C16-U01/x-gastrulation",
    title: "原肠运动和胚层去向",
    intro:
      "原肠形成时，细胞既能整片移动，也能单独离开表面。连续片层向内凹叫内陷，绕过边缘向内铺开叫内卷，单个细胞进入内部叫内移。一片变成两片是分层，外层铺开并包围深层是外包。",
    boundary:
      "剖面上的圆点表示被追踪区域占据的位置，不代表细胞数。另一份谱系记录来自典型脊椎动物，只追踪指定组织的细胞。一个器官可含不同胚层的成分，不能从运动名称直接推断细胞去向。",
    task: "比较两份向内弯曲的剖面，找到前缘越过折返点的一份。再比较肾小管上皮和肠道上皮的胚层来源。",
    refs: { slides: [3, 5, 7], zh: [438, 439, 440, 458] },
    axes: [
      choose("运动剖面", ["甲", "乙", "丙", "丁", "戊"], 3),
      choose("另图所示细胞", tissues, 3),
      choose("判断依据", ["剖面变化", "谱系来源"]),
    ],
    solve: ([i, j, origin]) => {
      const m = movements[i],
        cell = tissues[j],
        layer = Math.floor(j / 2);
      const alternatives = origin ? [layers[layer], layers[(layer + 1) % 3]] : [m.name, m.other];
      const swap = origin ? j % 2 : i % 2;
      const options: [string, string] = [alternatives[swap], alternatives[1 - swap]];
      const formation = `${m.clue}据此判为${m.name}。`;
      const fate = `${cell}属于${lineages[j]}，在这张脊椎动物谱系图上来自${layers[layer]}。`;
      const section = graph.tracks(`剖面上方为外侧，另追踪${cell}`, [
        ["原表层", dotRow(m.before)],
        ["后来外侧", dotRow(m.after[0])],
        ["后来中间", dotRow(m.after[1])],
        ["后来深处", dotRow(m.after[2])],
      ]);
      const lineageChart = graph.table(
        "同名上皮也可有不同来源",
        ["去向一", "去向二"],
        layers.map((v, k) => [v, [0, 1].map((a) => tissues[2 * k + a] + (j === 2 * k + a ? "*" : ""))]),
      );
      const title = `${m.name}剖面，另图的${cell}来自${layers[layer]}`;
      const proof = origin ? { ...lineageChart, title } : graph.tracks(title, section.rows);
      return {
        prompt: `有两份独立的发育记录。第一份记录原肠形成的一种局部运动。${m.record}第二份追踪典型脊椎动物的${cell}。${origin ? "第二份中的细胞来自哪个胚层？" : "第一份记录符合哪种运动？"}`,
        figure: section,
        check: {
          ask: origin ? `${cell}的胚层来源是哪一个？` : "剖面中最符合哪种运动？",
          options,
          answer: swap ? 1 : 0,
          why: origin ? fate : formation,
        },
        steps: [
          formation,
          "另看谱系。细胞移动时的深浅不一定等于最终胚层身份。要先认出指定的细胞类型，再沿分化途径往回找。",
          fate,
        ],
        stepFigures: [
          graph.path(
            "从片层到运动方式",
            [
              ["出发时", "连续上皮"],
              ["移动单位", i === 2 ? "单细胞" : "细胞片"],
              ["运动", m.name],
            ],
            [2],
          ),
          graph.tree("分开两条证据", "发育记录", [
            ["剖面", "相邻关系", m.name],
            ["谱系", cell, "来源待判"],
          ]),
          lineageChart,
        ],
        proof,
        result: `剖面显示${m.name}。另一份记录中的${cell}来自${layers[layer]}。`,
      };
    },
  }),

  reason({
    key: "C16-U02/x-potency-evidence",
    title: "发育潜能的证据属于谁",
    intro:
      "在哺乳动物的简化谱系图上，一个细胞产生三胚层的多种衍生细胞，支持多能水平。要支持全能，还需有形成完整个体及所需胚外组织的证据。干细胞的另一个条件是自我更新，即产生后代时仍能保留同等潜能的细胞。",
    boundary:
      "只判断已有记录支持什么。未见某条分支，可能只是观察不全。历史资料中的分化细胞核与原来那个完整细胞是不同的证据对象。",
    task: "选取有三胚层后代的两份记录，分别判断多能水平和自我更新。再换到只有细胞核信息的记录，检查哪些判断仍有依据。",
    refs: { slides: [6, 7, 8], guide: [254, 257, 258, 259], en: [40, 532] },
    axes: [
      choose("记录", ["神经谱系", "多组织甲", "多组织乙", "完整发育", "分化核"], 1),
      choose("待判能力", ["跨三胚层", "全能性", "自我更新"]),
    ],
    solve: ([i, j]) => {
      const nuclear = i === 4,
        renew = i === 1,
        whole = i === 3,
        three = i >= 1 && i <= 3;
      const seen = nuclear
        ? "历史记录只说明一个已分化细胞的核所含信息曾支持完整发育，没有追踪原来的完整细胞。"
        : whole
          ? "记录显示起始细胞产生了完整个体及发育所需的胚外组织。"
          : three
            ? "起始细胞的后代中记录到脑神经元、骨骼肌细胞和肠道上皮细胞。"
            : "起始细胞的后代中记录到脑神经元和星形胶质细胞。";
      const self = renew
        ? "连续多代都既有分化后代，又保留与起点有同样分化能力的细胞。"
        : "没有同等潜能持续保留的记录。";
      const claim = ["能形成三个胚层的衍生细胞", "具有全能性", "具有自我更新能力"][j];
      const support = [three, whole, renew][j];
      const scope = nuclear
        ? "历史证据表明分化核仍保有广泛的发育信息，原来那个完整细胞的去向没有记录。"
        : whole
          ? "完整个体涵盖三胚层的衍生组织，这里还有所需胚外组织的记录，符合本题的全能性判据。"
          : three
            ? "脑神经元、骨骼肌和肠道上皮分别来自外、中、内胚层。记录支持多能水平，尚未显示能形成完整个体及所需胚外组织。"
            : "两种后代都在神经谱系内，只能确认这条谱系中的多种去向。";
      const persistence = renew
        ? "多代中都保留同等潜能的细胞，支持自我更新。"
        : "缺少连续多代保留同等潜能的证据，不能仅凭产生了后代就认定自我更新。";
      const record = nuclear
        ? "只追踪核信息"
        : whole
          ? "个体及胚外组织"
          : three
            ? "神经、肌、肠上皮"
            : "神经元及星形胶质";
      const proof = graph.table(
        "原完整细胞的证据",
        ["记录", "判断"],
        ["跨三胚层", "全能性", "自我更新"].map((label, k) => [
          label,
          [
            [record, whole ? "完整发育" : "未记录", renew ? "持续保留" : "未记录"][k],
            ([three, whole, renew][k] ? "支持" : "待定") + (j === k ? "*" : ""),
          ],
        ]),
      );
      const conclusion = support
        ? `证据支持原来的完整细胞${claim}。`
        : `目前还不能断定原来的完整细胞${claim}。`;
      return {
        prompt: `一份哺乳动物发育记录如下。${seen}${self}仅凭这份资料，能否断定原来的完整细胞${claim}？`,
        figure: graph.pairs("记录的对象和范围", [
          ["对象", nuclear ? "分化细胞核" : "起始细胞"],
          ["发育记录", record],
          ["后续同等潜能", renew ? "多代保留" : "未记录"],
        ]),
        check: {
          ask: `原来的完整细胞${claim}，证据充分吗？`,
          options: ["支持", "尚不能确定"],
          answer: support ? 0 : 1,
          why: nuclear ? scope : j === 2 ? persistence : scope,
        },
        steps: [
          nuclear
            ? "先分开分化核和原细胞。原细胞当时的状态、所处环境以及核中保存的信息不能互相替代。"
            : "记录追踪的是起始细胞本身。先看它产生了哪些不同的后代，再看原有潜能是否持续保留。",
          scope,
          `${persistence}${conclusion}`,
        ],
        stepFigures: [
          graph.tree("先定位记录对象", "起点", [
            ["完整细胞", "自身的去向", nuclear ? "未知" : "已追踪"],
            ["核内信息", "分化后能否保留", nuclear ? "有记录" : "未单独考察"],
          ]),
          graph.pairs(
            "完整细胞的潜能证据",
            [
              ["已知范围", record],
              ["跨胚层", three ? "支持" : "待定"],
              ["全能性", whole ? "支持" : "待定"],
            ],
            [1, 2],
          ),
          proof,
        ],
        proof,
        result: conclusion,
      };
    },
  }),

  reason({
    key: "C16-U02/x-death-pathway",
    title: "双缺失像谁，谁就在下游吗",
    intro:
      "一条调节链上，少了某一环，凋亡水平低于常态，说明该环平时总体促进凋亡。高于常态则说明它总体抑制凋亡。要从净作用推回相邻两环的关系，还需确定谁在前、谁在后。",
    boundary:
      "只解释给定的虚构表格。假定三环构成单链，作用单调，功能完全缺失，无旁路或反馈，双缺失的结果由下游缺失决定。读数来自同一阶段。真实网络未必符合这些假设。",
    task: "只保留一对同向变化的记录，看看能排除哪些顺序。再看两对相反变化的记录，找出能串成一条链的两条线索。",
    refs: { slides: [8, 9, 10], zh: [440, 441, 458, 459] },
    axes: [
      choose("记录组", ["一", "二", "三", "四"]),
      choose("双缺失记录", ["两对异向", "仅一对异向", "仅一对同向"]),
      choose("单缺失分布", ["两低一高", "两高一低"]),
    ],
    solve: ([i, view, reverse]) => {
      const names = ["甲", "乙", "丙"];
      const [x, y, z] = [
        ["甲", "乙", "丙"],
        ["丙", "甲", "乙"],
        ["乙", "丙", "甲"],
        ["丙", "乙", "甲"],
      ][i];
      const read = (v: string) => ((v === y) !== Boolean(reverse) ? "高" : "低");
      const net = (v: string) => (read(v) === "低" ? "促进" : "抑制");
      const pair = (a: string, b: string) =>
        [a, b].sort((l, r) => names.indexOf(l) - names.indexOf(r)).join("");
      const rows =
        view === 2
          ? [[pair(x, z), read(z)]]
          : [[pair(x, y), read(y)], ...(view === 0 ? [[pair(y, z), read(z)]] : [])];
      const singles = names.map((v) => `缺${v}为${read(v)}`).join("、");
      const joints = rows.map(([v, r]) => `${v}都缺时为${r}`).join("，");
      const known = view === 0,
        order = x + " → " + y + " → " + z;
      const edge = ([v, r]: string[]) => {
        const [a, b] = v.split("");
        return read(a) === read(b)
          ? "不能排序"
          : read(a) === r
            ? b + " 在 " + a + " 前"
            : a + " 在 " + b + " 前";
      };
      const why =
        view === 2
          ? `${x}和${z}单缺失都为${read(z)}，双缺失也相同，交换两者仍符合这行记录。`
          : `${pair(x, y)}都缺时为${read(y)}，与缺${y}相同，故${y}在${x}之后。` +
            (known
              ? `${pair(y, z)}都缺时为${read(z)}，与缺${z}相同，故${z}在${y}之后。`
              : `还没有确定${z}相对这两者的位置。`);
      const alternative = x + " → " + z + " → " + y;
      const result = known
        ? `唯一顺序为${order}。相邻两环之间都是抑制，${z}对凋亡的作用是${net(z)}。`
        : `顺序不唯一。${order}和${alternative}都符合已有记录。`;
      const proof = known
        ? graph.table(
            "逐边核对净作用",
            ["直接作用于", "方向", "对凋亡净作用"],
            [
              [x, [y, "抑制*", net(x)]],
              [y, [z, "抑制*", net(y)]],
              [z, ["凋亡", net(z) + "*", net(z)]],
            ],
          )
        : graph.table(
            "两种仍相容的顺序",
            ["上游", "中间", "下游"],
            [
              ["可能一", [x, y, z]],
              ["可能二", [x, z, y]],
            ],
          );
      return {
        prompt: `某发育区有三个调节环节，按无旁路的单链作用。完全缺失时，双缺失由更下游的环节决定。相同阶段的凋亡水平通常为中，${singles}。现知${joints}。可以唯一排出三者的先后吗？`,
        figure: graph.table(
          "同一阶段的凋亡水平",
          ["缺失环节", "水平"],
          [
            ["参照", ["无", "中"]],
            ...names.map((v): [string, string[]] => ["单项" + v, [v, read(v)]]),
            ...rows.map(([v, r], k): [string, string[]] => ["双项" + (k + 1), [v, r]]),
          ],
        ),
        check: { ask: "能否唯一确定三环的次序？", options: ["能", "还有多种可能"], answer: known ? 0 : 1, why },
        steps: [
          `缺失后变低，说明原环节总体促进凋亡，反之总体抑制。${names.map((v) => v + "总体" + net(v)).join("，")}。`,
          why,
          (known
            ? "相邻环节的净作用相反，连接它们的作用就要改变正负号。"
            : "把两种候选次序分别代入，逐行看较下游者的读数。") + result,
        ],
        stepFigures: [
          graph.table(
            "从缺失读数反推净作用",
            ["单缺失", "净作用"],
            names.map((v) => [v, [read(v), net(v) + "*"]]),
          ),
          graph.table(
            "比较两次单缺失和双缺失",
            ["两项单缺失", "双缺失", "位置关系"],
            rows.map((r) => [r[0], [r[0].split("").map(read).join("、"), r[1], edge(r) + "*"]]),
          ),
          proof,
        ],
        proof,
        result,
      };
    },
  }),

  numeric({
    key: "C16-U02/x-stage-retention",
    title: "从分期记录找出首次不同步",
    intro:
      "同一批个体在各阶段的总数会变。比较两类的发育进程，要把各自的期末数除以同类的期初数。即使两类减少的个数不同，它们仍可能保留了相同的比例。",
    boundary:
      "两类标记互斥且不变，同一队列无补入，记录完整。第一次看到保留率不同，只能把差异定位在两次记录之间。仅凭数量变化不能断定最初作用时刻，也不能认定由凋亡引起。",
    task: "固定乙类在不同步区间的保留率，改变起初的两类比例。比较相对保留率和终点构成比，找出哪个指标会随起始构成改变。",
    refs: { slides: [6, 8, 9], zh: [449, 450] },
    axes: [
      range("不同步时乙保留", 20, 70, 5, 40, "%"),
      choose("不同步区间", ["前段", "后段"], 1),
      range("起初甲是乙的", 1, 4, 1, 3, "倍"),
      choose("所求指标", ["相对保留率", "终点构成比"]),
    ],
    metric: "所求比例",
    formula:
      "R_{g,i}=\\frac{n_{g,i}}{n_{g,i-1}},\\quad R_{\\rm rel}=\\frac{R_{B,i}}{R_{A,i}},\\quad f_{B,2}=\\frac{n_{B,2}}{n_{A,2}+n_{B,2}}",
    solve: ([R, late, multiple, composition]) => {
      const A = [400 * multiple, 320 * multiple, 240 * multiple],
        B = [400, late ? 320 : 4 * R, late ? (16 * R) / 5 : 3 * R];
      const stages = ["起始", "中期", "末期"];
      const rates = (counts: number[]) => [(counts[1] * 100) / counts[0], (counts[2] * 100) / counts[1]];
      const a = rates(A),
        b = rates(B);
      const index = a.findIndex((v, k) => v !== b[k]),
        segment = `${stages[index]}到${stages[index + 1]}`;
      const total = A[2] + B[2],
        share = (B[2] * 100) / total,
        rel = (100 * b[index]) / a[index];
      const answer = composition ? share : rel;
      const rateTable = graph.table(
        "同类作分母，分别算保留率",
        ["甲", "乙", "是否相同"],
        ["前段", "后段"].map((v, k) => [v, [a[k] + "%", b[k] + "%", k === index ? "不同*" : "相同"]]),
      );
      const proof = graph.table(
        "比较区间与末期两个分母",
        ["分子", "分母", "百分数"],
        [
          ["相对保留率", [b[index] + "%", a[index] + "%", rel.toFixed(2) + (composition ? "" : "*")]],
          ["乙末期占比", [B[2], total, share.toFixed(2) + (composition ? "*" : "")]],
        ],
      );
      return {
        prompt: `一批虚构个体分为固定的甲、乙两类，无补入。起始、中期、末期依次记录到甲 ${A.join("、")} 只，乙 ${B.join("、")} 只。每段的保留率等于该类段末数除以段初数。${composition ? "末期乙占全部剩余个体的百分之几？" : "找出两类保留率首次不同的区间。在该区间，乙的保留率是甲的百分之几？"}填百分号前的数，保留两位小数。`,
        figure: pairs("同一批个体的分期记录", [
          ["起始甲", A[0]],
          ["起始乙", B[0]],
          ["中期甲", A[1]],
          ["中期乙", B[1]],
          ["末期甲", A[2]],
          ["末期乙", B[2]],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: composition
          ? "只用末期仍在记录中的两类个体组成分母。"
          : "先分开求同一类在相邻记录间的保留率，再把两类的比例相除。",
        guide: [
          composition
            ? amount(
                "末期甲、乙两类共剩多少只？",
                total,
                "只",
                [4, 5],
                "只合并同一时期的计数。",
                `${A[2]} + ${B[2]} = ${total} 只。`,
              )
            : amount(
                "从起始到中期，甲减少了百分之几？",
                100 - a[0],
                "%",
                [0, 2],
                "用减少的只数除以起始甲的只数。",
                `(${A[0]}−${A[1]}) ÷ ${A[0]} = ${100 - a[0]}%，因此保留 ${a[0]}%。`,
              ),
          composition
            ? decide(
                "计算构成比时，分子与分母要取自哪里？",
                ["同类的两个时期", "同一次记录"],
                1,
                [4, 5],
                "构成比衡量同一时点的组成。",
                "末期乙是末期甲、乙合计的一部分。",
              )
            : decide(
                "最早在哪个区间看到两类保留率不同？",
                ["起始到中期", "中期到末期"],
                index === 0 ? 0 : 1,
                [0, 1, 2, 3, 4, 5],
                "每一段分别比较两个百分数。",
                `前段甲、乙各保留 ${a[0]}%、${b[0]}%，后段各保留 ${a[1]}%、${b[1]}%。最早不同的是${segment}。`,
              ),
        ],
        steps: [
          `起始到中期，甲保留 ${A[1]}/${A[0]} = ${a[0]}%，乙保留 ${B[1]}/${B[0]} = ${b[0]}%。分别以各自的起始数作分母。`,
          `中期到末期，甲保留 ${A[2]}/${A[1]} = ${a[1]}%，乙保留 ${B[2]}/${B[1]} = ${b[1]}%。所以首次观察到比例不同是在${segment}。`,
          composition
            ? `末期一共还有 ${A[2]} + ${B[2]} = ${total} 只。此时关注乙占全部的份额，用 ${B[2]}/${total} 换算为百分数，得到 ${answer.toFixed(2)}%。`
            : `${segment}，以甲的保留率作基准，乙相对甲的保留率为 ${b[index]}% ÷ ${a[index]}%，换算为百分数得到 ${answer.toFixed(2)}%。`,
        ],
        stepFigures: [
          graph.table(
            "先看前段",
            ["起始", "中期", "保留"],
            [
              ["甲", [A[0], A[1], a[0] + "%*"]],
              ["乙", [B[0], B[1], b[0] + "%*"]],
            ],
          ),
          rateTable,
          composition
            ? graph.parts(
                "末期的全部个体",
                "只",
                [
                  ["甲", A[2]],
                  ["乙", B[2]],
                ],
                [1],
              )
            : graph.path(
                "用同段的甲作基准",
                [
                  ["乙保留", b[index] + "%"],
                  ["甲保留", a[index] + "%"],
                  ["乙相对甲", rel.toFixed(2) + "%"],
                ],
                [2],
              ),
        ],
        proof,
        pitfalls: composition
          ? [[(100 * B[2]) / A[2], "这是末期乙与甲的数量比。构成比的分母要包括末期甲、乙两类。"]]
          : [[b[index], "这是乙自身的保留率。还需与同段甲的保留率相比。"]],
      };
    },
  }),

  reason({
    key: "C16-U03/x-specification",
    title: "命运信息从哪里来",
    intro:
      "自主特化着重看细胞分到的局部决定因子，条件特化着重看邻居提供的信号。合胞体时期，多枚细胞核共享胞质，可以按各自的位置读取不同的信号。先检查细胞核之间有没有独立的细胞边界。",
    boundary:
      "信息来源和区域能否补偿缺口是两个问题。后者描述调整能力。一个阶段的局部观察不能给整个物种贴上镶嵌式或调整式的固定标签，只有谱系重复也不足以确定信息来源。",
    task: "固定同一份早期记录，切换后续区域的三种观察。判断哪项改变了对补偿能力的看法，哪项能改变对特化方式的判断。",
    refs: { slides: [15, 16, 17], zh: [438, 439, 441], guide: [257, 259, 260] },
    axes: [
      choose("早期记录", ["甲", "乙", "丙", "丁"], 2),
      choose("后期区域记录", ["邻区补齐", "仍有空缺", "没有记录"]),
      choose("所问问题", ["特化方式", "补偿证据"]),
    ],
    solve: ([source, rescue, question]) => {
      const records = [
        [
          "各自有膜",
          "随分到的因子",
          "邻域不同仍相同",
          "各细胞分到的胞质因子不同。同类因子对应相同去向，即使周围邻域不同也如此。",
        ],
        ["各自有膜", "随邻居而变", "同源前体不同", "同源前体分到的胞质因子相同，邻居给出不同信号时去向不同。"],
        [
          "共用胞质",
          "随核位置而变",
          "各位置读数不同",
          "多个核之间尚无细胞膜分隔，核内读数与共享胞质中的局部信号分布一致。",
        ],
        [
          "各自有膜",
          "未比较输入",
          "重复同一去向",
          "只记录到固定位置的同一谱系多次出现相同去向，没有比较不同邻域或胞质因子。",
        ],
      ];
      const [membrane, cue, fate, record] = records[source];
      const later = [
        "原先空缺的位置由邻近谱系补齐，形成相应结构。",
        "到观察终点仍有空缺，没有补齐。",
        "后续覆盖情况没有记录。",
      ][rescue];
      const mode = ["自主特化", "条件特化", "合胞体特化", "来源待定"][source];
      const explanation = [
        "在不同邻域中，去向仍随细胞分到的因子而定，较支持自主特化。",
        "初始信息相似的前体随邻居的信号而改变去向，较支持条件特化。",
        "不同位置的核在同一胞质中读取局部信号，较支持合胞体特化。",
        "重复出现相同去向，既可能来自稳定的内部因子，也可能来自反复出现的邻域信号。来源仍待定。",
      ][source];
      const recovery = [
        "邻近谱系补齐了缺口，支持该区域在这一阶段有调整能力。",
        "到终点仍未补齐，不能说已经完全补偿，也不能排除部分补偿。",
        "后续记录缺失，不能判断是否补齐。",
      ][rescue];
      const choices: [string, string][] = [
        ["自主特化", "条件特化"],
        ["自主特化", "条件特化"],
        ["合胞体特化", "条件特化"],
        ["自主特化", "来源待定"],
      ];
      const proof = graph.table(
        "分开判断两种证据",
        ["记录", "结论"],
        [
          ["早期", [cue, mode + "*"]],
          ["后期", [["邻区填补", "仍有空缺", "未记录"][rescue], ["已补齐", "未补齐", "待定"][rescue] + "*"]],
        ],
      );
      return {
        prompt: `某虚构胚胎的早期记录显示，${membrane === "各自有膜" ? "各细胞已有独立边界。" : ""}${record}另有一份后期局部空缺的记录。${later}${question ? "是否已有邻近谱系完全补偿的证据？" : "早期记录更支持哪种判断？"}`,
        figure: graph.table(
          "两阶段的独立记录",
          ["项目", "观察"],
          [
            ["早期一", ["核间边界", membrane]],
            ["早期二", ["局部信息", cue]],
            ["早期三", ["去向或读数", fate]],
            ["后期", ["局部空缺", ["邻区补齐", "仍有空缺", "未记录"][rescue]]],
          ],
        ),
        check: question
          ? {
              ask: "能确认后期邻近谱系完全补齐了吗？",
              options: ["有证据", "不能确认"],
              answer: rescue === 0 ? 0 : 1,
              why: recovery,
            }
          : {
              ask: "只看早期记录，证据指向哪一项？",
              options: choices[source],
              answer: source % 2 ? 1 : 0,
              why: explanation,
            },
        steps: [
          source === 2
            ? "核与核之间尚未分隔。不同核的读数不同，不能直接解释为两个独立细胞之间的接触。"
            : "各细胞已有独立边界。下一步要比较去向随自身获得的因子变化，还是随邻居变化。",
          explanation,
          recovery,
        ],
        stepFigures: [
          graph.tracks("竖线表示细胞边界", [
            ["早期", source === 2 ? ["核", "·", "核", "·", "核"] : ["核", "│", "核", "│", "核"]],
          ]),
          graph.path(
            "早期的证据链",
            [
              ["边界", membrane],
              ["比较", cue],
              ["结论", mode],
            ],
            [2],
          ),
          proof,
        ],
        proof,
        result: `早期${source === 3 ? "的特化信息来源待定" : "记录较支持" + mode}。${recovery}`,
      };
    },
  }),

  reason({
    key: "C16-U03/x-axis-origin",
    title: "按母方与合子分组判断定轴线索",
    intro:
      "卵中已有的母源产物可以先给出位置线索，合子随后也会表达自己的基因。要分清两种解释，先找合子型相同而母方型不同的记录，或反过来在同一母方型内比较合子型。",
    boundary:
      "仅比较常染色体完全隐性、外显完全的两种单因素模型，其他条件相同。前部、后部与极端区域提供的是位置证据。仅靠异常范围不能锁定具体基因，前后轴证据也不能直接外推到背腹轴。",
    task: "保持异常部位相同，依次查看三组分型。再固定分型切换部位，判断哪些证据能区分母源作用和合子作用。",
    refs: { slides: [17, 20, 21], zh: [442, 443, 458], guide: [261, 263] },
    axes: [choose("分型记录", ["甲", "乙", "丙"]), choose("图式异常范围", ["头胸", "腹部", "两端"])],
    solve: ([pattern, region]) => {
      const affected = [
        ["aa", "Aa"],
        ["Aa", "aa"],
        ["aa", "aa"],
      ][pattern];
      const site = ["头胸", "腹部", "两端最末区域"][region];
      const system = ["前部系统", "后部系统", "末端系统"][region];
      const predict = (v: string) => (v === "aa" ? "异常" : "正常");
      const fits = affected.map((v) => predict(v) === "异常");
      const conclusion = fits[0] && fits[1] ? "两种模型都符合" : fits[0] ? "仅母源模型符合" : "仅合子模型符合";
      const explain =
        pattern === 0
          ? "两组合子同为 Aa，却有不同图式，单看合子型不能解释差异。母方型不同，异常只出现在母方为 aa 的一组。"
          : pattern === 1
            ? "两组母方同为 Aa，卵内母源条件按模型应相同。只有合子为 aa 的一组异常，支持合子模型。"
            : "第一组母方和合子都是 aa，第二组都是 Aa。两列同时改变，无法把效应归给其中一列。";
      const spatial = [
        "头胸属于前部。母源定位的经典例子是 Bicoid。",
        "腹部图式依赖后部线索，典型母源因子包括 Nanos。",
        "前后两极都涉及最末区域，应与只影响腹部的后部系统分开。",
      ][region];
      const zones = ["头端", "头", "胸", "腹前", "腹后", "尾端"];
      const marks = [
        [1, 2],
        [3, 4],
        [0, 5],
      ][region];
      const diagram = graph.tracks("从前向后，实点标出异常区", [
        ["区域", zones],
        ["第一组", zones.map((_, k) => (marks.includes(k) ? "●*" : "·"))],
        ["第二组", zones.map(() => "·")],
      ]);
      const proof = graph.table(
        "逐组核对两种预测",
        ["第一组", "第二组", "相符"],
        [
          ["观察", [site + "异常", "正常", "—"]],
          ["母源模型", [predict(affected[0]), "正常", fits[0] ? "是*" : "否"]],
          ["合子模型", [predict(affected[1]), "正常", fits[1] ? "是*" : "否"]],
        ],
      );
      return {
        prompt: `两组虚构胚胎其他条件相同。第一组母方 ${affected[0]}、合子 ${affected[1]}，${site}图式异常。第二组母方和合子均为 Aa，图式正常。只比较两种完全外显的模型。母源模型只在母方 aa 时异常，合子模型只在合子 aa 时异常。现有记录符合哪种判断？`,
        figure: graph.table(
          "母方、合子与区域读数",
          ["母方", "合子", "图式"],
          [
            ["第一组", [...affected, site + "异常"]],
            ["第二组", ["Aa", "Aa", "正常"]],
          ],
        ),
        check: {
          ask: "比较预测和观察，哪一项成立？",
          options:
            pattern === 2 ? ["只有母源模型符合", "两个模型都符合"] : ["只有母源模型符合", "只有合子模型符合"],
          answer: pattern === 0 ? 0 : 1,
          why: explain,
        },
        steps: [
          `先只看母方。两组依次为 ${affected[0]}、Aa，因此母源模型预测第一组${predict(affected[0])}、第二组正常。`,
          `再只看合子。两组依次为 ${affected[1]}、Aa，合子模型预测第一组${predict(affected[1])}、第二组正常。${explain}`,
          `另看图中异常区域。${spatial}这条线索指向${system}相关的图式，不能替代分型证据。`,
        ],
        stepFigures: [
          graph.table(
            "单独比较母方",
            ["母方", "预测", "观察"],
            [
              ["第一组", [affected[0], predict(affected[0]) + "*", "异常"]],
              ["第二组", ["Aa", "正常*", "正常"]],
            ],
          ),
          proof,
          diagram,
        ],
        proof,
        result: `${conclusion}，异常部位提供${system}的线索。`,
      };
    },
  }),

  numeric({
    key: "C16-U04/x-expression-band",
    title: "两侧抑制如何划出一条表达带",
    intro:
      "早期宽区的输入可以组合成较窄的表达带。在这张课堂图里，局部规则要求既有激活，又没有任一侧的抑制。先找出能响应的左右边界，再把格数换成带宽。",
    boundary:
      "每格表示一段等宽区域，端点格都算在内。只讨论一条表达带的简化规则。某一带消失不能直接推出整类分节功能丧失，也不能据此确定成体缺失的体节。",
    task: "从默认条件出发，将右抑制的起点依次移到第 7、6、5 格。观察两条边界何时只夹住一格，何时不再有表达。",
    refs: { slides: [22, 23, 24, 26], zh: [443, 444, 446, 458], en: [513] },
    axes: [
      choose("激活区域", ["2–9 格", "1–7 格", "4–10 格", "1–10 格", "无激活"]),
      range("左抑制末格", 1, 8, 1, 4),
      range("右抑制首格", 3, 10, 1, 8),
      range("每格宽度", 2, 5, 1, 3, "单位"),
    ],
    metric: "表达带宽度",
    formula: "L=\\max(a,l+1),\\quad R=\\min(b,r-1),\\quad W=d\\max(0,R-L+1)",
    solve: ([band, l, r, d]) => {
      const [a, b] = [
        [2, 9],
        [1, 7],
        [4, 10],
        [1, 10],
        [1, 0],
      ][band];
      const has = b >= a,
        lo = Math.max(a, l + 1),
        hi = Math.min(b, r - 1);
      const count = Math.max(0, hi - lo + 1),
        answer = d * count;
      const cells = Array.from({ length: 10 }, (_, i) => i + 1);
      const strip = (first: number, last: number, mark: string) =>
        cells.map((k) => (k >= first && k <= last ? mark + "*" : "·"));
      const header: [string, string[]] = ["位置", cells.map(String)];
      const inputs: [string, string[]][] = [
        header,
        ["激活", strip(a, b, "开")],
        ["左抑制", strip(1, l, "抑")],
        ["右抑制", strip(r, 10, "抑")],
      ];
      const proof = graph.tracks(`逐格对齐，每格 ${d} 单位`, [...inputs, ["表达", strip(lo, hi, "显")]]);
      const active = has ? `第 ${a} 至 ${b} 格` : "无激活区";
      const interval = lo === hi ? `第 ${lo} 格` : `第 ${lo} 至 ${hi} 格`;
      const condition = has ? `激活区为${active}` : "全图没有激活信号";
      const middle =
        l + 1 === r - 1
          ? `两侧之间只有第 ${l + 1} 格未受抑制。`
          : l + 1 < r - 1
            ? `两侧之间未受抑制的是第 ${l + 1} 至 ${r - 1} 格。`
            : "两段抑制区已相接或重叠，没有不受抑制的格。";
      const extent = has
        ? `还要与激活区取交集。左端取 ${a} 与 ${l + 1} 中较大的 ${lo}，右端取 ${b} 与 ${r - 1} 中较小的 ${hi}。` +
          (count ? `有效区为${interval}。` : "左界已超过右界，交集为空。")
        : "每一格都缺少激活条件，无论哪里有抑制信号，都不能表达。";
      return {
        prompt: `把前后轴等分成 10 格，编号从 1 到 10，每格宽 ${d} 个长度单位。${condition}。左抑制覆盖第 1 至 ${l} 格，右抑制覆盖第 ${r} 至 10 格，各范围均包含端点。凡有激活且未被任一侧抑制覆盖的格都表达，其余格都不表达。表达带宽多少个长度单位？没有表达填 0，填整数。`,
        figure: pairs("各区覆盖的格号", [
          ["激活", active],
          ["左抑制", `1–${l}`],
          ["右抑制", `${r}–10`],
          ["每格宽度", d + " 单位"],
        ]),
        answer,
        unit: "长度单位",
        tolerance: 0,
        hint: "把各行格号对齐。先排除任一侧有抑制的格，再与激活区重叠。宽度要包括首尾两格。",
        guide: [
          amount(
            "只看左抑制，从哪一格起不再受它抑制？",
            l + 1,
            "号格",
            [1],
            "给出的末格仍在抑制区内。",
            `第 ${l} 格受抑制，下一格的编号为 ${l + 1}。`,
          ),
          decide(
            "一格若同时有激活和右抑制，能否表达？",
            ["能", "不能"],
            1,
            [0, 2],
            "激活只是其中一个必要条件。",
            "任何一侧的抑制都足以使这一格不表达。",
          ),
        ],
        steps: [
          `避开左抑制要从第 ${l + 1} 格起，避开右抑制至多到第 ${r - 1} 格。${middle}`,
          extent,
          count
            ? `${count === 1 ? "首尾落在同一格。" : "首尾两格均计入。"}共 ${hi}−${lo}+1 = ${count} 格，宽度为 ${count} × ${d} = ${answer} 个长度单位。`
            : "没有符合全部条件的格，宽度为 0 个长度单位。空集没有表达前界。",
        ],
        stepFigures: [
          graph.tracks("先避开左右两区", [header, inputs[2], inputs[3], ["未受抑", strip(l + 1, r - 1, "可")]]),
          graph.tracks("取两行的共同区域", [
            header,
            inputs[1],
            ["未受抑", strip(l + 1, r - 1, "可")],
            ["表达", strip(lo, hi, "显")],
          ]),
          graph.path(
            "格数换成长度",
            [
              ["有效格数", count],
              ["每格宽度", d],
              ["总宽度", answer],
            ],
            [2],
          ),
        ],
        proof,
        pitfalls: count
          ? [[answer - d, "这里每格都有宽度。只用末格减首格会漏掉一整格。"]]
          : [[d, "只有两端落在同一个有效格时才有一格的宽度。先核对有没有格同时满足全部条件。"]],
      };
    },
  }),

  reason({
    key: "C16-U05/x-hox-order",
    title: "从重叠表达域反推 Hox 排列",
    intro:
      "典型的 Hox 空间共线性把同一簇内从 3′ 到 5′ 的排列，与从头向尾依次出现的表达前界联系起来。两条带可以大幅重叠。判断前后要找靠头的一端，不看条带宽度或最后一格。",
    boundary:
      "只在同一时期、同一组织并符合典型共线性的同一簇内反推。两个前界落在同一格，说明当前分辨率不足。跨簇位置、保守结构域和最终器官功能都不能用这种办法直接排序。",
    task: "翻转头尾方向，核对同一位置有哪些表达带。切到前界并列的图，试着交换两项，判断现有记录能不能区分这两种排法。",
    refs: { slides: [27, 28, 29, 30], zh: [444, 445, 446, 459], en: [515], guide: [261, 262] },
    axes: [
      choose("表达图", ["一", "二", "三", "四"]),
      choose("头端在", ["左", "右"]),
      range("核查位置", 1, 9, 1, 6, "号"),
      choose("簇的记录", ["三者同簇", "丙在另一簇"]),
    ],
    solve: ([picture, flip, site, separate]) => {
      const names = ["甲", "乙", "丙"];
      const first = [
          [4, 1, 6],
          [4, 4, 6],
          [6, 3, 1],
          [2, 5, 5],
        ][picture],
        last = [9, 8, 7];
      const cells = Array.from({ length: 9 }, (_, k) => (flip ? 9 - k : k + 1));
      const present = (i: number, k: number) => k >= first[i] && k <= last[i];
      const track = (i: number, mark: boolean) =>
        cells.map((k) => (present(i, k) ? (mark && k === first[i] ? "前*" : "●") : "·"));
      const members = names.filter((_, k) => present(k, site));
      const active = members.length ? members.join("、") : "没有一项";
      const levels = Array.from(new Set(first)).sort((a, b) => a - b);
      const groups = levels.map((p) => names.filter((_, k) => first[k] === p).join("与"));
      const unique = !separate && levels.length === 3;
      const order = groups.join(" → ");
      const why = separate
        ? "丙属于另一簇。即使位置先后清楚，也没有一条包含三者的共同簇可以这样排列。"
        : unique
          ? `前界依次在第 ${levels.join("、")} 格，彼此不同，按典型共线性可推为 3′ 端起 ${order}。`
          : `${groups.find((g) => g.includes("与"))}的前界并列。调换两者仍符合图中的前界，不能用后界或宽度打破并列。`;
      const partial = first[0] === first[1] ? "甲乙并列" : first[0] < first[1] ? "甲在乙前" : "乙在甲前";
      const verdict = separate
        ? `只在同簇内比较，${partial}。三者没有共同的簇内次序。`
        : unique
          ? `从 3′ 到 5′ 推为${order}。`
          : `前界顺序为${order}，并列项不可细分。`;
      const row: [string, string[]] = ["头为 1", cells.map(String)];
      const proof = graph.tracks(`前表示前界，核查第 ${site} 格`, [
        ["头为 1", cells.map((k) => (k === site ? k + "*" : String(k)))],
        ...names.map((v, i): [string, string[]] => [
          v + (separate && i === 2 ? "（另簇）" : ""),
          track(i, true).map((mark, k) => (cells[k] === site && mark === "●" ? "●*" : mark)),
        ]),
      ]);
      const ranks = graph.table(
        "按头端起算，核对前界",
        ["簇", "前界", site + " 号", "簇内次序"],
        names.map((v, i) => {
          const same = separate ? (i === 2 ? [2] : [0, 1]) : [0, 1, 2];
          const rank = 1 + same.filter((k) => first[k] < first[i]).length;
          const tie = same.some((k) => i !== k && first[k] === first[i]);
          return [
            v,
            [
              separate && i === 2 ? "二" : "一",
              first[i] + "*",
              present(i, site) ? "有" : "无",
              same.length === 1 ? "单列" : (tie ? "并列" : "") + rank,
            ],
          ];
        }),
      );
      return {
        prompt: `同一时期、同一组织沿头尾轴分成 9 格，头端在${flip ? "右" : "左"}，从头向尾编号 1 到 9。${names.map((v, k) => v + "覆盖 " + first[k] + "–" + last[k] + " 格").join("，")}。${separate ? "甲乙同簇，丙在另一簇" : "三者来自同一簇"}。假定各簇内符合典型空间共线性。先核对第 ${site} 格，再判断能否唯一推回三者在同一簇中从 3′ 到 5′ 的顺序。`,
        figure: graph.tracks("从 1 号格找头端，实点表示表达", [
          row,
          ...names.map((v, i): [string, string[]] => [v, track(i, false)]),
        ]),
        check: {
          ask: "能否给三者一个唯一的簇内次序？",
          options: ["可以", "不可以"],
          answer: unique ? 0 : 1,
          why,
        },
        steps: [
          `头端在${flip ? "右" : "左"}。按格号从小到大追踪。第 ${site} 格${members.length ? "有" + active + "表达" : "没有记录到这三项的表达"}。局部重叠本身不能给出先后。`,
          `从头向尾分别找第一次出现的格。甲、乙、丙的前界依次为 ${first.join("、")} 号。三条带的后界虽然是 9、8、7 号，却不用于排序。`,
          why,
        ],
        stepFigures: [
          graph.table(
            "按列读取这一格",
            ["覆盖范围", site + " 号"],
            names.map((v, k) => [v, [first[k] + "–" + last[k], present(k, site) ? "有*" : "无"]]),
          ),
          graph.tracks("沿头尾轴标出各自的前界", [
            row,
            ...names.map((v, i): [string, string[]] => [v, track(i, true)]),
          ]),
          ranks,
        ],
        proof,
        result: `第 ${site} 格${members.length ? "记录到" + active : "三者均无表达"}。${verdict}`,
      };
    },
  }),

  reason({
    key: "C16-U06/x-floral-inference",
    title: "只看到部分花轮，能推回哪类功能",
    intro:
      "由外到内，经典四轮的组合依次是 A、AB、BC、C，分别对应萼片、花瓣、雄蕊、心皮。A 和 C 相互限制，一方失去功能时另一方可扩展。B 只参与中间两轮。缺少观察时，要保留每个与已知轮次相符的候选。",
    boundary:
      "只比较前四轮的完整型与三种单类功能缺失型。转录状态维持异常也可能出现缺 A 样外观。扩展模型中 E 类参与多种组合，D 类与胚珠身份有关，不能把胚珠简单追加为第五轮。",
    task: "在图谱丁中先看第一轮，再看第一、三轮，找出是哪条记录排除了其余候选。再把问题换成能否定位具体基因。",
    refs: { slides: [33, 34, 37], zh: [451, 452, 453, 459] },
    axes: [
      choose("图谱", ["甲", "乙", "丙", "丁"], 3),
      choose("可见轮次", [
        "一",
        "二",
        "三",
        "四",
        "一和三",
        "二和四",
        "一和二",
        "二和三",
        "三和四",
        "一和四",
        "全部",
      ]),
      choose("推断目标", ["功能组合", "具体基因"]),
    ],
    solve: ([example, mask, gene]) => {
      const visible = [[0], [1], [2], [3], [0, 2], [1, 3], [0, 1], [1, 2], [2, 3], [0, 3], [0, 1, 2, 3]][mask];
      const profiles = flowerVariants.map((v) => floralWhorls(v).map((c) => c.organ));
      const observed = profiles[example].map((v, i) => (visible.includes(i) ? v : "?"));
      const conflicts = profiles.map((row) => visible.find((k) => row[k] !== observed[k]));
      const possible = flowerVariants.filter((_, k) => conflicts[k] === undefined);
      const first = visible[0],
        partial = flowerVariants.filter((_, k) => profiles[k][first] === observed[first]);
      const list = possible.join("、"),
        unique = possible.length === 1;
      const focused = visible.map((k) => `第 ${k + 1} 轮为${observed[k]}`).join("，");
      const evidence = unique
        ? `在四种模型中，只有${list}与所有可见轮次一致。`
        : `相容的候选有${list}。未知格不能用来排除它们。`;
      const limit = possible.includes("缺 A")
        ? "即使最后符合缺 A 样图式，也可能与上游的转录状态维持有关。"
        : "功能类别与具体基因并非一一对应，功能类别之外还可能有上游调控的影响。";
      const why = gene ? `${evidence}${limit}不能从外观唯一锁定具体基因。` : evidence;
      const whorls = ["一", "二", "三", "四"];
      const proof = graph.table(
        "逐行检查与记录最早冲突的轮次",
        ["核对", "首次冲突", "该型预测"],
        flowerVariants.map((v, k) => {
          const at = conflicts[k];
          return [
            v,
            at === undefined ? ["保留*", "—", "—"] : ["排除", "第 " + (at + 1) + " 轮", profiles[k][at]],
          ];
        }),
      );
      return {
        prompt: `某花从外向内只比较前四轮，${focused}。${mask === 10 ? "" : "其他轮次未知。"}完整型依次为萼片、花瓣、雄蕊、心皮，分别由 A、AB、BC、C 决定。A 或 C 功能缺失时另一类扩展，缺 B 时只去掉 B。${gene ? "若上游调控也可能有影响，能否锁定某一个具体基因？" : "若候选只有完整型及缺 A、缺 B、缺 C 三种单缺失型，能否确定唯一候选？"}`,
        figure: graph.tracks("从外向内，问号表示未记录", [
          ["轮次", whorls],
          ["观察", observed],
        ]),
        check: {
          ask: gene ? "能否唯一锁定具体基因？" : "四种候选能否只剩一种？",
          options: ["能", "不能"],
          answer: !gene && unique ? 0 : 1,
          why,
        },
        steps: [
          `先按功能组合列出四种图式。缺 A 后由 C 扩展到外侧，缺 C 后由 A 扩展到内侧，缺 B 则只改变第二、三轮。`,
          `只核对第 ${first + 1} 轮的${observed[first]}，可先保留${partial.join("、")}。${visible.length === 1 ? "其余轮次没有记录。" : "再用其余可见的轮次逐项核对，遇到一次冲突就排除。"}`,
          `${evidence}${limit}`,
        ],
        stepFigures: [
          graph.table(
            "四种图式的前四轮",
            whorls,
            flowerVariants.map((v, k) => [v, profiles[k]]),
          ),
          graph.table(
            "先看第 " + (first + 1) + " 轮",
            ["预测", "观察", "是否保留"],
            flowerVariants.map((v, k) => [
              v,
              [profiles[k][first], observed[first], partial.includes(v) ? "是*" : "否"],
            ]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),

  reason({
    key: "C16-U06/x-expression-memory",
    title: "从两条子谱系判断转录记忆",
    intro:
      "位置输入先建立表达边界。随后一些后代要持续开启，另一些要维持沉默。TrxG 与活跃状态的维持有关，PcG 与沉默状态的维持有关。若初始图式本来就越界，应先看边界怎样建立。",
    boundary:
      "开与关是两条虚构谱系的表达记录。重置只指题中已知的阶段性目标改变。只看末帧往往不能判断最早偏离的环节，表达状态本身也不能证明某个复合体出了问题。",
    task: "让两份记录的末帧相同，比较第一帧就偏离和分裂后才偏离。再隐藏早期记录或切到已知重置期，检查结论如何变。",
    refs: { slides: [35, 36, 37, 38], guide: [262, 263], en: [524, 532] },
    axes: [
      choose("追踪位置", ["初应开启", "初应沉默"]),
      choose("记录组", ["甲", "乙", "丙", "丁", "戊"], 1),
      choose("记录范围", ["全程", "只看末帧"]),
    ],
    solve: ([side, pattern, limited]) => {
      const labels = ["甲区", "乙区"],
        stages = ["建立时", "分裂一次", "分裂两次"],
        reset = pattern === 3;
      const expected = side ? "关" : "开",
        opposite = side ? "开" : "关",
        target = labels[side],
        other = labels[1 - side];
      const moment = [0, 1, 2, 2, 3][pattern];
      const timeline = stages.map((_, i) => (limited && i < 2 ? "?" : i >= moment ? opposite : expected));
      const otherLine = stages.map((_, i) => (limited && i < 2 ? "?" : opposite));
      const goal = [expected, expected, reset ? opposite : expected];
      const mark = timeline.findIndex((v, i) => v !== "?" && v !== goal[i]);
      const maintenance = !limited && mark > 0;
      const role = side ? "沉默维持" : "活跃维持",
        group = side ? "PcG" : "TrxG";
      const newStage = reset
        ? `第二次分裂后进入已知重置期，${target}的目标此时改为${opposite}，${other}的目标不变。`
        : "两次分裂后都应保持原来的分区。";
      const why = limited
        ? mark === -1
          ? "末帧符合该时点目标，但没有前两帧，无法据此判断是否曾经偏离。"
          : "末帧虽与目标不同，却没有记录建立时是否正确，不能把偏离专门归到维持阶段。"
        : mark === 0
          ? "第一帧已和初始目标不同，先考虑图式建立。没有证据表明这一区曾经建立了正确状态。"
          : mark > 0
            ? `起初正确，${stages[mark]}后才从${expected}变${opposite}，此时目标没变。优先考虑${role}不足，可联系 ${group} 的作用理解。`
            : reset
              ? "变化恰好与已知重置期一致，新的目标也达到，不能按旧边界认作维持不足。"
              : "三帧都符合目标，没有观察到维持不足。";
      const proof = graph.table(
        "逐帧核对" + target,
        ["目标", "实际", "是否符合"],
        stages.map((s, i) => [
          s,
          [
            goal[i],
            timeline[i],
            timeline[i] === "?" ? "待定" : timeline[i] === goal[i] ? "符合" : i === mark ? "不符*" : "不符",
          ],
        ]),
      );
      const rows: [string, string[]][] = [
        ["时期", stages],
        ...labels.map((v, k): [string, string[]] => [v, k === side ? timeline : otherLine]),
      ];
      const sequence = (line: string[]) => (limited ? `末次为${line[2]}` : line.join(" → "));
      return {
        prompt: `甲区初始应开，乙区初始应关。${newStage}${limited ? "只保留了最后一帧。" : "从建立时起，依次记录初始和两次分裂后的状态。"}甲区${sequence(rows[1][1])}，乙区${sequence(rows[2][1])}。有足够证据优先考虑${target}的${role}不足吗？`,
        figure: graph.tracks("实际记录，问号表示未知", rows),
        check: {
          ask: `${target}的记录优先支持${role}不足吗？`,
          options: ["支持", "依据不足"],
          answer: maintenance ? 0 : 1,
          why,
        },
        steps: [
          `${target}起始目标为${expected}。${newStage}所以这三帧的目标依次是${goal.join("、")}。`,
          `实际记录中，${target}${sequence(timeline)}。${limited ? "问号不表示关闭。" : mark < 0 ? "三个时点逐一吻合。" : "最早偏离出现在" + stages[mark] + (mark === 0 ? "" : "后") + "。"}对照的${other}在所见时点均为${opposite}。`,
          why,
        ],
        stepFigures: [
          graph.tracks("先写出目标", [
            ["时期", stages],
            [target, goal],
          ]),
          proof,
          graph.tree("先分时段，再看状态", "表达边界", [
            ["起始", "建立", mark === 0 && !limited ? "先查此处" : limited ? "记录不全" : "起初正确"],
            ["后续", role, maintenance ? "优先考虑" : reset ? "注意重置" : "依据不足"],
          ]),
        ],
        proof,
        result: why,
      };
    },
  }),

  reason({
    key: "C16-U07/x-contact-signal",
    title: "沿接触面追踪 Notch 信号",
    intro:
      "膜上的配体在发送细胞一侧，Notch 受体在相邻的接收细胞一侧。受体被激活后，其胞内部分可进入接收细胞的核，参与调节转录。追踪时要沿着接触面找方向，再看哪一侧有核内响应。",
    boundary:
      "只看一轮直接接触的简图。忽略同一细胞内的配体与受体相互作用，没有中继。线虫发育中，锚细胞发出的 LIN-3 诱导与邻近前体间的 LIN-12 侧向信号属于不同环节。",
    task: "保留甲的配体和丙的受体，只改变三格的排列，让甲、丙从隔开变成相邻。再切换到受体与配体同侧的记录，核对响应位置。",
    refs: { slides: [40, 41, 43, 44], guide: [259, 260, 262] },
    axes: [
      choose("相邻次序", ["甲乙丙", "甲丙乙", "乙甲丙"]),
      choose("配体所在", ["甲", "乙", "丙"]),
      choose("受体所在", ["甲", "乙", "丙", "甲乙", "乙丙", "甲丙"], 4),
      choose("核查细胞", ["甲", "乙", "丙"], 2),
    ],
    solve: ([layout, src, receptor, query]) => {
      const cells = ["甲", "乙", "丙"],
        row = [...["甲乙丙", "甲丙乙", "乙甲丙"][layout]];
      const from = cells[src],
        to = cells[query],
        accept = ["甲", "乙", "丙", "甲乙", "乙丙", "甲丙"][receptor];
      const neighbours = row.filter((c) => Math.abs(row.indexOf(c) - row.indexOf(from)) === 1);
      const receivers = neighbours.filter((c) => accept.includes(c));
      const valid = receivers.includes(to);
      const location =
        from === to
          ? "配体和待核查的核属于同一格。本题只计来自其他细胞的接触信号。"
          : neighbours.includes(to)
            ? `${from}与${to}共享边界，直接接触条件满足。`
            : `${from}与${to}隔着${row[1]}，这轮信号不能跨过中间一格。`;
      const why = valid
        ? `${from}的膜配体与邻格${to}的受体相遇。因此看${to}的核内响应。`
        : neighbours.includes(to)
          ? `${location}但${to}未记录到受体。`
          : location;
      const who = receivers.length ? `${receivers.join("、")}可有核内响应` : "没有细胞满足直接响应条件";
      const proof = graph.table(
        "同一轮的接收条件",
        ["邻接发送者", "有受体", "核内响应"],
        row.map((c) => [
          c,
          [
            neighbours.includes(c) ? "是" : "否",
            accept.includes(c) ? "有" : "无",
            (receivers.includes(c) ? "有" : "无") + (c === to ? "*" : ""),
          ],
        ]),
      );
      const strip: [string, string[]] = ["相邻格", row];
      return {
        prompt: `三个细胞从左到右依次为${row.join("、")}，只有左右紧邻者接触。只有${from}有膜配体，受体只见于${[...accept].join("、")}。在简化的 Notch 模型中，有受体且直接接触另一格配体的细胞才出现核内响应，其余条件齐备。不计同格作用，不中继。${to}这一轮会有核内响应吗？`,
        figure: graph.tracks("相邻列共享接触面", [
          strip,
          ["膜配体", row.map((c) => (c === from ? "有*" : "无"))],
          ["受体", row.map((c) => (accept.includes(c) ? "有*" : "无"))],
          ["核查", row.map((c) => (c === to ? "?" : "·"))],
        ]),
        check: {
          ask: `${to}的核是否出现本轮信号的直接响应？`,
          options: ["有", "没有"],
          answer: valid ? 0 : 1,
          why,
        },
        steps: [
          `先定位膜配体。发送方是${from}，它的直接邻居为${neighbours.join("、")}。${location}`,
          `只在直接邻居中找受体。${receivers.length ? "满足的为" + receivers.join("、") + "。" : "没有直接邻居同时具备受体。"}受体所在的一侧才可能把这轮信息传到核内。`,
          `受体的胞内部分在接收一侧进入核内，参与调节转录。本轮${who}。${valid ? to + "正是接收方。" : to + "没有这一轮的直接响应。"}`,
        ],
        stepFigures: [
          graph.tracks("先沿配体一侧找相邻细胞", [
            strip,
            ["角色", row.map((c) => (c === from ? "发送" : neighbours.includes(c) ? "相邻*" : "隔开"))],
          ]),
          graph.tracks("把相邻与受体两行对齐", [
            strip,
            ["直接相邻", row.map((c) => (neighbours.includes(c) ? "是*" : "否"))],
            ["有受体", row.map((c) => (accept.includes(c) ? "是*" : "否"))],
          ]),
          proof,
        ],
        proof,
        result: `配体在${from}，本轮${who}。${to}${valid ? "满足" : "不满足"}直接接收条件。`,
      };
    },
  }),

  reason({
    key: "C16-U08/x-eye-evidence",
    title: "同源、表达与眼发育的功能证据",
    intro:
      "两个因子同源，说明它们有共同的演化来源。在哪个阶段表达，要看相应时期的记录。若某项功能缺失时眼样结构减少，就多了一条支持它参与正常发育的证据。三种证据回答的问题不同。",
    boundary:
      "只看虚构的两物种汇总表。每个物种内部的参照背景与评价阶段一致。未测、已测未见差异、见到差异要分列。相似终点不能确定调控先后，也不能说明两物种的整个网络相同。",
    task: "保持同源和表达记录不变，把乙的缺失栏从未测切到未见差异，再切到结构减少。找出什么时候多了一条功能证据。",
    refs: { slides: [46, 47, 48, 49, 50], zh: [449, 450], en: [430, 431] },
    axes: [
      choose("表达时期", ["两者早期", "甲早乙晚", "甲晚乙早"]),
      choose("甲的缺失栏", ["结构减少", "未见差异", "未测"]),
      choose("乙的缺失栏", ["结构减少", "未见差异", "未测"], 2),
      choose("两行都要有", ["早期表达", "缺失表型", "两项兼有"], 1),
    ],
    solve: ([timing, a, b, question]) => {
      const species = ["甲", "乙"],
        stages = [timing === 2 ? "晚期" : "早期", timing === 1 ? "晚期" : "早期"];
      const states = [a, b],
        descriptions = ["眼样结构减少", "已测未见差异", "未测"];
      const condition = [
        "都记录到早期表达",
        "都有功能缺失后眼样结构减少的记录",
        "都有早期表达和缺失后眼样结构减少这两项记录",
      ][question];
      const functional = (i: number) =>
        [
          "结构减少，支持该功能参与维持正常数量",
          "已测但未见差异，这一背景下没有减少的证据",
          "没有测定，缺少这一列的证据",
        ][states[i]];
      const early = stages.map((v) => v === "早期"),
        loss = states.map((v) => v === 0);
      const supported = species.map((_, i) => (question === 1 || early[i]) && (question === 0 || loss[i]));
      const both = supported.every(Boolean);
      const gap = species.flatMap((v, i) => [
        ...(question !== 1 && !early[i] ? [v + "只记录到晚期表达"] : []),
        ...(question !== 0 && !loss[i] ? [v + "的缺失栏" + descriptions[states[i]]] : []),
      ]);
      const why = both
        ? `两者${condition}，证据齐全。`
        : `${gap.join("，")}。现有证据不足以断定两者${condition}。`;
      const proof = graph.table(
        "逐列核对证据",
        ["早期表达", "缺失记录", "数量减少", "所问证据"],
        species.map((v, i) => [
          v,
          [
            early[i] ? "已见" : "未记录",
            descriptions[states[i]],
            loss[i] ? "已见" : states[i] === 1 ? "未见" : "未知",
            supported[i] ? "有*" : "不足*",
          ],
        ]),
      );
      return {
        prompt: `甲、乙两个物种各有一个同源调控因子。表达记录只注明甲在${stages[0]}、乙在${stages[1]}的眼发育区域表达。功能缺失与各自同背景参照的比较结果，甲为${descriptions[a]}，乙为${descriptions[b]}。只以数量减少作为本题的正面功能证据。能否据此确认两者${condition}？`,
        figure: graph.table(
          "两物种的眼发育记录",
          ["关系", "表达记录", "功能缺失时"],
          species.map((v, i) => [v, ["同源", stages[i], descriptions[states[i]]]]),
        ),
        check: {
          ask: `两者${condition}，现有记录足够吗？`,
          options: ["足够", "还不够"],
          answer: both ? 0 : 1,
          why,
        },
        steps: [
          `同源提供共同来源的线索。甲有${stages[0]}表达记录，乙有${stages[1]}表达记录。${early.every(Boolean) ? "都有早期表达证据。" : "晚期表达记录不能代替早期记录，也不表示早期一定没有表达。"}`,
          `再看各自的缺失栏。甲${functional(0)}。乙${functional(1)}。未见差异只适用于所给条件，不能断言其他时期也无作用。`,
          `${why}即使两行都出现数量减少，仍不能据此排出调控网络中各节点的先后。`,
        ],
        stepFigures: [
          graph.table(
            "先只查表达时期",
            ["已知时期", "早期记录"],
            species.map((v, i) => [v, [stages[i], early[i] ? "有*" : "未记录"]]),
          ),
          graph.table(
            "再区分未测和未见差异",
            ["是否已测", "眼样结构"],
            species.map((v, i) => [
              v,
              [states[i] === 2 ? "否" : "是", states[i] === 2 ? "未知*" : descriptions[states[i]]],
            ]),
          ),
          proof,
        ],
        proof,
        result: why,
      };
    },
  }),
];
