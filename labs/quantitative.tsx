import { usePreset } from "./compare.tsx";
import { useState } from "react";
import {
  Panel,
  Range,
  Seg,
  Meters,
  Legend,
  MathLine,
  green,
  violet,
  gray,
  grid,
  amber,
  red,
  blue,
} from "./ui.tsx";
import { Columns, Figure, Bars } from "./figures.tsx";
import { percent, fmt, seq, choose } from "./math.ts";
import {
  phenotypeDistribution,
  effectiveLoci,
  components,
  liability,
  normalDensity,
  twinIndex,
  segments,
  effect,
  candidates,
  threshold,
  signals,
  risks,
} from "./quantitative-math.ts";

function ManyGenes() {
  const preset = usePreset();
  const [k, setK] = useState(3),
    [pick, setPick] = useState(3),
    [sd, setSd] = useState(preset === 2 ? 1.5 : 0);
  const { values, ps, mixture } = phenotypeDistribution(k, sd || 1);
  const points = seq(201).map((i) => 24 + (i * (12 + 4 * k)) / 200);
  const max = Math.max(...points.map(mixture));
  const line = points.map((v, i) => 24 + i * 2 + "," + (166 - (143 * mixture(v)) / max)).join(" ");
  return (
    <Panel
      title={k + " 对基因，" + (k * 2 + 1) + " 档遗传值"}
      caption="两个极端纯系杂交得到 F₁，F₁ 自交得到 F₂。先点选一档，再加入环境差异。"
      reset={() => {
        setK(3);
        setPick(3);
        setSd(0);
      }}
      chart={
        sd === 0 ? (
          <>
            <Columns
              labels={values.map(String)}
              active={pick}
              onPick={setPick}
              values={ps}
              axis="株高（厘米）"
            />
            <p>
              每个大写拷贝贡献 2 厘米。{values[pick]} 厘米对应 <b>{pick} 份</b>大写拷贝，占全部组合的{" "}
              <b>
                {choose(2 * k, pick)} / {4 ** k}
              </b>
              ，即 {percent(ps[pick], 4)}。
            </p>
          </>
        ) : (
          <>
            <Figure label="环境差异使每档遗传值分散成一条钟形曲线，叠加后形成连续分布" h={205}>
              {ps.map((p, j) => {
                const fill = points
                  .map(
                    (v, i) =>
                      24 + i * 2 + "," + (166 - (143 * p * normalDensity((v - values[j]) / sd)) / sd / max),
                  )
                  .join(" ");
                return (
                  <polygon
                    points={"24,166 " + fill + " 424,166"}
                    fill={j === pick ? green : violet}
                    fillOpacity={j === pick ? 0.26 : 0.1}
                    strokeWidth={1.5}
                    stroke={j === pick ? green : "#aaa3d0"}
                    key={j}
                  />
                );
              })}
              <polyline points={line} fill="none" strokeWidth={3} stroke={violet} />
              <path d="M24 166H424" stroke={gray} />
              {values.map((v, i) => (
                <text key={v} x={24 + (400 * (v - 24)) / (12 + 4 * k)} y={189} fontSize={k > 4 ? 14 : 16}>
                  {v}
                </text>
              ))}
            </Figure>
            <Legend
              items={[
                ["F₂ 总体密度", violet],
                [values[pick] + " 厘米这一档的贡献", green],
              ]}
            />
            <p>
              横轴为株高（厘米）。每档都受到均值为零的正态环境效应影响。浅色曲线按各档所占份额加权，深色曲线是它们的和。
            </p>
          </>
        )
      }
      controls={
        <>
          <Range
            label="独立分离的位点数"
            value={k}
            min={1}
            max={6}
            set={(v) => {
              setK(v);
              setPick(v);
            }}
          />
          <Seg
            label="环境标准差（厘米）"
            showLabel
            values={[0, 0.6, 1.5]}
            names={["无", "0.6", "1.5"]}
            value={sd}
            set={setSd}
          />
          <Meters
            items={[
              ["F₂ 平均株高", 30 + 2 * k + " 厘米"],
              ["单端纯合型", "1 / " + 4 ** k, violet],
              ["中间档占比", percent(ps[k], 2), green],
            ]}
          />
        </>
      }
      footer={
        "假设每个位点效应相等、无显性和互作，基础株高 30 厘米。" +
        (sd
          ? "同一基因型也能有不同实测株高。曲线下某一区间的面积代表比例，曲线高度是密度。"
          : "F₂ 的 " + 2 * k + " 份拷贝独立取自杂合亲本。中间档的组合方式最多，最矮和最高档各只有一种。")
      }
    />
  );
}
function Tomatoes() {
  const preset = usePreset();
  const [n, setN] = useState(72),
    [count, setCount] = useState(preset === 2 ? 2 : 1),
    [ends, setEnds] = useState(preset === 2 ? 2 : 1);
  const estimate = effectiveLoci(n, count, ends);
  const round = estimate == null ? null : Math.round(estimate);
  return (
    <Panel
      title="只数重果，还是两端都数"
      caption="每个果实图标代表一株。用同一批 F₂ 的统计数，比较不同的极端型计数口径。"
      reset={() => {
        setN(72);
        setCount(1);
        setEnds(1);
      }}
      chart={
        <>
          <Figure label={n + " 株中有 " + count + " 株达到所选极端"} h={30 + Math.ceil(n / 12) * 32}>
            {seq(n).map((i) => {
              const out = i < count;
              return (
                <g
                  key={i}
                  transform={"translate(" + (23 + 36.7 * (i % 12)) + " " + (25 + 32 * Math.floor(i / 12)) + ")"}
                >
                  <path
                    d="M0 -8C16 -15 18 9 2 12C-15 14 -17 -11 -5 -10Z"
                    fill={out ? "#bf452b" : "#d8d6ec"}
                    stroke={out ? "#942e20" : "#a6a2bf"}
                  />
                  <path
                    d="M0 -7L-8 -4L-3 -9L-7 -13L-1 -11L2 -15L2 -10L9 -11L4 -8L7 -4Z"
                    fill={out ? green : "#8188a5"}
                  />
                  {out ? (
                    <text y={7} fontSize={13} fill="white" fontWeight={700}>
                      ★
                    </text>
                  ) : (
                    <path d="M-6 -3Q-9 0 -6 4" stroke="#f8f8fe" fill="none" strokeWidth={2.5} />
                  )}
                </g>
              );
            })}
          </Figure>
          <Legend
            items={[
              ["计入极端型（★）", "#bf452b"],
              ["其余植株", "#a6a2bf"],
            ]}
          />
          <MathLine value={String.raw`f=\frac{${ends}}{4^n}\qquad n=\log_4\frac{${ends}}{f}`} />
        </>
      }
      controls={
        <>
          <Seg label="F₂ 总株数" showLabel values={[36, 72, 144]} value={n} set={setN} />
          <Seg
            label="计数口径"
            showLabel
            values={[1, 2]}
            names={["只数重端", "两端合计"]}
            value={ends}
            set={setEnds}
          />
          <Range label="计入的株数" value={count} min={0} max={8} set={setCount} />
          <Meters
            items={[
              ["观察频率 f", percent(count / n, 3)],
              ["估计的位点数 n", estimate === null ? "无法估计" : fmt(estimate, 2), violet],
            ]}
          />
        </>
      }
      footer={
        round === null
          ? "没有观察到极端型，不能直接对零取对数。小样本中完全可能漏掉稀有类型。"
          : "独立分离且两端都可辨时，每一端的理论频率相同。当前估计接近 " +
            round +
            " 对位点，对应期望约 " +
            fmt((n * ends) / 4 ** round, 2) +
            " 株。小样本、连锁和环境影响都会改变估计。"
      }
    />
  );
}
function Heritability() {
  const preset = usePreset();
  const [a, setA] = useState(2),
    [d, setD] = useState(preset === 2 ? 13 : 3),
    [e, setE] = useState(5),
    [s, setS] = useState(9);
  const v = components(a, d, e, s);
  const parts = [a, d, e],
    names = ["加性", "非加性", "环境"];
  return (
    <Panel
      title="哪些变异能预测选择响应"
      caption="固定群体均值 52 英寸。试着只提高非加性方差，比较两种遗传率的变化。"
      reset={() => {
        setA(2);
        setD(3);
        setE(5);
        setS(9);
      }}
      chart={
        <>
          <Figure
            label={
              "总方差为" +
              v.total +
              "，加性、非加性和环境部分占比依次为" +
              v.shares.map((x) => percent(x)).join("、")
            }
            h={142}
          >
            <text x={225} y={25} fill={gray}>
              表型方差　{v.total} 平方英寸
            </text>
            {parts.map((n, i) => {
              const x = 14 + (422 * parts.slice(0, i).reduce((a, b) => a + b, 0)) / v.total,
                w = (422 * n) / v.total;
              return (
                <g key={i}>
                  <rect x={x} y={45} width={w} height={48} fill={[violet, green, amber][i]} />
                  {w > 65 && (
                    <text x={x + w / 2} y={75} fill="white" fontWeight={600}>
                      {percent(n / v.total, 0)}
                    </text>
                  )}
                  <text x={76 + 148 * i} y={124} fill={[violet, green, amber][i]}>
                    {names[i]}　{n}
                  </text>
                </g>
              );
            })}
          </Figure>
          <Bars labels={["广义 H²", "狭义 h²"]} values={[v.H2, v.h2]} palette={[green, violet]} />
          <p>
            入选双亲均值为 <b>{52 + s} 英寸</b>，子代均值预计为 <b>{fmt(52 + v.response)} 英寸</b>。
          </p>
        </>
      }
      controls={
        <>
          {[setA, setD, setE].map((set, i) => (
            <Range
              key={i}
              label={names[i] + "方差"}
              value={parts[i]}
              min={i === 2 ? 1 : 0}
              max={14}
              set={set}
            />
          ))}
          <Range label="选择差 S" min={-10} max={10} value={s} unit="英寸" set={setS} />
          <Meters items={[["选择响应 R", fmt(v.response) + " 英寸", violet]]} />
        </>
      }
      footer={
        "广义遗传率的分子包含加性和非加性方差。按简化的短期选择模型，R = h² × S = " +
        a +
        "/" +
        v.total +
        " × (" +
        s +
        ") = " +
        fmt(v.response, 3) +
        " 英寸。这里忽略各分量间的协方差、基因型与环境的互作。"
      }
    />
  );
}

