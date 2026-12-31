import type { Variant } from "./variant-kit.ts";

// A question to ask before the first worked step. answer is the zero-based
// index of the valid move, never the numeric solution. Optional practice is
// either a drill key in choicesFor(id) or an original numeric variant.
export type Bridge = {
  ask: string;
  options: [string, string];
  answer: 0 | 1;
  why: string;
  practice?: string | Variant;
};
export type Bridges = Record<string, Bridge>;
