import { amount, decide, type Point } from "./guide.ts";

// An optional question between two frames of the original worked example.
// At this point only the question and steps 1..after have been revealed.
export type Pause = { after: number; point: Point };
export type Pauses = Record<`C${string}-U${string}`, Pause>;
export const predict = (
  after: number,
  ask: string,
  options: [string, string],
  answer: 0 | 1,
  hint: string,
  why: string,
): Pause => ({
  after,
  point: decide(ask, options, answer, [], hint, why),
});
export const compute = (
  after: number,
  ask: string,
  answer: number,
  unit: string,
  hint: string,
  why: string,
  digits = 0,
): Pause => ({
  after,
  point: amount(ask, answer, unit, [], hint, why, digits),
});
