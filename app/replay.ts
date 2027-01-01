import { allPitfallsMatch } from "./drills.ts";
import type { Drill } from "./drill-types.ts";
import { fitCounts } from "../labs/mendel-math.ts";
import { bars, table, type Frame } from "./frame-kit.ts";
import type { Diagram } from "./variant-kit.ts";
import { displayPoint, pointReason } from "./guide.ts";

type Scene = { label: string; frame: Frame; detail?: string; note?: string };
// Only called inside an already revealed solution. Re-use the exact random
// draw. Guide rows are indices into the givens and never into the proof.
export function replay(q: Drill, id: string) {
  const scenes: Scene[] = [{ label: "题设", frame: q.figure }];
  if (q.stepFigures?.length) {
    const end = q.stepFigures.length - 1;
    for (const [i, frame] of q.stepFigures.entries()) {
      if (i === end && JSON.stringify(frame) === JSON.stringify(q.proof)) continue;
      scenes.push({ label: "第 " + (i + 1) + " 步", frame, detail: q.steps[i] });
    }
  } else {
    for (const [i, p] of (q.guide ?? []).entries()) {
      scenes.push({
        label: "试算 " + (i + 1),
        frame: { ...q.figure, focus: p.rows },
        detail: p.ask + "　" + displayPoint(p),
        note: pointReason(p),
      });
    }
  }
  const extra = contributions(id, q);
  if (extra) scenes.push(extra);
  if (q.proof) scenes.push({ label: "结果", frame: q.proof });
  return scenes;
}

export type Difference = { label: string; old: string; now: string };
function givens(d: Diagram) {
  const rows = new Map<string, { label: string; value: string }>();
  for (const [label, value] of d.items) {
    let n = 0;
    while (rows.has(label + "\0" + n)) n++;
    const suffix = d.unit ? (d.unit === "%" ? "" : " ") + d.unit : "";
    rows.set(label + "\0" + n, { label, value: String(value) + suffix });
  }
  return rows;
}
// Match each occurrence of a label separately. Changes in the order or
// presence of observations cannot shift subsequent values into the wrong row.
export function changes(old: Diagram, now: Diagram): Difference[] {
  const a = givens(old),
    b = givens(now);
  return [...new Set([...b.keys(), ...a.keys()])].flatMap((k) => {
    const x = a.get(k),
      y = b.get(k);
    if (x?.value === y?.value) return [];
    return [{ label: (y ?? x)!.label, old: x?.value ?? "未列", now: y?.value ?? "未列" }];
  });
}

// Draw boundaries in coordinate space. A single base at p occupies a whole
// position [p,p+1). A physical distance, by contrast, ends exactly at p.
export function intervalRows(id: string, d: Diagram) {
  if (id !== "C13-U01" && id !== "C13-U05") return;
  const v = d.items.map((x) => Number(x[1]));
  if (v.length !== 6 || !v.every(Number.isFinite)) return;
  const count = id === "C13-U01";
  const labels = count ? ["首段", "中段", "末段"] : ["甲", "乙", "丙"];
  const from = Math.min(...v),
    to = Math.max(...v) + Number(count);
  if (to <= from) return;
  return labels.map((label, i) => {
    const l = v[2 * i],
      r = v[2 * i + 1];
    return {
      label,
      l,
      r,
      start: (100 * (l - from)) / (to - from),
      width: (100 * (r - l + Number(count))) / (to - from),
    };
  });
}
function contributions(id: string, q: Drill): Scene | undefined {
  if (!["C02-U06", "C02-U06/example", "C02-U06/q0"].includes(id)) return;
  const obs = q.figure.items.map((x) => Number(x[1]));
  const weights = id === "C02-U06" ? [3, 1] : id.endsWith("example") ? [9, 3, 3, 1] : [1, 1, 1, 1];
  const fit = fitCounts(obs, weights, false)!;
  if (obs.length === 2) {
    const square = (obs[0] - fit.expected[0]) ** 2;
    return {
      label: "逐格贡献",
      detail: "紫花与白花的偏差方向相反，偏差平方都是 " + square + "。",
      note: "白花的期望数只有紫花的三分之一，同样的偏差平方除过去，白花的贡献就是紫花的三倍。图中数值保留四位小数，求和时保留原值。",
      frame: bars(
        "白花和紫花的贡献相差几倍？",
        "",
        q.figure.items.map(([label], i) => [label, Number((square / fit.expected[i]).toFixed(4))]),
      ),
    };
  }
  return {
    label: "逐格贡献",
    detail: "各格贡献 = (实测 − 期望)² ÷ 期望。",
    note: "同样大的偏差，期望数越小，贡献越大。表中贡献只显示四位小数，求和时保留原值。",
    frame: table(
      "每格的偏差平方都除以该格的期望数",
      ["实测", "期望", "贡献"],
      q.figure.items.map(([label, v], i) => {
        const e = fit.expected[i];
        return [label, [v, e, ((Number(v) - e) ** 2 / e).toFixed(4)]];
      }),
    ),
  };
}

