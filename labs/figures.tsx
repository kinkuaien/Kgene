import type { ReactNode } from "react";
import { grid, gray, ink, violet, blue, green, amber, red } from "./ui.tsx";
import { clamp, fmt, percent, seq } from "./math.ts";
export const colors = [violet, green, amber, blue, red, "#6b7c29"];
export function Bars({
  values,
  labels,
  limit = 1,
  f = percentSimple,
  palette = colors,
  compact = false,
}: {
  values: number[];
  labels: string[];
  limit?: number;
  f?: (v: number, i: number) => string;
  palette?: string[];
  compact?: boolean;
}) {
  return (
    <div className={"gen-bars" + (compact ? " compact" : "")}>
      {values.map((v, i) => (
        <div key={i} className="lbar">
          <span>{labels[i]}</span>
          <div className="bar-track">
            <i
              style={{
                width: percent(clamp(v / (limit || 1), 0, 1), 4),
                backgroundColor: palette[i % palette.length],
              }}
            />
          </div>
          <b>{f(v, i)}</b>
        </div>
      ))}
    </div>
  );
}
const percentSimple = (v: number) => percent(v, 2);
export function Figure({
  label,
  children,
  h = 215,
  w = 450,
  plain = false,
}: {
  label: string;
  children: ReactNode;
  h?: number;
  w?: number;
  plain?: boolean;
}) {
  return (
    <div className={"plot-box" + (plain ? " plot-clear" : "")}>
      <svg
        role="img"
        aria-label={label}
        viewBox={"0 0 " + w + " " + h}
        fontSize={17}
        fill={ink}
        textAnchor="middle"
      >
        {children}
      </svg>
    </div>
  );
}
export function LineChart({
  series,
  label,
  top = 1,
  xLabel = "世代",
  bottom = 0,
  prob = true,
  xStart = 0,
  xStep = 1,
  highlight = 0,
}: {
  series: number[][];
  label: string;
  top?: number;
  bottom?: number;
  xLabel?: string;
  prob?: boolean;
  xStart?: number;
  xStep?: number;
  highlight?: number;
}) {
  const max = series[0].length - 1;
  const y = (v: number) => 191 - (166 * (v - bottom)) / (top - bottom),
    x = (i: number) => 62 + (366 * i) / Math.max(1, max);
  const ticks = [...new Set(seq(5).map((t) => Math.round((t * max) / 4)))];
  return (
    <Figure label={label} h={241} w={450}>
      {seq(5).map((i) => {
        const v = bottom + ((top - bottom) * i) / 4;
        return (
          <g key={i}>
            <path d={"M62 " + y(v) + "H428"} stroke={grid} strokeWidth={1.4} />
            <text x={53} y={y(v) + 5} fill={gray} fontSize={15} textAnchor="end">
              {prob ? percent(v) : fmt(v, 2)}
            </text>
          </g>
        );
      })}
      {ticks.map((i) => (
        <text key={i} x={x(i)} y={212} fill={gray} fontSize={15}>
          {fmt(xStart + i * xStep, 2)}
        </text>
      ))}
      <text x={245} y={235} fontSize={15} fill={gray}>
        {xLabel}
      </text>
      {series.map((points, k) => (
        <g
          key={k}
          stroke={colors[k % colors.length]}
          opacity={k === highlight || series.length <= 3 ? 1 : 0.72}
        >
          <polyline
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={k === highlight ? 3.4 : 2.5}
            strokeDasharray={k % 3 === 1 ? "8,6" : k % 3 === 2 ? "3,5" : undefined}
            fill="none"
            points={points.map((v, i) => x(i) + "," + y(v)).join(" ")}
          />
          {points.map((v, i) =>
            i % Math.max(1, Math.ceil(max / 8)) === 0 || i === max ? (
              <circle key={i} cx={x(i)} cy={y(v)} r={i === max ? 4 : 2.7} fill={colors[k % colors.length]} />
            ) : null,
          )}
        </g>
      ))}
    </Figure>
  );
}
export function Columns({
  labels,
  values,
  active,
  onPick,
  display,
  scaleMax = 0,
  labelUnit = "",
  axis = "类别",
  tone = violet,
}: {
  labels: string[];
  values: number[];
  active: number;
  onPick: (i: number) => void;
  display?: (v: number) => string;
  axis?: string;
  tone?: string;
  scaleMax?: number;
  labelUnit?: string;
}) {
  const max = Math.max(...values, scaleMax, 1e-9);
  return (
    <div>
      <div className="columns" role="group" aria-label={axis}>
        {values.map((v, i) => (
          <button
            key={i}
            type="button"
            aria-label={labels[i] + labelUnit + "，" + (display ? display(v) : percent(v, 3))}
            aria-pressed={i === active}
            onClick={() => onPick(i)}
          >
            <span>
              <i style={{ height: percent(v / max, 4), background: i === active ? tone : "#c7c1e9" }} />
            </span>
            <small>{labels[i]}</small>
          </button>
        ))}
      </div>
      <small className="chart-label">{axis}　·　点按柱子查看数值</small>
    </div>
  );
}
