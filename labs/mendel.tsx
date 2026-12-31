import { usePreset } from "./compare.tsx";
import { useState, type ReactNode } from "react";
import {
  Panel,
  Range,
  Seg,
  Select,
  Meters,
  Legend,
  ink,
  green,
  amber,
  blue,
  violet,
  gray,
  grid,
} from "./ui.tsx";
import { choose, counts, cross, fmt, percent, seq, sum } from "./math.ts";
import {
  actions,
  bloodCross,
  bloodGenes,
  bloodName,
  bloodSymbol,
  bloodType,
  branchTotals,
  complementGroups,
  familyEvidence,
  fitCounts,
  heights,
  lineNames,
  mergeTraits,
  negativeD,
  pairs,
  rhPairs,
  registration,
  seedKind,
  spots,
  twoTraits,
  type BloodGene,
  type Evidence,
  type Expression,
  type Origin,
} from "./mendel-math.ts";

const colors = [violet, green, amber, blue];
const pale = ["#eeeafb", "#e2f4ed", "#fbeedd", "#e6effe"];
const wash = "#f5f6fb";
const pct = (p: number) => (p > 0 && p < 0.0001 ? "<0.01%" : p < 1 && p > 0.9999 ? ">99.99%" : percent(p, 2));
const fraction = (a: number, b: number) => {
  if (!b) return "—";
  let x = a,
    y = b;
  while (y) [x, y] = [y, x % y];
  return x === b ? String(a / b) : a / x + "/" + b / x;
};

function Scene({ label, h, children }: { label: string; h: number; children: ReactNode }) {
  return (
    <svg className="mendel-scene" role="img" aria-label={label} viewBox={"0 0 360 " + h} width="360" height={h}>
      {children}
    </svg>
  );
}
function Text({
  x,
  y,
  children,
  fill = ink,
  size = 18,
  anchor = "middle",
  strong = false,
}: {
  x: number;
  y: number;
  children: ReactNode;
  fill?: string;
  size?: number;
  anchor?: "start" | "middle" | "end";
  strong?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={fill}
      fontSize={size}
      fontWeight={strong ? 630 : 500}
      textAnchor={anchor}
      dominantBaseline="central"
    >
      {children}
    </text>
  );
}
function Readout({ children }: { children: ReactNode }) {
  return (
    <div className="mendel-readout" role="status" aria-atomic="true">
      {children}
    </div>
  );
}

const seedPalette = { 黄: ["#f5cd72", amber], 绿: ["#8dcaa6", green], 中: ["#c9d482", "#667223"] };
type Pigment = keyof typeof seedPalette;
function Seed({
  x,
  y,
  r,
  color,
  wrinkled = false,
}: {
  x: number;
  y: number;
  r: number;
  color: Pigment;
  wrinkled?: boolean;
}) {
  const [base, line] = seedPalette[color];
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + r / 20 + ")"} stroke={line} strokeWidth="1.8">
      {wrinkled ? (
        <path
          d="M -17 -7 Q -18 -19 -7 -17 Q -1 -13 4 -17 Q 17 -20 16 -9 C 11 -4 23 0 18 8 Q 14 18 5 16 Q -1 13 -8 18 Q -22 17 -17 7 Q -11 3 -17 -7Z"
          fill={base}
        />
      ) : (
        <circle r="18.6" fill={base} />
      )}
      <path
        d="M-12 -3 Q-10 -11 -4 -11"
        stroke="#fff"
        strokeOpacity=".8"
        fill="none"
        strokeLinecap="round"
        strokeWidth="3"
      />
      <path
        d={wrinkled ? "M-8 -2 Q-1 -7 -1 0 T9 1 M3 8 Q8 11 11 6" : "M5 11 Q10 9 11 4"}
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

const theories = ["等位基因分离", "只随母本", "永久混合"] as const;
function Reciprocal() {
  const preset = usePreset();
  const [theory, setTheory] = useState<(typeof theories)[number]>(preset === 2 ? theories[1] : theories[0]);
  const [generation, setGeneration] = useState(preset ? 1 : 2);
  const predictions = (mother: "黄" | "绿"): Pigment[] =>
    theory === theories[2]
      ? ["中", "中", "中", "中"]
      : theory === theories[1]
        ? [mother, mother, mother, mother]
        : generation === 1
          ? ["黄", "黄", "黄", "黄"]
          : ["黄", "黄", "黄", "绿"];
  const parents = ["黄", "绿"] as const;
  const summary = parents.map((m) => {
    const group = predictions(m);
    return group[0] === "中" ? "全中间色" : group.every((c) => c === group[0]) ? "全" + group[0] : "黄绿 3∶1";
  });
  const gen = generation === 1 ? "F₁" : "F₂";
  return (
    <Panel
      title="互换亲本之后"
      caption="比较两种杂交方向。换一个假说，再看它对下一代的预言。"
      reset={() => {
        setTheory(theories[0]);
        setGeneration(2);
      }}
      chart={
        <>
          <Scene h={227} label={gen + " 的预测，黄粒作母本时" + summary[0] + "，绿粒作母本时" + summary[1]}>
            <Text x={32} y={17} fill={gray}>
              母本
            </Text>
            <Text x={112} y={17} fill={gray}>
              父本
            </Text>
            <Text x={266} y={17} fill={gray}>
              {gen} 理论组成
            </Text>
            {parents.map((m, i) => {
              const y = 72 + 98 * i,
                f = parents[1 - i];
              return (
                <g key={m}>
                  <rect x="178" y={y - 33} width="178" height="84" rx="12" fill={wash} />
                  <Seed x={32} y={y} r={24} color={m} />
                  <Seed x={112} y={y} r={24} color={f} />
                  <Text x={72} y={y} size={23}>
                    ×
                  </Text>
                  <Text x={32} y={y + 37} size={17}>
                    {m}粒
                  </Text>
                  <Text x={112} y={y + 37} size={17}>
                    {f}粒
                  </Text>
                  <path
                    d={"M144 " + y + "h26l-7 -6m7 6l-7 6"}
                    stroke={gray}
                    strokeWidth="2"
                    fill="none"
                    strokeLinejoin="round"
                  />
                  {predictions(m).map((color, j) => (
                    <Seed key={j} color={color} x={201 + 44 * j} y={y} r={19} />
                  ))}
                  <Text x={267} y={y + 32} strong fill={violet}>
                    {summary[i]}
                  </Text>
                </g>
              );
            })}
          </Scene>
          <Readout>
            <b>课堂观察</b>　
            {generation === 1 ? "两方向的 F₁ 都是黄粒。" : "两方向的 F₂ 都重现绿粒，黄粒约占四分之三。"}
            {theory === theories[0] ? "与预测相容。" : "与当前预测不符。"}
          </Readout>
        </>
      }
      controls={
        <>
          <Select label="比较的假说" values={theories} value={theory} set={setTheory} />
          <Seg
            label="观察哪一代"
            showLabel
            values={[1, 2]}
            names={["直接子代 F₁", "自交后代 F₂"]}
            value={generation}
            set={setGeneration}
          />
          <p>两亲本为黄色和绿色纯系。每粒图标代表预期总体的四分之一。</p>
        </>
      }
      footer={
        <>
          {theory === theories[0]
            ? generation === 1
              ? "互换 YY 和 yy 的来源，F₁ 都得到 Yy。黄对绿完全显性，单看这一代还看不出 y 能否继续传递。"
              : "两方向的 F₁ 都是 Yy。自交时，雌雄配子各有一半带 y，随机结合后约四分之一为 yy。这里假定各型等存活。"
            : theory === theories[1]
              ? "若子叶颜色只复制母本的颜色，互换母本就会使整组后代变色。实际观察的是胚的子叶，不能混入母体来源的种皮颜色。"
              : "假设双亲颜色等量混成稳定的中间色，后代自交也只能保持中间色。这样的假说无法解释原来的绿色在 F₂ 重现。"}
        </>
      }
    />
  );
}

