import type { Diagram } from "./variant-kit.ts";
// Each frame describes exactly one point in the worked example. Indices start at zero.
// A cell marked with a trailing * is highlighted in a table or chromosome strip.
// A dash "—" denotes a missing observation and "?" denotes an unknown result.
type Value = number | string;
type Row = [string, Value];
export type Table = { kind: "table"; title: string; headers: string[]; rows: [string, Value[]][] };
export type Tracks = { kind: "tracks"; title: string; rows: [string, string[]][] };
export type Branch = { kind: "tree"; title: string; root: string; rows: [string, string, string][] };
export type Frame = (Diagram & { focus?: number[] }) | Table | Tracks | Branch;
export type Stories = Record<string, Frame[]>;
export const bars = (title: string, unit: string, items: [string, number][], focus?: number[]): Frame => ({
  kind: "bars",
  title,
  unit,
  items,
  focus,
});
export const parts = (title: string, unit: string, items: [string, number][], focus?: number[]): Frame => ({
  kind: "parts",
  title,
  unit,
  items,
  focus,
});
export const pairs = (title: string, items: Row[], focus?: number[]): Frame => ({
  kind: "pairs",
  title,
  items,
  focus,
});
export const path = (title: string, items: Row[], focus?: number[]): Frame => ({
  kind: "path",
  title,
  items,
  focus,
});
export const table = (title: string, headers: string[], rows: [string, Value[]][]): Table => ({
  kind: "table",
  title,
  headers,
  rows,
});
export const tracks = (title: string, rows: [string, string[]][]): Tracks => ({ kind: "tracks", title, rows });
export const tree = (title: string, root: string, rows: [string, string, string][]): Branch => ({
  kind: "tree",
  title,
  root,
  rows,
});
