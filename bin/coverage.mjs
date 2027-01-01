import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { getContent, project, sources } from "./content.mjs";
import { pid, uid } from "./map.mjs";
import { investigations, topicsIn, quantitative } from "../app/explorations.ts";
import { axisCount, defaults } from "../app/explore-kit.ts";
import { annotations, readingNotes } from "../app/source-notes.ts";
import { practiceAfterFigure, practiceByFigure } from "../app/figure-practice.ts";
import { pauses } from "../app/pauses.ts";
import { illustratedBlocks, figureTitle, inlineModels, inlineTitles } from "../labs/reading-index.ts";
import { buildDrill, choicesFor, drillKeys, legacyDrillKeys } from "../app/drills.ts";

// The chapter focus is editorial. Counts, question names, reader locations and
// lookup keys below always come from the same registry as the offline book.
const focus = {
  C01: "从性状和研究史转到证据。先看两条反应规范，再问同一外观能否确定基因型。比较覆盖率与准确率时分别圈出分母。第 48 页香豌豆记录可接到第 5 章，不能把两个稀少表型之和直接当成重组率。",
  C02: "把经典分离比扩展到连续自交、抽样把握、停止规则与条件概率。小样本比较精确尾概率，大样本再核对拟合检验的自由度。系谱推断分清能排除和能证明的模式。",
  C03: "在原有表型合并表上反推隐藏的基因型。比较复等位关系、致死和外显差异，沿 F₂ 家系追到 F₃。保留可能产生同一外观的多种解释。",
  C04: "从染色体与 DNA 数量变化转到配对和亲本来源。更换长度、着丝粒位置与分裂时期，比较双受精的三份组织、性指数、正反交与剂量补偿。双受精一题按课本补充。",
  C05: "从两点、三点测交扩展到亲本相、四分体与有序子囊、缺类和相邻区间的逆推。三对重组数可反算双交换。先判断模型能否使用，再按 Haldane 公式来回换算。第 98 页用四格原数重算。",
  C06: "让核型和结构变异的判读能反向检验。根据带纹、缺失类与可见组合分辨倒位、重复、假连锁，比较多倍体剂量、三体分离和不分离的来源。",
  C07: "只用虚构记录和历史图表，分清边际数、共现数和条件分母。拼接局部次序，比对环上切换次数与首次出现的时间范围。保留不能唯一定位的情况。",
  C08: "从物质证据转到信号守恒、碱基计数和结构约束。读曲线时先定上下平台，再找中点。用质量、长度和压缩倍数说明量纲与参照层次。",
  C09: "分辨本轮和累计新增量，比较两处起点的覆盖范围。借示意带读信息的方向、加工前后边界、密码容量、残基质量与肽键数。只按题面给定的纸面记录推理。",
  C10: "沿家系、互补表和八分体记录，区分表型恢复、遗传改变、基因转换与侧翼交换。重排缺少一格的证据，检验顺序或分组是否唯一。",
  C11: "由调控开关转到多份拷贝、时序和分母。看两条谱系间高状态比例的差距怎样逐代缩小。分开比较标记的比例与总量、RNA 的质量与分子数。",
  C12: "从两类转座路径转到记录判读。区分方向、拷贝数与可见斑纹，比较一次改变的多重影响。没有观察到重组时，保留紧密连锁的解释。",
  C13: "用抽象纸带、频数和集合交叠辨析分段表的边界、覆盖范围与接触记录。把两次随机同型和符合指定型别分开计算。平均深度不能确定哪些位置都被看见。",
  C14: "由分布与遗传率扩展到方差估计、标准误、配对相关、杂种优势、选择响应、阈值和列联表。引导书第 7 题可换两种环境对照。第 23 页角长沿用英寸，第 48 页比较等位拷贝数与权重。",
  C15: "结合正反交、核与胞质来源、核基因型、分配波动和组织阈值，比较母源效应与核外遗传。沿两窝记录反推旋向，区分新信号首次出现与存量占优。",
  C16: "由发育分期转到命运证据、表达边界、体节和花轮身份。改变可见范围或邻接关系，辨认缺少的信息。分层与外包分开判读。",
  C17: "从平衡预期扩展到三等位基因、估计频率和指定频率下的检验、群体分层、近交与 X 同祖路径。逐代分清合子构成与计入者频率，再读漂变、分子钟和隔离证据。",
  C18: "按课件五节区分正反向问题、基因与表型证据、家系共分离、群体关联和治疗研究。第 22 页对照同一批成员。第 26 页分开判断取样和时间方向。第 30 页按图例计数复算百分比，保留标注差异。治疗案例只讨论证据层次。",
};
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const number = (n) => n.toLocaleString("en-US");
const file = "planning/coverage.md";
const cell = (value) => String(value).replaceAll("|", "&#124;").replaceAll("\n", " ");
const row = (values) => "| " + values.map(cell).join(" | ") + " |";
const guideSteps = (key) => buildDrill(key, 0).guide.length;
const countBy = (items, prefix) => items.filter((k) => k.startsWith(prefix));
const bookNames = { slides: "课", zh: "中", en: "英", guide: "导" };
function reference(t, ch) {
  return Object.entries(bookNames)
    .filter(([k]) => t.refs[k]?.length)
    .map(
      ([k, label]) =>
        label +
        " " +
        t.refs[k]
          .map(
            (p) =>
              String(p) + ((k === "slides" ? annotations[pid(ch, p)] : readingNotes[k + ":" + p]) ? "※" : ""),
          )
          .join("、"),
    )
    .join(" · ");
}
export function report() {
  const units = getContent();
  const rows = [];
  const content = [];
  const all = new Set(),
    text = new Set(),
    used = new Set();
  const lengths = drillKeys.map(guideSteps);
  const totals = [];
  let onlyBooks = 0,
    extraGuides = 0,
    shownFormulas = 0,
    nextSteps = 0,
    sourceSteps = 0,
    extraSteps = 0;
  for (const [i, chapter] of sources.entries()) {
    const { id, count } = chapter;
    assert.ok(focus[id]);
    const lessons = units[id];
    const topics = investigations.filter((t) => t.key.startsWith(id + "-"));
    const numeric = topics.filter((t) => t.kind === "numeric");
    const label = i + 1 + " " + project.chapters[i];
    const variants = countBy(drillKeys, id + "-");
    const base = countBy(legacyDrillKeys, id + "-");
    const slides = new Set();
    const direct = new Set();
    const drawings = countBy([...inlineTitles.keys()], id + "-");
    const middle = countBy([...pauses.keys()], id + "-");
    content.push(
      '<a id="' + id + '"></a>',
      "",
      "## " + label,
      "",
      focus[id],
      "",
      row(["小节", "知识讲解中的互动图解与课件页", "原例自查", "换数题型"]),
      row(["---", "---", "---", "---:"]),
    );
    for (const [j, u] of lessons.entries()) {
      const key = uid(id, j);
      const slots = illustratedBlocks(key);
      const pause = pauses.get(key);
      assert.ok(pause && slots.length, key);
      const entries = slots.map((n) => {
        if (id !== "C18" && u.blocks[n].formula?.length) shownFormulas++;
        const links = practiceAfterFigure(key, n);
        const count = sum(links, (x) => Number(!!x.example) + Number(!!x.practice));
        nextSteps += count;
        return (
          figureTitle(key, n) + "（课 " + u.blocks[n].pages.join("、") + (count ? " · 练 " + count : "") + "）"
        );
      });
      content.push(
        row([
          i + 1 + "." + (j + 1) + " " + u.title,
          entries.join("<br>"),
          "读完第 " + pause.after + " 步，" + pause.point.ask,
          choicesFor(key).length,
        ]),
      );
    }
    content.push(
      "",
      row(["小节", "专题探究", "类型", "推演步数", "对照页"]),
      row(["---", "---", "---", "---:", "---"]),
    );
    for (const [j, u] of lessons.entries()) {
      const key = uid(id, j);
      sourceSteps += u.worked.steps.length;
      for (const b of u.blocks) for (const n of b.pages) direct.add(pid(id, n));
      const group = topicsIn(key);
      assert.ok(group.length, "缺少专题 " + key);
      for (const [m, t] of group.entries()) {
        const q = t.solve(defaults(t));
        const drill = t.kind === "numeric";
        extraSteps += q.steps.length;
        if (drill) extraGuides += q.guide.length;
        if (!t.refs.slides?.length) onlyBooks++;
        for (const n of t.refs.slides ?? []) slides.add(pid(id, n));
        content.push(
          row([
            m ? "" : i + 1 + "." + (j + 1) + " " + u.title,
            t.title,
            drill ? "换数" : "辨析",
            q.steps.length,
            reference(t, id),
          ]),
        );
      }
    }
    for (const p of direct) {
      text.add(p);
      all.add(p);
    }
    for (const p of slides) {
      used.add(p);
      all.add(p);
    }
    const union = new Set([...direct, ...slides]).size;
    const figures = [
      count,
      lessons.length,
      topics.length,
      numeric.length,
      topics.length - numeric.length,
      base.length,
      variants.length,
      sum(variants, guideSteps),
      union,
      drawings.length,
      middle.length,
    ];
    figures.forEach((v, j) => (totals[j] = (totals[j] ?? 0) + v));
    assert.equal(base.length + numeric.length, variants.length);
    rows.push(row(["[" + label + "](#" + id + ")", ...figures]));
    const notes = Object.keys(annotations)
      .filter((k) => k.startsWith(id + "-"))
      .map((k) => Number(k.slice(-3)))
      .sort((a, b) => a - b);
    content.push(
      "",
      "讲解直接关联 " +
        direct.size +
        " 页，本章探究涉及 " +
        slides.size +
        " 页，合并去重后 " +
        union +
        " 页。" +
        (notes.length ? "课件第 " + notes.join("、") + " 页可查看对照提示。" : ""),
      "",
    );
  }
  assert.equal(totals[2], investigations.length);
  assert.equal(totals[3], quantitative.length);
  assert.equal(totals[6], drillKeys.length);
  assert.equal(totals[9], inlineTitles.size);
  assert.equal(totals[10], pauses.size);
  assert.equal(totals[10], totals[1]);
  assert.equal(totals[7], extraGuides + sum(legacyDrillKeys, guideSteps));
  assert.ok(lengths.every((n) => n === 1 || n === 2));
  const conditions = sum(investigations, (t) => t.axes.reduce((n, a) => n * axisCount(a), 1));
  return [
    "# 遗传学逐章核对表",
    "",
    "进入「专题探究」选章，或直接搜索下表中的标题。每项都能改变条件，并按当前条件逐步推演。标为「换数」的项目还能生成独立练习，标为「辨析」的项目要求先判断再核对理由。",
    "",
    "## 核对范围",
    "",
    "按 " +
      sources.length +
      " 份课件的物理顺序核对 " +
      number(totals[0]) +
      " 页，再对照《遗传学》第 4 版、Principles of Genetics 第 7 版和《现代遗传学学习引导》的相关章节、例题和章末题。三种书合计 1,464 个 PDF 页，重复文件只计一次。扫描件用文字识别辅助定位，关键表格和疑点回看原页。英文第 6 版文件只有网页占位内容，未用于本表。",
    "",
    "前 17 章初查时记下 196 条候选缺口。第 18 章按后续新增的 38 页课件与课本相关节次另行核对。复查时合并同法题、保留已有入口，另把可独立推演的正向与逆向问题拆开，并补入跨章问题。此表列出已落实的专题及其依据，不按原书题号逐题抄录。历史导入、重复算式和无法还原的数据留作阅读，实验操作与个人诊断不作练习。",
    "",
    "在「知识讲解」点「本节图解」，也可在课程搜索里选择「互动图解」。前 17 章共 " +
      inlineModels.size +
      " 幅，控件可组成 " +
      number(sum([...inlineModels.values()], (s) => s.axes.reduce((n, a) => n * axisCount(a), 1))) +
      " 组条件。加上第 18 章的专图，全书有 " +
      inlineTitles.size +
      " 幅。前 17 章的 " +
      shownFormulas +
      " 组正文公式都配有图解。全书有 " +
      Object.keys(practiceByFigure).length +
      " 幅可点「接着练」，共 " +
      nextSteps +
      " 条跳转路径。图题后的「练」表示该图能打开的推演和换数入口数，同一道题可从多幅图进入。",
    "",
    "每节原例都有一道可跳过的自查题，共 " +
      [...pauses.values()].filter((x) => x.point.kind === "number").length +
      " 处试算、" +
      [...pauses.values()].filter((x) => x.point.kind === "choice").length +
      " 处判断。换数题型数按小节去重统计。",
    "",
    "全书 " +
      totals[1] +
      " 道单元例题共 " +
      sourceSteps +
      " 步，另有 " +
      totals[2] +
      " 道专题例题共 " +
      extraSteps +
      " 步。两类合计 " +
      (totals[1] + totals[2]) +
      " 道。专题有 " +
      number(conditions) +
      " 组可选条件，同一题改变参数只算一个入口。",
    "",
    "随堂、原例和进阶练习等有 " +
      totals[5] +
      " 个换数入口，计入专题后共 " +
      totals[6] +
      " 个。专题提供中间检查点 " +
      extraGuides +
      " 个，合计 " +
      totals[7] +
      " 个。其中 " +
      lengths.filter((n) => n === 1).length +
      " 个入口有一步，" +
      lengths.filter((n) => n === 2).length +
      " 个有两步。检查点与揭示解法后的推演步骤分开计数。",
    "",
    "## 各章概览",
    "",
    "「常规换数」包括随堂、原例和进阶练习等入口。「探究换数」是专题中可计算的部分。「换数合计」为两者之和。「关联页」按章合并讲解和探究引用的课件页，去掉重复项。",
    "",
    row([
      "章",
      "课件页",
      "小节",
      "专题",
      "探究换数",
      "探究辨析",
      "常规换数",
      "换数合计",
      "检查点",
      "关联页",
      "图解",
      "原例自查",
    ]),
    row(["---", ...totals.map(() => "---:")]),
    ...rows,
    row(["合计", ...totals.map(number)]),
    "",
    "讲解直接关联 " +
      number(text.size) +
      " 页，探究对照 " +
      used.size +
      " 页，合并后 " +
      number(all.size) +
      " 页。其他 " +
      (totals[0] - all.size) +
      " 页保留小节索引。有 " +
      onlyBooks +
      " 项按课本补充，只列书页。",
    "",
    "课、中、英、导分别指本章课件、中文教材、英文教材和学习引导，均从文件第一页起算。※ 表示该页有核对提示，全书共 " +
      Object.keys(annotations).length +
      " 个课件页提示和 " +
      Object.keys(readingNotes).length +
      " 个书页提示。页码用于核对概念或原例，换数后以当前题设为准。详见[资料版本](references.md)和[原讲解页码表](course-map.json)。",
    "",
    ...content,
    "---",
    "",
    "本表由 [bin/coverage.mjs](../bin/coverage.mjs) 生成。修改专题后运行 `npm run coverage`，再用 `npm test` 检查索引与实际内容是否一致。",
    "",
  ].join("\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = report();
  if (process.argv.includes("--check"))
    assert.equal(readFileSync(file, "utf8"), output, "请运行 npm run coverage 更新逐章核对表");
  else writeFileSync(file, output);
  console.log(file + " · " + investigations.length + " 项探究 · " + drillKeys.length + " 个换数入口");
}
