import { applicationTitles } from "./reading-index.ts";
import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowDown } from "lucide-react";
import { Seg, green, violet } from "./ui.tsx";
import { percent } from "./math.ts";

// Small reading figures are exploratory. No scored answer or saved personal data.
function Figure({ title, children }: { title: string; children: ReactNode }) {
  return (
    <figure className="kg18-inline" aria-label={title}>
      <figcaption>{title}</figcaption>
      {children}
    </figure>
  );
}
function QuestionFlow() {
  const [reverse, direction] = useState(0),
    [chemical, kind] = useState(0);
  const a = chemical ? "一过性的叶色差异" : "家系中传递的叶色差异";
  const b = chemical ? "与小分子相互作用的产物" : "与叶色有关的基因";
  return (
    <Figure title={applicationTitles["C18-U01/4"]}>
      <div className="kg18-toggles">
        <Seg
          label="证据来源"
          showLabel
          values={[0, 1]}
          names={["家系记录", "短时响应"]}
          value={chemical}
          set={kind}
        />
        <Seg
          label="先知道什么"
          showLabel
          values={[0, 1]}
          names={["性状表现", chemical ? "作用对象" : "基因版本"]}
          value={reverse}
          set={direction}
        />
      </div>
      <div className="kg18-flow">
        <div>
          <small>已知</small>
          <b>{reverse ? b : a}</b>
        </div>
        <ArrowRight aria-hidden size={20} />
        <div>
          <small>有待解释</small>
          <b>{reverse ? a : b}</b>
        </div>
      </div>
      <p aria-live="polite">
        <b>
          {reverse ? "反向" : "正向"}
          {chemical ? "化学遗传学" : "遗传学"}
        </b>
        　{reverse ? "从指定对象出发，比较它对应的表现。" : "从观察到的差异出发，追问相关的遗传因素或产物。"}
        {chemical ? "短时响应没有提供跨代遗传证据。" : ""}
      </p>
    </Figure>
  );
}

