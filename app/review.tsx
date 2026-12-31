import { useState, useMemo, useEffect, useRef } from "react";
import { ArrowRight, ArrowLeft, ChevronRight, RotateCcw, Shuffle, Check, RefreshCcw } from "lucide-react";
import { chapters, chapterOf, units, labelOf, numOf, type Unit, type Target } from "./course.ts";
import type { Progress } from "./progress.ts";
import {
  answerRound,
  startRound,
  currentIndex,
  results,
  byKey,
  sectionTarget,
  questionTarget,
  type Round as Session,
} from "./practice.ts";
import { assess, daysLeft, selectCards, termItems, type DeckFilter, type TermItem } from "./cards.ts";
import type { ReviewStart } from "./study.tsx";
import { Seg } from "../labs/ui.tsx";
type Go = (t: Target) => void;
import rawTopics from "../course/topics.json";
import { QuestionCard } from "./learn.tsx";
import { shuffled, draw, pool, reviewDraw, type SetKind } from "./round.ts";
const modes = ["要点", "术语翻卡", "例题", "待订正", "自测"] as const;
type Mode = (typeof modes)[number];
function Deck({
  cards,
  go,
  p,
  write,
  initial,
}: {
  cards: TermItem[];
  go: Go;
  p: Progress;
  write: Write;
  initial?: DeckFilter;
}) {
  const [filter, setFilter] = useState<DeckFilter>(initial ?? "日常");
  const [stack, put] = useState(() => selectCards(cards, p.terms, filter));
  const [total, setTotal] = useState(stack.length);
  const [face, flip] = useState(false);
  const [seen, set] = useState(0);
  const [en, lang] = useState(false);
  const item = stack[0];
  const due = selectCards(cards, p.terms, "待复习").length;
  const unseen = cards.filter((c) => !p.terms[c.key]).length;
  const next = item ? daysLeft(assess(p.terms[item.key], true)) : 0;
  function decide(ok: boolean) {
    const when = Math.max(Date.now(), p.updated + 1);
    const memory = assess(p.terms[item.key], ok, when);
    write({ ...p, terms: { ...p.terms, [item.key]: memory } });
    put(ok ? stack.slice(1) : [...stack.slice(1), item]);
    flip(false);
    set(seen + 1);
  }
  function restart(mode: DeckFilter) {
    const batch = selectCards(cards, p.terms, mode);
    setFilter(mode);
    setTotal(batch.length);
    set(0);
    put(batch);
    flip(false);
  }
  return (
    <div className="deck">
      <div className="card-filters">
        <label>
          卡片范围
          <select value={filter} onChange={(e) => restart(e.target.value as DeckFilter)}>
            <option value="日常">待复习和新词</option>
            <option value="待复习">只看待复习</option>
            <option value="全部">全部术语</option>
          </select>
        </label>
        <span>
          待复习 {due} · 新词 {unseen}
        </span>
      </div>
      <div className="review-stats">
        <strong aria-live="polite">
          本轮记住 {total - stack.length} / {total} 张
        </strong>
        {item && (
          <button
            className="text"
            onClick={() => {
              put(shuffled(stack));
              flip(false);
            }}
            disabled={stack.length < 2}
          >
            <Shuffle size={15} />
            打乱
          </button>
        )}
      </div>
      {item ? (
        <>
          <button className="flash" onClick={() => flip(!face)} aria-expanded={face}>
            <span>
              {numOf(item.id)}　{face ? "释义" : "回想含义，再点击翻面"}
            </span>
            <b lang={en ? "en" : "zh-CN"}>{item.term[en ? 1 : 0]}</b>
            {face && (
              <>
                <strong lang={en ? "zh-CN" : "en"}>{item.term[en ? 0 : 1]}</strong>
                <span>{item.term[2]}</span>
              </>
            )}
            <RefreshCcw size={17} />
          </button>
          <div className="deck-actions">
            <button className="secondary" onClick={() => decide(false)}>
              <ArrowLeft size={16} />
              再想一次
            </button>
            <button className="primary" onClick={() => decide(true)}>
              记住了
              <Check size={16} />
            </button>
          </div>
          <label className="deck-lang">
            <input
              type="checkbox"
              checked={en}
              onChange={(e) => {
                lang(e.target.checked);
                flip(false);
              }}
            />{" "}
            先看英文
          </label>
          <button className="text" onClick={() => go({ id: item.id, tab: "知识讲解", term: item.index })}>
            回到 {labelOf(item.id)} <ArrowRight size={15} />
          </button>
          <p className="subtle">
            点「再想一次」会把这张卡放到队尾。点「记住了」后，{next === 1 ? "明天" : next + " 天后"}
            再复习。记录会保存在本机。
          </p>
        </>
      ) : (
        <div className="empty">
          <p>{seen ? "本轮已记住 " + total + " 张术语卡。" : "这个范围内暂时没有需要复习的术语。"}</p>
          <button className="text" onClick={() => restart(filter === "待复习" && unseen ? "日常" : "全部")}>
            <RotateCcw size={15} /> {filter === "待复习" && unseen ? "继续学新词" : "重练全部术语"}
          </button>
        </div>
      )}
    </div>
  );
}
type Write = (next: Progress) => void;
const byNumber = new Map(units.map((u) => [numOf(u.id), u]));
const topics = rawTopics.map((x, i) => ({
  ...x,
  id: "topic-" + i,
  list: x.path.split(" ").map((s) => byNumber.get(s)!),
}));
const sourceNames = ["", "《重点整理》10 页版", "《复习重点合集》22 页版", "《考试题库汇总含答案》18 页版"];

