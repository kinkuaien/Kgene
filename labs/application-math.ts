// Only the descendants with both parents drawn are counted. Position within a row is
// enough to compare the two panels. The first two silhouettes on slide 22 change order.
export type Marker = "A" | "B";
type Descendant = {
  family: 1 | 2;
  level: "子女" | "孙辈";
  index: number;
  present: boolean;
  A: string;
  B: string;
};
const child = (
  family: 1 | 2,
  index: number,
  present: boolean,
  A: string,
  B: string,
  level: Descendant["level"] = "子女",
): Descendant => ({ family, level, index, present, A, B });
export const descendants = [
  child(1, 1, true, "1/1", "3/3"),
  child(1, 2, true, "2/2", "3/3"),
  child(1, 3, false, "1/2", "4/4"),
  child(1, 4, false, "1/1", "4/4"),
  child(1, 5, false, "2/2", "4/4"),
  child(2, 1, true, "1/1", "3/3"),
  child(2, 2, true, "1/2", "3/3"),
  child(2, 3, false, "2/2", "4/4"),
  child(2, 4, false, "1/2", "3/4"),
  child(2, 1, true, "2/2", "3/3", "孙辈"),
  child(2, 2, false, "2/2", "4/4", "孙辈"),
];
export function familyCounts(marker: Marker) {
  return Array.from(new Set(descendants.map((d) => d[marker])))
    .sort()
    .map((code) => {
      const group = descendants.filter((d) => d[marker] === code);
      const filled = group.filter((d) => d.present).length;
      return { code, filled, hollow: group.length - filled };
    });
}

export const projectGroups = [
  ["肿瘤", 1186, 65],
  ["单基因病", 161, 9],
  ["心血管病", 155, 8],
  ["感染性疾病", 147, 8],
  ["神经系统疾病", 36, 2],
  ["眼病", 28, 2],
  ["炎症性疾病", 13, 1],
  ["其他", 25, 1],
  ["基因标记", 50, 3],
  ["健康志愿者", 42, 1],
] as const;
export const totalProjects = projectGroups.reduce((sum, group) => sum + group[1], 0);
export function groupShare(index: number) {
  const [name, count, label] = projectGroups[index];
  const share = (count / totalProjects) * 100;
  return { name, count, label, share, nearest: Math.round(share), matches: label === Math.round(share) };
}

export function square(different: boolean, n: number) {
  const row = different ? ["AB", "aB"] : ["A", "a₁"],
    col = different ? ["AB", "Ab"] : ["A", "a₂"];
  const cells = row.flatMap((x, i) =>
    col.map((y, j) => ({
      genotype: different ? "A" + x[0] + "B" + y[1] : x + "/" + y,
      x,
      y,
      pale: !different && i === 1 && j === 1,
    })),
  );
  const pale = cells.filter((cell) => cell.pale).length / cells.length;
  return { row, col, cells, pale, expected: n * pale, none: (1 - pale) ** n };
}

export function tissue(root: number, leaf: number, percent: number) {
  const weight = percent / 100,
    reference = 70;
  const a = root * weight,
    b = leaf * (1 - weight);
  const r = (root - reference) * weight,
    l = (leaf - reference) * (1 - weight);
  const total = (root * percent + leaf * (100 - percent)) / 100;
  return { a, b, r, l, total, difference: total - reference, reference };
}

// Rows indicate marker status. Columns indicate outcome. Only a complete cohort
// has denominators for the two risks. Scaling a whole column preserves the OR.
export function margins(cohort: boolean, marked: number, scale: number) {
  const a = marked,
    b = 30 * scale,
    c = 60 - marked,
    d = 60 * scale;
  const odds = (a * d) / (b * c);
  const p = a / (a + b),
    q = c / (c + d);
  return { a, b, c, d, odds, risks: cohort ? { p, q, ratio: p / q, delta: (p - q) * 100 } : null };
}
