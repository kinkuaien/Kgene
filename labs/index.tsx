import { Explorer } from "./compare.tsx";
import { useState } from "react";
import { Check, ArrowRight, RotateCcw, ChevronDown } from "lucide-react";
import type { LearnProps } from "../app/learn.tsx";
import type { Challenge } from "../app/course.ts";
import { models as application } from "./application.tsx";
import { models as intro } from "./intro.tsx";
import { models as linkage } from "./linkage.tsx";
import { models as evidence } from "./evidence.tsx";
import { models as mendel } from "./mendel.tsx";
import { models as chromosome } from "./chromosome.tsx";
import { models as molecular } from "./molecular.tsx";
import { models as regulation } from "./regulation.tsx";
import { models as quantitative } from "./quantitative.tsx";
import { models as population } from "./population.tsx";
import { models as development } from "./development.tsx";
export const models: Record<string, () => React.JSX.Element> = {
  ...intro,
  ...linkage,
  ...evidence,
  ...mendel,
  ...chromosome,
  ...molecular,
  ...regulation,
  ...development,
  ...population,
  ...quantitative,
  ...application,
};
export function Classify({ data }: { data: Challenge }) {
  const { items, groups } = data;
  const [current, set] = useState(0),
    [choices, pick] = useState<Record<number, number>>({});
  const [prompt, correct, explain] = items[current],
    sel = choices[current];
  const passed = (i: number) => items[i][1] === choices[i];
  const num = items.filter((_, i) => passed(i)).length;
  const finished = num === items.length;
  function reset() {
    pick({});
    set(0);
  }
  function next() {
    for (let j = 1; j <= items.length; j++) {
      const i = (current + j) % items.length;
      if (!passed(i)) {
        set(i);
        return;
      }
    }
  }
  return (
    <section className="challenge" aria-label={data.title}>
      <header>
        <div>
          <h2>{data.title}</h2>
          <p>{data.task}</p>
        </div>
        <button className="small" onClick={reset}>
          <RotateCcw size={15} />
          重置
        </button>
      </header>
      <div className="challenge-chips" role="group" aria-label="待判断的材料">
        {items.map((_, i) => (
          <button
            key={i}
            aria-label={"材料 " + (i + 1) + (passed(i) ? "，已通过" : "")}
            aria-current={i === current}
            onClick={() => set(i)}
            className={passed(i) ? "done" : ""}
          >
            {passed(i) && <Check size={14} />}
            {i + 1}
          </button>
        ))}
        <small>
          已判断正确 {num} / {items.length}
        </small>
      </div>
      <p className="case-prompt" aria-live="polite">
        {prompt}
      </p>
      <div className="case-options" role="group" aria-label="归类选项">
        {groups.map(([label, clue], i) => (
          <button
            aria-pressed={sel === i}
            key={i}
            className={sel === i ? (sel === correct ? "ok" : "miss") : ""}
            onClick={() => pick({ ...choices, [current]: i })}
          >
            <b>{label}</b>
            <span>{clue}</span>
          </button>
        ))}
      </div>
      {sel !== undefined && (
        <div className="case-explain">
          <div role="status">
            {sel === correct ? (
              <>
                <b>{finished ? "全部归类正确" : "判断正确"}</b>
                {explain}
              </>
            ) : (
              <>
                <b className="fail">再想想</b>
                {explain}
              </>
            )}
          </div>
          {sel === correct && !finished && (
            <button className="primary" onClick={next}>
              下一条 <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
export function Interactive({ unit, go }: LearnProps) {
  const Model = models[unit.id];
  return (
    <>
      {Model ? (
        <>
          <Explorer id={unit.id} Model={Model} />
          <details className="extra-challenge">
            <summary>
              <ChevronDown size={17} />
              再试一组　{unit.explore.title}
            </summary>
            <Classify data={unit.explore} />
          </details>
        </>
      ) : (
        <Classify data={unit.explore} />
      )}
      <div className="lab-next">
        <p>{unit.intro}</p>
        <button className="primary" onClick={() => go({ id: unit.id, tab: "知识讲解" })}>
          阅读讲解 <ArrowRight size={17} />
        </button>
      </div>
    </>
  );
}
