import { binomial, choose, counts, cross, dihybrid, seeded, seq, sum } from "./math.ts";

// Coalesce repeated gametes only when the corresponding row/column weights agree.
export function twoTraits(father: "YyRr" | "Yyrr" | "yyrr") {
  const { x, y, cells } = dihybrid("YyRr", father);
  const columns = [...new Set(y)];
  const grid = cells.map((row) => columns.map((f) => row[y.indexOf(f)]));
  const all = grid.flat();
  return {
    rows: x,
    columns,
    grid,
    all,
    frequencies: counts(all.map(seedKind), ["黄圆", "黄皱", "绿圆", "绿皱"]),
  };
}

export function seedKind(g: string) {
  return (g.includes("Y") ? "黄" : "绿") + (g.includes("R") ? "圆" : "皱");
}

export function branchTotals(n: number, k: number, p: number, atLeast: boolean) {
  const mass = binomial(n, p);
  return {
    probability: atLeast ? sum(mass.slice(k)) : mass[k],
    paths: sum(seq(atLeast ? n - k + 1 : 1).map((i) => choose(n, i + k))),
    pathWeight: p ** k * (1 - p) ** (n - k),
  };
}

// df=1 or 3 only. Compute Q(1/2,z) by a series for small z, then a
// continued fraction for the upper tail to avoid subtracting two near-ones.
// The recurrence Q(a+1,z) = Q(a,z) + z^a exp(-z)/Gamma(a+1) gives df=3.
export function chiTail(x: number, df: 1 | 3) {
  if (x <= 0) return 1;
  if (x === Infinity) return 0;
  const z = x / 2;
  const scale = Math.sqrt(z / Math.PI) * Math.exp(-z);
  let q: number;
  if (z < 1.5) {
    let term = 2,
      series = term;
    for (let i = 1; i <= 60; i++) {
      term *= z / (i + 0.5);
      series += term;
      if (term < 1e-16 * series) break;
    }
    q = 1 - scale * series;
  } else {
    let b = z + 0.5,
      c = 1e100,
      d = 1 / b,
      factor = d;
    for (let i = 1; i <= 120; i++) {
      const a = -i * (i - 0.5);
      b += 2;
      c = b + a / c;
      d = 1 / (b + a * d);
      const ratio = c * d;
      factor *= ratio;
      if (Math.abs(ratio - 1) < 1e-15) break;
    }
    q = factor * scale;
  }
  return Math.min(1, Math.max(0, q + (df === 3 ? 2 * scale : 0)));
}

export function fitCounts(observed: number[], weights: number[], correction: boolean) {
  if (
    ![2, 4].includes(weights.length) ||
    observed.length !== weights.length ||
    observed.some((v) => !Number.isSafeInteger(v) || v < 0 || v > 9999) ||
    weights.some((v) => !Number.isFinite(v) || v <= 0)
  )
    return null;
  const n = sum(observed);
  if (!n) return null;
  const df = weights.length === 2 ? 1 : 3;
  const corrected = correction && df === 1;
  const expected = weights.map((w) => (n * w) / sum(weights));
  const terms = expected.map((e, i) => Math.max(0, Math.abs(observed[i] - e) - (corrected ? 0.5 : 0)) ** 2 / e);
  const statistic = sum(terms);
  const reliable = expected.every((e) => e >= 5);
  return {
    n,
    df,
    expected,
    terms,
    statistic,
    corrected,
    reliable,
    p: reliable ? chiTail(statistic, df) : null,
    critical: df === 1 ? 3.841458820694124 : 7.814727903251179,
  };
}

// The focal daughter is unaffected. Her partner is known Aa throughout.
export function familyEvidence(bothCarriers: boolean, unaffected: number, affected: boolean) {
  const prior = bothCarriers ? 2 / 3 : 1;
  const likelihood = 0.75 ** unaffected * (affected ? 0.25 : 1);
  const carrierWeight = prior * likelihood;
  const otherWeight = affected ? 0 : 1 - prior;
  const posterior = carrierWeight / (carrierWeight + otherWeight);
  return { prior, likelihood, carrierWeight, otherWeight, posterior, next: posterior / 4 };
}

