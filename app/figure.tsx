import { useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { ArrowDown, ChevronRight, MousePointer2 } from "lucide-react";
import { Inset } from "./insets.tsx";
import { FloralOrgan, Leaf, Shell } from "../labs/development.tsx";
import { Pea, Seed } from "../labs/flowers.tsx";
import type { Frame, Table, Tracks, Branch } from "./frame-kit.ts";

type Chart = Exclude<Frame, Table | Tracks | Branch>;
type Cell = number | string;
const marked = (v: Cell) => typeof v === "string" && v.length > 1 && v.endsWith("*");
const display = (v: Cell) => (marked(v) ? String(v).slice(0, -1) : String(v));
const tone = ["#6350b6", "#258472", "#c07b34", "#4478ab", "#a7567a", "#668549", "#9053a0", "#70748e"];
function keyStyle(i: number) {
  return { "--series": tone[i % tone.length] } as CSSProperties;
}
function Foot({ label, help }: { label?: string; help: string }) {
  return (
    <div className="figure-help" aria-live="polite">
      <MousePointer2 size={14} aria-hidden="true" />
      <span>{label || help}</span>
    </div>
  );
}
function CellArt({ id, value }: { id?: string; value: string }) {
  if (id === "C03-U01" && ["RR 红", "RW 粉", "WW 白"].includes(value))
    return <Pea compact red={value === "RR 红"} pink={value === "RW 粉"} white={value === "WW 白"} />;
  if (id === "C16-U06" && (value === "萼片" || value === "花瓣" || value === "雄蕊" || value === "心皮"))
    return (
      <svg className="cell-glyph" aria-hidden="true" viewBox="-24 -22 48 44">
        <FloralOrgan kind={value} />
      </svg>
    );
  if (id === "C15-U07" && /(左旋|右旋)$/.test(value))
    return (
      <svg className="cell-glyph" aria-hidden="true" viewBox="-25 -29 50 55">
        <Shell right={value.endsWith("右旋")} />
      </svg>
    );
  if (id === "C15-U02" && ["绿苗", "花斑苗", "白苗"].includes(value))
    return (
      <svg className="cell-glyph" aria-hidden="true" viewBox="-23 -23 46 46">
        <Leaf n={2} greenCount={value === "白苗" ? 0 : value === "绿苗" ? 2 : 1} />
      </svg>
    );
  if (id === "C01-U01" && ["紫", "白", "AA", "Aa", "aa"].includes(value))
    return <Pea compact white={value === "白" || value === "aa"} />;
  if (id === "C02-U03" && ["AA", "Aa", "aa"].includes(value)) return <Seed wrinkled={value === "aa"} />;
  return null;
}

type Where = { id?: string; step: number };
function CrossTable({ frame: f, id, step }: Where & { frame: Table }) {
  const [cell, set] = useState<[number, number]>();
  const [row, col] = cell ?? [-1, -1];
  const detail = cell ? [f.rows[row][0], f.headers[col], display(f.rows[row][1][col])].join(" · ") : "";
  return (
    <>
      <Inset id={id} step={step} frame={f} row={row} col={col} />
      <table className="figure-matrix" aria-label={f.title}>
        <thead>
          <tr>
            <td />
            {f.headers.map((h, j) => (
              <th scope="col" key={j} data-related={col === j}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {f.rows.map(([name, values], i) => (
            <tr key={i}>
              <th scope="row" data-related={row === i}>
                {name}
              </th>
              {values.map((v, j) => {
                const selected = row === i && col === j;
                const nameValue = display(v);
                return (
                  <td key={j} data-related={row === i || col === j}>
                    <button
                      type="button"
                      data-mark={marked(v)}
                      aria-pressed={selected}
                      aria-label={name + " · " + f.headers[j] + " · " + nameValue}
                      onClick={() => set(selected ? undefined : [i, j])}
                    >
                      <CellArt id={id} value={nameValue} />
                      <span>{nameValue}</span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Foot label={detail} help="点一个格子，沿行和列核对它的来源。" />
    </>
  );
}

function Strips({ frame: f, id, step }: Where & { frame: Tracks }) {
  const [col, set] = useState(-1);
  const count = Math.max(...f.rows.map((r) => r[1].length));
  const smooth = id === "C02-U03" && f.rows[0][0] === "F₂";
  const [filter, choose] = useState(true);
  const info =
    col < 0
      ? ""
      : "第 " +
        (col + 1) +
        " 列　" +
        f.rows
          .filter((r) => r[1][col] != null)
          .map(([name, c]) => name + " " + display(c[col]))
          .join(" · ");
  const long = count > 6;
  // Keep all tracks aligned, including their original column numbers, when
  // a narrow screen needs a second line. Do not wrap each row independently.
  const rail = useRef<HTMLDivElement>(null);
  const [split, divide] = useState(false);
  useLayoutEffect(() => {
    const el = rail.current;
    if (!el || count < 10) {
      divide(false);
      return;
    }
    const measure = () => divide(el.clientWidth < count * 28);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);
  const width = split ? Math.ceil(count / 2) : count;
  return (
    <>
      {smooth && (
        <div className="seed-filter" role="group" aria-label="入选条件">
          <button type="button" aria-pressed={!filter} onClick={() => choose(false)}>
            全部种子 · 2/4
          </button>
          <button type="button" aria-pressed={filter} onClick={() => choose(true)}>
            只看平滑 · 2/3
          </button>
        </div>
      )}
      <Inset id={id} step={step} frame={f} row={-1} col={col} />
      <div
        ref={rail}
        className={"figure-strips" + (long ? " long-strip" : "") + (id === "C08-U05" ? " core-strip" : "")}
        style={{ "--columns": width } as CSSProperties}
      >
        {(split ? [0, width] : [0]).map((start) => (
          <div className="strip-block" key={start}>
            {split && (
              <div className="strip-interval">
                第 {start + 1} 至 {Math.min(count, start + width)} 列
              </div>
            )}
            {f.rows.map(([name, cells], i) => (
              <div key={i} className="strip-rail">
                <strong>{name}</strong>
                <div className="strip-cells">
                  {cells.slice(start, start + width).map((raw, offset) => {
                    const j = start + offset;
                    const v = smooth && !filter && raw === "排除" ? "留" : display(raw);
                    const cut = smooth && filter && f.rows[1][1][j] === "排除";
                    return (
                      <button
                        key={j}
                        type="button"
                        aria-pressed={col === j}
                        data-mark={marked(raw)}
                        data-cut={cut}
                        aria-label={name + " · 第 " + (j + 1) + " 列 · " + v}
                        onClick={() => set(col === j ? -1 : j)}
                      >
                        <CellArt id={id} value={v} />
                        <span>{v}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <Foot
        label={smooth && !filter ? info.replace("排除", "留") : info}
        help={
          smooth
            ? "切换入选条件，看分母少了哪一格。"
            : id === "C08-U05"
              ? "数一数相邻核心之间有几段连接。"
              : f.rows.length === 1
                ? "点一个位置查看标记。"
                : "点一处，沿同一列上下比对。"
        }
      />
    </>
  );
}
function Forks({ frame: f }: { frame: Branch }) {
  const [branch, select] = useState(-1);
  return (
    <>
      <div className="figure-tree">
        <strong>{f.root}</strong>
        <div>
          {f.rows.map(([name, via, leaf], i) => (
            <button
              type="button"
              key={i}
              aria-pressed={branch === i}
              onClick={() => select(i === branch ? -1 : i)}
            >
              <span>{name}</span>
              <ChevronRight size={15} />
              <span>{via}</span>
              <ChevronRight size={15} />
              <b>{leaf}</b>
            </button>
          ))}
        </div>
      </div>
      <Foot
        help="选一条分支，从起点追到结果。"
        label={branch < 0 ? "" : [f.root, ...f.rows[branch]].join(" → ")}
      />
    </>
  );
}

function Values({
  frame: f,
  id,
  step,
  guided,
  barFloor = 0,
}: Where & { frame: Chart; guided: boolean; barFloor?: number }) {
  const [selected, change] = useState(-1);
  const toggle = (i: number) => change(i === selected ? -1 : i);
  const { items, kind, unit } = f;
  const parts = kind === "parts",
    bars = kind === "bars",
    route = kind === "path";
  const drawn = parts || bars;
  const values = drawn ? items.map((item) => Number(item[1])) : [];
  const sum = values.reduce((n, x) => n + x, 0),
    max = Math.max(...values, barFloor, 1e-20);
  const beads =
    parts &&
    sum >= 2 &&
    sum <= 24 &&
    values.every(Number.isInteger) &&
    ["份", "株", "对", "粒", "个", "只", "格", "枚", "条", "次", "人"].includes(unit ?? "");
  const valueAt = (i: number) => items[i][1] + (unit ? " " + unit : "");
  const caption = (i: number) => items[i][0] + " " + valueAt(i);
  const props = (i: number) => ({
    type: "button" as const,
    "aria-pressed": selected === i,
    "data-mark": !!f.focus?.includes(i),
    "aria-description": guided && f.focus?.includes(i) ? "本步用到的条件" : undefined,
    "data-before": route && selected >= i,
    style: keyStyle(i),
    onClick: () => toggle(i),
  });
  const response =
    selected < 0
      ? ""
      : route
        ? items
            .slice(0, selected + 1)
            .map((_, i) => caption(i))
            .join(" → ")
        : caption(selected);
  return (
    <>
      <Inset id={id} step={step} frame={f} row={selected} col={-1} />
      {parts && (
        <div className={"proportion-band" + (beads ? " bead-chart" : "")} aria-hidden="true">
          {values.flatMap((v, i) =>
            Array.from({ length: beads ? v : 1 }, (_, k) => (
              <span
                key={i + "-" + k}
                data-dim={selected !== -1 && selected !== i}
                style={{ ...keyStyle(i), flexGrow: beads ? 1 : v }}
              />
            )),
          )}
        </div>
      )}
      <div className={"figure-values show-" + kind} data-size={items.length}>
        {items.map(([label], i) => (
          <button key={i} {...props(i)}>
            {route && i > 0 && <ArrowDown className="path-direction" size={14} aria-hidden="true" />}
            {parts && <i className="color-key" aria-hidden="true" />}
            <span>
              <CellArt id={id} value={label} />
              {label}
            </span>
            {bars && (
              <span className="bars-base" aria-hidden="true">
                <i style={{ width: (100 * values[i]) / max + "%" }} />
              </span>
            )}
            <b>{valueAt(i)}</b>
          </button>
        ))}
      </div>
      <Foot
        label={response}
        help={
          guided && f.focus?.length
            ? "本步用到" + f.focus.map((i) => "「" + items[i][0] + "」").join("、") + "。"
            : route
              ? "点一站，追溯到这一步的路径。"
              : drawn
                ? "点一项数据，定位图中对应的部分。"
                : "点选一项，标出本次要用的条件。"
        }
      />
    </>
  );
}
export function DataFigure({
  frame,
  id,
  step = 0,
  control,
  barFloor,
}: {
  frame: Frame;
  barFloor?: number;
  id?: string;
  step?: number;
  control?: ReactNode;
}) {
  return (
    <figure className="data-figure" data-kind={frame.kind}>
      <figcaption>
        {frame.title}
        {control}
      </figcaption>
      {frame.kind === "table" ? (
        <CrossTable frame={frame} id={id} step={step} />
      ) : frame.kind === "tracks" ? (
        <Strips frame={frame} id={id} step={step} />
      ) : frame.kind === "tree" ? (
        <Forks frame={frame} />
      ) : (
        <Values frame={frame} id={id} step={step} guided={!!control} barFloor={barFloor} />
      )}
    </figure>
  );
}
