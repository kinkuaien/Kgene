import { usePreset } from "./compare.tsx";
import { useState } from "react";
import { Shuffle } from "lucide-react";
import { Panel, Range, Seg, Meters, Legend, violet, green, blue, gray, ink, grid, amber } from "./ui.tsx";
import { Figure, Bars, LineChart, colors } from "./figures.tsx";
import { seq, percent, fmt } from "./math.ts";
import {
  alleleFrequency,
  mixFrequency,
  proportions,
  xPath,
  drift,
  selectOverTime,
  nextFrequency,
  isolation,
} from "./population-math.ts";

function Beetle({ i }: { i: number }) {
  return (
    <g transform={"translate(" + (78 + 147 * i) + " 62)"}>
      <ellipse cy="9" rx={32} ry={36} fill="#2d2545" opacity={0.07} />
      {[-1, 1].map((side) => (
        <g key={side} transform={"scale(" + side + " 1)"}>
          <path
            d="M10 -22L18 -40L30 -43M17 -12L34 -19L36 -30M19 0L40 1L45 -7M15 18L34 25L38 39"
            stroke={ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={30} cy={-43} r={3.5} fill={ink} />
        </g>
      ))}
      <ellipse cy={-22} rx={17} ry={15} fill={ink} />
      <ellipse cy={4} rx={28} ry={35} stroke={ink} strokeWidth={2.3} fill={colors[i]} />
      <path d="M-21 -19Q0 -29 21 -19M0 -23V38" stroke={ink} strokeWidth={2} fill="none" />
      {[-1, 1].map((side) => (
        <g key={side} transform={"scale(" + side + " 1)"}>
          <ellipse rx={6} ry={2.5} cx={10} cy={-29} fill="#a3bbd9" />
          <path
            d="M9 -13Q20 -14 22 1"
            stroke="white"
            strokeOpacity={0.5}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
          />
          {seq(i + 1).map((j) => (
            <circle key={j} cx={[12, 17, 10][j]} cy={j * 13 - 7} r={4.1} fill="#fff4da" />
          ))}
        </g>
      ))}
    </g>
  );
}
function AllelePool() {
  const preset = usePreset();
  const [het, setHet] = useState(48),
    [m, setM] = useState(preset === 1 ? 0 : 20),
    [pm, setPm] = useState(30);
  const counts = [84 - het, het, 16];
  const p = alleleFrequency(counts[0], het, 16)!,
    next = mixFrequency(p, pm / 100, m / 100);
  return (
    <Panel
      title="两座岛的配子库"
      caption="假设本岛有 100 只二倍体甲虫。把一部分 AA 换成 Aa，再让外岛贡献一些配子。"
      reset={() => {
        setHet(48);
        setM(20);
        setPm(30);
      }}
      chart={
        <>
          <Figure label={"三种基因型的甲虫数依次为" + counts.join("、")} h={168}>
            {counts.map((n, i) => (
              <g key={i}>
                <Beetle i={i} />
                <text x={78 + i * 147} y={126} fontWeight={600} fill={colors[i]}>
                  {["AA", "Aa", "aa"][i]}　{n} 只
                </text>
                <text x={78 + i * 147} y={151} fill={gray} fontSize={16}>
                  贡献 {n * (2 - i)} 份 A
                </text>
              </g>
            ))}
          </Figure>
          <Bars
            labels={["本岛 A", "外岛 A", "混合后 A"]}
            values={[p, pm / 100, next]}
            palette={[violet, blue, green]}
          />
        </>
      }
      controls={
        <>
          <Range label="本岛 Aa 数" value={het} min={0} max={84} unit="只" set={setHet} />
          <Range label="外岛 A 频率" value={pm} min={0} max={100} unit="%" set={setPm} />
          <Range label="外岛配子占比" value={m} min={0} max={100} unit="%" set={setM} />
          <Meters
            items={[
              ["本岛 A 拷贝数", 2 * counts[0] + het + " / 200"],
              ["混合后频率", percent(next, 2), green],
            ]}
          />
        </>
      }
      footer={
        "外观用来标记基因型。假定各只甲虫对本岛配子库贡献相同，混合后 A 的频率为 " +
        percent(1 - m / 100) +
        " × " +
        fmt(p, 3) +
        " + " +
        m +
        "% × " +
        fmt(pm / 100) +
        " = " +
        fmt(next, 4) +
        "。" +
        (Math.abs(next - p) < 1e-8 ? "这次混合没有改变 A 的频率。" : "混合使频率向外岛靠近。")
      }
    />
  );
}
function Equilibrium() {
  const preset = usePreset();
  const [freq, set] = useState(preset === 1 ? 20 : preset === 2 ? 50 : 60),
    [n, setN] = useState(100);
  const p = freq / 100,
    genotypes = proportions(p),
    labels = ["AA", "Aa", "aa"];
  const x = (v: number) => 48 + 375 * v,
    y = (v: number) => 196 - 174 * v;
  return (
    <Panel
      title="随机结合后的三条曲线"
      caption="移动 A 的频率，读取同一竖线上的三类合子比例。试着让杂合子最多。"
      reset={() => {
        set(60);
        setN(100);
      }}
      chart={
        <>
          <Figure label={labels.map((g, i) => g + " 期望 " + percent(genotypes[i], 2)).join("，")} h={243}>
            {seq(5).map((j) => (
              <g key={j}>
                <path d={"M48 " + y(j / 4) + "H423"} stroke={grid} />
                <text x={40} y={y(j / 4) + 5} fontSize={14} textAnchor="end" fill={gray}>
                  {j * 25}%
                </text>
                <text x={x(j / 4)} y={216} fontSize={15} fill={gray}>
                  {fmt(j / 4)}
                </text>
              </g>
            ))}
            <path d={"M" + x(p) + " 22V196"} stroke={ink} strokeWidth={1.7} strokeDasharray="4,4" />
            {genotypes.map((v, i) => (
              <g key={i} stroke={colors[i]}>
                <polyline
                  points={seq(101)
                    .map((j) => x(j / 100) + "," + y(proportions(j / 100)[i]))
                    .join(" ")}
                  strokeWidth={2.8}
                  fill="none"
                  strokeDasharray={i === 0 ? "8 4" : i === 2 ? "3 3" : undefined}
                />
                <circle cx={x(p)} cy={y(v)} r={5.2} fill="white" strokeWidth={3.5} />
              </g>
            ))}
            <text x={235} y={238} fontSize={15}>
              A 的频率 p
            </text>
          </Figure>
          <Legend
            items={[
              ["AA · p²", violet],
              ["Aa · 2pq", green],
              ["aa · q²", amber],
            ]}
          />
          <Bars
            labels={labels}
            values={genotypes}
            f={(v) => percent(v, 2) + "　" + fmt(n * v, 2) + " 只"}
            compact
          />
        </>
      }
      controls={
        <>
          <Range label="A 的频率 p" min={0} max={100} value={freq} set={set} display={fmt(p)} />
          <Seg label="群体数量" showLabel values={[100, 1000, 10000]} value={n} set={setN} />
          <Meters
            items={[
              ["a 的频率 q", fmt(1 - p)],
              ["杂合子比例", percent(genotypes[1], 2), green],
              ["新一代 p", fmt(genotypes[0] + genotypes[1] / 2, 3), violet],
            ]}
          />
          <button className="secondary" onClick={() => set(freq === 50 ? 99 : 50)}>
            {freq === 50 ? "令 aa 仅占万分之一" : "比较 p 与 q 相等时"}
          </button>
        </>
      }
      footer={
        "假设雌雄配子中的频率相同，且结合机会相等。Aa 可由 A 与 a 按两种次序结合得到，2pq 在 p = q = 0.5 时达到 50%。频率换算成的是期望数，实际观察数会有抽样波动。"
      }
    />
  );
}

function SexLinked() {
  const preset = usePreset();
  const [f, setF] = useState(0),
    [m, setM] = useState(100),
    [t, setT] = useState(preset === 1 ? 1 : preset === 2 ? 2 : 6);
  const r = xPath(f / 100, m / 100, t);
  return (
    <Panel
      title="雌雄频率为什么交替靠近"
      caption="模拟雌雄等数的 XX–XY 群体，纵轴为 X 染色体上 a 的频率。先看第一代，再拖动世代数。"
      reset={() => {
        setF(0);
        setM(100);
        setT(6);
      }}
      chart={
        <>
          <LineChart
            label="雌雄 X 连锁频率逐代接近加权平均值"
            series={[r.female, r.male, seq(t + 1).map(() => r.target)]}
          />
          <Legend
            items={[
              ["雌性 XX", violet],
              ["雄性 XY", green],
              ["加权平均", amber],
            ]}
          />
          <p>
            第 {t} 代雄性的 X 来自母方，所以频率等于第 {t - 1} 代雌性的 <b>{percent(r.female[t - 1], 3)}</b>
            。雌性的两份 X 各来自一方。
          </p>
        </>
      }
      controls={
        <>
          <Range label="起始雌性频率" value={f} min={0} max={100} step={5} unit="%" set={setF} />
          <Range label="起始雄性频率" value={m} min={0} max={100} step={5} unit="%" set={setM} />
          <Range label="推演代数" value={t} min={1} max={12} set={setT} />
          <Meters
            items={[
              ["雌性", percent(r.female[t], 3), violet],
              ["雄性", percent(r.male[t], 3), green],
              ["趋近值", percent(r.target, 3), amber],
            ]}
          />
        </>
      }
      footer={
        f === m
          ? "起始雌雄频率相同，在随机交配且无选择、突变、迁移和漂变的理想模型下，下一代也相同。"
          : "雌雄之差每代变号并减半。雌性有两份 X，雄性只有一份，趋近值取 (2 × " +
            fmt(f / 100) +
            " + " +
            fmt(m / 100) +
            ") ÷ 3，不能简单地把起始频率相加除以二。"
      }
    />
  );
}

function Islands() {
  const preset = usePreset();
  const [n, setN] = useState(preset === 1 ? 5 : preset === 2 ? 500 : 10),
    [q, setQ] = useState(50),
    [seed, setSeed] = useState(0),
    [t, setT] = useState(40);
  const copies = Math.round((2 * n * q) / 100),
    p = copies / (2 * n);
  const paths = drift(n, p, t, 5, 32070 + seed),
    end = paths.map((a) => a[t]);
  return (
    <Panel
      title="把同一座岛的历史重演五次"
      caption="假设没有选择、突变和迁入。每一代都从上一代的基因库独立抽取 2N 份拷贝。"
      reset={() => {
        setN(10);
        setQ(50);
        setT(40);
        setSeed(0);
      }}
      chart={
        <>
          <LineChart label="五次独立抽样路径，各条曲线代表一次历史" series={paths} />
          <Legend items={end.map((v, i) => ["岛 " + (i + 1) + "　" + percent(v, 2), colors[i]])} />
          <button className="secondary" onClick={() => setSeed((v) => v + 1)}>
            <Shuffle size={17} />
            再抽一次
          </button>
          <small>第 {seed + 1} 组模拟。固定或丢失后，在这个无迁入、无突变的模型中不会自行恢复。</small>
        </>
      }
      controls={
        <>
          <Seg label="每座岛的个体数 N" showLabel values={[5, 10, 50, 500]} value={n} set={setN} />
          <Range label="起始 A 频率" value={q} min={10} max={90} step={10} unit="%" set={setQ} />
          <Range label="世代数" value={t} min={10} max={80} step={10} set={setT} />
          <Meters
            items={[
              ["起始拷贝", copies + " / " + 2 * n],
              ["A 固定", end.filter((v) => v === 1).length + " 座"],
              ["A 丢失", end.filter((v) => v === 0).length + " 座"],
              [
                "一代即丢失的概率",
                (1 - p) ** (2 * n) < 1e-6 ? "< 0.0001%" : percent((1 - p) ** (2 * n), 4),
                violet,
              ],
            ]}
          />
        </>
      }
      footer={
        "单次路径不可预言。下一代频率的期望仍为 " +
        percent(p) +
        "，标准差为 √[p(1−p)/(2N)] ≈ " +
        fmt(Math.sqrt((p * (1 - p)) / (2 * n)), 4) +
        "。比较不同群体大小时，多重演几次再判断。"
      }
    />
  );
}

function Selection() {
  const preset = usePreset();
  const [q, setQ] = useState(60),
    [aa, setSmall] = useState(preset ? 80 : 0),
    [AA, setBig] = useState(preset === 2 ? 100 : 80);
  const fitness = [AA / 100, 1, aa / 100],
    initial = q / 100,
    values = selectOverTime(initial, fitness, 40);
  const stable = aa !== 100 && AA !== 100,
    neutral = aa === 100 && AA === 100;
  const equilibrium = neutral ? initial : (100 - AA) / (200 - AA - aa);
  const next = nextFrequency(initial, fitness)!;
  return (
    <Panel
      title="杂合子占优，两个等位基因都能留下吗"
      caption="把 Aa 的相对适合度固定为 1。调低两类纯合子的相对适合度，从不同起点观察 a 的频率。"
      reset={() => {
        setQ(60);
        setBig(80);
        setSmall(0);
      }}
      chart={
        <>
          <LineChart
            label={"频率由 " + percent(initial) + " 变为 " + percent(values[40], 3)}
            series={stable ? [values, seq(values.length).map(() => equilibrium)] : [values]}
          />
          <Legend
            items={
              stable
                ? [
                    ["选择后 a 的频率", violet],
                    ["理论内平衡", green],
                  ]
                : [["a 的频率", violet]]
            }
          />
          <p>
            第一代平均适合度为 <b>{fmt(next.avg, 4)}</b>。按三类贡献重新加权，得到下一代的 q′ ={" "}
            <b>{fmt(next.q, 5)}</b>。
          </p>
        </>
      }
      controls={
        <>
          <Range label="起始 a 频率" min={5} max={95} step={5} value={q} set={setQ} unit="%" />
          <Range
            label="AA 相对适合度"
            value={AA}
            min={0}
            max={100}
            step={5}
            display={fmt(AA / 100)}
            set={setBig}
          />
          <Range
            label="aa 相对适合度"
            value={aa}
            min={0}
            max={100}
            step={5}
            display={fmt(aa / 100)}
            set={setSmall}
          />
          <Meters
            items={[
              ["第 40 代", percent(values[40], 3), violet],
              ["内平衡", stable ? percent(equilibrium, 3) : neutral ? "任意起始频率" : "无", green],
            ]}
          />
          <button
            className="secondary"
            onClick={() => {
              setBig(AA === 100 ? 80 : 100);
              setSmall(0);
            }}
          >
            {AA === 100 ? "恢复杂合优势" : "只让 aa 处于劣势"}
          </button>
        </>
      }
      footer={
        stable
          ? "两类纯合子都处于劣势，稀少的等位基因更常由杂合子携带。以 s 和 t 分别表示 AA 与 aa 的适合度损失，平衡频率为 s/(s+t)。"
          : neutral
            ? "三类贡献相同。在大群体随机交配且无其他作用的前提下，a 的频率保持不变。"
            : "只有一类纯合子处于劣势。该等位基因越来越少时，更多拷贝藏在杂合子中，下降速度逐渐减慢。"
      }
    />
  );
}

type Branches = { pair: string[]; other: string; flip?: boolean; trace?: boolean; label: string };
function Tree({ pair, other, flip = false, trace = false, label }: Branches) {
  const up = flip ? 188 : 44,
    mid = 116,
    lo = flip ? 44 : 188,
    join = (up + mid) / 2,
    deep = (lo + join) / 2;
  return (
    <Figure label={label} h={234}>
      <path
        d={"M23 " + deep + "H90M90 " + join + "V" + lo + "H318M90 " + join + "H199"}
        stroke={gray}
        strokeWidth="3"
        fill="none"
        strokeLinejoin="round"
      />
      <path
        d={"M318 " + up + "H199V" + mid + "H318"}
        stroke={violet}
        strokeWidth="4"
        fill="none"
        strokeLinejoin="round"
      />
      <text x={55} y={deep - 16} fill={gray} fontSize={15}>
        根
      </text>
      <circle cx={90} cy={deep} r={5.5} fill={gray} />
      <circle cx={199} cy={join} r={7.2} fill={violet} strokeWidth={2} stroke="white" />
      {trace && (
        <g>
          <path
            d={
              "M253 " +
              lo +
              "Q285 " +
              (lo + mid) / 2 +
              " 253 " +
              mid +
              "m10 " +
              (flip ? -6 : 6) +
              "l-10 " +
              (flip ? 6 : -6) +
              "l-3 " +
              (flip ? -12 : 12)
            }
            fill="none"
            stroke={green}
            strokeWidth={3}
            strokeDasharray="6 3"
            strokeLinejoin="round"
          />
          <text x={275} y={(lo + mid) / 2 + 5} textAnchor="start" fill={green} fontSize={15}>
            基因流
          </text>
        </g>
      )}
      {[...pair, other].map((name, i) => (
        <g key={name} transform={"translate(318 " + [up, mid, lo][i] + ")"}>
          <circle r={5.4} fill={i < 2 ? violet : gray} />
          <text x={14} y={6} textAnchor="start" fill={i < 2 ? violet : gray} fontWeight={i < 2 ? 600 : 450}>
            {name}
          </text>
        </g>
      ))}
      <text x={23} y={222} fontSize={15} fill={gray} textAnchor="start">
        较早
      </text>
      <path d="M75 217H316M310 212L316 217L310 222" stroke={gray} strokeWidth={1.6} fill="none" />
      <text x={332} y={222} fontSize={15} fill={gray} textAnchor="start">
        较近
      </text>
    </Figure>
  );
}

function Ancestors() {
  const preset = usePreset();
  const [site, setSite] = useState(preset === 2 ? 1 : 0),
    [show, setShow] = useState(true);
  const rows = [
    ["111", "110", "100"],
    ["110", "100", "111"],
    ["100", "111", "110"],
  ][site];
  const names = ["样本一", "样本二", "样本三"];
  const pair = names.filter((_, i) => rows[i][1] === "1"),
    other = names.find((n) => !pair.includes(n))!;
  return (
    <Panel
      title="换一段，换一棵基因树"
      caption="三个样本分别读取三个独立片段。假定各片段内无重组，每个标记仅改变一次，外群全是祖先状态。"
      reset={() => {
        setSite(0);
        setShow(true);
      }}
      chart={
        <>
          {show ? (
            <Tree pair={pair} other={other} label={pair.join("和") + " 在此片段共祖更近"} />
          ) : (
            <p>先找一列恰好只有两个样本拥有衍生状态的标记，再预测它们在局部树上的位置。</p>
          )}
          <table className="gen-matrix" aria-label="样本在三个标记的状态">
            <thead>
              <tr>
                {["样本", "甲", "乙", "丙"].map((n) => (
                  <th scope="col" key={n}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...rows, "000"].map((row, i) => (
                <tr key={i}>
                  <th scope="row">{names[i] ?? "外群"}</th>
                  {row.split("").map((bit, j) => (
                    <td key={j} className={bit === "1" ? (show && j === 1 ? "shared" : "new") : ""}>
                      {bit === "1" ? "衍生" : "祖先"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      }
      controls={
        <>
          <Seg
            label="所看片段"
            showLabel
            values={[0, 1, 2]}
            names={["片段 1", "片段 2", "片段 3"]}
            value={site}
            set={setSite}
          />
          <button className="secondary" onClick={() => setShow((v) => !v)}>
            {show ? "隐藏基因树，自己推断" : "核对局部基因树"}
          </button>
          {show && (
            <p>
              只有 <b>{pair.join("和")}</b> 共同拥有乙的衍生状态，提示它们的这两份拷贝共祖更近。
            </p>
          )}
        </>
      }
      footer="甲的变化发生在三份样本分开以前，丙的变化只见于一个样本。换到别的片段，共同祖先的先后次序可能不同。树枝长度只用于展示分支顺序。"
    />
  );
}

function Barriers() {
  const preset = usePreset();
  const [pair, setP] = useState(preset === 2 ? 100 : 40),
    [survive, setS] = useState(preset === 2 ? 10 : 25),
    [fertile, setF] = useState(100);
  const r = isolation(200, pair / 100, survive / 100, fertile / 100);
  const labels = ["相遇机会", "形成合子", "成体", "能繁殖的成体"];
  return (
    <Panel
      title="相遇之后，在哪一步减少"
      caption="两群鼓虾共有 200 次相遇机会。假设成功配对就形成 1 个合子，随后经历存活和繁殖两道条件。"
      reset={() => {
        setP(40);
        setS(25);
        setF(100);
      }}
      chart={
        <>
          <Figure label={labels.map((l, i) => l + fmt(r.counts[i])).join("，")} h={221}>
            {r.counts.map((v, i) => {
              const width = v * 1.05,
                y = 28 + 54 * i,
                next = r.counts[i + 1] * 1.05;
              return (
                <g key={i}>
                  <text x={7} y={y + 6} fontSize={16} textAnchor="start">
                    {labels[i]}
                  </text>
                  {i < 3 && (
                    <polygon
                      fill={colors[i]}
                      opacity={0.12}
                      points={[
                        [-width / 2, 12],
                        [width / 2, 12],
                        [next / 2, 42],
                        [-next / 2, 42],
                      ]
                        .map(([x, z]) => 226 + x + "," + (y + z))
                        .join(" ")}
                    />
                  )}
                  <rect x={121} y={y - 12} width={210} height={24} rx={4} fill="#eaecf5" />
                  <rect x={226 - width / 2} y={y - 12} width={width} height={24} rx={4} fill={colors[i]} />
                  <text x={440} y={y + 6} textAnchor="end" fontWeight={600} fill={colors[i]}>
                    {fmt(v, 3)}
                  </text>
                </g>
              );
            })}
          </Figure>
          <small>每行按最初 200 次机会统一缩放。图中为期望数量，允许出现小数。</small>
        </>
      }
      controls={
        <>
          <Range label="配对成功率" value={pair} min={0} max={100} step={5} unit="%" set={setP} />
          <Range label="合子到成体存活率" value={survive} min={0} max={100} step={5} unit="%" set={setS} />
          <Range label="成体可育比例" value={fertile} min={0} max={100} step={5} unit="%" set={setF} />
          <Meters items={[["总通过率", percent(r.all, 4), blue]]} />
        </>
      }
      footer={
        "各步骤的分母是进入该步骤的数量。从相遇算起，能贡献可育成体的比例为 " +
        pair +
        "% × " +
        survive +
        "% × " +
        fertile +
        "% = " +
        percent(r.all, 4) +
        "。配对以前的障碍与合子形成以后的障碍可以同时存在。"
      }
    />
  );
}
function Species() {
  const preset = usePreset();
  const [view, setView] = useState(preset === 1 ? 1 : preset === 2 ? 2 : 0),
    [flip, setFlip] = useState(false);
  const label =
    view === 0
      ? "肺鱼和四足动物共享更近的共同祖先"
      : view === 1
        ? "甲乙为姐妹群，丙与乙之间发生基因流"
        : "该局部片段中丙和乙最近";
  return (
    <Panel
      title="旋转树枝，还是改变亲缘关系"
      caption="先把分支上下翻转，再对照虚构物种树和某个片段的基因树。观察最近共同祖先的位置。"
      reset={() => {
        setView(0);
        setFlip(false);
      }}
      chart={
        <>
          <Tree
            flip={flip}
            trace={view === 1}
            label={label}
            pair={view === 0 ? ["肺鱼", "四足动物"] : view === 1 ? ["甲群", "乙群"] : ["丙群", "乙群"]}
            other={view === 0 ? "腔棘鱼" : view === 1 ? "丙群" : "甲群"}
          />
          <Legend
            items={
              view === 1
                ? [
                    ["姐妹群共享的分支节点", violet],
                    ["假想的基因流", green],
                  ]
                : [["共享较近共同祖先的两支", violet]]
            }
          />
        </>
      }
      controls={
        <>
          <Seg
            label="对照哪棵树"
            showLabel
            values={[0, 1, 2]}
            names={["鱼类例题", "虚构物种树", "局部基因树"]}
            value={view}
            set={setView}
          />
          <button className="secondary" onClick={() => setFlip((v) => !v)}>
            上下翻转分支
          </button>
          <p>
            {label}。{flip ? "翻转只改变绘图次序。" : "沿末端向左，找到首次相遇的节点。"}
          </p>
        </>
      }
      footer={
        [
          "现存肺鱼与四足动物互为姐妹群。两者都经历了各自的演化，不能把今天的肺鱼画成四足动物的直接祖先。",
          "这幅图假定甲、乙先与丙分开，甲乙再分开。此后丙群的一小段遗传信息流入乙群，局部的历史可能因此不同。",
          "局部树中乙和丙接近，可能与渐渗相符，也可能由祖先多态性的不完全谱系分选产生。只看一段不足以区分两种解释。",
        ][view]
      }
    />
  );
}
export const models: Record<string, () => React.JSX.Element> = {
  "C17-U01": AllelePool,
  "C17-U02": Equilibrium,
  "C17-U03": SexLinked,
  "C17-U04": Islands,
  "C17-U05": Selection,
  "C17-U06": Ancestors,
  "C17-U07": Barriers,
  "C17-U08": Species,
};
