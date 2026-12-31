import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronUp, Lightbulb, ListChecks, RotateCcw } from "lucide-react";
import { DataFigure } from "./figure.tsx";
import { Calculation } from "./calculation.tsx";
import {
  displayPoint,
  isRounded,
  startGuide,
  stateOf,
  validPoint,
  usedGuide,
  type Attempt,
  type GuideState,
  type Point,
} from "./guide.ts";
import type { Diagram } from "./variant-kit.ts";

type Props = {
  points: Point[];
  diagram: Diagram;
  value?: GuideState;
  persist: (s: GuideState) => void;
  finish: () => void;
  returnLabel: string;
};
export function GuideBoard({ points, diagram, value, persist, finish, returnLabel }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const open = !!value?.open,
    at = value?.at ?? 0;
  const point = points[at];
  const state = value ?? startGuide(points);
  const answer = state.items[at];
  // Only restore an open worksheet on a new visit. Do not scroll while
  // typing or open the on-screen keyboard on the learner's behalf.
  const resume = useRef(open && usedGuide(value));
  useEffect(() => {
    if (!resume.current) return;
    const frame = requestAnimationFrame(() => {
      const sheet = board.current,
        area = sheet?.closest(".scroll");
      const field = sheet?.querySelector<HTMLElement>(".guide-input,.guide-options");
      if (!sheet || !area || !field || area.scrollTop > 2) return;
      const viewport = area.getBoundingClientRect();
      if (field.getBoundingClientRect().bottom > viewport.bottom - 24) {
        const target =
          sheet.getBoundingClientRect().height <= viewport.height - 26 ? sheet : field.closest(".guide-panel");
        target?.scrollIntoView({ block: "start" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [hintOn, setHint] = useState(false);
  const [invalid, report] = useState("");
  const status = stateOf(point, answer);
  const ready = status === "right" || status === "shown";
  const last = at === points.length - 1;
  const focus = (selector: string, scroll = false) =>
    requestAnimationFrame(() => {
      // A quick pointer or keyboard action may already have put a caret
      // in an answer field between opening the step and the next frame.
      if (
        selector === ".guide-question" &&
        board.current?.closest(".drill")?.querySelector("input:focus,.guide-options button:focus")
      )
        return;
      const el = board.current?.querySelector<HTMLElement>(selector);
      if (!el) return;
      el.focus({ preventScroll: true });
      if (!scroll) return;
      const panel = board.current?.querySelector(".guide-panel");
      const scrollArea = board.current?.closest(".scroll")?.getBoundingClientRect();
      if (panel && scrollArea) {
        const box = panel.getBoundingClientRect();
        if (box.top < scrollArea.top || box.bottom > scrollArea.bottom) {
          const whole = board.current!;
          if (whole.getBoundingClientRect().height < scrollArea.height - 28)
            whole.scrollIntoView({ block: "nearest" });
          else panel.scrollIntoView({ block: "start" });
        }
      }
    });
  function move(next: number, visible = true) {
    report("");
    setHint(false);
    persist({ ...state, at: next, open: visible });
    focus(visible ? ".guide-question" : ".guide-toggle", true);
  }
  function record(next: Attempt) {
    report("");
    persist({ ...state, items: state.items.map((a, i) => (i === at ? next : a)) });
    if (stateOf(point, next) === "right" || next.mode === "explain") focus(".guide-response", true);
  }
  function restart() {
    record({ text: "", mode: "edit" });
    setHint(false);
    focus(point.kind === "choice" ? ".guide-options button" : ".guide-input", true);
  }
  const frame = open ? { ...diagram, focus: point.rows } : diagram;
  const numbers = state.items.flatMap((item, i) => {
    const current = stateOf(points[i], item);
    return points[i].kind === "number" && (current === "right" || current === "shown") ? [i] : [];
  });
  const title = open
    ? "收起分步"
    : !value
      ? "分步练习"
      : state.items.every((a, i) => ["right", "shown"].includes(stateOf(points[i], a)))
        ? "回看分步"
        : "继续分步";
  return (
    <>
      <div className={"guide-board" + (open ? " is-open" : "")} ref={board}>
        <DataFigure
          frame={frame}
          key={"given-" + (open ? at : -1)}
          control={
            <button
              type="button"
              aria-expanded={open}
              className="text guide-toggle"
              onClick={() => move(at, !open)}
            >
              <ListChecks size={16} />
              {title}
              {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
          }
        />
        {open && (
          <form
            className="guide-panel"
            aria-label="分步练习"
            key={"attempt-" + at}
            onSubmit={(e) => {
              e.preventDefault();
              if (ready || point.kind !== "number") return;
              if (!validPoint(point, answer.text)) {
                report("请填数值或分数，例如 2/3。");
                focus(".guide-input");
                return;
              }
              record({ ...answer, mode: "check" });
            }}
          >
            <div className="guide-head">
              <b>
                第 {at + 1} / {points.length} 步
              </b>
              <span>{point.kind === "choice" ? "先判断" : "先试算"}</span>
              {at > 0 && (
                <button type="button" className="text" onClick={() => move(at - 1)}>
                  上一步
                </button>
              )}
            </div>
            <h3 className="guide-question" tabIndex={-1}>
              {point.ask}
            </h3>
            {point.kind === "number" ? (
              <>
                <div className="guide-number">
                  <input
                    className="guide-input"
                    type="text"
                    autoComplete="off"
                    maxLength={120}
                    aria-label={"第 " + (at + 1) + " 步的答案" + (point.unit ? "，单位" + point.unit : "")}
                    aria-invalid={!!invalid || status === "retry"}
                    placeholder="数值或分数"
                    value={answer.text}
                    readOnly={ready}
                    onChange={(e) => record({ mode: "edit", text: e.target.value })}
                  />
                  {point.unit && <span>{point.unit}</span>}
                  {!ready && (
                    <button className="secondary" type="submit">
                      核对这步
                    </button>
                  )}
                </div>
                {!ready && (
                  <small>
                    {point.unit === "%" ? "填百分号前的数，" : ""}
                    {point.digits ? "可填分数，或保留 " + point.digits + " 位小数" : "填整数"}。
                  </small>
                )}
              </>
            ) : (
              <div role="group" className="guide-options" aria-label="选择本步做法">
                {point.options.map((text, i) => (
                  <button
                    type="button"
                    key={i}
                    aria-pressed={answer.text === String(i)}
                    data-result={
                      ready && point.answer === i ? "right" : answer.text === String(i) ? "wrong" : ""
                    }
                    disabled={ready}
                    onClick={() => record({ mode: "check", text: String(i) })}
                  >
                    <span>{String.fromCharCode(65 + i)}</span>
                    {text}
                  </button>
                ))}
              </div>
            )}
            {invalid && <div role="alert">{invalid}</div>}
            {ready ? (
              <div role="status" className="guide-response" data-status={status} tabIndex={-1}>
                <strong>
                  {status === "right" ? (
                    <>
                      <Check size={16} />
                      这步对了
                    </>
                  ) : (
                    "本步解法"
                  )}
                </strong>
                <span>
                  <Calculation line={point.why} />
                </span>
              </div>
            ) : (
              (hintOn || status === "retry") && (
                <div role="status" className="guide-response" data-status={status}>
                  <strong>
                    <Lightbulb size={15} />
                    {status === "retry" ? "再想想这一步" : "本步提示"}
                  </strong>
                  <span>
                    <Calculation line={point.hint} />
                  </span>
                </div>
              )
            )}
            <div className="guide-actions">
              {ready ? (
                <>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      if (!last) {
                        move(at + 1);
                        return;
                      }
                      persist({ ...state, open: false });
                      finish();
                    }}
                  >
                    {last ? returnLabel : "继续下一步"}
                    <ArrowRight size={15} />
                  </button>
                  <button className="text" type="button" onClick={restart}>
                    <RotateCcw size={14} />
                    重做这步
                  </button>
                </>
              ) : hintOn || status === "retry" ? (
                <button className="text" type="button" onClick={() => record({ ...answer, mode: "explain" })}>
                  看本步解法
                </button>
              ) : (
                <button className="text" type="button" onClick={() => setHint(true)}>
                  <Lightbulb size={16} />
                  本步提示
                </button>
              )}
            </div>
          </form>
        )}
      </div>
      {numbers.length > 0 && (
        <div className="guide-notes">
          <span>中间结果</span>
          {numbers.map((i) => (
            <button className="text" type="button" key={i} title={points[i].ask} onClick={() => move(i)}>
              <span>第 {i + 1} 步</span> {displayPoint(points[i])}
            </button>
          ))}
          {numbers.some((i) => isRounded(points[i])) && <small>继续计算时用未舍入的值。</small>}
        </div>
      )}
    </>
  );
}
