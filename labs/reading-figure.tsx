import { useLayoutEffect, useState } from "react";
import {
  ArrowUp,
  ArrowDown,
  Pin,
  PinOff,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  ChartNoAxesCombined,
} from "lucide-react";
import { practiceAfterFigure } from "../app/figure-practice.ts";
import type { Target } from "../app/course.ts";
import { axisLabel, axisValue, defaults, replaceValue } from "../app/explore-kit.ts";
import { Range, Seg } from "./ui.tsx";
import { ReadingFigure as ApplicationFigure } from "./application-reading.tsx";
import { ReadingGraphic } from "./reading-shapes.tsx";
import { inlineModels, figureTitle } from "./reading-index.ts";
import type { Reading } from "./read-kit.ts";

const summarize = (model: Reading, values: number[]) =>
  model.axes.map((a, i) => a.label + " · " + axisLabel(a, values[i])).join("，");

// Keep a pinned comparison on the way to a practice problem and back.
// This temporary map belongs to one lesson, outside the persisted record.
export type FigureMemory = Map<number, { values: number[]; pin?: number[] }>;
function ChangingFigure({ model, block, memory }: { model: Reading; block: number; memory: FigureMemory }) {
  const [values, update] = useState(() => memory.get(block)?.values ?? defaults(model));
  const [pin, hold] = useState<number[] | undefined>(() => memory.get(block)?.pin);
  useLayoutEffect(() => {
    memory.set(block, { values, pin });
  }, [memory, block, values, pin]);
  const [reset, redraw] = useState(0);
  const now = model.show(values);
  const changed = !!pin && pin.some((v, i) => v !== values[i]);
  const before = changed ? model.show(pin) : undefined;
  return (
    <figure className="kg18-inline rd-figure" aria-label={model.title}>
      <figcaption>
        <span>{model.title}</span>
        <span className="rd-buttons">
          <button
            type="button"
            className="text"
            aria-pressed={!!pin}
            onClick={() => hold(pin ? undefined : values)}
          >
            {pin ? <PinOff size={15} /> : <Pin size={15} />}
            {pin ? "取消对照" : "固定对照"}
          </button>
          <button
            type="button"
            className="text alt"
            onClick={() => {
              update(defaults(model));
              hold(undefined);
              redraw((i) => i + 1);
            }}
          >
            <RotateCcw size={15} />
            重置
          </button>
        </span>
      </figcaption>
      <div className="rd-controls" data-size={model.axes.length}>
        {model.axes.map((a, i) => {
          const set = (v: number) => update((previous) => replaceValue(previous, i, v));
          return "labels" in a ? (
            <Seg<number>
              key={i}
              label={a.label}
              showLabel
              values={a.labels.map((_, idx) => axisValue(a, idx))}
              names={a.labels}
              value={values[i]}
              set={set}
            />
          ) : (
            <Range key={i} {...a} value={values[i]} set={set} />
          );
        })}
      </div>
      {pin && !changed && (
        <div className="rd-message" role="status">
          已固定「{summarize(model, pin)}」。改变条件，比较两幅图。
        </div>
      )}
      <div className="rd-images" data-together={changed}>
        {pin && before && (
          <div className="rd-image rd-original" role="group" aria-label="固定的条件">
            <div className="rd-snapshot">
              <b>固定</b>
              {summarize(model, pin)}
            </div>
            <ReadingGraphic graphic={before.graphic} companion={now.graphic} />
            <p className="rd-summary">{before.outcome}</p>
          </div>
        )}
        <div className="rd-image rd-current" role="group" aria-label="当前条件">
          {changed && (
            <div className="rd-snapshot">
              <b>当前</b>
              {summarize(model, values)}
            </div>
          )}
          <div key={reset + "-" + values.join(",")} className="rd-canvas" data-kind={now.graphic.kind}>
            <ReadingGraphic graphic={now.graphic} companion={before?.graphic} />
          </div>
          <div role="status" aria-atomic="true">
            <p className="rd-summary">{now.outcome}</p>
          </div>
        </div>
      </div>
      <p className="rd-why">{now.why}</p>
    </figure>
  );
}