// Consume two draws per individual even when the second draw is unused.
// Moving the recording-rate slider then preserves the underlying cohort.
export function registration(n: number, retained: number, batch: number) {
  const rnd = seeded(25977 + batch * 104729);
  let totalRecessive = 0,
    recordedRecessive = 0;
  const points = [];
  for (let i = 1; i <= n; i++) {
    const recessive = rnd() < 0.25,
      visible = rnd() < retained;
    if (recessive) totalRecessive++;
    if (recessive && visible) recordedRecessive++;
    const recorded = i - totalRecessive + recordedRecessive;
    if (i >= 10 && (i % 5 === 0 || i === n) && recorded > 0) {
      points.push({ n: i, original: totalRecessive / i, observed: recordedRecessive / recorded });
    }
  }
  const recorded = n - totalRecessive + recordedRecessive;
  return {
    points,
    totalRecessive,
    recorded,
    recordedRecessive,
    expected: retained / (3 + retained),
    observed: recorded ? recordedRecessive / recorded : null,
  };
}

export const bloodGenes = ["AA", "Ai", "BB", "Bi", "AB", "ii"] as const;
export type BloodGene = (typeof bloodGenes)[number];
export const bloodSymbol = (a: string) => (a === "A" ? "Iᴬ" : a === "B" ? "Iᴮ" : "i");
export const bloodName = (gene: string) => gene.split("").map(bloodSymbol).join("");
export const bloodType = (gene: string) => (gene === "ii" ? "O" : gene === "AB" ? "AB" : gene[0]);

export const rhPairs = [
  ["Dd", "Dd"],
  ["Dd", "dd"],
  ["DD", "dd"],
  ["dd", "dd"],
] as const;

export function negativeD(pair: (typeof rhPairs)[number]) {
  return cross(pair[0], pair[1]).filter((outcome) => outcome.g === "dd").length;
}

export function bloodCross(mother: BloodGene, father: BloodGene) {
  const cells = mother.split("").map((m) =>
    father.split("").map((f) => {
      const gene = [m, f].sort().join("");
      return { gene, type: bloodType(gene) };
    }),
  );
  const outcomes = counts(
    cells.flat().map((c) => c.type),
    ["A", "B", "AB", "O"],
  );
  return { cells, outcomes };
}

// The four slots always mean double dominant, first only, second only, neither.
export const actions = [
  {
    name: "鸡冠",
    genes: "RP",
    names: ["胡桃冠", "玫瑰冠", "豌豆冠", "单冠"],
    slots: [0, 1, 2, 3],
    note: "R 和 P 同在时出现胡桃冠。四种组合都能从冠形上区分。",
  },
  {
    name: "香豌豆花色 · 互补",
    genes: "AB",
    names: ["紫花", "白花"],
    slots: [0, 1, 1, 1],
    note: "两步都完成才有紫色。缺少任一步，或两步都缺，均开白花。",
  },
  {
    name: "南瓜果形 · 累加",
    genes: "AB",
    names: ["盘形", "球形", "长形"],
    slots: [0, 1, 1, 2],
    note: "只有 A 或只有 B 起作用都呈球形。把这两格相加，双显性和双隐性仍各自成类。",
  },
  {
    name: "荠菜果形 · 重叠",
    genes: "AB",
    names: ["三角形", "卵圆形"],
    slots: [0, 0, 0, 1],
    note: "任一功能存在就结三角形果实，只有两种功能都缺少才呈卵圆形。",
  },
  {
    name: "南瓜果色 · 显性上位",
    genes: "AB",
    names: ["白果", "黄果", "绿果"],
    slots: [0, 1, 0, 2],
    note: "一份 B 足以遮盖 A 位点的效应。只有 bb 时，A_ 与 aa 的颜色差异才可见。",
  },
  {
    name: "犬毛色 · 隐性上位",
    genes: "BE",
    names: ["黑色", "褐色", "黄色"],
    slots: [0, 2, 1, 2],
    note: "只有 ee 才遮盖 B 位点的差异。黄色组仍可能带有 B，也可能是 bb。",
  },
  {
    name: "蚕茧颜色 · 显性抑制",
    genes: "IY",
    names: ["白茧", "黄茧"],
    slots: [0, 0, 1, 0],
    note: "有 I 就抑制黄色，yy 也不会显黄。只有 iiY_ 呈黄，另外三格均白。",
  },
];

