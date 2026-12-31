import { usePreset } from "./compare.tsx";
import { useState, type ReactNode } from "react";
import { Panel, Seg, Range, Select, Meters, ink, green, violet, amber, blue, gray, grid } from "./ui.tsx";
import { Figure } from "./figures.tsx";
import { fmt, seq, percent } from "./math.ts";
import {
  baseCounts,
  chromatinSpan,
  densityModels,
  transcriptLengths,
  translationFrame,
  lineageAt,
  framePositions,
  branchFates,
  cloneHistory,
  pathway,
} from "./molecular-math.ts";

const mint = "#e3f5ef",
  lilac = "#efebfc",
  sand = "#fff0dd",
  ice = "#e6effc",
  paper = "#fff";

function Diagram({ label, h, children }: { label: string; h: number; children: ReactNode }) {
  return (
    <Figure label={label} h={h} w={400}>
      <g fontSize={19}>{children}</g>
    </Figure>
  );
}
function Pick({
  label,
  names,
  value,
  set,
}: {
  label: string;
  names: string[];
  value: number;
  set: (v: number) => void;
}) {
  return <Seg label={label} showLabel names={names} values={seq(names.length)} value={value} set={set} />;
}
function Menu({
  label,
  names,
  value,
  set,
}: {
  label: string;
  names: string[];
  value: number;
  set: (v: number) => void;
}) {
  return <Select label={label} names={names} values={seq(names.length)} value={value} set={set} />;
}
function Note({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-atomic="true">
      {children}
    </div>
  );
}
function Tag({
  x,
  y,
  w = 70,
  fill = paper,
  color = ink,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  fill?: string;
  color?: string;
  children: ReactNode;
}) {
  return (
    <g>
      <rect
        x={x - w / 2}
        y={y - 17}
        width={w}
        height={34}
        rx={8}
        fill={fill}
        stroke={color}
        strokeWidth={1.3}
      />
      <text x={x} y={y + 6} fontWeight={600} fill={color}>
        {children}
      </text>
    </g>
  );
}
function Arrow({
  from,
  to,
  y,
  color = gray,
  weight = 3,
}: {
  from: number;
  to: number;
  y: number;
  color?: string;
  weight?: number;
}) {
  const base = to - 10 * Math.sign(to - from);
  return (
    <g>
      <path d={"M" + from + " " + y + "H" + base} stroke={color} strokeWidth={weight} strokeLinecap="round" />
      <path
        d={"M" + base + " " + (y - 6) + "L" + to + " " + y + "L" + base + " " + (y + 6) + "Z"}
        fill={color}
      />
    </g>
  );
}

// 第八章。以两种相互竞争的解释预测同一批记录，不将不同研究的结论混为一谈。
const records = [
  {
    name: "荚膜的来源",
    hypotheses: ["短暂附着", "性状传递"],
    rows: ["当代出现荚膜", "后代仍有荚膜", "后代保留供体型"],
    predicted: [
      ["有", "无", "无"],
      ["有", "有", "有"],
    ],
    seen: ["有", "有", "有"],
    lesson: "跨代保留供体特征支持性状传递，分辨化学成分还需要别的证据。",
  },
  {
    name: "转化活性",
    hypotheses: ["依赖蛋白质", "依赖DNA"],
    rows: ["蛋白质已降解", "RNA已降解", "DNA已降解"],
    predicted: [
      ["无", "有", "有"],
      ["有", "有", "无"],
    ],
    seen: ["有", "有", "无"],
    lesson: "对比各类分子完整性与活性的关系。假定降解具有专一性，观察支持转化依赖完整DNA。",
  },
  {
    name: "T2标记去向",
    hypotheses: ["外壳为主", "核酸为主"],
    rows: ["³²P主要去向", "³⁵S主要去向"],
    predicted: [
      ["胞外", "随细胞"],
      ["随细胞", "胞外"],
    ],
    seen: ["随细胞", "胞外"],
    lesson:
      "这里比较哪一成分主要随细胞。在宿主产生新颗粒的背景下，标记去向支持DNA携带信息，不能推出外壳毫无作用。",
  },
];
function Evidence() {
  const preset = usePreset();
  const [view, setView] = useState(preset ? 2 : 1),
    [idea, setIdea] = useState(preset === 2 ? 1 : 0);
  const r = records[view],
    predicted = r.predicted[idea];
  const matches = predicted.filter((x, i) => x === r.seen[i]).length;
  return (
    <Panel
      title="让解释先作出预测"
      caption="换一种解释，比较同一份历史记录里哪些观察会与预测冲突。"
      reset={() => {
        setView(1);
        setIdea(0);
      }}
      chart={
        <>
          <Diagram
            h={223}
            label={
              r.name +
              "。" +
              r.rows.map((row, i) => row + "预测" + predicted[i] + "，观察" + r.seen[i]).join("。")
            }
          >
            <text x={81} y={26} fill={gray}>
              {["荚膜记录", "转化活性", "信号分布"][view]}
            </text>
            <text x={209} y={26} fill={violet}>
              预测
            </text>
            <text x={333} y={26} fill={green}>
              观察
            </text>
            {r.rows.map((name, i) => {
              const y = 61 + i * 54,
                ok = predicted[i] === r.seen[i];
              return (
                <g key={name}>
                  <text x={81} y={y + 6}>
                    {name}
                  </text>
                  <Tag x={209} y={y} w={82} color={violet} fill={lilac}>
                    {predicted[i]}
                  </Tag>
                  <text x={271} y={y + 7} fill={ok ? green : amber} fontSize={25} fontWeight={650}>
                    {ok ? "=" : "≠"}
                  </text>
                  <Tag x={333} y={y} w={82} color={ok ? green : amber} fill={ok ? mint : sand}>
                    {r.seen[i]}
                  </Tag>
                </g>
              );
            })}
            {r.rows.length === 2 && (
              <text x={200} y={168} fill={gray}>
                ³²P 示踪 DNA，³⁵S 示踪蛋白质
              </text>
            )}
            {r.rows.map((s, i) => (
              <rect
                key={s}
                x={10 + (i * 380) / r.rows.length}
                y={202}
                height={9}
                width={380 / r.rows.length - 4}
                rx={4}
                fill={predicted[i] === r.seen[i] ? green : amber}
              />
            ))}
          </Diagram>
        </>
      }
      controls={
        <>
          <Menu label="历史证据" names={records.map((r) => r.name)} value={view} set={setView} />
          <Pick label="待比较的解释" names={r.hypotheses} value={idea} set={setIdea} />
        </>
      }
      footer={
        <Note>
          <b>
            符合 {matches} / {r.rows.length} 项。
          </b>
          {matches < r.rows.length
            ? "最先出现分歧的是“" + r.rows.find((_, i) => predicted[i] !== r.seen[i]) + "”。"
            : ""}
          {r.lesson}
        </Note>
      }
    />
  );
}

function Particle({ x, y, rna, coat }: { x: number; y: number; rna: number; coat: number }) {
  const rim = coat === 0 ? blue : amber;
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <circle r={54} fill={paper} stroke={grid} strokeWidth={2} />
      {seq(12).map((i) => (
        <g key={i} transform={"rotate(" + 30 * i + ") translate(0 -53)"}>
          {coat === 0 ? (
            <circle r={9} fill={ice} stroke={rim} strokeWidth={2.5} />
          ) : (
            <rect x={-9} y={-9} width={18} height={18} rx={2} fill={sand} stroke={rim} strokeWidth={2.5} />
          )}
        </g>
      ))}
      <path
        d={rna === 0 ? "M-31 12Q-24 -32 -16 0T0 0T16 0T32 -7" : "M-30 9L-20 -12L-10 10L0 -12L10 10L20 -12L30 9"}
        stroke={rna === 0 ? blue : amber}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text y={34} fill={rna === 0 ? blue : amber} fontWeight={600}>
        {rna === 0 ? "甲" : "乙"}
      </text>
    </g>
  );
}

function CoatInheritance() {
  const preset = usePreset();
  const [rna, setRNA] = useState(preset === 2 ? 1 : 0),
    [coat, setCoat] = useState(1);
  const names = ["甲", "乙"],
    shape = ["圆珠", "方珠"];
  return (
    <Panel
      title="亲代外壳和新外壳"
      caption="切换历史记录中的两种来源。比较子代轮廓随哪一个亲代特征变化。"
      reset={() => {
        setRNA(0);
        setCoat(1);
      }}
      chart={
        <>
          <Diagram
            h={232}
            label={"亲代为" + names[rna] + "型RNA和" + names[coat] + "型外壳。子代为" + names[rna] + "型外壳。"}
          >
            <text x={90} y={28}>
              亲代颗粒
            </text>
            <text x={310} y={28}>
              子代新颗粒
            </text>
            <Particle x={90} y={113} rna={rna} coat={coat} />
            <Arrow from={165} to={235} y={113} />
            <Particle x={310} y={113} rna={rna} coat={rna} />
            {[coat, rna].map((v, i) => (
              <text key={i} x={90 + 220 * i} y={211} fill={v === 0 ? blue : amber}>
                {names[v]}型壳 · {shape[v]}
              </text>
            ))}
          </Diagram>
          <p>内侧线条代表RNA，外圈形状代表外壳类型。图形只区分来源。</p>
        </>
      }
      controls={
        <>
          <Pick label="亲代RNA来源" names={names} value={rna} set={setRNA} />
          <Pick label="亲代外壳来源" names={names} value={coat} set={setCoat} />
        </>
      }
      footer={
        <Note>
          <b>{rna === coat ? "两种预测重合。" : "两种预测可以区分。"}</b>
          {rna === coat
            ? "两种成分都来自同一型，无法单凭这一栏判定。"
            : "若随旧壳应为" + names[coat] + "型，实际新壳为" + names[rna] + "型，与RNA来源一致。"}
          这个例子讨论烟草花叶病毒的遗传信息。
        </Note>
      }
    />
  );
}

