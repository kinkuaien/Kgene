import type { Drill } from "./drill-types.ts";
// Only the data given to the learner, never the requested answer.
export type Diagram = {
  title: string;
  kind: "bars" | "parts" | "path" | "pairs";
  unit?: string;
  items: [string, number | string][];
};
export type Variant = { title: string; make: (r: () => number) => Drill & { figure: Diagram } };
export type Variants = Record<string, Variant>;
export type RNG = () => number;
export const int = (r: RNG, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
export const pick = <T>(r: RNG, list: readonly T[]) => list[int(r, 0, list.length - 1)];
export const round = (value: number, digits = 2) => +value.toFixed(digits);
export const tol = (digits = 2) => 0.5 * 10 ** -digits + 1e-10;
export const bars = (title: string, unit: string, items: [string, number][]): Diagram => ({
  kind: "bars",
  title,
  unit,
  items,
});
export const parts = (title: string, unit: string, items: [string, number][]): Diagram => ({
  kind: "parts",
  title,
  unit,
  items,
});
export const pairs = (title: string, items: [string, number | string][]): Diagram => ({
  kind: "pairs",
  title,
  items,
});
export const path = (title: string, items: [string, number | string][]): Diagram => ({
  kind: "path",
  title,
  items,
});