function Threshold() {
  const preset = usePreset();
  const [x, setX] = useState(2),
    [shift, setShift] = useState(preset === 1 ? 0 : 0.75),
    [r, setR] = useState(0.5);
  const model = liability(x, shift, r);
  const pos = (v: number) => 24 + (404 * (v + 3.6)) / 8.8;
  const valid = model.h2 <= 1;
  return (
    <Panel
      title="同一条阈值，两块尾部面积"
      caption="改变亲属组均值，跟踪两组跨过阈值的比例。两条曲线的标准差都设为 1。"
      reset={() => {
        setX(2);
        setShift(0.75);
        setR(0.5);
      }}
      chart={
        <>
          <Figure
            label={"普通群体右尾占" + percent(model.q, 3) + "，亲属组占" + percent(model.qRel, 3)}
            h={257}
          >
            {[0, shift].map((mu, i) => {
              const line = (low: number) =>
                seq(141)
                  .map((j) => {
                    const z = low + ((5.2 - low) * j) / 140;
                    return pos(z) + "," + (204 - 347 * normalDensity(z - mu));
                  })
                  .join(" ");
              const color = i ? violet : green;
              return (
                <g key={i}>
                  <polygon points={pos(x) + ",204 " + line(x) + " 428,204"} fill={color} opacity={0.3} />
                  <polyline
                    points={line(-3.6)}
                    fill="none"
                    strokeWidth={2.7}
                    stroke={color}
                    strokeDasharray={i ? "" : "7,4"}
                  />
                  <path d={"M" + pos(mu) + " 67V204"} stroke={color} strokeDasharray="2,4" strokeWidth={1.5} />
                  <text x={pos(mu)} y={i ? 39 : 60} fontSize={15} fill={color}>
                    {i ? "亲属" : "总体"}
                  </text>
                </g>
              );
            })}
            <path d={"M" + pos(x) + " 27V204"} stroke={red} strokeWidth={2} />
            <text x={pos(x)} y={17} fill={red} textAnchor="start" fontSize={15}>
              阈值
            </text>
            <path d="M24 204H428" stroke={gray} />
            {seq(9).map((j) => (
              <text key={j} x={pos(j - 3)} y={224} fill={gray} fontSize={15}>
                {j - 3}
              </text>
            ))}
            <text x={225} y={248} fontSize={15}>
              易患性（按普通群体标准化）
            </text>
          </Figure>
          <Bars
            labels={["普通群体", "亲属组"]}
            values={[model.q, model.qRel]}
            limit={Math.max(0.05, model.qRel)}
            palette={[green, violet]}
            f={(v) => percent(v, 3)}
          />
          <small>
            两条横柱共用刻度，全长代表 {percent(Math.max(0.05, model.qRel), 3)}。数值仅用于比较虚构群体。
          </small>
        </>
      }
      controls={
        <>
          <Range label="总体阈值离差" min={1} max={3.5} step={0.05} value={x} set={setX} />
          <Range label="亲属组均值位移" min={0} max={1.5} step={0.05} value={shift} set={setShift} />
          <Seg
            label="加性亲缘系数 r"
            showLabel
            values={[0.5, 0.25, 0.125]}
            names={["1/2", "1/4", "1/8"]}
            value={r}
            set={setR}
          />
          <Meters
            items={[
              ["阈上平均离差", fmt(model.mean, 3)],
              ["回归系数 b", fmt(model.b, 3)],
              ["估计 h²", fmt(model.h2, 3), valid ? violet : red],
            ]}
          />
        </>
      }
      footer={
        valid
          ? "按简化正态阈值模型，h² ≈ 位移 ÷ 总体阈上平均离差 ÷ r。改变亲缘系数并不会改变两组的曲线，但会改变这个估计。"
          : "估计值超过 1，超出方差份额的可解释范围。检查样本误差、共享环境及亲缘关系假设，不能把这个数直接解释为遗传率。"
      }
    />
  );
}
function Twins() {
  const preset = usePreset();
  const [m, setM] = useState(10),
    [d, setD] = useState(preset === 2 ? 40 : 2);
  const index = twinIndex(m / 15, d / 40);
  const row = (n: number, a: number, y: number, label: string, color: string) => (
    <g>
      <text x={19} y={y} fill={color} textAnchor="start">
        {label}　{a} / {n} 对
      </text>
      {seq(n).map((i) => (
        <g
          key={i}
          transform={"translate(" + (24 + (i % 20) * 21) + " " + (y + 26 + 32 * Math.floor(i / 20)) + ")"}
        >
          <path d="M0 0V11" stroke={color} strokeWidth={2.5} />
          <circle r={5.5} fill={color} />
          <circle cy={12} r={5} strokeWidth={1.7} stroke={color} fill={i < a ? color : "white"} />
        </g>
      ))}
    </g>
  );
  return (
    <Panel
      title="按对数双生子"
      caption="虚构调查中的每对双生子至少有一人呈现某种表型。改变两组的共同出现数。"
      reset={() => {
        setM(10);
        setD(2);
      }}
      chart={
        <>
          <Figure label={"同卵组" + m + " 对一致，异卵组" + d + " 对一致"} h={195}>
            {row(15, m, 25, "同卵组", violet)}
            {row(40, d, 106, "异卵组", green)}
          </Figure>
          <small>每一竖列连起来的两个圆代表一对，实心圆表示观察到了该表型。</small>
          <MathLine value={"I=\\frac{C_{MZ}-C_{DZ}}{1-C_{DZ}}"} />
        </>
      }
      controls={
        <>
          <Range label="同卵组同现对数" value={m} min={0} max={15} set={setM} />
          <Range label="异卵组同现对数" value={d} min={0} max={40} set={setD} />
          <Meters
            items={[
              ["同卵组同现率", percent(m / 15, 2), violet],
              ["异卵组同现率", percent(d / 40, 2), green],
              ["Holzinger 指数", index === null ? "无定义" : fmt(index, 3)],
            ]}
          />
        </>
      }
      footer={
        index === null
          ? "异卵组同现率达到 100%，分母为零，这种指数无法计算。"
          : index < 0
            ? "异卵组的同现率更高，指数变成负数。应先检查样本及两组环境的可比性，不能称为负的方差份额。"
            : "这个历史指数以两组同现率之差为分子，不能用来报告某个家庭下一名孩子出现该表型的概率。"
      }
    />
  );
}
function Regions() {
  const preset = usePreset();
  const [active, setActive] = useState(
    preset === 1 ? [true, false, false] : preset === 2 ? [true, true, true] : [true, false, false],
  );
  const result = candidates(active),
    names = ["甲", "乙", "丙", "丁"];
  const list = result.map((i) => names[i]).join("、");
  return (
    <Panel
      title="用重叠片段缩小候选区间"
      caption="三条近等基因系的背景相同。点选要采信的观察，先找带来增重的共有片段，再排除没有增重的片段。"
      reset={() => setActive([true, false, false])}
      chart={
        <>
          <Figure label={"当前保留区段为" + list} h={236}>
            {names.map((n, j) => (
              <g key={n}>
                <text x={100 + 79 * j} y={24}>
                  {n}
                </text>
                {result.includes(j) && (
                  <rect
                    x={63 + 79 * j}
                    y={34}
                    rx={8}
                    width={74}
                    height={158}
                    fill="#e8f5ef"
                    stroke={green}
                    strokeDasharray="4 4"
                  />
                )}
                <text x={100 + 79 * j} y={220} fontSize={16} fill={result.includes(j) ? green : gray}>
                  {result.includes(j) ? "保留" : "排除"}
                </text>
              </g>
            ))}
            {segments.map((row, i) => (
              <g key={i} transform={"translate(0 " + (61 + 52 * i) + ")"} opacity={active[i] ? 1 : 0.45}>
                <text x={31} y={6}>
                  系 {i + 1}
                </text>
                {names.map((n, j) => (
                  <rect
                    key={n}
                    x={65 + 79 * j}
                    y={-11}
                    width={71}
                    height={22}
                    rx={5}
                    fill={row.includes(j) ? violet : "#c0c5d3"}
                  />
                ))}
                <text x={411} y={6} fontSize={16}>
                  {effect[i] ? "+" + effect[i] : "0"} g
                </text>
              </g>
            ))}
          </Figure>
          <Legend
            items={[
              ["大果亲本片段", violet],
              ["共同背景", "#a8b0c3"],
              ["候选区段", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <div className="control-title">纳入哪些观察</div>
          {active.map((v, i) => (
            <label key={i} className="check">
              <input
                type="checkbox"
                checked={v}
                onChange={() => setActive(active.map((b, j) => (i === j ? !b : b)))}
              />
              系 {i + 1}　{effect[i] ? "平均增重 " + effect[i] + " 克" : "未见增重"}
            </label>
          ))}
          <Meters items={[["候选区段", list, green]]} />
          <button className="secondary" onClick={() => setActive([true, true, true])}>
            同时对照三条系
          </button>
        </>
      }
      footer={
        result.length === 1
          ? "在仅有一个有效区段、测量可靠且环境可比的假设下，" +
            list +
            " 段符合全部已选观察。区间内可能还有多个基因，单凭这张图不能认定其中哪个是原因。"
          : "增重系的外来区段必须包含有效区段，没有增重的系则排除它携带的外来区段。继续加入证据，观察剩下的范围。"
      }
    />
  );
}

const dots = signals();
function Manhattan() {
  const preset = usePreset();
  const [n, setN] = useState(preset === 1 ? 1e5 : 1e6),
    [probe, setProbe] = useState(preset ? 106 : 55);
  const limit = threshold(n),
    above = dots.map((v) => v >= limit),
    sig = above.filter(Boolean).length;
  const y = (v: number) => 209 - 21.5 * v;
  const x = (i: number) => 39 + (392 * (i + 0.5)) / dots.length;
  return (
    <Panel
      title="为什么同一个峰会越不过线"
      caption="图中只截取六段染色体上的 144 个虚构检验结果。改变整项研究的检验总数，观察校正阈值。"
      reset={() => {
        setN(1e6);
        setProbe(55);
      }}
      chart={
        <>
          <Figure
            label={"图示有 " + sig + " 个点通过校正，所选点" + (above[probe] ? "通过" : "未通过")}
            h={263}
          >
            {seq(5).map((i) => (
              <g key={i}>
                <path d={"M39 " + y(i * 2) + "H431"} stroke={grid} />
                <text x={23} y={y(i * 2) + 5} fill={gray} fontSize={15}>
                  {i * 2}
                </text>
              </g>
            ))}
            <text x={38} y={18} textAnchor="start" fontSize={16}>
              −log₁₀ P
            </text>
            {seq(6).map((i) => (
              <text key={i} x={x(11.5 + 24 * i)} y={231} fontSize={16}>
                {i + 1}
              </text>
            ))}
            <text x={230} y={254} fill={gray} fontSize={16}>
              染色体编号
            </text>
            {dots.map((v, i) => (
              <circle
                key={i}
                cx={x(i)}
                cy={y(v)}
                r={above[i] ? 4 : 2.8}
                fill={Math.floor(i / 24) % 2 ? green : blue}
              />
            ))}
            <path d={"M39 " + y(limit) + "H431"} stroke={red} strokeWidth={1.8} strokeDasharray="7,4" />
            <circle cx={x(probe)} cy={y(dots[probe])} fill="none" stroke={amber} strokeWidth={2.8} r={7.7} />
          </Figure>
          <Legend
            items={[
              ["Bonferroni 阈值", red],
              ["选中标记", amber],
            ]}
          />
          <p>
            所选标记位于第 <b>{Math.floor(probe / 24) + 1}</b> 号染色体。−log₁₀ P 为{" "}
            <b>{fmt(dots[probe], 2)}</b>，{above[probe] ? "达到" : "未达到"}当前校正阈值。
          </p>
        </>
      }
      controls={
        <>
          <Seg
            label="总检验数 m"
            showLabel
            values={[1e3, 1e5, 1e6]}
            names={["1 千", "10 万", "100 万"]}
            value={n}
            set={setN}
          />
          <Range label="图内标记序号" value={probe + 1} set={(i) => setProbe(i - 1)} min={1} max={144} />
          <div className="chip-row">
            {[9, 55, 106].map((j, i) => (
              <button key={j} onClick={() => setProbe(j)} aria-pressed={j === probe}>
                峰 {i + 1}
              </button>
            ))}
          </div>
          <Meters
            items={[
              ["校正线高度", fmt(limit, 3), red],
              ["图内通过", sig + " 个"],
            ]}
          />
        </>
      }
      footer={
        "把 0.05 除以 " +
        n +
        "，再取负的常用对数，得到横线高度。相邻标记可能共同遗传，多个点越线也可能只提示同一段关联信号。每个点都需要独立复核。"
      }
    />
  );
}
function Absolute() {
  const preset = usePreset();
  const [hi, setHi] = useState(60),
    [lo, setLo] = useState(40);
  const [scale, setScale] = useState(preset === 2 ? 200 : 2000);
  const rates = risks(2000, hi, lo);
  return (
    <Panel
      title="同一份随访，两种比较"
      caption="两个虚构评分组各有 2 000 人，随访时间相同。调整出现目标表型的人数，再切换横轴范围。"
      reset={() => {
        setHi(60);
        setLo(40);
        setScale(2000);
      }}
      chart={
        <>
          <Figure
            label={"高分组出现比例为" + percent(rates.high, 2) + "，低分组为" + percent(rates.base, 2)}
            h={214}
          >
            {[hi, lo].map((v, i) => (
              <g transform={"translate(15 " + (31 + 78 * i) + ")"} key={i}>
                <text x={0} textAnchor="start" fill={i ? green : violet}>
                  {i ? "低分组" : "高分组"}
                </text>
                <text x={420} textAnchor="end">
                  {v} / 2 000　{percent(v / 2000, 2)}
                </text>
                <rect y={12} width={420} height={24} rx={4} fill="#e9eaf1" />
                <rect y={12} width={(420 * v) / scale} height={24} rx={3} fill={i ? green : violet} />
              </g>
            ))}
            {seq(5).map((j) => (
              <text
                x={15 + 105 * j}
                y={178}
                key={j}
                textAnchor={j === 0 ? "start" : j === 4 ? "end" : "middle"}
                fontSize={16}
                fill={gray}
              >
                {percent((j * scale) / 8000, 1)}
              </text>
            ))}
            <text x={225} y={206} fontSize={15}>
              观察期内出现比例
            </text>
          </Figure>
          <p>
            高分组仍有 <b>{2000 - hi} 人</b>未出现目标表型。低分组有 <b>{lo} 人</b>
            出现，分组本身不能确定个人结局。
          </p>
        </>
      }
      controls={
        <>
          <Range label="高分组出现人数" min={0} max={200} value={hi} set={setHi} />
          <Range label="低分组出现人数" min={0} max={200} value={lo} set={setLo} />
          <Seg
            label="横轴范围"
            showLabel
            values={[2000, 200]}
            names={["0–100%", "0–10%"]}
            value={scale}
            set={setScale}
          />
          <Meters
            items={[
              ["相对风险", rates.ratio == null ? "无定义" : fmt(rates.ratio, 3) + " 倍", violet],
              ["绝对风险差", fmt(rates.delta * 100, 2) + " 个百分点", green],
            ]}
          />
        </>
      }
      footer={
        (lo ? "相对风险用高分组的比例除以低分组比例。" : "低分组出现人数为零，无法直接计算风险比。") +
        "绝对风险差用两者相减。改变坐标轴会改变视觉印象，实际差值保持不变。"
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C14-U01": ManyGenes,
  "C14-U02": Tomatoes,
  "C14-U03": Heritability,
  "C14-U04": Threshold,
  "C14-U05": Twins,
  "C14-U06": Regions,
  "C14-U07": Manhattan,
  "C14-U08": Absolute,
};