// Only after the solution. These checks concern the data, never a guess
// about which method the learner actually used.
const coincidences: Record<string, string> = {
  "C01-U01/q1": "这次两栏株数相同。即使把 AA 和 Aa 两栏认反，比例也都是一半。再看一次，哪一栏的亲本能传出 a？",
  "C02-U06":
    "这组偏差很小，单看某一格的贡献也可能落入允许误差。点「逐格贡献」，把两项都加上，最后再取两位小数。",
  "C02-U06/q0":
    "这次每格都恰好等于期望数，所有偏差都为零。下一题再检查分母，每格的偏差平方都要除以该格的期望数。",
  "C02-U08": "两个转盘这次都给出 25%，相乘恰好是 1/16。再换一组时，需要从转盘各读一次概率。",
  "C03-U03/q0":
    "这次两册张数相同，按张数加权和直接取平均得到同一个值。如果乙册的张数翻倍，抽到乙册的机会会变成多少？",
  "C03-U04/extension": "丙群的 3 张卡刚好能配出 3 对。换成 4 张就有 6 对。已知配对数，还需要倒推卡片数。",
  "C03-U05/extension":
    "甲乙两组外显率相同，合并后的数值才恰好也等于乙组。只问乙组时，先从有斑总数中扣掉甲组有斑的个体数，再除以乙组总数。",
  "C05-U01":
    "目标所需的是重组型配子，这次重组率恰好为零。只求单方概率和两方相乘都会得到零。再换一题时，双亲需要各给出一份目标配子。",
  "C05-U06/x-map-length":
    "重组率为零时，Haldane 图距也为零。把重组率的百分数直接当图距，在这里碰巧得到相同数值。",
  "C05-U06/x-map-rate": "两段图距都是零，首尾重组率也为零。换成非零区间，先把图距相加，再算首尾重组率。",
  "C14-U07/extension":
    "这次两组紫花比例之比与优势比保留两位小数后相同。检查每组分母。算优势时除以白花数，算比例时除以全组花数。",
  "C15-U06/example":
    "两组恰好一组高于阈值、一组低于阈值。把比较方向颠倒也会数到一组。请对着表确认越过阈值的是哪一组。",
  "C15-U07/q2":
    "左右旋幼螺总数恰好相等。按窝数算的 2/4 也得到 50%，但这里抽取的是幼螺，应该用四窝的幼螺总数作分母。",
  "C17-U04/extension": "一张签就能满足落空概率的上限，按整组取也只需一组。题目要求报组数，一组实际抽两张。",
};
export function drawInsight(id: string, q: Drill) {
  if (coincidences[id] && allPitfallsMatch(q)) return coincidences[id];
  const v = q.figure.items.map((x) => Number(x[1]));
  switch (id) {
    case "C07-U05":
      if (v[0] === v[1])
        return "本次仅甲、仅乙的条数恰好相等。即使把条件倒过来，数值也会巧合地相同。分母仍要按题意数带乙的记录。";
      break;
    case "C07-U06":
      if (v[3] === 0)
        return "这次没有两边都变色的行。换成有重叠的记录时，左右相加会把重叠行算两次。题目只要恰好一边变色的行，所以两次都要扣掉。";
      break;
    case "C08-U02":
      if (v[2] === 0) return "本组异型记录恰好没有缺项。如果有缺项，还要从异型记录里扣除那些不能判读的卡。";
      break;
    case "C09-U03":
      return `也可以只数保留的三段。甲、丙、丁合计 ${v[0]} + ${v[2]} + ${v[3]} = ${v[0] + v[2] + v[3]} 个核苷酸，内含子从一开始就没有计入。`;
    case "C11-U08/example":
      if (v[2] === 100)
        return "本组圆片恰好有 100 枚。能放进的枚数与百分号前的数相同。若换成别的总数，仍须用能放进的枚数除以圆片总数，再换成百分数。";
      break;
    case "C12-U05/example":
      return `线性部分只留下甲、一份重复和丙，合计 ${v[0]} + ${v[1]} + ${v[4]} = ${v[0] + v[1] + v[4]} kb。乙区在分离的部分里，所以改变乙区长度不会改变线性部分的长度。`;
    case "C13-U05/extension":
      return "区间包含端点。若恰好没有候选点压在共同范围的端点上，使用开区间也会碰巧数对。可以再检查等于边界时的判据。";
  }
}
