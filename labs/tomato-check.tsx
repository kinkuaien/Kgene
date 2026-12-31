import { useState } from "react";
import { Columns } from "./figures.tsx";
import { Seg, Range } from "./ui.tsx";
import { tomatoStats, tomatoCounts } from "./quantitative-math.ts";

const maximum = Math.max(...tomatoCounts.F1, ...tomatoCounts.F2);

export function TomatoCheck() {
  const [generation, choose] = useState<"F1" | "F2">("F1");
  const [mode, select] = useState<"sample" | "set">("sample");
  const [index, pick] = useState(6);
  const sample = mode === "sample";
  const { weights, counts, n, total, mean, ss, deviations, divisor, variance, sd } = tomatoStats(
    generation,
    sample,
  );
  return (
    <details className="tomato">
      <summary>按第 12 页的果重频数表复算</summary>
      <div className="tomato-controls">
        <Seg
          label="番茄世代"
          values={["F1", "F2"] as const}
          names={["F₁ · 52 株", "F₂ · 72 株"]}
          value={generation}
          set={choose}
        />
        <Seg
          label="方差分母"
          values={["sample", "set"] as const}
          names={["除以 n − 1", "除以 n"]}
          value={mode}
          set={select}
        />
      </div>
      <div className="tomato-plot">
        <div className="tomato-counts" aria-hidden="true">
          {counts.map((count, i) => (
            <small key={weights[i]} data-active={i === index || undefined}>
              {count}
            </small>
          ))}
        </div>
        <Columns
          axis="上方为株数，下方为果重（盎司）"
          labels={weights.map(String)}
          values={counts}
          onPick={pick}
          active={index}
          display={(v) => v + " 株"}
          labelUnit=" 盎司"
          scaleMax={maximum}
        />
      </div>
      <div className="tomato-scroll">
        <Range
          label="选取果重"
          value={weights[index]}
          unit=" 盎司"
          min={weights[0]}
          max={weights[weights.length - 1]}
          set={(x) => pick(x - weights[0])}
        />
      </div>
      <p className="tomato-focus" aria-live="polite">
        果重为 {weights[index]} 盎司的有 <b>{counts[index]} 株</b>，这一档贡献的离均差平方和为{" "}
        {deviations[index].toFixed(4)} 平方盎司。
      </p>
      <ol>
        <li>
          各档果重乘以株数再相加，除以总株数，均值为 {total} ÷ {n} ≈ {mean.toFixed(4)} 盎司。
        </li>
        <li>各档果重与均值的差先平方，再乘以该档株数，合计为 {ss.toFixed(4)} 平方盎司。</li>
        <li>
          {sample ? "样本方差" : "这批植株的方差"}约为 {ss.toFixed(4)} ÷ {divisor} ≈ {variance.toFixed(4)}{" "}
          平方盎司。
        </li>
        <li>
          开平方得标准差 <strong>{sd.toFixed(4)} 盎司</strong>，保留两位小数为{" "}
          <strong>{sd.toFixed(2)} 盎司</strong>。
        </li>
      </ol>
      <p className="tomato-hint">
        {sample
          ? "本题用样本估计总体方差，分母取 n − 1。试着切换世代，观察均值相近时两端的株数。"
          : "如果只描述表中这批植株，分母可取 n。离均差平方和不变，分母增大，算出的标准差会略小。"}
      </p>
    </details>
  );
}
