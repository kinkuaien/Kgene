import { floralWhorls, flowerVariants } from "./development-math.ts";
import { binomial, fmt, seq } from "./math.ts";
import { nextFrequency } from "./population-math.ts";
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

export const evolutionReadings: Readings = {
  "C16-U01/1": {
    title: "分出的两格不等大，还能算全裂吗？",
    axes: [choose("分割范围", ["整枚卵", "仅胚盘"]), range("左格占分割区", 25, 75, 25, 25, "%")],
    show([partial, share]) {
      const span = partial ? 40 : 100;
      const left = (span * share) / 100,
        right = span - left;
      const pieces: Piece[] = [
        ["左", left, 0],
        ["右", right, 1],
      ];
      if (partial) pieces.push(["未分割", 100 - span, 5]);
      const kind = partial ? "偏裂" : left === right ? "均等全裂" : "不等全裂";
      return see(
        ribbon("假设全卵体积为 100，条长表示体积", [
          [
            "等分参照",
            [
              ["左", 50, 0],
              ["右", 50, 1],
            ],
          ],
          ["所见", pieces],
        ]),
        `这是${kind}。左右两格各占全卵的 ${left}% 和 ${right}%。`,
        partial
          ? "这里只分割了占全卵四成的胚盘。两格加起来仍只占四成，下方卵黄保持连续。"
          : "卵裂面贯穿整枚卵，两格合起来占全部体积。两格的大小关系只用来区分均等和不等全裂。",
      );
    },
  },

  "C16-U02/2": {
    title: "清除同样多的细胞，指端轮廓会一样吗？",
    axes: [choose("清除位置", ["两处指间", "左右外缘"]), range("从指端向内", 1, 3, 1, 2, "排")],
    show([outer, depth]) {
      const columns = outer ? [0, 7] : [2, 5];
      return see(
        field(
          "假想肢芽的 32 个位置，每格原有一个细胞",
          ["保留", "清除"],
          ["指端", "第二排", "第三排", "基部"].map((label, r) => [
            label,
            seq(8).map((c) => Number(r < depth && columns.includes(c))),
          ]),
        ),
        `清除 ${depth * 2} 个，剩 ${32 - depth * 2} 个。${outer ? "指端变窄，仍连成一片。" : "指端分出三个突起。"}`,
        "假设没有分裂和迁移。指间留下的空隙能分开相邻突起。只看细胞总数看不出空隙在哪，也无法判断细胞死亡方式。",
      );
    },
  },

  "C16-U03/3": {
    title: "信号在前端最强，表达带为何能落在中间？",
    axes: [range("启动阈值", 20, 100, 10, 50), choose("另受抑制的位置", ["无", "前两处", "前四处"], 1)],
    show([threshold, extent]) {
      const sites = seq(11),
        blocked = 2 * extent;
      const high = sites.map((i) => 100 - 10 * i >= threshold);
      const active = sites.filter((i) => high[i] && i >= blocked);
      return see(
        field(
          "假设从前到后共 11 处，强度从 100 每次减 10",
          ["无", "达标", "受抑", "表达"],
          [
            ["激活", high.map((v) => (v ? 1 : 0))],
            ["抑制", sites.map((i) => (i < blocked ? 2 : 0))],
            ["结果", sites.map((i) => (active.includes(i) ? 3 : 0))],
          ],
        ),
        active.length
          ? `从第 ${blocked + 1} 处开始表达，共 ${active.length} 处。`
          : "所有达标位置都受到抑制，没有一处表达。",
        `信号等于阈值也算达标，最远到第 ${high.filter(Boolean).length} 处。再排除受抑的位置。这里数的是取样点，不能把点数直接当作轴长。`,
      );
    },
  },

  "C16-U04/2": {
    title: "一个副体节跨过了哪条体节边界？",
    axes: [choose("追踪副体节", ["第一段", "第二段", "第三段"], 1)],
    show([i]) {
      const names = ["甲", "乙", "丙", "丁"];
      const a = names[i],
        b = names[i + 1];
      return see(
        ribbon("前端在左，示意两套边界的错位", [
          ["体节", names.map((name, j) => [name, 2, j, j === i || j === i + 1])],
          [
            "副体节",
            [
              ["", 1, 6],
              ...["一", "二", "三"].map((n, j): Piece => [n, 2, i === j ? 4 : 5, i === j]),
              ["", 1, 6],
            ],
          ],
          [
            "取自",
            [
              ["", 2 * i + 1, 6],
              [a + "后", 1, i],
              [b + "前", 1, i + 1],
              ["", 5 - 2 * i, 6],
            ],
          ],
        ]),
        `所选副体节跨过${a}、${b}两节之间的边界。`,
        `它包括${a}节后部和${b}节前部。图中为方便对齐把前后部画成等宽，只表示相对位置。两端不完整的副体节留空。`,
      );
    },
  },

  "C16-U05/2": {
    title: "Hox 表达前界的次序相同，重叠范围也相同吗？",
    axes: [range("甲表达的最后一处", 4, 9, 1, 7), range("丙表达的第一处", 5, 8, 1, 6)],
    show([end, start]) {
      const pos = seq(10).map((i) => i + 1);
      const shared = pos.filter((x) => x >= start && x <= end);
      return see(
        field(
          "假想表达图，从前到后看十处",
          ["未表达", "甲", "乙", "丙"],
          [
            ["甲", pos.map((x) => (x <= end ? 1 : 0))],
            ["乙", pos.map((x) => (x >= 3 && x <= 9 ? 2 : 0))],
            ["丙", pos.map((x) => (x >= start ? 3 : 0))],
          ],
          shared.flatMap((x) => seq(3).map((r): [number, number] => [r, x - 1])),
        ),
        shared.length ? `三者在 ${shared.length} 处共同表达。` : "没有三者共同表达的位置。",
        `甲、乙、丙的前界依次在第 1、3、${start} 处。共线性描述前界顺序。甲能否延伸到丙的前界，还要看甲的后界。`,
      );
    },
  },

  "C16-U06/1": {
    title: "少了一类功能，为什么不能只擦去一个字母？",
    axes: [choose("经典模型", ["缺 A", "缺 B", "缺 C"])],
    show([i]) {
      const missing = ["A", "B", "C"][i];
      const crossed = floralWhorls("完整").map((w) => w.code.replace(missing, "") || "—");
      const revised = floralWhorls(flowerVariants[i + 1]);
      return see(
        tracks("由外到内，短横表示暂时没有剩余字母", [
          ["轮次", ["一", "二", "三", "四"]],
          ["只删", crossed],
          ["重算", revised.map((w, j) => w.code + (w.code !== crossed[j] ? "*" : ""))],
          ["器官", revised.map((w) => w.organ + (w.changed ? "*" : ""))],
        ]),
        [
          "C 扩到外两轮，第二轮成为雄蕊。",
          "A 和 C 的范围不变，中间两轮失去 B。",
          "A 扩到内两轮，第三轮成为花瓣。",
        ][i],
        "经典模型中 A 与 C 相互限制。先看删去字母后还剩什么，再考虑另一类功能的扩展。这里只读前四轮，缺 C 的花还可能继续产生新轮次。",
      );
    },
  },

  "C16-U06/2": {
    title: "表达状态改变得早，哪几个后代会一起改变？",
    axes: [
      choose("祖细胞状态", ["关闭", "开启"]),
      choose("首次改变", ["无变化", "第一次分裂", "第二次分裂"], 1),
    ],
    show([initial, time]) {
      const changed = time === 1 ? [1, 3, 4] : time === 2 ? [3] : [];
      const nodes = ["祖", "甲", "乙", "甲一", "甲二", "乙一", "乙二"].map((label, i): Limb => {
        const shift = changed.includes(i),
          on = shift ? !initial : !!initial;
        return [label + (on ? "开" : "关"), Math.floor((i - 1) / 2), on ? 1 : 5, shift];
      });
      return see(
        lineage("假想谱系，开关表示同一基因的表达状态", nodes),
        `四个末代细胞中有 ${changed.filter((i) => i >= 3).length} 个偏离了初始状态。`,
        "假设没有阶段性重置，状态改变后由后代延续。" +
          [
            "两支都保留初始状态，符合转录记忆。",
            "甲在第一次分裂后就有变化，甲一和甲二都继承了它。",
            "到第二次分裂才出现变化，只有甲一偏离。",
          ][time],
      );
    },
  },

  "C16-U07/1": {
    title: "两名候选者各自独立选择，能保证只有一个锚细胞吗？",
    axes: [range("甲成为锚细胞的概率", 25, 75, 25, 50, "%")],
    show([p]) {
      const a = p / 25,
        b = 4 - a;
      return see(
        dots(
          "假想模型，每行用 16 个等可能结果表示",
          ["仅甲", "仅乙", "两个", "没有"],
          [
            ["独立", [a * a, b * b, a * b, a * b]],
            ["互补", [4 * a, 4 * b, 0, 0]],
          ],
        ),
        `恰有一个锚细胞的概率，独立时为 ${((a * a + b * b) / 16) * 100}%，互补时为 100%。`,
        `两行中甲、乙各自成为锚细胞的概率都分别为 ${p}% 和 ${100 - p}%。独立选择可能同时选中或同时落空。互补模型用一方抑制另一方来解释角色分开。`,
      );
    },
  },

  "C16-U07/3": {
    title: "与中心等距的两个前体一定都走向次级命运吗？",
    axes: [choose("能响应侧向信号的近邻", ["两侧", "仅 P5.p", "仅 P7.p", "均不能"], 1)],
    show([mode]) {
      const left = mode === 0 || mode === 1,
        right = mode === 0 || mode === 2;
      const neighbor = (ok: boolean) =>
        ok ? ["侧向信号", "能响应", "次级*"] : ["侧向信号", "无响应*", "待定"];
      return see(
        flow("假设近邻获得同样的侧向信号", [
          ["P5.p", neighbor(left)],
          ["P6.p", ["强诱导", "能响应", "初级*"]],
          ["P7.p", neighbor(right)],
        ]),
        `两侧近邻中有 ${Number(left) + Number(right)} 个可判为次级。`,
        "P6.p 受锚细胞直接诱导后向近邻发出信号。假设近邻的直接诱导较弱，判断次级命运还要看侧向响应。没有响应时，现有信息不足以判为三级。",
      );
    },
  },

  "C16-U08/1": {
    title: "看见异位小眼，能推断已经有视觉吗？",
    axes: [
      range("有小眼样结构的区域", 4, 12, 4, 8, "处"),
      choose("这些区域的神经连接记录", ["未检查", "均未见", "半数可见", "全部可见"], 2),
    ],
    show([eyes, record]) {
      const examined = record ? eyes : 0,
        connected = [0, 0, eyes / 2, eyes][record];
      return see(
        dots(
          "假设有 12 处异位区域，每点代表一处",
          ["可见", "未见", "未查"],
          [
            ["小眼", [eyes, 12 - eyes, 0]],
            ["连接", [connected, examined - connected, 12 - examined]],
          ],
        ),
        examined
          ? `有小眼的 ${eyes} 处中，${connected} 处可见神经连接。`
          : `${eyes} 处有小眼样结构，神经连接情况未知。`,
        "这里只在有小眼的区域考虑连接记录。未检查和检查后未见含义不同。即便看见连接，还要有独立的功能证据才能判断视觉。",
      );
    },
  },

  "C17-U01/0": {
    title: "两地频率都没变，合并样本的频率会变吗？",
    axes: [range("第二年海岸样本", 2, 18, 2, 14, "只")],
    show([coast]) {
      const copies = (n: number) => [(3 * n) / 2, n / 2, (20 - n) / 2, (3 * (20 - n)) / 2];
      const pct = 25 + 2.5 * coast;
      return see(
        dots(
          "假设每年取 20 只二倍体，每点一份常染色体拷贝",
          ["岸 A", "岸 a", "林 A", "林 a"],
          [
            ["第一年", copies(10)],
            ["第二年", copies(coast)],
          ],
        ),
        `合并样本中 A 的频率${pct === 50 ? "两年都是 50%" : `从 50% 变为 ${pct}%`}。`,
        `海岸样本中 A 占 75%，林地占 25%。海岸样本从第一年的 10 只调到 ${coast} 只，林地占余下 ${20 - coast} 只。比较年份时要考虑两地的取样比例。`,
      );
    },
  },

  "C17-U02/0": {
    title: "同为 Aa，卵提供 A 和精子提供 A 各占几格？",
    axes: [range("两性配子中的 A 频率", 0, 100, 20, 60, "%")],
    show([p]) {
      const a = p / 20,
        ways = a * (5 - a);
      return see(
        field(
          "假设随机结合，行看卵，列看精子，A 都排在前面",
          ["AA", "卵给 A", "精给 A", "aa"],
          seq(5).map((i) => [
            `卵${i + 1} ${i < a ? "A" : "a"}`,
            seq(5).map((j) => (i < a ? 0 : 2) + (j < a ? 0 : 1)),
          ]),
        ),
        `两条杂合路径各有 ${ways} 格，Aa 合计占 ${ways * 8}%。`,
        `每边有 ${a} 份 A 和 ${5 - a} 份 a，交叉得到 25 个等可能的组合。杂合子要从一方得到 A，另一方得到 a，两种次序都要计入。`,
      );
    },
  },

  "C17-U02/2": {
    title: "A 和 a 各占一半，杂合子就一定占一半吗？",
    axes: [range("观察到的 Aa", 0, 40, 2, 8, "个")],
    show([het]) {
      const homo = (40 - het) / 2;
      return see(
        dots(
          "假设有 40 个二倍体，AA 和 aa 一样多",
          ["AA", "Aa", "aa"],
          [
            ["观察", [homo, het, homo]],
            ["随机预期", [10, 20, 10]],
          ],
        ),
        het === 20
          ? "三种基因型的观察数恰好符合预期。"
          : `杂合子比平衡预期${het > 20 ? "多" : "少"} ${Math.abs(het - 20)} 个。`,
        `A 有 2 × ${homo} ＋ ${het} ＝ 40 份，占全部 80 份的一半。随机结合预期有 20 个 Aa。仅凭一次比较无法确定交配方式。`,
      );
    },
  },

  "C17-U03/1": {
    title: "女儿的 X 上有一半带 a，女儿中 aa 一定占四分之一吗？",
    axes: [range("母方 X 上 a 的频率", 0, 50, 10, 20, "%")],
    show([mother]) {
      const father = 100 - mother;
      const aa = (mother * father) / 100;
      return see(
        bars(
          "假设随机交配，双亲的 X 频率均值固定为 50%",
          "%",
          [
            ["母方 a", mother],
            ["父方 a", father],
            ["女儿 aa", aa],
            ["均值平方", 25],
          ],
          [2],
        ),
        `女儿中 aa 占 ${mother}% × ${father}% ＝ ${aa}%。`,
        "假设该位点只在 X 上且传递无偏。女儿两条 X 各来自一方，a 的频率取双亲均值，两份都带 a 的概率却要用双亲频率相乘。只有两者相等时才等于均值的平方。",
      );
    },
  },

  "C17-U03/3": {
    title: "两个位点各自符合平衡预期，能把杂合率直接相乘吗？",
    axes: [choose("两处杂合的个体", ["完全错开", "按比例分布", "完全重合"])],
    show([k]) {
      const middle = 4 - 2 * k;
      return see(
        dots(
          "假设有 16 个个体，按第一位点分行，第二位点分色",
          ["BB", "Bb", "bb"],
          [
            ["AA", [k, middle, k]],
            ["Aa", [middle, 4 * k, middle]],
            ["aa", [k, middle, k]],
          ],
        ),
        `两处都杂合的有 ${4 * k} 个，占 ${25 * k}%。两处杂合率相乘得 25%。`,
        "分别看两个位点，三类基因型都各有 4、8、4 个。只有知道两处基因型近似独立，才有依据用乘积估计联合频率。一次吻合也不能证明群体独立。",
      );
    },
  },

  "C17-U04/1": {
    title: "下一代最可能有几份 A，和平均数相同吗？",
    axes: [range("下一代二倍体数", 1, 5, 1, 3, "个"), range("来源 A 频率", 25, 75, 25, 25, "%")],
    show([n, p]) {
      const copies = 2 * n;
      const chance = binomial(copies, p / 100).map((v) => v * 100);
      const mode = chance.indexOf(Math.max(...chance));
      return see(
        plot(
          "假设中性独立抽取，横轴为下一代 A 的份数",
          seq(copies + 1).map((i) => i + " 份"),
          [["概率", chance]],
          mode,
          "%",
        ),
        `最可能有 ${mode} 份 A，概率约为 ${fmt(chance[mode], 2)}%。平均为 ${(copies * p) / 100} 份。`,
        `每次独立抽取 ${copies} 份拷贝组成下一代。重复许多次，A 频率的期望仍是 ${p}%。一次只能得到整数份，点与点间的连线只帮助看分布。`,
      );
    },
  },

  "C17-U05/1": {
    title: "aa 没有繁殖贡献，哪些 a 还能传下去？",
    axes: [range("选择前 a 的频率", 0, 100, 20, 20, "%")],
    show([q]) {
      const k = q / 20,
        fromHet = 2 * k * (5 - k),
        fromHom = 2 * k * k;
      const A = 50 - fromHet - fromHom;
      const next = nextFrequency(q / 100, [1, 1, 0]);
      return see(
        dots(
          "假设 25 个合子恰合随机结合比例，每点一份拷贝",
          ["A", "Aa 中的 a", "aa 中的 a", "不计入"],
          [
            ["选择前", [A, fromHet, fromHom, 0]],
            ["按贡献", [A, fromHet, 0, fromHom]],
          ],
        ),
        next
          ? `计入的 ${50 - fromHom} 份中有 ${fromHet} 份 a，下一代配子中 a 约占 ${fmt(next.q * 100, 2)}%。`
          : "所有合子都是 aa，总贡献为零，下一代频率无定义。",
        "假设 AA、Aa、aa 相对适合度依次为 1、1、0，正常分离且无其他作用。只排除 aa 的两份拷贝。a 越稀少，它的拷贝中由杂合子携带的比例就越高。",
      );
    },
  },

  "C17-U05/2": {
    title: "杂合子占优时，a 的频率在哪一点停止升降？",
    axes: [choose("AA 和 aa 各比杂合子少几分", ["10 和 30", "20 和 20", "30 和 10"])],
    show([i]) {
      const s = (i + 1) * 10,
        t = 40 - s;
      const q = seq(19).map((j) => (j + 1) * 5);
      const balance = (100 * s) / (s + t);
      return see(
        plot(
          "假设杂合子为 100 分，横轴为 a 频率",
          q.map((v) => v + "%"),
          [
            ["A 平均损失", q.map((v) => (s * (100 - v)) / 100)],
            ["a 平均损失", q.map((v) => (t * v) / 100)],
          ],
          q.indexOf(balance),
          "分",
        ),
        `a 占 ${balance}% 时，两种拷贝平均各损失 ${(t * balance) / 100} 分。`,
        "假设大群体随机结合，只有选择起作用。每份拷贝只在遇到同类时损失分数。交点左侧 a 平均损失较小，频率上升。右侧相反。",
      );
    },
  },

  "C17-U06/1": {
    title: "家谱上的四位祖辈，都传下了同一处的拷贝吗？",
    axes: [choose("同一男性的传递路径", ["常染色体甲段", "常染色体乙段", "线粒体", "Y 非重组区"])],
    show([route]) {
      const names = ["本人", "母亲", "父亲", "外祖母", "外祖父", "祖母", "祖父"];
      const sources = [[3, 5], [4, 6], [3], [6]][route];
      const via = sources.map((j) => Math.floor((j - 1) / 2));
      const nodes = names.map((name, i): Limb => {
        const traced = !i || via.includes(i) || sources.includes(i);
        return [name, Math.floor((i - 1) / 2), traced ? 1 : 5, traced];
      });
      return see(
        lineage("假设祖先无重复，从本人向上追两代", nodes),
        `这份家谱中，所追踪的拷贝来自${sources.map((i) => names[i]).join("和")}。`,
        route < 2
          ? "只追常染色体这一小段的两份拷贝，父母各传一份。因重组，换一段就可能追到另两位祖辈。未标出的祖辈仍在家谱中。"
          : route === 2
            ? "按通常的母系传递追踪线粒体，从母亲追到外祖母。这条路径不能代表常染色体的全部来源。"
            : "Y 染色体非重组区沿父子相传，从父亲追到祖父。这条路径不能代表家谱中的所有祖先。",
      );
    },
  },

  "C17-U07/2": {
    title: "可育成体一样少，屏障都在合子形成之后吗？",
    axes: [
      choose("只在一关受阻", ["配子不合", "杂种不活", "成体不育"]),
      range("受阻的交配记录", 5, 20, 5, 15, "次"),
    ],
    show([step, lost]) {
      const passed = 20 - lost;
      return see(
        dots(
          "假设有 20 次交配，每次至多形成一个合子",
          ["通过", "本关受阻", "此前受阻"],
          ["形成合子", "发育成年", "成体可育"].map((label, i) => [
            label,
            [i < step ? 20 : passed, i === step ? lost : 0, i > step ? lost : 0],
          ]),
        ),
        `有 ${passed} 次得到可育成体，受阻发生在合子形成${step === 0 ? "前" : "后"}。`,
        [
          "已经交配却没有受精，配子不相容仍属合子前屏障。",
          "受精成功后杂种没能发育成年，属于合子后屏障。",
          "杂种已经成年却不能继续繁殖，属于合子后屏障。",
        ][step] + "只看最后的数量分不清受阻环节。",
      );
    },
  },

  "C17-U08/2": {
    title: "四段中有一段来自外支，按长度也占四分之一吗？",
    axes: [
      choose("判为外来来源的片段", ["甲", "乙", "丙", "丁"], 1),
      choose("从左到右各段长度", ["各长 5", "2、4、6、8", "8、6、4、2"], 1),
    ],
    show([foreign, layout]) {
      const equal = [5, 5, 5, 5],
        spans = [equal, [2, 4, 6, 8], [8, 6, 4, 2]][layout];
      const pieces = (widths: number[]) =>
        widths.map((w, i): Piece => [["甲", "乙", "丙", "丁"][i], w, i === foreign ? 2 : 1, i === foreign]);
      return see(
        ribbon("假想来源图，圈出判为外来的片段", [
          ["按段数", pieces(equal)],
          ["按长度", pieces(spans)],
        ]),
        `外来段占段数的 25%，占总长度的 ${spans[foreign] * 5}%。`,
        `四段互不重叠，刚好覆盖全部 20 个长度单位。外来段长 ${spans[foreign]}，要除以总长。这个比例描述推断的来源份额，不能当成两支的相似度。`,
      );
    },
  },
};
