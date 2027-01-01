import { Fragment, useState, type CSSProperties } from "react";
import { ArrowRight, MousePointer2 } from "lucide-react";
import { Pea, Seed } from "./flowers.tsx";
import { Rod } from "./chromosome.tsx";
import { Shell } from "./development.tsx";
import type { Square, OutcomeCell, Wheel, Bands, Division } from "./read-detail.ts";
import { DataFigure } from "../app/figure.tsx";
import type { Dots, Field, Flow, Graphic, Lineage, Plot, Ribbon } from "./read-kit.ts";
import { fmt } from "./math.ts";

// Shape, label and stroke keep category and selection distinguishable without hue.
const inks = ["#5942ae", "#126b59", "#8c4a15", "#2b5aa1", "#953b65", "#445169", "#5f687d", "#475e23"];
const washes = ["#ebe6ff", "#d8f1e9", "#ffebd5", "#e3edff", "#f8e5ed", "#e4e8f2", "#f3f5f9", "#e4f2d5"];
const marks = ["●", "■", "▲", "◆", "✚", "✦", "○", "▼"];
function color(tone: number): CSSProperties {
  const k = tone % inks.length;
  return { "--rd-color": inks[k], "--rd-tint": washes[k] } as CSSProperties;
}
function Hint({ children }: { children: string }) {
  return (
    <small className="rd-hint" aria-live="polite">
      <MousePointer2 size={14} aria-hidden />
      {children}
    </small>
  );
}
function Categories({ data }: { data: Dots | Field }) {
  const [selected, set] = useState(-1);
  const isCounts = data.kind === "dots";
  return (
    <>
      <div className="rd-key" role="group" aria-label="按图例突出一类">
        {data.groups.map((g, i) => (
          <button
            key={i}
            type="button"
            style={color(i)}
            aria-pressed={selected === i}
            onClick={() => set(selected === i ? -1 : i)}
          >
            <span aria-hidden>{marks[i]}</span>
            {g}
          </button>
        ))}
      </div>
      <div className="rd-stock">
        {data.rows.map(([label, values], ri) => {
          const points = isCounts ? values.flatMap((n, t) => Array.from({ length: n }, () => t)) : values;
          const text = data.groups
            .map((g, i) => g + " " + (isCounts ? values[i] : values.filter((v) => v === i).length))
            .join("，");
          return (
            <div className="rd-inventory" key={ri}>
              <b>{label}</b>
              <div>
                <div
                  className={isCounts ? "rd-dots" : "rd-cells"}
                  style={
                    isCounts
                      ? undefined
                      : { gridTemplateColumns: "repeat(" + points.length + ", minmax(0,1fr))" }
                  }
                  aria-hidden
                >
                  {!points.length && <small>0</small>}
                  {points.map((t, j) => {
                    const hit = data.kind === "field" && data.focus.some(([r, c]) => r === ri && c === j);
                    return (
                      <span
                        key={j}
                        style={color(t)}
                        title={data.groups[t]}
                        data-faint={selected >= 0 && selected !== t}
                        data-ring={hit}
                      >
                        {marks[t]}
                      </span>
                    );
                  })}
                </div>
                <small className="rd-counts">
                  {text}
                  {!isCounts && (
                    <span className="rd-assist">。依次为{points.map((t) => data.groups[t]).join("、")}</span>
                  )}
                </small>
              </div>
            </div>
          );
        })}
      </div>
      <Hint>
        {selected < 0
          ? "点图例，单独看这一类的分布。"
          : data.groups[selected] +
            "　" +
            data.rows
              .map(
                ([label, v]) => label + " " + (isCounts ? v[selected] : v.filter((t) => t === selected).length),
              )
              .join(" · ")}
      </Hint>
    </>
  );
}