const fathers = ["YyRr", "Yyrr", "yyrr"] as const;
function Dihybrid() {
  const preset = usePreset();
  const [father, setFather] = useState<(typeof fathers)[number]>(preset === 2 ? fathers[2] : fathers[0]);
  const [selected, setSelected] = useState(preset ? [0, 0] : [0, 3]);
  const [by, setBy] = useState("表型");
  const { columns, rows, grid: cells, all, frequencies } = twoTraits(father);
  const [r, c] = selected;
  const g = cells[r][c];
  const kind = seedKind(g);
  const match = (v: string) => (by === "表型" ? seedKind(v) === kind : v === g);
  const hits = all.filter(match).length;
  const t = all.length,
    outer = all.filter((v) => seedKind(v) === kind).length;
  const exact = all.filter((v) => v === g).length;
  return (
    <Panel
      title="一粒豌豆的两条来路"
      caption="点选一格，找出所有同表型或同基因型的格子。换父本，观察配子列数。"
      reset={() => {
        setFather(fathers[0]);
        setSelected([0, 3]);
        setBy("表型");
      }}
      chart={
        <>
          <table className="mendel-table mendel-board" aria-label="两性状配子棋盘，行是母方配子，列是父方配子">
            <thead>
              <tr>
                <th scope="col" className="mendel-axis">
                  母╲父
                </th>
                {columns.map((v) => (
                  <th scope="col" key={v}>
                    {v}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((m, i) => (
                <tr key={m}>
                  <th scope="row">{m}</th>
                  {columns.map((f, j) => {
                    const v = cells[i][j],
                      type = seedKind(v),
                      chosen = i === r && j === c;
                    return (
                      <td key={f}>
                        <button
                          type="button"
                          aria-label={"母方 " + m + "，父方 " + f + "，" + v + "，" + type}
                          aria-pressed={chosen}
                          className={match(v) ? "mendel-hit" : ""}
                          onClick={() => setSelected([i, j])}
                        >
                          <svg width="26" height="26" role="img" viewBox="0 0 44 44" aria-label={type}>
                            <Seed
                              x={22}
                              y={22}
                              r={21}
                              color={v.includes("Y") ? "黄" : "绿"}
                              wrinkled={!v.includes("R")}
                            />
                          </svg>
                          {v}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <Readout>
            {rows[r]} × {columns[c]} →{" "}
            <b>
              {g}（{kind}）
            </b>
            。同{by}有{" "}
            <b>
              {hits}/{t}
            </b>{" "}
            格，占 {pct(hits / t)}。
          </Readout>
          <div className="mendel-four">
            <Meters
              items={["黄圆", "黄皱", "绿圆", "绿皱"].map((s, i) => [
                s,
                frequencies[i] + "/" + t,
                kind === s ? violet : ink,
              ])}
            />
          </div>
        </>
      }
      controls={
        <>
          <Select
            label="父本（母本为 YyRr）"
            values={fathers}
            names={["YyRr · 双杂合", "Yyrr · 黄皱", "yyrr · 双隐性测交"]}
            value={father}
            set={(v) => {
              setFather(v);
              setSelected([0, twoTraits(v).columns.length - 1]);
            }}
          />
          <Seg label="一起标出的格子" showLabel values={["表型", "基因型"]} value={by} set={setBy} />
          <p>黄色 Y、圆粒 R 均完全显性。每格占 {fraction(1, t)}，深框是所选格，浅底是同组。</p>
        </>
      }
      footer={
        <>
          <b>
            {kind}子代中，{g} 占 {fraction(exact, outer)}。
          </b>{" "}
          只看颜色，黄色占 {fraction(frequencies[0] + frequencies[1], t)}。只看形状，圆粒占{" "}
          {fraction(frequencies[0] + frequencies[2], t)}
          。两位点独立分配、随机受精且各型等存活，故两项相乘得到黄圆的 {fraction(frequencies[0], t)}
          。相同配子已合并。
        </>
      }
    />
  );
}

function Branches() {
  const preset = usePreset();
  const [p, setP] = useState(0.25);
  const [n, setN] = useState(4);
  const [k, setK] = useState(2);
  const [mode, setMode] = useState(preset === 2 ? "至少" : "恰有");
  const more = mode === "至少",
    hit = (i: number) => (more ? i >= k : i === k);
  const result = branchTotals(n, k, p, more);
  const dx = Math.min(86, 304 / n);
  const x = (row: number, j: number) => 180 + dx * (j - row / 2),
    y = (row: number) => 21 + row * 45;
  const routes = (row: number, j: number) => (more ? j + n - row >= k : j <= k && j + n - row >= k);
  return (
    <Panel
      title="沿途合并相同的次数"
      caption="每走一层多观察一个子代。改动目标次数，看哪些顺序会汇到同一终点。"
      reset={() => {
        setP(0.25);
        setN(4);
        setK(2);
        setMode("恰有");
      }}
      chart={
        <>
          <Legend
            items={[
              ["左行 · 非 aa " + pct(1 - p), gray],
              ["右行 · aa " + pct(p), green],
            ]}
          />
          <Scene
            h={y(n) + 59}
            label={
              "圆内为抵达该点的顺序数。" +
              n +
              " 个子代中" +
              mode +
              k +
              " 个 aa 的合格顺序有 " +
              result.paths +
              " 种，概率 " +
              pct(result.probability)
            }
          >
            {seq(n).map((i) =>
              seq(i + 1).map((j) =>
                [0, 1].map((d) => (
                  <line
                    key={i + "-" + j + "-" + d}
                    x1={x(i, j)}
                    y1={y(i)}
                    x2={x(i + 1, j + d)}
                    y2={y(i + 1)}
                    stroke={routes(i + 1, j + d) ? (d ? green : gray) : grid}
                    strokeWidth="2"
                    strokeDasharray={d ? undefined : "5 4"}
                  />
                )),
              ),
            )}
            {seq(n + 1).map((i) =>
              seq(i + 1).map((j) => {
                const target = i === n && hit(j),
                  active = routes(i, j);
                return (
                  <g key={i + "-" + j}>
                    <circle
                      cx={x(i, j)}
                      cy={y(i)}
                      r={17}
                      fill={target ? violet : active ? pale[0] : "#fff"}
                      stroke={active ? violet : grid}
                      strokeWidth="1.6"
                    />
                    <Text x={x(i, j)} y={y(i)} fill={target ? "white" : active ? ink : gray} strong>
                      {choose(i, j)}
                    </Text>
                    {i === n && (
                      <Text x={x(i, j)} y={y(i) + 37} size={17} fill={target ? violet : gray}>
                        {j}次
                      </Text>
                    )}
                  </g>
                );
              }),
            )}
          </Scene>
          <Meters
            items={[
              ["合格顺序", result.paths + " 种"],
              [mode + k + " 个 aa", pct(result.probability), violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Seg
            label="亲本"
            showLabel
            values={[0.25, 0.5]}
            names={["Aa × Aa", "Aa × aa"]}
            value={p}
            set={setP}
          />
          <Range
            label="子代总数"
            value={n}
            min={1}
            max={5}
            set={(v) => {
              setN(v);
              setK(Math.min(k, v));
            }}
            unit="个"
          />
          <Seg label="计数条件" values={["恰有", "至少"]} value={mode} set={setMode} />
          <Range label="目标 aa" min={0} max={n} value={k} set={setK} unit="个" />
          <p>圆内是顺序数。紫色实心圆为符合条件的终点。</p>
        </>
      }
      footer={
        <>
          {more ? (
            <>
              {k === 0
                ? "至少零次包括所有结果。"
                : k === 1
                  ? "至少一次可用 1 减去全程左行的概率。"
                  : "把每个合格终点的概率相加。"}
              不同终点的单条路径概率
              {p === 0.5
                ? "相等，每个子代为 aa 或非 aa 的机会各占一半。"
                : "可能不同，不能直接用顺序数除以全部顺序数。"}
            </>
          ) : (
            <>
              恰有 {k} 次时，一种指定顺序的概率为 {p} 的 {k} 次方乘 {1 - p} 的 {n - k} 次方，约{" "}
              {pct(result.pathWeight)}。共有 {result.paths} 种互斥顺序。
            </>
          )}{" "}
          前提是亲本基因型已知，正常分离，各次传递独立且各型等存活。
        </>
      }
    />
  );
}

const datasets = [
  { name: "红黄果 · 3∶1", labels: ["红果", "黄果"], weights: [3, 1], values: [305, 95] },
  { name: "测交 · 1∶1", labels: ["平滑", "皱褶"], weights: [1, 1], values: [60, 40] },
  {
    name: "茎叶 · 9∶3∶3∶1",
    labels: ["紫缺", "紫马", "绿缺", "绿马"],
    weights: [9, 3, 3, 1],
    values: [247, 90, 83, 34],
  },
  {
    name: "豌豆 · 9∶3∶3∶1",
    labels: ["黄圆", "黄皱", "绿圆", "绿皱"],
    weights: [9, 3, 3, 1],
    values: [315, 101, 108, 32],
  },
];
// Keep very small, positive statistics distinct from an exact fit.
function fitText(v: number) {
  if (v > 0 && v < 0.0001) return "<0.0001";
  const integerDigits = Math.floor(v).toString().length;
  return fmt(v, Math.max(1, Math.min(4, 7 - integerDigits)));
}
const fmtP = (p: number) => (p < 0.0001 ? "<0.0001" : p > 0.9999 && p < 1 ? ">0.9999" : fmt(p, 4));

function Fit() {
  const preset = usePreset();
  const [index, setIndex] = useState(0);
  const [strings, setStrings] = useState(
    preset === 1 ? ["300", "100"] : preset === 2 ? ["280", "120"] : () => datasets[0].values.map(String),
  );
  const [method, setMethod] = useState("未校正");
  const chooseSet = (i: number) => {
    setIndex(i);
    setStrings(datasets[i].values.map(String));
    setMethod("未校正");
  };
  const data = datasets[index];
  const obs = strings.map((v) => (/^\d{1,4}$/.test(v) ? Number(v) : NaN));
  const result = fitCounts(obs, data.weights, method === "连续性校正");
  const term = result?.terms ?? [];
  const largest = Math.max(...term, 0);
  const critical = result?.critical ?? 0;
  const stat = result?.statistic ?? 0;
  const max = Math.max(critical * 1.7, stat * 1.08);
  const point = (value: number) => 18 + (324 * value) / max;
  const unit = index === 3 ? "粒" : "株";
  const invalid = obs.some(Number.isNaN);
  const decision = result?.p == null ? "暂不判定" : result.p < 0.05 ? "拒绝该比例" : "不拒绝该比例";
  return (
    <Panel
      title="偏差怎样累积成 χ²"
      caption="直接改表内观察数。比较各格贡献，再看总和有没有越过临界值。"
      reset={() => chooseSet(0)}
      chart={
        <>
          <table className="mendel-table mendel-fit" aria-label="编辑观察数，查看理论期望数和各格的卡方贡献">
            <thead>
              <tr>
                {["类别", "观察 O", "期望 E", "贡献"].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.labels.map((v, i) => (
                <tr key={v}>
                  <th scope="row">{v}</th>
                  <td>
                    <input
                      aria-label={v + "观察数，单位" + unit}
                      inputMode="numeric"
                      value={strings[i]}
                      aria-invalid={Number.isNaN(obs[i])}
                      onChange={(e) => {
                        const value = e.target.value;
                        setStrings(strings.map((s, j) => (j === i ? value : s)));
                      }}
                    />
                  </td>
                  <td style={{ color: result && result.expected[i] < 5 ? amber : ink }}>
                    {result ? fitText(result.expected[i]) : "—"}
                  </td>
                  <td>
                    <b style={{ color: term[i] === largest && largest > 0 ? violet : ink }}>
                      {result ? fitText(term[i]) : "—"}
                    </b>
                    <div className="mendel-track" aria-hidden="true">
                      <i
                        style={{ width: (largest ? (100 * term[i]) / largest : 0) + "%", background: violet }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {result?.reliable && (
            <Scene
              h={92}
              label={
                "χ² 为 " +
                fitText(stat) +
                "，在显著性水平 0.05 下临界值为 " +
                fmt(critical, 3) +
                "，" +
                decision
              }
            >
              <rect x="18" y="37" width={point(critical) - 18} height="13" fill={pale[1]} />
              <rect x={point(critical)} y="37" width={342 - point(critical)} height="13" fill={pale[2]} />
              <path d={"M" + point(critical) + " 29v29"} stroke={amber} strokeWidth="2.5" />
              <circle cx={point(stat)} cy="43.5" r="7" fill={violet} stroke="white" strokeWidth="1.5" />
              <Text
                x={Math.max(4, Math.min(356, point(stat)))}
                y={14}
                fill={violet}
                strong
                anchor={point(stat) < 95 ? "start" : point(stat) > 260 ? "end" : "middle"}
              >
                χ² {fitText(stat)}
              </Text>
              <Text
                x={Math.max(5, point(critical))}
                y={74}
                size={17}
                fill={amber}
                anchor={point(critical) < 88 ? "start" : "middle"}
              >
                临界值 {fmt(critical, 3)}
              </Text>
              <Text x={345} y={74} size={16} anchor="end" fill={amber}>
                拒绝区
              </Text>
            </Scene>
          )}
          {result ? (
            <div className="mendel-fit-stats">
              <Meters
                items={[
                  ["总数", result.n + " " + unit],
                  ["自由度", result.df],
                  ["χ²", fitText(stat), violet],
                  [
                    "右尾 P",
                    result.p == null ? "暂不报" : fmtP(result.p),
                    result.p != null && result.p < 0.05 ? amber : green,
                  ],
                ]}
              />
            </div>
          ) : null}
          <Readout>
            {!result ? (
              invalid ? (
                "每格需填 0 至 9999 的整数。"
              ) : (
                "总数为零，无法定义各格贡献。"
              )
            ) : !result.reliable ? (
              <>
                最小期望数为 {fmt(Math.min(...result.expected), 4)}，小于 5。这里保留 χ² 分解，暂停用渐近 P
                值下结论。
              </>
            ) : (
              <>
                <b>{decision}</b>（α = 0.05）。
                {largest > 0
                  ? data.labels.filter((_, i) => term[i] === largest).join("、") + "的贡献最大。"
                  : "各格观察数都等于期望数。"}
              </>
            )}
          </Readout>
        </>
      }
      controls={
        <>
          <Select
            label="预先给定的比例"
            values={seq(datasets.length)}
            names={datasets.map((d) => d.name)}
            value={index}
            set={chooseSet}
          />
          {data.weights.length === 2 ? (
            <Seg
              label="两分类算法"
              showLabel
              values={["未校正", "连续性校正"]}
              value={method}
              set={setMethod}
            />
          ) : (
            <p>四类的理论概率固定，自由度为 3。这里使用未校正的 Pearson χ²。</p>
          )}
          <p>
            {index === 2 ? "紫、绿指茎色，缺、马指缺刻叶和马铃薯叶。" : ""}观察、期望均以{unit}
            计。横条按最大贡献缩放。表中数值按位数显示，计算前不取整。
          </p>
          <button className="secondary" type="button" onClick={() => chooseSet(index)}>
            恢复这组计数
          </button>
        </>
      }
      footer={
        <>
          每格用
          {method === "连续性校正"
            ? "绝对偏差减 0.5，负值按 0 计，再平方除以期望数"
            : "观察数与期望数之差的平方除以期望数"}
          。
          {data.weights.length === 2 && result && (
            <>
              同一组数据{result.corrected ? "不校正" : "做连续性校正"}时 χ² 为{" "}
              {fitText(fitCounts(obs, data.weights, !result.corrected)!.statistic)}。
            </>
          )}
          假定个体独立、分类互斥且完整。P 值衡量模型成立时出现至少这样大偏差的机会，不能当作模型为真的概率。
        </>
      }
    />
  );
}

function Family() {
  const preset = usePreset();
  const [parents, setParents] = useState("Aa × Aa");
  const [n, setN] = useState(1);
  const [event, setEvent] = useState(preset === 2 ? "另有 1 名" : "没有");
  const both = parents === "Aa × Aa",
    affected = event === "另有 1 名";
  const f = familyEvidence(both, n, affected);
  const total = n + Number(affected) + 1;
  const x = (i: number) => 207 + 36 * (i - (total - 1) / 2);
  const person = (cx: number, cy: number, female: boolean, dark = false) =>
    female ? (
      <circle cx={cx} cy={cy} r="16" fill={dark ? ink : "white"} stroke={ink} strokeWidth="2.4" />
    ) : (
      <rect
        x={cx - 16}
        y={cy - 16}
        width="32"
        height="32"
        fill={dark ? ink : "white"}
        stroke={ink}
        strokeWidth="2.4"
      />
    );
  return (
    <Panel
      title="新记录会改变携带概率吗"
      caption="沿三代系谱追踪未表现的女儿。增加她已有的子女记录，再估计下一名子代的概率。"
      reset={() => {
        setParents("Aa × Aa");
        setN(1);
        setEvent("没有");
      }}
      chart={
        <>
          <Scene
            h={259}
            label={
              "常隐虚构系谱。第一代 " +
              parents +
              "，女儿未表现，配偶为 Aa。已有 " +
              n +
              " 名未表现子代和 " +
              Number(affected) +
              " 名表现子代。下一名为 aa 的概率 " +
              pct(f.next)
            }
          >
            <g fill="none" stroke={gray} strokeWidth="2">
              <path d="M74 34H184M129 34V115H285M207 115V173" />
              <path d={"M" + x(0) + " 173H" + x(total - 1)} />
              {seq(total).map((i) => (
                <path key={i} d={"M" + x(i) + " 173v29"} />
              ))}
            </g>
            <Text x={15} y={34} fill={gray}>
              Ⅰ
            </Text>
            <Text x={15} y={115} fill={gray}>
              Ⅱ
            </Text>
            <Text x={15} y={205} fill={gray}>
              Ⅲ
            </Text>
            {person(74, 34, false, !both)}
            {person(184, 34, true)}
            <Text x={74} y={67}>
              {both ? "Aa" : "aa"}
            </Text>
            <Text x={184} y={67}>
              Aa
            </Text>
            <circle cx="129" cy="115" r="22" fill={pale[0]} stroke={violet} strokeWidth="2" />
            {person(129, 115, true)}
            {person(285, 115, false)}
            <Text x={121} y={151} fill={violet} strong>
              未表现的女儿
            </Text>
            <Text x={285} y={149}>
              配偶 Aa
            </Text>
            {seq(total).map((i) => {
              const next = i === total - 1;
              return (
                <g key={i} transform={"translate(" + x(i) + " 204)"}>
                  <path
                    d="M0 -15L15 0L0 15L-15 0Z"
                    stroke={next ? violet : ink}
                    strokeDasharray={next ? "4 2" : undefined}
                    strokeWidth="2"
                    fill={next ? pale[0] : i < n ? "white" : ink}
                  />
                  {next && (
                    <Text x={0} y={0} size={16} fill={violet} strong>
                      ?
                    </Text>
                  )}
                </g>
              );
            })}
            <Text x={Math.min(x(total - 1), 319)} y={240} fill={violet} size={17}>
              下一名
            </Text>
          </Scene>
          <p>方形为男性，圆形为女性，菱形不指定性别。实心为 aa，空心为未表现，紫圈标出推断对象。</p>
          <Meters
            items={[
              ["只知她未表现", both ? "2/3" : "1"],
              ["更新后为 Aa", pct(f.posterior), violet],
              ["下一名为 aa", pct(f.next), green],
            ]}
          />
          <Readout>
            {both && !affected && (
              <>
                按子女记录加权后，AA 与 Aa 的相对权重为 <b>1 ∶ {fmt(2 * f.likelihood, 6)}</b>。<br />
              </>
            )}
            下一名为 aa 的概率为{" "}
            <b>
              {pct(f.posterior)} × 1/4 ≈ {pct(f.next)}
            </b>
            。
          </Readout>
        </>
      }
      controls={
        <>
          <Seg label="第一代父母" showLabel values={["Aa × Aa", "aa × Aa"]} value={parents} set={setParents} />
          <Range label="未表现子女" min={0} max={5} value={n} set={setN} unit="名" />
          <Seg label="表现该性状的子女" showLabel values={["没有", "另有 1 名"]} value={event} set={setEvent} />
          <p>第二代女儿未表现，配偶确定为 Aa。两项记录相加是已有子女数。</p>
        </>
      }
      footer={
        <>
          {!both ? (
            "她的父亲是 aa，必传 a。她未表现，只能是 Aa，已有子女的记录不会再改变这一点。"
          ) : affected ? (
            "已有一名 aa 子代就能排除她是 AA。她必为 Aa，下一次传递仍独立。"
          ) : n === 0 ? (
            "她未表现，排除 aa 后余下 1 份 AA 和 2 份 Aa。还没有子代记录，携带概率保持 2/3。"
          ) : (
            <>
              她若为 AA，子代都未表现的概率为 1。若为 Aa，这个概率为 (3/4) 的 {n} 次方。用它们分别乘原来的 1
              份和 2 份，再将 Aa 的权重除以两者之和。
            </>
          )}{" "}
          采用虚构的常染色体隐性、完全外显模型，双方都是 Aa 时每次有 1/4 机会得到
          aa。假定无新突变且给定亲本后各次传递独立。
        </>
      }
    />
  );
}

function Sampling() {
  const preset = usePreset();
  const [n, setN] = useState(250);
  const [rate, setRate] = useState(preset === 1 ? 100 : 60);
  const [batch, setBatch] = useState(0);
  const sim = registration(n, rate / 100, batch);
  const limit = Math.max(0.4, Math.ceil(10 * Math.max(...sim.points.map((b) => b.original))) / 10);
  const x = (i: number) => 50 + ((i - 10) * 288) / (n - 10);
  const y = (p: number) => 193 - (170 * p) / limit;
  return (
    <Panel
      title="扩大样本能补回漏记吗"
      caption="只改登记率，同一批个体不会改变。再扩大样本，比较两条累计比例曲线。"
      reset={() => {
        setN(250);
        setRate(60);
        setBatch(0);
      }}
      chart={
        <>
          <Legend
            items={[
              ["原始样本", blue],
              ["登记样本", violet],
              ["登记理论值", amber],
            ]}
          />
          <Scene
            h={245}
            label={
              "隐性比例随累计样本量的变化。原始 " +
              pct(sim.totalRecessive / n) +
              "，登记 " +
              (sim.observed === null ? "无记录" : pct(sim.observed)) +
              "，登记理论值 " +
              pct(sim.expected)
            }
          >
            {[0, 0.5, 1].map((s) => (
              <g key={s}>
                <path d={"M50 " + y(s * limit) + "H340"} stroke={grid} />
                <Text x={43} y={y(s * limit)} anchor="end" size={16} fill={gray}>
                  {percent(s * limit)}
                </Text>
              </g>
            ))}
            {(["original", "observed"] as const).map((key, i) => (
              <polyline
                key={key}
                points={sim.points.map((t) => x(t.n) + "," + y(t[key])).join(" ")}
                stroke={i ? violet : blue}
                strokeWidth={i ? 2.8 : 2.2}
                fill="none"
                strokeLinejoin="round"
              />
            ))}
            <path d={"M50 " + y(sim.expected) + "H340"} stroke={amber} strokeWidth="2" strokeDasharray="6 4" />
            <Text x={50} y={216} size={17}>
              10
            </Text>
            <Text x={338} y={216} size={17}>
              {n}
            </Text>
            <Text x={194} y={228} size={17} fill={gray}>
              累计观察数（个）
            </Text>
          </Scene>
          <Meters
            items={[
              ["原始隐性", sim.totalRecessive + "/" + n, blue],
              ["登记隐性", sim.recordedRecessive + "/" + sim.recorded, violet],
              ["登记理论值", pct(sim.expected), amber],
            ]}
          />
          <Readout>
            第 {batch + 1} 批漏记 <b>{sim.totalRecessive - sim.recordedRecessive}</b> 个隐性个体。
            {!sim.recorded ? (
              "没有可用的登记记录。"
            ) : (
              <>
                原始隐性占 {pct(sim.totalRecessive / n)}，登记后占 <b>{pct(sim.observed!)}</b>。
              </>
            )}
          </Readout>
        </>
      }
      controls={
        <>
          <Range label="样本量" min={25} max={1000} step={25} value={n} set={setN} unit="个" />
          <Range label="隐性登记率" min={0} max={100} step={5} value={rate} set={setRate} unit="%" />
          <button type="button" className="secondary" onClick={() => setBatch(batch + 1)}>
            换一批模拟样本
          </button>
          <p>Aa × Aa，显性全部登记。曲线从第 10 个个体开始，每隔 5 个显示一次。</p>
        </>
      }
      footer={
        <>
          假设完全显性、正常分离和随机受精。受精时显性与隐性预期为 3∶1，登记后变成 3∶{fmt(rate / 100)}。
          {rate === 100
            ? "所有个体都登记，两条曲线重合，隐性比例围绕 25% 波动。"
            : rate === 0
              ? "没有隐性个体进入记录，增加样本量也看不到隐性。"
              : "扩大样本通常能减小随机波动，登记曲线却会趋向 " + pct(sim.expected) + "，而非原来的 25%。"}
        </>
      }
    />
  );
}

const expressionModels = ["完全显性", "不完全显性", "镶嵌显性", "分子共显性"] as const;
const hybrids = ["VW", "VV", "WW"] as const;
const traits = [
  ["紫色", "紫色", "白色"],
  ["紫色", "浅紫", "白色"],
  ["紫色", "紫边白心", "白色"],
  ["V 产物", "两种产物", "W 产物"],
];
function Rosette({ cx, kind, index }: { cx: number; kind: number; index: number }) {
  // Same silhouette on all three flowers: only the spatial distribution of pigment varies.
  const petal = index === 2 ? "#fff" : index === 1 && kind === 1 ? "#b7ace3" : violet;
  const edge = index === 2 ? gray : violet;
  return (
    <g transform={"translate(" + cx + " 106)"}>
      {kind !== 3 ? (
        <>
          {seq(6).map((i) => (
            <g key={i} transform={"rotate(" + 60 * i + ")"}>
              <path
                d="M0 0C-6 -1 -22 -24 -17 -36Q-12 -50 0 -43Q12 -50 17 -36C22 -24 6 -1 0 0Z"
                fill={petal}
                stroke={edge}
                strokeWidth="1.4"
              />
              {index === 1 && kind === 2 && (
                <path d="M0 1Q-14 -14 -11 -27Q-8 -35 0 -30Q8 -35 11 -27Q14 -14 0 1Z" fill="white" />
              )}
              <path
                d="M0 -11V-29"
                stroke={index === 0 || (kind === 0 && index === 1) ? "#fff" : edge}
                strokeOpacity=".34"
                strokeWidth="1.5"
              />
            </g>
          ))}
          <circle r="10" fill="#f5cd72" stroke={amber} strokeWidth="1.5" />
          {seq(6).map((i) => (
            <circle key={i} cy="-6" r="1.5" fill={amber} transform={"rotate(" + i * 60 + ")"} />
          ))}
        </>
      ) : (
        <>
          <circle r="47" fill={wash} stroke={grid} strokeWidth="2" />
          {seq(8).map((i) => (
            <g key={i} transform={"rotate(" + i * 45 + ") translate(0 -31) rotate(" + -i * 45 + ")"}>
              {index === 0 || (index === 1 && i % 2 === 0) ? (
                <circle r="7" fill={violet} />
              ) : (
                <path d="M0 -9L8 7H-8Z" fill={green} />
              )}
            </g>
          ))}
        </>
      )}
    </g>
  );
}

function ExpressionDemo() {
  const preset = usePreset();
  const [model, setModel] = useState(preset === 1 ? 0 : 1);
  const [parent, setParent] = useState<(typeof hybrids)[number]>("VW");
  const names = traits[model],
    genes = ["VV", "VW", "WW"];
  const frequencies = counts(
    cross("VW", parent).map((s) => s.g),
    genes,
  );
  const groups = [...new Set(names)]
    .map((name) => ({ name, weight: sum(frequencies.filter((_, i) => names[i] === name)) }))
    .filter((g) => g.weight);
  return (
    <Panel
      title="同一个 VW，怎么看"
      caption="让同一组基因型按不同规则显现。再换一个亲本，比较外观合并前后的比例。"
      reset={() => {
        setModel(1);
        setParent("VW");
      }}
      chart={
        <>
          <Scene
            h={242}
            label={genes.map((g, i) => g + " 为" + names[i] + "，占 " + frequencies[i] + "/4").join("。")}
          >
            {genes.map((g, i) => {
              const x = 61 + 119 * i;
              return (
                <g key={g}>
                  {i === 1 && <rect x={x - 56} y={3} width="112" height="234" fill={pale[0]} rx={14} />}
                  <Text x={x} y={26} fill={i === 1 ? violet : ink} size={21} strong>
                    {g}
                  </Text>
                  <Rosette cx={x} kind={model} index={i} />
                  <Text x={x} y={174} strong>
                    {names[i]}
                  </Text>
                  <Text x={x} y={207} fill={gray}>
                    {frequencies[i]}/4
                  </Text>
                  <rect x={x - 40} y="222" width="80" height="5" fill={grid} rx="2" />
                  <rect x={x - 40} y="222" width={frequencies[i] * 20} height="5" fill={violet} rx="2" />
                </g>
              );
            })}
          </Scene>
          {model === 3 && <p>每个圆框代表同一细胞。紫圆为 V 产物，绿三角为 W 产物，图标只表示种类。</p>}
          <Readout>
            按表型合并　
            {groups.map(({ name, weight }) => (
              <b className="mendel-count" key={name}>
                {name} {weight}/4
              </b>
            ))}
          </Readout>
        </>
      }
      controls={
        <>
          <Select
            label="假想的表现规则"
            values={seq(4)}
            names={[...expressionModels]}
            value={model}
            set={setModel}
          />
          <Seg label="另一亲本（第一方为 VW）" showLabel values={hybrids} value={parent} set={setParent} />
          <p>图中三列是基因型图例。0/4 表示本次组合不会产生该型。</p>
        </>
      }
      footer={
        <>
          {
            [
              "一份 V 已足以呈紫色，VV 与 VW 归为同一类。",
              "VW 的颜色均匀地介于两种纯合子之间，按深浅能分出杂合子。",
              "VW 在一朵花上有紫边与白心，不能仅凭分区推断细胞有不同基因型。",
              "VW 的同一细胞可辨认两种产物。两种标志同时出现，和整朵花均匀变浅代表不同的观察结果。",
            ][model]
          }{" "}
          固定亲本时，改变表现规则不会改变配子分离。假定随机受精且各型等存活。
        </>
      }
    />
  );
}

const bloodTypes = ["A", "B", "AB", "O"];
const rhOptions = ["不限 D 抗原", ...rhPairs.map((pair) => pair.join(" × "))];
function Antigens({ type }: { type: string }) {
  const a = type.includes("A"),
    b = type.includes("B");
  return (
    <svg
      width="52"
      height="42"
      viewBox="0 0 64 52"
      role="img"
      aria-label={type === "O" ? "有 H 前体，无 A、B 抗原" : "显示 " + type.split("").join("、") + " 抗原"}
    >
      <ellipse cx="32" cy="29" rx="24" ry="18" fill={pale[2]} stroke={amber} strokeWidth="1.8" />
      <ellipse
        cx="32"
        cy="29"
        rx="14"
        ry="8"
        fill="white"
        stroke={amber}
        strokeOpacity=".4"
        strokeWidth="1.5"
      />
      {seq(6).map((i) => {
        const angle = ((i - 1) * Math.PI) / 3,
          x = 32 + 24 * Math.sin(angle),
          y = 29 - 17 * Math.cos(angle);
        return (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            {a && (!b || i % 2 === 0) ? (
              <path d="M0 -7L6 4H-6Z" fill={violet} />
            ) : b ? (
              <circle r="5.2" fill={green} />
            ) : (
              <path d="M-4 0H4" stroke={gray} strokeWidth="2.6" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
function Blood() {
  const preset = usePreset();
  const [mother, setMother] = useState<BloodGene>("Ai");
  const [father, setFather] = useState<BloodGene>(preset === 2 ? "BB" : "Bi");
  const [target, setTarget] = useState(preset ? "O" : "AB");
  const [rh, setRh] = useState(0);
  const { cells, outcomes } = bloodCross(mother, father);
  const matches = outcomes[bloodTypes.indexOf(target)];
  const dOdds = rh === 0 ? 4 : negativeD(rhPairs[rh - 1]);
  const selected = [
    ...new Set(
      cells
        .flat()
        .filter((c) => c.type === target)
        .map((c) => bloodName(c.gene)),
    ),
  ];
  const names = bloodGenes.map((g) => bloodName(g) + "（" + bloodType(g) + " 型）");
  return (
    <Panel
      title="血型背后的两份版本"
      caption="改变双亲基因型，追踪某种血型的来源。还可以叠加独立的 D 阴性条件。"
      reset={() => {
        setMother("Ai");
        setFather("Bi");
        setTarget("AB");
        setRh(0);
      }}
      chart={
        <>
          <table
            className="mendel-table mendel-blood"
            aria-label="常见 ABO 系统，四格各占四分之一，浅底为所选血型"
          >
            <thead>
              <tr>
                <th scope="col" className="mendel-axis">
                  母╲父
                </th>
                {father.split("").map((f, i) => (
                  <th key={i} scope="col">
                    {bloodSymbol(f)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cells.map((row, i) => (
                <tr key={i}>
                  <th scope="row">{bloodSymbol(mother[i])}</th>
                  {row.map((cell, j) => (
                    <td key={j} className={cell.type === target ? "mendel-hit" : ""}>
                      <Antigens type={cell.type} />
                      <b>{bloodName(cell.gene)}</b>
                      <span>{cell.type} 型</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>紫三角为 A 抗原，绿圆为 B 抗原。每格 1/4，浅底标出 {target} 型。</p>
          <div className="mendel-four">
            <Meters
              items={bloodTypes.map((s, i) => [s + " 型", pct(outcomes[i] / 4), s === target ? violet : ink])}
            />
          </div>
          <Readout>
            <b>
              {target} 型{rh > 0 ? "且 D 阴性" : ""}　{pct((matches * dOdds) / 16)}
            </b>
            {rh > 0 && (
              <>
                （{matches}/4 × {dOdds}/4）
              </>
            )}
            。{matches ? target + " 型来自 " + selected.join(" 或 ") + "。" : "没有一格能形成该 ABO 血型。"}
          </Readout>
        </>
      }
      controls={
        <>
          <Select label="母方 ABO" values={bloodGenes} value={mother} set={setMother} names={names} />
          <Select label="父方 ABO" values={bloodGenes} value={father} set={setFather} names={names} />
          <Seg label="追踪子代血型" showLabel values={bloodTypes} value={target} set={setTarget} />
          <Select
            label="若另求 D 阴性，选择双亲"
            values={seq(rhOptions.length)}
            names={rhOptions}
            value={rh}
            set={setRh}
          />
        </>
      }
      footer={
        <>
          {rh > 0
            ? "在 D_ 阳性、dd 阴性的简化模型中，所选双亲生出 dd 的概率为 " +
              pct(dOdds / 4) +
              "。假设两系统独立，故把它乘到 ABO 概率上。"
            : "Iᴬ 和 Iᴮ 共显性，各自对 i 显性。选择同为 A 型的两种基因型比较，看看能否传出 i。"}{" "}
          仅讨论虚构家系，假定 H 前体正常、正常分离且各型等存活。血型概率不代表临床结局。
        </>
      }
    />
  );
}

function Flow() {
  const preset = usePreset();
  const [model, setModel] = useState(preset === 1 ? 0 : 1);
  const [experiment, setExperiment] = useState("双杂合相交");
  const test = experiment === "双隐性测交";
  const { labels, rule, weights, totals, denominator } = mergeTraits(model, test);
  const unit = 148 / denominator;
  const start = (a: number[], i: number) =>
    (260 - 148 - 23 * (a.length - 1)) / 2 + sum(a.slice(0, i)) * unit + 23 * i;
  const merged = rule.names.map((name, i) => ({
    name,
    terms: labels.filter((_, j) => rule.slots[j] === i),
    sizes: weights.filter((_, j) => rule.slots[j] === i),
    total: totals[i],
  }));
  const combined = merged.filter((g) => g.terms.length > 1);
  const [a, b] = rule.genes.split("");
  const hybrid = a + a.toLowerCase() + b + b.toLowerCase();
  return (
    <Panel
      title="同一批组合，几种外观"
      caption="沿带子从左向右读。换一种互作规则，看哪些组合流向同一个表型。"
      reset={() => {
        setModel(1);
        setExperiment("双杂合相交");
      }}
      chart={
        <>
          <Scene
            h={288}
            label={merged
              .map((g) => g.terms.join(" 和 ") + " 为" + g.name + "，占 " + g.total + "/" + denominator)
              .join("。")}
          >
            <Text x={4} y={14} fill={gray} size={16} anchor="start">
              组合与份数
            </Text>
            <Text x={355} y={14} fill={gray} size={16} anchor="end">
              表型与份数
            </Text>
            <g transform="translate(0 28)">
              {weights.map((v, i) => {
                const dest = rule.slots[i],
                  h = v * unit,
                  y0 = start(weights, i);
                const y1 =
                  start(totals, dest) +
                  sum(weights.slice(0, i).filter((_, j) => rule.slots[j] === dest)) * unit;
                return (
                  <g key={labels[i]}>
                    <path
                      d={
                        "M83 " +
                        y0 +
                        "C153 " +
                        y0 +
                        " 175 " +
                        y1 +
                        " 245 " +
                        y1 +
                        "v" +
                        h +
                        "C175 " +
                        (y1 + h) +
                        " 153 " +
                        (y0 + h) +
                        " 83 " +
                        (y0 + h) +
                        "Z"
                      }
                      fill={colors[dest]}
                      fillOpacity=".34"
                      stroke="white"
                      strokeWidth="1"
                    />
                    <rect x="77" y={y0} width="7" height={h} fill={colors[dest]} rx="2" />
                    <Text x={3} y={y0 + h / 2} anchor="start" size={17}>
                      {labels[i]}
                    </Text>
                    <Text x={69} y={y0 + h / 2} anchor="end" strong fill={colors[dest]}>
                      {v}
                    </Text>
                  </g>
                );
              })}
              {totals.map((v, i) => {
                const y0 = start(totals, i),
                  y = y0 + (v * unit) / 2;
                return (
                  <g key={rule.names[i]}>
                    <rect x="244" y={y0} width="7" height={v * unit} rx="2" fill={colors[i]} />
                    <Text x={260} y={y} anchor="start" size={17}>
                      {rule.names[i]}
                    </Text>
                    <Text x={356} y={y} anchor="end" strong fill={colors[i]}>
                      {v}
                    </Text>
                  </g>
                );
              })}
            </g>
          </Scene>
          <Readout>
            <b>{totals.join("∶")}</b>　
            {combined.length
              ? combined.map((g) => g.name + "占 " + g.sizes.join("＋") + "＝" + g.total + " 份").join("。") +
                "。"
              : "四格各自成类，不需要相加。"}
          </Readout>
        </>
      }
      controls={
        <>
          <Select
            label="性状和互作规则"
            values={seq(actions.length)}
            names={actions.map((a) => a.name)}
            value={model}
            set={setModel}
          />
          <Seg
            label="改变亲本"
            showLabel
            values={["双杂合相交", "双隐性测交"]}
            value={experiment}
            set={setExperiment}
          />
          <p>
            <b>
              {hybrid} × {test ? labels[3] : hybrid}
            </b>
          </p>
          <p>下划线表示该位置两种版本都可以。带宽表示理论份数，每份占 1/{denominator}。</p>
        </>
      }
      footer={
        <>
          {rule.note}{" "}
          {test
            ? "双隐性亲本只给一种配子，所以四格各占四分之一。"
            : "先按 9、3、3、1 分格，再合并外观相同的格子。"}{" "}
          假定各位点完全显性、独立分配、随机受精且等存活。
        </>
      }
    />
  );
}

const partial: Evidence[] = [2, 1, 0, 0, 1, 0, 2, 0, 0, 0];
const pairExample: Evidence[] = [2, 1, 2, 2, 1, 2, 2, 2, 2, 2];
const contradiction: Evidence[] = [2, 1, 1, 0, 1, 0, 2, 0, 0, 0];
const outcomes = ["待填", "白", "紫"];
const pairLabel = (i: number) => pairs[i].map((n) => lineNames[n]).join("×");
function Complement() {
  const preset = usePreset();
  const [obs, setObs] = useState<Evidence[]>(preset === 2 ? pairExample : partial);
  const [solution, setSolution] = useState(0);
  const update = (next: Evidence[]) => {
    setObs(next);
    setSolution(0);
  };
  const { possible, forced, conflict } = complementGroups(obs);
  const assignment = possible[solution];
  const groups = assignment
    ? seq(Math.max(...assignment) + 1).map((g) => lineNames.filter((_, i) => assignment[i] === g))
    : [];
  const min = possible.length ? Math.max(...possible[0]) + 1 : 0;
  const max = possible.length ? Math.max(...possible[possible.length - 1]) + 1 : 0;
  const remaining = forced.findIndex((v, i) => v === 0 && !obs[i]);
  return (
    <Panel
      title="哪些缺陷可以互补"
      caption="点右上三角的配对格，按待填、白花、紫花循环。左下三角同步推断同群或异群。"
      reset={() => update(partial)}
      chart={
        <>
          <table
            className="mendel-table mendel-matrix"
            aria-label="五条白花纯系的互补记录。右上三角录入 F₁ 花色，左下三角为推断。"
          >
            <thead>
              <tr>
                <th scope="col">F₁</th>
                {lineNames.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lineNames.map((name, i) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {lineNames.map((other, j) => {
                    if (i === j)
                      return (
                        <td key={j} className="mendel-diagonal">
                          —
                        </td>
                      );
                    const idx = pairs.findIndex(([a, b]) => a === Math.min(i, j) && b === Math.max(i, j));
                    const clash = conflict.includes(idx),
                      value = obs[idx];
                    const relation =
                      forced[idx] === 1 ? "同" : forced[idx] === 2 ? "异" : possible.length ? "?" : "—";
                    return (
                      <td key={j}>
                        {j > i ? (
                          <button
                            type="button"
                            aria-label={
                              (clash ? "!" : "") +
                              (value ? outcomes[value] + "花" : "? 待填") +
                              "，" +
                              name +
                              "与" +
                              other +
                              (clash ? "，记录冲突" : "") +
                              "。点按切换"
                            }
                            className={
                              clash
                                ? "mendel-conflict"
                                : value === 2
                                  ? "mendel-purple"
                                  : value === 1
                                    ? "mendel-white"
                                    : "mendel-empty"
                            }
                            onClick={() =>
                              update(obs.map((old, k) => (k === idx ? ([1, 2, 0] as const)[old] : old)))
                            }
                          >
                            {clash ? "!" : ""}
                            {value ? outcomes[value] : "?"}
                          </button>
                        ) : (
                          <span style={{ color: forced[idx] ? green : gray }}>{relation}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <Readout>
            {!possible.length ? (
              <>
                <b>没有相容分组。</b> 请复核{" "}
                {conflict.map((k) => pairLabel(k) + " " + outcomes[obs[k]]).join("、")}。这些记录不能同时成立。
              </>
            ) : (
              <>
                <b>{possible.length} 种相容分组</b>，群数
                {min === max ? "为 " + min : "从 " + min + " 到 " + max}。
                {remaining !== -1 ? "可再比较 " + pairLabel(remaining) + "。" : "现有记录已确定各系归属。"}
              </>
            )}
          </Readout>
          {!!possible.length && (
            <div className="mendel-groups" aria-label="当前相容分组" role="list">
              {groups.map((names, i) => (
                <span role="listitem" key={i} style={{ color: colors[i] ?? gray, background: pale[i] ?? wash }}>
                  群 {i + 1}　{names.join("、")}
                </span>
              ))}
            </div>
          )}
        </>
      }
      controls={
        <>
          <p>
            <b>白花</b>表示缺陷仍在，<b style={{ color: violet }}>紫花</b>表示恢复。问号表示缺记录或暂不能判断。
          </p>
          <button type="button" className="secondary" onClick={() => update(pairExample)}>
            查看完整示例
          </button>
          <button type="button" className="secondary" onClick={() => update(contradiction)}>
            查看矛盾示例
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => update(Array<Evidence>(pairs.length).fill(0))}
          >
            清空配对记录
          </button>
          {possible.length > 1 && (
            <Range
              label="查看相容分组"
              min={1}
              max={possible.length}
              value={solution + 1}
              display={solution + 1 + " / " + possible.length}
              set={(v) => setSolution(v - 1)}
            />
          )}
        </>
      }
      footer={
        <>
          {!possible.length
            ? "标出的是一组相互矛盾的记录，无法据此认定其中某一条有误。"
            : possible.length === 1
              ? "所有配对关系都可确定，但群内的变异位置不一定相同。"
              : "下三角只显示所有相容分组都支持的关系。两个纯系各自与第三系互补，并不能证明它们彼此互补。"}{" "}
          假定每条纯系只有一个纯合隐性失功能突变，背景一致、表型稳定，一份正常拷贝足够，排除基因内互补等例外。
        </>
      }
    />
  );
}

function Penetrance() {
  const preset = usePreset();
  const [cutoff, setCutoff] = useState(preset === 2 ? 20 : 10);
  const [shift, setShift] = useState(0);
  const { scores, count, frequency, mean } = spots(cutoff, shift);
  const values = [...new Set(scores)].sort((a, b) => a - b);
  return (
    <Panel
      title="斑点出现了，还是没被计入"
      caption="每个圆代表同一主效基因型的一个个体。先移动判定界线，再看假想的修饰作用。"
      reset={() => {
        setCutoff(10);
        setShift(0);
      }}
      chart={
        <>
          <Scene
            h={244}
            label={
              "48 个个体中，" +
              count +
              " 个达到 " +
              cutoff +
              "% 的界线。各覆盖率计数为 " +
              values.map((v) => v + "% 有 " + scores.filter((s) => s === v).length + " 个").join("，")
            }
          >
            {scores.map((s, i) => {
              const yes = s >= cutoff;
              const x = 26 + (i % 8) * 44,
                y = 22 + 40 * Math.floor(i / 8);
              return (
                <g key={i}>
                  <circle
                    cx={x}
                    cy={y}
                    r="16.5"
                    fill={yes ? pale[1] : "white"}
                    stroke={yes ? green : gray}
                    strokeDasharray={yes ? undefined : "3 3"}
                    strokeWidth={yes ? 2 : 1.3}
                  />
                  {s > 0 && <circle cx={x} cy={y} r={16.5 * Math.sqrt(s / 100)} fill={violet} />}
                </g>
              );
            })}
          </Scene>
          <p>紫斑面积表示覆盖率。绿色实线圈为达到界线的个体，灰色虚线圈为未达标的个体。</p>
          <Meters
            items={[
              ["达到界线", count + "/48"],
              ["样本外显率", pct(frequency), green],
              ["达标者均值", mean === null ? "无达标者" : percent(mean / 100, 2), violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="至少覆盖" min={5} max={30} step={5} value={cutoff} set={setCutoff} unit="%" />
          <Seg
            label="修饰背景"
            showLabel
            values={[-5, 0, 5]}
            names={["减弱", "原样", "增强"]}
            value={shift}
            set={setShift}
          />
          <p>原本有斑的个体，减弱或增强时覆盖率减少或增加 5 个百分点，最低为零。原本无斑者不变。</p>
          <Readout>
            {values.map((v) => (
              <span className="mendel-pair" key={v} style={{ color: v >= cutoff ? green : gray }}>
                {v}%　<b>{scores.filter((s) => s === v).length} 个</b>
              </span>
            ))}
          </Readout>
        </>
      }
      footer={
        <>
          外显率以全部 48 个个体为分母。
          {count
            ? "斑点覆盖率的均值只在 " + count + " 个达标者中计算，描述这一组的表现程度。"
            : "达标者集合为空，无法计算组内平均值。"}{" "}
          单改界线只改变统计分组。切换修饰背景才会改变模拟斑点本身。假定年龄、环境和观察方法相同。
        </>
      }
    />
  );
}

const origins = ["Aa × Aa", "AA × aa", "aa × AA"] as const;
const expressions = ["双份表达", "仅母源", "仅父源"] as const;
function Quantitative() {
  const preset = usePreset();
  const [loci, setLoci] = useState(2);
  const [origin, setOrigin] = useState<Origin>(origins[0]);
  const [expression, setExpression] = useState<Expression>(expressions[0]);
  const [spread, setSpread] = useState(preset === 1 ? 0 : preset === 2 ? 3 : 1);
  const [focus, setFocus] = useState<number | null>(null);
  const { bins, mean, first, doses } = heights(loci, origin, expression, spread);
  const limit = Math.ceil(10 * Math.max(...bins.map((b) => b.base))) / 10;
  const w = 303 / bins.length,
    x = (i: number) => 48 + w * (i + 0.5),
    y = (p: number) => 194 - (165 * p) / limit;
  const lo = bins[0].value,
    hi = bins[bins.length - 1].value;
  const cursor = Math.min(hi, Math.max(lo, focus ?? Math.round(mean)));
  const chosen = bins[cursor - lo];
  const originNote =
    origin === origins[0]
      ? "母方、父方各有一半机会传 A。"
      : origin === origins[1]
        ? "子代的 A 来自母方，a 来自父方。"
        : "子代的 a 来自母方，A 来自父方。";
  return (
    <Panel
      title="增效份数怎样变成株高"
      caption="改变位点数和环境波动。再让 A 位点只表达一方，互换 AA 与 aa 的来源。"
      reset={() => {
        setLoci(2);
        setOrigin(origins[0]);
        setExpression(expressions[0]);
        setSpread(1);
        setFocus(null);
      }}
      chart={
        <>
          <Legend
            items={[
              ["遗传值 · 宽柱", blue],
              ["叠加环境 · 窄柱", violet],
            ]}
          />
          <Scene
            h={247}
            label={
              "株高从 " +
              lo +
              " 至 " +
              hi +
              " 厘米，均值 " +
              fmt(mean) +
              " 厘米。选中 " +
              cursor +
              " 厘米，概率为 " +
              pct(chosen.probability)
            }
          >
            {[0, 0.5, 1].map((f) => (
              <g key={f}>
                <path d={"M48 " + y(limit * f) + "H351"} stroke={grid} />
                <Text x={43} y={y(limit * f)} fill={gray} anchor="end" size={16}>
                  {percent(limit * f)}
                </Text>
              </g>
            ))}
            {bins.map((b, i) => (
              <g key={b.value}>
                {cursor === b.value && (
                  <rect x={x(i) - w * 0.49} y="18" height="178" width={w * 0.98} fill={pale[2]} />
                )}
                <rect
                  x={x(i) - w * 0.42}
                  width={w * 0.84}
                  y={y(b.base)}
                  height={194 - y(b.base)}
                  fill={blue}
                  opacity=".48"
                  rx="1"
                />
                <rect
                  x={x(i) - w * 0.22}
                  width={w * 0.44}
                  y={y(b.probability)}
                  height={194 - y(b.probability)}
                  fill={violet}
                  rx="1"
                />
                {cursor === b.value && <path d={"M" + x(i) + " 22l-6 -9h12Z"} fill={amber} />}
              </g>
            ))}
            {[lo, (lo + hi) / 2, hi].map((v) => (
              <Text key={v} x={x(v - lo)} y={211} fill={gray} size={16}>
                {v}
              </Text>
            ))}
            <Text x={198} y={235} fill={gray} size={17}>
              株高（厘米）
            </Text>
          </Scene>
          <Range label="查看株高" min={lo} max={hi} value={cursor} unit="厘米" set={setFocus} />
          <Readout>
            <b>{cursor} 厘米</b>　遗传值占 {pct(chosen.base)}，叠加环境后占 {pct(chosen.probability)}。总体均值{" "}
            <b>{fmt(mean)} 厘米</b>。
          </Readout>
        </>
      }
      controls={
        <>
          <Range label="独立位点数" min={2} max={6} value={loci} set={setLoci} />
          <Range
            label="环境波动"
            min={0}
            max={3}
            value={spread}
            display={spread ? "±" + spread + " 厘米" : "无"}
            set={setSpread}
          />
          <Select label="首位点（母方 × 父方）" values={origins} value={origin} set={setOrigin} />
          <Seg label="首位点表达来源" showLabel values={expressions} value={expression} set={setExpression} />
          <p>
            其余 {loci - 1} 个位点都为杂合子相交，双份表达。基础株高 40 厘米，每份表达的大写版本增加 2 厘米。
          </p>
        </>
      }
      footer={
        <>
          {originNote} A 位点贡献 0、1、2 份增效的概率依次为 {first.map((p) => pct(p)).join("、")}。
          {spread
            ? "独立的环境效应在 −" + spread + " 至 ＋" + spread + " 厘米间按整数等概率取值，离散等级因而重叠。"
            : "排除环境差异，只有 " + doses.filter((v) => v > 0).length + " 个遗传等级。"}{" "}
          这是说明亲本来源的假想核基因模型，不代表真实植物的印记位点。
        </>
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C02-U02": Reciprocal,
  "C02-U04": Dihybrid,
  "C02-U05": Branches,
  "C02-U06": Fit,
  "C02-U07": Family,
  "C02-U08": Sampling,
  "C03-U01": ExpressionDemo,
  "C03-U02": Blood,
  "C03-U03": Flow,
  "C03-U04": Complement,
  "C03-U05": Penetrance,
  "C03-U06": Quantitative,
};
