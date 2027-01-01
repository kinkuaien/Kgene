import { TopicReading } from "./explore-view.tsx";
import { FigureInText, type FigureMemory } from "../labs/reading-figure.tsx";
import { figureTitle, illustratedBlocks } from "../labs/reading-index.ts";
import { TomatoCheck } from "../labs/tomato-check.tsx";
import { DrillView } from "./drill-view.tsx";
import { choicesFor, hasDrill, workedKey, drillKey, drillTarget, lastDrill, keyForVariant } from "./drills.ts";
import { Walk } from "./walk.tsx";
import { Seg } from "../labs/ui.tsx";
import { readTarget, useReading } from "./reading.ts";
import { accept, byKey, numberHint, sectionTarget, questionTarget, bank } from "./practice.ts";
import { validAnswer } from "./grading.ts";
import { useLayoutEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  BookOpenText,
  ChartNoAxesCombined,
  ChevronsDownUp,
  ChevronsUpDown,
  List,
  CircleAlert,
  CircleCheck,
  FileText,
  RotateCcw,
  X,
} from "lucide-react";
import {
  lessonFor,
  keyFor,
  pageId,
  pageRange,
  type Question,
  type Block,
  type Unit,
  type Target,
} from "./course.ts";
import { countCompleted, type Progress, type Answer } from "./storage.ts";
import { MathLine, Insight } from "../labs/ui.tsx";
import { numOf, chapterOf } from "./course.ts";

