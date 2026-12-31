import { usePreset } from "./compare.tsx";
import { useState } from "react";
import { Panel, Seg, Range, Select, Meters, violet, green, amber, gray, ink, grid } from "./ui.tsx";
import { Bars, Figure, colors } from "./figures.tsx";
import { seq, fmt, percent, sum } from "./math.ts";
import {
  crosses,
  mapThree,
  fromClasses,
  linkedGametes,
  twoPoint,
  predictThree,
  intervalCandidates,
} from "./linkage-math.ts";

function Phase() {
  const preset = usePreset();
  const [phase, change] = useState(preset === 2 ? 1 : 0),
    [r, set] = useState(12);
  const p = linkedGametes(!!phase, r / 100);
  const labels = ["AB", "ab", "Ab", "aB"];
  return (
    <Panel
      title="把两个版本放到同一条染色体上"
      caption="个体仍是 AaBb。切换连锁相，看看哪个组合最容易一起传下去。"
      reset={() => {
        change(0);
        set(12);
      }}
      chart={
        <>
          <Figure h={144} label={phase ? "相斥相，一条为 Ab，另一条为 aB" : "相引相，一条为 AB，另一条为 ab"}>
            {seq(2).map((i) => (
              <g key={i} transform={"translate(0 " + (39 + 67 * i) + ")"}>
                <rect x={32} y={-10} width={386} height={20} rx={10} fill={i ? green : violet} opacity={0.84} />
                {[115, 335].map((x, j) => (
                  <g key={x}>
                    <circle cx={x} r={24} fill="#fff" stroke={i ? green : violet} strokeWidth={2.4} />
                    <text x={x} y={8} className="gene" fontSize={26}>
                      {labels[2 * phase + i][j]}
                    </text>
                  </g>
                ))}
              </g>
            ))}
          </Figure>
          <Bars
            values={p}
            labels={labels.map((g, i) => g + "　" + (Math.floor(i / 2) === phase ? "亲本型" : "重组型"))}
            limit={0.5}
            palette={labels.map((_, i) => (Math.floor(i / 2) === phase ? violet : green))}
          />
          <small>每条横柱满格为 50%，四类配子概率合计为 100%。</small>
        </>
      }
      controls={
        <>
          <Seg
            values={[0, 1]}
            names={["相引相", "相斥相"]}
            label="连锁相"
            showLabel
            value={phase}
            set={change}
          />
          <p className="explain">{phase ? "Ab / aB" : "AB / ab"}</p>
          <Range label="两标记间重组率" unit="%" min={0} max={50} value={r} set={set} />
          <Meters
            items={[
              ["每一种亲本型", percent((100 - r) / 200), violet],
              ["每一种重组型", percent(r / 200), green],
            ]}
          />
        </>
      }
      footer={
        r === 50
          ? "四类等频，仅凭比例已不能分辨两种连锁相。"
          : "同一条染色体上的字母给出亲本组合。两类亲本型各占 (1 − r)/2，两类重组型各占 r/2。这里假定互惠的配子等频。"
      }
    />
  );
}
function Crossover() {
  const preset = usePreset();
  const [zone, move] = useState(preset === 2 ? 3 : 2),
    [strand, focus] = useState(2);
  const x = [44, 150, 300, 406],
    split = [0, 97, 225, 353][zone];
  const from = (i: number, j: number) =>
    i === 0 || i === 3 || !zone || j < zone ? Number(i >= 2) : Number(i === 1);
  const marks = [
    ["纽结", "C", "wx", "附段"],
    ["无", "c", "Wx", "无"],
  ];
  const row = seq(4).map((i) => x.map((_, j) => marks[from(i, j)][j]));
  return (
    <Panel
      title="跟踪两条非姐妹染色单体"
      caption="图中有两对姐妹染色单体。只让中间两条互换一次，比较两端的形态标记和内部基因。"
      reset={() => {
        move(2);
        focus(2);
      }}
      chart={
        <>
          <Figure h={268} label={"四条染色单体。当前第 " + (strand + 1) + " 条为 " + row[strand].join("、")}>
            {["左端", "第一位点", "第二位点", "右端"].map((v, i) => (
              <text key={i} x={x[i]} y={21} fontSize={15.5} fill={gray}>
                {v}
              </text>
            ))}
            {zone !== 0 && (
              <path d={"M" + split + " 31V248"} stroke={amber} strokeWidth={2} strokeDasharray="4 5" />
            )}
            {seq(4).map((i) => {
              const y = 57 + 55 * i;
              const base = i < 2 ? violet : green,
                other = i < 2 ? green : violet;
              return (
                <g key={i} transform={"translate(0 " + y + ")"}>
                  {strand === i && (
                    <rect x={4} y={-23} rx={10} width={442} height={46} fill="#ece8ff" stroke="#9587cd" />
                  )}
                  <path d="M26 0H424" stroke={base} strokeWidth={10} strokeLinecap="round" />
                  {!!zone && (i === 1 || i === 2) && (
                    <path d={"M" + split + " 0H424"} stroke={other} strokeWidth={10} strokeLinecap="round" />
                  )}
                  {x.map((p, j) => (
                    <g key={j}>
                      <rect
                        x={p - 27}
                        y={-15}
                        width={54}
                        height={30}
                        rx={7}
                        fill="white"
                        stroke={from(i, j) ? green : violet}
                      />
                      <text x={p} y={6} fontWeight={560} fill={from(i, j) ? green : violet}>
                        {row[i][j]}
                      </text>
                    </g>
                  ))}
                </g>
              );
            })}
          </Figure>
          <Seg
            values={[0, 1, 2, 3]}
            names={["第 1 条", "第 2 条", "第 3 条", "第 4 条"]}
            value={strand}
            set={focus}
            label="追踪染色单体"
          />
        </>
      }
      controls={
        <>
          <Select
            label="交换位置"
            values={[0, 1, 2, 3]}
            value={zone}
            set={move}
            names={["没有交换", "左端与 C 之间", "C 与 wx 之间", "wx 与右端之间"]}
          />
          <p>正在看第 {strand + 1} 条</p>
          <Meters
            items={[
              ["左侧形态", row[strand][0]],
              ["位点组合", row[strand].slice(1, 3).join(" "), violet],
              ["右侧形态", row[strand][3]],
            ]}
          />
          <p className="explain">
            {from(strand, 1) !== from(strand, 2) ? "内部标记为重组型" : "内部标记保持亲本组合"}
          </p>
        </>
      }
      footer={
        zone === 0
          ? "不发生交换时，每对姐妹染色单体保留相同组合。"
          : zone === 2
            ? "一次交换涉及四条中的两条。内部标记与可见形态一起换了来源，说明遗传重组有物质基础。"
            : "虽然染色体末端已经换了来源，两个内部标记之间却未发生交换。能不能看见重组，取决于观察哪两个标记。"
      }
    />
  );
}