function Round({
  session: r,
  done,
  p,
  write,
  go,
  finish,
  close,
  again,
}: {
  session: Session;
  done: boolean;
  p: Progress;
  write: Write;
  go: Go;
  finish: () => void;
  close: () => void;
  again: (keys: string[]) => void;
}) {
  const items = r.keys.map((k) => byKey.get(k)!);
  const position = currentIndex(r);
  const item = done ? undefined : items[position];
  const answers = results(r),
    correct = answers.filter((a) => a.correct).length,
    wrong = answers.filter((a) => !a.correct).map((a) => a.item.key);
  const last = answers[position];
  const update = (changes: Partial<Session>) =>
    write({ ...p, round: { ...r, ...changes, when: Math.max(Date.now(), p.updated + 1) } });
  function advance() {
    if (position + 1 === items.length) finish();
    else update({ feedback: false, input: "" });
  }
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scroller.current;
    box?.closest(".dialog-body")?.scrollTo(0, 0);
    box?.querySelector<HTMLElement>("h2,h3")?.focus({ preventScroll: true });
  }, [position, done]);
  return (
    <div className="round" ref={scroller}>
      {item ? (
        <>
          <div className="round-score">
            <strong>
              第 {position + 1} / {items.length} 题
            </strong>
            <span>已答对 {correct} 题</span>
            <button className="text alt" onClick={finish}>
              结束本轮
            </button>
          </div>
          <div className="round-bar" aria-hidden="true">
            <div style={{ width: (100 * answers.length) / items.length + "%" }} />
          </div>
          <small className="round-tag">{labelOf(item.id)}</small>
          <QuestionCard
            key={item.key}
            itemKey={item.key}
            q={item.q}
            fresh
            answer={
              r.feedback
                ? { correct: last.correct, last: last.value, when: r.when, wasWrong: !last.correct, tries: 1 }
                : undefined
            }
            input={r.feedback ? undefined : r.input}
            onEdit={(input) => update({ input })}
            record={(input) => write(answerRound({ ...p, round: { ...r, input } }))}
          >
            {() => (
              <div className="walk-actions">
                <button className="primary" onClick={advance}>
                  {position === items.length - 1 ? "查看本轮结果" : "下一题"}
                  <ArrowRight size={16} />
                </button>
                <button className="text" onClick={() => go(sectionTarget(item))}>
                  复习讲解 <ArrowRight size={16} />
                </button>
              </div>
            )}
          </QuestionCard>
        </>
      ) : (
        <>
          <h3 tabIndex={-1}>{answers.length === items.length ? "自测完成" : "本轮已结束"}</h3>
          <p role="status" className="round-result">
            已答 {answers.length} / {items.length} 题，答对 <strong>{correct}</strong> 题，答错{" "}
            {answers.length - correct} 题。
          </p>
          <div className="walk-actions">
            {!!wrong.length && (
              <button className="primary" onClick={() => again(shuffled(wrong))}>
                <RotateCcw size={17} />
                只重做本轮错题
              </button>
            )}
            <button className="secondary" onClick={close}>
              重新选题
            </button>
          </div>
          {answers.length > 0 && (
            <>
              <p className="subtle">本轮作答已计入对应小节，点题目可回看解析。</p>
              {answers.map((a, i) => {
                const v = items[i];
                return (
                  <button className="list-item" key={v.key} onClick={() => go(questionTarget(v))}>
                    <em className={a.correct ? "pass" : "again"}>{a.correct ? "答对" : "订正"}</em>
                    <span>
                      <b>{v.q.prompt}</b>
                      <small>{labelOf(v.id)}</small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                );
              })}
            </>
          )}
        </>
      )}
    </div>
  );
}
function SetBuilder({
  list,
  p,
  start,
  initial,
}: {
  list: Unit[];
  p: Progress;
  start: (keys: string[]) => void;
  initial?: SetKind;
}) {
  const filters: SetKind[] = ["全部题目", "未作答", "待订正", "曾经答错", "只算数值题"];
  const [kind, choose] = useState<SetKind>(initial ?? "全部题目"),
    [n, count] = useState(5);
  const [priority, prefer] = useState(true);
  const [replace, ask] = useState(false);
  const candidates = pool(list, p.responses, kind),
    len = candidates.length;
  const offered = [...new Set([5, 10, 20].map((i) => Math.min(i, len)))].filter(Boolean);
  const total = offered.find((v) => v >= n) ?? offered.at(-1) ?? 0;
  function launch() {
    if (p.round && !replace) {
      ask(true);
      return;
    }
    const items = priority ? reviewDraw(candidates, p.responses, total) : draw(candidates, total);
    start(items.map((v) => v.key));
  }
  return (
    <div className="round-setup">
      <Seg<SetKind>
        label="题目范围"
        showLabel
        values={filters}
        value={kind}
        set={(k) => {
          choose(k);
          ask(false);
        }}
        names={filters.map((v) => v + " " + pool(list, p.responses, v).length)}
      />
      {len > 0 ? (
        <>
          <Seg
            label="本轮题量"
            showLabel
            values={offered}
            names={offered.map((v) => v + " 题")}
            value={total}
            set={(n) => {
              count(n);
              ask(false);
            }}
          />
          <label className="priority-questions">
            <input type="checkbox" checked={priority} onChange={(e) => prefer(e.target.checked)} />{" "}
            优先待订正和未作答的题
          </label>

          {replace && <p role="alert">开始新自测会替换未完成的一轮。已提交的作答仍保留在随堂练习中。</p>}
          <div className="walk-actions">
            <button className="primary" onClick={launch}>
              <Shuffle size={17} />
              {replace ? "确认替换" : "开始自测"} · {total} 题
            </button>
            {replace && (
              <button className="text" onClick={() => ask(false)}>
                取消
              </button>
            )}
          </div>
          <small>
            {priority ? "先订正，再练新题，最后回顾较早答对的题。" : "随机选题，优先覆盖不同小节。"}
            每轮不重复。关闭后可继续自测。
          </small>
        </>
      ) : (
        <p className="empty">这里没有符合条件的题目。换一种题目范围试试。</p>
      )}
    </div>
  );
}

