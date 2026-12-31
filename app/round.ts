import type { Unit } from "./course.ts";
import type { Answer } from "./storage.ts";

export type Item = { unit: Unit; index: number; key: string };
export type SetKind = "全部题目" | "未作答" | "待订正" | "只算数值题" | "曾经答错";
export function pool(units: Unit[], responses: Record<string, Answer>, kind: SetKind): Item[] {
  return units.flatMap((unit) =>
    unit.questions.flatMap((q, index) => {
      const key = unit.id + "/q" + index,
        old = responses[key];
      if (
        (kind === "曾经答错" && !old?.wasWrong) ||
        (kind === "未作答" && old) ||
        (kind === "待订正" && (!old || old.correct)) ||
        (kind === "只算数值题" && q.kind !== "number")
      )
        return [];
      return [{ unit, index, key }];
    }),
  );
}
export function shuffled<T>(items: T[], random = Math.random) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Mix lessons first. A second question from a lesson is only eligible
// once each nonempty lesson has contributed a question.
export function draw(list: Item[], limit: number, random = Math.random) {
  const buckets = new Map<string, Item[]>();
  for (const q of shuffled(list, random)) {
    if (!buckets.has(q.unit.id)) buckets.set(q.unit.id, []);
    buckets.get(q.unit.id)!.push(q);
  }
  const picked: Item[] = [];
  while (picked.length < limit && buckets.size) {
    for (const [id, items] of shuffled([...buckets], random)) {
      picked.push(items.pop()!);
      if (!items.length) buckets.delete(id);
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

// Prioritize unresolved attempts. Mix new lessons before older, solved items.
// Keep this separate from the uniform lesson-first draw for free practice.
export function reviewDraw(items: Item[], answers: Record<string, Answer>, n: number, random = Math.random) {
  const old = items.filter((t) => answers[t.key]).sort((a, b) => answers[a.key].when - answers[b.key].when);
  const wrong = old.filter((t) => !answers[t.key].correct);
  const fresh = items.filter((t) => !answers[t.key]);
  const review = old.filter((t) => answers[t.key].correct);
  return [...wrong, ...draw(fresh, Math.max(0, n - wrong.length), random), ...review].slice(0, n);
}
