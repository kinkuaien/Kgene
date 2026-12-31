import { usePreset } from "./compare.tsx";
import { useState } from "react";
import { Panel, Seg, Range, Meters, violet, green, gray, grid, ink } from "./ui.tsx";
import { seq, sum, percent } from "./math.ts";
import { Figure, Bars, colors } from "./figures.tsx";
function Descendants() {
  const preset = usePreset();
  const [size, count] = useState(preset === 1 ? 3 : 12),
    [num, set] = useState(1);
  const ns = [size, 6, 6, 6],
    n = sum(ns);
  const marked = sum(ns.slice(0, num));
  return (
    <Panel
      title="相同标记，有几个来源"
      caption="每个分支有一个祖先。改变第一支的后代数，再数一次标记个体和带标记的祖先。"
      reset={() => {
        count(12);
        set(1);
      }}
      chart={
        <>
          <Figure label={"四个分支有 " + n + " 个末端，共有 " + marked + " 个带标记"} h={232}>
            {ns.map((val, i) => {
              const x = 61 + 109 * i,
                c = i < num ? violet : gray;
              return (
                <g key={i}>
                  <path d={"M" + x + " 49v23M" + (x - 27) + " 72h54"} fill="none" stroke={c} strokeWidth={2} />
                  <circle cx={x} cy={33} r={19} fill={i < num ? violet : "white"} stroke={c} strokeWidth={2} />
                  <text x={x} y={39} fill={i < num ? "white" : gray}>
                    {"甲乙丙丁"[i]}
                  </text>
                  {seq(3).map((j) => (
                    <path key={j} d={"M" + (x - 27 + 27 * j) + " 72v12"} stroke={c} strokeWidth={2} />
                  ))}
                  {seq(val).map((j) => (
                    <circle
                      key={j}
                      cx={x - 27 + 27 * (j % 3)}
                      cy={94 + 26 * Math.floor(j / 3)}
                      r={9}
                      fill={i < num ? violet : "white"}
                      stroke={c}
                      strokeWidth={2}
                    />
                  ))}
                  <text x={x} y={219} fill={c} fontWeight={600}>
                    {val} 个
                  </text>
                </g>
              );
            })}
          </Figure>
          <Bars values={[marked / n, num / 4]} labels={["标记个体比例", "标记分支比例"]} />
          <small>实心表示有标记。假设每个分支的后代都继承了祖先的标记状态。</small>
        </>
      }
      controls={
        <>
          <Range label="甲分支个体数" min={3} max={12} step={3} unit="个" value={size} set={count} />
          <Range label="从左起有标记的分支" value={num} min={1} max={4} set={set} unit="支" />
          <Meters
            items={[
              ["个体计数", marked + " / " + n, violet],
              ["分支计数", num + " / 4", green],
            ]}
          />
        </>
      }
      footer={
        "如果只改变甲分支的大小，带标记的祖先数不会改变。即使有 " +
        marked +
        " 个后代带标记，也无法据此断言发生过 " +
        marked +
        " 次独立变化。"
      }
    />
  );
}
function Persistence() {
  const preset = usePreset();
  const [pattern, swap] = useState(preset === 1 ? 1 : preset === 2 ? 2 : 0),
    [last, move] = useState(preset ? 4 : 1);
  const patterns = [
    [1, 0, 0, 0, 0],
    [1, 1, 1, 1, 1],
    [1, 1, 0, 0, 0],
  ];
  const vals = patterns[pattern];
  const maintained = vals.slice(0, last + 1).every(Boolean);
  return (
    <Panel
      title="一张记录能支持多强的结论"
      caption="拖动观察窗口，逐代打开已记录的状态。比较早期表型相同的三份虚构档案。"
      reset={() => {
        swap(0);
        move(1);
      }}
      chart={
        <>
          <Figure
            label={vals
              .slice(0, last + 1)
              .map((v) => (v ? "出现" : "未见"))
              .join("，")}
            h={165}
          >
            <path d="M45 71H405" stroke={grid} strokeWidth={4} />
            {vals.map((v, i) => (
              <g key={i} transform={"translate(" + (45 + i * 90) + " 0)"}>
                <text y={25} fill={gray} fontSize={16}>
                  {i === 0 ? "起点" : "第 " + i + " 代"}
                </text>
                <circle
                  cy={71}
                  r={26}
                  fill={i > last ? "#e6eaf2" : v ? violet : "white"}
                  stroke={i > last ? "#c9d0df" : v ? violet : gray}
                  strokeWidth={2}
                  strokeDasharray={i > last ? "5 3" : undefined}
                />
                <text y={79} fontSize={24} fill={i <= last && v ? "white" : gray}>
                  {i > last ? "?" : v ? "+" : "−"}
                </text>
                <text y={133} fontSize={16} fill={i > last ? gray : ink}>
                  {i > last ? "未揭开" : v ? "有特征" : "无特征"}
                </text>
              </g>
            ))}
          </Figure>
          <p className="explain">
            {!last
              ? "起点相同，单看第一条记录区分不开三种情况。"
              : maintained
                ? "到目前为止，每代都能观察到该特征。"
                : "特征在后续记录中消失。这个窗口不支持它在全部世代中延续。"}
          </p>
        </>
      }
      controls={
        <>
          <Seg
            label="比较档案"
            showLabel
            values={[0, 1, 2]}
            names={["甲", "乙", "丙"]}
            value={pattern}
            set={swap}
          />
          <Range label="观察到第几代" min={0} max={4} value={last} set={move} />
          <button className="secondary" onClick={() => move(last === 4 ? 0 : last + 1)}>
            {last === 4 ? "从头观察" : "揭开下一代"}
          </button>
        </>
      }
      footer="单看表型能报告它在记录中持续了多久。即便几代都出现，也不能据此唯一确定传递路线或遗传物质的化学组成。"
    />
  );
}
function Histories() {
  const preset = usePreset();
  const [n, set] = useState(9),
    [view, select] = useState(preset === 2 ? 1 : 0);
  const common = [n, 3, 2],
    extra = [0, 1, 0],
    scores = view === 0 ? common : view === 1 ? extra : common.map((q, i) => q + extra[i]),
    denom = [12, 1, 13][view];
  return (
    <Panel
      title="同一份档案，换一组标记"
      caption="三份记录共有 12 个主要标记和 1 个附加标记。切换比较范围，看看最相似的一对会不会改变。"
      reset={() => {
        set(9);
        select(0);
      }}
      chart={
        <>
          <div className="table-wrap">
            <table className="study-table">
              <thead>
                <tr>
                  <th>比较</th>
                  <th>主要项相同</th>
                  <th>附加项相同</th>
                </tr>
              </thead>
              <tbody>
                {["甲乙", "甲丙", "乙丙"].map((t, i) => (
                  <tr key={i} className={scores[i] === Math.max(...scores) ? "selected" : ""}>
                    <th>{t}</th>
                    <td>{common[i]} / 12</td>
                    <td>{extra[i]} / 1</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Bars
            labels={["甲与乙", "甲与丙", "乙与丙"]}
            values={scores.map((v) => v / denom)}
            f={(v) => percent(v, 1)}
          />
          <p>
            目前相同项比例最高的是{" "}
            <b>{["甲乙", "甲丙", "乙丙"].filter((_, i) => scores[i] === Math.max(...scores)).join("、")}</b>。
          </p>
        </>
      }
      controls={
        <>
          <Seg
            label="比较范围"
            showLabel
            values={[0, 1, 2]}
            names={["主要项", "附加项", "合并"]}
            value={view}
            set={select}
          />
          <Range label="甲乙相同的主要项" min={3} max={11} value={n} set={set} />
          <p className="explain">按每项等权计分，分母为 {denom}。标记允许有多种版本。</p>
        </>
      }
      footer="一个附加标记的来源可能不同于主要标记的来源。相同项比例只能描述相似性，不能直接当作亲缘关系或某条传递路线的概率。"
    />
  );
}
function Circular() {
  const preset = usePreset();
  const [start, move] = useState(0),
    [direction, reverse] = useState(preset === 2 ? -1 : 1);
  const pos = (n: number, r: number) => [
    180 + r * Math.sin(n * Math.PI * 0.4),
    134 - r * Math.cos(n * Math.PI * 0.4),
  ];
  const order = seq(5).map((i) => (start + direction * i + 5) % 5);
  const names = "ABCDE".split("");
  return (
    <Panel
      title="同一环图的十种写法"
      caption="选一个起点，切换方向。位置顺序变了，试着找出仍然与 A 相邻的两个点。"
      reset={() => {
        move(0);
        reverse(1);
      }}
      chart={
        <>
          <Figure w={360} h={270} label={"当前顺序 " + order.map((i) => names[i]).join(" ")}>
            <circle cx={180} cy={134} r={98} fill="white" stroke="#c7cce0" strokeWidth={10} />
            {seq(5).map((i) => {
              const [x, y] = pos(i, 98),
                [lx, ly] = pos(i, 59),
                [ax, ay] = pos(i + 0.5, 98);
              return (
                <g key={i}>
                  <circle
                    cx={x}
                    cy={y}
                    r={20}
                    fill={i === start ? violet : "white"}
                    stroke={violet}
                    strokeWidth={2}
                  />
                  <text x={x} y={y + 7} fontSize={20} fontWeight={650} fill={i === start ? "white" : violet}>
                    {names[i]}
                  </text>
                  <text x={lx} y={ly + 5} fill={gray} fontSize={14}>
                    {order.indexOf(i) + 1}
                  </text>
                  <path
                    transform={
                      "translate(" +
                      ax +
                      " " +
                      ay +
                      ") rotate(" +
                      ((i + 0.5) * 72 + (direction < 0 ? 180 : 0)) +
                      ")"
                    }
                    d="M-5 -9L7 0L-5 9"
                    fill="none"
                    stroke={green}
                    strokeWidth={4}
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
            <text x={180} y={139} fill={gray} fontSize={14}>
              读图次序
            </text>
          </Figure>
          <p className="chart-label">{order.map((i) => names[i]).join("　→　")}</p>
        </>
      }
      controls={
        <>
          <Seg label="起点" showLabel values={seq(5)} names={names} value={start} set={move} />
          <Seg
            label="方向"
            showLabel
            values={[1, -1]}
            names={["顺时针", "逆时针"]}
            value={direction}
            set={reverse}
          />
          <button
            className="secondary"
            onClick={() => {
              move(3);
              reverse(-1);
            }}
          >
            与例题第二幅图比较
          </button>
        </>
      }
      footer="沿环移动起点会使字母循环移位，反转方向会改变次序。无论怎样选，A 的两个邻居始终是 B 和 E。图中内圈是读取序号，并非距离。"
    />
  );
}
function Overlap() {
  const preset = usePreset();
  const [a, setA] = useState(24),
    [b, setB] = useState(12),
    [both, setBoth] = useState(36),
    [cond, pick] = useState(preset === 2 ? 2 : 1);
  const neither = 100 - a - b - both;
  const den = [100, a + both, b + both][cond];
  const counts = [a, both, b, neither];
  const label = ["只有甲", "两者都有", "只有乙", "都没有"];
  const included = [
    [1, 1, 1, 1],
    [1, 1, 0, 0],
    [0, 1, 1, 0],
  ][cond];
  function reset() {
    setA(24);
    setB(12);
    setBoth(36);
    pick(1);
  }
  return (
    <Panel
      title="同一交集，三个分母"
      caption="100 个方块对应 100 条记录。保留深色方块，用不同的参照组解释重合比例。"
      reset={reset}
      chart={
        <>
          <div className="joint-plot">
            <div
              className="joint-dots"
              role="img"
              aria-label={counts.map((v, i) => label[i] + v + "份").join("，")}
            >
              {counts.flatMap((n, i) =>
                seq(n).map((k) => (
                  <i
                    key={i + "-" + k}
                    style={{
                      background: included[i] ? colors[i] : "#e2e5ed",
                      borderRadius: i === 1 ? "50%" : 2,
                    }}
                  />
                )),
              )}
            </div>
            <div className="joint-side">
              {label.map((t, i) => (
                <span key={t}>
                  <i
                    style={{
                      background: included[i] ? colors[i] : "#e2e5ed",
                      borderRadius: i === 1 ? "50%" : 2,
                    }}
                  />
                  {t}　{counts[i]}
                </span>
              ))}
              <b>{den ? both + " / " + den + " = " + percent(both / den, 2) : "分母为零"}</b>
            </div>
          </div>
          <p>圆点代表交集。浅灰色为当前分母之外的记录。</p>
        </>
      }
      controls={
        <>
          <Seg
            label="分母取哪一组"
            showLabel
            values={[0, 1, 2]}
            names={["全部", "带甲", "带乙"]}
            value={cond}
            set={pick}
          />
          <Range label="只有甲" value={a} min={0} max={100 - b - both} set={setA} />
          <Range label="只有乙" value={b} min={0} max={100 - a - both} set={setB} />
          <Range label="甲乙都有" value={both} min={0} max={100 - a - b} set={setBoth} />
          <button
            className="text"
            onClick={() => {
              setA(0);
              setB(25);
              setBoth(0);
              pick(1);
            }}
          >
            如果没有带甲的记录
          </button>
        </>
      }
      footer={
        den
          ? "当前分子是同时带甲乙的 " +
            both +
            " 份，分母是" +
            ["全部", "带甲的", "带乙的"][cond] +
            den +
            " 份。交换参照组时，交集并没有改变。"
          : "分母为零，条件比例没有定义。分母大于零且交集为空时，才能报告 0%。"
      }
    />
  );
}
function Outside() {
  const preset = usePreset();
  const [pick, set] = useState(2),
    [view, display] = useState(preset === 2 ? 1 : 0);
  const s = ["ABC", "abc", "AbC", "aBc", "ABc", "aBC", "Abc", "abC"][pick];
  const left = s[0].toUpperCase() === s[0],
    mid = s[1].toUpperCase() === s[1],
    right = s[2].toUpperCase() === s[2];
  return (
    <Panel
      title="只看两端，漏掉了什么"
      caption="紫色字母来自 ABC，绿色字母来自 abc。先只读两端，再把中间列放回来。"
      reset={() => {
        set(2);
        display(0);
      }}
      chart={
        <>
          <Figure h={214} label={"两个亲本 ABC 和 abc，选中的记录是 " + (view ? s : s[0] + " 空格 " + s[2])}>
            {["ABC", "abc", s].map((t, j) => (
              <g key={j} transform={"translate(0 " + (38 + j * 68) + ")"}>
                <text x={14} y={6} textAnchor="start" fontSize={17}>
                  {["亲本一", "亲本二", "当前记录"][j]}
                </text>
                <path d="M156 0H400" stroke={grid} strokeWidth={8} />
                {t.split("").map((v, i) => {
                  const miss = i === 1 && !view;
                  return (
                    <g key={i}>
                      <circle
                        cx={156 + i * 122}
                        r={24}
                        fill={miss ? "#e4e7ee" : v === v.toUpperCase() ? violet : green}
                      />
                      <text x={156 + i * 122} y={8} fontSize={24} fontWeight={650} fill={miss ? gray : "white"}>
                        {miss ? "?" : v}
                      </text>
                    </g>
                  );
                })}
              </g>
            ))}
          </Figure>
          <p className="explain">
            外侧 {s[0] + s[2]} 属于{left === right ? "亲本组合" : "重组组合"}。
            {view
              ? "从左到右，来源切换了 " + (+(left !== mid) + +(mid !== right)) + " 次。"
              : "打开中间列才能判断两段的来源关系。"}
          </p>
        </>
      }
      controls={
        <>
          <Seg
            label="可见的列"
            showLabel
            values={[0, 1]}
            names={["只看两端", "全部三列"]}
            value={view}
            set={display}
          />
          <Seg
            label="选择一行记录"
            showLabel
            values={seq(8)}
            names={["ABC", "abc", "AbC", "aBc", "ABc", "aBC", "Abc", "abC"]}
            value={pick}
            set={set}
          />
        </>
      }
      footer={
        left === right && mid !== left
          ? "这一行的外侧字母仍来自同一组，只有中间来源不同。只看两端会漏掉两次切换。"
          : "只看两端时，能区分的是字母来源是否相同，不能复原全部内部变化。这里用抽象标记说明表格的读法。"
      }
    />
  );
}
export const models: Record<string, () => React.JSX.Element> = {
  "C07-U01": Descendants,
  "C07-U02": Persistence,
  "C07-U03": Histories,
  "C07-U04": Circular,
  "C07-U05": Overlap,
  "C07-U06": Outside,
};
