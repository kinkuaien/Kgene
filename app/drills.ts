import { quantitative } from "./explorations.ts";
import { draw } from "./explore-kit.ts";
import { readGuide, usedGuide, type GuideState } from "./guide.ts";
import { inheritExtras } from "./extension-inherit.ts";
import { chromExtras } from "./extension-chrom.ts";
import { evidenceExtras } from "./extension-evidence.ts";
import { genomeExtras } from "./extension-genome.ts";
import { traitsExtras } from "./extension-traits.ts";
import { bridges } from "./bridges.ts";
import { seeded } from "../labs/math.ts";
import { segregation, segregationTitles } from "./drill-segregation.ts";
import { mapping, mappingTitles } from "./drill-mapping.ts";
import { inherit, extensions } from "./variants-inherit.ts";
import { chrom } from "./variants-chrom.ts";
import { evidence } from "./variants-evidence.ts";
import { genome } from "./variants-genome.ts";
import { traits } from "./variants-traits.ts";
import { application } from "./variants-application.ts";
import { evolution } from "./variants-evolution.ts";
import type { Drill, DrillBook } from "./drill-types.ts";
import type { Target } from "./course.ts";
import { grade, parseNum } from "./grading.ts";

export type Choice = { key: string; title: string; quiz?: number; worked?: boolean; topic?: boolean };
const originals: DrillBook = { ...segregation, ...mapping };
const titles = { ...segregationTitles, ...mappingTitles };
const variants = { ...inherit, ...chrom, ...evidence, ...genome, ...traits, ...evolution, ...application };
const generators: DrillBook = {};
const groups = new Map<string, Choice[]>();
const fromQuiz = new Map<string, string>();

// The plain lesson id remains the key of every pre-existing generator. A
// second exercise in that lesson has its own seed, answer and address.
for (const key of Object.keys(originals)) {
  generators[key] = originals[key];
  groups.set(key, [{ key, title: titles[key] }]);
}
for (const source of Object.keys(variants).sort()) {
  const [id, suffix] = source.split("/q");
  const { make, title } = variants[source];
  const list = groups.get(id) ?? [];
  const key = list.length ? source : id;
  generators[key] = make;
  list.push({ key, title, quiz: Number(suffix) });
  groups.set(id, list);
  fromQuiz.set(source, key);
}
// The optional /example exercise is used only when none of the existing
// generators practices the reasoning in this lesson's worked example.
for (const [id, { practice }] of Object.entries(bridges)) {
  if (!practice) continue;
  const list = groups.get(id)!;
  if (typeof practice !== "string") {
    const key = id + "/example";
    generators[key] = practice.make;
    list.push({ key, title: practice.title, worked: true });
  }
}
export const extraVariants = {
  ...extensions,
  ...inheritExtras,
  ...chromExtras,
  ...evidenceExtras,
  ...genomeExtras,
  ...traitsExtras,
};
for (const [id, more] of Object.entries(extraVariants)) {
  const key = id + "/extension";
  generators[key] = more.make;
  groups.get(id)!.push({ key, title: more.title });
}
export const legacyDrillKeys = Object.keys(generators).sort();
for (const topic of quantitative) {
  const id = topic.key.split("/")[0];
  const group = groups.get(id);
  if (!group || generators[topic.key]) throw Error("专题题型与课程不符 " + topic.key);
  generators[topic.key] = (r) => topic.solve(draw(topic, r));
  group.push({ key: topic.key, title: topic.title, topic: true });
}
// Resolve links once the extension and numeric topic choices exist too.
for (const [id, { practice }] of Object.entries(bridges)) {
  if (typeof practice !== "string") continue;
  const found = groups.get(id)?.find((c) => c.key === practice);
  if (!found) throw Error("原例题型与本节不符 " + id + " " + practice);
  found.worked = true;
}
export const drillIds = Array.from(groups.keys()).sort();
export const drillKeys = Object.keys(generators).sort();
export const hasDrill = (key: string) => Object.hasOwn(generators, key);
export const choicesFor = (id: string): readonly Choice[] => groups.get(id) ?? [];
export const workedKey = (id: string) => choicesFor(id).find((c) => c.worked)?.key;
export const keyForVariant = (id: string, quiz: number) => fromQuiz.get(id + "/q" + quiz);
export function drillTarget(key: string): Target {
  const [id, suffix] = key.split("/");
  const t: Target = { id, tab: "例题推演", drill: true };
  if (suffix) t.variation = /^q[0-9]+$/.test(suffix) ? Number(suffix.slice(1)) : suffix;
  return t;
}
export const drillKey = (t: Target) =>
  t.variation === undefined
    ? t.id
    : t.id + (typeof t.variation === "string" ? "/" + t.variation : "/q" + t.variation);
export const titleForDrill = (key: string) =>
  choicesFor(key.split("/")[0]).find((c) => c.key === key)?.title ?? "";
