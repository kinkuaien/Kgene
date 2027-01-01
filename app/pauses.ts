import { inheritPauses } from "./pause-inherit.ts";
import { chromPauses } from "./pause-chrom.ts";
import { evidencePauses } from "./pause-evidence.ts";
import { genomePauses } from "./pause-genome.ts";
import { traitsPauses } from "./pause-traits.ts";
import { evolutionPauses } from "./pause-evolution.ts";
import { applicationPauses } from "./pause-application.ts";
import type { Pause } from "./pause-kit.ts";
export const pauses = new Map<string, Pause>();
for (const collection of [
  inheritPauses,
  chromPauses,
  evidencePauses,
  genomePauses,
  traitsPauses,
  evolutionPauses,
  applicationPauses,
]) {
  for (const [id, pause] of Object.entries(collection)) {
    if (pauses.has(id)) throw Error("例题自查重复 " + id);
    pauses.set(id, pause);
  }
}
