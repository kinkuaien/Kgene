import { useContext, type ReactNode } from "react";
import { Scene, PanelTools } from "./compare.tsx";
import { ChevronDown, Lightbulb } from "lucide-react";
import katex from "katex";
import { fmt, clamp } from "./math.ts";
export const ink = "#242742",
  green = "#16735f",
  violet = "#5944b5",
  amber = "#a15725",
  gray = "#5d6680",
  blue = "#3465b2",
  red = "#b0384f",
  grid = "#dce0ec";
export type Children = { children: ReactNode };
export function MathLine({ value, small = false }: { value: string; small?: boolean }) {
  // Keep an end condition together. KaTeX still owns the MathML and all
  // fraction/script boxes. Only display equations gain soft line breaks.
  const source = small
    ? value
    : value
        .replace(/\\quad\s*(\([^()]{1,36}\))$/, "\\quad{$1}")
        .replace(/\\q?quad(?![a-zA-Z])/g, "\\allowbreak$&");
  const markup = katex.renderToString(source, {
    strict: false,
    throwOnError: false,
    trust: false,
    displayMode: !small,
    output: "htmlAndMathml",
  });
  return <div className={"formula" + (small ? " inline" : "")} dangerouslySetInnerHTML={{ __html: markup }} />;
}
export function Panel({
  title,
  caption,
  chart,
  controls,
  footer,
  reset,
  wide = false,
}: {
  title: string;
  caption?: ReactNode;
  chart: ReactNode;
  controls?: ReactNode;
  footer?: ReactNode;
  reset?: () => void;
  wide?: boolean;
}) {
  const { preview } = useContext(Scene);
  if (preview) return <div className="chart">{chart}</div>;
  return (
    <section aria-label={title} className={"experiment" + (wide ? " full-chart" : "")}>
      <div className="exp-head">
        <div>
          <h2>{title}</h2>
          {caption && <p>{caption}</p>}
        </div>
        <PanelTools reset={reset} />
      </div>
      <div className={"exp-body" + (!controls ? " solo" : "")}>
        <div className="chart">{chart}</div>
        {controls && <div className="controls">{controls}</div>}
      </div>
      {footer && <div className="exp-footer">{footer}</div>}
    </section>
  );
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  set,
  hint,
  display,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  set: (n: number) => void;
  hint?: string;
  display?: string;
  disabled?: boolean;
}) {
  return (
    <label className="range">
      <span>
        {label}
        <output>
          {display ?? fmt(value, 5)}
          {unit && <small> {unit}</small>}
        </output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{
          backgroundSize:
            (max === min ? 0 : 100 * clamp((value - min) / (max - min), 0, 1)) + "% 5px, 100% 5px",
        }}
        onChange={(e) => set(+e.target.value)}
        aria-label={label}
        aria-valuetext={display ?? value + unit}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function Seg<T extends string | number>({
  values,
  value,
  set,
  label,
  showLabel = false,
  names,
}: {
  values: readonly T[];
  value: T;
  set: (v: T) => void;
  label: string;
  showLabel?: boolean;
  names?: string[];
}) {
  return (
    <div className="seg-wrap">
      {showLabel && <div className="control-title">{label}</div>}
      <div className="seg" role="group" aria-label={label}>
        {values.map((v, i) => (
          <button key={v} aria-pressed={value === v} onClick={() => set(v)}>
            {names?.[i] ?? v}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Select<T extends string | number>({
  values,
  value,
  set,
  label,
  names,
}: {
  values: readonly T[];
  value: T;
  set: (v: T) => void;
  label: string;
  names?: string[];
}) {
  return (
    <label className="select">
      <span className="control-title">{label}</span>
      <select aria-label={label} value={value} onChange={(e) => set(values[e.target.selectedIndex])}>
        {values.map((v, i) => (
          <option value={v} key={v}>
            {names?.[i] ?? v}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
export type Pair = [string, ReactNode, string?];
export function Meters({ items }: { items: Pair[] }) {
  return (
    <dl className="meters">
      {items.map(([key, v, color]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd style={{ color }}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="legend">
      {items.map(([name, color]) => (
        <span key={name}>
          <i style={{ backgroundColor: color }} />
          {name}
        </span>
      ))}
    </div>
  );
}
export function Insight({ children }: Children) {
  return (
    <div className="insight">
      <Lightbulb size={19} />
      <div>{children}</div>
    </div>
  );
}
