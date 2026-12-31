import type { Drill } from "./drill-types.ts";
import type { Frame } from "./frame-kit.ts";
import type { Point } from "./guide.ts";

export type Range = { label: string; min: number; max: number; step: number; start: number; unit: string };
export type Pick = { label: string; labels: string[]; start: number };
export type Axis = Range | Pick;
export function range(label: string, min: number, max: number, step: number, start: number, unit = ""): Range {
  return { label, min, max, step, start, unit };
}
export function choose(label: string, labels: string[], start = 0): Pick {
  return { label, labels, start };
}
export type References = { slides?: number[]; zh?: number[]; en?: number[]; guide?: number[] };
export type StudyKey = `C${string}-U${string}/x-${string}`;
interface Base {
  key: StudyKey;
  title: string;
  intro: string;
  boundary: string;
  task: string;
  refs: References;
  axes: Axis[];
  // A short equation for the method, never a substitution from one draw.
  formula?: string;
}
export type Calculation = Drill & {
  stepFigures?: Frame[];
  guide: Point[];
  proof: Frame;
  pitfalls: [number, string][];
};
export type Contrast = {
  conditions: [string, string];
  unit: string;
  series: [[string, number, number], [string, number, number]];
};
export type Inference = {
  sketch?: Drill["sketch"];
  stepFigures?: Frame[];
  contrast?: Contrast;
  prompt: string;
  figure: Frame;
  check: { ask: string; options: [string, string]; answer: 0 | 1; why: string };
  steps: string[];
  proof: Frame;
  // One sentence describing the implication of the selected conditions.
  result: string;
};
export type NumericTopic = Base & {
  kind: "numeric";
  metric: string;
  solve: (x: number[]) => Calculation;
};
export type ReasonTopic = Base & { kind: "reason"; solve: (x: number[]) => Inference };
export type Topic = NumericTopic | ReasonTopic;
export const numeric = (spec: Omit<NumericTopic, "kind">): NumericTopic => ({ ...spec, kind: "numeric" });
export const reason = (spec: Omit<ReasonTopic, "kind">): ReasonTopic => ({ ...spec, kind: "reason" });

export const axisCount = (a: Axis) =>
  "labels" in a ? a.labels.length : Math.round((a.max - a.min) / a.step) + 1;
export const axisValue = (a: Axis, i: number) => ("labels" in a ? i : a.min + i * a.step);
export const axisIndex = (a: Axis, v: number) => ("labels" in a ? v : (v - a.min) / a.step);
export const axisLabel = (a: Axis, v: number) =>
  "labels" in a ? a.labels[v] : v + (a.unit === "%" ? "%" : a.unit ? " " + a.unit : "");
export const defaults = (s: Topic) => s.axes.map((a) => a.start);
export const draw = (s: Topic, random: () => number) =>
  s.axes.map((a) => axisValue(a, Math.floor(random() * axisCount(a))));
export const validSettings = (s: Topic, x: unknown): x is number[] =>
  Array.isArray(x) &&
  x.length === s.axes.length &&
  s.axes.every(
    (a, i) =>
      Number.isSafeInteger(x[i]) &&
      Number.isInteger(axisIndex(a, x[i])) &&
      axisIndex(a, x[i]) >= 0 &&
      axisIndex(a, x[i]) < axisCount(a),
  );
export function replaceValue(values: number[], pos: number, value: number) {
  return values.map((v, i) => (pos === i ? value : v));
}

// Ignore machine precision noise in quantities invariant to the horizontal axis.
export function traceBounds(points: { result: number }[]) {
  const values = points.map((p) => p.result);
  const min = Math.min(...values),
    max = Math.max(...values);
  const level = max - min <= 16 * Number.EPSILON * Math.max(1, Math.abs(min), Math.abs(max));
  return { min, max: level ? min : max };
}

// A sample is a legal setting, not an interpolation between genotypes.
// Hold the other controls fixed to avoid attributing their effect to x.
export function trace(s: NumericTopic, x: number[], pos: number) {
  const a = s.axes[pos];
  return Array.from({ length: axisCount(a) }, (_, i) => {
    const v = axisValue(a, i);
    return { value: v, result: s.solve(replaceValue(x, pos, v)).answer };
  });
}
