import { inheritCases } from "./explore-reading-inherit.ts";
import { chromCases } from "./explore-reading-chrom.ts";
import { evidenceCases } from "./explore-reading-evidence.ts";
import { traitsCases } from "./explore-reading-traits.ts";
import { genomeCases } from "./explore-reading-genome.ts";
import { evolutionCases } from "./explore-reading-evolution.ts";
import { inheritReview } from "./explore-review-inherit.ts";
import { chromReview } from "./explore-review-chrom.ts";
import { evidenceReview } from "./explore-review-evidence.ts";
import { genomeReview } from "./explore-review-genome.ts";
import { traitsReview } from "./explore-review-traits.ts";
import { evolutionReview } from "./explore-review-evolution.ts";
import { topics01 } from "./explore-01.ts";
import { topics02 } from "./explore-02.ts";
import { topics03 } from "./explore-03.ts";
import { topics04 } from "./explore-04.ts";
import { topics05 } from "./explore-05.ts";
import { topics06 } from "./explore-06.ts";
import { topics07 } from "./explore-07.ts";
import { topics08 } from "./explore-08.ts";
import { topics09 } from "./explore-09.ts";
import { topics10 } from "./explore-10.ts";
import { topics11 } from "./explore-11.ts";
import { topics12 } from "./explore-12.ts";
import { topics13 } from "./explore-13.ts";
import { topics14 } from "./explore-14.ts";
import { topics15 } from "./explore-15.ts";
import { topics16 } from "./explore-16.ts";
import { topics18 } from "./explore-18.ts";
import { evidence18 } from "./explore-18-evidence.ts";
import { stats18 } from "./explore-18-stat.ts";
import { topics17 } from "./explore-17.ts";
import { tableTopics } from "./explore-tables.ts";
import { comparisonTopics } from "./explore-comparisons.ts";
import { calculationTopics } from "./explore-calculations.ts";
import { coreTopics } from "./explore-core.ts";
import { defaults, validSettings, type Topic, type NumericTopic } from "./explore-kit.ts";
import type { Target } from "./course.ts";

export const readingCases: Topic[] = [
  ...inheritCases,
  ...chromCases,
  ...evidenceCases,
  ...traitsCases,
  ...genomeCases,
  ...evolutionCases,
];
export const reviewTopics: Topic[] = [
  ...inheritReview,
  ...chromReview,
  ...evidenceReview,
  ...genomeReview,
  ...traitsReview,
  ...evolutionReview,
  ...readingCases,
];

// Group by stable lesson and topic keys. The position in a list is never
// stored in a backup or used as a random seed.
export const investigations: Topic[] = [
  ...coreTopics,
  ...calculationTopics,
  ...comparisonTopics,
  ...tableTopics,
  ...topics01,
  ...topics02,
  ...topics03,
  ...topics04,
  ...topics05,
  ...topics06,
  ...topics07,
  ...topics08,
  ...topics09,
  ...topics10,
  ...topics11,
  ...topics12,
  ...topics13,
  ...topics14,
  ...topics15,
  ...topics16,
  ...topics17,
  ...evidence18,
  ...stats18,
  ...topics18,
  ...reviewTopics,
].sort((a, b) => a.key.slice(0, 7).localeCompare(b.key.slice(0, 7)));
export const studyByKey = new Map<string, Topic>();
const sections = new Map<string, Topic[]>();
for (const item of investigations) {
  if (studyByKey.has(item.key)) throw Error("专题编号重复 " + item.key);
  studyByKey.set(item.key, item);
  const id = item.key.split("/")[0];
  const group = sections.get(id) ?? [];
  group.push(item);
  sections.set(id, group);
}
export const topicsIn = (id: string): readonly Topic[] => sections.get(id) ?? [];
export const quantitative = investigations.filter((s): s is NumericTopic => s.kind === "numeric");
export const studyTarget = (key: string, walk = false): Target => ({
  id: key.split("/")[0],
  tab: walk ? "例题推演" : "互动演示",
  topic: key,
});
export type StudyState = {
  settings: number[];
  example: number[];
  level: number;
  draft: string;
  guess?: number;
  when: number;
};
export const freshStudy = (item: Topic): StudyState => ({
  settings: defaults(item),
  example: defaults(item),
  level: 0,
  draft: "",
  when: 0,
});
export function readStudy(key: string, v: StudyState): StudyState {
  const t = studyByKey.get(key);
  if (
    !t ||
    !v ||
    !validSettings(t, v.settings) ||
    !validSettings(t, v.example) ||
    !Number.isSafeInteger(v.level) ||
    v.level < 0 ||
    v.level > t.solve(v.example).steps.length + 1 ||
    !Number.isSafeInteger(v.when) ||
    v.when < 0 ||
    typeof v.draft !== "string" ||
    v.draft.length > 1600 ||
    (v.guess !== undefined && (t.kind !== "reason" || (v.guess !== 0 && v.guess !== 1)))
  ) {
    throw Error("专题演示或例题记录有误");
  }
  return {
    settings: v.settings,
    example: v.example,
    level: v.level,
    draft: v.draft,
    ...(v.guess === undefined ? {} : { guess: v.guess }),
    when: v.when,
  };
}
