import { figureTitle } from "../labs/reading-index.ts";
import { studyByKey, studyTarget } from "./explorations.ts";
import { drillTarget } from "./drills.ts";
import { bank, questionTarget } from "./practice.ts";
import { memo, useMemo, useRef, useState } from "react";
import { byOrigin, byAnswer, matchesDrill, drillKey, drillStatus, type DrillState } from "./drills.ts";
import { ArrowRight, ChevronDown, Search, Shuffle } from "lucide-react";
import {
  address,
  chapters,
  chapterOf,
  lessonFor,
  pageRange,
  search,
  searchModes,
  type Hit,
  type SearchMode,
  type Target,
} from "./course.ts";
import { Dialog } from "./dialogs.tsx";

import { MathLine, Seg } from "../labs/ui.tsx";

type Go = { go: (t: Target) => void };
const suggestions = [
  "三点测交",
  "伴性遗传",
  "χ²",
  "中心法则",
  "遗传率",
  "表观遗传",
  "母源效应",
  "Hardy-Weinberg",
  "例 2.3",
  "C02-P047",
];

// Typeset only the first line until the reader asks to see a derivation.
const FormulaResult = memo(function FormulaResult({ hit, go }: { hit: Hit } & Go) {
  const [show, expand] = useState(false);
  const { id, block, topic } = hit.target;
  const s = topic ? studyByKey.get(topic) : undefined;
  if (s?.formula)
    return (
      <article className="lookup">
        <small>{hit.desc}</small>
        <h3>{s.title}</h3>
        <div className="lookup-math">
          <MathLine value={s.formula} />
        </div>
        {show && (
          <div className="symbols">
            <p>{s.intro}</p>
            <p>{s.boundary}</p>
          </div>
        )}
        <div className="lookup-actions">
          <button className="text" aria-expanded={show} onClick={() => expand(!show)}>
            {show ? "收起" : "查看适用条件"} <ChevronDown size={16} />
          </button>
          <button className="text" onClick={() => go(hit.target)}>
            互动演示 <ArrowRight size={15} />
          </button>
          <button className="text" onClick={() => go(studyTarget(s.key, true))}>
            分步推演 <ArrowRight size={15} />
          </button>
          {s.kind === "numeric" && (
            <button className="text" onClick={() => go(drillTarget(s.key))}>
              换数练习 <ArrowRight size={15} />
            </button>
          )}
        </div>
      </article>
    );
  const b = lessonFor(id).blocks[block!],
    lines = b.formula!;
  return (
    <article className="lookup">
      <small>
        {hit.desc} · {chapterOf(id).format} {pageRange(b.pages)}
      </small>
      <h3>{hit.title}</h3>
      <div className="lookup-math">
        {lines.slice(0, show ? lines.length : 1).map((s, i) => (
          <MathLine key={i} value={s} />
        ))}
      </div>
      {show && <p className="symbols">{b.symbols}</p>}
      <div className="lookup-actions">
        <button className="text" aria-expanded={show} onClick={() => expand(!show)}>
          {show ? "收起" : lines.length > 1 ? "展开 " + lines.length + " 式与符号" : "查看符号含义"}{" "}
          <ChevronDown size={16} />
        </button>
        <button className="text" onClick={() => go(hit.target)}>
          查看讲解 <ArrowRight size={15} />
        </button>
        {block != null && figureTitle(id, block) && (
          <button className="text" onClick={() => go({ id, tab: "知识讲解", figure: block })}>
            看图解 <ArrowRight size={15} />
          </button>
        )}
        <button className="text" onClick={() => go({ id, tab: "例题推演" })}>
          看本节例题 <ArrowRight size={15} />
        </button>
        {bank
          .filter((v) => v.id === id && v.section === block)
          .map((v) => (
            <button className="text" key={v.key} onClick={() => go(questionTarget(v))}>
              练习第 {v.number} 题 <ArrowRight size={15} />
            </button>
          ))}
      </div>
    </article>
  );
});

