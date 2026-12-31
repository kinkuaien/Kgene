import { seq, clamp } from "./math.ts";

// 只演示预设的课堂情境。计数参数均取控件可选的离散值。
export function baseCounts(bp: number, gcPercent: number) {
  const gc = Math.round((bp * gcPercent) / 100);
  const at = bp - gc;
  return { at, gc, total: 2 * bp, bonds: 2 * at + 3 * gc };
}

export function chromatinSpan(cores: number, linker: number) {
  const wrapped = cores * 147,
    free = (cores - 1) * linker;
  return { wrapped, free, bp: wrapped + free, histones: cores * 8 };
}

// fraction 表示该带的分子占比。density 是双链中重材料的相对含量，轻端为 0。
export type Band = { density: number; fraction: number };
export function densityModels(round: number) {
  const total = 2 ** round;
  const mixed = round === 0 ? 0 : 2;
  const light = round === 0 ? 0 : total - mixed;
  const semi =
    round === 0
      ? [{ density: 1, fraction: 1 }]
      : [
          { density: 0.5, fraction: mixed / total },
          { density: 0, fraction: light / total },
        ];
  const intact = [
    { density: 1, fraction: 1 / total },
    { density: 0, fraction: 1 - 1 / total },
  ];
  const dispersed = [{ density: 1 / total, fraction: 1 }];
  return {
    total,
    mixed,
    light,
    heavyStrandShare: 1 / total,
    lanes: [intact, semi, dispersed].map((lane) => lane.filter((b) => b.fraction > 0)),
  };
}

export function transcriptLengths(exonIncluded: boolean) {
  // 两端外显子包含未翻译区。只计模板对应的区段。
  const parts = [75, 60, 45, 60, 90];
  const primary = parts.reduce((sum, n) => sum + n, 0);
  const retained = exonIncluded ? [0, 2, 4] : [0, 4];
  const mature = retained.reduce((sum, i) => sum + parts[i], 0);
  return { parts, retained, primary, mature, removed: primary - mature };
}

export function translationFrame(stage: number) {
  // 固定的三残基短肽。每行分别记录P位密码子序号、肽链长度、所连位点、新到的底物。
  const states = [
    [0, 1, "P", ""],
    [0, 1, "P", "甘"],
    [0, 2, "A", ""],
    [1, 2, "P", ""],
    [1, 2, "P", "丝"],
    [1, 3, "A", ""],
    [2, 3, "P", ""],
    [2, 3, "P", "释放因子"],
    [2, 3, "游离", ""],
  ] as const;
  const [offset, residues, site, incoming] = states[stage];
  return { offset, residues, site, incoming, bonds: residues - 1 };
}

export function lineageAt(generation: number, ancestor: number) {
  const size = 2 ** generation;
  const start = clamp(ancestor, 0, size - 1);
  const affected = 16 / size;
  return { start, affected, copies: affected / 32, share: affected / 16 };
}

// 数字是原有位置的编号。0 只表示额外位置，不表示某个真实核苷酸。
export function framePositions(version: number) {
  const original = seq(12).map((i) => i + 1);
  const extra = [0, 1, 3, 1][version];
  const skip = version === 3 ? 8 : -1;
  const positions = [
    ...original.slice(0, 3),
    ...seq(extra).map(() => 0),
    ...original.slice(3).filter((n) => n !== skip),
  ];
  const groups = seq(Math.ceil(positions.length / 3)).map((i) => positions.slice(i * 3, i * 3 + 3));
  return {
    original,
    positions,
    groups,
    delta: positions.length - original.length,
    aligned: positions.length % 3 === 0,
  };
}

export function branchFates(restored: boolean) {
  const pairs = restored
    ? [["C·G"], ["C·G", "C·G"], ["C·G", "C·G", "C·G", "C·G"]]
    : [["U·G"], ["U·A", "C·G"], ["U·A", "T·A", "C·G", "C·G"]];
  return pairs;
}

// 所有谱系初始各占一个祖细胞。拷贝数历史和增殖倍数是两个独立的课堂变量。
export function cloneHistory(round: number, uneven: boolean, unstable: boolean) {
  const history = [
    [8, 8, 8, 8, 8],
    [8, 8, 9, 9, 9],
    [8, 7, 7, 7, 6],
    [8, 8, 8, 9, 10],
  ];
  const families = history.map((track, i) => ({
    repeats: unstable ? track[round] : 8,
    count: (uneven && i === 1 ? 3 : 2) ** round,
  }));
  const total = families.reduce((a, b) => a + b.count, 0);
  return {
    families,
    total,
    distinct: new Set(families.map((f) => f.repeats)).size,
    secondShare: families[1].count / total,
  };
}

// 抽象的单向路径，有五个物质节点和四个连接。编号 i 的连接从 i 通向 i+1。
export function pathway(first: number, second: number | null) {
  const blocks = second === null ? [first] : [first, second];
  const stop = Math.min(...blocks);
  const beyond = Math.max(...blocks) + 1;
  return {
    blocks,
    stop,
    beyond,
    reachable: seq(5).map((i) => i <= stop),
    bypass: seq(5).map((i) => i >= beyond),
  };
}