function Ribbons({ data, companion }: { data: Ribbon; companion?: Ribbon }) {
  const [chosen, pick] = useState<number | undefined>();
  const span = Math.max(
    1e-9,
    ...[...data.rows, ...(companion?.rows ?? [])].map(([, pieces]) => pieces.reduce((a, v) => a + v[1], 0)),
  );
  const tones = Array.from(
    new Set(
      data.rows.flatMap(([, pieces]) =>
        pieces.filter(([label, len, t]) => label && len > 0 && t !== 6).map((p) => p[2]),
      ),
    ),
  );
  const seen = data.rows
    .map(([name, pieces]) => [
      name,
      pieces
        .filter(([label, w, t]) => label && w > 0 && t === chosen)
        .map((p) => p[0])
        .join("、"),
    ])
    .filter((a) => a[1]);
  return (
    <>
      <div className="rd-rails">
        {data.rows.map(([label, pieces], r) => {
          const codes = pieces.filter(([s, w, t]) => s && w > 0 && t !== 6);
          return (
            <div className="rd-inventory" key={r}>
              <b>{label}</b>
              <div>
                <div className="rd-scale" aria-hidden>
                  {pieces.map(([s, width, tone, active], j) =>
                    width > 0 ? (
                      <span
                        key={j}
                        style={{ ...color(tone), width: (width / span) * 100 + "%" }}
                        data-gap={tone === 6}
                        data-blank={!s}
                        data-ring={!!active}
                        data-faint={chosen != null && tone !== chosen}
                        title={s}
                        onClick={tone === 6 || !s ? undefined : () => pick(chosen === tone ? undefined : tone)}
                      >
                        <em>{s}</em>
                      </span>
                    ) : null,
                  )}
                </div>
                <div className="rd-labels">
                  {codes.map(([name, , tone, active], j) => (
                    <button
                      type="button"
                      key={j}
                      style={color(tone)}
                      aria-pressed={chosen === tone}
                      data-ring={!!active}
                      aria-label={label + "，" + name + "，第 " + (j + 1) + " 段"}
                      onClick={() => pick(chosen === tone ? undefined : tone)}
                    >
                      <i aria-hidden />
                      {name}
                    </button>
                  ))}
                  {codes.length === 0 && <small>—</small>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {tones.length > 0 && (
        <Hint>
          {chosen === undefined
            ? "点条带下方的名称，对照相同颜色的区段。"
            : seen.map((v) => v.join("　")).join(" · ")}
        </Hint>
      )}
    </>
  );
}

function Pathways({ data }: { data: Flow }) {
  const [sel, set] = useState(-1);
  const clean = (s: string) => (s.endsWith("*") ? s.slice(0, -1) : s);
  return (
    <>
      <div className="rd-routes">
        {data.rows.map(([label, row], i) => (
          <div className="rd-route" key={i}>
            <b>{label}</b>
            <div className="rd-nodes">
              {row.map((name, j) => (
                <Fragment key={j}>
                  {j !== 0 && <ArrowRight size={15} aria-hidden />}
                  <button
                    type="button"
                    data-ring={name.endsWith("*")}
                    data-absent={name === "—"}
                    style={color(name.endsWith("*") ? 1 : i % 2 ? 3 : 0)}
                    aria-label={label + "，第 " + (j + 1) + " 项，" + clean(name)}
                    aria-pressed={sel === j}
                    onClick={() => set(sel === j ? -1 : j)}
                  >
                    {clean(name)}
                  </button>
                </Fragment>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Hint>
        {sel < 0
          ? data.rows.length > 1
            ? "点方框，沿同一列比较各行。"
            : "点方框，查看这一步的前后关系。"
          : data.rows.length > 1
            ? data.rows
                .filter(([, row]) => row[sel] != null)
                .map(([label, r]) => label + "　" + clean(r[sel]))
                .join(" · ")
            : data.rows[0][1]
                .slice(Math.max(0, sel - 1), sel + 2)
                .map(clean)
                .join(" → ")}
      </Hint>
    </>
  );
}

function Pedigree({ data }: { data: Lineage }) {
  const [tip, set] = useState(-1);
  const ancestors: number[] = [];
  for (let i = tip; i >= 0; i = data.nodes[i][1]) ancestors.unshift(i);
  function draw(parent: number): React.JSX.Element | null {
    const children = data.nodes.map(([, p], i) => (p === parent ? i : -1)).filter((i) => i >= 0);
    if (!children.length) return null;
    return (
      <ul>
        {children.map((i) => {
          const [label, , t = 0, marked] = data.nodes[i];
          return (
            <li key={i} data-trace={ancestors.includes(i)}>
              <button
                type="button"
                style={color(t)}
                aria-pressed={i === tip}
                data-ring={!!marked}
                onClick={() => set(tip === i ? -1 : i)}
              >
                {label}
              </button>
              {draw(i)}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <>
      <div className="rd-pedigree">{draw(-1)}</div>
      <Hint>
        {tip < 0 ? "点选一个节点，沿连线回看它的来源。" : ancestors.map((i) => data.nodes[i][0]).join(" → ")}
      </Hint>
    </>
  );
}

function Curve({ data, companion }: { data: Plot; companion?: Plot }) {
  const [hover, set] = useState(data.at);
  const { labels, lines, reference, unit } = data;
  const values = [...lines, ...(companion?.lines ?? [])].flatMap(([, vs]) => vs);
  if (companion?.reference != null) values.push(companion.reference);
  const bottom = Math.min(0, ...values, reference ?? 0),
    top = Math.max(0, ...values, reference ?? 0);
  const span = top - bottom || 1;
  const x = (i: number) => (100 * i) / Math.max(1, labels.length - 1);
  const y = (v: number) => 100 - (100 * (v - bottom)) / span;
  const report =
    labels[hover] + "　" + lines.map(([label, vs]) => label + " " + fmt(vs[hover], 5) + unit).join(" · ");
  return (
    <div className="rd-plot">
      <div className="rd-samples" aria-live="polite">
        <strong>{labels[hover]}</strong>
        {lines.map(([label, vs], i) => (
          <span key={i} style={color(i)}>
            <i aria-hidden>{marks[i]}</i>
            {label}{" "}
            <b>
              {fmt(vs[hover], 5)}
              {unit}
            </b>
          </span>
        ))}
        {reference != null && (
          <span className="rd-ref">
            虚线 {fmt(reference, 5)}
            {unit}
          </span>
        )}
      </div>
      <div className="rd-plane">
        <div className="rd-ticks" aria-hidden>
          <span>{fmt(bottom + span, 4)}</span>
          <span>{fmt(bottom, 4)}</span>
        </div>
        <div className="rd-viewport">
          <div
            className="rd-gridlines"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              set(
                Math.min(
                  labels.length - 1,
                  Math.max(0, Math.round(((e.clientX - box.left) / box.width) * (labels.length - 1))),
                ),
              );
            }}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {[0, 25, 50, 75, 100].map((t) => (
                <line key={t} x1="0" x2="100" y1={t} y2={t} stroke="#dbdeec" />
              ))}
              <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="#858eaa" />
              <line x1={x(hover)} x2={x(hover)} y1="0" y2="100" stroke="#7d729a" />
              {reference != null && (
                <line
                  x1="0"
                  x2="100"
                  y1={y(reference)}
                  y2={y(reference)}
                  stroke="#985220"
                  strokeDasharray="5 4"
                  strokeWidth={2}
                />
              )}
              {lines.map(([, v], i) => (
                <polyline
                  key={i}
                  fill="none"
                  stroke={inks[i]}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                  points={v.map((n, j) => x(j) + "," + y(n)).join(" ")}
                />
              ))}
            </svg>
            {lines.map(([, v], i) =>
              v.map((n, j) => (
                <i
                  key={i + "-" + j}
                  aria-hidden
                  data-large={j === hover}
                  data-shape={i}
                  style={{ left: x(j) + "%", top: y(n) + "%", ...color(i) }}
                />
              )),
            )}
          </div>
        </div>
        <div className="rd-x-labels" aria-hidden>
          <span>{labels[0]}</span>
          <span>{labels.length % 2 === 1 ? labels[(labels.length - 1) / 2] : ""}</span>
          <span>{labels.at(-1)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={labels.length - 1}
          step={1}
          value={hover}
          aria-label="沿曲线读数"
          aria-valuetext={report}
          onChange={(e) => set(+e.currentTarget.value)}
        />
      </div>
      <Hint>点曲线或移动下方滑块读数。读数不会改变上方设定。</Hint>
    </div>
  );
}
export function ReadingGraphic({ graphic: g, companion }: { graphic: Graphic; companion?: Graphic }) {
  let view: React.JSX.Element;
  switch (g.kind) {
    case "square":
      view = <CrossGrid grid={g} />;
      break;
    case "division":
      view = <Cells data={g} />;
      break;
    case "wheel":
      view = <CircleMap data={g} />;
      break;
    case "bands":
      view = <Density data={g} />;
      break;
    case "dots":
    case "field":
      view = <Categories data={g} />;
      break;
    case "ribbon":
      view = <Ribbons data={g} companion={companion?.kind === "ribbon" ? companion : undefined} />;
      break;
    case "lineage":
      view = <Pedigree data={g} />;
      break;
    case "flow":
      view = <Pathways data={g} />;
      break;
    case "plot":
      view = (
        <Curve
          data={g}
          companion={companion?.kind === "plot" && companion.unit === g.unit ? companion : undefined}
        />
      );
      break;
    default: {
      const barFloor =
        g.kind === "bars" && companion?.kind === "bars" && companion.unit === g.unit
          ? Math.max(...companion.items.map(([, v]) => Number(v)))
          : undefined;
      return <DataFigure frame={g} barFloor={barFloor} />;
    }
  }
  return (
    <div className="rd-drawing" role="group" aria-label={g.title}>
      <strong className="rd-subhead">{g.title}</strong>
      {view}
    </div>
  );
}

function CrossGrid({ grid }: { grid: Square }) {
  const [at, pick] = useState(-1);
  const n = grid.cols.length;
  const row = Math.floor(at / n),
    col = at % n;
  const cell = grid.entries[at];
  const message = (x: OutcomeCell, i: number) =>
    grid.rows[Math.floor(i / n)] +
    " 与 " +
    grid.cols[i % n] +
    " 组合成 " +
    x.g +
    "，" +
    x.label +
    (x.excluded ? "，这一格已经排除" : x.selected ? "，这一格符合所选条件" : "");
  return (
    <>
      <div className="rd-square" data-size={n} style={{ "--n": n } as CSSProperties}>
        <small aria-hidden>行＼列</small>
        {grid.cols.map((s, j) => (
          <b key={j} data-hot={col === j}>
            {s}
          </b>
        ))}
        {grid.rows.map((s, i) => (
          <Fragment key={i}>
            <b data-hot={row === i}>{s}</b>
            {grid.entries.slice(i * n, i * n + n).map((c, j) => {
              const k = i * n + j;
              return (
                <button
                  type="button"
                  key={k}
                  aria-pressed={at === k}
                  aria-description={`第 ${i + 1} 行第 ${j + 1} 列，` + message(c, k)}
                  style={color(c.tone)}
                  data-in={c.selected}
                  data-out={c.excluded}
                  onClick={() => pick(at === k ? -1 : k)}
                >
                  {c.icon &&
                    (c.icon === "平滑" || c.icon === "皱粒" ? (
                      <Seed wrinkled={c.icon === "皱粒"} />
                    ) : c.icon === "左旋" || c.icon === "右旋" ? (
                      <svg viewBox="-28 -28 56 56" aria-hidden>
                        <Shell right={c.icon === "右旋"} />
                      </svg>
                    ) : (
                      <Pea white={c.icon === "白花"} compact />
                    ))}
                  <strong>{c.g}</strong>
                  <span>{c.excluded ? "排除" : c.label}</span>
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
      <Hint>
        {cell
          ? `第 ${row + 1} 行、第 ${col + 1} 列。` + message(cell, at) + "。"
          : "点一格，同时追踪行、列两方提供的版本。"}
      </Hint>
    </>
  );
}

function Cells({ data }: { data: Division }) {
  const [at, pick] = useState(-1);
  const n = data.cells.length;
  return (
    <>
      <div className="rd-products" data-n={n}>
        {data.cells.map((label, i) => {
          const counted = data.all || i === 0;
          const k = label.length;
          return (
            <button
              type="button"
              key={i}
              aria-pressed={at === i}
              data-count={counted}
              onClick={() => pick(at === i ? -1 : i)}
              aria-description={`细胞 ${i + 1}，${label}，${counted ? "计入" : "未计入"}，${k} 条染色体`}
            >
              <svg viewBox="0 0 160 108" aria-hidden>
                <ellipse
                  cx={80}
                  cy={54}
                  rx={k > 2 ? 78 : 64}
                  ry={51}
                  fill={counted ? "#f4f1ff" : "#f4f6f8"}
                  stroke={counted ? "#8b7fbf" : "#bdc4d4"}
                  strokeWidth={1.4}
                />
                {[...label].map((s, j) => {
                  const large = s.toLowerCase() === "a";
                  const fromA = s === s.toUpperCase();
                  const x = 80 + (j - (k - 1) / 2) * (k > 2 ? 32 : 48);
                  return (
                    <Rod
                      key={j}
                      x={x}
                      y={54}
                      h={large ? 72 : 46}
                      paired={data.replicated}
                      tone={fromA ? inks[0] : inks[1]}
                      mark
                    />
                  );
                })}
              </svg>
              <span>
                <b>{label}</b> · {counted ? "计入" : "未计入"}
              </span>
            </button>
          );
        })}
      </div>
      <Hint>
        {at < 0
          ? "点一个细胞，单独核对其中的染色体和 DNA。"
          : `细胞 ${at + 1} 有 ${data.cells[at].length} 条染色体，每条含 ${data.replicated ? 2 : 1} 个 DNA 分子，合计 ${data.cells[at].length * (data.replicated ? 2 : 1)} 个。`}
      </Hint>
    </>
  );
}

function CircleMap({ data: d }: { data: Wheel }) {
  const [tip, pick] = useState(-1);
  const n = d.symbols.length;
  const distance = (t: number) => ((t - d.origin) * (d.clockwise ? 1 : -1) + n) % n;
  return (
    <>
      <div className="rd-wheel">
        <div aria-hidden>
          {d.clockwise ? "↻" : "↺"}
          <small>{d.symbols[d.origin]} 起读</small>
        </div>
        {d.symbols.map((v, i) => {
          const a = (2 * Math.PI * i) / n,
            delta = distance(i);
          return (
            <button
              type="button"
              key={i}
              data-first={!delta}
              aria-pressed={tip === i}
              style={{ left: 50 + 42 * Math.sin(a) + "%", top: 50 - 42 * Math.cos(a) + "%" }}
              aria-description={"从起点读，第 " + (delta + 1) + " 个"}
              onClick={() => pick(i === tip ? -1 : i)}
            >
              {v}
              <small>{delta + 1}</small>
            </button>
          );
        })}
      </div>
      <Hint>
        {tip < 0
          ? "点环上的标记查看顺序。数字从起点 1 开始。"
          : `${d.symbols[tip]} 排第 ${distance(tip) + 1}，沿所选方向从起点走 ${distance(tip)} 个间隔到达。`}
      </Hint>
    </>
  );
}

function Density({ data: d }: { data: Bands }) {
  const [at, pick] = useState(-1);
  const lane = d.lanes[at];
  const label = (v: number) =>
    v === 0 ? "全轻" : v === 1 ? "全重" : v === 0.5 ? "中间" : "重成分 " + v * 100 + "%";
  const notes = (i: number) =>
    d.lanes[i][1].map((b) => label(b.density) + "带占 " + b.fraction * 100 + "%").join("，");
  return (
    <>
      <div className="rd-bands">
        <div className="rd-density">
          <span>轻</span>
          <span>中</span>
          <span>重</span>
        </div>
        {d.lanes.map(([name, series], i) => (
          <button
            type="button"
            key={i}
            aria-pressed={at === i}
            aria-description={notes(i)}
            onClick={() => pick(at === i ? -1 : i)}
          >
            <span className="rd-tube" aria-hidden>
              {series.map((v, j) => (
                <span key={j} style={{ top: v.density * 100 + "%" }}>
                  <i style={{ height: 3 + v.fraction * 12 }} />
                  <b>{v.fraction * 100}%</b>
                </span>
              ))}
            </span>
            <strong>{name}</strong>
          </button>
        ))}
      </div>
      <Hint>
        {lane
          ? "第 " + d.focus + " 代，" + lane[0] + "模型，" + notes(at) + "。"
          : "点选一栏，读出各条带的位置与分子份额。"}
      </Hint>
    </>
  );
}