export function Review({
  current,
  go,
  p,
  write,
  startAt,
}: {
  current: Unit;
  go: Go;
  p: Progress;
  write: Write;
  startAt?: ReviewStart;
}) {
  const [chapter, setChapter] = useState(startAt?.chapter ?? chapterOf(current.id).id),
    [mode, switchMode] = useState<Mode>(startAt?.mode ?? "要点");
  const [thematic, select] = useState(0);
  const [topic, setTopic] = useState(topics.find((t) => t.list.includes(current)) ?? topics[0]);
  const [playing, play] = useState(!!startAt?.resume && !!p.round);
  const [result, showResult] = useState<Session | null>(null);
  const list = useMemo(
    () =>
      thematic
        ? topic.list
        : chapter === "saved"
          ? units.filter((u) => p.saved.includes(u.id))
          : chapters.filter((c) => chapter === "all" || chapter === c.id).flatMap((c) => c.units),
    [chapter, thematic, topic, p.saved],
  );
  const cards = useMemo(() => termItems(list), [list]);
  const mistakes = pool(list, p.responses, "待订正");
  const scope = thematic ? topic.id : chapter;
  const pending = p.round;
  const total = list.reduce((n, u) => n + u.questions.length, 0);
  const fresh = pool(list, p.responses, "未作答").length;
  function start(keys: string[]) {
    showResult(null);
    play(true);
    write({ ...p, round: startRound(keys) });
  }
  function finish() {
    showResult(p.round);
    write({ ...p, round: null });
  }
  function close() {
    showResult(null);
    play(false);
    switchMode("自测");
  }
  const session = result ?? pending;
  if (playing && session)
    return (
      <div className="review-body">
        <Round
          session={session}
          done={!!result}
          p={p}
          go={go}
          write={write}
          finish={finish}
          close={close}
          again={start}
        />
      </div>
    );
  return (
    <div className="review-body">
      {pending && (
        <div className="resume-session">
          <span>
            <b>上次自测</b>
            <small>
              已提交 {pending.picks.length} / {pending.keys.length} 题 ·{" "}
              {labelOf(byKey.get(pending.keys[currentIndex(pending)])!.id)}
            </small>
          </span>
          <button className="primary" onClick={() => play(true)}>
            继续自测 <ArrowRight size={16} />
          </button>
        </div>
      )}
      <div className="scope">
        <Seg label="复习分类" values={[0, 1]} names={["章节", "专题"]} value={thematic} set={select} />
        <select
          aria-label="复习范围"
          value={scope}
          onChange={(e) =>
            thematic ? setTopic(topics.find((t) => t.id === e.target.value)!) : setChapter(e.target.value)
          }
        >
          {thematic ? (
            topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))
          ) : (
            <>
              <option value="all">全部章节</option>
              <option value="saved">我的收藏 · {p.saved.length} 节</option>
              {chapters.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.chapter}　{c.title}
                </option>
              ))}
            </>
          )}
        </select>
      </div>
      {thematic === 1 && mode === "要点" && (
        <div className="topic-guide">
          <p>{topic.guide}</p>
          {topic.refs.length ? (
            <details>
              <summary>关联复习资料 · {topic.refs.length} 份</summary>
              {topic.refs.map(([n, pg]) => (
                <div key={n}>
                  {sourceNames[Number(n)]} 第 {pg} 页
                </div>
              ))}
              <p>按资料夹中 PDF 的物理页码定位。以上为同主题阅读线索，复习范围以授课要求为准。</p>
            </details>
          ) : (
            <small>按本书相关章节串联</small>
          )}
        </div>
      )}
      {!!total && mode !== "自测" && mode !== "术语翻卡" && (
        <div className="scope-counts">
          <span>
            答对 <b>{total - mistakes.length - fresh}</b>
          </span>
          <span>
            待订正 <b>{mistakes.length}</b>
          </span>
          <span>
            未作答 <b>{fresh}</b>
          </span>
        </div>
      )}
      <Seg<Mode>
        values={modes}
        names={["要点", "术语翻卡", "例题", "待订正 " + mistakes.length, "自测"]}
        value={mode}
        set={switchMode}
        label="复习方式"
      />
      {!list.length ? (
        <p className="empty">还没有收藏小节。点标题旁的收藏图标，即可在这里集中复习。</p>
      ) : mode === "自测" ? (
        <SetBuilder key={scope} list={list} p={p} start={start} initial={startAt?.kind} />
      ) : mode === "术语翻卡" ? (
        <Deck key={scope} cards={cards} go={go} p={p} write={write} initial={startAt?.filter} />
      ) : mode === "待订正" ? (
        mistakes.length ? (
          mistakes.map(({ unit, index, key }) => (
            <button
              className="list-item"
              key={key}
              onClick={() => go({ id: unit.id, quiz: index, tab: "随堂练习" })}
            >
              <span>
                <b>{unit.questions[index].prompt}</b>
                <small>
                  {labelOf(unit.id)} · 已作答 {p.responses[key].tries} 次
                </small>
              </span>
              <ArrowRight size={16} />
            </button>
          ))
        ) : (
          <p className="empty">当前范围没有待订正的练习。已订正题目可在「我的学习」中回看。</p>
        )
      ) : (
        <div className="matches">
          {list.map((u) => (
            <button
              key={u.id}
              className="list-item"
              onClick={() => go({ id: u.id, tab: mode === "例题" ? "例题推演" : "知识讲解" })}
            >
              <span>
                <b>
                  {labelOf(u.id)} {p.done.includes(u.id) && <Check size={14} aria-label="已学完" />}
                </b>
                <small>{mode === "例题" ? u.worked.question : u.takeaway}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
