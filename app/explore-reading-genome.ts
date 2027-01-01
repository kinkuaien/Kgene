import { choose, reason, type Topic } from "./explore-kit.ts";
import { bars, table, tracks, tree } from "./frame-kit.ts";

export const genomeCases: Topic[] = [
  reason({
    key: "C10-U06/x-middle-fate",
    title: "两条纸带的中段去向相同吗？",
    intro:
      "两条原带上的外侧圆点数不同。要从线性带的标记数反推原来两个箭头的相对方向，先分清哪些标记始终留在两侧。",
    boundary:
      "每张图只表示一条原带的一次变化。只考虑中段整体成环或原地倒转，标记不增不减，箭头不计数。没有环时，环内记 0 枚。",
    task: "先让两条线性带都剩五枚标记，再只改甲。比较两图中环内的标记数。",
    refs: { slides: [56, 57], en: [196] },
    axes: [choose("甲线性带", ["2 枚", "5 枚"], 1), choose("乙线性带", ["5 枚", "7 枚"])],
    solve: ([a, b]) => {
      const band = (left: string, middle: string, right: string, linear: number) => {
        const outside = left.length + right.length;
        const kept = linear - outside;
        const ring = middle.length - kept;
        return {
          original: [left, middle, right],
          remaining: [
            left,
            kept ? [...middle].reverse().join("") + "*" : "空*",
            right,
            ring ? middle + "*" : "无",
          ],
          linear,
          outside,
          kept,
          ring,
          total: outside + middle.length,
          fate: kept ? "倒序留在带上" : "单独成环",
          direction: kept ? "反向" : "同向",
        };
      };
      const first = band("●", "①②③", "●", [2, 5][a]);
      const second = band("●●", "①②", "●●●", [5, 7][b]);
      const same = first.direction === second.direction;
      const result = `甲的中段${first.fate}，原箭头${first.direction}。乙的中段${second.fate}，原箭头${second.direction}。`;
      return {
        prompt: `甲带左右各有一枚圆点，中段为①②③。乙带左有两枚、右有三枚圆点，中段为①②。圆点和编号各算一枚标记。两侧不变。若原来两箭头同向，中段成环。若反向，中段倒序留在带上。变化后只数线性带，甲有 ${first.linear} 枚，乙有 ${second.linear} 枚。两图原来的箭头关系相同吗？`,
        figure: table(
          "原带的三个区段与变化后的枚数",
          ["左侧", "中段", "右侧", "线性带"],
          [
            ["甲", [...first.original, first.linear]],
            ["乙", [...second.original, second.linear]],
          ],
        ),
        check: {
          ask: "两图原来的箭头关系怎样？",
          options: ["都同向或都反向", "一图同向，一图反向"],
          answer: same ? 0 : 1,
          why: `扣除外侧圆点，甲、乙的线性带上分别还有 ${first.kept}、${second.kept} 枚编号。${result}`,
        },
        steps: [
          `先数始终在带上的圆点。甲还剩 ${first.linear} − 2 = ${first.kept} 枚编号，乙还剩 ${second.linear} − 5 = ${second.kept} 枚编号。`,
          `从左往右读，甲的中段${first.fate}，乙的中段${second.fate}。${first.ring || second.ring ? "图中“空”表示两侧已相接。" : "两图的编号都反过来读，外侧圆点的位置没变。"}${first.linear === second.linear ? "同样是五枚，乙只剩外侧圆点，甲却还保留全部编号。" : ""}`,
          `线性带上没留下的编号都在环里。甲${first.ring ? `有 ${first.ring} 枚成环` : "没有环"}，乙${second.ring ? `有 ${second.ring} 枚成环` : "没有环"}。成环对应同向，倒序留在带上对应反向，两图的原箭头关系${same ? "相同" : "不同"}。`,
        ],
        stepFigures: [
          table(
            "从线性带总数中扣除圆点",
            ["总数", "圆点", "编号数"],
            [
              ["甲", [first.linear, first.outside, first.kept + "*"]],
              ["乙", [second.linear, second.outside, second.kept + "*"]],
            ],
          ),
          tracks("前三列画线性带，末列只列环内编号", [
            ["位置", ["左侧", "中段", "右侧", "环内"]],
            ["甲原带", [...first.original, "无"]],
            ["甲结果", first.remaining],
            ["乙原带", [...second.original, "无"]],
            ["乙结果", second.remaining],
          ]),
          tree("由中段去向反推原箭头", "原带", [
            ["甲", first.ring ? "成环" : "倒序", first.direction],
            ["乙", second.ring ? "成环" : "倒序", second.direction],
          ]),
        ],
        proof: table(
          "线性带和环内的枚数合起来应与原带相等",
          ["线性带", "环内", "原带", "原箭头"],
          [
            ["甲", [first.linear, first.ring, first.total, first.direction + "*"]],
            ["乙", [second.linear, second.ring, second.total, second.direction + "*"]],
          ],
        ),
        result,
      };
    },
  }),
  reason({
    key: "C11-U02/x-entry-evidence",
    title: "入口露出的比例和翻译起始读数同向吗？",
    intro:
      "小 RNA 配对后，翻译入口可能被遮住，也可能露出来。两组模板数不同，既要看入口栏记的是哪种状态，也要把起始次数换算到每份模板。",
    boundary:
      "虚构记录中，每份模板的入口只有露出和遮挡两种状态，时段内状态不变。纸面规则只规定变化方向，不能据此认定具体的配对位置。",
    task: "让乙有 4 份入口露出，起始共 60 次。把同一个 4 改读为遮挡份数，哪一项比较会反过来？",
    refs: { slides: [17, 18], en: [318, 319] },
    axes: [
      choose("乙表记录", ["露出", "遮挡"], 1),
      choose("乙记录的份数", ["4 份", "14 份"]),
      choose("乙起始总数", ["40 次", "60 次", "120 次"], 1),
    ],
    solve: ([hidden, count, reading]) => {
      const state = hidden ? "遮挡" : "露出";
      const recorded = [4, 14][count];
      const starts = [40, 60, 120][reading];
      const open = hidden ? 20 - recorded : recorded;
      const percent = (100 * open) / 20;
      const mean = starts / 20;
      const moreOpen = percent > 60;
      const moreStarts = mean > 4;
      const fits = moreOpen === moreStarts;
      const trend = (up: boolean) => (up ? "升高" : "降低");
      const verdict = fits ? "同向" : "反向";
      const result = `乙的入口露出比例${trend(moreOpen)}，每份平均起始次数${trend(moreStarts)}。两项${verdict}，${fits ? "与规则相符，仍不能确定小 RNA 的配对位置" : "仅靠这条入口规则解释不了记录"}。`;
      return {
        prompt: `虚构记录中，两组时段等长，每份模板的入口始终露出或始终被遮挡。甲有 10 份模板，6 份露出，翻译起始共 40 次。乙有 20 份，${recorded} 份${state}，共起始 ${starts} 次。纸面规则要求露出比例越高，每份模板的平均起始次数越多。两组记录符合吗？`,
        figure: table(
          "同一时长内的两份记录",
          ["模板数", "入口记录", "总次数"],
          [
            ["甲", [10, "露出 6", 40]],
            ["乙", [20, state + " " + recorded, starts]],
          ],
        ),
        check: {
          ask: "从甲到乙，露出比例和每份平均起始次数的变化符合规则吗？",
          options: ["反向，不符合", "同向，符合"],
          answer: fits ? 1 : 0,
          why: `露出比例从 60% 变为 ${percent}%，每份平均起始次数从 4 变为 ${mean}。两项${verdict}。`,
        },
        steps: [
          `甲露出的比例为 6 ÷ 10 = 60%。乙${hidden ? `要扣掉被遮挡的 ${recorded} 份，露出的有 20 − ${recorded} = ${open} 份` : `已记下露出的 ${open} 份`}，占 ${percent}%。`,
          `甲每份平均起始 40 ÷ 10 = 4 次，乙为 ${starts} ÷ 20 = ${mean} 次。${starts === 40 ? "总次数相等，乙的模板数却是甲的两倍。" : moreStarts ? "乙的总次数超过甲的两倍，平均到每份仍较多。" : "乙总次数更多，但分到每份反而较少。"}`,
          `按同一方向从甲读到乙。露出比例${trend(moreOpen)}，按规则每份平均起始次数也应${trend(moreOpen)}，实际${fits ? "也" : "却"}${trend(moreStarts)}。${fits ? "这与规则相符，仍有其他解释。" : "这与规则冲突，不能单凭入口状态解释这份记录。"}`,
        ],
        stepFigures: [
          table(
            "统一换成入口露出的比例",
            ["露出", "总份数", "露出比例"],
            [
              ["甲", [6, 10, "60%*"]],
              ["乙", [open, 20, percent + "%*"]],
            ],
          ),
          bars(
            "每份模板平均起始次数",
            "次",
            [
              ["甲", 4],
              ["乙", mean],
            ],
            [1],
          ),
          tree("比较规则预期与实际方向", "甲到乙", [
            ["露出比例", `60%→${percent}%`, trend(moreOpen)],
            ["起始预期", "随露出比例", trend(moreOpen)],
            ["起始记录", `4 → ${mean}`, trend(moreStarts)],
          ]),
        ],
        proof: table(
          `两项变化${verdict}`,
          ["甲", "乙", "方向"],
          [
            ["露出比例", ["60%", percent + "%", trend(moreOpen) + "*"]],
            ["起始次／份", [4, mean, trend(moreStarts) + "*"]],
          ],
        ),
        result,
      };
    },
  }),
  reason({
    key: "C11-U08/x-common-cause",
    title: "按上游活性分层，关联方向还一样吗？",
    intro:
      "增强子活性可能同时影响长 RNA 丰度和邻基因转录。若两组里上游活性强的记录所占比例不同，合并比较就会混入组间构成的差别。",
    boundary:
      "只描述虚构记录。低组和高组各 20 份，两组的强、弱层份数恰好对调。分层后仍有关联，也无法区分局部转录过程、长 RNA 产物和其他共同因素的作用。",
    task: "选乙表，比较两种分组构成。合并比例和层内比例各有什么变化？",
    refs: { slides: [104, 105, 106], zh: [411], en: [416, 417] },
    axes: [choose("高组中强层占比", ["15／20", "5／20"]), choose("邻基因记录", ["甲表", "乙表", "丙表"])],
    solve: ([mix, sheet]) => {
      const strong = mix ? 5 : 15;
      const weak = 20 - strong;
      // Within each stratum, counts are in fifths. The two groups have opposite mixes.
      const lowWeak = strong / 5;
      const lowStrong = (weak * 4) / 5;
      const [weakFifths, strongFifths] = [
        [0, 3],
        [1, 4],
        [2, 5],
      ][sheet];
      const highWeak = (weak * weakFifths) / 5;
      const highStrong = (strong * strongFifths) / 5;
      const low = lowWeak + lowStrong;
      const high = highWeak + highStrong;
      const weakRate = (100 * highWeak) / weak;
      const strongRate = (100 * highStrong) / strong;
      const expected = (weak + 4 * strong) / 5;
      const difference = high - expected;
      const pooled = high > low ? "更高" : "更低";
      const within = difference === 0 ? "相同" : difference > 0 ? "更高" : "更低";
      const holds = [weakRate - 20, strongRate - 80].every((delta) => (high - low) * delta > 0);
      const interpretation =
        difference === 0
          ? "两组中强层所占比例不同，就足以解释合并差别。共同上游也能造成这种关联。"
          : holds
            ? "分层后仍有关联，不能据此认定长 RNA 直接调控邻基因。"
            : "分层后方向反转，合并方向不能代表层内关系，也不能用来判定因果。";
      const result = `与长 RNA 低组相比，高组中邻基因转录高的比例合并看${pooled}，分层看两层都${within}。${interpretation}`;
      const lowCells = [`${lowWeak}/${strong}`, `${lowStrong}/${weak}`];
      const highCells = [`${highWeak}/${weak}`, `${highStrong}/${strong}`];
      return {
        prompt: `虚构记录按长 RNA 丰度分成低组和高组，再按上游活性分为弱层和强层。各格按“邻基因转录高的份数／总份数”记录。按弱层、强层的顺序，低组为 ${lowCells.join("、")}，高组为 ${highCells.join("、")}。从低组到高组，合并时的升降方向在两层内都一样吗？`,
        figure: table(
          "邻基因转录高的份数／该格总份数",
          ["弱层", "强层"],
          [
            ["长 RNA 低", lowCells],
            ["长 RNA 高", highCells],
          ],
        ),
        check: {
          ask: "分层后，两层都保留合并时的升降方向吗？",
          options: ["两层都保留", "至少一层不同"],
          answer: holds ? 0 : 1,
          why: `合并看，比例从 ${5 * low}% 变到 ${5 * high}%。弱层从 20% 变到 ${weakRate}%，强层从 80% 变到 ${strongRate}%。${difference === 0 ? "两层内都没有差别。" : holds ? "两层都与合并方向一致。" : "两层都与合并方向相反。"}`,
        },
        steps: [
          `每组各有 20 份。低组合计 ${lowWeak} + ${lowStrong} = ${low} 份转录高，高组合计 ${highWeak} + ${highStrong} = ${high} 份。高组的合并比例${pooled}。`,
          `只比较上游活性相同的记录。低组到高组，弱层为 20% 到 ${weakRate}%，强层为 80% 到 ${strongRate}%。${difference === 0 ? "两层内比例都没变。" : `两层内高组都比低组${difference > 0 ? "高" : "低"} 20 个百分点。`}`,
          `假如高组各层比例与低组一样，按高组构成应有 ${weak} × 20% + ${strong} × 80% = ${expected} 份转录高。${difference === 0 ? "这与记录恰好相符。" : `实际比这个数${difference > 0 ? "多" : "少"} ${Math.abs(difference)} 份。`}${interpretation}`,
        ],
        stepFigures: [
          table(
            "先合计份数，再求比例",
            ["转录高", "总份数", "占比"],
            [
              ["低组", [low, 20, 5 * low + "%*"]],
              ["高组", [high, 20, 5 * high + "%*"]],
            ],
          ),
          table(
            "在同一层内从左往右比",
            ["低组", "高组", "高组变化"],
            [
              ["弱层", ["20%", weakRate + "%", within + "*"]],
              ["强层", ["80%", strongRate + "%", within + "*"]],
            ],
          ),
          table(
            "按低组比例推算高组转录高的份数",
            ["总份数", "推算", "实际"],
            [
              ["弱层", [weak, weak / 5, highWeak]],
              ["强层", [strong, (4 * strong) / 5, highStrong]],
              ["合计", [20, expected + "*", high + "*"]],
            ],
          ),
        ],
        proof: table(
          "邻基因转录高的比例",
          ["低组", "高组", "高组变化"],
          [
            ["合并", [5 * low + "%", 5 * high + "%", pooled + "*"]],
            ["弱层", ["20%", weakRate + "%", within + "*"]],
            ["强层", ["80%", strongRate + "%", within + "*"]],
          ],
        ),
        result,
      };
    },
  }),
];
