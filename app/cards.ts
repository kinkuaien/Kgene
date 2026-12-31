import type { Unit, Term } from "./course.ts";
export type Memory = { level: number; when: number };
export type TermItem = { id: string; index: number; key: string; term: Term };
export type DeckFilter = "日常" | "待复习" | "全部";
export const intervals = [0, 1, 3, 7, 14, 30] as const;
export function termItems(list: Unit[]): TermItem[] {
  return list.flatMap(({ id, terms }) =>
    terms.map((term, index) => ({ id, index, key: id + "/t" + index, term })),
  );
}
// Compare local calendar dates across daylight-saving changes. Repeated
// successes on the same day must not advance the card several levels.
function day(ms: number) {
  const d = new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
}
export const daysLeft = (m: Memory, now = Date.now()) =>
  Math.max(0, day(m.when) + intervals[m.level] - day(now));
export function assess(m: Memory | undefined, ok: boolean, now = Date.now()): Memory {
  if (!ok) return { level: 0, when: now };
  if (m && daysLeft(m, now) > 0) return m;
  return { level: Math.min((m?.level ?? 0) + 1, intervals.length - 1), when: now };
}
export function selectCards(
  cards: TermItem[],
  memory: Record<string, Memory>,
  mode: DeckFilter,
  now = Date.now(),
) {
  if (mode === "全部") return cards.slice();
  const due = cards.filter((c) => memory[c.key] && daysLeft(memory[c.key], now) === 0);
  due.sort((a, b) => memory[a.key].when - memory[b.key].when);
  return mode === "待复习" ? due : due.concat(cards.filter((c) => !memory[c.key]));
}
export function validMemory(x: Memory) {
  return (
    x &&
    Number.isInteger(x.level) &&
    x.level >= 0 &&
    x.level < intervals.length &&
    Number.isSafeInteger(x.when) &&
    x.when >= 0 &&
    x.when < 8640000000000000
  );
}
