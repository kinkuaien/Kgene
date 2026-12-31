import { useMemo, useState } from "react";
import { axisIndex, axisLabel, trace, traceBounds, type NumericTopic, type Contrast } from "./explore-kit.ts";
import { answerLabel } from "./drills.ts";
import type { Calculation } from "./explore-kit.ts";

export function withUnit(q: Calculation) {
  return answerLabel(q) + (q.unit === "%" ? "%" : q.unit ? " " + q.unit : "");
}

// Label both ends in HTML. Labels stay legible even below 360 px and at large text sizes.
export function ResponseLines({ data }: { data: Contrast }) {
  const { series, unit, conditions } = data;
  const ys = series.flatMap(([, a, b]) => [a, b]);
  const lo = Math.min(...ys),
    hi = Math.max(...ys);
  const y = (v: number) => (hi === lo ? 56 : 92 - ((v - lo) / (hi - lo)) * 72);
  return (
    <figure className="response-lines">
      <figcaption>
        {conditions.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </figcaption>
      <svg
        viewBox="0 0 320 112"
        role="img"
        aria-label={series.map(([s, a, b]) => s + " 从 " + a + " 变到 " + b + " " + unit).join("，")}
      >
        {[20, 56, 92].map((t) => (
          <path key={t} d={"M14 " + t + "H306"} stroke="#dce0eb" strokeDasharray="4 4" />
        ))}
        {series.map(([s, a, b], i) => (
          <g key={s} fill={i ? "#13755f" : "#5841b0"}>
            <line
              x1={27}
              x2={293}
              y1={y(a)}
              y2={y(b)}
              stroke={i ? "#13755f" : "#5841b0"}
              strokeWidth={2.8}
              strokeDasharray={i ? "7 3" : undefined}
            />
            {[a, b].map((v, j) =>
              i ? (
                <rect key={j} x={(j ? 293 : 27) - 4} width="8" y={y(v) - 4} height="8" />
              ) : (
                <circle key={j} r={6} cx={j ? 293 : 27} cy={y(v)} />
              ),
            )}
          </g>
        ))}
      </svg>
      {series.map(([s, a, b], i) => (
        <div key={s}>
          <strong>
            {i ? "■" : "●"} {s}
          </strong>
          <span>
            {a} → {b} {unit}
          </span>
        </div>
      ))}
    </figure>
  );
}
const brief = (x: number) => String(+x.toPrecision(5));
export function StudyChart({
  item,
  settings,
  solution,
  onSet,
}: {
  item: NumericTopic;
  settings: number[];
  solution: Calculation;
  onSet: (pos: number, value: number) => void;
}) {
  const [pos, select] = useState(
    Math.max(
      0,
      item.axes.findIndex((a) => "min" in a),
    ),
  );
  const a = item.axes[pos];
  const points = useMemo(() => trace(item, settings, pos), [item, settings, pos]);
  const i = axisIndex(a, settings[pos]);
  const { min, max } = traceBounds(points);
  const isRange = "min" in a;
  const px = (n: number) => (10 + (340 * n) / (points.length - 1)) / 3.6 + "%";
  const py = (v: number) => (min === max ? 60 : 106 - (92 * (v - min)) / (max - min)) / 1.2 + "%";
  return (
    <figure className="study-plot">
      <figcaption>
        <span>{item.metric}</span>
        <strong>{withUnit(solution)}</strong>
      </figcaption>
      <div className="curve-top">
        {item.axes.length > 1 ? (
          <label>
            横轴
            <select aria-label="横轴" value={pos} onChange={(e) => select(+e.target.value)}>
              {item.axes.map((ax, n) => (
                <option value={n} key={n}>
                  {ax.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span>{a.label}</span>
        )}
        <b>{axisLabel(a, settings[pos])}</b>
      </div>
      <div className="curve-field">
        <div className="curve-scale">
          {max === min ? (
            <span>{brief(max)}</span>
          ) : (
            <>
              <span>{brief(max)}</span>
              <span>{brief(min)}</span>
            </>
          )}
        </div>
        <svg
          aria-hidden="true"
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            const col = Math.min(
              points.length - 1,
              Math.max(
                0,
                Math.round(((((e.clientX - box.left) / box.width) * 360 - 10) / 340) * (points.length - 1)),
              ),
            );
            onSet(pos, points[col].value);
          }}
        >
          {[14, 60, 106].map((t) => (
            <line
              key={t}
              x1="0"
              x2="100%"
              y1={t / 1.2 + "%"}
              y2={t / 1.2 + "%"}
              stroke="#d8dcea"
              strokeDasharray="4 4"
            />
          ))}
          {isRange &&
            points
              .slice(1)
              .map(({ result }, n) => (
                <line
                  key={n}
                  x1={px(n)}
                  y1={py(points[n].result)}
                  x2={px(n + 1)}
                  y2={py(result)}
                  stroke="#237960"
                  strokeWidth={2.1}
                />
              ))}
          <line
            x1={px(i)}
            x2={px(i)}
            y1="3%"
            y2="97%"
            stroke="#5841b0"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {points.map(({ result }, n) => (
            <circle
              key={n}
              cx={px(n)}
              cy={py(result)}
              r={i === n ? 5.5 : points.length > 24 ? 1.9 : 3.2}
              stroke={i === n ? "#fff" : "#19765f"}
              strokeWidth={1.6}
              fill={i === n ? "#5841b0" : "#fff"}
            >
              <title>{axisLabel(a, points[n].value) + " → " + withUnit({ ...solution, answer: result })}</title>
            </circle>
          ))}
        </svg>
        <div className="curve-endpoints">
          <span>{axisLabel(a, points[0].value)}</span>
          <span>{axisLabel(a, points.at(-1)!.value)}</span>
        </div>
      </div>
      <p>
        点图切换{a.label}。{item.axes.length > 1 ? "其余条件保持不变。" : ""}
        {!isRange ? "各点按选项顺序排列。" : "圆点表示可选值。"}
      </p>
    </figure>
  );
}
