import { StudySketch } from "./sketch-view.tsx";
import { studyTarget } from "./explorations.ts";
import { Calculation } from "./calculation.tsx";
import { GuideBoard } from "./guide-view.tsx";
import { usedGuide, stateOf } from "./guide.ts";
import { useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, HelpCircle, RefreshCcw, RotateCcw } from "lucide-react";
import { DataFigure } from "./figure.tsx";
import {
  answerLabel,
  drillTip,
  drillTarget,
  choicesFor,
  buildDrill,
  checkDrill,
  newDrill,
  type DrillState,
} from "./drills.ts";
import { parseNum } from "./grading.ts";
import { numOf, type Target, type Unit } from "./course.ts";
import type { Progress } from "./progress.ts";

export function DrillView({
  unit,
  p,
  write,
  code: id,
  go,
  browse,
}: {
  unit: Unit;
  p: Progress;
  write: (p: Progress) => void;
  code: string;
  go: (t: Target) => void;
  browse: () => void;
}) {
  const choices = choicesFor(unit.id);
  const active = choices.find((c) => c.key === id)!;
  const quiz = active.quiz;
  const state = p.drills[id];
  const input = useRef<HTMLInputElement>(null);
  const [notice, report] = useState("");
  const [hint, show] = useState(false);
  const [replace, ask] = useState(false);
  const [choosing, expand] = useState(false);
  const [clues, step] = useState(0);
  const entry = useRef<HTMLDivElement>(null);
  if (!state) return <p role="status">正在准备题目…</p>;
  const q = buildDrill(id, state.seed);
  const correct = state.submitted && checkDrill(q, state.input);
  const solution = state.revealed || correct;
  const tip = state.submitted ? drillTip(q, state.input) : "";
  function save(change: Partial<DrillState>) {
    const latest = { ...state, ...change, when: Math.max(p.updated + 1, Date.now()) };
    write({ ...p, drills: { ...p.drills, [id]: latest } });
    ask(false);
    report("");
  }
  function fresh() {
    const unsubmitted = state.guide?.items.some(
      (a, i) => a.text.trim() && (a.mode === "edit" || (q.guide?.[i] && stateOf(q.guide[i], a) === "retry")),
    );
    if (!replace && (unsubmitted || (!solution && (state.input.trim() || usedGuide(state.guide))))) {
      ask(true);
      return;
    }
    save({ ...newDrill(id, Date.now(), state), guide: undefined });
    show(false);
    step(0);
    requestAnimationFrame(() => {
      input.current?.focus({ preventScroll: true });
      entry.current?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <div className="drill">
      <div className="line-title">
        <h2>
          变式 {numOf(unit.id)}　{unit.title}
        </h2>
        <button className="secondary" onClick={fresh}>
          <RefreshCcw size={15} />
          {replace ? "确认换题" : "换一题"}
        </button>
      </div>
      <div className="choose-kind">
        <div className="kind-line">
          <span>{choices.length > 1 ? "本节题型" : active.worked ? "原例同法" : "题型"}</span>
          {choices.length === 1 && <b>{active.title}</b>}
          <button className="text" onClick={browse}>
            全部题型 <ArrowRight size={14} />
          </button>
        </div>
        {choices.length > 1 && (
          <>
            <button
              type="button"
              className="kind-current"
              aria-expanded={choosing}
              onClick={() => expand(!choosing)}
            >
              <span>
                {active.topic && <small className="matched-example">探究</small>}
                {active.worked && <small className="matched-example">原例同法</small>}
                {active.key.endsWith("/extension") && <small className="matched-example">进阶</small>}
                {active.title}
              </span>
              <span>
                {choosing ? "收起" : "切换"} · {choices.length} 种 <ChevronDown size={16} />
              </span>
            </button>
            <div className="kind-options" role="group" aria-label="本节换数题型">
              {choices.map((c) => (
                <button
                  key={c.key}
                  aria-pressed={id === c.key}
                  onClick={() => {
                    if (id !== c.key) go(drillTarget(c.key));
                    else expand(false);
                  }}
                >
                  {c.topic && <small className="matched-example">探究</small>}
                  {c.worked && <small className="matched-example">原例同法</small>}
                  {c.key.endsWith("/extension") && <small className="matched-example">进阶</small>}
                  {c.title}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      {active.topic && (
        <div className="topic-back">
          <button className="text" onClick={() => go(studyTarget(id, true))}>
            回看专题例题
          </button>
          <button className="text" onClick={() => go(studyTarget(id))}>
            打开专题演示
          </button>
        </div>
      )}
      {replace && (
        <div className="drill-confirm" role="alert">
          换题会清空本题作答和分步草稿。
          <button className="text" onClick={() => ask(false)}>
            保留本题
          </button>
        </div>
      )}
      <div className="drill-problem" ref={entry}>
        <p className="problem-prompt">{q.prompt}</p>
        {q.guide?.length ? (
          <GuideBoard
            key={state.seed}
            points={q.guide}
            diagram={q.figure}
            value={state.guide}
            persist={(guide) => save({ guide })}
            returnLabel={solution ? "回看解法" : state.submitted ? "回到核对结果" : "去写最终答案"}
            finish={() => {
              requestAnimationFrame(() => {
                const result = entry.current?.parentElement?.querySelector<HTMLElement>(
                  solution ? ".drill-result h3" : ".feedback.wrong button.secondary",
                );
                if (result) {
                  result.focus({ preventScroll: true });
                  result.closest(".drill-result,.feedback")?.scrollIntoView({ block: "nearest" });
                  return;
                }
                const box = input.current;
                box?.focus({ preventScroll: true });
                box?.closest("form")?.scrollIntoView({ block: "nearest" });
              });
            }}
          />
        ) : (
          <DataFigure frame={q.figure} key={state.seed} />
        )}
      </div>
      <form
        className="final-response"
        onSubmit={(e) => {
          e.preventDefault();
          if (solution || state.submitted) return;
          if (!Number.isFinite(parseNum(state.input))) {
            report("请输入有效数值或分数，例如 1/2。单位不用填写。");
            return;
          }
          save({ submitted: true });
        }}
      >
        <label className="entry">
          <span className="answer-label">最终答案</span>
          <input
            aria-label="变式答案 · 最终答案"
            autoComplete="off"
            maxLength={120}
            type="text"
            placeholder="输入数值或分数"
            value={state.input}
            ref={input}
            readOnly={state.submitted || solution}
            onChange={(e) => save({ input: e.target.value })}
          />
          {q.unit && <span>{q.unit}</span>}
        </label>
        {notice && <p role="alert">{notice}</p>}
        {!solution && !state.submitted && (
          <div className="walk-actions">
            <button type="submit" className="primary">
              核对答案
              <ArrowRight size={16} />
            </button>
            <button type="button" className="text" aria-expanded={hint} onClick={() => show(!hint)}>
              <HelpCircle size={16} />
              {hint ? "收起提示" : "给我提示"}
            </button>
          </div>
        )}
      </form>
      {!solution && (hint || state.submitted) && (
        <div className="feedback wrong" role="status">
          <h3>{state.submitted ? "再核对一下" : "从这里起步"}</h3>
          {tip && <p className="drill-tip">{tip}</p>}
          <p>{q.hint}</p>
          {q.steps.slice(0, clues).map((line, i) => (
            <div className="partial-step" key={i}>
              <span>{i + 1}</span>
              <p>
                <Calculation line={line} />
              </p>
            </div>
          ))}
          <div className="walk-actions">
            {state.submitted && (
              <button
                className="secondary"
                onClick={() => {
                  save({ submitted: false });
                  show(true);
                  requestAnimationFrame(() => {
                    input.current?.focus();
                    input.current?.select();
                  });
                }}
              >
                <RotateCcw size={15} />
                再算一次
              </button>
            )}
            {clues < q.steps.length - 1 && (
              <button type="button" className="text" onClick={() => step(clues + 1)}>
                {clues ? "再看一步" : "看第一步"}
              </button>
            )}
            <button className="text" onClick={() => save({ revealed: true })}>
              查看解法
            </button>
          </div>
        </div>
      )}
      {solution && (
        <>
          <div className={q.proof ? "drill-result with-proof" : "drill-result"}>
            <div className={correct ? "feedback right" : "feedback"} role="status">
              <h3 tabIndex={-1}>
                {correct ? (
                  <>
                    <Check size={17} />
                    答对了
                  </>
                ) : (
                  "参考答案"
                )}
                　{answerLabel(q)}
                {q.unit && q.unit !== "%" ? " " : ""}
                {q.unit}
              </h3>
              {q.steps.map((s, i) => (
                <div className="walk-row" key={i}>
                  <span>{i + 1}</span>
                  <p>
                    <Calculation line={s} />
                  </p>
                </div>
              ))}
            </div>
            {q.proof && (
              <div className="proof" role="group" aria-label="按本题数据复算">
                {q.sketch && <StudySketch data={q.sketch} />}
                <DataFigure frame={q.proof} key={state.seed} id={id === "C01-U01" ? id : undefined} />
              </div>
            )}
          </div>
          <div className="walk-actions">
            <button className="primary" onClick={fresh}>
              换一组数据
              <RefreshCcw size={16} />
            </button>
            <button
              className="text"
              onClick={() => {
                save({ input: "", submitted: false, revealed: false, guide: undefined });
                show(false);
                step(0);
                input.current?.focus();
              }}
            >
              重做这题
            </button>
          </div>
        </>
      )}
      <small className="drill-note">每种题型各自保留最近一组数据和作答。换数练习不计入随堂成绩。</small>
      {quiz != null && (
        <button className="text" onClick={() => go({ id: unit.id, tab: "随堂练习", quiz })}>
          回看随堂第 {quiz + 1} 题 <ArrowRight size={15} />
        </button>
      )}
    </div>
  );
}