type Props = {
  id: string;
  block: number;
  go: (t: Target) => void;
  figures: number[];
  memory: FigureMemory;
  folded: boolean;
  toggle: () => void;
};
export function FigureInText({ id, block, go, figures, folded, toggle, memory }: Props) {
  const [showLinks, show] = useState(false);
  const index = figures.indexOf(block);
  if (index < 0) return null;
  const model = inlineModels.get(id + "/" + block);
  const jump = (i: number) => go({ id, tab: "知识讲解", figure: figures[i] });
  const name = figureTitle(id, block);
  const links = practiceAfterFigure(id, block);
  const related = "rd-exercises-" + block;
  const panel = "diagram-" + block;
  function change() {
    toggle();
    // A collapsed picture can be several screens tall on a phone. Keep the
    // keyboard focus and the viewport near the question, even after folding.
    requestAnimationFrame(() => {
      const root = document.getElementById("figure-" + block);
      if (root?.dataset.key !== id + "/" + block) return;
      const focus = folded ? root : root.querySelector<HTMLButtonElement>(".rd-closed");
      focus?.focus({ preventScroll: true });
      root.scrollIntoView({ block: folded ? "start" : "nearest" });
    });
  }
  return (
    <div
      id={"figure-" + block}
      className="reading-graphic"
      data-key={id + "/" + block}
      data-collapsed={folded || undefined}
      tabIndex={-1}
      role="group"
      aria-label={name}
    >
      {folded && (
        <button
          type="button"
          className="rd-closed"
          aria-controls={panel}
          aria-expanded={false}
          onClick={change}
        >
          <ChartNoAxesCombined size={17} />
          <span>图解 · {name}</span>
          <ChevronDown size={16} />
        </button>
      )}
      <div id={panel} hidden={folded}>
        {model ? (
          <ChangingFigure key={id + "/" + block} model={model} memory={memory} block={block} />
        ) : (
          <ApplicationFigure id={id} block={block} />
        )}
        <div className="rd-jumps">
          <button
            type="button"
            className="text alt rd-close"
            aria-expanded={true}
            aria-controls={panel}
            aria-label={"收起图解 · " + name}
            onClick={change}
          >
            <ChevronUp size={15} />
            收起
          </button>
          {figures.length > 1 && (
            <small>
              {index + 1} / {figures.length}
            </small>
          )}
          {links.length > 0 && (
            <button
              className="text rd-more"
              type="button"
              aria-controls={related}
              aria-expanded={showLinks}
              onClick={() => show(!showLinks)}
            >
              接着练 <ChevronDown size={15} />
            </button>
          )}
          {index > 0 && (
            <button
              className="text"
              aria-label="上一幅"
              title={figureTitle(id, figures[index - 1])}
              onClick={() => jump(index - 1)}
            >
              <ArrowUp size={14} />
              <span className="rd-dir">上一幅</span>
            </button>
          )}
          {index < figures.length - 1 && (
            <button
              className="text"
              aria-label="下一幅"
              title={figureTitle(id, figures[index + 1])}
              onClick={() => jump(index + 1)}
            >
              <ArrowDown size={14} />
              <span className="rd-dir">下一幅</span>
            </button>
          )}
        </div>
        {links.length > 0 && (
          <div id={related} hidden={!showLinks} className="rd-exercises">
            {showLinks &&
              links.map(({ key, title, example, practice }) => (
                <div key={key} className="rd-task" role="group" aria-label={title}>
                  <b>{title}</b>
                  <div>
                    {example && (
                      <button className="text" type="button" onClick={() => go(example)}>
                        分步推演
                      </button>
                    )}
                    {practice && (
                      <button className="text" type="button" onClick={() => go(practice)}>
                        换数练习
                      </button>
                    )}
                  </div>
                </div>
              ))}
            <small>每题使用自己的条件，已有的草稿会保留。</small>
          </div>
        )}
      </div>
    </div>
  );
}
