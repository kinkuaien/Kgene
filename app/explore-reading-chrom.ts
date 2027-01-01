import { choose, numeric, range, reason, type Topic } from "./explore-kit.ts";
import { pairs, tol } from "./variant-kit.ts";
import { parts, path, table, tracks } from "./frame-kit.ts";
import { amount } from "./guide.ts";

// 两行分别按各自图例记录。第三项是附签上乙的三角标所在格。
const cards = [
  ["●●●○●○", "○○●○○●", 5],
  ["●○●○○○", "○●○●●●", 2],
  ["●●○○●○", "○○●●○●", 5],
  ["●○●●○○", "○●○○●●", 2],
] as const;

export const chromCases: Topic[] = [
  reason({
    key: "C06-U01/x-band-order",
    title: "换回同一图例，能认出中段倒转吗",
    intro:
      "纸带上的深浅可以重复。先按各自的图例读出明暗，再比较保持原序和中段倒转各会留下什么图样。一个随格移动的角标能提供另一条线索。",
    boundary:
      "两套图例的精确对应只适用于这些虚构纸带。实际 G 带与 R 带的明暗仅大致相反，不能逐格取反来判定带序。",
    task: "比较第 3、4 张卡。先只看明暗，再读角标。两张卡各能排除哪一种排列？",
    refs: { slides: [8, 9, 10], zh: [240], en: [134] },
    axes: [
      choose("记录卡", ["第 1 张", "第 2 张", "第 3 张", "第 4 张"], 2),
      choose("可用证据", ["仅明暗", "另有角标"]),
    ],
    solve([index, tag]) {
      const [a, b, pos] = cards[index];
      const ref = [...a].map((v) => (v === "●" ? "深" : "浅"));
      const seen = [...b].map((v) => (v === "○" ? "深" : "浅"));
      const flipped = [ref[0], ...ref.slice(1, 5).reverse(), ref[5]];
      const differences = (predicted: string[]) => predicted.filter((v, i) => v !== seen[i]).length;
      const sameDiff = differences(ref),
        flipDiff = differences(flipped);
      const sameOK = sameDiff === 0 && (!tag || pos === 2);
      const flipOK = flipDiff === 0 && (!tag || pos === 5);
      const confirmed = flipOK && !sameOK;
      const tagText = tag ? `另有一个随原格移动的 △，在甲的第 2 格和乙的第 ${pos} 格。` : "只记录了明暗。";
      const conclusion =
        sameOK && flipOK
          ? "两种排列都符合，不能判定是否倒转。"
          : confirmed
            ? "只有中段倒转符合记录。"
            : "只有保持原序符合记录。";
      const reasonText =
        sameDiff || flipDiff
          ? `按图例换读后，原序与乙有 ${sameDiff} 格不同，倒转后与乙有 ${flipDiff} 格不同。`
          : tag
            ? `中段正读和倒读的明暗相同。甲第 2 格的 △ 在乙的第 ${pos} 格，能区分两案。`
            : "中段正读和倒读的明暗相同，记录里没有能追踪单个格子的角标。";
      const mark = (row: string, at: number) => [...row].map((v, i) => (tag && i + 1 === at ? v + "△" : v));
      const compare = (row: string[]) => row.map((v, i) => (v === seen[i] ? v : v + "*"));
      const proof = table(
        "比较中间四格和角标的位置",
        ["中段明暗", "△ 格号", "符合"],
        [
          ["乙记录", [seen.slice(1, 5).join(""), tag ? pos : "未记", "—"]],
          ["原序", [ref.slice(1, 5).join(""), tag ? 2 : "未记", sameOK ? "是*" : "否"]],
          ["倒转", [flipped.slice(1, 5).join(""), tag ? 5 : "未记", flipOK ? "是*" : "否"]],
        ],
      );
      return {
        prompt: `两条虚构纸带各有六格，左端对齐。甲记作 ${a}，● 表示深，○ 表示浅。乙记作 ${b}，● 表示浅，○ 表示深。乙只可能保持甲的原序，或仅将第 2 至 5 格这四格倒转。${tagText}记录无误，能断定中段倒转了吗？`,
        figure: tracks("按各自图例记录的六格纸带", [
          ["格号", ["1", "2", "3", "4", "5", "6"]],
          ["甲", mark(a, 2)],
          ["乙", mark(b, pos)],
        ]),
        check: {
          ask: "现有证据足以断定乙的中段倒转了吗？",
          options: ["足以，原序不符", "不足，原序仍符合"],
          answer: confirmed ? 0 : 1,
          why: reasonText + conclusion,
        },
        steps: [
          `第 1 格的甲 ● 和乙 ○ 都表示深。按各自图例换读，乙的第 2 至 5 格是${seen.slice(1, 5).join("")}。`,
          `甲的中段正读为${ref.slice(1, 5).join("")}，倒读为${flipped.slice(1, 5).join("")}。和乙逐格比较，原序有 ${sameDiff} 格不同，倒转后有 ${flipDiff} 格不同。`,
          (tag
            ? `保持原序时 △ 仍在第 2 格，倒转后应到第 5 格。乙记录在第 ${pos} 格。`
            : "只有明暗记录，逐格都相符的排列就要保留。") + conclusion,
        ],
        stepFigures: [
          tracks("按各自图例读出深浅", [
            ["乙原记", [...b]],
            ["乙明暗", seen],
            ["甲明暗", ref],
          ]),
          tracks("标出每种预测与乙不同的格子", [
            ["原序", compare(ref)],
            ["倒转", compare(flipped)],
            ["乙明暗", seen],
          ]),
          proof,
        ],
        proof,
        result: conclusion,
      };
    },
  }),

  numeric({
    key: "C06-U03/x-parent-output",
    title: "每个细胞都少一份，合计还剩多少表达量",
    intro:
      "同一标记在两类细胞里的表达来源可以不同。下标 i 区分细胞类别。每类有 n 个细胞，每个细胞的母源、父源贡献分别为 m、f，保留的那份贡献为 r。先分别合计缺失后和完整时的表达量，再求比例。",
    boundary:
      "只看虚构的纸面记录。两份记录的细胞数和类别构成完全相同，表达量可加。保留的拷贝维持原贡献，原本沉默的一份仍为零。",
    task: "保持两类细胞数不变，交换缺失来源，核对两次剩余比例的和。再增加甲类细胞，观察哪一方的贡献占比上升。",
    refs: { slides: [34, 35], zh: [244, 405], en: [144, 524] },
    metric: "缺失后总表达量占完整参照的比例",
    axes: [
      range("10 个细胞中甲类有", 1, 9, 1, 4, "个"),
      range("乙类每份拷贝贡献", 1, 3, 1, 2, "单位"),
      choose("缺失来源", ["母源", "父源"]),
    ],
    formula: String.raw`P=\frac{\sum_i n_i r_i}{\sum_i n_i(m_i+f_i)}\times 100\%`,
    solve([a, u, loss]) {
      const b = 10 - a;
      const missing = loss ? "父源" : "母源",
        kept = loss ? "母源" : "父源";
      const fullA = 8 * a,
        fullB = 2 * u * b,
        full = fullA + fullB;
      const perA = loss ? 8 : 0,
        keptA = perA * a,
        keptB = u * b;
      const output = keptA + keptB,
        removed = full - output;
      const answer = (100 * output) / full;
      const printed = answer.toFixed(2);
      const sign = Number(printed) === answer ? "＝" : "≈";
      const proof = path(
        "用缺失后的总量与完整参照相比",
        [
          ["缺失后", output + " 单位"],
          ["完整参照", full + " 单位"],
          ["剩余比例", printed + "%"],
        ],
        [2],
      );
      return {
        prompt: `虚构记录中，甲类有 ${a} 个细胞，乙类有 ${b} 个。完整参照中，同一标记的母源和父源拷贝在每个甲类细胞中分别贡献 8 和 0 单位，在每个乙类细胞中各贡献 ${u} 单位。另一份记录的细胞构成相同，每个细胞都缺失${missing}拷贝，另一份贡献不变。缺失后的总表达量是完整参照的百分之几？填百分号前的数值，保留两位小数。`,
        figure: pairs("细胞数与每个细胞的原贡献（单位）", [
          ["甲类细胞", a + " 个"],
          ["乙类细胞", b + " 个"],
          ["甲类每个", "母 8，父 0"],
          ["乙类每个", `母 ${u}，父 ${u}`],
          ["两类均缺", missing],
        ]),
        answer,
        unit: "%",
        tolerance: tol(2),
        hint: "先在每一类里分清缺失和保留的是哪一方。把每个细胞的贡献换成整类的贡献，再比较两份记录。",
        guide: [
          amount(
            "完整参照中，两类细胞合计贡献多少表达量？",
            full,
            "单位",
            [0, 1, 2, 3],
            "每个细胞都先把母源和父源贡献相加，再乘本类细胞数。",
            `甲类共 ${a} × 8 ＝ ${fullA} 单位，乙类共 ${b} × ${2 * u} ＝ ${fullB} 单位，合计 ${full} 单位。`,
          ),
          amount(
            "两类细胞中，缺失的那些拷贝原来合计贡献多少？",
            removed,
            "单位",
            [0, 1, 2, 3, 4],
            "先找缺的是哪一方，再按细胞类别统计那一份原有的贡献。",
            `缺失的是${missing}。甲类少了 ${a} × ${8 - perA} ＝ ${fullA - keptA} 单位，乙类少了 ${b} × ${u} ＝ ${keptB} 单位，共少 ${removed} 单位。`,
          ),
        ],
        steps: [
          `完整时，甲类每个细胞贡献 8 ＋ 0 ＝ 8 单位，乙类每个贡献 ${u} ＋ ${u} ＝ ${2 * u} 单位。两类合计 ${a} × 8 ＋ ${b} × ${2 * u} ＝ ${full} 单位。`,
          `缺失${missing}，只保留${kept}。甲类剩 ${a} × ${perA} ＝ ${keptA} 单位，乙类剩 ${b} × ${u} ＝ ${keptB} 单位，合计 ${output} 单位。${loss ? "甲类失去的是原本沉默的一份。" : "甲类留下的一份仍然沉默。"}`,
          `以完整参照的 ${full} 单位为分母，剩余比例为 ${output} ÷ ${full} × 100% ${sign} ${printed}%。加回缺失的 ${removed} 单位，恰好得到原总量。`,
        ],
        stepFigures: [
          table(
            "完整参照的表达量（单位）",
            ["细胞数", "每个", "合计"],
            [
              ["甲类", [a, 8, fullA + "*"]],
              ["乙类", [b, 2 * u, fullB + "*"]],
            ],
          ),
          parts(
            `仅余${kept}，合计 ${output} 单位`,
            "单位",
            [
              ["甲类", keptA],
              ["乙类", keptB],
            ],
            [0],
          ),
          proof,
        ],
        proof,
        pitfalls: [
          [50, "每个细胞都少了一半拷贝，但甲类原本只有一方表达。两份拷贝的贡献不能平分。"],
          [(100 * removed) / full, "这是缺失部分占原总量的比例。题目问保留的部分。"],
          [
            (a * (loss ? 100 : 0) + b * 50) / 10,
            "各类的剩余百分比要按该类原来的总表达量加权。只按细胞数加权会忽略两类单个细胞的贡献差异。",
          ],
        ],
      };
    },
  }),
];
