import { applicationBridges } from "./bridge-application.ts";
import { inheritBridges } from "./bridge-inherit.ts";
import { chromBridges } from "./bridge-chrom.ts";
import { evidenceBridges } from "./bridge-evidence.ts";
import { genomeBridges } from "./bridge-genome.ts";
import { traitsBridges } from "./bridge-traits.ts";
import { evolutionBridges } from "./bridge-evolution.ts";
import type { Bridges } from "./bridge-kit.ts";
export const bridges: Bridges = {
  ...inheritBridges,
  ...chromBridges,
  ...evidenceBridges,
  ...genomeBridges,
  ...traitsBridges,
  ...evolutionBridges,
  ...applicationBridges,
};
