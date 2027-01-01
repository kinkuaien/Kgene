import { inheritFormulas } from "./read-formula-inherit.ts";
import { chromFormulas } from "./read-formula-chrom.ts";
import { evidenceFormulas } from "./read-formula-evidence.ts";
import { genomeFormulas } from "./read-formula-genome.ts";
import { traitsFormulas } from "./read-formula-traits.ts";
import { evolutionFormulas } from "./read-formula-evolution.ts";
import { detailReadings } from "./read-detail.ts";
import { inheritReadings } from "./read-inherit.ts";
import { chromReadings } from "./read-chrom.ts";
import { evidenceReadings } from "./read-evidence.ts";
import { genomeReadings } from "./read-genome.ts";
import { traitsReadings } from "./read-traits.ts";
import { evolutionReadings } from "./read-evolution.ts";
import type { Reading } from "./read-kit.ts";

// The five hand-drawn figures in chapter 18 keep their original DOM, including
// the transmission highlights and timeline controls. Index all figures alike.
export const applicationTitles = {
  "C18-U01/4": "翻转提问方向",
  "C18-U02/4": "同一个基因的不同版本，记录会一样吗？",
  "C18-U03/2": "这一条传递算进分母吗？",
  "C18-U04/1": "第 26 页的三条时间线",
  "C18-U05/3": "同一段 DNA，可以读到哪两种转录本？",
};
export const inlineModels = new Map<string, Reading>();
export const inlineTitles = new Map<string, string>(Object.entries(applicationTitles));
for (const collection of [
  inheritReadings,
  chromReadings,
  evidenceReadings,
  genomeReadings,
  traitsReadings,
  evolutionReadings,
  detailReadings,
  inheritFormulas,
  chromFormulas,
  evidenceFormulas,
  genomeFormulas,
  traitsFormulas,
  evolutionFormulas,
]) {
  for (const [key, model] of Object.entries(collection)) {
    if (inlineTitles.has(key)) throw Error("讲解图解重复 " + key);
    inlineModels.set(key, model);
    inlineTitles.set(key, model.title);
  }
}
export const figureTitle = (id: string, block: number) => inlineTitles.get(id + "/" + block);
export const illustratedBlocks = (id: string) =>
  [...inlineTitles.keys()]
    .filter((k) => k.startsWith(id + "/"))
    .map((k) => Number(k.split("/")[1]))
    .sort((a, b) => a - b);
