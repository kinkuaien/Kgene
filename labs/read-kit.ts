// In-paragraph figures use the same discrete controls as a topic. They are
// independent of the lesson's saved problems, example steps and quiz records.
import type { Detail } from "./read-detail.ts";
import type { Axis } from "../app/explore-kit.ts";
import type { Frame } from "../app/frame-kit.ts";
export { choose, range } from "../app/explore-kit.ts";
export { bars, parts, table, tracks, tree } from "../app/frame-kit.ts";

// A dot is always a whole observation. Counts are nonnegative integers.
// Up to 60 dots per row. Legend order and palette are shared between rows.
export type Dots = { kind: "dots"; title: string; groups: string[]; rows: [string, number[]][] };
export const dots = (title: string, groups: string[], rows: [string, number[]][]): Dots => ({
  kind: "dots",
  title,
  groups,
  rows,
});

// Aligned strips with variable widths. Colour is a stable category, not a value.
// A zero-width feature is omitted. Empty labels leave a visible spacer.
// Colour 0=violet, 1=teal, 2=amber, 3=blue, 4=rose, 5=slate, 6=gap.
export type Piece = [label: string, span: number, tone: number, marked?: boolean];
export type Ribbon = { kind: "ribbon"; title: string; rows: [string, Piece[]][] };
export const ribbon = (title: string, rows: [string, Piece[]][]): Ribbon => ({ kind: "ribbon", title, rows });

// Values are sampled, never smoothed. A shared vertical scale includes zero.
// The highlighted index is zero-based. Optional horizontal reference line.
export type Plot = {
  kind: "plot";
  title: string;
  labels: string[];
  lines: [string, number[]][];
  at: number;
  unit: string;
  reference?: number;
};
export const plot = (
  title: string,
  labels: string[],
  lines: [string, number[]][],
  at: number,
  unit = "",
  reference?: number,
): Plot => ({ kind: "plot", title, labels, lines, at, unit, reference });

// Each row is one labelled state or pathway. An asterisk at the end
// of a cell highlights it. Use "—" for a bypass or absent stage.
export type Flow = { kind: "flow"; title: string; rows: [string, string[]][] };
export const flow = (title: string, rows: [string, string[]][]): Flow => ({ kind: "flow", title, rows });

// A sequence of forks. Parents precede their children. Each non-root has
// exactly one parent; the root's parent is -1. Tone and emphasis are optional.
export type Limb = [label: string, parent: number, tone?: number, marked?: boolean];
export type Lineage = { kind: "lineage"; title: string; nodes: Limb[] };
export const lineage = (title: string, nodes: Limb[]): Lineage => ({ kind: "lineage", title, nodes });

// Discrete cells in physical or logical order, e.g. spatial domains.
// A cell stores a zero-based category index; emphasis uses zero-based [row,column].
export type Field = {
  kind: "field";
  title: string;
  groups: string[];
  rows: [string, number[]][];
  focus: [number, number][];
};
export const field = (
  title: string,
  groups: string[],
  rows: [string, number[]][],
  focus: [number, number][] = [],
): Field => ({ kind: "field", title, groups, rows, focus });

export type Graphic = Frame | Detail | Dots | Ribbon | Plot | Flow | Lineage | Field;
export type Observation = { graphic: Graphic; outcome: string; why: string };
export const see = (graphic: Graphic, outcome: string, why: string): Observation => ({ graphic, outcome, why });
export type Reading = {
  title: string; // A question, rather than an instruction
  axes: Axis[]; // One or two controls; all combinations must be meaningful
  show: (values: number[]) => Observation;
};
export type Readings = Record<`C${string}-U${string}/${number}`, Reading>;