export function Finder({
  go,
  close,
  drills,
  topicChapter,
  records,
}: Go & { close: () => void; drills?: boolean; topicChapter?: string; records: Record<string, DrillState> }) {
  const [q, set] = useState(""),
    [mode, change] = useState<SearchMode>(topicChapter ? "专题探究" : drills ? "换数练习" : "全部"),
    [chapter, choose] = useState(topicChapter ?? ""),
    [filter, narrow] = useState(""),
    hits = useMemo(() => {
      const all = search(q, mode, chapter);
      if (mode !== "换数练习" || !filter) return all;
      return all.filter((h) => {
        const key = drillKey(h.target);
        return matchesDrill(key, filter, records[key]);
      });
    }, [q, mode, chapter, filter, records]);
  const equations = mode === "公式速查";
  const [count, more] = useState(1),
    step = equations ? 10 : 35,
    limit = count * step;
  const [i, mark] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  function reset() {
    mark(0);
    more(1);
    if (ref.current) ref.current.scrollTop = 0;
  }
  function move(delta: number) {
    const idx = Math.max(0, Math.min(Math.min(hits.length, limit) - 1, i + delta));
    mark(idx);
    ref.current?.querySelectorAll("[data-match]")[idx]?.scrollIntoView({ block: "nearest" });
  }
  const heading = equations
    ? " 组公式"
    : mode === "换数练习"
      ? " 种换数练习"
      : mode === "专题探究"
        ? " 个专题"
        : mode === "找练习"
          ? " 道练习"
          : mode === "查课本"
            ? " 节课本索引"
            : mode === "互动图解"
              ? " 幅互动图解"
              : " 条内容";
  return (
    <Dialog title="搜索课程" dismiss={close} style="searcher">
      <div className="searchbox">
        <Search size={20} />
        <input
          type="search"
          autoComplete="off"
          aria-label="搜索课程"
          data-focus
          placeholder={
            equations
              ? "输入重组率、遗传率或小节号"
              : mode === "换数练习"
                ? "输入题型、关键词或小节号"
                : mode === "找练习"
                  ? "输入题干关键词或单元名称"
                  : mode === "查课本"
                    ? "输入小节号、关键词或中文 PDF 164"
                    : mode === "专题探究"
                      ? "搜专题、小节号或知识点"
                      : mode === "互动图解"
                        ? "搜图名、图中条件或小节号"
                        : "搜索中英文术语、例题、练习或页码"
          }
          value={q}
          onChange={(e) => {
            set(e.target.value);
            reset();
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              e.preventDefault();
              close();
              return;
            }
            if (e.key === "Enter" && hits[i]) {
              e.preventDefault();
              go(hits[i].target);
              return;
            }
            if (["ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              move(e.key === "ArrowUp" ? -1 : 1);
            }
          }}
        />
      </div>
      <Seg
        label="搜索范围"
        values={searchModes}
        value={mode}
        set={(m) => {
          if (m !== mode) narrow("");
          change(m);
          reset();
          if (m === "全部") {
            choose("");
          }
        }}
      />
      {mode !== "全部" && (
        <div className="search-filters">
          <div className="search-chapter">
            <select
              value={chapter}
              aria-label="检索章节"
              onChange={(e) => {
                choose(e.target.value);
                reset();
              }}
            >
              <option value="">全部章节</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.chapter ? c.chapter + " · " : ""}
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          {mode === "换数练习" && (
            <div className="drill-filter">
              <select
                value={filter}
                aria-label="题型或作答状态"
                onChange={(e) => {
                  narrow(e.target.value);
                  reset();
                }}
              >
                <option value="">全部题型</option>
                <optgroup label="题目来源">
                  {byOrigin.map((name) => (
                    <option value={name} key={name}>
                      {name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="上次作答">
                  {byAnswer.map((name) => (
                    <option value={name} key={name}>
                      {name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          )}
        </div>
      )}
      {q.trim() || mode !== "全部" ? (
        <>
          <div className="result-summary">
            <p className="subtle" role="status">
              {hits.length
                ? "找到 " + hits.length + heading
                : mode === "全部"
                  ? "没有匹配的内容。试试更短的关键词，或使用 C02-P026 这样的页码。"
                  : "当前范围内没有匹配项。试试切换章节或清空关键词。"}
            </p>
            {mode === "换数练习" && hits.length > 0 && (
              <button
                className="text"
                type="button"
                onClick={() => go(hits[Math.floor(Math.random() * hits.length)].target)}
              >
                <Shuffle size={16} />
                抽一题
              </button>
            )}
          </div>
          {!!hits.length && (
            <div className="matches" ref={ref}>
              {hits.slice(0, limit).map((v, j) =>
                equations ? (
                  <div key={address(v.target)} data-match className={j === i ? "selected-formula" : ""}>
                    <FormulaResult hit={v} go={go} />
                  </div>
                ) : (
                  <button
                    data-match
                    className={"list-item" + (j === i ? " highlighted" : "")}
                    key={j}
                    onClick={() => go(v.target)}
                  >
                    <em>
                      {mode === "换数练习"
                        ? drillStatus(drillKey(v.target), records[drillKey(v.target)])
                        : v.type}
                    </em>
                    <span>
                      <b>{v.title}</b>
                      <small>{v.desc}</small>
                    </span>
                    <ArrowRight size={16} />
                  </button>
                ),
              )}
              {limit < hits.length && (
                <button className="text" onClick={() => more(count + 1)}>
                  查看更多
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <p className="subtle">可以从这些内容开始</p>
          <div className="keywords">
            {suggestions.map((s) => (
              <button key={s} className="secondary" onClick={() => set(s)}>
                {s}
              </button>
            ))}
          </div>
        </>
      )}
    </Dialog>
  );
}
