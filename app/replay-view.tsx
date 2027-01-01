import { useState } from "react";
import type { Drill } from "./drill-types.ts";
import { Calculation } from "./calculation.tsx";
import { DataFigure } from "./figure.tsx";
import { StudySketch } from "./sketch-view.tsx";
import { changes, replay, intervalRows } from "./replay.ts";

export function Replay({ q, id }: { q: Drill; id: string }) {
  const scenes = replay(q, id);
  const [at, select] = useState(scenes.length - 1);
  const scene = scenes[at];
  const final = at === scenes.length - 1;
  return (
    <div className="proof" role="group" aria-label="按本题数据复算">
      <div className="replay-top">
        <b>按本题数据复算</b>
        <div className="replay-steps" role="group" aria-label="选择复算图">
          {scenes.map(({ label }, i) => (
            <button key={i} type="button" aria-pressed={at === i} onClick={() => select(i)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {final && q.sketch && <StudySketch data={q.sketch} />}
      <div aria-live="polite">
        {scene.detail && (
          <div className="replay-info">
            <Calculation line={scene.detail} />
            {scene.note && (
              <div>
                <Calculation line={scene.note} />
              </div>
            )}
          </div>
        )}
        <DataFigure frame={scene.frame} key={at} id={final && id === "C01-U01" ? id : undefined} />
      </div>
    </div>
  );
}

type Given = Pick<Drill, "prompt" | "figure">;
export function CompareGivens({ last, q }: { last: Given; q: Given }) {
  const rows = changes(last.figure, q.figure);
  return (
    <details className="compare-givens">
      <summary>与上一题对照{rows.length > 0 && <small> · {rows.length} 项条件有变化</small>}</summary>
      {rows.length > 0 && (
        <table aria-label="比较发生变化的题设条件">
          <thead>
            <tr>
              <th scope="col">条件</th>
              <th scope="col">上一题</th>
              <th scope="col">这道题</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th scope="row">{r.label}</th>
                <td>{r.old}</td>
                <td>{r.now}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p>
        <strong>上一题</strong>
        {last.prompt}
      </p>
      <small>只在本页临时保留上一题的题设。</small>
    </details>
  );
}

export function CompareIntervals({ id, q }: { id: string; q: Given }) {
  const [active, select] = useState(-1);
  const rows = intervalRows(id, q.figure);
  if (!rows) return null;
  const mark = rows[active],
    discrete = id === "C13-U01";
  return (
    <div className="interval-map" role="group" aria-label="把三个区间画在同一条坐标轴上">
      <strong>{discrete ? "每个编号占一格，两端都计入" : "三组区间共用标尺，按连续距离计"}</strong>
      {rows.map(({ label, l, r, start, width }, i) => (
        <button type="button" key={i} aria-pressed={active === i} onClick={() => select(active === i ? -1 : i)}>
          <span>
            {label}　{l}–{r}
            {discrete ? "" : " Mb"}
          </span>
          <span className="interval-axis" aria-hidden>
            <i style={{ left: start + "%", width: width + "%" }} />
            {mark && <b style={{ left: mark.start + "%", width: mark.width + "%" }} />}
          </span>
        </button>
      ))}
      <small role="status">
        {mark
          ? "虚线对应" + mark.label + "的两端。对齐看，其他两段分别覆盖到哪里？"
          : "点一行，把两端的边界投到另外两行。"}
      </small>
    </div>
  );
}
