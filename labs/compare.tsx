import { Activity, createContext, useContext, useRef, useState, type JSX } from "react";
import { ArrowLeft, ArrowUpRight, Columns2, Lightbulb, RotateCcw } from "lucide-react";
import { comparisons } from "./comparisons.ts";

type Mode = 0 | 1 | 2 | "pair";
type Lab = {
  slot: 0 | 1 | 2;
  preview?: boolean;
  compare?: () => void;
  restart?: () => void;
};
export const Scene = createContext<Lab>({ slot: 0 });
export function usePreset() {
  return useContext(Scene).slot;
}
export function PanelTools({ reset }: { reset?: () => void }) {
  const { compare, slot, restart } = useContext(Scene);
  return (
    <div className="panel-tools">
      {compare && (
        <button className="compare-start small" onClick={compare}>
          <Columns2 size={15} />
          {slot ? "再看对照" : "对照观察"}
        </button>
      )}
      {(reset || restart) && (
        <button onClick={restart ?? reset} className="reset small">
          <RotateCcw size={15} />
          重置
        </button>
      )}
    </div>
  );
}
export function Explorer({ id, Model }: { id: string; Model: () => JSX.Element }) {
  const [mode, setMode] = useState<Mode>(0);
  const [show, setShow] = useState(false);
  const [revision, reread] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const spec = comparisons[id];
  if (!spec) return <Model />;
  const [question, labelA, labelB, resultA, resultB, why] = spec;
  const change = (mode: Mode) => {
    setMode(mode);
    requestAnimationFrame(() => {
      const area = root.current;
      if (!area) return;
      const title = area.querySelector<HTMLElement>(
        mode === "pair" ? ".contrast-title" : mode ? ".trial-status" : ".compare-start",
      );
      title?.focus({ preventScroll: true });
      const scroll = area.closest(".scroll");
      const bound = area.getBoundingClientRect();
      if (
        scroll &&
        (bound.top < scroll.getBoundingClientRect().top + 5 || bound.top > window.innerHeight - 140)
      )
        area.scrollIntoView({ block: "start" });
    });
  };
  const compare = () => change("pair");
  const own = () => change(0);
  return (
    <div ref={root} className="explorer">
      <Activity mode={mode === 0 ? "visible" : "hidden"}>
        <Scene.Provider value={{ slot: 0, compare }}>
          <div className="lab-original">
            <Model />
          </div>
        </Scene.Provider>
      </Activity>
      {mode === "pair" ? (
        <section className="compare-panel" aria-label="对照观察">
          <div className="contrast-top">
            <h2 className="contrast-title" tabIndex={-1}>
              {question}
            </h2>
            <button className="text" onClick={own}>
              <ArrowLeft size={16} />
              回到我的设置
            </button>
          </div>
          <div className="contrast-cases">
            {([1, 2] as const).map((i) => {
              const name = i === 1 ? "甲" : "乙",
                label = i === 1 ? labelA : labelB,
                result = i === 1 ? resultA : resultB;
              return (
                <section className="contrast-side" key={i} aria-label={name + "组 " + label}>
                  <div className="contrast-legend">
                    <i>{name}</i>
                    <h3>{label}</h3>
                    <button className="text" onClick={() => change(i)}>
                      操作{name}组<ArrowUpRight size={15} />
                    </button>
                  </div>
                  <div className="contrast-result">{result}</div>
                  <div className="contrast-diagram" role="img" aria-label={label + "。" + result}>
                    <div inert>
                      <Scene.Provider value={{ slot: i, preview: true }}>
                        <Model />
                      </Scene.Provider>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
          <div className="contrast-why">
            <button className="text" aria-expanded={show} onClick={() => setShow(!show)}>
              <Lightbulb size={17} />
              {show ? "收起解释" : "为什么会这样？"}
            </button>
            {show ? <p>{why}</p> : <span>先找出两幅图中变化的部分，再看解释。</span>}
          </div>
        </section>
      ) : mode !== 0 ? (
        <div className="trial-shell">
          <div className="trial-top">
            <strong className="trial-status" tabIndex={-1}>
              从{mode === 1 ? "甲" : "乙"}组开始 · {mode === 1 ? labelA : labelB}
            </strong>
            <button className="text" onClick={own}>
              <ArrowLeft size={15} />
              回到我的设置
            </button>
          </div>
          <Scene.Provider value={{ slot: mode, compare, restart: () => reread((n) => n + 1) }}>
            <Model key={mode + "-" + revision} />
          </Scene.Provider>
        </div>
      ) : null}
    </div>
  );
}