export type LearnProps = { unit: Unit; nav: Target; openSource: (p: string) => void; go: (t: Target) => void };
function Source({ ranges, id, onOpen }: { ranges: number[]; id: string; onOpen: (id: string) => void }) {
  return (
    <button className="pg-link" onClick={() => onOpen(pageId(id, ranges[0]))}>
      <FileText size={14} />
      {chapterOf(id).format} {pageRange(ranges)}
    </button>
  );
}
export function Equation({ block: b }: { block: Block }) {
  const [num, show] = useState(1);
  const lines = b.formula ?? [];
  return (
    <>
      {!!lines.length && (
        <div className="logic">
          {lines.slice(0, num).map((f, i) => (
            <div className="eq-row" key={i}>
              {lines.length > 1 && <span className="step-no">{i + 1}</span>}
              <MathLine value={f} />
            </div>
          ))}
          {lines.length > 1 && (
            <div className="step-tools">
              {num < lines.length ? (
                <>
                  <button type="button" className="text" onClick={() => show((n) => n + 1)}>
                    展开下一式 <ChevronDown size={16} />
                  </button>
                  <button type="button" className="text alt" onClick={() => show(lines.length)}>
                    全部展开
                  </button>
                </>
              ) : (
                <button type="button" className="text" onClick={() => show(1)}>
                  收起推导
                </button>
              )}
              <small>
                {num} / {lines.length}
              </small>
            </div>
          )}
        </div>
      )}
      {b.symbols && <p className="symbols">{b.symbols}</p>}
    </>
  );
}
export function Article({
  unit,
  nav,
  openSource,
  go,
  readingAt,
  memory,
}: LearnProps & { readingAt: (t: Target) => void; memory: FigureMemory }) {
  const a = lessonFor(unit.id);
  const paper = useReading(nav, readingAt);
  const figures = illustratedBlocks(unit.id);
  const [folded, fold] = useState<number[]>([]);
  const someOpen = folded.length < figures.length;
  function open(block: number) {
    fold((list) => (list.includes(block) ? list.filter((i) => i !== block) : list));
  }
  // An explicit jump reopens only the destination. Reading positions saved
  // from ordinary scrolling do not change nav or unfold any other diagrams.
  useLayoutEffect(() => {
    if (nav.figure != null) open(nav.figure);
  }, [nav]);
  const exercises = bank.filter((item) => item.id === unit.id);
  return (
    <div className="paper" ref={paper}>
      <div className="reading-tools">
        <label className="jump-select">
          <List size={16} />
          本节目录
          <ChevronDown size={15} />
          <select aria-label="本节目录" value="" onChange={(e) => go(readTarget(unit.id, e.target.value))}>
            <option value="" disabled>
              跳到本节…
            </option>
            <option value="intro">本节开头</option>
            {a.blocks.map((b, i) => (
              <option key={i} value={"section-" + i}>
                {b.title}
              </option>
            ))}
            {figures.map((i) => (
              <option key={"fig" + i} value={"figure-" + i}>
                图解 · {figureTitle(unit.id, i)}
              </option>
            ))}
            <option value="term-0">中英术语</option>
            <option value="summary">本节要点</option>
          </select>
        </label>
        {figures.length > 0 && (
          <button className="text" onClick={() => go({ id: unit.id, tab: "知识讲解", figure: figures[0] })}>
            <ChartNoAxesCombined size={16} /> 本节图解{figures.length > 1 ? " · " + figures.length : ""}
          </button>
        )}
        <button className="text" onClick={() => go({ id: unit.id, reading: true })}>
          <BookOpenText size={16} />
          对照课本
        </button>
        {figures.length > 0 && (
          <button
            type="button"
            className="text alt rd-all"
            aria-expanded={someOpen}
            aria-controls={figures.map((i) => "diagram-" + i).join(" ")}
            onClick={() => fold(someOpen ? figures : [])}
          >
            {someOpen ? <ChevronsDownUp size={16} /> : <ChevronsUpDown size={16} />}
            {someOpen ? "收起图解" : "展开图解"}
          </button>
        )}
      </div>
      <p className="lead">{a.intro}</p>
      {a.blocks.map((b, i) => (
        <section className="section" key={i} id={"section-" + i} data-found={i === nav.block || undefined}>
          <div className="line-title">
            <h2>{b.title}</h2>
            <Source ranges={b.pages} id={unit.id} onOpen={openSource} />
          </div>
          <p>{b.body}</p>
          <Equation block={b} />
          <FigureInText
            memory={memory}
            id={unit.id}
            block={i}
            go={go}
            figures={figures}
            folded={folded.includes(i)}
            toggle={() => (folded.includes(i) ? open(i) : fold([...folded, i]))}
          />
          <div className="section-practice">
            {exercises
              .filter((item) => item.section === i)
              .map((item) => (
                <button key={item.key} className="text" onClick={() => go(questionTarget(item))}>
                  练习第 {item.number} 题 <ArrowRight size={15} />
                </button>
              ))}
          </div>
        </section>
      ))}
      <TopicReading id={unit.id} go={go} />
      <Insight>
        <b>容易混淆的地方</b>
        <p>{a.trap}</p>
      </Insight>
      <section className="section">
        <h2>中英术语</h2>
        <dl className="glossary">
          {unit.terms.map(([cn, en, d], i) => (
            <div id={"term-" + i} data-found={i === nav.term || undefined} key={cn}>
              <dt>
                {cn} <span lang="en">{en}</span>
              </dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="section" id="summary" data-found={nav.summary || undefined}>
        <h2>本节要点</h2>
        <p>{a.takeaway}</p>
      </section>
      <button className="primary" onClick={() => go({ id: unit.id, tab: "例题推演" })}>
        试做例题 <ArrowRight size={17} />
      </button>
    </div>
  );
}
type Stored = { p: Progress; write: (p: Progress) => void };
export function Cases({
  unit,
  nav,
  go,
  openSource,
  p,
  write,
  browse,
}: LearnProps & Stored & { browse: () => void }) {
  const d = unit.worked;
  const { level, draft } = p.solutions[unit.id] ?? { level: 0, draft: "" };
  function save(level: number, draft: string) {
    write({
      ...p,
      solutions: { ...p.solutions, [unit.id]: { level, draft, when: Math.max(Date.now(), p.updated + 1) } },
    });
  }
  const practice = () => go(lastDrill(unit.id, p.drills));
  const worked = workedKey(unit.id);
  const related = choicesFor(unit.id).filter((c) => c.key !== worked);
  return (
    <div className="paper">
      {hasDrill(unit.id) && (
        <div className="drill-switch">
          <Seg
            label="例题方式"
            values={["原例推演", "换数练习"]}
            value={nav.drill ? "换数练习" : "原例推演"}
            set={(v) => (v === "换数练习" ? practice() : go({ id: unit.id, tab: "例题推演" }))}
          />
        </div>
      )}
      {nav.drill ? (
        <DrillView unit={unit} p={p} write={write} go={go} browse={browse} code={drillKey(nav)} />
      ) : (
        <section className="case">
          <div className="line-title">
            <h2>
              例 {numOf(unit.id)}　{unit.title}
            </h2>
            {!!d.source?.length && <Source ranges={d.source} id={unit.id} onOpen={openSource} />}
          </div>
          {d.source && <small className="source-credit">据本节课件例题改编</small>}
          <p>{d.question}</p>
          {unit.id === "C14-U02" && <TomatoCheck />}
          <Walk
            unit={unit}
            level={level}
            draft={draft}
            save={save}
            practice={worked ? () => go(drillTarget(worked)) : practice}
          />
          {level > d.steps.length && related.length > 0 && (
            <details className="related-exercises">
              <summary>
                {worked ? "本节其他换数题" : "按题型选练习"} · {related.length}
              </summary>
              {related.map((c) => (
                <button type="button" className="text" key={c.key} onClick={() => go(drillTarget(c.key))}>
                  {c.title}
                  <ArrowRight size={15} />
                </button>
              ))}
            </details>
          )}
        </section>
      )}
      <button className="text proceed" onClick={() => go({ id: unit.id, tab: "随堂练习" })}>
        独立练习 <ArrowRight size={16} />
      </button>
    </div>
  );
}
export function Quiz({
  unit,
  nav,
  p,
  write,
  next,
  go,
}: {
  unit: Unit;
  nav: Target;
  p: Progress;
  write: (p: Progress) => void;
  next: () => void;
  go: (x: Target) => void;
}) {
  const qs = lessonFor(unit.id).questions;
  const i = nav.quiz != null && qs[nav.quiz] ? nav.quiz : 0;
  const k = keyFor(unit.id, i),
    a = p.responses[k],
    q = qs[i];
  const similar = keyForVariant(unit.id, i);
  function swap(index: number) {
    if (i !== index) go({ id: unit.id, tab: "随堂练习", quiz: index });
  }
  return (
    <div className="paper">
      <div className="q-nav">
        {qs.map((_, j) => (
          <button key={j} className={j === i ? "current" : ""} aria-current={i === j} onClick={() => swap(j)}>
            {p.responses[keyFor(unit.id, j)]?.correct && <Check size={15} />}第 {j + 1} 题
          </button>
        ))}
        <small>
          已答对 {countCompleted(p, unit.id)} / {qs.length}
        </small>
      </div>
      <QuestionCard
        key={k}
        itemKey={k}
        q={q}
        answer={a}
        input={p.working[k]?.input}
        onEdit={(value) =>
          write({
            ...p,
            working: { ...p.working, [k]: { input: value, when: Math.max(Date.now(), p.updated + 1) } },
          })
        }
        record={(value) => write(accept(p, k, value))}
      >
        {(result, retry) => (
          <div className="walk-actions">
            {!result.correct && (
              <button className="primary" onClick={retry}>
                <RotateCcw size={16} />
                再试一次
              </button>
            )}
            {i < qs.length - 1 ? (
              <button className={result.correct ? "primary" : "secondary"} onClick={() => swap(i + 1)}>
                下一题 <ArrowRight size={16} />
              </button>
            ) : countCompleted(p, unit.id) === qs.length ? (
              <button className="primary" onClick={next}>
                完成本节 <ArrowRight size={16} />
              </button>
            ) : (
              <button
                className="secondary"
                onClick={() => swap(qs.findIndex((_, j) => !p.responses[keyFor(unit.id, j)]?.correct))}
              >
                回看未通过题目
              </button>
            )}
            {result.correct && (
              <button className="text alt" onClick={retry}>
                重新作答
              </button>
            )}
            <button className="text" onClick={() => go(sectionTarget(byKey.get(k)!))}>
              复习讲解
            </button>
            {hasDrill(unit.id) && (
              <button
                className="text"
                onClick={() => go(similar ? drillTarget(similar) : lastDrill(unit.id, p.drills))}
              >
                {similar ? "同类换数练习" : "本节换数练习"}
              </button>
            )}
          </div>
        )}
      </QuestionCard>
    </div>
  );
}

export function QuestionCard({
  q,
  answer: a,
  itemKey,
  input,
  onEdit,
  record,
  fresh = false,
  children,
}: {
  q: Question;
  answer?: Answer;
  itemKey: string;
  input?: string;
  onEdit: (s: string) => void;
  record: (s: string) => void;
  fresh?: boolean;
  children: (answer: Answer, retry: () => void) => ReactNode;
}) {
  const select = onEdit;
  const entry = byKey.get(itemKey)!;
  const [invalid, mark] = useState(false);
  const result = input === undefined ? a : undefined;
  const current = input ?? a?.last ?? "";
  const hint = result && !result.correct ? numberHint(entry, current) : undefined;
  const block = lessonFor(entry.id).blocks[entry.section];
  function submit() {
    if (!validAnswer(q, current)) {
      mark(true);
      return;
    }
    record(current);
    mark(false);
  }
  const explanation = q.kind === "choice" ? q.feedback[Number(current)] : q.explanation;
  const right =
    q.kind === "choice"
      ? String.fromCharCode(65 + q.correct) + " · " + q.options[q.correct]
      : String(Number(q.answer.toPrecision(10))) + " " + q.unit;
  return (
    <>
      <form
        className="quiz"
        onSubmit={(e) => {
          e.preventDefault();
          if (!result) submit();
        }}
      >
        <h2 tabIndex={fresh ? -1 : undefined}>{q.prompt}</h2>
        {q.kind === "choice" ? (
          <div className="choices" role="group" aria-label="答案选项">
            {q.options.map((s, j) => {
              const picked = String(j) === current;
              return (
                <button
                  type="button"
                  disabled={!!result}
                  aria-pressed={picked}
                  key={j}
                  onClick={() => {
                    select(String(j));
                    mark(false);
                  }}
                  className={
                    result ? (j === q.correct ? "right" : picked ? "wrong" : "") : picked ? "picked" : ""
                  }
                >
                  <i>{String.fromCharCode(65 + j)}</i>
                  <span>{s}</span>
                  {result && (j === q.correct ? <Check size={19} /> : picked ? <X size={19} /> : null)}
                </button>
              );
            })}
          </div>
        ) : (
          <label className="entry">
            <input
              value={current}
              maxLength={120}
              readOnly={!!result}
              type="text"
              autoComplete="off"
              aria-label="数值答案"
              placeholder="输入数值或分数"
              onChange={(e) => {
                select(e.target.value);
                mark(false);
              }}
            />
            <span>{q.unit}</span>
            {q.tolerance > 0 && <small>允许误差 ±{q.tolerance}</small>}
          </label>
        )}
        {invalid && (
          <p role="alert">
            {q.kind === "choice"
              ? "请先选择一个答案。"
              : "请填写有限的数字，单位不用输入。可以用分数，如 1/2。"}
          </p>
        )}
        {result ? (
          <div className={"feedback " + (result.correct ? "right" : "wrong")} role="status">
            <h3>
              {result.correct ? (
                <>
                  <CircleCheck size={18} />
                  答对了
                </>
              ) : (
                <>
                  <CircleAlert size={18} />
                  再看一下这一步
                </>
              )}
            </h3>
            {hint && (
              <p className="reason-hint">
                <b>核对这一步　</b>
                {hint}
              </p>
            )}
            <p>{explanation}</p>
            {!result.correct && (
              <p>
                参考答案为 <b>{right}</b>
                {q.kind === "choice" && "。" + q.feedback[q.correct]}
              </p>
            )}
            <details className="reason-lesson">
              <summary>回顾考点 · {block.title}</summary>
              <p>{block.body}</p>
              <Equation block={block} />
            </details>
          </div>
        ) : (
          <button className="primary" type="submit">
            提交答案 <ArrowRight size={17} />
          </button>
        )}
      </form>
      {result && children(result, () => select(""))}
    </>
  );
}
