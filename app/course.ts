import { figureTitle, inlineModels } from "../labs/reading-index.ts";
import { topicsIn, studyByKey, studyTarget } from "./explorations.ts";
import { hasDrill, choicesFor, drillTarget } from "./drills.ts";
import rawReadings from "../course/readings.json";
import sources from "../planning/sources.json";
import project from "../project.json";
import pkg from "../package.json";

export const books = rawReadings.books;
export const guide = rawReadings.guide;
export type BookKey = keyof typeof books;
export const readings: Record<string, (typeof rawReadings.units)["C01-U01"]> = rawReadings.units;
export type Block = { title: string; pages: number[]; body: string; formula?: string[]; symbols?: string };
export type Worked = { question: string; steps: string[]; answer: string; source?: number[] };
export type Question =
  | { kind: "choice"; prompt: string; options: string[]; correct: number; feedback: string[] }
  | { kind: "number"; prompt: string; answer: number; tolerance: number; unit: string; explanation: string };
export type Term = [string, string, string];
export type Challenge = {
  title: string;
  task: string;
  groups: [string, string][];
  items: [string, number, string][];
};
export type Lesson = {
  title: string;
  start: number;
  end: number;
  goal: string;
  intro: string;
  terms: Term[];
  blocks: Block[];
  worked: Worked;
  trap: string;
  takeaway: string;
  questions: Question[];
  explore: Challenge;
};
export type Unit = Lesson & { id: string; ordinal: number; chapter: number };
export type Page = {
  id: string;
  n: number;
  unitId: string;
  focus: string;
  hidden: boolean;
  image: boolean;
  block?: number;
};
export type Chapter = (typeof sources)[number] & {
  title: string;
  chapter: number;
  units: Unit[];
  pages: Page[];
};
declare const __ATLAS__: Record<string, Lesson[]>;
declare const __PAGES__: { pages: Record<string, [number, number]>; size: number; digest: string };
declare const __REVISION__: string;
export const packInfo = __PAGES__,
  revision = __REVISION__,
  release = project.name + " v" + pkg.version,
  shortName = project.short,
  subject = project.subject;
const atlas = __ATLAS__;
export const pageId = (id: string, n: number) => id.split("-")[0] + "-P" + String(n).padStart(3, "0");
export const chapters: Chapter[] = sources
  .filter((s) => atlas[s.id])
  .map((s) => {
    const chapter = Number(s.id.slice(1));
    const units = atlas[s.id].map((u, i) => ({
      ...u,
      id: s.id + "-U" + String(i + 1).padStart(2, "0"),
      ordinal: i + 1,
      chapter,
    }));
    const pages = units.flatMap((u) =>
      Array.from({ length: u.end - u.start + 1 }, (_, i) => {
        const n = u.start + i,
          id = pageId(s.id, n);
        const j = u.blocks.findIndex((b) => b.pages.includes(n));
        return {
          id,
          n,
          unitId: u.id,
          focus: u.blocks[j]?.title ?? (n === 1 ? "章首页" : u.title),
          hidden: s.hidden.includes(n),
          image: Object.hasOwn(packInfo.pages, id),
          block: j >= 0 ? j : undefined,
        };
      }),
    );
    return { ...s, chapter, title: project.chapters[chapter - 1], units, pages };
  });
export const units = chapters.flatMap((c) => c.units);
export const pages = new Map(chapters.flatMap((c) => c.pages.map((p) => [p.id, p] as const)));
export const mapUnit = new Map(units.map((u) => [u.id, u]));
export const totalQuestions = units.reduce((n, u) => n + u.questions.length, 0);
export const totalTerms = units.reduce((n, u) => n + u.terms.length, 0);
export const getUnit = (id: string) => mapUnit.get(id) ?? units[0];
export const lessonFor = getUnit;
export const chapterOf = (id: string) => chapters.find((c) => c.id === id.split("-")[0])!;
export const indexOf = (id: string) => getUnit(id).ordinal;
export const numOf = (id: string) => getUnit(id).chapter + "." + indexOf(id);
export const labelOf = (id: string) => numOf(id) + " " + getUnit(id).title;
export const ordinal = (c: Chapter) => c.id.slice(1);
export const pagesOf = (u: Unit) => chapterOf(u.id).pages.slice(u.start - 1, u.end);
export const firstPlate = (u: Unit) =>
  pagesOf(u).find((p) => p.image && p.block != null)?.id ??
  pagesOf(u).find((p) => p.image)?.id ??
  pageId(u.id, u.start);
