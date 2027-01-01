import { parseNum } from "./grading.ts";

// A reasoning checkpoint, never the final question. Row indices address
// the current exercise's given-data diagram, not the revealed result.
type Basis = {
  ask: string;
  rows: number[];
  hint: string;
  why: string;
};
export type Point = Basis &
  (
    | { kind: "number"; answer: number; unit: string; digits: number }
    | { kind: "choice"; options: [string, string]; answer: 0 | 1 }
  );
export function amount(
  ask: string,
  answer: number,
  unit: string,
  rows: number[],
  hint: string,
  why: string,
  digits = 0,
): Point {
  return { kind: "number", ask, answer, unit, rows, hint, why, digits };
}
export function decide(
  ask: string,
  options: [string, string],
  answer: 0 | 1,
  rows: number[],
  hint: string,
  why: string,
): Point {
  return { kind: "choice", ask, options, answer, rows, hint, why };
}
export function validPoint(point: Point, text: string) {
  return point.kind === "choice" ? text === "0" || text === "1" : Number.isFinite(parseNum(text));
}
export function checkPoint(point: Point, text: string) {
  if (!validPoint(point, text)) return false;
  if (point.kind === "choice") return String(point.answer) === text;
  const tolerance = point.digits ? 0.5 * 10 ** -point.digits : 0;
  return Math.abs(parseNum(text) - point.answer) <= tolerance + Number.EPSILON * 8 * Math.abs(point.answer);
}

// Store only what the learner typed or explicitly revealed. All labels,
// answers, feedback and row indices come from the original random draw.
export type Attempt = { text: string; mode: "edit" | "check" | "explain" };
export type GuideState = { at: number; open: boolean; items: Attempt[] };
export function startGuide(points: Point[]): GuideState {
  return { at: 0, open: true, items: points.map(() => ({ text: "", mode: "edit" })) };
}
export function usedGuide(g?: GuideState) {
  return g?.items.some((a) => a.text.trim() !== "" || a.mode !== "edit") ?? false;
}
// A terminating value exactly halfway between adjacent labels can make
// toFixed round a binary approximation in the opposite direction. Show the
// extra digit and the conventional rounding, keeping the original tolerance
// for graded attempts and pre-existing drafts.
export function pointRounding(p: Point) {
  if (p.kind !== "number" || !p.digits) return;
  const scaled = Math.abs(p.answer) * 10 ** p.digits;
  if (Math.abs(scaled - Math.floor(scaled) - 0.5) > 8 * Number.EPSILON * scaled) return;
  const rounded = (Math.sign(p.answer) * (Math.floor(scaled) + 1)) / 10 ** p.digits;
  return { exact: p.answer.toFixed(p.digits + 1), decimal: rounded.toFixed(p.digits) };
}
export function pointReason(p: Point) {
  const round = pointRounding(p);
  if (!round || p.kind !== "number") return p.why;
  const old = p.answer.toFixed(p.digits);
  return p.why.replace("≈ " + old, "≈ " + round.decimal).replace("约为 " + old, "约为 " + round.decimal);
}
export function pointFormat(p: Point) {
  if (p.kind !== "number") return "";
  return (
    (p.unit === "%" ? "填百分号前的数，" : "") +
    (p.digits ? "可填分数，或保留 " + p.digits + " 位小数" : "填整数") +
    "。"
  );
}
export function roundingNote(p: Point) {
  const round = pointRounding(p);
  if (!round || p.kind !== "number") return "";
  return (
    "原值 " +
    round.exact +
    " 恰好在两个近似数中间。保留 " +
    p.digits +
    " 位小数，按四舍五入写作 " +
    round.decimal +
    "。核对时允许末位半个单位的误差。"
  );
}
export function displayPoint(p: Point) {
  if (p.kind === "choice") return p.options[p.answer];
  const decimal = pointRounding(p)?.decimal ?? p.answer.toFixed(p.digits);
  const label = decimal + (p.unit === "%" ? "%" : p.unit ? " " + p.unit : "");
  if (!isRounded(p)) return label;
  // Prefer a short exact fraction when the decimal alone would make
  // a learner propagate a rounding error to the next step.
  if (!p.unit) {
    for (let d = 2; d <= 1000; d++) {
      const numerator = Math.round(p.answer * d);
      if (numerator / d === p.answer) return numerator + "/" + d + " ≈ " + decimal;
    }
  }
  return "≈ " + label;
}
export function isRounded(p: Point) {
  return (
    p.kind === "number" &&
    Math.abs(Number(p.answer.toFixed(p.digits)) - p.answer) > Number.EPSILON * 8 * Math.abs(p.answer)
  );
}
export function stateOf(p: Point, a: Attempt) {
  if (a.mode === "explain") return "shown";
  if (a.mode === "check") return checkPoint(p, a.text) ? "right" : "retry";
  return "editing";
}
export function readGuide(points: Point[] | undefined, raw: GuideState): GuideState {
  const error = () => {
    throw Error("分步练习记录有误");
  };
  if (
    !points ||
    !raw ||
    typeof raw.open !== "boolean" ||
    !Number.isInteger(raw.at) ||
    raw.at < 0 ||
    raw.at >= points.length ||
    !Array.isArray(raw.items) ||
    raw.items.length !== points.length
  )
    return error();
  const items = points.map((p, i) => {
    const a = raw.items[i];
    if (
      !a ||
      typeof a.text !== "string" ||
      a.text.length > 120 ||
      !["check", "edit", "explain"].includes(a.mode)
    )
      return error();
    if ((a.mode === "check" || (p.kind === "choice" && !!a.text)) && !validPoint(p, a.text)) return error();
    return { text: a.text, mode: a.mode };
  });
  return { open: raw.open, at: raw.at, items };
}
