import { clamp, seq, sum } from "./math.ts";

// 课堂中的二态模型忽略漏表达，两个正常操纵位点共享同一个阻遏蛋白池。
export function cisTrans(protein: number, resistant: number, induced: number) {
  const active = protein === 2 || (protein === 1 && induced === 0);
  return { active, blocked: [1, 2].map((copy) => active && resistant !== copy) };
}

export function sugars(lactose: number, glucose: number) {
  const blocked = !lactose;
  const activated = !glucose;
  return { blocked, activated, level: blocked ? 0 : activated ? 2 : 1 };
}

// 周期足够长的稳态。每分钟到达主读框的核糖体都能完成，无排队或脱落。
export function translation(scans: number, diverted: number, seconds: number) {
  const complete = (scans * (100 - diverted)) / 100;
  return { complete, occupied: (complete * seconds) / 60 };
}

export function silence(rnaRemaining: number, translationRemaining: number, matches: boolean) {
  const rna = matches ? rnaRemaining : 100;
  const yieldPerRNA = matches ? translationRemaining : 100;
  return { rna, yieldPerRNA, protein: (rna * yieldPerRNA) / 100 };
}

// 每个二元组表示一个双链分子在同一对称 CpG 的两个目标 C。
export function methylation(rounds: number, maintained: number) {
  let copies = [[1, 1]];
  for (let r = 1; r <= rounds; r++) {
    copies = copies.flatMap(([a, b]) => [
      [a, r <= maintained ? a : 0],
      [r <= maintained ? b : 0, b],
    ]);
  }
  const full = copies.filter(([a, b]) => a + b === 2).length;
  const half = copies.filter(([a, b]) => a + b === 1).length;
  return {
    copies,
    full,
    half,
    bare: copies.length - full - half,
    marked: (full * 2 + half) / (copies.length * 2),
    any: (full + half) / copies.length,
  };
}

export function corePosition(center: number, site = 200) {
  const left = center - 73,
    right = center + 73;
  return { left, right, covered: site >= left && site <= right };
}

export function binding(circles: number, sites: number, molecules: number, colocated: boolean) {
  const capacity = circles * sites;
  const bound = colocated ? Math.min(capacity, molecules) : 0;
  return { capacity, bound, free: molecules - bound };
}

export function transposition(start: number, events: number, mode: number) {
  // 单纯切出不补回。转座本身带来的净增与细胞分裂无关。
  const retained = mode === 0 ? 0 : events;
  return { retained, empty: events - retained, total: start + retained };
}

export function cointegrates(total: number, joined: number, resolved: number) {
  const entered = clamp(joined, 0, total);
  const separated = clamp(resolved, 0, entered);
  const linked = entered - separated;
  return {
    original: total - entered,
    linked,
    separated,
    molecules: 2 * total - linked,
    copies: total + entered,
  };
}

// 一粒籽粒分成 4 个不重叠的象限，每个恢复克隆有 1 至 64 个末代细胞。
export function mosaic(rounds: number, events: number, visible: boolean) {
  const size = 2 ** rounds,
    count = visible ? events : 0;
  const cells = seq(256).map((i) => {
    const x = i % 16,
      y = Math.floor(i / 16);
    const quadrant = (x >= 8 ? 1 : 0) + (y >= 8 ? 2 : 0);
    const region = [0, 2, 3, 1][quadrant];
    const dx = (x % 8) - 3.5,
      dy = (y % 8) - 3.5;
    return { x, y, region, distance: dx * dx + dy * dy };
  });
  // 以距中心的次序取格子，保证每个克隆的面积准确且为一块。
  const painted = new Set<number>();
  for (let k = 0; k < count; k++) {
    cells
      .filter((c) => c.region === k)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, size)
      .forEach((c) => painted.add(16 * c.y + c.x));
  }
  return { cells, painted, size, count, share: painted.size / 256 };
}

export function recombination(span: number, repeat: number, inverted: boolean) {
  const original = 3 + 2 * repeat + span + 4;
  const lost = inverted ? 0 : span + repeat;
  return { original, lost, linear: original - lost };
}

export function transcript(keepMiddle: boolean, reverse: boolean) {
  const blocks = [
    [51, 170],
    [291, 370],
    [491, 650],
  ];
  const lengths = blocks.map(([a, b]) => b - a + 1);
  const span = blocks[2][1] - blocks[0][0] + 1;
  const order = keepMiddle ? [0, 1, 2] : [0, 2];
  if (reverse) order.reverse();
  const mature = sum(order.map((i) => lengths[i]));
  return { blocks, lengths, span, order, mature, removed: span - mature };
}

// 树末端编号顺序，先复制时为甲α、乙α、甲β、乙β，后复制时为甲α、甲β、乙。
export function ancestor(earlyDuplication: boolean, a: number, b: number) {
  if (a === b) return null;
  const siblings = earlyDuplication ? Math.floor(a / 2) === Math.floor(b / 2) : a !== 2 && b !== 2;
  const duplication = earlyDuplication ? !siblings : siblings;
  return { siblings, duplication };
}

// 只限制前两处可变片段。其余三处独立，首段由两个启动子二选一。
export function splice(mask: number, mode: number, promoter: number) {
  const allowed = (m: number) =>
    mode === 0 || (mode === 1 ? (m & 3) === 0 || (m & 3) === 3 : (m & 3) === 1 || (m & 3) === 2);
  const chosen = allowed(mask) ? mask : (mask & ~3) | (mode === 1 ? 3 : 1);
  const indices = seq(5).filter((i) => chosen & (1 << i));
  const count = 2 * seq(32).filter(allowed).length;
  const sizes = [30, 45, 60, 75, 90];
  return { chosen, indices, count, sizes, nt: (promoter ? 120 : 90) + sum(indices.map((i) => sizes[i])) + 150 };
}

export function chooseExon(mask: number, mode: number, index: number) {
  const next = mask ^ (1 << index);
  return mode !== 0 && index < 2 ? next ^ (1 << (1 - index)) : next;
}

export const markers = [3, 6, 9, 12];
export function intersection(intervals: number[][]) {
  const left = Math.max(...intervals.map((i) => i[0]));
  const right = Math.min(...intervals.map((i) => i[1]));
  const empty = right < left;
  return {
    left,
    right,
    empty,
    length: empty ? 0 : right - left,
    candidates: markers.filter((x) => left <= x && x <= right),
  };
}

// 人工设置的等距分箱背景，非实测 Hi-C 转换公式。偏离背景的信号按无向对记录。
export function contact(i: number, j: number, enriched: number, gain: number) {
  const distance = Math.abs(i - j);
  const baseline = [120, 60, 30, 20, 15, 12][distance];
  const ratio = Math.min(i, j) === 0 && Math.max(i, j) === enriched ? gain : 1;
  return { baseline, ratio, observed: baseline * ratio };
}

export function parentalLoss(loss: number, restricted: boolean) {
  const paternal = loss === 1 ? 0 : 1,
    maternal = loss === 2 ? 0 : 1;
  return { paternal, maternal, a: 80 * paternal, b: restricted ? 60 * maternal : 30 * (maternal + paternal) };
}

export function steadyState(rna: number, production: number, decay: number) {
  const synthesis = (rna * production) / 100;
  return { synthesis, protein: (synthesis * 100) / decay };
}
