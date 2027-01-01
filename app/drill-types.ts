import type { Sketch } from "./sketch.ts";
import type { Point } from "./guide.ts";
import type { Frame } from "./frame-kit.ts";
import type { Diagram } from "./variant-kit.ts";
// Generators receive a reproducible stream. Keep output deterministic so a
// saved draft always reopens with the same data, prompt and units.
export type Drill = {
  prompt: string;
  figure: Diagram;
  unit: string;
  answer: number;
  tolerance: number;
  hint: string;
  steps: string[];
  guide?: Point[];
  // Only shown with the full solution. Use derived data from this draw.
  proof?: Frame;
  stepFigures?: Frame[];
  sketch?: Sketch;
  // Numeric values in the answer box's units and the reasoning to check.
  pitfalls?: [number, string][];
};
export type DrillBook = Record<string, (random: () => number) => Drill>;