function Composition() {
  const preset = usePreset();
  const [bp, setBp] = useState(600),
    [gc, setGC] = useState(preset === 1 ? 20 : preset === 2 ? 60 : 40);
  const n = baseCounts(bp, gc);
  return (
    <Panel
      title="把双链拆成两类碱基对"
      caption="改变片段长度或GC含量，比较氢键总数与每一种碱基的比例。"
      reset={() => {
        setBp(600);
        setGC(40);
      }}
      chart={
        <>
          <Diagram h={237} label={"双链共有" + n.at + "个AT对和" + n.gc + "个GC对，氢键共" + n.bonds + "条。"}>
            {["AT", "GC"].map((pair, i) => {
              const y = 37 + 68 * i,
                t = i ? green : violet,
                f = i ? gc : 100 - gc;
              return (
                <g key={pair}>
                  {[0, 1].map((j) => (
                    <Tag key={j} x={29 + j * 83} y={y} w={35} color={t} fill={i ? mint : lilac}>
                      {pair[j]}
                    </Tag>
                  ))}
                  {seq(i + 2).map((j) => (
                    <path
                      key={j}
                      d={"M50 " + (y + 8 * (j - (i + 1) / 2)) + "H91"}
                      strokeWidth={2}
                      stroke={t}
                      strokeDasharray="5 3"
                    />
                  ))}
                  <text x={149} y={y - 4} textAnchor="start" fontWeight={600} fill={t}>
                    {i ? n.gc : n.at} 对
                  </text>
                  <text x={386} y={y - 4} textAnchor="end">
                    {i ? 3 : 2} 条氢键 / 对
                  </text>
                  <rect x={148} y={y + 9} width={238} height={12} rx={6} fill={grid} />
                  <rect x={148} y={y + 9} width={(238 * f) / 100} height={12} rx={6} fill={t} />
                </g>
              );
            })}
            <path d="M8 151H392" stroke={grid} />
            {["A", "T", "G", "C"].map((b, i) => (
              <g key={b}>
                <text x={50 + 100 * i} y={183} fontWeight={600} fill={i < 2 ? violet : green}>
                  {b}
                </text>
                <text x={50 + 100 * i} y={217}>
                  {(i < 2 ? 100 - gc : gc) / 2}%
                </text>
              </g>
            ))}
          </Diagram>
          <Meters
            items={[
              ["核苷酸", n.total + " 个"],
              ["氢键", n.bonds + " 条", violet],
              ["轴长约", fmt(bp * 0.34) + " nm", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="双链长度" value={bp} min={100} max={2000} step={100} unit="bp" set={setBp} />
          <Range label="GC含量" min={0} max={100} step={5} unit="%" value={gc} set={setGC} />
        </>
      }
      footer={
        <Note>
          完整标准配对时，<b>每个GC对比AT对多一条氢键。</b>全段有 {n.gc} 个G和 {n.gc} 个C，比例按 {n.total}{" "}
          个核苷酸计算。轴长按每对约0.34 nm估计，稳定性还受碱基堆积影响。
        </Note>
      }
    />
  );
}

function Hairpin() {
  const preset = usePreset();
  const [pairs, setPairs] = useState(preset === 1 ? 1 : preset === 2 ? 4 : 3),
    [outer, setOuter] = useState(0);
  // 图中自上而下从靠近环的碱基对向外计数。只有右臂最外的预设示意不同。
  const arms = ["GACG", outer ? "CUGU" : "CUGC"];
  const dots = seq(4).map((i) => ({ y: 114 + i * 39, d: 42 + Math.max(0, i + 1 - pairs) * 28 }));
  const loop = [
    [130, 77],
    [145, 35],
    [200, 20],
    [255, 35],
    [270, 77],
  ];
  const path = [...dots.map((p) => [200 - p.d, p.y]).reverse(), ...loop, ...dots.map((p) => [200 + p.d, p.y])];
  return (
    <Panel
      title="一条链折成发夹"
      caption="收拢两臂，按5′到3′追踪整条骨架。再比较最外侧两种配对。"
      reset={() => {
        setPairs(3);
        setOuter(0);
      }}
      chart={
        <>
          <Diagram
            h={288}
            label={
              "一条13个核苷酸的RNA，左下为5′端，右下为3′端，当前配成" +
              pairs +
              "对，" +
              (13 - 2 * pairs) +
              "个位置未成对。"
            }
          >
            <polyline
              points={path.map((p) => p.join(",")).join(" ")}
              fill="none"
              stroke={gray}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {loop.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={16} stroke={amber} strokeWidth={1.5} fill={sand} />
                <text x={x} y={y + 6} fill={amber}>
                  {"UUAAU"[i]}
                </text>
              </g>
            ))}
            <text x={200} y={77} fill={amber}>
              {pairs ? "环区" : "中段"}
            </text>
            {dots.map(({ d, y }, i) => (
              <g key={i}>
                {i < pairs && (
                  <path
                    d={"M" + (220 - d) + " " + y + "H" + (180 + d)}
                    stroke={i === 3 && outer ? amber : green}
                    strokeDasharray={i === 3 && outer ? "3 5" : undefined}
                    strokeWidth={3.5}
                  />
                )}
                {arms.map((arm, k) => (
                  <g key={k}>
                    <circle
                      cx={200 + (k ? d : -d)}
                      cy={y}
                      r={16}
                      fill={i < pairs ? mint : paper}
                      stroke={i < pairs ? green : gray}
                      strokeWidth={1.8}
                    />
                    <text x={200 + (k ? d : -d)} y={y + 6}>
                      {arm[i]}
                    </text>
                  </g>
                ))}
              </g>
            ))}
            <text x={200 - dots[3].d} y={277} fontWeight={650}>
              5′
            </text>
            <text x={200 + dots[3].d} y={277} fontWeight={650}>
              3′
            </text>
          </Diagram>
          <Meters
            items={[
              ["茎内配对", pairs + " 对", green],
              ["未配对位置", 13 - 2 * pairs + " 个", amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="两臂配对数" min={0} max={4} value={pairs} set={setPairs} unit="对" />
          <Pick label="外侧碱基" value={outer} names={["G 与 C", "G 与 U"]} set={setOuter} />
        </>
      }
      footer={
        <Note>
          <b>
            {pairs === 0
              ? "两臂尚未成茎。"
              : pairs === 4 && outer
                ? "外侧虚线表示G与U摆动配对。"
                : "两臂反向，横线表示成对的位置。"}
          </b>
          每形成一对就占用同一条链上的两个位置。这里只比较几种几何示意，不预测折叠顺序或稳定性。
        </Note>
      }
    />
  );
}

function Nucleosomes() {
  const preset = usePreset();
  const [n, setN] = useState(preset === 1 ? 2 : preset === 2 ? 6 : 4),
    [gap, setGap] = useState(45);
  const size = chromatinSpan(n, gap);
  const pitch = 42 + gap * 0.27,
    first = 200 - ((n - 1) * pitch) / 2;
  return (
    <Panel
      title="核心之间有几段连接DNA"
      caption="改变串珠个数和间距。片段从第一颗核心的外缘到最后一颗核心的外缘。"
      reset={() => {
        setN(4);
        setGap(45);
      }}
      chart={
        <>
          <Diagram h={224} label={n + "个核心，" + (n - 1) + "段连接DNA，合计" + size.bp + "个碱基对。"}>
            <text x={200} y={26}>
              {n} 个核心 · {n - 1} 段连接区
            </text>
            {seq(n - 1).map((i) => (
              <path
                key={i}
                d={"M" + (first + i * pitch + 17) + " 85h" + (pitch - 34)}
                stroke={green}
                strokeWidth={5}
              />
            ))}
            {seq(n).map((i) => (
              <g key={i} transform={"translate(" + (first + i * pitch) + " 85)"}>
                <circle r={20} fill={lilac} stroke={violet} strokeWidth={2} />
                {seq(8).map((j) => (
                  <circle key={j} transform={"rotate(" + 45 * j + ")"} cy={-11} r={3.7} fill={violet} />
                ))}
                <path
                  d="M-20 0 Q-17 -19 5 -12 C24 -6 20 16 0 16 S-26 -10 -4 -12 Q15 -14 20 0"
                  fill="none"
                  stroke={blue}
                  strokeWidth={2.5}
                />
                <text y={52} fill={gray}>
                  {i + 1}
                </text>
              </g>
            ))}
            <rect x={10} y={158} width={(380 * size.wrapped) / size.bp} height={16} rx={3} fill={violet} />
            <rect
              x={10 + (380 * size.wrapped) / size.bp}
              y={158}
              width={(380 * size.free) / size.bp}
              height={16}
              rx={3}
              fill={green}
            />
            <text x={11} y={208} textAnchor="start" fill={violet}>
              核心 {size.wrapped} bp
            </text>
            <text x={389} y={208} textAnchor="end" fill={green}>
              连接 {size.free} bp
            </text>
          </Diagram>
          <Meters
            items={[
              ["DNA合计", size.bp + " bp", ink],
              ["核心组蛋白", size.histones + " 个", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="核心数" min={2} max={6} value={n} set={setN} unit="个" />
          <Range label="每段连接DNA" min={20} max={80} value={gap} set={setGap} step={5} unit="bp" />
        </>
      }
      footer={
        <Note>
          每个核心按147 bp计，<b>两端没有多余的连接区。</b>加一颗核心会增加 {147 + gap} bp
          和8个核心组蛋白，H1另计。下方色条按实际碱基对数分配长度。
        </Note>
      }
    />
  );
}

function Telomere() {
  const preset = usePreset();
  const [stage, setStage] = useState(2),
    [active, setActive] = useState(preset === 1 ? 0 : 1);
  const steps = ["末端有引物", "末端引物已移除", "比较富G链末端", "比较互补链末端"];
  const long = stage >= 2 && active === 1,
    filled = long && stage === 3;
  const top = long ? 350 : 284,
    bottom = filled ? 310 : 218;
  const text =
    stage === 0
      ? "下链最右的虚线标出RNA引物所在区段。"
      : stage === 1
        ? "下链5′端留下空缺，外侧没有可延伸的3′端。"
        : !long
          ? "没有额外模板，图中下链的末端空缺保持不变。"
          : filled
            ? "互补链已经补合成一部分，富G链仍有3′突出端。"
            : "端粒酶以自身RNA为模板，延长的是上链3′端。";
  return (
    <Panel
      title="末端缺口与延长方向"
      caption="沿右侧末端逐帧比较。有无额外延伸时，哪一条链的哪一端发生了变化？"
      reset={() => {
        setStage(2);
        setActive(1);
      }}
      chart={
        <>
          <Diagram h={235} label={steps[stage] + "。" + text}>
            <text x={200} y={30}>
              {steps[stage]}
            </text>
            <text x={41} y={68} textAnchor="start" fill={violet}>
              富G链
            </text>
            <path d="M284 48V199" stroke={gray} strokeDasharray="4 5" strokeWidth={1.4} />
            <path d="M41 92H284" stroke={violet} strokeWidth={7} strokeLinecap="round" />
            {long && <path d="M284 92H350" stroke={green} strokeWidth={8} />}
            {seq(18).map((i) => {
              const x = 49 + 15 * i;
              return x < (stage === 0 ? 284 : bottom) ? (
                <path key={i} d={"M" + x + " 100V139"} stroke={grid} strokeWidth={3} />
              ) : null;
            })}
            <path d="M41 147H218" stroke={blue} strokeWidth={7} strokeLinecap="round" />
            {stage === 0 && <path d="M218 147H284" stroke={amber} strokeWidth={7} strokeDasharray="8 4" />}
            {filled && <path d="M218 147H310" stroke={green} strokeWidth={8} />}
            {stage !== 0 && !filled && (
              <path d="M220 145V154H282V145" stroke={amber} strokeWidth={2.3} fill="none" />
            )}
            <text x={17} y={98}>
              5′
            </text>
            <text x={top + 23} y={98}>
              3′
            </text>
            <text x={17} y={153}>
              3′
            </text>
            <text x={stage === 0 ? 307 : bottom + 9} y={stage === 0 ? 153 : 181}>
              5′
            </text>
            <text x={41} y={182} textAnchor="start" fill={blue}>
              互补链
            </text>
            <text x={200} y={222} fill={long ? green : gray}>
              {stage === 0
                ? "右下虚线段为引物"
                : filled
                  ? "下链补合成后仍有突出端"
                  : long
                    ? "绿色为新增长度"
                    : "竖虚线为原富G链末端"}
            </text>
          </Diagram>
          <p>{text}</p>
        </>
      }
      controls={
        <>
          <Range label="观察画面" min={0} max={3} value={stage} set={setStage} display={stage + 1 + " / 4"} />
          <Pick label="模型中的端粒酶" value={active} set={setActive} names={["无活性", "有活性"]} />
        </>
      }
      footer={
        <Note>
          {stage < 2
            ? active
              ? "本帧尚无延伸，第3帧会看到上链加长。"
              : "前两帧相同，关闭活性时后续也没有额外延伸。"
            : ""}
          <b>聚合酶只能延长已有的3′端。</b>图中长度仅作方向示意，忽略其他末端加工及替代性维持途径。
        </Note>
      }
    />
  );
}

// 第九章。所有代次从第0代开始，比较同一批理想化、等长的分子。
function Density() {
  const preset = usePreset();
  const [round, setRound] = useState(preset === 1 ? 1 : 2),
    [unit, setUnit] = useState(0);
  const d = densityModels(round),
    names = ["全保留", "半保留", "分散"];
  const ratio = unit ? d.heavyStrandShare : d.mixed / d.total;
  const why = [
    "起初只有一个全重双链，三种模型的预测还没有差别。",
    "第一代只见中间带。全保留预测两条带，另两种预测暂时相同。",
    "第二代同时出现中间带和轻带。分散模型预测一条偏轻的带，无法解释分成两带。",
  ][Math.min(round, 2)];
  return (
    <Panel
      title="三种模型的密度带"
      caption="从全重双链开始逐代比较。纵向位置表示相对密度，数字表示这一带占本列分子的比例。"
      reset={() => {
        setRound(2);
        setUnit(0);
      }}
      chart={
        <>
          <Diagram
            h={298}
            label={
              "第" +
              round +
              "代。" +
              d.lanes
                .map(
                  (lane, i) =>
                    names[i] +
                    lane
                      .map(
                        (b) => "重材料占" + percent(b.density, 3) + "的带含" + percent(b.fraction, 3) + "分子",
                      )
                      .join("，"),
                )
                .join("。")
            }
          >
            {["轻", "中", "重"].map((n, i) => (
              <g key={n}>
                <text x={19} y={74 + i * 74} fill={gray}>
                  {n}
                </text>
                <path
                  d={"M41 " + (68 + i * 74) + "H391"}
                  stroke={grid}
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                />
              </g>
            ))}
            {d.lanes.map((lane, i) => {
              const x = 99 + 115 * i;
              return (
                <g key={i}>
                  <text x={x} y={25} fill={i === 1 ? green : ink} fontWeight={i === 1 ? 650 : 500}>
                    {names[i]}
                  </text>
                  <rect
                    x={x - 49}
                    y={42}
                    width={98}
                    height={201}
                    rx={14}
                    stroke={i === 1 ? green : grid}
                    fill={i === 1 ? mint : paper}
                    strokeWidth={2}
                  />
                  {lane.map(({ density, fraction }) => {
                    const y = 68 + 148 * density,
                      color = density === 0 ? blue : density === 1 ? amber : density === 0.5 ? green : violet;
                    return (
                      <g key={density}>
                        <rect x={x - 46} y={y - 4} width={92} height={8} rx={2} fill={color} />
                        <text x={x} y={density > 0.8 ? y - 12 : y + 25} fill={color} fontWeight={650}>
                          {percent(fraction, 3)}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {seq(d.total).map((i) => {
              const width = 360 / d.total,
                x = 20 + i * width,
                heavy = round === 0 || i < 2;
              return (
                <g key={i}>
                  {unit === 0 ? (
                    <rect
                      x={x + 1}
                      y={259}
                      width={width - 2}
                      height={31}
                      rx={5}
                      fill={round > 0 && heavy ? mint : paper}
                      stroke={round > 0 && heavy ? green : grid}
                      strokeWidth={1.6}
                    />
                  ) : null}
                  {[0, 1].map((j) => (
                    <path
                      key={j}
                      d={"M" + (x + 4) + " " + (268 + j * 13) + "h" + (width - 8)}
                      strokeWidth={6}
                      stroke={heavy && (j === 0 || round === 0) ? amber : blue}
                      strokeDasharray={heavy && (j === 0 || round === 0) ? undefined : "6 2"}
                    />
                  ))}
                </g>
              );
            })}
          </Diagram>
          <p>
            底行只画半保留模型。实线是旧重链，断续线是轻链。
            {unit === 0 ? "每框表示一个双链分子。" : "逐条数链，每上下两条属于同一个双链。"}
          </p>
          <Meters
            items={[
              [unit ? "重链" : "中间带双链", unit ? "2 条" : d.mixed + " 个", unit ? amber : green],
              ["分母", unit ? 2 * d.total + " 条" : d.total + " 个"],
              ["所占比例", percent(ratio, 3), violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="复制轮数" value={round} min={0} max={4} set={setRound} unit="轮" />
          <Pick label="半保留模型的计数对象" value={unit} set={setUnit} names={["双链分子", "单条链"]} />
        </>
      }
      footer={
        <Note>
          <b>{round > 2 ? "中间带的位置不动，占比继续减半。" : why}</b>
          {round > 2 ? " 两条旧重链分别位于两个双链中。" : ""}假定新材料全轻，旧链不丢失，各分子同步完整复制。
        </Note>
      }
    />
  );
}

function Fork() {
  const preset = usePreset();
  const [left, setLeft] = useState(preset === 2 ? 1 : 0),
    [progress, setProgress] = useState(2);
  const at = 160 + progress * 39,
    project = (x: number) => (left ? 400 - x : x);
  const lead = left ? 1 : 0;
  return (
    <Panel
      title="跟着一只复制叉看方向"
      caption="让复制叉推进或换到复制泡另一端。两条亲代链的左右端标记始终不动。"
      reset={() => {
        setLeft(0);
        setProgress(2);
      }}
      chart={
        <>
          <Diagram
            h={266}
            label={
              (left ? "向左" : "向右") +
              "推进，上模板左3′右5′，下模板左5′右3′。" +
              (left ? "下" : "上") +
              "方对应前导链，新链箭头均指向3′。"
            }
          >
            <text x={200} y={24} fontWeight={600}>
              复制叉向{left ? "左" : "右"}推进
            </text>
            <Arrow from={project(at - 50)} to={project(at + 45)} y={45} color={gray} />
            {seq(Math.floor((354 - at) / 12)).map((i) => (
              <path key={i} d={"M" + project(352 - 12 * i) + " 137V158"} stroke={grid} strokeWidth={3} />
            ))}
            {[0, 1].map((row) => {
              const top = row === 0,
                y = top ? 76 : 219,
                end = top ? 134 : 161,
                ny = top ? 95 : 200;
              const leading = row === lead;
              return (
                <g key={row}>
                  <path
                    d={
                      "M" +
                      project(34) +
                      " " +
                      y +
                      "H" +
                      project(at - 32) +
                      "L" +
                      project(at + 8) +
                      " " +
                      end +
                      "H" +
                      project(366)
                    }
                    stroke={ink}
                    strokeWidth={4}
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <text x={14} y={(left ? end : y) + 6}>
                    {top ? "3′" : "5′"}
                  </text>
                  <text x={386} y={(left ? y : end) + 6}>
                    {top ? "5′" : "3′"}
                  </text>
                  {seq(Math.floor((at - 67) / 12)).map((i) => (
                    <path
                      key={i}
                      d={"M" + project(40 + i * 12) + " " + (y + (top ? 4 : -4)) + "V" + (ny + (top ? -4 : 4))}
                      stroke={grid}
                      strokeWidth={2}
                    />
                  ))}
                  {leading ? (
                    <Arrow from={project(35)} to={project(at - 32)} y={ny} color={green} weight={4} />
                  ) : (
                    seq(progress + 2).map((i) => (
                      <Arrow
                        key={i}
                        from={project(at - 35 - i * 39)}
                        to={project(at - 67 - i * 39)}
                        y={ny}
                        color={violet}
                        weight={4}
                      />
                    ))
                  )}
                  <text
                    x={project((at + 2) / 2)}
                    y={top ? 128 : 180}
                    fontWeight={600}
                    fill={leading ? green : violet}
                  >
                    {leading ? "前导链" : "滞后链"}
                  </text>
                </g>
              );
            })}
            <text x={200} y={256} fill={gray}>
              新链箭头均从 5′ 指向 3′
            </text>
          </Diagram>
        </>
      }
      controls={
        <>
          <Pick label="观察哪只叉" names={["右叉", "左叉"]} value={left} set={setLeft} />
          <Range
            label="展开程度"
            min={0}
            max={4}
            display={progress + 1 + " / 5"}
            value={progress}
            set={setProgress}
          />
        </>
      }
      footer={
        <Note>
          从图{left ? "右向左" : "左向右"}看，<b>{left ? "下" : "上"}方模板从3′通向5′</b>
          ，新链可以顺着叉连续延长。另一侧每次都背向叉合成短片段。箭头只表示方向，片段数和长度为示意。
        </Note>
      }
    />
  );
}

function Processing() {
  const preset = usePreset();
  const [include, setInclude] = useState(preset === 1 ? 0 : 1),
    [stage, setStage] = useState(preset ? 1 : 2);
  const t = transcriptLengths(!!include),
    names = ["甲", "内1", "乙", "内2", "丙"];
  const colors = [blue, gray, violet, gray, green],
    fills = [ice, paper, lilac, paper, mint];
  function track(y: number, ids: number[]) {
    const len = ids.reduce((sum, i) => sum + t.parts[i], 0),
      left = 200 - len / 2;
    return (
      <g>
        <text x={left - 19} y={y + 6}>
          5′
        </text>
        <text x={400 - left + 19} y={y + 6}>
          3′
        </text>
        {ids.map((id, k) => {
          const w = t.parts[id],
            x = left + ids.slice(0, k).reduce((sum, i) => sum + t.parts[i], 0);
          return (
            <g key={id}>
              <rect
                x={x + 1}
                y={y - 18}
                width={w - 2}
                height={36}
                rx={5}
                fill={fills[id]}
                stroke={colors[id]}
                strokeWidth={1.8}
                strokeDasharray={id % 2 ? "4 3" : undefined}
              />
              <text x={x + w / 2} y={y + 6} fill={colors[id]} fontWeight={600}>
                {names[id]}
              </text>
            </g>
          );
        })}
      </g>
    );
  }
  return (
    <Panel
      title="从模板到成熟转录本"
      caption="选择保留哪些外显子，观察同一前体可以产生多长的转录本。框宽按核苷酸数绘制。"
      reset={() => {
        setInclude(1);
        setStage(2);
      }}
      chart={
        <>
          <Diagram
            h={284}
            label={
              "编码链从左5′到右3′，模板从左3′到右5′。初生转录本" +
              t.primary +
              "个核苷酸，" +
              (stage === 0
                ? "尚未剪接。"
                : (include ? "保留甲乙丙" : "保留甲丙") + "，共" + t.mature + "个核苷酸。")
            }
          >
            <text x={16} y={22} fill={violet}>
              5′
            </text>
            <text x={384} y={22} fill={violet}>
              3′
            </text>
            <path d="M35 16H147M253 16H365" stroke={violet} strokeWidth={3} />
            <text x={200} y={22} fill={violet}>
              编码链
            </text>
            <text x={16} y={53}>
              3′
            </text>
            <text x={384} y={53}>
              5′
            </text>
            <path d="M35 47H117" stroke={ink} strokeWidth={3} />
            <text x={200} y={53}>
              模板读取方向
            </text>
            <Arrow from={283} to={365} y={47} color={ink} />
            <text x={200} y={92}>
              初生RNA · {t.primary} nt
            </text>
            {track(124, seq(5))}
            {stage === 0 ? (
              <text x={200} y={207} fill={gray}>
                虚线框为两个内含子
              </text>
            ) : (
              <g>
                {include ? (
                  <>
                    <path
                      d="M109 149 Q139 198 169 149 M214 149 Q244 198 274 149"
                      stroke={amber}
                      strokeWidth={2.5}
                      fill="none"
                    />
                  </>
                ) : (
                  <path d="M109 149 Q191 224 274 149" stroke={amber} strokeWidth={2.5} fill="none" />
                )}
                <text x={200} y={207}>
                  {include ? "保留甲、乙、丙" : "跳过乙，连接甲和丙"}
                </text>
                {track(239, t.retained)}
                {stage === 2 && (
                  <g fill={gray}>
                    <text x={200 - t.mature / 2 - 22} y={276}>
                      帽
                    </text>
                    <text x={200 + t.mature / 2 + 23} y={276}>
                      A尾
                    </text>
                  </g>
                )}
              </g>
            )}
          </Diagram>
          <Meters
            items={[
              ["去除", stage ? t.removed + " nt" : "0 nt", amber],
              ["模板对应部分", (stage ? t.mature : t.primary) + " nt", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Menu
            label="观察对象"
            value={stage}
            set={setStage}
            names={["初生RNA", "剪接后的区段", "含帽和尾的示意"]}
          />
          <Pick label="中间外显子乙" value={include} set={setInclude} names={["跳过", "保留"]} />
        </>
      }
      footer={
        <Note>
          <b>同一模板从3′到5′读取，RNA从5′到3′延长。</b>
          {stage === 0
            ? "两种剪接选择共享同一前体。按当前选择，剪接后会保留" + t.mature + " nt。"
            : "甲、乙、丙各长75、45、90 nt。"}
          计数不含帽和多聚A尾。画面分别突出加工结果，加帽可在转录时发生。
        </Note>
      }
    />
  );
}

// 以下都为固定的短示意，没有输入序列的入口，也不作任意序列分析。
const triplets = [
  { name: "重复 U", letters: "UUUUUUUUUUUU", readings: [["苯丙"], ["苯丙"], ["苯丙"]] },
  {
    name: "重复 UC",
    letters: "UCUCUCUCUCUC",
    readings: [
      ["丝", "亮"],
      ["亮", "丝"],
      ["丝", "亮"],
    ],
  },
  { name: "重复 UUC", letters: "UUCUUCUUCUUC", readings: [["苯丙"], ["丝"], ["亮"]] },
];
function TripletEvidence() {
  const preset = usePreset();
  const [pattern, setPattern] = useState(2),
    [shift, setShift] = useState(preset === 1 ? 0 : 1);
  const sample = triplets[pattern],
    names = sample.readings[shift];
  const count = Math.floor((12 - shift) / 3),
    x = (i: number) => 35 + 30 * i;
  const meanings = seq(count).map((i) => names[i % names.length]);
  const theory = [
    "所有相位都读出UUU。若只见重复的苯丙氨酸，就能把这一组与产物直接对应。",
    "UCU和CUC轮流出现。只见两种残基交替而没有相位资料，仍难确定每一组各指什么。",
    "重复单元恰长三位，起点移动一格后，每一组的含义都可能改变。",
  ][pattern];
  return (
    <Panel
      title="把三联体边界挪一格"
      caption="选择一条虚构的重复片段。把分组起点移到相邻位置，看哪种片段的读法始终相同。"
      reset={() => {
        setPattern(2);
        setShift(1);
      }}
      chart={
        <>
          <Diagram h={224} label={"从第" + (shift + 1) + "位开始，读出" + meanings.join("、") + "。"}>
            <text x={16} y={29} textAnchor="start">
              5′
            </text>
            <Arrow from={53} to={347} y={22} />
            <text x={384} y={29} textAnchor="end">
              3′
            </text>
            {seq(count).map((i) => {
              const cx = x(shift + 1 + 3 * i),
                c = i % 2 === 0 ? violet : green;
              return (
                <g key={i}>
                  <rect
                    x={cx - 43}
                    y={50}
                    width={86}
                    height={48}
                    rx={8}
                    stroke={c}
                    strokeWidth={2}
                    fill={i % 2 === 0 ? lilac : mint}
                  />
                  <path d={"M" + cx + " 103V125"} stroke={c} strokeWidth={2.5} />
                  <Tag x={cx} y={148} color={c} w={74}>
                    {meanings[i]}
                  </Tag>
                </g>
              );
            })}
            {sample.letters.split("").map((b, i) => (
              <text
                key={i}
                x={x(i)}
                y={82}
                fill={i < shift || i >= shift + count * 3 ? gray : ink}
                fontWeight={600}
                fontSize={23}
              >
                {b}
              </text>
            ))}
            <text x={200} y={207} fill={gray}>
              完整三联体 {count} 组 · 末尾余 {12 - shift - count * 3} 位
            </text>
          </Diagram>
          <p>图中简称“苯丙、丝、亮”分别表示苯丙氨酸、丝氨酸和亮氨酸。未入框的字母不计入产物。</p>
        </>
      }
      controls={
        <>
          <Menu label="重复片段" names={triplets.map((s) => s.name)} value={pattern} set={setPattern} />
          <Pick label="从哪一位起分组" names={["第1位", "第2位", "第3位"]} value={shift} set={setShift} />
        </>
      }
      footer={
        <Note>
          <b>{theory}</b>这里预先指定读框，只讨论连续分组，省略真实翻译的起始与终止条件。
        </Note>
      }
    />
  );
}

const translationStages = [
  ["起始定位", "起始tRNA先占P位，AUG决定后续读框。"],
  ["甘氨酸到位", "与GGC相配的tRNA进入A位，两个残基还没有连接。"],
  ["第一个肽键", "肽链转到A位的tRNA上，P位的tRNA已经空载。"],
  ["第一次移位", "核糖体前进三个核苷酸，带二肽的tRNA转到P位，空载tRNA经E位离开。"],
  ["丝氨酸到位", "与UCU相配的tRNA来到A位，原二肽仍在P位。"],
  ["第二个肽键", "三肽现在连着A位的tRNA，最晚加入的丝氨酸位于C端。"],
  ["第二次移位", "肽链随tRNA回到P位，终止密码子UAA进入A位。"],
  ["识别终止", "释放因子识别A位的UAA，这里没有携带第四个氨基酸的tRNA。"],
  ["释放完成", "三肽脱离tRNA，核糖体各组分可再利用。终止信号不增加肽键。"],
];
function Carrier({ x, empty = false }: { x: number; empty?: boolean }) {
  return (
    <g
      fill="none"
      stroke={empty ? gray : blue}
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={"translate(" + x + " 0)"}
    >
      <path d="M0 98V126H-17V142H0V170M-15 170H15" />
      {empty && (
        <text x={19} y={121} stroke="none" fill={gray} fontSize={17}>
          空
        </text>
      )}
    </g>
  );
}
function Translation() {
  const preset = usePreset();
  const [stage, setStage] = useState(preset === 2 ? 3 : 2);
  const { offset, residues, site, incoming, bonds } = translationFrame(stage);
  const [title, reason] = translationStages[stage];
  const released = site === "游离",
    chainX = site === "A" ? 286 : 200;
  const codons = ["AUG", "GGC", "UCU", "UAA"];
  return (
    <Panel
      title="肽链现在连在哪里"
      caption="在成键前后、移位前后逐帧比较。留意三联体与E、P、A三个位置的对应关系。"
      reset={() => setStage(2)}
      chart={
        <>
          <Diagram
            h={279}
            label={
              title +
              "，肽链含" +
              residues +
              "个残基，" +
              (released ? "已释放" : "连接在" + site + "位的tRNA上") +
              "。" +
              reason
            }
          >
            {!released && (
              <>
                <rect
                  x={64}
                  y={135}
                  width={272}
                  height={98}
                  rx={39}
                  fill={ice}
                  stroke={blue}
                  strokeWidth={1.5}
                />
                {[114, 200, 286].map((x, i) => (
                  <g key={i}>
                    <rect x={x - 37} y={146} width={74} height={73} rx={15} fill={paper} />
                    <text
                      x={x}
                      y={253}
                      fill={["E", "P", "A"][i] === site ? violet : gray}
                      fontSize={21}
                      fontWeight={650}
                    >
                      {["E", "P", "A"][i]}
                    </text>
                  </g>
                ))}
                {(stage === 3 || stage === 6) && <Carrier x={114} empty />}
                <Carrier x={200} empty={site === "A"} />
                {site === "A" && <Carrier x={286} />}
                {incoming && incoming !== "释放因子" && (
                  <>
                    <Carrier x={286} />
                    <Tag x={286} y={79} w={40} color={green} fill={mint}>
                      {incoming}
                    </Tag>
                  </>
                )}
                {incoming === "释放因子" && (
                  <>
                    <path d="M286 123V170" stroke={amber} strokeWidth={6} />
                    <Tag x={286} y={108} w={91} color={amber} fill={sand}>
                      释放因子
                    </Tag>
                  </>
                )}
              </>
            )}
            <path d="M34 196H366" stroke={gray} strokeWidth={2} />
            <text x={17} y={203}>
              5′
            </text>
            <text x={383} y={203}>
              3′
            </text>
            {codons.map((c, i) => {
              const x = 200 + (i - offset) * 86;
              return x >= 60 && x <= 340 ? (
                <Tag key={c} x={x} y={196} w={74} color={i === 3 ? amber : ink} fill={i === 3 ? sand : paper}>
                  {c}
                </Tag>
              ) : null;
            })}
            <g transform={"translate(" + chainX + " " + (released ? 53 : 0) + ")"}>
              <path d={"M0 81V" + (81 - 31 * bonds)} stroke={violet} strokeWidth={5} />
              {seq(residues).map((i) => (
                <g key={i}>
                  <circle cy={81 - 31 * (bonds - i)} r={14} fill={lilac} stroke={violet} strokeWidth={1.7} />
                  <text y={87 - 31 * (bonds - i)} fill={violet} fontWeight={650}>
                    {"甲甘丝"[i]}
                  </text>
                </g>
              ))}
              <text x={-31} y={87 - 31 * bonds} fill={violet}>
                N
              </text>
              <text x={32} y={87} fill={violet}>
                C
              </text>
            </g>
            {released && (
              <text x={200} y={254} fill={green}>
                三肽已游离
              </text>
            )}
            <text x={13} y={27} textAnchor="start" fill={gray}>
              第 {stage + 1} 帧
            </text>
          </Diagram>
          <p>甲、甘、丝依次代表甲硫氨酸、甘氨酸、丝氨酸。图中只显示核糖体附近的mRNA，N和C标出肽链两端。</p>
          <Meters
            items={[
              ["肽链位置", released ? "游离" : site + " 位", violet],
              ["链上残基", residues + " 个"],
              ["肽键", bonds + " 个"],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="翻译画面" min={0} max={8} value={stage} set={setStage} display={stage + 1 + " / 9"} />
          <Menu label="跳到某一时刻" names={translationStages.map((s) => s[0])} value={stage} set={setStage} />
        </>
      }
      footer={
        <Note>
          <b>{title}。</b>
          {reason}图中省略亚基内部的过渡状态。
        </Note>
      }
    />
  );
}

function RNARegulation() {
  const preset = usePreset();
  const [mechanism, setMechanism] = useState(preset === 2 ? 1 : 0),
    [blocked, setBlocked] = useState(4);
  const amount = mechanism ? 10 : 10 - blocked,
    proteins = (10 - blocked) * 3;
  return (
    <Panel
      title="同样的产量，不同的调控"
      caption="让相同数目的转录本受到调节。比较RNA数量和多肽产量，分清数量改变与序列传递。"
      reset={() => {
        setMechanism(0);
        setBlocked(4);
      }}
      chart={
        <>
          <Diagram
            h={244}
            label={
              "起初10个转录本，剩余" +
              amount +
              "个。" +
              (10 - blocked) +
              "个可翻译，共形成" +
              proteins +
              "条肽链。"
            }
          >
            <Tag x={55} y={24} w={81} color={blue} fill={ice}>
              DNA
            </Tag>
            <Arrow from={102} to={153} y={24} />
            <Tag x={202} y={24} w={86} color={violet} fill={lilac}>
              mRNA
            </Tag>
            <Arrow from={252} to={303} y={24} />
            <Tag x={350} y={24} w={73} color={green} fill={mint}>
              多肽
            </Tag>
            <text x={200} y={81}>
              10 份原始转录本
            </text>
            {seq(10).map((i) => {
              const x = 29 + 38 * i,
                off = i >= 10 - blocked,
                lost = off && !mechanism;
              return (
                <g key={i}>
                  {lost ? (
                    <path d={"M" + (x - 9) + " 101l18 18m-18 0l18 -18"} stroke={gray} strokeWidth={2.5} />
                  ) : (
                    <path
                      d={"M" + (x - 14) + " 111q7 -14 14 0t14 0"}
                      fill="none"
                      stroke={violet}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                  )}
                  {off ? (
                    <path
                      d={"M" + (x - 10) + " 141h20"}
                      stroke={lost ? gray : amber}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                  ) : (
                    <>
                      <path d={"M" + x + " 126v17"} stroke={gray} strokeWidth={2} />
                      {seq(3).map((j) => (
                        <rect key={j} x={x - 11} y={154 + j * 14} width={22} height={8} rx={4} fill={green} />
                      ))}
                    </>
                  )}
                </g>
              );
            })}
            <text x={200} y={228} fill={gray}>
              {blocked === 0
                ? "每份RNA都产生了三条多肽"
                : mechanism
                  ? "短横线上方的RNA仍在，翻译受抑"
                  : "叉号表示这份RNA已降解"}
            </text>
          </Diagram>
          <Meters
            items={[
              ["剩余RNA", amount + " 份", violet],
              ["参与翻译", 10 - blocked + " 份"],
              ["新生多肽", proteins + " 条", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Pick
            label="小RNA的调节结果"
            value={mechanism}
            set={setMechanism}
            names={["降解靶RNA", "抑制翻译"]}
          />
          <Range label="受调节的转录本" min={0} max={10} value={blocked} set={setBlocked} unit="份" />
        </>
      }
      footer={
        <Note>
          <b>同为 {proteins} 条多肽，</b>两种情形分别保留 {10 - blocked}{" "}
          份和10份RNA。假定每份活跃转录本在观察期产生3条多肽，受抑制时完全停译。小RNA调节数量，不为这些多肽指定氨基酸次序。
        </Note>
      }
    />
  );
}

// 第十章。区分细胞、等位基因拷贝、损伤状态和已固定的变化。
function Mosaic() {
  const preset = usePreset();
  const [generation, setGeneration] = useState(preset === 1 ? 1 : preset === 2 ? 4 : 2),
    [side, setSide] = useState(0);
  const ancestor = side ? 2 ** generation - 1 : 0;
  const d = lineageAt(generation, ancestor);
  function x(row: number, k: number) {
    return 20 + ((k + 0.5) * 360) / 2 ** row;
  }
  function affected(row: number, k: number) {
    return row >= generation && Math.floor(k / 2 ** (row - generation)) === d.start;
  }
  return (
    <Panel
      title="一次变化留下多大斑块"
      caption="在等分的细胞谱系树上改变变化出现的时刻和分支。双圈是最早出现变异的细胞。"
      reset={() => {
        setGeneration(2);
        setSide(0);
      }}
      chart={
        <>
          <Diagram
            h={253}
            label={"第" + generation + "次分裂后一个细胞带变异，末代16个细胞中" + d.affected + "个携带变异。"}
          >
            {seq(5).map((row) => (
              <g key={row}>
                {seq(2 ** row).map((k) => {
                  const px = x(row, k),
                    y = 21 + row * 48,
                    hit = affected(row, k);
                  return (
                    <g key={k}>
                      {row > 0 && (
                        <path
                          d={
                            "M" +
                            x(row - 1, Math.floor(k / 2)) +
                            " " +
                            (y - 38) +
                            "V" +
                            (y - 24) +
                            "H" +
                            px +
                            "V" +
                            (y - 8)
                          }
                          stroke={hit ? violet : gray}
                          strokeWidth={hit ? 3 : 1.5}
                          fill="none"
                          strokeLinejoin="round"
                        />
                      )}
                      <circle
                        cx={px}
                        cy={y}
                        r={9}
                        fill={hit ? lilac : paper}
                        stroke={hit ? violet : gray}
                        strokeWidth={2}
                      />
                      {hit && <circle cx={px} cy={y} r={4} fill={violet} />}
                      {row === generation && k === ancestor && (
                        <circle cx={px} cy={y} r={13} fill="none" stroke={amber} strokeWidth={2} />
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
            <text x={200} y={247} fill={violet}>
              带点的细胞 {d.affected} / 16
            </text>
          </Diagram>
          <Meters
            items={[
              ["携带细胞占比", percent(d.share, 3), violet],
              ["变异拷贝占比", percent(d.copies, 3), blue],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range
            label="首次出现"
            min={1}
            max={4}
            value={generation}
            set={setGeneration}
            display={"分裂 " + generation + " 次后"}
          />
          <Pick label="变异所在分支" names={["最左", "最右"]} value={side} set={setSide} />
        </>
      }
      footer={
        <Note>
          假定每个细胞都等分且均为二倍体，携带者只有一份变异。
          <b>
            共 {d.affected} 个携带细胞，变异拷贝也是 {d.affected} 份，但拷贝的分母是32。
          </b>
          这是组织示意，不能直接推断配子比例。
        </Note>
      }
    />
  );
}

function PositionRow({ y, values, pitch }: { y: number; values: number[]; pitch: number }) {
  return (
    <g>
      {seq(Math.ceil(values.length / 3)).map((i) => {
        const chunk = values.slice(i * 3, i * 3 + 3);
        const ok = chunk.length === 3 && chunk.every((n, j) => n > 0 && (n - 1) % 3 === j);
        const extra = chunk.every((n) => !n),
          c = ok ? green : extra ? violet : amber;
        return (
          <g key={i} transform={"translate(" + (9 + i * pitch * 3) + " " + y + ")"}>
            <rect
              width={chunk.length * pitch - 3}
              height={39}
              rx={7}
              stroke={c}
              strokeWidth={1.8}
              fill={ok ? mint : extra ? lilac : sand}
              strokeDasharray={chunk.length === 3 ? undefined : "4 3"}
            />
            {chunk.map((n, j) => (
              <text
                key={j}
                x={(j + 0.5) * (pitch - 3 / chunk.length) + (1 - j) * 1.2}
                y={26}
                fontSize={18}
                fill={n ? ink : violet}
                fontWeight={n ? 500 : 700}
              >
                {n || "+"}
              </text>
            ))}
            <text x={(chunk.length * pitch - 3) / 2} y={64} fontSize={17} fill={c}>
              {ok ? "原组" : extra ? "新增" : chunk.length < 3 ? "余" : "重排"}
            </text>
          </g>
        );
      })}
    </g>
  );
}
function FrameChange() {
  const preset = usePreset();
  const [kind, setKind] = useState(preset === 2 ? 2 : 1);
  const d = framePositions(kind),
    pitch = 382 / d.positions.length;
  const notes = [
    "参考片段共有四个完整三联体。",
    "第3位后多一个位置，后续每一组都错位。末尾的单个位置在本图内无法组成完整一组。",
    "第3位后多出完整一组。下游边界仍对齐，但多了一个密码子。",
    "第3位后多一位，原第8位缺失。原第10至12位恢复原组，夹在中间的分组已经改变。",
  ];
  return (
    <Panel
      title="给原位置重新分组"
      caption="每个数字代表原来的一个位置，加号代表额外位置。比较上下两行，沿固定读框每三位分组。"
      reset={() => setKind(1)}
      chart={
        <>
          <Diagram h={240} label={"原来12位。" + notes[kind]}>
            <text x={10} y={25} textAnchor="start" fontWeight={600}>
              原片段
            </text>
            <PositionRow y={39} values={d.original} pitch={pitch} />
            <path d="M10 123H390" stroke={grid} />
            <text x={10} y={153} textAnchor="start" fontWeight={600}>
              对照片段
            </text>
            <text x={390} y={153} textAnchor="end" fill={d.aligned ? green : amber}>
              {d.aligned ? "下游对齐" : "下游错位"}
            </text>
            <PositionRow y={166} values={d.positions} pitch={pitch} />
          </Diagram>
          <Meters
            items={[
              ["净变化", (d.delta > 0 ? "+" : "") + d.delta + " 位"],
              ["完整三联体", d.groups.filter((g) => g.length === 3).length + " 组", violet],
              ["末尾余下", (d.positions.length % 3) + " 位"],
            ]}
          />
        </>
      }
      controls={
        <Menu
          label="比较的片段"
          value={kind}
          set={setKind}
          names={["原片段", "多出一位", "多出三位", "一增一减"]}
        />
      }
      footer={
        <Note>
          <b>{notes[kind]}</b>只讨论连续编码区的分组边界，忽略提前终止。对齐不能保证原有蛋白质功能。
        </Note>
      }
    />
  );
}

function DamageTree() {
  const preset = usePreset();
  const [repair, setRepair] = useState(preset === 2 ? 1 : 0),
    [round, setRound] = useState(2);
  const rows = branchFates(!!repair),
    now = rows[round];
  const damage = now.filter((p) => p.includes("U")).length,
    change = now.filter((p) => p === "T·A").length;
  const x = (r: number, i: number) => 200 + ((i - (2 ** r - 1) / 2) * 384) / 2 ** r;
  return (
    <Panel
      title="受损的一条链去了哪里"
      caption="从C脱氨形成的U与G出发。切换复制前的状态，跟踪两轮复制后每一个分子的配对。"
      reset={() => {
        setRepair(0);
        setRound(2);
      }}
      chart={
        <>
          <Diagram
            h={269}
            label={
              "复制" +
              round +
              "轮后各分子为" +
              now.join("、") +
              "，有" +
              damage +
              "个含U，" +
              change +
              "个形成新配对。"
            }
          >
            <text x={200} y={24}>
              初始 C·G → 损伤 U·G
            </text>
            {seq(round + 1).map((r) => (
              <g key={r}>
                {rows[r].map((pair, i) => {
                  const cx = x(r, i),
                    y = 66 + 76 * r,
                    bad = pair.includes("U"),
                    stable = pair === "T·A";
                  return (
                    <g key={i}>
                      {r > 0 && (
                        <path
                          d={
                            "M" +
                            x(r - 1, Math.floor(i / 2)) +
                            " " +
                            (y - 59) +
                            "V" +
                            (y - 38) +
                            "H" +
                            cx +
                            "V" +
                            (y - 17)
                          }
                          stroke={gray}
                          strokeWidth={2}
                          fill="none"
                        />
                      )}
                      <Tag
                        x={cx}
                        y={y}
                        w={73}
                        fill={bad ? sand : stable ? lilac : mint}
                        color={bad ? amber : stable ? violet : green}
                      >
                        {pair}
                      </Tag>
                      {r === round && (
                        <text x={cx} y={y + 43} fill={bad ? amber : stable ? violet : green}>
                          {bad ? "含U" : stable ? "替换" : "原配对"}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
            {round < 2 && (
              <text x={200} y={253} fill={gray}>
                继续到下一轮，逐支比较
              </text>
            )}
          </Diagram>
          <Meters
            items={[
              ["含U", damage + " 个", amber],
              ["原配对", now.length - damage - change + " 个", green],
              ["稳定替换", change + " 个", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Pick label="第一次复制前" names={["仍含U", "已恢复C"]} value={repair} set={setRepair} />
          <Range label="复制轮数" value={round} set={setRound} min={0} max={2} unit="轮" />
        </>
      }
      footer={
        <Note>
          <b>
            {repair
              ? "复制前恢复原配对，两条链都能保留原信息。"
              : round === 2
                ? "U指导加入的A再作模板时，可形成稳定的T与A配对。"
                : round === 1
                  ? "U指导A，原来的G仍指导C。"
                  : "此时U是异常碱基，尚未形成稳定替换。"}
          </b>
          假定随后没有修复，U只与A配对。统计的是双链分子。
        </Note>
      }
    />
  );
}

const repairs = [
  {
    name: "异常碱基 · BER",
    from: "U",
    to: "C",
    opposite: "G",
    clue: "异常碱基被替换",
    detail: "U由C脱氨产生。碱基切除修复先识别并移除异常碱基，原来的G提供恢复C的依据。",
  },
  {
    name: "螺旋扭曲 · NER",
    from: "光产物",
    to: "正常",
    opposite: "对链",
    clue: "含损伤的短段被替换",
    detail: "核苷酸切除修复移走含扭曲损伤的一段核苷酸。图中的框只表示范围，不代表固定切除长度。",
  },
  {
    name: "复制错配 · MMR",
    from: "T",
    to: "C",
    opposite: "G",
    clue: "新链错误区段被替换",
    detail: "T和G本身都是正常碱基。已知G属于原模板，错配修复才能对新链的错误区段作出纠正。",
  },
  {
    name: "损伤耐受 · TLS",
    from: "光产物",
    to: "光产物",
    opposite: "新链",
    clue: "新链越过，原损伤保留",
    detail: "跨损伤合成使复制可以继续，旧模板的损伤仍在。新链在该位置是否准确，取决于损伤与聚合酶。",
  },
];
function RepairScope() {
  const preset = usePreset();
  const [mode, setMode] = useState(preset === 2 ? 3 : 1),
    [after, setAfter] = useState(1);
  const r = repairs[mode],
    tls = mode === 3,
    resolved = !!after && !tls,
    site = mode === 1 || tls;
  const width = [52, 194, 138, 106][mode],
    end = tls && !after ? 136 : 365;
  return (
    <Panel
      title="修复与跨越有何区别"
      caption="切换同一幅示意的前后状态，比较框内的异常是否消失，以及哪一条链提供了信息。"
      reset={() => {
        setMode(1);
        setAfter(1);
      }}
      chart={
        <>
          <Diagram
            h={242}
            label={
              (after ? r.clue : r.name) + "。上链为" + (after ? r.to : r.from) + "，下方为" + r.opposite + "。"
            }
          >
            <text x={200} y={25} fill={gray}>
              {mode === 2 ? "上方是新链" : tls ? "上方是受损模板" : "上方是原受损链"}
            </text>
            <rect
              x={200 - width / 2}
              y={46}
              width={width}
              height={73}
              fill={resolved ? mint : sand}
              stroke={resolved ? green : amber}
              strokeDasharray="5 4"
              strokeWidth={2}
              rx={8}
            />
            <path
              d={site && !resolved ? "M35 91H145Q200 37 255 91H365" : "M35 91H365"}
              fill="none"
              stroke={resolved ? green : violet}
              strokeWidth={5}
            />
            {seq(13).map((i) => {
              const x = 50 + 25 * i;
              return x < end && Math.abs(x - 200) > (site ? 43 : 20) ? (
                <path key={i} d={"M" + x + " 100V141"} stroke={grid} strokeWidth={3} />
              ) : null;
            })}
            <Tag
              x={200}
              y={site && !resolved ? 67 : 90}
              w={site ? 84 : 42}
              color={resolved ? green : amber}
              fill={resolved ? mint : sand}
            >
              {after ? r.to : r.from}
            </Tag>
            <path d={"M35 151H" + end} stroke={blue} strokeWidth={5} />
            {!tls && (
              <Tag x={200} y={151} w={site ? 68 : 42} color={blue} fill={ice}>
                {r.opposite}
              </Tag>
            )}
            <text x={200} y={194} fill={blue}>
              {tls ? (after ? "新链已越过" : "新链在损伤前停下") : "下方是完整对链"}
            </text>
            <text x={200} y={232} fill={resolved ? green : amber} fontWeight={600}>
              {after ? r.clue : mode === 2 ? "普通碱基之间的错配" : "模板或链上存在化学损伤"}
            </text>
          </Diagram>
        </>
      }
      controls={
        <>
          <Menu label="情境与机制" names={repairs.map((r) => r.name)} value={mode} set={setMode} />
          <Pick label="比较时刻" names={["原先", "后来"]} value={after} set={setAfter} />
        </>
      }
      footer={
        <Note>
          <b>{after ? (tls ? "原损伤仍在。" : "原来的异常已经纠正。") : "先辨别哪条链有问题。"}</b>
          {r.detail}
        </Note>
      }
    />
  );
}

function CloneDrift() {
  const preset = usePreset();
  const [round, setRound] = useState(3),
    [uneven, setUneven] = useState(preset === 1 ? 0 : 1),
    [unstable, setUnstable] = useState(1);
  const d = cloneHistory(round, !!uneven, !!unstable);
  const names = ["甲", "乙", "丙", "丁"],
    tones = [blue, violet, green, amber];
  return (
    <Panel
      title="差错积累与克隆扩大"
      caption="分别改变重复区记录和增殖差异，观察重复长度的种类与乙家系的占比能否独立变化。"
      reset={() => {
        setRound(3);
        setUneven(1);
        setUnstable(1);
      }}
      chart={
        <>
          <Diagram
            h={245}
            label={d.families
              .map((f, i) => names[i] + "家系有" + f.count + "个细胞，该位置重复" + f.repeats + "次")
              .join("。")}
          >
            <text x={27} y={24}>
              家系
            </text>
            <text x={156} y={24}>
              单个位置重复数
            </text>
            <text x={330} y={24}>
              细胞数
            </text>
            {d.families.map(({ repeats, count }, i) => {
              const y = 61 + i * 43;
              return (
                <g key={i}>
                  <text x={26} y={y + 6} fill={tones[i]} fontWeight={600}>
                    {names[i]}
                  </text>
                  {seq(repeats).map((j) => (
                    <rect key={j} x={59 + j * 16} y={y - 11} width={12} height={22} rx={3} fill={tones[i]} />
                  ))}
                  <text x={241} y={y + 6}>
                    {repeats}
                  </text>
                  <text x={330} y={y + 6} fill={tones[i]}>
                    {count}
                  </text>
                </g>
              );
            })}
            {d.families.map(({ count }, i) => {
              const before = d.families.slice(0, i).reduce((n, f) => n + f.count, 0);
              return (
                <rect
                  key={i}
                  x={10 + (380 * before) / d.total}
                  y={218}
                  height={16}
                  width={(380 * count) / d.total}
                  stroke={paper}
                  fill={tones[i]}
                />
              );
            })}
          </Diagram>
          <Meters
            items={[
              ["重复长度", d.distinct + " 种", green],
              ["乙家系占比", percent(d.secondShare), violet],
              ["总细胞", d.total + " 个"],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="观察期" value={round} min={0} max={4} set={setRound} unit="期" />
          <Pick label="重复区记录" names={["稳定", "有变化"]} value={unstable} set={setUnstable} />
          <Pick label="家系增长" names={["相同", "乙较快"]} value={uneven} set={setUneven} />
        </>
      }
      footer={
        <Note>
          底条按细胞数分段。假定每期其他家系变为原来的2倍，乙为{uneven ? 3 : 2}倍。
          <b>
            {round === 0
              ? "起初四个家系各有一个细胞。"
              : uneven
                ? "乙所占比例上升本身不能证明突变率增加。"
                : "增长相同时，乙占比保持25%。"}
          </b>
          重复数是独立给出的虚构记录，不能据此判断病因。
        </Note>
      }
    />
  );
}

function Crossing() {
  const preset = usePreset();
  const [cross, setCross] = useState(preset === 1 ? 0 : 1),
    [convert, setConvert] = useState(preset ? 1 : 0);
  const ends = cross ? ["b", "B"] : ["B", "b"],
    centers = convert ? ["y", "y"] : ["x", "y"];
  const result = ends.map((e, i) => ["A", "a"][i] + " — " + centers[i] + " — " + e);
  return (
    <Panel
      title="局部转换与远端交换"
      caption="固定两条亲代染色单体，分别改变局部信息和右侧标记，看哪些组合属于交换产物。"
      reset={() => {
        setCross(1);
        setConvert(0);
      }}
      chart={
        <>
          <Diagram h={293} label={"原来为A、x、B和a、y、b。产物为" + result.join("与") + "。"}>
            <text x={200} y={22} fill={gray}>
              重组前
            </text>
            {[0, 1].map((i) => {
              const y = 54 + i * 43,
                color = i ? green : violet;
              return (
                <g key={i}>
                  <path d={"M44 " + y + "H356"} stroke={color} strokeWidth={5} />
                  {[i ? "a" : "A", i ? "y" : "x", i ? "b" : "B"].map((s, k) => (
                    <Tag key={k} x={44 + k * 156} y={y} w={48} color={color}>
                      {s}
                    </Tag>
                  ))}
                </g>
              );
            })}
            <path d="M12 134H388" stroke={grid} strokeWidth={2} />
            <text x={200} y={164} fill={gray}>
              最终标记组合
            </text>
            {[0, 1].map((i) => {
              const y = 200 + i * 59,
                color = i ? green : violet,
                endColor = ends[i] === "B" ? violet : green;
              return (
                <g key={i}>
                  <path d={"M44 " + y + "H251"} stroke={color} strokeWidth={6} />
                  <path
                    d={"M251 " + y + "H356"}
                    stroke={endColor}
                    strokeWidth={6}
                    strokeDasharray={ends[i] === "b" ? "10 3" : undefined}
                  />
                  <Tag x={44} y={y} w={50} color={color} fill={i ? mint : lilac}>
                    {i ? "a" : "A"}
                  </Tag>
                  <Tag
                    x={200}
                    y={y}
                    w={50}
                    color={convert && !i ? amber : color}
                    fill={convert && !i ? sand : paper}
                  >
                    {centers[i]}
                  </Tag>
                  <Tag x={356} y={y} w={50} color={endColor} fill={endColor === green ? mint : lilac}>
                    {ends[i]}
                  </Tag>
                </g>
              );
            })}
          </Diagram>
          <p>左、右标记位于局部修复区外。上、下两行是参与这次事件的两条染色单体。</p>
        </>
      }
      controls={
        <>
          <Pick label="右侧标记的去向" names={["原来一侧", "互换"]} value={cross} set={setCross} />
          <Pick label="中段的局部信息" names={["x 与 y", "都为 y"]} value={convert} set={setConvert} />
        </>
      }
      footer={
        <Note>
          <b>{cross ? "A与b、a与B形成新组合，发生交换。" : "A与B、a与b保持原组合，属于非交换。"}</b>
          {convert ? "中段x变成y，符合局部基因转换。" : "两条中段仍分别为x与y。"}
          同源配对或形成分支中间体本身不能决定侧翼是否交换。
        </Note>
      }
    />
  );
}

const nodes = ["原料", "甲", "乙", "丙", "产物"];
const links = nodes.slice(0, -1).map((name, i) => name + " → " + nodes[i + 1]);
function BlockedPath() {
  const preset = usePreset();
  const [first, setFirst] = useState(0),
    [second, setSecond] = useState(preset === 1 ? -1 : 2);
  const choices = [-1, ...seq(4).filter((i) => i !== first)];
  const d = pathway(first, second === -1 ? null : second);
  const labels = nodes.slice(d.beyond);
  return (
    <Panel
      title="最早阻断与最晚阻断"
      caption="比较一处和两处受阻时的单向通路。上行从起点出发，下行逐个判断能否越过全部障碍。"
      reset={() => {
        setFirst(0);
        setSecond(2);
      }}
      chart={
        <>
          <Diagram
            h={247}
            label={"自然积累" + nodes[d.stop] + "，可以越过所有阻断的节点为" + labels.join("、") + "。"}
          >
            <text x={200} y={25} fill={gray}>
              从原料出发，能到达哪里
            </text>
            {seq(4).map((i) => {
              const x = 76 + 83 * i,
                blocked = d.blocks.includes(i);
              return blocked ? (
                <g key={i}>
                  <path
                    d={"M" + (x - 9) + " 61l18 22m0 -22l-18 22"}
                    stroke={amber}
                    strokeLinecap="round"
                    strokeWidth={4}
                  />
                </g>
              ) : (
                <Arrow key={i} from={x - 16} to={x + 16} y={72} color={i < d.stop ? green : gray} />
              );
            })}
            {nodes.map((name, i) => {
              const x = 34 + 83 * i;
              return (
                <g key={name}>
                  <Tag
                    x={x}
                    y={72}
                    w={46}
                    fill={i === d.stop ? sand : d.reachable[i] ? mint : paper}
                    color={i === d.stop ? amber : d.reachable[i] ? green : gray}
                  >
                    {name}
                  </Tag>
                  {i === d.stop && (
                    <text x={x} y={118} fill={amber} fontWeight={600}>
                      积累
                    </text>
                  )}
                  <Tag
                    x={x}
                    y={188}
                    w={46}
                    fill={d.bypass[i] ? lilac : paper}
                    color={d.bypass[i] ? violet : gray}
                  >
                    {name}
                  </Tag>
                  <text x={x} y={234} fill={d.bypass[i] ? violet : gray}>
                    {d.bypass[i] ? "可" : "不可"}
                  </text>
                </g>
              );
            })}
            <text x={200} y={152} fill={gray}>
              从各节点出发，能否得到产物
            </text>
          </Diagram>
          <Meters
            items={[
              ["自然积累", nodes[d.stop], amber],
              ["最早可绕过", nodes[d.beyond], violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Menu
            label="一处阻断"
            value={first}
            names={links}
            set={(i) => {
              if (i === second) setSecond(-1);
              setFirst(i);
            }}
          />
          <Select
            label="另一处阻断"
            values={choices}
            value={second}
            names={choices.map((i) => (i < 0 ? "无" : links[i]))}
            set={setSecond}
          />
        </>
      }
      footer={
        <Note>
          按通路方向看，最先受阻的是<b>{links[d.stop]}</b>，最后受阻的是<b>{links[d.beyond - 1]}</b>。
          {labels.join("、")}可以绕过全部阻断。假定没有旁路、降解和反馈，各节点的物质都可利用。
        </Note>
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C08-U01": Evidence,
  "C08-U02": CoatInheritance,
  "C08-U03": Composition,
  "C08-U04": Hairpin,
  "C08-U05": Nucleosomes,
  "C08-U06": Telomere,
  "C09-U01": Density,
  "C09-U02": Fork,
  "C09-U03": Processing,
  "C09-U04": TripletEvidence,
  "C09-U05": Translation,
  "C09-U06": RNARegulation,
  "C10-U01": Mosaic,
  "C10-U02": FrameChange,
  "C10-U03": DamageTree,
  "C10-U04": RepairScope,
  "C10-U05": CloneDrift,
  "C10-U06": Crossing,
  "C10-U07": BlockedPath,
};
