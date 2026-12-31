import { ArrowRight, ChevronRight, Layers, ListChecks } from "lucide-react";
import { chapters, ordinal, units, labelOf, type Target } from "./course.ts";
import { bank, questionTarget, type Entry } from "./practice.ts";
import { selectCards, termItems, type DeckFilter } from "./cards.ts";
import { describePlace, resume, type Progress } from "./progress.ts";
import type { SetKind } from "./round.ts";

export type ReviewStart = {
  mode: "自测" | "术语翻卡";
  chapter: string;
  kind?: SetKind;
  filter?: DeckFilter;
  resume?: boolean;
};
export type ShowReview = (s: ReviewStart) => void;

const questions = new Map(chapters.map((c) => [c.id, bank.filter((e) => e.id.startsWith(c.id + "-"))]));
const allTerms = termItems(units);
function tally(items: Entry[], p: Progress) {
  const total = items.length;
  const right = items.filter((e) => p.responses[e.key]?.correct).length;
  const wrong = items.filter((e) => p.responses[e.key]?.correct === false).length;
  return { total, right, wrong, fresh: total - right - wrong };
}
type Summary = ReturnType<typeof tally>;
function Meter({ stats: { total, right, wrong } }: { stats: Summary }) {
  return (
    <span className="study-meter" aria-hidden="true">
      <span style={{ width: (right * 100) / total + "%" }} />
      <span style={{ width: (wrong * 100) / total + "%" }} />
    </span>
  );
}

export function Overview({ p, go, review }: { p: Progress; go: (t: Target) => void; review: ShowReview }) {
  const s = tally(bank, p);
  const due = selectCards(allTerms, p.terms, "待复习").length;
  const current = p.visited[0] && resume(p, p.visited[0]);
  const nextWrong = bank
    .filter((e) => p.responses[e.key]?.correct === false)
    .sort((a, b) => p.responses[b.key].when - p.responses[a.key].when)[0];
  const all: ReviewStart = { mode: "自测", chapter: "all" };
  return (
    <div className="study-overview">
      <div className="study-heading">
        <h3>随堂练习</h3>
        <small>
          已学完 {p.done.length} / {units.length} 节
        </small>
      </div>
      <Meter stats={s} />
      <div className="study-counts">
        <span>
          已答对 <b>{s.right}</b>
        </span>
        <span>
          待订正 <b>{s.wrong}</b>
        </span>
        <span>
          未作答 <b>{s.fresh}</b>
        </span>
      </div>
      <div className="study-actions">
        <button className="primary" onClick={() => review({ ...all, resume: !!p.round })}>
          <ListChecks size={17} />
          {p.round ? "继续自测 · " + p.round.picks.length + " / " + p.round.keys.length : "全书自测"}
        </button>
        {s.wrong > 0 && (
          <button className="secondary" onClick={() => review({ ...all, kind: "待订正" })}>
            重做错题
          </button>
        )}
        <button
          className="text"
          onClick={() => review({ mode: "术语翻卡", chapter: "all", filter: due ? "待复习" : "日常" })}
        >
          <Layers size={16} /> {due ? "复习到期术语 · " + due : "术语翻卡"}
        </button>
      </div>
      {current && (
        <button className="list-item study-last" onClick={() => go(current)}>
          <span>
            <small>最近学习 · {describePlace(current)}</small>
            <b>{labelOf(current.id)}</b>
          </span>
          <ArrowRight size={17} />
        </button>
      )}
      {nextWrong && (
        <button className="list-item study-last" onClick={() => go(questionTarget(nextWrong))}>
          <span>
            <small>最近错题 · {labelOf(nextWrong.id)}</small>
            <b>{nextWrong.q.prompt}</b>
          </span>
          <ArrowRight size={17} />
        </button>
      )}
      <div className="study-heading">
        <h3>按章练习</h3>
        <small>答对 / 总题数</small>
      </div>
      <div className="study-chapters">
        {chapters.map((c) => {
          const row = tally(questions.get(c.id)!, p);
          return (
            <button
              key={c.id}
              onClick={() =>
                review({
                  mode: "自测",
                  chapter: c.id,
                  kind: row.wrong ? "待订正" : row.fresh ? "未作答" : "全部题目",
                })
              }
              aria-describedby={"stats-" + c.id}
            >
              <span className="study-index">{ordinal(c)}</span>
              <span className="study-topic">
                {c.title}
                {!!row.wrong && <small>待订正 {row.wrong}</small>}
              </span>
              <Meter stats={row} />
              <span className="study-total">
                {row.right} / {row.total}
              </span>
              <ChevronRight size={15} />
              <span id={"stats-" + c.id} hidden>
                答对 {row.right} 题，待订正 {row.wrong} 题，未作答 {row.fresh} 题。点此按章练习。
              </span>
            </button>
          );
        })}
      </div>
      <p className="subtle">每道题按最近一次提交统计。手动标记学完不会改变答对题数。</p>
    </div>
  );
}