export function lastDrill(id: string, states: Record<string, DrillState>) {
  let key = workedKey(id) ?? id;
  for (const c of choicesFor(id)) if ((states[c.key]?.when ?? -1) > (states[key]?.when ?? -1)) key = c.key;
  return drillTarget(key);
}
export type DrillState = {
  seed: number;
  input: string;
  submitted: boolean;
  revealed: boolean;
  when: number;
  guide?: GuideState;
};
export const buildDrill = (id: string, seed: number) => generators[id](seeded(seed));
export function checkDrill(q: Drill, input: string) {
  return grade(
    {
      kind: "number",
      prompt: q.prompt,
      answer: q.answer,
      unit: q.unit,
      tolerance: q.tolerance,
      explanation: "",
    },
    input,
  );
}
// Tolerances include a small floating-point allowance around half a unit
// of the requested last digit. Keep the unrounded number for grading.
export function answerLabel(q: Drill) {
  if (!q.tolerance) return String(q.answer);
  const digits = Math.max(0, Math.min(10, Math.round(-Math.log10(q.tolerance * 2))));
  return q.answer.toFixed(digits);
}
// Keep the first hint useful without showing the answer. A ratio written
// instead of a percentage is a common recoverable mistake.
export function drillTip(q: Drill, input: string) {
  const v = parseNum(input);
  if (!Number.isFinite(v) || checkDrill(q, input)) return "";
  if (q.unit === "%" && v !== 0 && checkDrill(q, String(v * 100)))
    return "试试把这个比例换成百分数。输入框后面已有百分号，只填百分号前的数。";
  const fits = [
    ...new Set(
      (q.pitfalls ?? [])
        .filter(
          ([value]) =>
            Number.isFinite(value) &&
            !checkDrill(q, String(value)) &&
            Math.abs(v - value) <= Math.max(q.tolerance, 1e-8) + Number.EPSILON * 8 * Math.abs(value),
        )
        .map(([, hint]) => hint),
    ),
  ];
  // Coinciding numeric mistakes cannot be distinguished from the input alone.
  if (fits.length === 1) return fits[0];
  if (q.tolerance === 0 && Number.isInteger(q.answer) && !Number.isInteger(v) && q.prompt.includes("填整数"))
    return "这题要求整数。检查是否还需要把比例换成题目所问的数量。";
  if (q.tolerance > 0 && Math.abs(v - q.answer) <= 2.01 * q.tolerance)
    return "结果已经很接近。试着保留中间计算的精度，最后一步再按题意舍入。";
  return "";
}
// A special draw can make every listed shortcut land on the correct result
// (or inside the same tolerance). Keep it teachable, then vary the numbers.
export function allPitfallsMatch(q: Drill) {
  return !!q.pitfalls?.length && q.pitfalls.every(([x]) => checkDrill(q, String(x)));
}
// This particular classroom approximation is introduced for a population
// fraction of 0.1%–1%. Retain the old generator to reopen saved problems.
export function applicableDraw(id: string, q: Drill) {
  if (id !== keyForVariant("C14-U05", 0)) return true;
  const population = q.guide?.[0];
  return population?.kind === "number" && population.answer >= 0.001 && population.answer <= 0.01;
}
export function newDrill(id: string, when: number, old?: DrillState, random = Math.random): DrillState {
  if (!hasDrill(id)) throw Error("本节暂时没有换数练习。");
  const last = old && buildDrill(id, old.seed);
  let seed = Math.floor(random() * 4294967296) >>> 0;
  // A different seed can yield the very same exercise. Compare the rendered
  // data and avoid repeated prompts even with a deterministic random source.
  if (last || id === keyForVariant("C14-U05", 0)) {
    const separate = last && allPitfallsMatch(last);
    let fallback: number | undefined;
    for (let i = 0; ; i++) {
      const next = buildDrill(id, seed);
      if (next.prompt !== last?.prompt && applicableDraw(id, next)) {
        if (!separate || !allPitfallsMatch(next)) break;
        fallback ??= seed;
      }
      // A fixed set of known-good seeds also covers a degenerate RNG.
      if (i >= 64) {
        if (fallback == null) throw Error("题型没有另一组有效条件");
        seed = fallback;
        break;
      }
      seed = i < 48 ? (seed + 0x9e3779b9) >>> 0 : i - 48;
    }
  }
  return { seed, input: "", submitted: false, revealed: false, when };
}
export function decodeDrill(id: string, x: DrillState): DrillState {
  if (
    !hasDrill(id) ||
    !x ||
    !Number.isSafeInteger(x.when) ||
    x.when < 0 ||
    !Number.isInteger(x.seed) ||
    x.seed < 0 ||
    x.seed > 0xffffffff ||
    typeof x.submitted !== "boolean" ||
    typeof x.revealed !== "boolean" ||
    typeof x.input !== "string" ||
    x.input.length > 120 ||
    (x.submitted && !Number.isFinite(parseNum(x.input)))
  )
    throw Error("换数练习记录有误");
  const clean: DrillState = {
    seed: x.seed,
    input: x.input,
    submitted: x.submitted,
    revealed: x.revealed,
    when: x.when,
  };
  if (x.guide !== undefined) clean.guide = readGuide(buildDrill(id, x.seed).guide, x.guide);
  return clean;
}

// This state describes the last copy of a drill. It is independent of the
// graded quiz and never changes the learner's results.
export const byOrigin = ["原例同法", "随堂配套", "进阶练习", "专题变式", "探究配套"] as const;
export const byAnswer = ["未作答", "有草稿", "待订正", "已看解法", "已答对"] as const;
export function drillStatus(key: string, state?: DrillState): (typeof byAnswer)[number] {
  if (!state) return "未作答";
  if (state.submitted && checkDrill(buildDrill(key, state.seed), state.input)) return "已答对";
  if (state.revealed) return "已看解法";
  if (state.submitted) return "待订正";
  return state.input.trim() || usedGuide(state.guide) ? "有草稿" : "未作答";
}
export function matchesDrill(key: string, filter: string, state?: DrillState) {
  if (!filter) return true;
  const id = key.split("/")[0];
  switch (filter) {
    case "原例同法":
      return workedKey(id) === key;
    case "随堂配套":
      return choicesFor(id).some((c) => c.key === key && c.quiz != null);
    case "进阶练习":
      return key.endsWith("/extension");
    case "探究配套":
      return hasDrill(key) && key.includes("/x-");
    case "专题变式":
      return Object.hasOwn(originals, key);
    default:
      return drillStatus(key, state) === filter;
  }
}
