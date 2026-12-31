// Domain diagrams supplement the editable numbers and the text alternative.
// Only show the annotated diagram when the explanatory result is visible.
export type Ring = {
  kind: "ring";
  title: string;
  nodes: string[];
  // Indices of the starting nodes of the arcs to emphasise, clockwise.
  marked: number[];
  caption: string;
};
export type Windows = {
  kind: "windows";
  title: string;
  windows: [number, number][];
  caption: string;
};
export type Family = {
  kind: "family";
  title: string;
  // 0 = XX, 1 = XY. Each column shows one of the two cousins.
  parents: [number, number];
  children: [number, number];
  weights: [number, number];
  caption: string;
};
export type Karyotype = {
  kind: "karyotype";
  title: string;
  labels: string[];
  caption: string;
};
export type Sketch = Ring | Windows | Family | Karyotype;
