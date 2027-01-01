import { useRef, useState } from "react";
import { Check, X, ArrowRight, ArrowLeft, CircleCheck, RotateCcw } from "lucide-react";
import type { Unit } from "./course.ts";
import { DataFigure } from "./figure.tsx";
import { pauses } from "./pauses.ts";
import { TryStep } from "./pause-view.tsx";
import { stories } from "./stories.ts";
import { conditions, type Checkpoint } from "./conditions.ts";
import { bridges } from "./bridges.ts";
import { workedKey } from "./drills.ts";

function Question({ check, label }: { check: Checkpoint; label: string }) {
  const [selected, pick] = useState<number>();
  const correct = selected === check.answer;
  return (
    <div className="warm-up">
      <h3>{check.ask}</h3>
      <div role="group" aria-label={label}>
        {check.options.map((v, i) => (
          <button
            key={i}
            type="button"
            className="warm-option"
            aria-pressed={selected === i}
            data-result={selected === i ? (correct ? "right" : "wrong") : undefined}
            onClick={() => pick(selected === i ? undefined : i)}
          >
            {selected === i ? correct ? <Check size={16} /> : <X size={16} /> : <i aria-hidden="true" />}
            {v}
          </button>
        ))}
      </div>
      {selected != null && (
        <div className="warm-reason" role="status" data-okay={correct}>
          <b>{correct ? "判断正确。" : "换个角度想。"}</b>
          {check.why}
        </div>
      )}
    </div>
  );
}

function ChangeCondition({ id }: { id: string }) {
  const [index, jump] = useState(0);
  const follow = conditions[id];
  if (!follow) return null;
  return (
    <details className="change-condition">
      <summary>换个条件再判断</summary>
      <div className="condition-options" role="group" aria-label="比较两种新条件">
        {["情境一", "情境二"].map((label, i) => (
          <button key={i} type="button" onClick={() => jump(i)} aria-pressed={i === index}>
            {label}
          </button>
        ))}
        <span>不计分</span>
      </div>
      {follow.map((check, i) => (
        <div key={i} hidden={index !== i}>
          <Question label={"换条件判断 " + (i + 1)} check={check} />
        </div>
      ))}
    </details>
  );
}

export function Walk({
  unit,
  level,
  draft,
  save,
  practice,
}: {
  unit: Unit;
  level: number;
  draft: string;
  save: (level: number, draft: string) => void;
  practice: () => void;
}) {
  const { steps, answer } = unit.worked;
  const count = steps.length;
  const end = count + 1;
  const done = level >= end;
  const current = Math.min(level, count);
  const frame = stories[unit.id][current];
  const pause = pauses.get(unit.id);
  const [confirm, ask] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const draftArea = useRef<HTMLTextAreaElement>(null);
  function turn(next: number) {
    if (next < 0 || next > end) return;
    ask(false);
    save(next, draft);
    requestAnimationFrame(() => {
      const root = rail.current;
      const section = root?.closest(".scroll");
      if (!root || !section) return;
      const bounds = section.getBoundingClientRect();
      const actions = root.querySelector(".walk-guide .walk-actions");
      if (
        root.getBoundingClientRect().top < bounds.top - 6 ||
        (actions && actions.getBoundingClientRect().bottom > bounds.bottom - 4)
      ) {
        root.scrollIntoView({ block: "start" });
      }
    });
  }
  const labels = ["题设", ...steps.map((_, i) => String(i + 1)), "结论"];
  return (
    <div className="walk" ref={rail}>
      <div className="walk-timeline" role="group" aria-label="选择推演步骤">
        {labels.map((label, i) => (
          <button
            type="button"
            key={i}
            onClick={() => turn(i)}
            aria-label={i === 0 || i === end ? label : "第 " + i + " 步"}
            aria-current={level === i ? "step" : undefined}
            data-past={i < level}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="walk-board">
        <DataFigure key={current} id={unit.id} step={current} frame={frame} />
        <div className="walk-guide">
          <div aria-live="polite" aria-atomic="true">
            {done ? (
              <div className="conclusion">
                <h3>
                  <CircleCheck size={18} />
                  结果与解释
                </h3>
                <p>{answer}</p>
              </div>
            ) : level === 0 ? (
              <Question check={bridges[unit.id]} label="先想一步" />
            ) : (
              <div className="walk-row">
                <span>{level}</span>
                <p>{steps[level - 1]}</p>
              </div>
            )}
          </div>
          {pause && level === pause.after && <TryStep point={pause.point} key={unit.id} />}
          <div className="walk-actions">
            {level > 0 && (
              <button className="walk-back secondary" aria-label="上一步" onClick={() => turn(level - 1)}>
                <ArrowLeft size={17} />
              </button>
            )}
            {done ? (
              <button className="primary" onClick={practice}>
                {workedKey(unit.id) ? "按原例换数" : "练本节题型"}
                <ArrowRight size={16} />
              </button>
            ) : (
              <button className="primary" onClick={() => turn(level + 1)}>
                {level === 0 ? "查看第一步" : level === count ? "揭晓答案" : "下一步"}
                <ArrowRight size={17} />
              </button>
            )}
            {done ? (
              <button className="text" onClick={() => turn(0)}>
                <RotateCcw size={15} />
                重新推演
              </button>
            ) : (
              <button className="text" onClick={() => turn(end)}>
                完整解答
              </button>
            )}
          </div>
        </div>
      </div>
      {done && <ChangeCondition id={unit.id} />}
      <div className="draft">
        <div className="draft-head">
          <label htmlFor="case-draft">先写下你的思路或答案</label>
          {draft &&
            (!confirm ? (
              <button className="text alt" onClick={() => ask(true)}>
                清空草稿
              </button>
            ) : (
              <span className="draft-confirm">
                <button className="text" onClick={() => ask(false)}>
                  保留草稿
                </button>
                <button
                  className="text"
                  onClick={() => {
                    ask(false);
                    save(level, "");
                    draftArea.current?.focus();
                  }}
                >
                  确认清空
                </button>
              </span>
            ))}
        </div>
        <textarea
          ref={draftArea}
          id="case-draft"
          rows={2}
          maxLength={1600}
          value={draft}
          onChange={(ev) => {
            ask(false);
            save(level, ev.target.value);
          }}
          placeholder="可选，草稿和推演步骤会保存在本机"
        />
      </div>
      {done ? (
        <div className="walk-recap">
          <h3>回看推演</h3>
          {steps.map((v, i) => (
            <div className="walk-row" key={i}>
              <span>{i + 1}</span>
              <p>{v}</p>
              <button
                className="text"
                aria-label={"看图，回到第 " + (i + 1) + " 步"}
                onClick={() => turn(i + 1)}
              >
                看图
              </button>
            </div>
          ))}
        </div>
      ) : (
        level > 1 && (
          <details className="walk-recap">
            <summary>回看前 {level - 1} 步</summary>
            {steps.slice(0, level - 1).map((v, i) => (
              <div className="walk-row" key={i}>
                <span>{i + 1}</span>
                <p>{v}</p>
              </div>
            ))}
          </details>
        )
      )}
    </div>
  );
}
