import { useState, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpenText,
  Check,
  ChevronDown,
  FileText,
  List,
  RotateCcw,
  X,
} from "lucide-react";
import { MathLine } from "../labs/ui.tsx";
import { DataFigure } from "./figure.tsx";
import { TryStep } from "./pause-view.tsx";
import { Calculation } from "./calculation.tsx";
import { BookFile, ReadingNote } from "./books.tsx";
import { readingNotes } from "./source-notes.ts";
import { StudySketch } from "./sketch-view.tsx";
import { StudyChart, ResponseLines, withUnit } from "./explore-chart.tsx";
import { axisLabel, defaults, replaceValue, type Topic, type Axis, type Inference } from "./explore-kit.ts";
import {
  investigations,
  topicsIn,
  studyTarget,
  studyByKey,
  freshStudy,
  type StudyState,
} from "./explorations.ts";
import { books, pageId, type BookKey, type Target } from "./course.ts";
import type { LearnProps } from "./learn.tsx";
import type { Progress } from "./progress.ts";
import { drillTarget } from "./drills.ts";

type Go = (t: Target) => void;
export function TopicBar({ nav, go, browse }: { nav: Target; go: Go; browse: () => void }) {
  const walk = nav.tab === "例题推演";
  const options = topicsIn(nav.id);
  const chapterCount = investigations.filter((t) => t.key.startsWith(nav.id.slice(0, 3) + "-")).length;
  if (!chapterCount) return null;
  const jump = (
    <button type="button" className="text chapter-topics" onClick={browse}>
      <List size={16} />
      本章专题 <span>{chapterCount}</span>
    </button>
  );
  if (!options.length) return <div className="study-tabs">{jump}</div>;
  return (
    <div className={"study-tabs" + (nav.topic ? " study-switch" : "")} aria-label="本节专题" role="group">
      <button
        type="button"
        className="study-original"
        aria-pressed={!nav.topic}
        onClick={() => go({ id: nav.id, tab: nav.tab })}
      >
        {walk ? "本节例题" : "本节演示"}
      </button>
      {nav.topic && options.length === 1 ? null : !nav.topic && options.length <= 2 ? (
        options.map((s) => (
          <button
            type="button"
            key={s.key}
            className="study-option"
            aria-pressed={s.key === nav.topic}
            onClick={() => go(studyTarget(s.key, walk))}
          >
            {s.title}
          </button>
        ))
      ) : (
        <label className="study-pick">
          <select aria-label="选择本节专题" value="" onChange={(e) => go(studyTarget(e.target.value, walk))}>
            <option value="" disabled>
              {nav.topic ? "切换专题" : "本节另有 " + options.length + " 个专题"}
            </option>
            {options.map((s) => (
              <option key={s.key} value={s.key} disabled={s.key === nav.topic}>
                {s.key === nav.topic ? "当前 · " : ""}
                {s.title}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      )}
      {jump}
    </div>
  );
}

export function TopicReading({ id, go }: { id: string; go: Go }) {
  const topics = topicsIn(id);
  if (!topics.length) return null;
  return (
    <section className="section topic-reading">
      <h2>专题探究</h2>
      {topics.map((t) => (
        <section key={t.key}>
          <h3>{t.title}</h3>
          <p>{t.intro}</p>
          {t.formula && <MathLine value={t.formula} />}
          <p className="case-caution">{t.boundary}</p>
          <div className="topic-actions">
            <button className="text" onClick={() => go(studyTarget(t.key))}>
              改变条件 <ArrowRight size={15} />
            </button>
            <button className="text" onClick={() => go(studyTarget(t.key, true))}>
              分步推演 <ArrowRight size={15} />
            </button>
            {t.kind === "numeric" && (
              <button className="text" onClick={() => go(drillTarget(t.key))}>
                同法换数 <ArrowRight size={15} />
              </button>
            )}
          </div>
        </section>
      ))}
    </section>
  );
}

function BookLink({ book, pages }: { book: BookKey; pages: number[] }) {
  const [n, set] = useState(pages[0]);
  return (
    <div className="topic-reader">
      <span>{books[book].title}</span>
      {pages.length === 1 ? (
        <strong>PDF 第 {n} 页</strong>
      ) : (
        <select aria-label={books[book].title + " 参考页"} value={n} onChange={(e) => set(+e.target.value)}>
          {pages.map((x) => (
            <option value={x} key={x}>
              PDF 第 {x} 页{readingNotes[book + ":" + x] ? " · 提示" : ""}
            </option>
          ))}
        </select>
      )}
      <BookFile book={book} page={n} />
      <ReadingNote book={book} page={n} />
    </div>
  );
}

function Sources({ item, open }: { item: Topic; open: (p: string) => void }) {
  const [show, toggle] = useState(false);
  const tags: BookKey[] = ["zh", "en", "guide"];
  return (
    <div className="topic-sources">
      <button type="button" className="text" aria-expanded={show} onClick={() => toggle(!show)}>
        <BookOpenText size={17} />
        对照原页
        <ChevronDown size={15} />
      </button>
      {show && (
        <div>
          {item.refs.slides && (
            <div className="topic-slide">
              <span>相关课件</span>
              {item.refs.slides.map((n) => (
                <button type="button" key={n} className="pg-link" onClick={() => open(pageId(item.key, n))}>
                  <FileText size={14} />第 {n} 页
                </button>
              ))}
            </div>
          )}
          {tags.map((k) => item.refs[k] && <BookLink key={k} book={k} pages={item.refs[k]} />)}
          <small>
            页码从文件第 1 页算起。原页供核对原理和例题，换数与改编题按当前题面计算。可关联本机课本查阅。
          </small>
        </div>
      )}
    </div>
  );
}

function AxisInput({ axis: a, value, set }: { axis: Axis; value: number; set: (v: number) => void }) {
  if ("labels" in a)
    return (
      <div className="choice-axis">
        <span>{a.label}</span>
        <div role="group" aria-label={a.label}>
          {a.labels.map((s, i) => (
            <button className="axis-value" aria-pressed={i === value} key={i} onClick={() => set(i)}>
              {s}
            </button>
          ))}
        </div>
      </div>
    );
  return (
    <label className="range-axis">
      <span>{a.label}</span>
      <b>{axisLabel(a, value)}</b>
      <input
        aria-label={a.label}
        aria-valuetext={axisLabel(a, value)}
        type="range"
        value={value}
        min={a.min}
        max={a.max}
        step={a.step}
        onChange={(e) => set(+e.target.value)}
      />
      <small>{axisLabel(a, a.min)}</small>
      <small>{axisLabel(a, a.max)}</small>
    </label>
  );
}

type StudyProps = { item: Topic; state: StudyState; save: (m: Partial<StudyState>) => void; go: Go };
function Live({ item, state, save, go }: StudyProps) {
  const [confirm, ask] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { settings, example } = state;
  const change = (i: number, v: number) => {
    ask(false);
    save({ settings: replaceValue(settings, i, v) });
  };
  const different = settings.some((x, i) => x !== example[i]);
  const hasWork = !!(state.draft.trim() || state.level || state.guess != null);
  const walk = () => go(studyTarget(item.key, true));
  function useCurrent() {
    if (different && hasWork && !confirm) {
      ask(true);
      return;
    }
    if (different) save({ example: settings, draft: "", level: 0, guess: undefined });
    walk();
  }
  const q = item.solve(settings);
  return (
    <>
      <p className="study-task">{item.task}</p>
      <div className="study-live">
        <div className="study-controls">
          {item.axes.map((a, i) => (
            <AxisInput key={i} axis={a} value={settings[i]} set={(x) => change(i, x)} />
          ))}
          <button
            className="text alt reset-settings"
            onClick={() => {
              ask(false);
              save({ settings: defaults(item) });
            }}
          >
            <RotateCcw size={14} />
            恢复预设
          </button>
          {confirm ? (
            <div
              className="topic-alert"
              role="alert"
              ref={(el) => {
                if (el)
                  requestAnimationFrame(() => {
                    el.querySelector("button")?.focus({ preventScroll: true });
                    el.scrollIntoView({ block: "nearest" });
                  });
              }}
            >
              <p>换成当前条件后，这个专题上次的推演步骤、判断和草稿会清空。</p>
              <div>
                <button
                  className="text"
                  onClick={() => {
                    ask(false);
                    requestAnimationFrame(() => trigger.current?.focus());
                  }}
                >
                  取消替换
                </button>
                <button type="button" className="primary" onClick={useCurrent}>
                  确认替换
                </button>
              </div>
            </div>
          ) : (
            <div className="topic-actions">
              <button type="button" className="primary use-settings" ref={trigger} onClick={useCurrent}>
                按当前条件推演 <ArrowRight size={16} />
              </button>
              {different && hasWork && (
                <button type="button" className="text" onClick={walk}>
                  回到上次推演
                </button>
              )}
            </div>
          )}
        </div>
        <div className="study-observe">
          {"answer" in q && item.kind === "numeric" ? (
            <StudyChart item={item} settings={settings} onSet={change} solution={q} />
          ) : null}
          {"contrast" in q && q.contrast && <ResponseLines data={q.contrast} />}
          {"result" in q && (
            <div className="study-decision" role="status">
              {q.result}
            </div>
          )}
          {q.sketch && <StudySketch data={q.sketch} />}
          <DataFigure key={settings.join(",")} frame={q.proof} />
          <p className="study-context">
            <strong>题设　</strong>
            {q.prompt}
          </p>
        </div>
      </div>
    </>
  );
}

function Judgment({
  check,
  value,
  onChoose,
}: {
  check: Inference["check"];
  value?: number;
  onChoose: (index: number) => void;
}) {
  const matched = value === check.answer;
  return (
    <div className="warm-up">
      <h3>{check.ask}</h3>
      <div role="group" aria-label="先判断">
        {check.options.map((o, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={i === value}
            className="warm-option"
            data-result={i === value ? (matched ? "right" : "wrong") : undefined}
            onClick={() => onChoose(i)}
          >
            {value === i ? matched ? <Check size={16} /> : <X size={16} /> : <i aria-hidden="true" />}
            {o}
          </button>
        ))}
      </div>
      {value !== undefined && (
        <div className="warm-reason" data-okay={matched} role="status">
          <b>{matched ? "判断正确。" : "再想一想。"}</b>
          {check.why}
        </div>
      )}
    </div>
  );
}

function Worked({ item, state, save, go }: StudyProps) {
  const q = item.solve(state.example);
  const count = q.steps.length;
  const rail = useRef<HTMLDivElement>(null);
  const at = state.level;
  const done = at > count;
  const [confirm, ask] = useState(false);
  const frame =
    at === 0 ? q.figure : done ? q.proof : (q.stepFigures?.[at - 1] ?? (at === count ? q.proof : q.figure));
  const jump = (n: number) => {
    save({ level: n });
    ask(false);
    requestAnimationFrame(() => {
      const el = rail.current;
      const scroll = el?.closest(".scroll");
      if (
        el &&
        scroll &&
        (el.getBoundingClientRect().top < scroll.getBoundingClientRect().top - 5 ||
          el.getBoundingClientRect().bottom > scroll.getBoundingClientRect().bottom + 5)
      )
        el.scrollIntoView({ block: "start" });
    });
  };
  return (
    <section className="topic-worked">
      <p className="case-prompt">{q.prompt}</p>
      <div className="step-frame" ref={rail}>
        <div className="walk-timeline" role="group" aria-label="专题推演步骤">
          {["题设", ...q.steps.map((_, i) => "" + (i + 1)), "结论"].map((label, i) => (
            <button
              key={i}
              onClick={() => jump(i)}
              aria-label={i > 0 && i <= count ? "第 " + i + " 步" : label}
              aria-current={i === at ? "step" : undefined}
              data-past={i < at}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="walk-board">
          <div>
            {q.sketch && (done || (at === 0 && q.sketch.kind === "karyotype")) && (
              <StudySketch data={q.sketch} />
            )}
            <DataFigure key={at} frame={frame} />
            {done && "contrast" in q && q.contrast && <ResponseLines data={q.contrast} />}
          </div>
          <div className="walk-guide">
            {at === 0 &&
              ("check" in q ? (
                <Judgment check={q.check} value={state.guess} onChoose={(guess) => save({ guess })} />
              ) : (
                <>
                  <TryStep key={item.key + ":" + state.example.join(",")} label="先试一步" point={q.guide[0]} />
                  <details className="study-hint">
                    <summary>先想一想</summary>
                    <p>{q.hint}</p>
                  </details>
                </>
              ))}
            <div aria-live="polite" aria-atomic="true">
              {at > 0 && !done && (
                <div className="walk-row">
                  <span>{at}</span>
                  <div>
                    <Calculation line={q.steps[at - 1]} />
                  </div>
                </div>
              )}
              {done && (
                <div className="study-outcome">
                  {"result" in q ? (
                    q.result
                  ) : (
                    <>
                      {item.kind === "numeric" && item.metric}为 {withUnit(q)}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="walk-actions">
              {at > 0 && (
                <button className="icon" aria-label="上一步" onClick={() => jump(at - 1)}>
                  <ArrowLeft size={16} />
                </button>
              )}
              {!done ? (
                <>
                  <button className="primary next-stage" onClick={() => jump(at + 1)}>
                    {at === 0 ? "开始推演" : at === count ? "看结论" : "下一步"} <ArrowRight size={15} />
                  </button>
                  {at < count && (
                    <button className="text" onClick={() => jump(count + 1)}>
                      完整解答
                    </button>
                  )}
                </>
              ) : item.kind === "numeric" ? (
                <button className="primary" onClick={() => go(drillTarget(item.key))}>
                  同法换数 <ArrowRight size={15} />
                </button>
              ) : (
                <button className="primary" onClick={() => go(studyTarget(item.key))}>
                  换条件再判断 <ArrowRight size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {at > 1 && (
        <details className="study-recap" key={done ? "all" : "some"} open={done}>
          <summary>{done ? "完整推演" : "回看前 " + (at - 1) + " 步"}</summary>
          <ol>
            {q.steps.slice(0, at - 1).map((step, k) => (
              <li key={k}>
                <Calculation line={step} />
              </li>
            ))}
          </ol>
        </details>
      )}
      <label className="study-draft">
        我的推演草稿
        <textarea
          rows={2}
          maxLength={1600}
          value={state.draft}
          onChange={(e) => {
            ask(false);
            save({ draft: e.target.value });
          }}
          placeholder="先写下选择的理由或中间结果，草稿自动保存在本机"
        />
      </label>
      <div className="topic-actions">
        <button className="text" onClick={() => go(studyTarget(item.key))}>
          回到专题演示 <ArrowRight size={15} />
        </button>
        {(at > 0 || state.guess != null || state.draft) && (
          <button
            className="text alt"
            onClick={() => {
              if (!confirm && state.draft.trim()) {
                ask(true);
                return;
              }
              save({ draft: "", level: 0, guess: undefined });
              ask(false);
            }}
          >
            {confirm ? "确认清空草稿并重做" : "重新推演"}
          </button>
        )}
        {confirm && (
          <button type="button" className="text" onClick={() => ask(false)}>
            取消
          </button>
        )}
      </div>
    </section>
  );
}

export function Investigation({
  nav,
  go,
  openSource,
  p,
  write,
}: LearnProps & { p: Progress; write: (next: Progress) => void }) {
  const item = studyByKey.get(nav.topic!)!;
  const state = p.studies[item.key] ?? freshStudy(item);
  const walk = nav.tab === "例题推演";
  const save = (change: Partial<StudyState>) =>
    write({
      ...p,
      studies: { ...p.studies, [item.key]: { ...state, ...change, when: Math.max(Date.now(), p.updated + 1) } },
    });
  const props = { item, state, go, save };
  return (
    <section className="study" data-study={item.key}>
      <div className="line-title">
        <h2>{item.title}</h2>
        {item.kind === "numeric" && (
          <button className="text topic-drill" onClick={() => go(drillTarget(item.key))}>
            换数练习 <ArrowRight size={15} />
          </button>
        )}
      </div>
      {walk ? <Worked {...props} /> : <Live {...props} />}
      <div className="topic-explanation">
        <h3>怎样理解</h3>
        <p>{item.intro}</p>
        {item.formula && <MathLine value={item.formula} />}
        <p className="case-caution">{item.boundary}</p>
        <Sources item={item} open={openSource} />
      </div>
    </section>
  );
}