export function mergeTraits(model: number, testCross: boolean) {
  const rule = actions[model];
  const [a, b] = rule.genes.split("");
  const aa = a.toLowerCase().repeat(2),
    bb = b.toLowerCase().repeat(2);
  const labels = [a + "_" + b + "_", a + "_" + bb, aa + b + "_", aa + bb];
  const weights = testCross ? [1, 1, 1, 1] : [9, 3, 3, 1];
  const totals = rule.names.map((_, i) => sum(weights.filter((_, j) => rule.slots[j] === i)));
  return { rule, labels, weights, totals, denominator: sum(weights) };
}

export type Evidence = 0 | 1 | 2; // unknown, white (same group), purple (different)
export const lineNames = ["甲", "乙", "丙", "丁", "戊"];
export const pairs = seq(lineNames.length).flatMap((i) => seq(i).map((j) => [j, i] as const));

// Canonical group numbers by first appearance avoid counting label swaps.
// Five lines have just 52 distinct partitions, so all can be inspected.
function partitions(prefix: number[]): number[][] {
  if (prefix.length === lineNames.length) return [prefix];
  return seq(Math.max(...prefix) + 2).flatMap((g) => partitions([...prefix, g]));
}
const allPartitions = partitions([0]).sort((a, b) => Math.max(...a) - Math.max(...b));
const consistent = (obs: Evidence[]) =>
  allPartitions.filter((groups) =>
    pairs.every(([i, j], k) => !obs[k] || (obs[k] === 1) === (groups[i] === groups[j])),
  );

export function complementGroups(obs: Evidence[]) {
  const possible = consistent(obs);
  const forced = pairs.map(([i, j]) => {
    if (!possible.length) return 0;
    const same = possible.filter((g) => g[i] === g[j]).length;
    return same === possible.length ? 1 : same === 0 ? 2 : 0;
  });
  // Isolate one irreducible conflicting subset, not a claim about which observation is wrong.
  const conflict: number[] = [];
  if (!possible.length) {
    const subset = obs.slice();
    for (let i = 0; i < subset.length; i++) {
      if (!subset[i]) continue;
      subset[i] = 0;
      if (consistent(subset).length > 0) {
        subset[i] = obs[i];
        conflict.push(i);
      }
    }
  }
  return { possible, forced, conflict };
}

export function spots(cutoff: number, shift: number) {
  // Same 48 fictional individuals in every view. A zero stays unspotted.
  const base = [0, 5, 10, 15, 20].flatMap((v, i) => Array<number>([8, 12, 14, 10, 4][i]).fill(v));
  const scores = base
    .map((_, i) => base[(i * 19) % base.length])
    .map((v) => (v === 0 ? 0 : Math.max(0, v + shift)));
  const visible = scores.filter((v) => v >= cutoff);
  return {
    scores,
    count: visible.length,
    frequency: visible.length / scores.length,
    mean: visible.length ? sum(visible) / visible.length : null,
  };
}

export type Origin = "Aa × Aa" | "AA × aa" | "aa × AA";
export type Expression = "双份表达" | "仅母源" | "仅父源";

// At the first locus only, a silenced or a lowercase copy contributes zero.
// Other loci have independent Aa × Aa segregation, with equal additive effects.
export function heights(loci: number, cross: Origin, expression: Expression, spread: number) {
  const mother = cross === "Aa × Aa" ? 0.5 : cross === "AA × aa" ? 1 : 0;
  const father = 1 - mother;
  const m = expression === "仅父源" ? 0 : mother,
    f = expression === "仅母源" ? 0 : father;
  const first = [(1 - m) * (1 - f), m * (1 - f) + f * (1 - m), m * f];
  const other = binomial(2 * (loci - 1));
  const doses = seq(2 * loci + 1).map((k) => sum(first.map((v, i) => v * (other[k - i] ?? 0))));
  const bins = seq(4 * loci + 2 * spread + 1).map((i) => {
    const value = 40 + i - spread;
    const base = sum(doses.map((v, k) => (value === 40 + 2 * k ? v : 0)));
    const probability = sum(
      doses.map((v, k) => (Math.abs(value - (40 + 2 * k)) <= spread ? v / (2 * spread + 1) : 0)),
    );
    return { value, base, probability };
  });
  const mean = sum(bins.map((b) => b.value * b.probability));
  return { bins, first, doses, mean };
}
