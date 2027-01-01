import { seq } from "./math.ts";
import { densityModels } from "./molecular-math.ts";
import {
  bars,
  choose,
  dots,
  field,
  flow,
  lineage,
  plot,
  range,
  ribbon,
  see,
  tracks,
  type Limb,
  type Piece,
  type Readings,
} from "./read-kit.ts";

// All positions below belong to schematic drawings or fictional records.
const numberLabels = (n: number) => seq(n).map((i) => String(i + 1));
const gap = (size: number): Piece[] => (size > 0 ? [["", size, 6]] : []);

export const evidenceReadings: Readings = {
  "C07-U01/0": {
    title: "多出几个 DNA 分子，A 位点也会多几份吗？",
    axes: [choose("主染色体", ["一条", "两条同源"]), range("不含 A 的附加分子", 0, 4, 1, 2, "个")],
    show([pair, extra]) {
      const main = pair + 1;
      return see(
        dots(
          "假设每条未复制的主染色体只含一份 A 位点",
          ["来自主染色体", "来自附加分子"],
          [
            ["DNA 分子", [main, extra]],
            ["A 的拷贝", [main, 0]],
          ],
        ),
        `共 ${main + extra} 个 DNA 分子，A 位点有 ${main} 份。`,
        main === 1
          ? "只有主染色体带这个位点。即便另有附加分子，A 仍缺少同一位点的第二份等位基因。"
          : "两条同源染色体各带一份 A 位点。附加分子都不带这个位点，清点时只进入第一行。",
      );
    },
  },

  "C07-U02/1": {
    title: "同一枚标记的来路和去路能不同吗？",
    axes: [choose("档案记载的首次获得者", ["共同祖先", "甲支祖先", "末端甲一"], 1)],
    show([source]) {
      const names = ["祖先", "甲", "乙", "甲一", "甲二", "乙一", "乙二"];
      const first = [0, 1, 3][source];
      const marked = [[0, 1, 2, 3, 4, 5, 6], [1, 3, 4], [3]][source];
      const links = marked.length - 1;
      const nodes = names.map((name, i): Limb => {
        const inherited = marked.includes(i);
        const tag = i === first ? "★" : inherited ? "＋" : "−";
        return [name + tag, Math.floor((i - 1) / 2), i === first ? 2 : inherited ? 1 : 5, i === first];
      });
      return see(
        lineage("假设 ★ 为一次外来获得，＋ 为继承，− 为未带", nodes),
        `末端有 ${[4, 2, 1][source]} 个带标记，图内可见 ${links} 次亲子传递。`,
        `档案已知${names[first]}的标记来自游离遗传物质，这次获得属于转化。` +
          (links ? "此后标记随每条通往＋的亲子连线垂直传递。" : "记录到这里为止，还看不到它是否传给后代。"),
      );
    },
  },

  "C07-U03/0": {
    title: "甲和丙共有一枚标记，能据此改画谱系吗？",
    axes: [choose("附加标记的假设历史", ["共同继承后丢失", "两支各自获得"])],
    show([separate]) {
      const ancestor = separate ? "−" : "＋";
      return see(
        lineage("主标记支持甲乙同支，＋ 和 − 只记附加标记", [
          ["祖" + ancestor, -1, separate ? 5 : 0],
          ["甲乙祖" + ancestor, 0, separate ? 5 : 0],
          ["丙＋", 0, 0, !!separate],
          ["甲＋", 1, 0, !!separate],
          ["乙−", 1, 5, !separate],
        ]),
        separate
          ? "甲和丙两支各获得一次，末端仍是甲、丙都有标记。"
          : "乙支丢失一次，甲和丙就会成为仅有的两个携带者。",
        "图中突出的是假设发生变化的节点。两种历史给出完全相同的末端记录。单凭这一枚标记，无法判定亲缘远近或证明发生过接合。",
      );
    },
  },

  "C07-U04/2": {
    title: "附加短条覆盖到哪里，哪些位点就有两份？",
    axes: [choose("短条左端", ["A", "B", "C"], 1), range("连续覆盖", 1, 3, 1, 2, "个位点")],
    show([start, width]) {
      const names = "ABCDE".split("");
      const covered = names.slice(start, start + width);
      const pieces = (labels: string[], tone: number) => labels.map((s): Piece => [s, 1, tone]);
      return see(
        ribbon("假设同列为同一位点，每段代表一份", [
          ["主条", pieces(names, 0)],
          ["附加", [...gap(start), ...pieces(covered, 1), ...gap(5 - start - width)]],
          ["份数", names.map((s): Piece => (covered.includes(s) ? ["2", 1, 2, true] : ["1", 1, 5]))],
        ]),
        `${covered.join("、")} 各有两份，五个位点合计 ${5 + width} 份。`,
        `短条只重复了其中 ${width} 个位点。其余 ${5 - width} 个仍各有一份，所以只能说这一区段有两份同源信息。`,
      );
    },
  },

  "C07-U05/1": {
    title: "只见相邻两处有记录，能断定涉及的范围很小吗？",
    axes: [choose("课堂图上的观察", ["只见中间", "另见远处", "两端均见"])],
    show([view]) {
      const hits = [
        [4, 5],
        [1, 4, 5],
        [0, 4, 5, 9],
      ][view];
      const mask = (positions: number[], tone: number) =>
        seq(10).map((i) => (positions.includes(i) ? tone : 0));
      return see(
        field(
          "假设每列是一个区段，下两行是两种候选范围",
          ["范围外或未见", "已有记录", "可能涉及"],
          [
            ["观察", mask(hits, 1)],
            ["局限", mask([3, 4, 5, 6], 2)],
            ["广泛", seq(10).map(() => 2)],
          ],
          hits.filter((i) => i < 3 || i > 6).map((i) => [0, i]),
        ),
        view ? "远处也有记录，图中给定的局限范围容不下全部观察。" : "两处记录都落在中间，两种假设都容得下。",
        "这里比较的是两张假设范围图。普遍性转导可涉及分散区段，各处出现机会未必相同。有限记录没有覆盖的区段仍可能在候选范围内。",
      );
    },
  },

  "C07-U05/2": {
    title: "同样没见到双标，什么时候能写 0%？",
    axes: [range("仅带甲", 0, 8, 2, 4, "条"), range("甲乙都有", 0, 8, 2, 0, "条")],
    show([only, both]) {
      const a = only + both;
      const percent = a ? Number(((100 * both) / a).toFixed(1)) : 0;
      return see(
        dots(
          "假设两组各有 20 条记录，比较带甲者中乙的比例",
          ["双标", "仅甲", "不带甲"],
          [
            ["参照", [2, 6, 12]],
            ["本组", [both, only, 20 - a]],
          ],
        ),
        a
          ? `本组带甲的 ${a} 条中有 ${both} 条带乙，占${(1000 * both) % a ? "约 " : " "}${percent}%。`
          : "本组没有带甲的记录，条件比例无定义。",
        "参照组为 2/8，即 25%。" +
          (!a
            ? "本组连参照集合都为空，不能把分母换成 20。"
            : both
              ? "两种带甲的点合起来才是分母。双标点既进分母，也进分子。"
              : "本组有可供比较的带甲记录，只是其中没有双标，分子为零。"),
      );
    },
  },

  "C07-U06/2": {
    title: "同一个 AB 组合，什么时候算重组型？",
    axes: [choose("已知亲本组合", ["AB 与 ab", "Ab 与 aB"])],
    show([repulsion]) {
      const cards = ["AB", "Ab", "aB", "ab"];
      const original = cards.map((_, i) => (i === 0 || i === 3) !== !!repulsion);
      return see(
        tracks("假设只有两种亲本搭配，突出新搭配", [
          ["组合", cards.map((s, i) => (original[i] ? s : s + "*"))],
          ["归类", original.map((same) => (same ? "亲" : "重*"))],
        ]),
        `AB 为${repulsion ? "重组型" : "亲本型"}，重组型的两类是 ${cards.filter((_, i) => !original[i]).join(" 和 ")}。`,
        "先把已知的两个亲本组合归入“亲”，余下两种归入“重”。仅凭字母大小写或某类出现的次数，无法确定亲本组合。",
      );
    },
  },

  "C08-U01/1": {
    title: "核 DNA 量相同，染色体组数也相同吗？",
    axes: [choose("单倍体记录", ["复制前", "复制后"], 1), choose("二倍体记录", ["复制前", "复制后"])],
    show([h, d]) {
      const single = h + 1,
        double = (d + 1) * 2;
      return see(
        bars("假设同一物种，复制前一套核 DNA 的量为 1 C", "C", [
          ["单倍体", single],
          ["二倍体", double],
        ]),
        `单倍体为 ${single} C，二倍体为 ${double} C。`,
        single === double
          ? "单倍体已完成复制，二倍体尚未复制，两者都有 2 C。单看含量无法区分这两种细胞。"
          : h === d
            ? "比较同一复制阶段，二倍体含量恰为单倍体的两倍。这条线索与 DNA 随染色体传递相符，仍不能单独鉴定遗传物质。"
            : "二倍体本来就多一套，又已完成复制。把它同复制前的单倍体相比，四倍的差距同时包含两种因素。",
      );
    },
  },

  "C08-U02/1": {
    title: "哪一栏能让两种外壳来源假说分出高下？",
    axes: [
      choose("第三栏子代", ["甲型", "乙型", "缺记录"]),
      choose("第四栏子代", ["甲型", "乙型", "缺记录"], 1),
    ],
    show([third, fourth]) {
      const rna = [0, 1, 0, 1],
        coat = [0, 1, 1, 0],
        observed = [0, 1, third, fourth];
      const conflicts: [number, number][] = [];
      const counts = [rna, coat].map((predicted, row) => {
        const misses = predicted.flatMap((p, i) => (observed[i] !== 2 && observed[i] !== p ? [i] : []));
        misses.forEach((i) => conflicts.push([row, i]));
        return misses.length;
      });
      const [r, c] = counts;
      return see(
        field(
          "四栏虚构亲子档案，突出与子代实记冲突的预测",
          ["甲型", "乙型", "缺记录"],
          [
            ["随 RNA", rna],
            ["随外壳", coat],
            ["子代实记", observed],
          ],
          conflicts,
        ),
        `可区分预测的有 ${r + c} 栏。随 RNA 的预测错 ${r} 栏，随外壳的预测错 ${c} 栏。`,
        "前两栏两种预测一致。" +
          (r && c
            ? "后两栏各反驳一种预测，两条“总是跟随”的规则都遇到了反例。"
            : r + c
              ? `只有预测不同且记下了子代类型的栏才有判别力。这里的完整记录都符合随${r ? "亲代外壳" : " RNA"}的预测。`
              : "后两栏虽有不同预测，却都缺子代记录，现有信息无法取舍。"),
      );
    },
  },

  "C08-U03/1": {
    title: "两条链各从自己的 5′ 端编号，同一列会是几号？",
    axes: [range("上链位置", 1, 6, 1, 2, "号"), choose("上链的 5′ 端", ["在左", "在右"])],
    show([position, reverse]) {
      const numbers = numberLabels(6);
      const strip = (right: boolean, selected: number) => [
        right ? "3′" : "5′",
        ...(right ? [...numbers].reverse() : numbers).map((s) => (Number(s) === selected ? s + "*" : s)),
        right ? "5′" : "3′",
      ];
      return see(
        tracks("假设六对位置完全对齐，数字均从各自的 5′ 端起算", [
          ["上链", strip(!!reverse, position)],
          ["下链", strip(!reverse, 7 - position)],
        ]),
        `上链第 ${position} 位正对下链第 ${7 - position} 位。`,
        `两条链反向平行。上链从${reverse ? "右" : "左"}数，下链就从${reverse ? "左" : "右"}数。总共六对位置，正对的两个编号相加总是 7。`,
      );
    },
  },

  "C08-U03/2": {
    title: "上链的 A 和 T 不等量，双链合计还相等吗？",
    axes: [range("上链 A", 0, 10, 1, 8, "个"), range("上链 G", 0, 10, 1, 3, "个")],
    show([a, g]) {
      const t = 10 - a,
        c = 10 - g;
      return see(
        dots(
          "假设有 10 个 AT 对和 10 个 GC 对，每点为一个核苷酸",
          ["A", "T", "G", "C"],
          [
            ["上链", [a, t, g, c]],
            ["下链", [t, a, c, g]],
            ["合计", [10, 10, 10, 10]],
          ],
        ),
        `上链 A 有 ${a} 个，T 有 ${t} 个。两链合计，A 和 T 各有 10 个。`,
        `上链的 ${a} 个 A 对应下链的 ${a} 个 T，${g} 个 G 对应 ${g} 个 C。互补配对保证整段双链中 A 与 T 等量、G 与 C 等量。本图两类碱基对数量恰好相同，所以四类碱基也一样多。`,
      );
    },
  },

  "C08-U04/2": {
    title: "把两个发夹摊平，一条链上有多少位置配了对？",
    axes: [range("左茎", 2, 5, 1, 3, "对"), range("右茎", 2, 5, 1, 4, "对")],
    show([a, b]) {
      const paired = 2 * (a + b);
      const stem = (n: number, tone: number): Piece[] => [
        [String(n), n, tone],
        ["环", 4, 2],
        [String(n), n, tone],
      ];
      return see(
        ribbon("假设单链长 32 个位置，同色的两臂组成一段茎", [
          ["摊平", [...stem(a, 0), ["间", 32 - paired - 8, 5], ...stem(b, 1)]],
          [
            "合计",
            [
              ["配对", paired, 3, true],
              ["未配对", 32 - paired, 5],
            ],
          ],
        ]),
        `共 ${a + b} 对，配对占 ${paired} 个位置，另有 ${32 - paired} 个未配对。`,
        `每一对都占这条链上的两个位置。两个环各有 4 个未配对位置，两发夹之间还有 ${32 - paired - 8} 个。下行只按数量合并，位置顺序看上行。`,
      );
    },
  },

  "C08-U05/4": {
    title: "把一条染色质折回来，首尾沿链还隔多远？",
    axes: [choose("等步长方格图", ["伸直", "宽折返", "窄折返"], 2)],
    show([shape]) {
      // Equal grid steps, two right-angle turns. Endpoints share a row or a column.
      const across = [9, 3, 4][shape],
        down = [0, 3, 1][shape];
      const rows = seq(4).map(() => seq(10).map(() => 0));
      for (let x = 1; x <= across; x++) rows[0][x] = 1;
      if (down) {
        for (let y = 1; y < down; y++) rows[y][across] = 2;
        for (let x = across; x > 0; x--) rows[down][x] = 3;
      }
      const end = down ? 0 : across;
      rows[0][0] = 4;
      rows[down][end] = 5;
      return see(
        field(
          "假设十个标记沿链等距，横竖各跨一格都算一步",
          ["空位", "去程", "转弯", "回程", "起点", "终点"],
          rows.map((cells, i) => [`第${i + 1}行`, cells]),
          [
            [0, 0],
            [down, end],
          ],
        ),
        `沿链相隔 9 步，直线距离为 ${down || across} 个格距。`,
        down
          ? `从起点向右 ${across} 步，再向下 ${down} 步，最后折回 ${across} 步。空间靠近可以由折叠解释，中间的 DNA 仍然都在。`
          : "十个标记之间只有九个间隔。伸直时沿链距离等于首尾直线距离，折回后两者就不再相等。",
      );
    },
  },

  "C08-U06/0": {
    title: "沉默扩展到哪里，才会影响色素基因？",
    axes: [
      range("基因距左界", 1, 8, 1, 4, "格"),
      choose("阻止沉默继续扩展的边界", ["第 2 格后", "第 4 格后", "第 6 格后", "无边界"], 3),
    ],
    show([gene, edge]) {
      const limit = 2 * edge + 2;
      const ends = [1, 3, 5, 7].map((span) => Math.min(span, limit));
      const silent = ends.filter((last) => last >= gene).length;
      return see(
        field(
          "假设四支细胞的沉默都从左侧连续扩展",
          ["沉默区", "开放区", "基因沉默", "基因开放"],
          ends.map((last, i) => [
            "甲乙丙丁"[i] + "支",
            seq(8).map((j) => Number(j >= last) + (j + 1 === gene ? 2 : 0)),
          ]),
          ends.map((_, i) => [i, gene - 1]),
        ),
        `第 ${gene} 格有 ${silent} 支基因沉默，${4 - silent} 支仍开放。`,
        `假设各支本可依次扩展 1、3、5、7 格，${edge === 3 ? "没有额外边界" : "最多到第 " + limit + " 格"}。沉默一旦覆盖基因并随分裂保持，就可能留下浅色斑块。`,
      );
    },
  },

  "C08-U06/2": {
    title: "一个子细胞没分到片段，能断定复制失败吗？",
    axes: [choose("虚构片段记录", ["各得一份", "两份同去", "只见一份"], 1)],
    show([record]) {
      const [a, b] = [
        [1, 1],
        [2, 0],
        [1, 0],
      ][record];
      return see(
        lineage("假设片段无降解，分支表示分裂后的两个子细胞", [
          ["原有 1", -1, 5],
          [`分裂前 ${a + b}`, 0, record === 2 ? 2 : 0, record === 2],
          [`甲得 ${a}`, 1, a === 2 ? 2 : 1, a === 2],
          [`乙得 ${b}`, 1, b ? 1 : 2, !b],
        ]),
        ["复制后两份平均分配。", "分裂前已复制，异常出在分配。", "分裂前仍只有一份，拷贝数没有增加。"][record],
        [
          "两子细胞各一份，同时符合正常复制和分离的预期。",
          "只看乙的空缺会误判。甲拿到两份，说明应先考虑着丝粒与动粒介导的分离环节。",
          "乙虽未分到片段，甲也只有一份。先检查复制是否发生，不能只凭乙的记录定位缺陷。",
        ][record],
      );
    },
  },

  "C09-U01/3": {
    title: "数重链和数一重一轻的双链，为什么比例不同？",
    axes: [range("图上最后一轮", 2, 5, 1, 3, "轮")],
    show([last]) {
      const rounds = seq(last + 1).map(densityModels);
      const { total, mixed, heavyStrandShare } = rounds[last];
      return see(
        plot(
          "假设一个全重双链同步半保留复制，新链全轻",
          seq(last + 1).map((i) => `第${i}轮`),
          [
            ["混合双链占比", rounds.map((r) => (100 * r.mixed) / r.total)],
            ["重链占比", rounds.map((r) => 100 * r.heavyStrandShare)],
          ],
          last,
          "%",
        ),
        `第 ${last} 轮，混合双链占 ${(100 * mixed) / total}%，重链占 ${100 * heavyStrandShare}%。`,
        `第零轮两条重链在一起，还没有混合双链。首轮起它们分居两个双链，且始终保留。末轮两个比例的分子都为 2，分母分别是 ${total} 个双链和 ${2 * total} 条单链。`,
      );
    },
  },

  "C09-U02/0": {
    title: "三个复制泡展开时，哪几只叉会先停下？",
    axes: [range("同时出发后", 1, 4, 1, 2, "拍")],
    show([tick]) {
      // Space is the interval [0, 20]. The two internal meeting points are 5 and 12.
      const origins = [2, 8, 16],
        stops = [0, 5, 12, 20];
      const active: number[] = [];
      const fronts = origins.map((x, i): [string, Piece[]] => {
        const left = Math.max(x - tick, stops[i]),
          right = Math.min(x + tick, stops[i + 1]);
        const goingLeft = left > stops[i],
          goingRight = right < stops[i + 1];
        active.push(Number(goingLeft) + Number(goingRight));
        return [
          "甲乙丙"[i] + "泡",
          [
            ...gap(left),
            [goingLeft ? "←" : "止", x - left, i, goingLeft],
            [goingRight ? "→" : "止", right - x, i, goingRight],
            ...gap(20 - right),
          ],
        ];
      });
      return see(
        ribbon("假设全长 20 格，三行共用坐标，箭头表示活跃的叉", fronts),
        `第 ${tick} 拍末，三处各有 ${active.join("、")} 只活跃叉，共 ${active.reduce((a, b) => a + b, 0)} 只。`,
        "起点在距左端 2、8、16 格处，每只叉每拍走一格。" +
          [
            "六只叉均未到端点或相遇。",
            "甲的左叉最先抵达左端。两泡还没汇合，停下的只有这一只。",
            "甲、乙的内侧两只叉在第 5 格处相遇，连同已到左端的一只，共停下三只。",
            "乙、丙的内侧两只叉在第 12 格处相遇，丙的右叉同时到达右端，整段覆盖完毕。",
          ][tick - 1],
      );
    },
  },

  "C09-U03/0": {
    title: "转录方向反过来，哪条链是模板，哪边是上游？",
    axes: [choose("示意图的转录方向", ["向右", "向左"])],
    show([left]) {
      const coordinates = ["−2", "−1", "＋1*", "＋2", "＋3"];
      const upper = ["5′", "←", "←", "←", "3′"],
        lower = ["3′", "→", "→", "→", "5′"];
      const template = (row: string[], active: boolean) => row.map((s) => (active ? s + "*" : s));
      return see(
        tracks("两条链位置固定，箭头为各自的 3′ 到 5′ 方向，突出模板", [
          ["上链", template(upper, !!left)],
          ["下链", template(lower, !left)],
          ["坐标", left ? coordinates.reverse() : coordinates],
        ]),
        `${left ? "上" : "下"}链作模板，＋1 的${left ? "右" : "左"}侧是上游。`,
        `假设两张图共用同一中心位置作为转录起点。聚合酶沿模板从 3′ 读向 5′，向${left ? "左" : "右"}移动。紧挨起点的上游位置记作 −1，中间没有第零位。`,
      );
    },
  },

  "C09-U03/2": {
    title: "一条 mRNA 上能看出几段独立的翻译区？",
    axes: [choose("虚构记录中的区段", ["一段连续", "两段分开", "三段分开"], 1)],
    show([mode]) {
      const lengths = [[15], [6, 8], [4, 5, 4]][mode];
      const message: Piece[] = [["", 2, 5]];
      lengths.forEach((len, i) => {
        if (i) message.push(["", 1, 5]);
        message.push(["甲乙丙"[i], len, i, true]);
      });
      message.push(["", 2, 5]);
      return see(
        ribbon("假设从左向右读，灰段不翻译，彩段各有独立起止信号", [
          ["转录本", [["一条 RNA", 19, 3]]],
          ["翻译区", message],
        ]),
        `这条转录本有 ${lengths.length} 组起止信号，可分别译出 ${lengths.length} 条肽链。`,
        mode
          ? "一条多顺反子 mRNA 可含多个翻译区。每段各有起点和终点，不能把它们连成一条长肽链。图中宽度仅示意。"
          : "两端未翻译区也属于这条 RNA。只有中间一段有完整的翻译起止信号。图中宽度仅示意。",
      );
    },
  },

  "C09-U04/4": {
    title: "四个同义密码子一定要由四种 tRNA 来读吗？",
    axes: [choose("假设的识别记录", ["两两共用", "仅一对共用", "各用一种"])],
    show([mode]) {
      const assignment = [
        [0, 0, 1, 1],
        [0, 0, 1, 2],
        [0, 1, 2, 3],
      ][mode];
      const count = new Set(assignment).size;
      return see(
        field(
          "四列为四种同义密码子，每列只列出一种可识别的 tRNA",
          ["甲", "乙", "丙", "丁", "同一氨基酸"],
          [
            ["tRNA", assignment],
            ["指定产物", [4, 4, 4, 4]],
          ],
        ),
        `四种写法都指定同一种氨基酸，图中出现了 ${count} 种 tRNA。`,
        "多种密码子指定同一氨基酸体现简并性。" +
          (count < 4
            ? "若差别在密码子第三位，摆动配对可让同一种 tRNA 识别多种写法。"
            : "本图未显示共用，仍然存在简并。仅从密码表无法数出实际参与的 tRNA 种类。"),
      );
    },
  },

  "C09-U05/3": {
    title: "终止信号提前，能留下几个残基和几个肽键？",
    axes: [range("第一个终止信号的位置", 2, 7, 1, 5, "号")],
    show([stop]) {
      const labels = numberLabels(7);
      const residues = stop - 1;
      return see(
        tracks("假设从第 1 组起译，每列是一个三联体或其对应位置", [
          ["分组", labels.map((n, i) => (i + 1 === stop ? n + "*" : n))],
          ["含义", labels.map((_, i) => (i === 0 ? "起" : i === stop - 1 ? "停*" : i < stop - 1 ? "义" : "—"))],
          ["残基", labels.map((n, i) => (i < residues ? n + "*" : "—"))],
        ]),
        `读到第 ${stop} 组就终止，共有 ${residues} 个残基、${residues - 1} 个肽键。`,
        `起始组也贡献一个残基，终止组只发出释放信号。${stop === 2 ? "只剩一个残基，没有相邻残基可成键。" : "每两个相邻残基间有一个肽键。"}` +
          (stop === 7
            ? "本图读到最后一组才终止。"
            : `与第 7 组才终止相比，少 ${7 - stop} 个残基，也少 ${7 - stop} 个肽键。`),
      );
    },
  },

  "C09-U06/4": {
    title: "有两种活动记录的区域，一定影响所问表型吗？",
    axes: [
      range("两类活动重叠", 0, 4, 1, 2, "区"),
      choose("独立的表型证据", ["没有记录", "仅第一区", "第一和第二区"]),
    ],
    show([both, known]) {
      const tx = seq(10).map((i) => Number(i < 5));
      const bound = seq(10).map((i) => (i >= 5 - both && i < 9 - both ? 2 : 0));
      const phenotype = seq(10).map((i) => (i < known ? 3 : 0));
      return see(
        field(
          "假设同一条件下观察十个区域，每列为一区",
          ["未记录", "有转录", "有结合", "有表型依据"],
          [
            ["转录", tx],
            ["结合", bound],
            ["表型", phenotype],
          ],
          seq(both).flatMap((i): [number, number][] => [
            [0, 4 - i],
            [1, 4 - i],
          ]),
        ),
        `有活动记录的共 ${9 - both} 区，有独立表型依据的共 ${known} 区。`,
        `转录涉及 5 区，结合涉及 4 区，合计时要扣掉重复的 ${both} 区。活动记录不能替代表型证据，末行缺记录也不能据此断言该区没有作用。`,
      );
    },
  },

  "C10-U01/0": {
    title: "哪条支路决定这处变异能否传给子代个体？",
    axes: [
      choose("假设变异分布", ["只在表皮", "只在生殖系", "两支都有"], 2),
      choose("参与受精的配子", ["甲", "乙"]),
    ],
    show([where, gamete]) {
      const skin = where !== 1,
        germ = where !== 0;
      const passed = germ && gamete === 0;
      function node(name: string, parent: number, plus: boolean, selected = false): Limb {
        return [name + (plus ? "＋" : "−"), parent, plus ? 0 : 5, selected];
      }
      return see(
        lineage("假设动物的表皮和生殖系已分开，＋ 为携带，− 为未带", [
          node("早期", -1, where === 2),
          node("表皮", 0, skin),
          node("生殖系", 0, germ),
          node("表皮后代", 1, skin),
          node("配子甲", 2, germ, !gamete),
          node("配子乙", 2, false, !!gamete),
          node("子代", 4 + gamete, passed, true),
        ]),
        `表皮后代${skin ? "带有" : "不带"}变异，子代个体${passed ? "带有" : "不带"}变异。`,
        (germ
          ? "假设生殖系为杂合，图中甲配子携带变异，乙不携带。"
          : "表皮细胞会把变异传给自己的子细胞，两枚配子都没有这处变异。") +
          `另一亲本不带变异，只沿参与受精的${gamete ? "乙" : "甲"}配子追踪到子代。`,
      );
    },
  },

  "C10-U01/3": {
    title: "环境改变后，矮秆的结实优势会反转吗？",
    axes: [choose("虚构田间记录", ["强风", "遮阴", "避风向阳"])],
    show([env]) {
      const [short, tall] = [
        [48, 32],
        [30, 45],
        [40, 40],
      ][env];
      return see(
        bars("假设同一遗传背景下每株平均结实数", "粒", [
          ["矮秆", short],
          ["高秆", tall],
        ]),
        short === tall
          ? "两组平均结实数相同。"
          : `矮秆每株平均${short > tall ? "多" : "少"}结实 ${Math.abs(short - tall)} 粒。`,
        [
          "强风中矮秆较少倒伏，可解释这批记录中的结实优势。",
          "遮阴时矮秆争取光照较困难，结实数反而偏低。",
          "仅就这批记录和结实数，尚看不出哪组占优。",
        ][env] + "这些数值描述已有变异的表现，不能说明环境让植株按需要产生了变异。",
      );
    },
  },

  "C10-U02/0": {
    title: "颜色恢复以后，原缺陷一定消失了吗？",
    axes: [choose("恢复个体的档案", ["甲已复原", "甲仍异常", "两处未查"], 1)],
    show([record]) {
      const restored = [
        ["原*", "原"],
        ["变", "补*"],
        ["?", "?"],
      ][record];
      return see(
        tracks("假设甲处原有缺陷，乙处的补偿能恢复颜色", [
          ["位置", ["甲处", "乙处", "颜色"]],
          ["原型", ["原", "原", "深"]],
          ["缺陷", ["变", "原", "浅"]],
          ["恢复", [...restored, "深*"]],
        ]),
        [
          "甲处回到原状态，符合真正回复。",
          "甲处仍有缺陷，乙处补偿了它的效应。",
          "只有颜色记录，无法区分两种解释。",
        ][record],
        "恢复行的深色在三份档案中完全相同。要判断是否真正回复，必须查看甲处。只知道乙处发生变化，还需要证据说明它能抵消原缺陷。",
      );
    },
  },

  "C10-U02/2": {
    title: "同属颠换的两次替换，翻译后果会相同吗？",
    axes: [choose("正文中的编码链记录", ["GAG", "GTA", "TAA"], 1)],
    show([version]) {
      const [codon, category, product, effect] = [
        ["GAG", "转换", "谷氨酸", "同义"],
        ["GTA", "颠换", "缬氨酸", "错义"],
        ["TAA", "颠换", "终止", "无义"],
      ][version];
      const sites = [..."GAA"].map((base, i): [string, string[]] => [
        `第 ${i + 1} 位`,
        base === codon[i] ? [base, base, "未变"] : [base, codon[i] + "*", category + "*"],
      ]);
      return see(
        flow("按原型、变体和结论逐行读，编码链均从 5′ 端起", [
          ...sites,
          ["翻译", ["谷氨酸", product + (version ? "*" : ""), effect]],
        ]),
        `${codon} 这份记录同时属于${category}和${effect}突变。`,
        (version ? "这里的替换跨越嘌呤和嘧啶两类。" : "A 和 G 同属嘌呤。") +
          "翻译后果另按标准密码判断。GTA 指定另一种残基，TAA 却发出终止信号，两者虽然都是颠换，翻译后果不同。",
      );
    },
  },

  "C10-U03/0": {
    title: "哪条链上多出一个环，才与较短的后代记录相符？",
    axes: [choose("假设小环所在链", ["模板链", "新链"]), range("环内重复单位", 1, 2, 1, 1, "个")],
    show([newLoop, size]) {
      const newCount = 6 + (newLoop ? size : -size);
      const paired = Math.min(6, newCount);
      const arm = (bulge: boolean): Piece[] => [
        ["2", 2, 0],
        ...(bulge ? [["环", size, 2, true] as Piece] : gap(size)),
        [String(paired - 2), paired - 2, 0],
      ];
      return see(
        ribbon("假设原来有六个重复单位，空白只用于对齐两侧", [
          ["模板", arm(!newLoop)],
          ["新链", arm(!!newLoop)],
        ]),
        `新链有 ${newCount} 个单位，比模板${newLoop ? "多" : "少"} ${size} 个。`,
        (newLoop
          ? "新链多出的单位在环内，没有对面的模板单位。"
          : "模板环内的单位没有对应的新链单位，故新链较短。") +
          "只有差异未被纠正且沿新链传下去，才可能看到相应的长度变化固定下来。",
      );
    },
  },

  "C10-U04/2": {
    title: "同一个 G 与 T 错配，可以对应哪两种原配对？",
    axes: [choose("档案中的旧链身份", ["没有注明", "含 G 的链", "含 T 的链"])],
    show([old]) {
      const nodes: Limb[] = [["G · T", -1, 2]];
      if (old !== 2) nodes.push(["旧 G", 0, 0], ["原 G · C", 1, 0, old === 1]);
      if (old !== 1) {
        const parent = nodes.length;
        nodes.push(["旧 T", 0, 1], ["原 A · T", parent, 1, old === 2]);
      }
      return see(
        lineage("假设旧链准确，沿两种身份回推复制前的配对", nodes),
        ["有两种原配对与当前记录相容。", "旧链保留 G，原配对为 G 与 C。", "旧链保留 T，原配对为 A 与 T。"][old],
        "G 和 T 本身都可以是正常碱基。看见它们相对只能发现错配，旧链身份才指出哪一侧保留了原信息。图中的分支是备选解释。",
      );
    },
  },

  "C10-U05/2": {
    title: "同样六处长度差异，涉及的重复位点也一样多吗？",
    axes: [choose("虚构后代记录", ["差异集中", "部分重叠", "各不相同"])],
    show([pattern]) {
      const offsets = [
        [0, 0, 0],
        [0, 1, 2],
        [0, 2, 4],
      ][pattern];
      const changes = offsets.map((start) => seq(6).map((i) => (i === start ? 1 : i === start + 1 ? 2 : 0)));
      const affected = seq(6).filter((i) => changes.some((row) => row[i]));
      return see(
        field(
          "每列为一个位点，各支均与同一祖细胞比较",
          ["未变", "较长", "较短"],
          [
            ["甲支", changes[0]],
            ["乙支", changes[1]],
            ["丙支", changes[2]],
          ],
        ),
        `三支各有两处差异，合并后涉及 ${affected.length} 个位点。`,
        `同一列即使多行有差异，也只计一个位点。六个差异格分布在第 ${affected.map((i) => i + 1).join("、")} 列。这些记录不足以确定具体修复基因或变异来源。`,
      );
    },
  },

  "C10-U06/3": {
    title: "两个位点方向不同，原线性分子的中段还在吗？",
    axes: [choose("经典图的位点方向", ["同向", "反向"]), choose("中段标记", ["甲乙", "甲乙丙"])],
    show([opposite, longer]) {
      const middle = longer ? ["甲", "乙", "丙"] : ["甲", "乙"];
      const end = opposite ? "←" : "→";
      const after = opposite
        ? ["→", ...[...middle].reverse().map((s) => s + "*"), "←"]
        : ["→*", ...middle.map(() => "—"), "—"];
      return see(
        tracks("假设两位点在同一线性分子上，箭头标位点方向", [
          ["原图", ["左", "→", ...middle, end, "右"]],
          ["线性产物", ["左", ...after, "右"]],
        ]),
        opposite
          ? `中段仍在线性分子上，次序变为${[...middle].reverse().join("、")}。`
          : "线性产物只余一个位点，中段随另一位点成环。",
        opposite
          ? "两端方向相反，中段在原位置倒转。左右外侧标记保持原位，不能把整幅图反着读。"
          : "两个位点同向，夹在中间的区段从原分子切出。横线是对齐空位，线性产物中的两侧已接到一起。",
      );
    },
  },

  "C10-U07/0": {
    title: "两处缺陷分居两条染色体，哪种情况下还能互补？",
    axes: [choose("两处缺陷", ["同一基因内", "分属两基因"], 1), choose("排列", ["顺式", "反式"], 1)],
    show([twoGenes, trans]) {
      const mark = (lost: boolean): Piece => (lost ? ["缺", 1, 4, true] : ["正", 1, 1]);
      const complete = !trans || !!twoGenes;
      return see(
        ribbon("假设隐性失功能，每种正常产物只需一份", [
          [
            "基因范围",
            twoGenes
              ? [
                  ["甲", 1, 0],
                  ["乙", 1, 3],
                ]
              : [["甲", 2, 0]],
          ],
          ["同源一", [mark(true), mark(!trans)]],
          ["同源二", [mark(false), mark(!!trans)]],
        ]),
        complete ? "所需的正常产物都能得到，功能可恢复。" : "两条染色体上都没有完整的甲基因，功能不能恢复。",
        (trans
          ? twoGenes
            ? "同源一提供乙产物，同源二提供甲产物。两处缺陷都保留，正常产物却能互补。"
            : "两格属于同一个基因，分开保有正常片段也凑不出一份完整产物。"
          : "两处缺陷在第一条上，第二条完整。顺式恢复本身不能区分两处是否属于同一个基因。") +
          "这里排除基因内互补、抑制和重组。",
      );
    },
  },

  "C10-U07/3": {
    title: "恢复数逐行增加，为什么有时仍排不出先后？",
    axes: [choose("假设的完整记录", ["层层包含", "第二行换一项", "第三行换一项"])],
    show([caseId]) {
      const sets = [
        [1, 0, 0, 0],
        [1, 1, 0, 0],
        [1, 1, 1, 0],
        [1, 1, 1, 1],
      ];
      if (caseId === 1) sets[1] = [0, 1, 1, 0];
      if (caseId === 2) sets[2] = [1, 0, 1, 1];
      const lost = caseId - 1;
      return see(
        field(
          "每列固定对应一个缺陷编号，每行是一种物质",
          ["未恢复", "可恢复"],
          sets.map((row, i) => ["甲乙丙丁"[i], row]),
          caseId
            ? [
                [lost, lost],
                [caseId, lost],
              ]
            : [],
        ),
        caseId
          ? `第 ${caseId} 列从可恢复变成未恢复，无法按单一路径解释。`
          : "每一行都包含上一行，支持甲、乙、丙、丁的先后顺序。",
        "假设每号只阻断一步，所有物质都能利用且没有旁路。各行能恢复的个数始终为 1、2、3、4。" +
          (caseId
            ? "排在后面的物质漏掉了前面能恢复的编号，单靠计数会漏掉这个矛盾。"
            : "沿固定列向下看，每一列从首次恢复起都持续可恢复。"),
      );
    },
  },
};
