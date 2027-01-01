import { useId, useState } from "react";
import { Check, Lightbulb, RotateCcw } from "lucide-react";
import { Calculation } from "./calculation.tsx";
import {
  displayPoint,
  pointFormat,
  pointReason,
  roundingNote,
  stateOf,
  validPoint,
  type Attempt,
  type Point,
} from "./guide.ts";

// This is a scratch question like the opening warm-up, with no saved answer.
// Optional. The normal next/previous controls never depend on its result.
export function TryStep({ point, label = "试推下一步" }: { point: Point; label?: string }) {
  const [attempt, set] = useState<Attempt>({ mode: "edit", text: "" });
  const [help, hint] = useState(false);
  const [invalid, warn] = useState(false);
  const uid = useId();
  const status = stateOf(point, attempt);
  const finished = status === "right" || status === "shown";
  const helping = help || status === "retry";
  function change(a: Attempt) {
    warn(false);
    set(a);
  }
  function reset() {
    change({ mode: "edit", text: "" });
    hint(false);
  }
  return (
    <section className="try-step" aria-label={label} data-status={status}>
      <div className="try-top">
        <b>{label}</b>
        <small>可跳过 · 不计分</small>
      </div>
      <p id={uid} className="try-question">
        <Calculation line={point.ask} />
      </p>
      {point.kind === "choice" ? (
        <div className="try-options" role="group" aria-labelledby={uid}>
          {point.options.map((v, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={String(i) === attempt.text}
              data-selected={
                finished && point.answer === i ? "right" : String(i) === attempt.text ? "retry" : undefined
              }
              disabled={finished}
              onClick={() => change({ mode: "check", text: String(i) })}
            >
              <span aria-hidden>
                {finished && point.answer === i ? <Check size={15} /> : i === 0 ? "A" : "B"}
              </span>
              <Calculation line={v} />
            </button>
          ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (finished) return;
            if (!validPoint(point, attempt.text)) {
              warn(true);
              return;
            }
            change({ ...attempt, mode: "check" });
          }}
        >
          <div className="try-input">
            <label>
              <input
                type="text"
                autoComplete="off"
                maxLength={120}
                value={attempt.text}
                placeholder="数值或分数"
                aria-labelledby={uid}
                aria-describedby={uid + "-fmt"}
                aria-invalid={invalid || status === "retry"}
                onChange={(e) => change({ mode: "edit", text: e.currentTarget.value })}
                readOnly={finished}
              />
              {point.unit && <span>{point.unit}</span>}
            </label>
            {!finished && <button type="submit">核对</button>}
          </div>
          <small id={uid + "-fmt"}>
            {point.unit && point.unit !== "%" ? "单位为" + point.unit + "。" : ""}
            {pointFormat(point)}
          </small>
          {invalid && <div role="alert">请填数值或分数，分母不能为零。单位不用填。</div>}
        </form>
      )}
      <div role="status" aria-atomic="true">
        {finished ? (
          <div className="try-response">
            <b>
              {status === "right" ? "这步对了" : "本步解法"}
              {point.kind === "number" && "　" + displayPoint(point)}
            </b>
            <div>
              <Calculation line={pointReason(point)} />
            </div>
            {roundingNote(point) && <small className="rounding-note">{roundingNote(point)}</small>}
          </div>
        ) : (
          helping && (
            <div className="try-response">
              <b>{status === "retry" ? "再想想" : "提示"}</b>
              <div>
                <Calculation line={point.hint} />
              </div>
            </div>
          )
        )}
      </div>
      <div className="try-links">
        {finished ? (
          <button type="button" onClick={reset}>
            <RotateCcw size={14} />
            再试一次
          </button>
        ) : helping ? (
          <button type="button" onClick={() => change({ ...attempt, mode: "explain" })}>
            看这一步的解法
          </button>
        ) : (
          <button type="button" onClick={() => hint(true)}>
            <Lightbulb size={15} />
            给点提示
          </button>
        )}
      </div>
    </section>
  );
}
