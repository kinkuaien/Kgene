import { binomial, clamp, cross, sample, seeded, seq, sum } from "./math.ts";

// Each effective plastid unit in an egg is an independent draw in this toy model.
export function leafCohort(pGreen: number, units: number, seed: number) {
  const p = clamp(pGreen, 0, 1);
  const n = clamp(Math.round(units), 1, 10);
  const probabilities = binomial(n, p);
  const expected = [probabilities[n], sum(probabilities.slice(1, n)), probabilities[0]];
  const rng = seeded(seed);
  const draws = seq(24).map(() => sample(n, p, rng));
  const observed = [0, 0, 0];
  for (const k of draws) observed[k === n ? 0 : k === 0 ? 2 : 1]++;
  return { expected, observed, draws, n };
}

// Stylised tetrads shown without spore order. An ordered 2:2 is not assumed.
export function fungalRecords(slowMaternal: boolean, shift: number) {
  const nuclear = seq(4).map((i) => (i + shift) % 4 < 2);
  return { nuclear, cytoplasmic: seq(4).map(() => slowMaternal) };
}

export function cmsModel(freqR: number, freqS: number) {
  const weights = binomial(2, clamp(freqR, 0, 1)).reverse();
  const s = clamp(freqS, 0, 1);
  const rows = [weights.map((w) => w * (1 - s)), weights.map((w) => w * s)];
  return { rows, sterile: rows[1][2] };
}

export function tissue(load: number, threshold: number) {
  const amount = clamp(load, 0, 100),
    limit = clamp(threshold, 0, 100);
  return { amount, limit, delta: amount - limit, expressed: amount > limit };
}

export const shellGenotypes = ["DD", "Dd", "dd"] as const;
export type ShellGenotype = (typeof shellGenotypes)[number];
export type ShellCohort = { right: number[]; left: number[]; genotypes: number[] };
function shellOffspring(mothers: number[], sire?: ShellGenotype): ShellCohort {
  const right = [0, 0, 0],
    left = [0, 0, 0];
  shellGenotypes.forEach((maternal, i) => {
    const row = maternal === "dd" ? left : right;
    for (const { g } of cross(maternal, sire ?? maternal)) {
      row[shellGenotypes.indexOf(g as ShellGenotype)] += mothers[i] / 4;
    }
  });
  return { right, left, genotypes: right.map((v, i) => v + left[i]) };
}
// After the parental cross, each egg parent self-fertilises and contributes equally.
export function shellLineage(mother: ShellGenotype, sire: ShellGenotype) {
  const f1 = shellOffspring(
    shellGenotypes.map((g) => Number(g === mother)),
    sire,
  );
  const f2 = shellOffspring(f1.genotypes);
  return [f1, f2, shellOffspring(f2.genotypes)];
}

// Relative units in a schematic early embryo. The temporal series have separate scales.
export const transitionStages = [
  { label: "卵内储备", maternal: 100, zygotic: 0, bcd: 0, cad: 0 },
  { label: "开始翻译", maternal: 93, zygotic: 5, bcd: 65, cad: 70 },
  { label: "梯度建立", maternal: 78, zygotic: 28, bcd: 100, cad: 100 },
  { label: "共同调控", maternal: 43, zygotic: 65, bcd: 70, cad: 75 },
  { label: "合子为主", maternal: 12, zygotic: 94, bcd: 28, cad: 48 },
] as const;
export function maternalSignals(stage: number, x: number, repress: boolean) {
  const s = transitionStages[clamp(Math.round(stage), 0, transitionStages.length - 1)];
  const b = s.bcd * Math.exp(-3 * clamp(x, 0, 1));
  return { bcd: b, cad: s.cad / (1 + (repress ? b / 20 : 0)) };
}

export function signalAt(front: number, position: number) {
  return (Math.max(0, front) * (100 - clamp(position, 0, 100))) / 100;
}
export function responseEdge(front: number, threshold: number): number | null {
  if (threshold <= 0) return 100;
  if (front < threshold) return null;
  return (100 * (front - threshold)) / front;
}

export const stages = ["未特化", "已特化", "已决定", "已分化"] as const;
export const contexts = ["原位", "中性环境", "表皮信号"] as const;
export function fate(stage: (typeof stages)[number], context: (typeof contexts)[number]) {
  if (stage === "已决定" || stage === "已分化") return "肌肉";
  if (context === "表皮信号") return "表皮";
  if (context === "中性环境" && stage === "未特化") return "未定";
  return "肌肉";
}

export const patterns = ["连片缺失", "交替缺失", "段内缺失"] as const;
export function segmentMap(kind: (typeof patterns)[number], offset: number) {
  return seq(14).map((i) => {
    if (kind === "段内缺失") return offset === 0 ? "前部保留" : "后部保留";
    const missing = kind === "连片缺失" ? i >= offset && i < offset + 4 : i % 2 === offset;
    return missing ? "缺失" : "完整";
  });
}
export function bodyParts(headLegs: boolean, extraWings: boolean) {
  return {
    head: headLegs ? "腿样附肢" : "触角",
    third: extraWings ? "翅样附肢" : "平衡棒",
    wingPairs: extraWings ? 2 : 1,
    halterePairs: extraWings ? 0 : 1,
  };
}

export const flowerVariants = ["完整", "缺 A", "缺 B", "缺 C"] as const;
export type FlowerState = (typeof flowerVariants)[number];
const organNames = { A: "萼片", AB: "花瓣", BC: "雄蕊", C: "心皮" } as const;
export type Organ = (typeof organNames)[keyof typeof organNames];
export function floralWhorls(variant: FlowerState) {
  return seq(4).map((i) => {
    const outer = variant === "缺 C" || (variant !== "缺 A" && i < 2);
    const mid = variant !== "缺 B" && (i === 1 || i === 2);
    const code = outer ? (mid ? "AB" : "A") : mid ? "BC" : "C";
    return { code, organ: organNames[code], changed: code !== ["A", "AB", "BC", "C"][i] };
  });
}

export function vulvaPattern(center: number, lateral: boolean) {
  return seq(6).map((i) => {
    const cell = i + 3,
      d = Math.abs(cell - center);
    const identity = d === 0 ? "初级" : d === 1 ? (lateral ? "次级" : "待定") : "三级";
    return { cell, d, identity };
  });
}

// One time step per logical transition. Input is a single pulse at t=0.
// Feedback from an active downstream network sustains the upstream state.
export function eyeTrace(pulse: boolean, competent: boolean, feedback: boolean) {
  const trace = [{ up: pulse, down: false }];
  for (let i = 1; i <= 4; i++) {
    const last = trace[i - 1];
    const down = last.up && competent;
    trace.push({ up: feedback && down, down });
  }
  return trace;
}