export const sourceRange = (a: number, b: number) => String(a) + (a === b ? "" : "–" + b);
export function pageRange(ns: number[]) {
  const a = [...new Set(ns)].sort((x, y) => x - y),
    parts: string[] = [];
  for (let i = 0; i < a.length; i++) {
    let j = i;
    while (a[j + 1] === a[j] + 1) j++;
    parts.push(sourceRange(a[i], a[j]));
    i = j;
  }
  return parts.join("、");
}
export const keyFor = (id: string, n: number) => id + "/q" + n;
export const lessonTabs = ["互动演示", "知识讲解", "例题推演", "随堂练习"] as const;
export type Tab = (typeof lessonTabs)[number];
export type Target = {
  id: string;
  tab?: Tab;
  quiz?: number;
  drill?: boolean;
  variation?: number | string;
  topic?: string;
  figure?: number;
  block?: number;
  term?: number;
  summary?: boolean;
  page?: string;
  reading?: boolean;
};
export const home: Target = { id: units[0].id, tab: lessonTabs[0] };
export function locationFor(h: string): Target | null {
  const [id, mode, key, variant, ...tail] = h.replace(/^#\/?/, "").split("/");
  const u = mapUnit.get(id);
  if (!u) return null;
  const tab = lessonTabs[Number(mode)] ?? lessonTabs[0];
  const t: Target = { id, tab };
  if (
    (tab === "互动演示" || tab === "例题推演") &&
    key?.startsWith("x-") &&
    variant === undefined &&
    studyByKey.has(id + "/" + key)
  ) {
    return studyTarget(id + "/" + key, tab === "例题推演");
  }
  if (tab === "例题推演" && key === "drill" && tail.length === 0) {
    const code = variant == null ? id : id + "/" + variant;
    if (hasDrill(code)) return drillTarget(code);
  }
  if (tab === "知识讲解" && key) {
    if (key === "summary") t.summary = true;
    if (/^fig\d+$/.test(key) && variant == null) {
      const n = Number(key.slice(3));
      if (u.blocks[n] && figureTitle(id, n)) t.figure = n;
    }
    if (/^term[0-9]+$/.test(key) && u.terms[Number(key.slice(4))]) t.term = Number(key.slice(4));
  }
  if (key !== undefined && /^\d+$/.test(key)) {
    const n = Number(key);
    if (tab === "随堂练习" && u.questions[n]) t.quiz = n;
    if (tab === "知识讲解" && u.blocks[n]) t.block = n;
  }
  return t;
}
export function address(t: Target) {
  const key = t.topic
    ? t.topic.split("/")[1]
    : t.tab === "例题推演" && t.drill
      ? t.variation == null
        ? "drill"
        : typeof t.variation === "string"
          ? "drill/" + t.variation
          : "drill/q" + t.variation
      : t.tab === "随堂练习"
        ? t.quiz
        : t.tab === "知识讲解"
          ? t.summary
            ? "summary"
            : t.term != null
              ? "term" + t.term
              : t.figure != null
                ? "fig" + t.figure
                : t.block
          : undefined;
  return "#/" + t.id + "/" + lessonTabs.indexOf(t.tab ?? lessonTabs[0]) + (key == null ? "" : "/" + key);
}
export type Hit = { title: string; desc: string; target: Target; type: string; score: number };
const norm = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[“”「」\s·、。()（）–—−:∶-]/g, "");
const aliases: Record<string, string> = {
  hw: "平衡预期",
  hwe: "平衡预期",
  hardyweinberg: "平衡预期",
  hardyweinbergequilibrium: "平衡预期",
  哈迪温伯格定律: "平衡预期",
  哈代温伯格平衡: "平衡预期",
  哈迪温伯格平衡: "平衡预期",
  哈温平衡: "平衡预期",
  哈温定律: "平衡预期",
  哈代温伯格: "平衡预期",
  哈迪温伯格: "平衡预期",
  哈代温伯格定律: "平衡预期",
  mendel: "孟德尔",
  孟德尔定律: "分离定律",
  旁氏方格: "分离定律",
  庞氏方格: "分离定律",
  潘尼特方格: "分离定律",
  棋盘法: "分离定律",
  punnettsquare: "分离定律",
  punnett: "分离定律",
  卡方: "χ2",
  chi2: "χ2",
  x2: "χ2",
  表现型: "表型",
  显隐性: "显性",
  双因子: "自由组合",
  互补试验: "互补",
  重组频率: "重组率",
  母体效应: "母源效应",
  性连锁: "伴性",
  遗传力: "遗传率",
  外显度: "外显率",
  图距: "作图",
  减数分裂: "分裂",
  组蛋白密码: "组蛋白",
  crossingover: "交换",
  顺向遗传学: "正向遗传学",
  逆向遗传学: "反向遗传学",
  互补实验: "互补测验",
  一基因多效: "一因多效",
  pedigreeanalysis: "家系分析",
  linkageanalysis: "家系连锁分析",
  cysticfibrosis: "囊性纤维化",
  lod: "优势对数",
  ld: "连锁不平衡",
  gwas: "全基因组关联研究",
  病例对照分析: "病例对照研究",
  队列分析: "队列研究",
  优势比: "比值比",
  or: "比值比",
  relativerisk: "风险比",
  riskratio: "风险比",
  rr: "风险比",
  riskdifference: "风险差",
  rd: "风险差",
  aso: "反义寡核苷酸",
  nusinersen: "诺西那生",
  spinraza: "诺西那生",
};
type Entry = Omit<Hit, "score"> & { keywords: string; name: string; bonus: number };
let index: Entry[] | undefined;
function makeIndex() {
  const rows: Entry[] = [];
  function put(title: string, desc: string, target: Target, type: string, value: string, bonus = 0) {
    rows.push({ title, desc, target, type, keywords: norm(value), name: norm(title), bonus });
  }
  for (const u of units) {
    const id = u.id,
      c = chapterOf(id),
      name = labelOf(id);
    const base = "第" + c.chapter + "章 " + c.title;
    put(name, base, { id }, "单元", id + " " + base + " " + u.goal + " " + u.intro + " " + u.explore.title, 20);
    u.terms.forEach(([cn, en, d], term) =>
      put(cn + " · " + en, name, { id, tab: "知识讲解", term }, "术语", d, 11),
    );
    u.blocks.forEach((b, i) =>
      put(
        b.title,
        name,
        { id, tab: "知识讲解", block: i },
        "讲解",
        b.body + " " + (b.symbols ?? "") + " " + (b.formula ?? []).join(" "),
      ),
    );
    u.blocks.forEach((b, figure) => {
      const title = figureTitle(id, figure);
      if (!title) return;
      const controls =
        inlineModels
          .get(id + "/" + figure)
          ?.axes.flatMap((a) => ("labels" in a ? [a.label, ...a.labels] : [a.label])) ?? [];
      put(
        title,
        name + " · " + b.title,
        { id, tab: "知识讲解", figure },
        "图解",
        ["知识讲解 互动图解 插图", name, b.title, ...controls].join(" "),
        7,
      );
    });
    put(
      "例 " + numOf(id) + "　" + u.title,
      u.worked.question,
      { id, tab: "例题推演" },
      "例题",
      u.worked.question + " " + u.worked.steps.join(" "),
      4,
    );
    put(u.takeaway, name, { id, tab: "知识讲解", summary: true }, "要点", u.trap);
    u.questions.forEach((q, i) =>
      put(
        q.prompt,
        name + " · 第 " + (i + 1) + " 题",
        { id, tab: "随堂练习", quiz: i },
        "练习",
        q.kind === "choice" ? q.options.join(" ") : q.unit,
      ),
    );
    for (const s of topicsIn(id)) {
      const pages = Object.entries(s.refs)
        .map(([k, nn]) =>
          nn
            .map(
              (n) =>
                (k === "slides" ? "课件" : k === "zh" ? "中文PDF" : k === "en" ? "英文PDF" : "引导PDF") + n,
            )
            .join(" "),
        )
        .join(" ");
      put(
        s.title,
        name + " · " + (s.kind === "numeric" ? "计算" : "辨析") + " · " + s.task,
        studyTarget(s.key),
        "探究",
        base +
          " " +
          name +
          " " +
          s.intro +
          " " +
          s.boundary +
          " " +
          s.task +
          " " +
          pages +
          " " +
          (s.formula ?? "") +
          " " +
          (s.kind === "numeric" ? s.metric : "") +
          " " +
          s.axes.map((a) => a.label).join(" "),
        8,
      );
    }
    for (const option of choicesFor(id)) {
      const quiz = option.quiz;
      put(
        option.title,
        name +
          (option.topic
            ? " · 探究配套"
            : option.worked
              ? " · 原例同法"
              : option.key.endsWith("/extension")
                ? " · 进阶练习"
                : " · 换数练习") +
          (quiz == null ? "" : " · 对应随堂第 " + (quiz + 1) + " 题"),
        drillTarget(option.key),
        "变式",
        "换一题 计算题 变式 换数练习 " +
          (option.topic ? "探究配套 " : option.worked ? "原例同法 " : "") +
          (option.key.endsWith("/extension") ? "进阶练习 " : "") +
          name +
          (quiz == null ? "" : " " + u.questions[quiz].prompt),
      );
    }
    const r = readings[id];
    if (r) {
      const g = guide[r.guide - 1];
      put(
        name,
        "中文 PDF " + r.zh.pdf + " · 英文 PDF " + r.en.pdf + " · 学习引导 PDF " + g.pdf,
        { id, reading: true },
        "课本",
        [
          r.zh.title,
          r.en.title,
          g.title,
          "中文" + r.zh.page,
          "英文" + r.en.page,
          "引导" + g.page,
          "中文PDF" + r.zh.pdf,
          "英文PDF" + r.en.pdf,
          "引导PDF" + g.pdf,
          r.zh.question,
          r.en.question,
        ].join(" "),
      );
    }
    for (const p of pagesOf(u))
      put(
        p.id,
        name + " · " + c.format + " 第 " + p.n + " 页",
        { id, page: p.id },
        "原页",
        "第" + c.chapter + "章第" + p.n + "页 第" + c.chapter + "章" + p.n + "页 " + c.format + p.n,
        0,
      );
  }
  return rows;
}
export const searchModes = [
  "全部",
  "互动图解",
  "公式速查",
  "找练习",
  "换数练习",
  "专题探究",
  "查课本",
] as const;
export type SearchMode = (typeof searchModes)[number];
export function search(q: string, mode: SearchMode = "全部", chapter = ""): Hit[] {
  const t = norm(q);
  if (!t && mode === "全部") return [];
  const pageQuery = t.match(/^(中文|英文|引导)(pdf)?(?:第)?(\d+)(?:页)?$/);
  const queries = [t, ...(Object.hasOwn(aliases, t) ? [norm(aliases[t])] : [])];
  const results: Hit[] = [];
  for (const r of (index ??= makeIndex())) {
    const target = r.target;
    if (chapter && !target.id.startsWith(chapter + "-")) continue;
    if (pageQuery && (mode === "查课本" || mode === "全部")) {
      if (!target.reading) continue;
      const refs = readings[target.id];
      const book =
        pageQuery[1] === "中文" ? refs.zh : pageQuery[1] === "英文" ? refs.en : guide[refs.guide - 1];
      if ((pageQuery[2] ? book.pdf : book.page) === Number(pageQuery[3])) results.push({ ...r, score: 160 });
      continue;
    }
    if (
      mode === "公式速查" &&
      !(target.block != null && getUnit(target.id).blocks[target.block].formula?.length) &&
      !(target.topic && studyByKey.get(target.topic)?.formula)
    )
      continue;
    if (mode === "互动图解" && r.type !== "图解") continue;
    if (mode === "专题探究" && r.type !== "探究") continue;
    if (mode === "找练习" && r.type !== "练习") continue;
    if (mode === "换数练习" && r.type !== "变式") continue;
    if (mode === "查课本" && r.type !== "课本") continue;
    // A blank query browses the chosen collection in chapter and lesson order.
    if (!t) {
      results.push({ ...r, score: 1 });
      continue;
    }
    // For an exact lesson number, keep the reading order of that lesson's
    // formulas. Keyword matches elsewhere still use relevance ranking.
    if (mode === "公式速查" && t === numOf(target.id)) {
      results.push({ ...r, score: 200 });
      continue;
    }
    let level = 0;
    for (const key of queries) {
      const exact =
        r.name === key ||
        (r.type === "单元" && norm(getUnit(r.target.id).title) === key) ||
        (r.type === "术语" && r.title.split(" · ").some((v) => norm(v) === key));
      const direct = key === t;
      const chapterScore =
        mode !== "全部" ? (key === numOf(target.id) ? 120 : norm(r.desc).includes(key) ? 66 : 0) : 0;
      const base = Math.max(
        chapterScore,
        exact
          ? 160
          : r.name.startsWith(key)
            ? 110
            : r.name.includes(key)
              ? 80
              : r.keywords.includes(key)
                ? 38
                : 0,
      );
      if (base) level = Math.max(level, base - (direct ? 0 : 4));
    }
    if (level) results.push({ ...r, score: level + r.bonus });
  }
  return results.sort((a, b) => b.score - a.score);
}