const base2 = [48, 449, 451, 52],
  twoNames = ["AB", "Ab", "aB", "ab"];
function TwoPoint() {
  const preset = usePreset();
  const [vals, write] = useState(base2.map(String)),
    [phase, set] = useState(preset === 2 ? 0 : 1);
  const v = vals.map(Number),
    { n, r, rec, A, B } = twoPoint(v, !!phase);
  const valid = vals.every((s) => /^\d{1,5}$/.test(s)),
    ok = valid && n > 0;
  return (
    <Panel
      title="重算四类测交后代"
      caption="输入四个观察数，再根据亲本来源选择连锁相。每一行按杂合方传出的配子命名。"
      reset={() => {
        write(base2.map(String));
        set(1);
      }}
      chart={
        <>
          <div className="table-wrap">
            <table className="study-table">
              <thead>
                <tr>
                  <th>配子</th>
                  <th>数目</th>
                  <th>类别</th>
                  <th>占比</th>
                </tr>
              </thead>
              <tbody>
                {twoNames.map((g, i) => {
                  const b = (i === 0 || i === 3) === !!phase;
                  return (
                    <tr key={g} className={b ? "selected" : ""}>
                      <td>{g}</td>
                      <td>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          aria-label={g + " 个数"}
                          value={vals[i]}
                          onChange={(e) => {
                            const s = e.target.value.normalize("NFKC");
                            write(vals.map((a, j) => (j === i ? s : a)));
                          }}
                        />
                      </td>
                      <td>{b ? "重组型" : "亲本型"}</td>
                      <td>{ok ? percent(v[i] / n, 2) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {ok ? (
            <Bars values={[A / n, B / n]} labels={["含 A", "含 B"]} />
          ) : (
            <p role="alert">每格应填 0 到 99999 之间的整数，合计不能为零。</p>
          )}
        </>
      }
      controls={
        <>
          <Seg
            label="给定的亲本组合"
            showLabel
            values={[0, 1]}
            names={["AB / ab", "Ab / aB"]}
            value={phase}
            set={set}
          />
          <Meters
            items={[
              ["总数", valid ? n : "—"],
              ["重组型", valid ? rec : "—"],
              ["观察重组率", ok ? percent(r, 3) : "—", violet],
              ["短区间图距估计", ok && r < 0.2 ? fmt(100 * r, 3) + " cM" : "暂不换算", green],
            ]}
          />
          <button className="secondary" onClick={() => write(["100", "100", "100", "100"])}>
            试试四类等频
          </button>
        </>
      }
      footer={
        !ok
          ? "数据完整后再计算。"
          : r > 0.5
            ? "观察重组率大于 50%。请核对亲本组合、样本波动与存活偏差，不能直接把这个数画成图距。"
            : r === 0.5
              ? "亲本型和重组型的总数相同。仅凭 50% 不能断定是否在同一条染色体上。"
              : r >= 0.2
                ? "区间较长时，多次交换会被漏掉。本图仅在观察值低于 20% 时显示粗略换算，20% 是本演示的显示界限。"
                : "重组率为 " +
                  rec +
                  " / " +
                  n +
                  "。检查一个位点时应跨行合并，A 和 B 的边际比例在无偏测交中各自都应接近 1/2。"
      }
    />
  );
}
const groupNames = ["亲本型", "左区单交", "右区单交", "双交换"];
export function MapBar({ names, left, right }: { names: string[]; left: number; right: number }) {
  const l = 100 * left,
    r = 100 * right,
    mid = 45 + (360 * l) / (l + r);
  return (
    <Figure
      w={450}
      h={100}
      label={names[0] + " 至 " + names[1] + " 约 " + fmt(l) + " cM，再至 " + names[2] + " 约 " + fmt(r) + " cM"}
    >
      <path d={"M45 46H" + mid} stroke={violet} strokeWidth={9} strokeLinecap="round" />
      <path d={"M" + mid + " 46H405"} stroke={green} strokeWidth={9} strokeLinecap="round" />
      <text x={(45 + mid) / 2} y={23} fontSize={16} fill={violet}>
        {fmt(l)} cM
      </text>
      <text x={(405 + mid) / 2} y={23} fontSize={16} fill={green}>
        {fmt(r)} cM
      </text>
      {[45, mid, 405].map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={46} r={7} fill="white" stroke={ink} strokeWidth={2.4} />
          <text x={x} y={83} fontSize={22} className="gene">
            {names[i]}
          </text>
        </g>
      ))}
    </Figure>
  );
}
export function ThreePoint() {
  const preset = usePreset();
  const [setNo, select] = useState(0),
    [guess, pick] = useState<number | null>(preset === 2 ? 2 : null),
    [original, sort] = useState(preset === 2 ? 0 : 1);
  const data = crosses[setNo],
    a = mapThree(data);
  function change(n: number) {
    select(n);
    pick(null);
    sort(1);
  }
  const solved = guess === a.middle;
  return (
    <Panel
      title="在八类后代里找中间基因"
      caption="每行合并一对互惠类。比较合计最多与最少的两行，找出只改变一个标记的对应组合。"
      reset={() => change(0)}
      chart={
        <>
          <div className="table-wrap">
            <table className="study-table linkage-table">
              <thead>
                <tr>
                  <th>{solved ? "分类" : "组别"}</th>
                  <th colSpan={2}>按{(original ? data.markers : a.names).join("、")} 排列</th>
                  <th>合计</th>
                </tr>
              </thead>
              <tbody>
                {a.rows.map((row, i) => (
                  <tr key={row.code} className={i === 0 || i === 3 ? "selected" : ""}>
                    <td>{solved ? groupNames[i] : ["最多", "中间甲", "中间乙", "最少"][i]}</td>
                    {[false, true].map((flip, j) => (
                      <td key={j}>
                        <span>{a.render(row.code, flip, !!original)}</span>
                        <small>{j ? row.b : row.a}</small>
                      </td>
                    ))}
                    <td>
                      <b>{row.n}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {solved ? (
            <MapBar names={a.names} left={a.left} right={a.right} />
          ) : (
            <p className="explain" role="status">
              {guess === null
                ? "合计 " + a.n + " 个。先假定各类存活无偏，最多组为亲本，最少组为双交换。"
                : "再比较一次。把最少组的一项和两项亲本分别对齐，只改动一次的那个位置才在中间。"}
            </p>
          )}
        </>
      }
      controls={
        <>
          <Select
            label="课堂材料"
            values={[0, 1, 2]}
            names={crosses.map((c) => c.name)}
            value={setNo}
            set={change}
          />
          <Seg
            label="哪个标记在中间？"
            showLabel
            values={[0, 1, 2]}
            names={data.markers}
            value={guess ?? -1}
            set={(v) => {
              pick(v);
              sort(v === a.middle ? 0 : 1);
            }}
          />
          {solved ? (
            <>
              <Seg
                label="表格的列顺序"
                showLabel
                values={[1, 0]}
                names={["原表", "图序"]}
                value={original}
                set={sort}
              />
              <Meters
                items={[
                  ["总数", a.n],
                  ["两段图距合计", fmt(100 * (a.left + a.right)) + " cM", violet],
                  ["外侧重组率", percent(a.outer, 2), green],
                ]}
              />
            </>
          ) : (
            <>
              <p>“+” 代表该位置的野生型。先让标记按同一顺序排列，再比哪一位换了来源。</p>
              <button
                className="text"
                onClick={() => {
                  pick(a.middle);
                  sort(0);
                }}
              >
                查看图序与计算
              </button>
            </>
          )}
        </>
      }
      footer={
        <>
          {solved && (
            <p role="status">
              <b>{a.names.join(" — ")}</b>　左区 ({a.leftOnly} + {a.dco}) / {a.n}，右区 ({a.rightOnly} + {a.dco}
              ) / {a.n}。双交换在两区各算一次，外侧只计 {a.leftOnly + a.rightOnly} 个单交。
            </p>
          )}
          <p>
            {data.ref}　{data.note}
          </p>
        </>
      }
    />
  );
}
function Interference() {
  const preset = usePreset();
  const [no, select] = useState(0),
    [obs, set] = useState(preset === 1 ? 0 : preset === 2 ? 46 : 8);
  const a = mapThree(crosses[no]),
    expected = a.expected,
    ceiling = Math.min(a.leftOnly + a.dco, a.rightOnly + a.dco, Math.ceil(expected * 2));
  const actual = fromClasses(a.parent + obs - a.dco, a.leftOnly + a.dco - obs, a.rightOnly + a.dco - obs, obs);
  function change(v: number) {
    select(v);
    set(mapThree(crosses[v]).dco);
  }
  return (
    <Panel
      title="双交换比独立预期少了多少"
      caption="保持两个区间的边际重组数与总数不变，只改变两区都重组的个数。单交与亲本计数会一起调整。"
      reset={() => change(0)}
      chart={
        <>
          <MapBar names={a.names} left={a.left} right={a.right} />
          <Bars
            values={[expected, obs]}
            labels={["独立预期", "模拟观察"]}
            f={(v) => fmt(v, 2) + " 个"}
            limit={ceiling}
          />
          <Meters
            items={[
              ["并发系数 C", fmt(actual.C, 4), violet],
              ["干涉 I", fmt(actual.I, 4), green],
              ["外侧重组率", percent(actual.outer, 2)],
            ]}
          />
          <small>
            当前亲本型 {actual.parent}，左单交 {actual.leftOnly}，右单交 {actual.rightOnly}，双交 {obs}。合计{" "}
            {a.n}。
          </small>
        </>
      }
      controls={
        <>
          <Select
            label="使用哪张图"
            values={[0, 1, 2]}
            names={crosses.map((c) => c.name)}
            value={no}
            set={change}
          />
          <Range label="双交换观察数" min={0} max={ceiling} value={obs} unit="个" set={set} />
          <button className="secondary" onClick={() => set(Math.round(expected))}>
            接近独立预期
          </button>
          <button className="text" onClick={() => set(a.dco)}>
            回到课件的 {a.dco} 个
          </button>
        </>
      }
      footer={
        <span>
          按未取整的两区重组率计算，独立预期为 {a.n} × r₁ × r₂ ≈ {fmt(expected, 3)}。C 为观察数除以预期数，I = 1
          − C。
          {actual.I > 0
            ? "观察数低于独立预期，对应正干涉。"
            : actual.I < 0
              ? "观察数超过独立预期，估计的干涉为负。"
              : "两者相等。"}
          有限样本有波动，单看方向不足以判断统计显著性。
        </span>
      }
    />
  );
}

function Physical() {
  const preset = usePreset();
  const [mode, change] = useState(0),
    [rate, setRate] = useState(preset === 1 ? 1 : preset === 2 ? 5 : 2),
    [distance, setDistance] = useState(5),
    [level, setLevel] = useState(2);
  const bands: [number, number, boolean][] = [
    [2, 6, true],
    [5, 9, true],
    [6, 8, false],
  ];
  const candidates = intervalCandidates(bands.slice(0, level), 10);
  return (
    <Panel
      title="遗传图与物理图如何对照"
      caption="先比较重组分布不同的区域，再换到缺失定位，用区间交集缩小候选范围。"
      reset={() => {
        change(0);
        setRate(2);
        setDistance(5);
        setLevel(2);
      }}
      chart={
        !mode ? (
          <>
            <Figure
              label={
                "遗传图距相同均为 " +
                distance +
                " cM，物理长度分别为 " +
                distance +
                " Mb 和 " +
                fmt(distance / rate) +
                " Mb"
              }
              h={225}
            >
              {[1, rate].map((v, i) => (
                <g key={i} transform={"translate(0 " + (25 + i * 105) + ")"}>
                  <text x={17} textAnchor="start" fontSize={16}>
                    区域{["甲", "乙"][i]}　{fmt(v)} cM/Mb
                  </text>
                  <text x={432} textAnchor="end" fill={colors[i]}>
                    {fmt(distance / v, 2)} Mb
                  </text>
                  <path d="M22 32H428" stroke={grid} strokeWidth={14} strokeLinecap="round" />
                  <path
                    d={"M22 32H" + (22 + (406 * (distance / v)) / 20)}
                    stroke={colors[i]}
                    strokeWidth={14}
                    strokeLinecap="round"
                  />
                  {seq(5).map((j) => (
                    <g key={j}>
                      <path d={"M" + (22 + j * 101.5) + " 43v5"} stroke={gray} />
                      <text x={22 + j * 101.5} y={66} fill={gray} fontSize={15}>
                        {j * 5}
                      </text>
                    </g>
                  ))}
                </g>
              ))}
            </Figure>
            <small>两条横轴单位均为 Mb（百万碱基对）。假设每个区域内部的平均重组密度均匀。</small>
          </>
        ) : (
          <>
            <div className="band-figure">
              <div>
                <span>带区</span>
                {seq(10).map((i) => (
                  <span key={i}>{i + 1}</span>
                ))}
              </div>
              {bands.map(([a, b, incl], i) => (
                <div key={i} className={i >= level ? "off" : ""}>
                  <span>{["甲", "乙", "丙"][i]}</span>
                  {seq(10).map((j) => (
                    <span
                      key={j}
                      style={{ background: j + 1 >= a && j + 1 <= b ? (incl ? violet : amber) : "#e8ebf3" }}
                    />
                  ))}
                </div>
              ))}
              <div>
                <span>候选</span>
                {seq(10).map((j) => (
                  <span key={j} className={candidates.includes(j + 1) ? "candidate" : ""}>
                    {candidates.includes(j + 1) ? j + 1 : ""}
                  </span>
                ))}
              </div>
            </div>
            <p>色块表示缺失段。甲缺失 2–6，乙缺失 5–9，二者都显出隐性表型。丙缺失 6–8，表型正常。</p>
          </>
        )
      }
      controls={
        <>
          <Seg
            label="读图方式"
            showLabel
            values={[0, 1]}
            names={["比较长度", "缺失定位"]}
            value={mode}
            set={change}
          />
          {!mode ? (
            <>
              <Range label="相同图距" min={1} max={10} unit="cM" value={distance} set={setDistance} />
              <Range
                label="乙的重组密度"
                min={0.5}
                max={5}
                step={0.5}
                unit="cM/Mb"
                value={rate}
                set={setRate}
              />
              <p className="explain">乙的物理长度是甲的 {fmt(1 / rate, 2)} 倍。</p>
            </>
          ) : (
            <>
              <Seg
                label="使用的证据"
                showLabel
                values={[1, 2, 3]}
                names={["甲", "甲乙", "甲乙丙"]}
                value={level}
                set={setLevel}
              />
              <p className="explain">候选带区为 {candidates.join("、")}。</p>
            </>
          )}
        </>
      }
      footer={
        !mode
          ? "用图距除以该区的平均重组密度，就能在这个模型中求得物理长度。真实的重组热点和冷点使全染色体没有统一换算系数。"
          : "假设一份正常拷贝就足以恢复表型。显出异常提示位点落在缺失段中，表型正常则排除相应区间。这里忽略剂量效应和其他位点的影响。"
      }
    />
  );
}
function Reverse() {
  const preset = usePreset();
  const [l, A] = useState(18),
    [r, B] = useState(28),
    [coef, C] = useState(preset === 1 ? 0 : 40 / 50.4),
    [n, set] = useState(1000);
  const values = predictThree(n, l / 100, r / 100, coef);
  const reset = () => {
    A(18);
    B(28);
    C(40 / 50.4);
    set(1000);
  };
  return (
    <Panel
      title="从遗传图反推后代"
      caption="从第 87 页的玉米题出发。改变两区图距和并发系数，检查四组互惠类能否加回总数。"
      reset={reset}
      chart={
        <>
          <MapBar names={["v", "b", "y"]} left={l / 100} right={r / 100} />
          <Bars
            labels={groupNames}
            values={values}
            limit={n}
            palette={[gray, violet, green, amber]}
            f={(v) => fmt(v, 2)}
          />
          <Meters
            items={[
              ["四组相加", fmt(sum(values), 2)],
              ["外侧重组率", percent((values[1] + values[2]) / n, 2), green],
              ["双交预期", fmt(values[3], 2), violet],
            ]}
          />
          <small>每组含两类互惠组合。按互惠等频模型，每类期望数为这一组的一半。期望数可以含小数。</small>
        </>
      }
      controls={
        <>
          <Range label="左区图距" min={5} max={30} unit="cM" value={l} set={A} />
          <Range label="右区图距" min={5} max={30} unit="cM" value={r} set={B} />
          <Range
            label="并发系数 C"
            min={0}
            max={1.5}
            step={0.001}
            value={coef}
            display={fmt(coef, 4)}
            set={C}
          />
          <Seg label="后代总数" showLabel values={[500, 1000, 2000]} value={n} set={set} />
          <button className="text" onClick={() => C(1)}>
            假设两区独立
          </button>
        </>
      }
      footer={
        "按课堂分段近似，双交 = N × r₁ × r₂ × C。各区重组数分别扣去一次双交，得到两种单交。外侧率 = " +
        l +
        "% + " +
        r +
        "% − 2 × " +
        percent(values[3] / n, 3) +
        "。区间内多次交换仍可能被遗漏。" +
        ((values[1] + values[2]) / n > 0.5
          ? "当前设定推得的外侧率超过 50%，超出本节常用的无偏作图模型范围。这里只展示分组算术，不能据此换算图距。"
          : "")
      }
    />
  );
}
export const models: Record<string, () => React.JSX.Element> = {
  "C05-U01": Phase,
  "C05-U02": Crossover,
  "C05-U03": TwoPoint,
  "C05-U04": ThreePoint,
  "C05-U05": Interference,
  "C05-U06": Physical,
  "C05-U07": Reverse,
};
