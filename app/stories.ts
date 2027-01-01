import { applicationFrames } from "./frames-application.ts";
import { inheritFrames } from "./frames-inherit.ts";
import { chromFrames } from "./frames-chrom.ts";
import { evidenceFrames } from "./frames-evidence.ts";
import { genomeFrames } from "./frames-genome.ts";
import { traitsFrames } from "./frames-traits.ts";
import { evolutionFrames } from "./frames-evolution.ts";
import type { Stories } from "./frame-kit.ts";
export const stories: Stories = {
  ...inheritFrames,
  ...chromFrames,
  ...evidenceFrames,
  ...genomeFrames,
  ...traitsFrames,
  ...evolutionFrames,
  ...applicationFrames,
};