const scores = [
  [70, 70],
  [45, 70],
  [45, 85],
  [70, 70],
];
function ScoreSheet() {
  const [version, show] = useState(1);
  const heads = ["参照", "甲", "乙", "丙"];
  const values = scores[version];
  return (
    <Figure title={applicationTitles["C18-U02/4"]}>
      <Seg
        label="选择要与参照比较的版本"
        showLabel
        values={[1, 2, 3]}
        names={heads.slice(1).map((n) => "版本" + n)}
        value={version}
        set={show}
      />
      <div className="kg18-scores">
        {["花色", "瓣形"].map((t, i) => (
          <div key={t}>
            <b>{t}评分</b>
            {[0, version].map((v) => (
              <div key={v}>
                <span>{heads[v]}</span>
                <div className="kg18-track">
                  <i style={{ width: scores[v][i] + "%", background: v ? violet : "#788399" }} />
                </div>
                <strong>{scores[v][i]}</strong>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p aria-live="polite">
        两项满分各 100。
        {values[0] === 70
          ? "版本丙的这两项记录都与参照相同。仅凭它们，还不能说这个版本没有其他影响。"
          : values[1] === 70
            ? "甲只在花色评分上有差异。换到乙，看另一项是否仍与参照相同。"
            : "乙有两项差异，方向还相反。这个现象与一因多效相容，仍需排除其他共同因素。"}
      </p>
    </Figure>
  );
}

function Transmission() {
  const [state, change] = useState(0),
    [read, pick] = useState(0);
  const mark2 = state === 1 ? "1" : "2";
  const seen = read ? mark2 : "1";
  const result =
    state === 2
      ? "无法判断，原来与 T 同一条的标记没有给出。"
      : state === 1
        ? "无法判断，标记 1 在两条上都有，不能分清来源。"
        : read
          ? "这次是重组。传出的 T 与标记 2 同行，组合和亲本原有的不同。"
          : "这次是非重组。传出的 T 仍和标记 1 同行。";
  const row = (name: string, m: string, t: string, lit: boolean) => (
    <div className="kg18-haplotype" data-lit={lit && t === "T"}>
      <span>{name}</span>
      <div className="kg18-rail">
        <b data-transmitted={lit}>{m}</b>
        <b data-transmitted={state === 0 && t === "T"}>{t}</b>
      </div>
    </div>
  );
  return (
    <Figure title={applicationTitles["C18-U03/2"]}>
      <Seg
        label="亲本的两条同源染色体"
        showLabel
        values={[0, 1, 2]}
        names={["已定相", "标记相同", "相位未知"]}
        value={state}
        set={(v) => {
          change(v);
          pick(0);
        }}
      />
      <div className="kg18-phase">
        {row("第一条", "1", state === 2 ? "?" : "T", state === 0 && read === 0)}
        {row("第二条", mark2, state === 2 ? "?" : "t", state === 0 && read === 1)}
      </div>
      <small>
        左侧是标记，右侧是 T 或 t。已知亲本有 T 和 t 各一份。深色标出可判读时传出的两项，问号表示相位未知。
      </small>
      {state !== 1 && (
        <Seg
          label="已确认传给子代的组合"
          showLabel
          values={[0, 1]}
          names={["1 与 T", "2 与 T"]}
          value={read}
          set={pick}
        />
      )}
      <p aria-live="polite">
        <b>读到 {seen} 与 T</b>　{result}
        {state === 0 ? "在这个两点模型下计入分母。" : "这一条暂不计入分母。"}
      </p>
    </Figure>
  );
}

const axes = [
  ["按结局入组", "回查标记记录", "病例对照", "两列人数由研究者抽取，可比较标记的比值。"],
  ["按旧档分组", "读取后续存档", "回顾性队列", "分组和后续结局在整理资料之前已经有记录。"],
  ["按现况分组", "等待后续记录", "前瞻性队列", "开始时确定组别，随后记录结局。"],
];
function Timeline() {
  const [design, choose] = useState(0);
  const [sample, follow, type, meaning] = axes[design];
  const cells = [
    ["早期标记", "结局状态", "开始研究"],
    ["旧档分组", "后续结局", "开始研究"],
    ["既往资料", "现在分组", "未来结局"],
  ][design];
  return (
    <Figure title={applicationTitles["C18-U04/1"]}>
      <Seg
        label="按图中符号切换"
        values={[0, 1, 2]}
        names={["图 a", "图 b", "图 c"]}
        value={design}
        set={choose}
      />
      <div className="kg18-clock" role="group" aria-label="资料和研究起点的时间先后">
        <div className="kg18-caption">
          <span>较早</span>
          <span>时间向右 →</span>
          <span>较晚</span>
        </div>
        <div className="kg18-when">
          {cells.map((c, i) => (
            <span
              key={c}
              data-role={
                i === (design === 2 ? 1 : 2) ? "now" : i === (design === 0 ? 1 : 0) ? "sample" : "observe"
              }
            >
              {c}
            </span>
          ))}
        </div>
      </div>
      <div className="kg18-flow">
        <div>
          <small>怎么选人</small>
          <b>{sample}</b>
        </div>
        <ArrowRight size={17} aria-hidden />
        <div>
          <small>再看什么</small>
          <b>{follow}</b>
        </div>
      </div>
      <p aria-live="polite">
        <b>{type}</b>　{meaning}
        {design !== 0 ? "若起点无结局且随访完整，可以比较相同期限内的发生风险。" : ""}
      </p>
    </Figure>
  );
}

function Splicing() {
  const [dataset, choose] = useState(0);
  const [take, skip] = dataset ? [24, 16] : [30, 70];
  const line = (title: string, has: boolean, count?: number) => (
    <div className="kg18-exons">
      <b>{title}</b>
      <div
        className="kg18-segments"
        role="img"
        aria-label={has ? "依次有第 6、7、8 外显子" : "第 6 与第 8 外显子直接相连"}
      >
        <i>6</i>
        {has ? <i data-seven>7</i> : <span aria-hidden>跳过</span>}
        <i>8</i>
      </div>
      {count !== undefined && <strong>{count} 份</strong>}
    </div>
  );
  return (
    <Figure title={applicationTitles["C18-U05/3"]}>
      <Seg
        label="切换虚构的计数表"
        showLabel
        values={[0, 1]}
        names={["甲表 · 100 份", "乙表 · 40 份"]}
        value={dataset}
        set={choose}
      />
      <div className="kg18-transcripts">
        {line("DNA", true)}
        <div className="kg18-splice">
          <ArrowDown size={17} aria-hidden />
          转录和剪接
        </div>
        {line("保留 7", true, take)}
        {line("跳过 7", false, skip)}
      </div>
      <div className="kg18-caption">
        <b>保留第 7 外显子的比例</b>
        <strong>
          {take} / {take + skip} = {percent(take / (take + skip))}
        </strong>
      </div>
      <div className="kg18-score" aria-hidden>
        <i style={{ width: percent(take / (take + skip)), background: green }} />
      </div>
      <p aria-live="polite">
        {dataset
          ? "乙表保留 7 的转录本少了 6 份，占比却从 30% 升到 60%。分母变小了。"
          : "甲表有 30 份保留 7，另 70 份跳过它。切换到乙表，比较份数和比例的变化方向。"}
      </p>
      <small>
        这里只画第 6 至第 8 外显子，长度不按比例。两表仅用来练习读图，不能据此推断基因组改变或临床效果。
      </small>
    </Figure>
  );
}

const figures: Record<string, () => React.JSX.Element> = {
  "C18-U01/4": QuestionFlow,
  "C18-U02/4": ScoreSheet,
  "C18-U03/2": Transmission,
  "C18-U04/1": Timeline,
  "C18-U05/3": Splicing,
};
export function ReadingFigure({ id, block }: { id: string; block: number }) {
  const Chart = figures[id + "/" + block];
  return Chart ? <Chart /> : null;
}
