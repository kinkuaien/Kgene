import { getUnit, keyFor, lessonFor, numOf, units, type Question, type Target } from "./course.ts";
import { grade, parseNum, validAnswer } from "./grading.ts";
import type { Answer, Progress } from "./progress.ts";
import guidance from "../course/feedback.json";

type Reason = { block: number; hints: [number[], string][] };
const feedback = guidance as unknown as Record<string, Reason>;

export type Entry = { key: string; id: string; number: number; q: Question; section: number };
export const bank: Entry[] = units.flatMap(({ id }) =>
  lessonFor(id).questions.map((q, i) => ({
    key: keyFor(id, i),
    id,
    number: i + 1,
    q,
    section: (feedback[keyFor(id, i)]?.block ?? 1) - 1,
  })),
);
export const byKey = new Map(bank.map((item) => [item.key, item]));

export const sectionTarget = (e: Entry): Target => ({ id: e.id, tab: "知识讲解", block: e.section });
export const questionTarget = (e: Entry): Target => ({ id: e.id, tab: "随堂练习", quiz: e.number - 1 });
export const describe = (e: Entry) => numOf(e.id) + " " + getUnit(e.id).title + " · 第 " + e.number + " 题";

export function numberHint(item: Entry, input: string) {
  if (item.q.kind !== "number" || grade(item.q, input)) return;
  const n = parseNum(input);
  if (!Number.isFinite(n)) return;
  return feedback[item.key]?.hints.find(([values]) =>
    values.some((v) => Math.abs(n - v) <= 1e-9 * Math.max(1, Math.abs(v))),
  )?.[1];
}

export type Round = {
  keys: string[];
  picks: string[];
  input: string;
  feedback: boolean;
  when: number;
};
export function startRound(keys: string[]): Round {
  if (!keys.length || keys.length > 20 || keys.some((k) => !byKey.has(k)) || new Set(keys).size !== keys.length)
    throw Error("请重新选择自测范围");
  return { keys: [...keys], picks: [], input: "", feedback: false, when: Date.now() };
}
export function decodeRound(r: Round): Round {
  if (
    !r ||
    !Array.isArray(r.keys) ||
    r.keys.length > 20 ||
    !Array.isArray(r.picks) ||
    r.picks.length > r.keys.length ||
    typeof r.feedback !== "boolean" ||
    (r.feedback && !r.picks.length) ||
    typeof r.input !== "string" ||
    r.input.length > 120 ||
    ((r.feedback || r.picks.length === r.keys.length) && !!r.input) ||
    !Number.isSafeInteger(r.when) ||
    r.when < 0
  )
    throw Error("自测进度有误");
  const result = startRound(r.keys);
  if (r.picks.length === r.keys.length && !r.feedback) throw Error("自测进度已结束");
  r.picks.forEach((v, index) => {
    if (typeof v !== "string" || v.length > 120 || !validAnswer(byKey.get(result.keys[index])!.q, v))
      throw Error("自测作答有误");
  });
  if (
    r.input &&
    byKey.get(r.keys[r.picks.length])!.q.kind === "choice" &&
    !validAnswer(byKey.get(r.keys[r.picks.length])!.q, r.input)
  )
    throw Error("自测选项有误");
  return { ...result, picks: [...r.picks], input: r.input, feedback: r.feedback, when: r.when };
}
export const finished = (r: Round) => !r.feedback && r.picks.length === r.keys.length;
export const currentIndex = (r: Round) => r.picks.length - Number(r.feedback);
export function makeAnswer(q: Question, value: string, old?: Answer): Answer {
  if (!validAnswer(q, value)) throw Error("答案格式有误");
  const correct = grade(q, value);
  return {
    correct,
    tries: (old?.tries ?? 0) + 1,
    last: value,
    wasWrong: !correct || !!old?.wasWrong,
    when: Date.now(),
  };
}
export function accept(p: Progress, key: string, value: string): Progress {
  const { id, q } = byKey.get(key)!;
  const answer = makeAnswer(q, value, p.responses[key]);
  answer.when = Math.max(answer.when, p.updated + 1);
  const responses = { ...p.responses, [key]: answer };
  const working = { ...p.working };
  delete working[key];
  const complete = lessonFor(id).questions.every((_, i) => responses[keyFor(id, i)]?.correct);
  return { ...p, working, responses, done: complete && !p.done.includes(id) ? [...p.done, id] : p.done };
}
export function answerRound(p: Progress): Progress {
  const r = p.round;
  if (!r || r.feedback || finished(r)) throw Error("没有待提交的题目");
  const key = r.keys[r.picks.length];
  const next = accept(p, key, r.input);
  return {
    ...next,
    round: { ...r, feedback: true, picks: [...r.picks, r.input], input: "", when: Date.now() },
  };
}
export function results(r: Round) {
  return r.picks.map((value, i) => {
    const item = byKey.get(r.keys[i])!;
    return { item, value, correct: grade(item.q, value) };
  });
}
