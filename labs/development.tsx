import { usePreset } from "./compare.tsx";
import { useState, type ReactNode } from "react";
import { Panel, Seg, Select, Range, Meters, ink, green, violet, amber, blue, gray, grid } from "./ui.tsx";
import { Figure, Bars } from "./figures.tsx";
import { fmt, percent, seq, sum } from "./math.ts";
import {
  bodyParts,
  cmsModel,
  contexts,
  eyeTrace,
  fate,
  floralWhorls,
  flowerVariants,
  fungalRecords,
  leafCohort,
  maternalSignals,
  patterns,
  responseEdge,
  segmentMap,
  shellGenotypes,
  shellLineage,
  signalAt,
  stages,
  tissue,
  transitionStages,
  vulvaPattern,
  type FlowerState,
  type Organ,
  type ShellGenotype,
} from "./development-math.ts";

const mint = "#d9efe6",
  lilac = "#e8e3f9",
  honey = "#faead9",
  sky = "#dfeafa",
  mist = "#eef0f7";
const shift = (x: number, y: number) => "translate(" + x + " " + y + ")";
// Do not display a rare, possible outcome as exactly impossible (or certain).
const pct = (p: number) => (p > 0 && p < 0.0001 ? "＜0.01%" : p < 1 && p > 0.9999 ? "＞99.99%" : percent(p, 2));
function Diagram({ label, h, children }: { label: string; h: number; children: ReactNode }) {
  return (
    <Figure w={360} h={h} label={label}>
      {children}
    </Figure>
  );
}
function Result({ children }: { children: ReactNode }) {
  return (
    <div aria-live="polite" aria-atomic="true">
      {children}
    </div>
  );
}
function Arrow({ x, y, w, color = gray }: { x: number; y: number; w: number; color?: string }) {
  return (
    <path
      d={"M" + x + " " + y + "h" + w + "m-6 -5 6 5-6 5"}
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function Mito({ x, y, tone }: { x: number; y: number; tone: string }) {
  return (
    <g transform={shift(x, y) + " rotate(-23)"}>
      <rect x={-10} y={-5} width={20} height={10} rx={5} stroke={tone} strokeWidth={1.7} fill="white" />
      <path d="M-6 0 l3 -3 3 6 3 -6 3 3" stroke={tone} strokeWidth={1.5} fill="none" />
    </g>
  );
}

function EggContents() {
  const preset = usePreset();
  const [egg, setEgg] = useState(preset === 2 ? "乙系" : "甲系"),
    [round, setRound] = useState(2);
  const a = egg === "甲系",
    father = a ? "乙系" : "甲系",
    tone = a ? violet : green;
  const kept = 32 / 2 ** round;
  const cells = 2 ** round;
  return (
    <Panel
      title="受精时带来的三份信息"
      caption="甲系为 AA，乙系为 aa。互换供卵方，再沿卵裂轮次追踪核基因、线粒体标记和预存分子。"
      reset={() => {
        setEgg("甲系");
        setRound(2);
      }}
      controls={
        <>
          <Seg showLabel label="供卵方" values={["甲系", "乙系"]} value={egg} set={setEgg} />
          <Range
            label="同步卵裂"
            min={0}
            max={5}
            value={round}
            set={setRound}
            unit="轮"
            hint="假定每轮等分预存分子，不补充也不降解。"
          />
          <Meters
            items={[
              ["子代核位点", "Aa", ink],
              ["线粒体来源", egg, tone],
              ["每个细胞的存量", kept + " 份", blue],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={241}
          label={
            egg +
            "供卵，" +
            father +
            "供精。子代核位点 Aa，线粒体来自" +
            egg +
            "，每细胞有 " +
            kept +
            " 份母源产物。"
          }
        >
          <text x={65} y={23} fill={tone}>
            {egg}的卵
          </text>
          <circle cx={65} cy={84} r={49} fill={a ? lilac : mint} stroke={tone} strokeWidth={2} />
          <circle cx={65} cy={84} r={19} fill="white" stroke={tone} />
          <text x={65} y={90}>
            {a ? "A" : "a"}
          </text>
          <Mito x={42} y={59} tone={tone} />
          <Mito x={89} y={107} tone={tone} />
          {seq(8).map((i) => (
            <circle
              key={i}
              cx={65 + 34 * Math.cos(i * 0.35 - 1.5)}
              cy={84 + 34 * Math.sin(i * 0.35 - 1.5)}
              r={2.4}
              fill={blue}
            />
          ))}
          <text x={151} y={90} fontSize={24}>
            +
          </text>
          <ellipse cx={193} cy={84} rx={18} ry={14} fill={a ? mint : lilac} stroke={a ? green : violet} />
          <text x={193} y={90}>
            {a ? "a" : "A"}
          </text>
          <path d="M211 84 q9 -8 16 0 t17 0" fill="none" stroke={gray} strokeWidth={2} />
          <text x={198} y={49}>
            {father}的精子
          </text>
          <Arrow x={249} y={84} w={19} />
          <circle cx={314} cy={84} r={37} fill={a ? lilac : mint} stroke={tone} strokeWidth={2} />
          <text x={314} y={90} fontWeight={650}>
            Aa
          </text>
          <Mito x={308} y={62} tone={tone} />
          <Mito x={321} y={106} tone={tone} />
          <text x={314} y={139}>
            受精卵
          </text>
          <path d="M12 153H348" stroke={grid} />
          <text x={180} y={181}>
            32 份卵内存量分到 {cells} 个细胞
          </text>
          {seq(cells).map((i) => (
            <rect
              key={i}
              x={12 + (i * 336) / cells}
              y={195}
              width={336 / cells - 1.5}
              height={28}
              rx={3}
              fill={i === 0 ? blue : sky}
              stroke={blue}
            />
          ))}
        </Diagram>
      }
      footer={
        <Result>
          每段代表一个细胞分得的份额，深色突出其中一个。经过 {round} 轮分割后，每个细胞分到 <b>{kept} 份</b>
          。互换亲本后核位点仍为 Aa，线粒体来源与卵内存量的来源则一同改变。这里采用严格母系传递的简化模型。
        </Result>
      }
    />
  );
}

export function Leaf({ greenCount, n }: { greenCount: number; n: number }) {
  const mixed = greenCount > 0 && greenCount < n;
  return (
    <g>
      <path
        d="M0 17C-17 9 -21 -4 0 -21C21 -4 17 9 0 17Z"
        stroke={greenCount ? green : gray}
        strokeWidth={1.5}
        fill={greenCount ? green : "#fff"}
      />
      {mixed && <path d="M0 -19Q-13 -9 -11 -2L-4 -5L-6 2L-1 0L0 12L4 6L10 5Q15 -3 0 -19Z" fill="#fff" />}
      <path
        d="M0 21V-10M0 7L8 0M0 0L-7 -6"
        fill="none"
        stroke={!greenCount || mixed ? gray : mint}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </g>
  );
}
const branches = ["绿枝", "花斑枝", "白枝"] as const;
function Variegation() {
  const preset = usePreset();
  const [branch, setBranch] = useState<(typeof branches)[number]>("花斑枝"),
    [ratio, setRatio] = useState(50),
    [units, setUnits] = useState(preset === 1 ? 1 : 3),
    [seed, setSeed] = useState(12);
  const p = branch === "绿枝" ? 1 : branch === "白枝" ? 0 : ratio / 100;
  const { draws, n, expected, observed } = leafCohort(p, units, seed);
  const label = "绿苗 " + observed[0] + " 株，花斑苗 " + observed[1] + " 株，白苗 " + observed[2] + " 株";
  return (
    <Panel
      title="紫茉莉的 24 株幼苗"
      caption="选择结籽枝条，比较质体独立取样的理论比例与一批幼苗的叶色。"
      reset={() => {
        setBranch("花斑枝");
        setRatio(50);
        setUnits(3);
        setSeed(12);
      }}
      controls={
        <>
          <Seg showLabel label="结籽枝条" values={branches} value={branch} set={setBranch} />
          <Range
            label="正常质体份额"
            value={Math.round(p * 100)}
            min={branch === "花斑枝" ? 5 : 0}
            max={branch === "花斑枝" ? 95 : 100}
            step={5}
            disabled={branch !== "花斑枝"}
            set={setRatio}
            unit="%"
            hint={branch === "花斑枝" ? "混合范围为 5% 至 95%。" : "纯色枝条的份额固定。"}
          />
          <Range label="每枚卵独立抽取" value={units} min={1} max={8} set={setUnits} unit="份" />
          <button
            type="button"
            className="development-draw"
            onClick={() => setSeed((s) => s + 1)}
            disabled={p === 0 || p === 1}
          >
            重抽 24 株
          </button>
        </>
      }
      chart={
        <>
          <Diagram h={198} label={label + "。每片叶代表一株幼苗。"}>
            {draws.map((k, i) => (
              <g
                key={i}
                transform={
                  shift(30 + 60 * (i % 6), 26 + 48 * Math.floor(i / 6)) + " rotate(" + (i % 2 ? 12 : -12) + ")"
                }
              >
                <Leaf greenCount={k} n={n} />
              </g>
            ))}
          </Diagram>
          <div className="table-wrap">
            <table className="study-table development-table" aria-label="三种叶色的理论概率和本批株数">
              <thead>
                <tr>
                  <th>叶色</th>
                  <th>绿苗</th>
                  <th>花斑苗</th>
                  <th>白苗</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">理论比例</th>
                  {expected.map((v, i) => (
                    <td key={i}>{pct(v)}</td>
                  ))}
                </tr>
                <tr>
                  <th scope="row">本批株数</th>
                  {observed.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      }
      footer={
        <Result>
          {label}。
          {p === 0 || p === 1
            ? "纯色母枝只提供同一类质体，换一批也不会改变叶色。"
            : units === 1
              ? "只抽一份不可能同时得到两类质体。"
              : "全正常与全缺陷各产生一种纯色苗，两类都抽到时记作花斑，理论上占 " +
                pct(expected[1]) +
                "。"}{" "}
          模型只看萌发时，忽略花粉贡献和后续存活差异。份数指独立分配单位，叶面色块只表示类型。极小的非零概率另标，显示值相加可能有舍入差。
        </Result>
      }
    />
  );
}

function FungalInheritance() {
  const preset = usePreset();
  const [slow, setSlow] = useState(preset === 2 ? "正常型" : "缓慢型"),
    [position, setPosition] = useState(0);
  const { nuclear, cytoplasmic } = fungalRecords(slow === "缓慢型", position);
  const rows = [nuclear, cytoplasmic, cytoplasmic.map((v) => !v)];
  const labels = ["单个核位点分离", "本方向的母方胞质效应", "反方向的母方胞质效应"];
  return (
    <Panel
      title="四个产物的两种传递规律"
      caption="比较一个核位点的四分体与脉孢菌母系模型。这里先忽略原表的少数例外，改变提供主要细胞质的一方，看哪一排翻转。"
      reset={() => {
        setSlow("缓慢型");
        setPosition(0);
      }}
      controls={
        <>
          <Seg
            showLabel
            label="本方向提供胞质的一方"
            values={["缓慢型", "正常型"]}
            value={slow}
            set={setSlow}
          />
          <Seg
            showLabel
            label="核位点产物的展示次序"
            values={[0, 1, 2]}
            names={["甲", "乙", "丙"]}
            value={position}
            set={setPosition}
          />
          <Meters
            items={[
              ["核模型缓慢型", "2 / 4", violet],
              ["本方向胞质模型", cytoplasmic[0] ? "4 / 4" : "0 / 4", green],
            ]}
          />
        </>
      }
      chart={
        <Diagram h={269} label={"核模型四个产物中两个慢。本方向按胞质来源全为" + slow + "，反向相反。"}>
          {rows.map((row, j) => (
            <g transform={shift(0, 88 * j)} key={j}>
              <text x={12} textAnchor="start" y={21} fill={j === 0 ? violet : green}>
                {labels[j]}
              </text>
              {row.map((small, i) => (
                <g transform={shift(43 + 91 * i, 55)} key={i}>
                  <circle r={24} fill="white" stroke={grid} />
                  <circle
                    r={small ? 13 : 21}
                    fill={small ? honey : mint}
                    stroke={small ? amber : green}
                    strokeWidth={2}
                  />
                  <text y={6} fontWeight={600}>
                    {small ? "慢" : "常"}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </Diagram>
      }
      footer={
        <Result>
          相同的缓慢外观可以有不同来源。核位点模型每组固定两慢两常，排列不改变比例。按母方胞质传递时，本方向四个产物均为
          <b>{slow}</b>，反交整排改变。图只比较理想分离规律，不表示实际孢子的空间顺序或菌落大小。
        </Result>
      }
    />
  );
}

function Nucleoids() {
  const preset = usePreset();
  const [count, setCount] = useState(3),
    [nuclei, setNuclei] = useState(preset === 1 ? 2 : 4),
    [copies, setCopies] = useState(3);
  const per = nuclei * copies,
    total = count * per;
  return (
    <Panel
      title="把一套图谱数到整个细胞"
      caption="逐层改变叶绿体数、每个叶绿体中的拟核数和每个拟核中的 DNA 份数。"
      reset={() => {
        setCount(3);
        setNuclei(4);
        setCopies(3);
      }}
      controls={
        <>
          <Range label="细胞内叶绿体" value={count} min={1} max={4} set={setCount} unit="个" />
          <Range label="每个叶绿体的拟核" value={nuclei} min={1} max={6} set={setNuclei} unit="个" />
          <Range label="每个拟核的 DNA" value={copies} min={1} max={4} set={setCopies} unit="份" />
          <Meters
            items={[
              ["一个叶绿体", per + " 份", green],
              ["整个细胞", total + " 份", violet],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={244}
          label={
            count +
            " 个叶绿体，每个有 " +
            nuclei +
            " 个拟核，每个拟核 " +
            copies +
            " 份 DNA，合计 " +
            total +
            " 份。"
          }
        >
          <rect x={5} y={6} width={350} height={193} rx={37} fill="white" stroke={gray} strokeWidth={1.7} />
          {seq(count).map((i) => (
            <g
              key={i}
              transform={shift(
                count === 1 || (count === 3 && i === 2) ? 180 : 99 + 162 * (i % 2),
                count < 3 ? 103 : 59 + 88 * Math.floor(i / 2),
              )}
            >
              <rect
                x={-73}
                y={-39}
                width={146}
                height={78}
                rx={36}
                fill={mint}
                stroke={green}
                strokeWidth={2}
              />
              {seq(nuclei).map((k) => (
                <g key={k} transform={shift(((k % 3) - 1) * 39, k < 3 ? -17 : 17)}>
                  <circle r={15} stroke={violet} fill={lilac} />
                  {seq(copies).map((c) => (
                    <circle key={c} cx={c % 2 ? 5 : -5} cy={c >= 2 ? 5 : -5} r={3.7} fill={violet} />
                  ))}
                </g>
              ))}
            </g>
          ))}
          <text x={180} y={228}>
            大椭圆为叶绿体，圆圈为拟核，点为 DNA
          </text>
        </Diagram>
      }
      footer={
        <Result>
          {count} 个叶绿体共有 {count * nuclei} 个拟核，按每个拟核 {copies} 份计，全细胞有{" "}
          <b>{total} 份叶绿体基因组</b>。这里假设各层均匀，不把示意份数当成物种常数。
        </Result>
      }
    />
  );
}

function Fertility() {
  const preset = usePreset();
  const [r, setR] = useState(50),
    [s, setS] = useState(preset === 1 ? 0 : 60);
  const { rows, sterile } = cmsModel(r / 100, s / 100);
  return (
    <Panel
      title="核与胞质共同决定育性"
      caption="固定一种背景，改变另一种。看六类植株中哪个格子会失去雄性育性，哪些组合只改变了占比。"
      reset={() => {
        setR(50);
        setS(60);
      }}
      controls={
        <>
          <Range label="配子中 R 的频率" min={0} max={100} step={5} value={r} set={setR} unit="%" />
          <Range label="S 胞质植株占比" min={0} max={100} step={5} value={s} set={setS} unit="%" />
          <Meters
            items={[
              ["雄性不育", pct(sterile), amber],
              ["雄性可育", pct(1 - sterile), green],
            ]}
          />
        </>
      }
      chart={
        <>
          <Diagram
            h={240}
            label={
              "正常胞质 N 下都可育。不育胞质 S 中只有 rr 不育，占全部植株 " +
              pct(sterile) +
              "。六格比例为 " +
              rows.flat().map(pct).join("、")
            }
          >
            {["RR", "Rr", "rr"].map((g, i) => (
              <text key={g} x={103 + i * 101} y={23} fontWeight={650}>
                {g}
              </text>
            ))}
            {rows.map((row, j) => (
              <g key={j} transform={shift(0, 34 + j * 103)}>
                <text x={23} y={45} fontWeight={650}>
                  {j ? "S" : "N"}
                </text>
                {row.map((w, i) => {
                  const bad = i === 2 && j === 1,
                    hue = bad ? amber : green;
                  return (
                    <g key={i} transform={shift(103 + i * 101, 0)}>
                      <rect
                        x={-47}
                        y={0}
                        rx={10}
                        width={94}
                        height={95}
                        stroke={bad ? amber : grid}
                        fill={w ? (bad ? honey : mint) : "white"}
                      />
                      <path
                        d="M-26 30Q-31 23 -25 11M-31 10Q-24 6 -19 10"
                        fill="none"
                        stroke={hue}
                        strokeWidth={3.5}
                        strokeLinecap="round"
                      />
                      {bad ? (
                        <path d="M-37 6L-15 33" stroke={amber} strokeWidth={3} />
                      ) : (
                        <g fill={green}>
                          <circle r={2.5} cx={-35} cy={17} />
                          <circle r={2.5} cx={-17} cy={21} />
                        </g>
                      )}
                      <text x={14} y={26} fill={hue}>
                        {bad ? "不育" : "可育"}
                      </text>
                      <text y={61} fontWeight={600}>
                        {pct(w)}
                      </text>
                      <rect x={-38} y={73} width={76} height={8} rx={4} fill={grid} />
                      <rect x={-38} y={73} width={76 * w} height={8} rx={4} fill={hue} />
                    </g>
                  );
                })}
              </g>
            ))}
          </Diagram>
          <p>N 为正常胞质，S 为不育胞质。每格按全部植株计，占比为零的组合仍标出其理论育性。</p>
        </>
      }
      footer={
        <Result>
          假定雌雄配子中 R 频率相同、核位点随机结合，胞质类型与核基因型独立。rr 占{" "}
          <b>{pct((1 - r / 100) ** 2)}</b>，其中 {s}% 带 S，合计 <b>{pct(sterile)}</b> 雄性不育。这里的 R
          在植株水平完全显性，S 背景下的 Rr 仍可育。
        </Result>
      }
    />
  );
}

function Thresholds() {
  const preset = usePreset();
  const [a, setA] = useState(preset === 1 ? 55 : preset === 2 ? 56 : 60),
    [b, setB] = useState(70),
    [ta, setTa] = useState(55),
    [tb, setTb] = useState(75);
  const records = [tissue(a, ta), tissue(b, tb)];
  const status = records.map((t) => (t.expressed ? "越过" : "未越过"));
  const summary = records
    .map((t, i) => (i === 0 ? "甲" : "乙") + "负荷 " + t.amount + "%，" + status[i] + " " + t.limit + "% 阈值")
    .join("。");
  return (
    <Panel
      title="两个组织，两道阈值"
      caption="分别调整变异拷贝占比和假想阈值。先让两处负荷相同，再比较各自的结果。"
      reset={() => {
        setA(60);
        setB(70);
        setTa(55);
        setTb(75);
      }}
      controls={
        <>
          <Range label="甲的负荷" min={0} max={100} set={setA} value={a} unit="%" />
          <Range label="甲的阈值" min={0} max={100} set={setTa} value={ta} unit="%" />
          <Range label="乙的负荷" min={0} max={100} set={setB} value={b} unit="%" />
          <Range label="乙的阈值" min={0} max={100} set={setTb} value={tb} unit="%" />
        </>
      }
      chart={
        <>
          <Diagram h={221} label={summary}>
            {records.map((t, i) => (
              <g key={i} transform={shift(0, i * 110)}>
                <text x={20} y={23} textAnchor="start" fontWeight={650}>
                  组织{i ? "乙" : "甲"}　{t.amount}%
                </text>
                <text x={342} y={23} textAnchor="end" fill={t.expressed ? amber : green} fontWeight={600}>
                  {status[i]}阈值
                </text>
                <rect x={20} y={43} width={320} height={26} rx={4} fill={sky} />
                <rect x={20} y={43} width={t.amount * 3.2} height={26} rx={3} fill={violet} />
                {seq(9).map((j) => (
                  <path key={j} d={"M" + (52 + j * 32) + " 43v26"} stroke="white" strokeWidth={1.5} />
                ))}
                <g transform={shift(20 + t.limit * 3.2, 0)}>
                  <path d="M-6 32H6L0 40Z M0 40V75" fill={ink} stroke={ink} strokeWidth={2.5} />
                  <text y={97} textAnchor={t.limit < 17 ? "start" : t.limit > 83 ? "end" : "middle"}>
                    阈值 {t.limit}%
                  </text>
                </g>
              </g>
            ))}
          </Diagram>
          <Meters
            items={records.map((t, i) => [
              (i ? "乙" : "甲") + "的负荷减阈值",
              (t.delta > 0 ? "+" : "") + t.delta + " 个百分点",
              t.expressed ? amber : green,
            ])}
          />
        </>
      }
      footer={
        <Result>
          {summary}。
          {records.some((t) => t.delta === 0)
            ? "负荷等于阈值时也记作未越过。"
            : a === b
              ? "负荷相同，比较两处的阈值就能判断差异。"
              : "应在各自组织内对照深色条与竖线。"}{" "}
          本图仅在严格超过时显示越界，所有数值为虚构，不是诊断界值。
        </Result>
      }
    />
  );
}

export function Shell({ right }: { right: boolean }) {
  // The viewer faces the aperture with the spire pointing upwards.
  return (
    <g
      transform={right ? "scale(1 1)" : "scale(-1 1)"}
      stroke={right ? green : violet}
      strokeWidth={1.7}
      strokeLinejoin="round"
    >
      <path
        d="M0 -26Q8 -20 6 -14Q13 -10 11 -5Q22 4 15 16Q7 26 -7 19Q-22 12 -12 -4Q-14 -10 -7 -14Q-8 -20 0 -26Z"
        fill={right ? mint : lilac}
      />
      <path d="M-7 -14Q1 -9 6 -14M-12 -4Q0 2 11 -5M-13 4Q-6 10 0 9" fill="none" />
      <path d="M10 -3C19 1 20 15 11 19C3 23 -2 14 3 7Z" fill={right ? green : violet} />
      <path d="M11 3Q15 9 12 14" fill="none" stroke="white" strokeLinecap="round" />
    </g>
  );
}
function Snails() {
  const preset = usePreset();
  const [mom, setMom] = useState<ShellGenotype>("dd"),
    [sire, setSire] = useState<ShellGenotype>("DD"),
    [gen, setGen] = useState(preset === 1 ? 0 : 1);
  const generations = shellLineage(mom, sire),
    target = generations[gen];
  const maternal = gen === 0 ? shellGenotypes.map((g) => Number(g === mom)) : generations[gen - 1].genotypes;
  return (
    <Panel
      title="这只螺的壳口由谁决定"
      caption="设定亲代的两个核基因型。F₁ 起逐只自交、各窝等大，切换世代核对壳口方向与自身基因型。"
      reset={() => {
        setMom("dd");
        setSire("DD");
        setGen(1);
      }}
      controls={
        <>
          <Seg showLabel label="亲代产卵者" values={shellGenotypes} value={mom} set={setMom} />
          <Seg showLabel label="亲代供精者" values={shellGenotypes} value={sire} set={setSire} />
          <Seg
            showLabel
            label="展开这一代"
            values={[0, 1, 2]}
            names={["F₁", "F₂", "F₃"]}
            value={gen}
            set={setGen}
          />
          <Meters
            items={[
              ["上一代 dd 产卵者", pct(maternal[2]), violet],
              ["本代右旋 dd", pct(target.right[2]), green],
            ]}
          />
        </>
      }
      chart={
        <>
          <Diagram
            h={220}
            label={generations
              .map((g, i) => "F" + (i + 1) + " 右旋 " + pct(sum(g.right)) + "，左旋 " + pct(sum(g.left)))
              .join("。")}
          >
            <g transform="translate(118 31)">
              <Shell right />
            </g>
            <text x={162} y={36} fill={green}>
              右旋
            </text>
            <g transform="translate(238 31)">
              <Shell right={false} />
            </g>
            <text x={282} y={36} fill={violet}>
              左旋
            </text>
            {generations.map((g, i) => {
              const right = sum(g.right);
              return (
                <g key={i} transform={shift(0, 65 + i * 51)}>
                  {gen === i && (
                    <rect x={3} width={354} height={49} rx={9} fill="white" stroke={violet} strokeWidth={1.7} />
                  )}
                  <text x={28} y={31} fontWeight={gen === i ? 700 : 500}>
                    {["F₁", "F₂", "F₃"][i]}
                  </text>
                  <text x={60} y={22} fill={green} textAnchor="start">
                    右 {pct(right)}
                  </text>
                  <text x={342} y={22} fill={violet} textAnchor="end">
                    左 {pct(1 - right)}
                  </text>
                  <rect x={60} y={30} width={282 * right} height={11} fill={green} />
                  <rect x={60 + 282 * right} y={30} width={282 * (1 - right)} height={11} fill={violet} />
                </g>
              );
            })}
          </Diagram>
          <div className="table-wrap">
            <table
              className="study-table development-table"
              aria-label={"F" + (gen + 1) + " 的旋向和基因型占全代的联合比例"}
            >
              <thead>
                <tr>
                  <th>{["F₁", "F₂", "F₃"][gen]} 占比</th>
                  {shellGenotypes.map((g) => (
                    <th scope="col" key={g}>
                      {g}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[target.right, target.left, target.genotypes].map((row, j) => (
                  <tr key={j}>
                    <th scope="row">{["右旋", "左旋", "合计"][j]}</th>
                    {row.map((v, i) => (
                      <td key={i} style={{ color: v ? [green, violet, ink][j] : gray }}>
                        {pct(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      }
      footer={
        <Result>
          壳尖朝上、壳口朝向观察者。上一代产卵者中 dd 占 <b>{pct(maternal[2])}</b>，决定本代左旋比例。本代自身
          dd 占 <b>{pct(target.genotypes[2])}</b>，决定下一代等窝大小下的左旋比例。
          {target.right[2] > 0
            ? "表中的右旋 dd 自己向右，它产的卵却形成左旋后代。"
            : "表内每格都以所选整代为分母。"}
        </Result>
      }
    />
  );
}

function MaternalAxis() {
  const preset = usePreset();
  const [stage, setStage] = useState(2),
    [position, setPosition] = useState(preset ? 0 : 30),
    [repression, setRepression] = useState(preset === 2 ? "无抑制" : "有抑制");
  const time = transitionStages[stage],
    repress = repression === "有抑制",
    point = maternalSignals(stage, position / 100, repress);
  const series = seq(51).map((i) => maternalSignals(stage, i / 50, repress));
  const sx = 26 + 3.08 * position;
  return (
    <Panel
      title="从前端模板到两种蛋白"
      caption="沿卵的长轴读取相对量。切换时期，比较局部翻译抑制存在和缺少时的蛋白分布。"
      reset={() => {
        setStage(2);
        setPosition(30);
        setRepression("有抑制");
      }}
      controls={
        <>
          <Range label="示意时期" min={0} max={4} value={stage} display={time.label} set={setStage} />
          <Range label="距前端" min={0} max={100} value={position} set={setPosition} unit="%" />
          <Seg
            showLabel
            label="前端对 caudal 翻译"
            values={["有抑制", "无抑制"]}
            value={repression}
            set={setRepression}
          />
          <Meters
            items={[
              ["Bicoid 相对量", fmt(point.bcd, 1), violet],
              ["Caudal 相对量", fmt(point.cad, 1), green],
            ]}
          />
        </>
      }
      chart={
        <>
          <Diagram
            h={235}
            label={
              time.label +
              "，距前端 " +
              position +
              "%，Bicoid " +
              fmt(point.bcd, 1) +
              "，Caudal " +
              fmt(point.cad, 1) +
              "。上方小点为前端定位的母源模板。"
            }
          >
            <ellipse cx={180} cy={35} rx={154} ry={28} fill="white" stroke={gray} strokeWidth={1.6} />
            {seq(18).map((i) => (
              <circle
                key={i}
                cx={40 + Math.floor(i / 3) * 5}
                cy={28 + (i % 3) * 7}
                r={2.1}
                fill={violet}
                opacity={time.maternal / 100}
              />
            ))}
            <text x={190} y={41} fill={violet}>
              母源 bicoid 模板
            </text>
            <path d="M27 88h24" stroke={violet} strokeWidth={3} />
            <text x={61} y={94} textAnchor="start">
              Bicoid
            </text>
            <path d="M202 88h28" stroke={green} strokeWidth={3} strokeDasharray="6 4" />
            <text x={240} y={94} textAnchor="start">
              Caudal
            </text>
            {[0, 0.5, 1].map((v) => (
              <path key={v} d={"M26 " + (201 - 90 * v) + "H334"} stroke={grid} />
            ))}
            {(["bcd", "cad"] as const).map((key, j) => (
              <polyline
                key={key}
                points={series.map((p, i) => [26 + (i * 308) / 50, 201 - 0.9 * p[key]].join(",")).join(" ")}
                fill="none"
                strokeWidth={3.2}
                stroke={j ? green : violet}
                strokeDasharray={j ? "7 4" : undefined}
              />
            ))}
            <path d={"M" + sx + " 105V204"} stroke={gray} strokeWidth={1.5} />
            <circle cx={sx} cy={201 - 0.9 * point.bcd} r={5.5} fill={violet} stroke="white" strokeWidth={1.5} />
            <rect x={sx - 4} y={197 - 0.9 * point.cad} width={8} height={8} fill={green} stroke="white" />
            <text x={26} y={226}>
              前端
            </text>
            <text x={180} y={226}>
              相对轴长
            </text>
            <text x={334} y={226}>
              后端
            </text>
          </Diagram>
          <Bars
            compact
            values={[time.maternal, time.zygotic]}
            labels={["母源 RNA 存量", "合子 RNA 存量"]}
            palette={[violet, blue]}
            f={(n) => n + " 份"}
            limit={100}
          />
        </>
      }
      footer={
        <Result>
          {stage === 0
            ? "母源模板已有空间差异，图中两种蛋白尚未积累。"
            : repress
              ? "Bicoid 在前端较多，抑制当地 caudal 的翻译，Caudal 蛋白因而偏向后端。"
              : "假定 caudal 模板均匀，取消模型中的局部抑制时，Caudal 曲线变平。"}{" "}
          下方横条是全胚两类 RNA 的虚构存量，允许同时存在。蛋白曲线用独立的相对尺度，时期不代表等长时间。
        </Result>
      }
    />
  );
}

function Cleavage() {
  const preset = usePreset();
  const [round, setRound] = useState(3),
    [kind, setKind] = useState(preset === 2 ? "偏裂" : "全裂");
  const discs = kind === "偏裂",
    cells = 2 ** round,
    cols = 2 ** Math.ceil(round / 2),
    rows = cells / cols;
  const top = discs ? 8 : 11,
    height = discs ? 65 : 162,
    width = discs ? 222 : 208;
  return (
    <Panel
      title="卵裂面贯穿了多少"
      caption="保持参与分割的区域大小不变，逐轮查看完整分割和局部盘状分割的差别。"
      reset={() => {
        setRound(3);
        setKind("全裂");
      }}
      controls={
        <>
          <Seg showLabel label="分割模式" values={["全裂", "偏裂"]} value={kind} set={setKind} />
          <Range label="同步分割" min={0} max={4} value={round} set={setRound} unit="轮" />
          <Meters
            items={[
              ["区域内分隔单元", String(cells), green],
              ["每格占分割区", pct(1 / cells), violet],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={223}
          label={
            kind +
            "示意。参与区域分成 " +
            cells +
            " 个等大单元，" +
            (discs ? "下方卵黄连续。" : "整个区域都参与分割。")
          }
        >
          {discs && (
            <g>
              <path
                d="M69 70Q13 94 52 148C98 210 262 210 308 148Q347 94 291 70Z"
                fill={honey}
                stroke={amber}
                strokeWidth={1.8}
              />
              {seq(17).map((i) => (
                <circle
                  key={i}
                  r={4 + (i % 5)}
                  fill={amber}
                  opacity=".2"
                  cx={180 + 110 * Math.cos(i * 2.4) * Math.sqrt(i / 17)}
                  cy={120 + 53 * Math.sin(i * 2.4) * Math.sqrt(i / 17)}
                />
              ))}
              <text x={180} y={137} fill={amber} fontWeight={600}>
                未分割的卵黄
              </text>
            </g>
          )}
          {seq(cells).map((i) => {
            const cw = width / cols,
              ch = height / rows;
            return (
              <g
                key={i}
                transform={shift(
                  180 - width / 2 + ((i % cols) + 0.5) * cw,
                  top + (Math.floor(i / cols) + 0.5) * ch,
                )}
              >
                <rect
                  x={-cw / 2 + 1}
                  y={-ch / 2 + 1}
                  width={cw - 2}
                  height={ch - 2}
                  rx={Math.min(cw, ch) * 0.29}
                  stroke={green}
                  strokeWidth={1.7}
                  fill={mint}
                />
                <ellipse rx={Math.min(12, ch / 5)} ry={Math.min(12, ch / 5)} fill={green} />
              </g>
            );
          })}
          <text x={180} y={214}>
            {round === 0 ? "尚未分割" : discs ? "只在中央胚盘区分割" : "整个区域已经分割"}
          </text>
        </Diagram>
      }
      footer={
        <Result>
          {round} 轮后，参与区域分成 <b>{cells} 个单元</b>。
          {discs
            ? "下方卵黄保持连续，每格的份额不能套用到整枚卵。"
            : "模型把整枚卵等分，细胞数翻倍时每格平均体积减半。"}{" "}
          方格只表示理想分割范围和比例，实际全裂可以不等大，早期核分裂也未必伴随细胞分隔。
        </Result>
      }
    />
  );
}

function CellGlyph({ kind }: { kind: string }) {
  if (kind === "肌肉")
    return (
      <g>
        {[-13, 0, 13].map((y) => (
          <g key={y} transform={shift(0, y)}>
            <rect x={-41} y={-5} width={82} height={10} rx={5} stroke={violet} fill={lilac} />
            {seq(7).map((i) => (
              <path key={i} d={"M" + (-30 + i * 10) + " -4v8"} stroke={violet} strokeWidth={1.8} />
            ))}
          </g>
        ))}
      </g>
    );
  if (kind === "表皮")
    return (
      <g>
        {seq(6).map((i) => (
          <g key={i} transform={shift(((i % 3) - 1) * 26, (i < 3 ? -1 : 1) * 11)}>
            <rect x={-12} y={-10} width={24} height={20} rx={5} stroke={green} fill={mint} />
            <ellipse rx={5} ry={3.5} fill={green} />
          </g>
        ))}
      </g>
    );
  return (
    <g>
      <circle r={21} stroke={gray} strokeDasharray="4 3" fill={mist} />
      <text y={7} fontSize={21}>
        ?
      </text>
    </g>
  );
}
function FateWindow() {
  const preset = usePreset();
  const [stage, setStage] = useState<(typeof stages)[number]>(preset === 2 ? "已决定" : "已特化"),
    [context, setContext] = useState<(typeof contexts)[number]>("表皮信号");
  const outcome = fate(stage, context);
  const results = contexts.map((env) => fate(stage, env));
  return (
    <Panel
      title="原来的位置还重要吗"
      caption="选定肌肉前体的发育阶段，比较它在三种环境中的最终去向。实线标出正在查看的路径。"
      reset={() => {
        setStage("已特化");
        setContext("表皮信号");
      }}
      controls={
        <>
          <Select label="开始观察的阶段" values={stages} value={stage} set={setStage} />
          <Seg showLabel label="比较的环境" values={contexts} value={context} set={setContext} />
          <Meters
            items={[
              ["本条路径的去向", outcome, ink],
              ["有效表皮信号下", results[2] === "肌肉" ? "仍为肌肉" : "转向表皮", violet],
            ]}
          />
        </>
      }
      chart={
        <Diagram h={257} label={stage + "。" + contexts.map((e, i) => e + "下" + results[i]).join("，")}>
          <text x={180} y={22} fontWeight={600}>
            起点 · {stage}
          </text>
          <g transform={shift(180, 55)}>
            {stage === "已分化" ? (
              <CellGlyph kind="肌肉" />
            ) : (
              <>
                <circle
                  r={20}
                  fill={stage === "未特化" ? mist : lilac}
                  stroke={stage === "已决定" ? violet : gray}
                  strokeWidth={stage === "已决定" ? 3 : 1.4}
                />
                <circle r={8} fill={stage === "未特化" ? gray : violet} />
              </>
            )}
          </g>
          {contexts.map((env, i) => {
            const x = 60 + 120 * i,
              on = context === env,
              color = on ? violet : gray;
            return (
              <g key={env}>
                <path
                  d={"M180 78V91H" + x + "V110"}
                  stroke={color}
                  fill="none"
                  strokeWidth={on ? 2.8 : 1.4}
                  strokeDasharray={on ? undefined : "5 5"}
                />
                <rect
                  x={x - 55}
                  y={111}
                  width={110}
                  height={141}
                  rx={12}
                  fill={on ? "white" : mist}
                  stroke={on ? violet : grid}
                  strokeWidth={on ? 2 : 1}
                />
                <text x={x} y={138} fill={color}>
                  {env}
                </text>
                <g transform={shift(x, 181)}>
                  <CellGlyph kind={results[i]} />
                </g>
                <text x={x} y={232} fontWeight={on ? 700 : 500}>
                  {results[i]}
                </text>
              </g>
            );
          })}
        </Diagram>
      }
      footer={
        <Result>
          <b>
            {stage} · {context} → {outcome}
          </b>
          。
          {stage === "未特化"
            ? "中性环境还看不出稳定倾向，原位信号可引导它走向肌肉。"
            : stage === "已特化"
              ? "中性环境下仍走向肌肉，但遇到有效表皮信号还可以改向。"
              : stage === "已决定"
                ? "换到能诱导其他前体形成表皮的环境后仍走向肌肉，此时可以尚无肌节。"
                : "肌节与收缩功能已经出现。"}{" "}
          这是给定两种诱导的理想命运模型。
        </Result>
      }
    />
  );
}

function PositionThreshold() {
  const preset = usePreset();
  const [front, setFront] = useState(100),
    [first, setFirst] = useState(70),
    [second, setSecond] = useState(40),
    [loc, setLoc] = useState(preset === 1 ? 30 : preset === 2 ? 31 : 45);
  const targets = [
    { name: "甲", value: first, color: violet },
    { name: "乙", value: second, color: green },
  ].map((t) => ({ ...t, edge: responseEdge(front, t.value) }));
  const at = signalAt(front, loc),
    active = targets.filter((t) => at >= t.value);
  const xf = (x: number) => 42 + 2.94 * x,
    yf = (y: number) => 157 - y * 1.22;
  const summary =
    active.length === 0 ? "均未启动" : active.length === 2 ? "甲、乙都启动" : "仅" + active[0].name + "启动";
  const edgeText = (x: number | null) => (x === null ? "无响应" : x === 0 ? "仅前端" : fmt(x, 1) + "%");
  return (
    <Panel
      title="把信号强度换成轴上位置"
      caption="移动读数线，比较信号与两条阈值。降低前端强度，看看表达域在哪一刻消失。"
      reset={() => {
        setFront(100);
        setFirst(70);
        setSecond(40);
        setLoc(45);
      }}
      controls={
        <>
          <Range label="距前端" min={0} max={100} value={loc} set={setLoc} unit="%" />
          <Range label="前端强度" min={0} max={100} value={front} set={setFront} />
          <Range label="甲的阈值" min={0} max={100} value={first} set={setFirst} />
          <Range label="乙的阈值" min={0} max={100} value={second} set={setSecond} />
          <Meters items={targets.map((t) => [t.name + "的后界", edgeText(t.edge), t.color])} />
        </>
      }
      chart={
        <>
          <Diagram
            h={278}
            label={
              "距前端 " +
              loc +
              "%，信号 " +
              fmt(at) +
              "，" +
              summary +
              "。甲的后界 " +
              edgeText(targets[0].edge) +
              "，乙的后界 " +
              edgeText(targets[1].edge)
            }
          >
            <text x={42} y={19} textAnchor="start">
              信号相对量
            </text>
            <text x={336} y={19} textAnchor="end" fontWeight={600}>
              读数 {fmt(at)}
            </text>
            {[0, 50, 100].map((t) => (
              <g key={t}>
                <path d={"M42 " + yf(t) + "H336"} stroke={grid} />
                <text x={35} y={yf(t) + 5} fill={gray} textAnchor="end">
                  {t}
                </text>
              </g>
            ))}
            <path d={"M42 " + yf(front) + "L336 157H42Z"} fill={sky} opacity={0.75} />
            <path d={"M42 " + yf(front) + "L336 157"} stroke={blue} strokeWidth={3.5} fill="none" />
            {targets.map(({ name, value, color, edge }, i) => {
              const y = 189 + 36 * i;
              return (
                <g key={name}>
                  <path
                    d={"M42 " + yf(value) + "H336"}
                    stroke={color}
                    strokeDasharray={i ? "3 5" : "9 4"}
                    strokeWidth={2}
                  />
                  <text x={19} y={y + 7} fill={color} fontWeight={600}>
                    {name}
                  </text>
                  <rect x={42} y={y - 9} width={294} height={18} rx={3} fill={mist} stroke={grid} />
                  {edge !== null && (
                    <>
                      <path
                        d={"M" + xf(edge) + " " + yf(value) + "V" + y}
                        stroke={color}
                        strokeDasharray="3 4"
                        strokeWidth={1.6}
                      />
                      <rect x={42} y={y - 9} width={2.94 * edge} height={18} rx={3} fill={color} />
                      <circle cx={xf(edge)} cy={y} r={5} fill={color} />
                      <circle cx={xf(edge)} cy={yf(value)} r={i ? 4 : 6} fill={color} stroke="white" />
                    </>
                  )}
                </g>
              );
            })}
            <path d={"M" + xf(loc) + " 28V240"} stroke={ink} strokeWidth={1.8} />
            <circle cx={xf(loc)} cy={yf(at)} r={5} fill={ink} stroke="white" strokeWidth={1.5} />
            <text x={42} y={266}>
              前端
            </text>
            <text x={189} y={266}>
              50%
            </text>
            <text x={336} y={266}>
              后端
            </text>
          </Diagram>
          <p>实斜线是输入，长虚线为甲、短虚线为乙。下方两条带画出达标范围，圆点为后界。</p>
        </>
      }
      footer={
        <Result>
          在轴长 {loc}% 处，信号为 <b>{fmt(at)}</b>，{summary}。
          {first === second
            ? "两条阈值重合，表达区完全一致。"
            : targets.some((t) => t.edge === null)
              ? "超过前端最高值的阈值在全轴都达不到。"
              : "阈值越低，表达域可延伸得越远。"}{" "}
          采用线性下降和达到即启动的教学规则，阈值为零时全轴满足，不推断细胞已决定。
        </Result>
      }
    />
  );
}

function Segments() {
  const preset = usePreset();
  const [mode, setMode] = useState<(typeof patterns)[number]>(preset === 2 ? "交替缺失" : "连片缺失"),
    [gap, setGap] = useState(4),
    [parity, setParity] = useState(0),
    [side, setSide] = useState(0);
  const idx = patterns.indexOf(mode),
    units = segmentMap(mode, [gap, parity, side][idx]);
  const n = units.filter((v) => v !== "缺失").length;
  const explanation = [
    "异常连在一片，对应间隙基因的宽区作用。",
    "每隔一段重复一次，提示成对规则层。",
    "每段边界都在，内部方向重复受损，提示体节极性层。",
  ][idx];
  return (
    <Panel
      title="沿前后轴看缺失的节律"
      caption="对照上排的 14 个参考单元，改变异常的范围或相位。每个单元的前、后部用实心和空心符号标记。"
      reset={() => {
        setMode("连片缺失");
        setGap(4);
        setParity(0);
        setSide(0);
      }}
      controls={
        <>
          <Select label="图样" values={patterns} value={mode} set={setMode} />
          {idx === 0 ? (
            <Range label="缺口起始单元" min={1} max={11} value={gap + 1} set={(v) => setGap(v - 1)} />
          ) : idx === 1 ? (
            <Seg
              showLabel
              label="缺少的单元"
              values={[0, 1]}
              value={parity}
              set={setParity}
              names={["奇数位", "偶数位"]}
            />
          ) : (
            <Seg
              showLabel
              label="每段失去的部分"
              values={[0, 1]}
              value={side}
              set={setSide}
              names={["后部", "前部"]}
            />
          )}
          <Meters
            items={[
              ["仍有结构的单元", n + " / 14", green],
              ["完整单元", units.filter((v) => v === "完整").length + " / 14", violet],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={228}
          label={
            mode +
            "。" +
            (idx === 0
              ? "第 " + (gap + 1) + " 到 " + (gap + 4) + " 单元缺失。"
              : idx === 1
                ? (parity ? "偶数" : "奇数") + "单元缺失。"
                : "每段" + units[0] + "。") +
            "有结构的单元共 " +
            n +
            " 个。"
          }
        >
          <text x={17} y={22} textAnchor="start">
            前端
          </text>
          <Arrow x={69} y={16} w={217} />
          <text x={343} y={22} textAnchor="end">
            后端
          </text>
          {["参考", "观察"].map((label, j) => (
            <g key={label} transform={shift(0, 41 + j * 88)}>
              <text x={14} y={13} textAnchor="start" fill={gray}>
                {label}
              </text>
              {units.map((unit, i) => {
                const type = j === 0 ? "完整" : unit,
                  missing = type === "缺失";
                return (
                  <g key={i} transform={shift(24 + i * 24, 26)}>
                    <rect
                      x={-11}
                      y={0}
                      width={22}
                      height={41}
                      rx={6}
                      fill={missing ? "white" : mint}
                      stroke={missing ? gray : green}
                      strokeDasharray={missing ? "3 3" : undefined}
                    />
                    {!missing && type !== "后部保留" && <path d="M-9 26V15L-2 20.5Z" fill={ink} />}
                    {!missing && type !== "前部保留" && (
                      <circle cx={5} cy={20.5} r={3.7} fill="white" stroke={violet} strokeWidth={1.8} />
                    )}
                    {missing && <path d="M-4 20H4" stroke={gray} strokeWidth={2} />}
                  </g>
                );
              })}
            </g>
          ))}
          <text x={180} y={219} fill={gray}>
            左侧实三角为前部，右侧空圆为后部
          </text>
        </Diagram>
      }
      footer={
        <Result>
          {idx === 0
            ? "第 " + (gap + 1) + " 至 " + (gap + 4) + " 单元一起缺失。"
            : idx === 1
              ? (parity ? "偶数" : "奇数") + "位共缺 7 个单元。"
              : "每段均为" + units[0] + "。"}
          {explanation} 示意单元只表示重复尺度，早期副体节边界与形态体节有错位。
        </Result>
      }
    />
  );
}

function FlyHalf({ legs, wings }: { legs: boolean; wings: boolean }) {
  return (
    <g stroke={ink} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {legs ? (
        <g stroke={violet} strokeWidth={3}>
          <path d="M12 53L29 32L55 17L79 28L84 21" />
          <path d="M29 32L34 36M54 17L55 11M66 22L67 16" strokeWidth={1.7} />
        </g>
      ) : (
        <g stroke={violet}>
          <path d="M11 51Q13 34 29 26L32 13" />
          <ellipse cx={27} cy={25} rx={5} ry={8} fill={lilac} />
          <path d="M30 18L43 9M34 15L39 18" strokeWidth={1.4} />
        </g>
      )}
      {["M18 86 L51 72 L64 49 L89 48", "M21 108 L69 106 L89 83 L105 88", "M18 133 L59 159 L71 208 L93 222"].map(
        (d, i) => (
          <path key={i} d={d} stroke={gray} strokeWidth={3} />
        ),
      )}
      {wings ? (
        <g transform="translate(16 132) rotate(11)">
          <Wing tone={amber} shade={honey} />
        </g>
      ) : (
        <g stroke={amber}>
          <path d="M18 138L46 156" strokeWidth={4} />
          <ellipse cx={49} cy={158} rx={7} ry={10} transform="rotate(-52 49 158)" fill={honey} />
        </g>
      )}
      <g transform="translate(21 105) rotate(-17)">
        <Wing tone={blue} shade={sky} />
      </g>
    </g>
  );
}
function Wing({ tone, shade }: { tone: string; shade: string }) {
  return (
    <g stroke={tone} strokeWidth={1.9} fill="none">
      <path d="M0 0Q25 -6 79 21C116 43 100 70 73 67Q33 62 0 0Z" fill={shade} fillOpacity={0.92} />
      <path d="M0 0L78 28L98 46M0 0L59 43Q69 46 94 56M59 43L78 28M36 26L49 18" strokeWidth={1.2} />
    </g>
  );
}
function BodyIdentity() {
  const preset = usePreset();
  const [head, setHead] = useState("触角"),
    [thorax, setThorax] = useState(preset === 2 ? "翅样" : "平衡棒");
  const legs = head === "腿样",
    wings = thorax === "翅样",
    parts = bodyParts(legs, wings);
  return (
    <Panel
      title="同一体节，换一种附肢"
      caption="切换两份虚构的体区身份记录。把附肢沿连线追溯到原位置，比较胸节与翅的数量。"
      reset={() => {
        setHead("触角");
        setThorax("平衡棒");
      }}
      controls={
        <>
          <Seg showLabel label="头部附肢" values={["触角", "腿样"]} value={head} set={setHead} />
          <Seg showLabel label="第三胸节附肢" values={["平衡棒", "翅样"]} value={thorax} set={setThorax} />
          <Meters
            items={[
              ["胸节数", "3 节", ink],
              ["翅及翅样附肢", parts.wingPairs + " 对", blue],
              ["平衡棒", parts.halterePairs + " 对", amber],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={275}
          label={
            "果蝇背面示意，头部为" + parts.head + "，第二胸节有翅，第三胸节有" + parts.third + "，共三个胸节。"
          }
        >
          <g transform="translate(180 0)">
            <ellipse cy={190} rx={32} ry={57} fill={honey} stroke={gray} strokeWidth={2} />
            {[158, 176, 194, 212, 230].map((y, i) => (
              <path
                key={y}
                d={
                  "M" +
                  -[25, 30, 31, 29, 21][i] +
                  " " +
                  y +
                  "Q0 " +
                  (y + 12) +
                  " " +
                  [25, 30, 31, 29, 21][i] +
                  " " +
                  y
                }
                fill="none"
                stroke={amber}
                strokeWidth={3}
              />
            ))}
            {[1, -1].map((side) => (
              <g key={side} transform={"scale(" + side + " 1)"}>
                <FlyHalf legs={legs} wings={wings} />
              </g>
            ))}
            <ellipse cy={55} rx={30} ry={21} fill={lilac} stroke={violet} strokeWidth={2} />
            {[-1, 1].map((side) => (
              <ellipse key={side} cx={side * 23} cy={55} rx={8} ry={14} fill={violet} />
            ))}
            {[86, 111, 137].map((y, i) => (
              <g key={y} transform={shift(0, y)}>
                <rect
                  x={i === 1 ? -28 : -23}
                  y={-12}
                  width={i === 1 ? 56 : 46}
                  height={25}
                  rx={10}
                  stroke={[gray, blue, amber][i]}
                  strokeWidth={1.6}
                  fill={[mist, sky, honey][i]}
                />
                <text y={6} fontWeight={600}>
                  T{i + 1}
                </text>
              </g>
            ))}
          </g>
          <text x={8} y={26} fill={violet} textAnchor="start">
            {parts.head}
          </text>
          <path
            d={legs ? "M86 20L104 23" : "M53 21H134L150 25"}
            stroke={violet}
            fill="none"
            strokeDasharray="3 3"
          />
          <text x={342} y={66} textAnchor="end" fill={blue}>
            翅
          </text>
          <path d="M334 75L288 108" stroke={blue} strokeDasharray="3 3" />
          <path
            d={wings ? "M258 199L284 248" : "M233 161L287 237V248"}
            fill="none"
            stroke={amber}
            strokeDasharray="4 3"
          />
          <text x={287} y={267} fill={amber}>
            {parts.third}
          </text>
        </Diagram>
      }
      footer={
        <Result>
          从前到后仍有 T1、T2、T3 三个胸节。
          {legs ? "触角位置出现腿样结构，符合 Antp 异位活动的经典图样。" : "头部保留触角。"}
          {wings
            ? "T3 出现 T2 式翅样结构，符合 Ubx 相关的后胸身份变化。"
            : "T3 的平衡棒与 T2 的翅可以分别定位。"}{" "}
          外形能提示调控层次，不能唯一确定变异。
        </Result>
      }
    />
  );
}

const organTones: Record<Organ, string> = { 萼片: green, 花瓣: violet, 雄蕊: amber, 心皮: blue };
export function FloralOrgan({ kind }: { kind: Organ }) {
  const color = organTones[kind];
  return (
    <g stroke={color} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round">
      {kind === "萼片" ? (
        <>
          <path d="M0 15Q-22 -3 0 -18Q22 -3 0 15Z" fill={mint} />
          <path d="M0 12V-12M0 3L6 -3M0 -2L-5 -7" strokeWidth={1.2} fill="none" />
        </>
      ) : kind === "花瓣" ? (
        <>
          <path d="M0 15C-39 5 -29 -23 0 -12C29 -23 39 5 0 15Z" fill={lilac} />
          <path d="M0 12L-11 -3M0 12L11 -3" strokeWidth={1.2} fill="none" />
        </>
      ) : kind === "雄蕊" ? (
        <>
          <path d="M0 15Q6 6 0 -4" fill="none" strokeWidth={2.7} />
          <ellipse cx={-5} cy={-7} rx={5} ry={8} fill={honey} />
          <ellipse cx={5} cy={-7} rx={5} ry={8} fill={honey} />
        </>
      ) : (
        <>
          <path d="M-3 -8C-3 -2 -12 1 -10 9Q0 19 10 9C12 1 3 -2 3 -8Z" fill={sky} />
          <path d="M0 9V-12M-6 -16Q0 -10 6 -16" fill="none" strokeWidth={2.5} />
        </>
      )}
    </g>
  );
}
function FlowerIdentity() {
  const preset = usePreset();
  const [variant, setVariant] = useState<FlowerState>(preset === 2 ? "缺 B" : "完整"),
    [focus, setFocus] = useState(1);
  const whorls = floralWhorls(variant),
    current = whorls[focus],
    rings = ["一", "二", "三", "四"],
    sizes = [106, 74, 45, 18];
  const states = whorls.map((w) => w.organ).join("、");
  return (
    <Panel
      title="从花萼到心皮的四轮身份"
      caption="切换 ABC 功能组合，选择一轮查看器官。虚线圈标出当前轮，图中只表示身份，不表示器官数量。"
      reset={() => {
        setVariant("完整");
        setFocus(1);
      }}
      controls={
        <>
          <Select label="经典模型的功能状态" values={flowerVariants} value={variant} set={setVariant} />
          <Seg
            showLabel
            label="由外向内查看"
            values={[0, 1, 2, 3]}
            names={["一", "二", "三", "四"]}
            value={focus}
            set={setFocus}
          />
          <Meters
            items={[
              ["当前组合", current.code, ink],
              ["器官身份", current.organ, organTones[current.organ]],
              ["身份改变", whorls.filter((w) => w.changed).length + " 轮", violet],
            ]}
          />
        </>
      }
      chart={
        <>
          <Diagram
            h={268}
            label={
              "由外向内为" +
              states +
              "。第" +
              rings[focus] +
              "轮为 " +
              current.code +
              "，形成" +
              current.organ +
              "。"
            }
          >
            <g transform="translate(128 134)">
              <circle r={sizes[focus]} fill="none" stroke={lilac} strokeWidth={focus === 3 ? 24 : 30} />
              {whorls.map(({ organ }, i) => {
                const n = i === 3 ? 3 : 5;
                return (
                  <g key={i}>
                    {seq(n).map((j) => (
                      <g
                        key={j}
                        transform={
                          "rotate(" +
                          ((360 * j) / n + 36 * (i % 2)) +
                          ") translate(0 " +
                          -sizes[i] +
                          ") scale(" +
                          [1, 0.92, 0.79, 0.57][i] +
                          ")"
                        }
                      >
                        <FloralOrgan kind={organ} />
                      </g>
                    ))}
                  </g>
                );
              })}
              <circle
                r={sizes[focus] + [19, 16, 14, 11][focus]}
                fill="none"
                stroke={ink}
                strokeWidth={1.7}
                strokeDasharray="4 5"
              />
              <circle r={4} fill={green} />
            </g>
            {whorls.map(({ organ, code }, i) => (
              <g key={i} transform={shift(306, 36 + 64 * i)}>
                <rect
                  x={-48}
                  y={-29}
                  width={96}
                  height={59}
                  rx={9}
                  fill={i === focus ? "white" : "none"}
                  stroke={i === focus ? ink : "none"}
                  strokeWidth={1.6}
                />
                <text y={-6} fill={gray}>
                  第{rings[i]}轮 {code}
                </text>
                <text y={18} fill={organTones[organ]} fontWeight={650}>
                  {organ}
                </text>
              </g>
            ))}
          </Diagram>
          <div className="table-wrap">
            <table className="study-table development-table" aria-label="四轮中的功能分布">
              <thead>
                <tr>
                  <th>功能</th>
                  {rings.map((r) => (
                    <th key={r} scope="col">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {["A", "B", "C"].map((key, j) => (
                  <tr key={key}>
                    <th scope="row">{key}</th>
                    {whorls.map((w, i) => (
                      <td
                        key={i}
                        style={{
                          backgroundColor: w.code.includes(key) ? [mint, lilac, sky][j] : "white",
                          color: ink,
                        }}
                      >
                        {w.code.includes(key) ? key : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      }
      footer={
        <Result>
          第{rings[focus]}轮由 <b>{current.code}</b> 指向 <b>{current.organ}</b>，
          {current.changed ? "通常这里是" + floralWhorls("完整")[focus].organ + "。" : "与正常轮次相同。"}
          {variant === "缺 A"
            ? "A 对 C 的限制解除，C 扩展到外两轮。"
            : variant === "缺 C"
              ? "A 扩展到内两轮。真实缺 C 的花还可能继续形成新轮次，这里只读前四轮。"
              : variant === "缺 B"
                ? "中间两轮失去 B，分别只剩 A 与 C。"
                : "A 和 C 分管外两轮与内两轮，B 跨在中间两轮。"}{" "}
          采用经典 ABC 简化模型，其他必要功能视为齐全。
        </Result>
      }
    />
  );
}

function NeighborSignals() {
  const preset = usePreset();
  const [which, setWhich] = useState("Z1.ppp"),
    [center, setCenter] = useState(6),
    [lateral, setLateral] = useState(preset === 2 ? "缺少" : "存在");
  const on = lateral === "存在",
    cells = vulvaPattern(center, on),
    cx = 30 + 60 * (center - 3);
  const ac = which === "Z1.ppp" ? "Z4.aaa" : "Z1.ppp";
  const summary = cells.map((c) => c.identity).join("、");
  return (
    <Panel
      title="谁先收到哪一路信号"
      caption="先比较两位锚细胞候选者，再平移假想的诱导中心。观察直接信号与邻居信号各影响哪些位置。"
      reset={() => {
        setWhich("Z1.ppp");
        setCenter(6);
        setLateral("存在");
      }}
      controls={
        <>
          <Seg
            showLabel
            label="接收 LIN-12 较强的候选者"
            values={["Z1.ppp", "Z4.aaa"]}
            value={which}
            set={setWhich}
          />
          <Range
            label="直接诱导中心"
            min={4}
            max={7}
            value={center}
            set={setCenter}
            display={"P" + center + ".p"}
          />
          <Seg
            showLabel
            label="来自初级前体的侧向信号"
            values={["存在", "缺少"]}
            value={lateral}
            set={setLateral}
          />
          <Meters
            items={[
              ["锚细胞", ac, green],
              ["模型判定为次级", cells.filter((c) => c.identity === "次级").length + " 个", violet],
            ]}
          />
        </>
      }
      chart={
        <Diagram
          h={279}
          label={ac + " 成为锚细胞，" + which + " 成为腹侧子宫前体。P3.p 至 P8.p 依次为" + summary}
        >
          {["Z1.ppp", "Z4.aaa"].map((name, i) => {
            const active = name === ac;
            return (
              <g key={name} transform={shift(87 + 186 * i, 34)}>
                <rect
                  x={-77}
                  y={-28}
                  width={154}
                  height={60}
                  rx={15}
                  fill={active ? mint : mist}
                  stroke={active ? green : gray}
                  strokeWidth={1.6}
                />
                <text y={-5} fontWeight={650}>
                  {name}
                </text>
                <text y={20} fill={active ? green : gray}>
                  {active ? "锚细胞" : "腹侧子宫前体"}
                </text>
              </g>
            );
          })}
          <path
            d={"M" + (ac === "Z1.ppp" ? 87 : 273) + " 67Q180 94 " + cx + " 102"}
            fill="none"
            stroke={green}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <g transform={shift(cx, 117)}>
            <ellipse rx={37} ry={17} fill={mint} stroke={green} strokeWidth={1.8} />
            <text y={6} fill={green}>
              LIN-3
            </text>
            <path d="M0 19V52M-6 46L0 52L6 46" stroke={green} strokeWidth={3} fill="none" />
            {[-1, 1].map((sign) => (
              <g key={sign} transform={"scale(" + sign + " 1)"}>
                <path
                  d="M14 61Q35 12 59 53"
                  fill="none"
                  stroke={on ? violet : gray}
                  strokeDasharray={on ? undefined : "3 5"}
                  strokeWidth={2.5}
                />
                {on ? (
                  <path d="M49 49L60 54L60 42" stroke={violet} fill="none" strokeWidth={2} />
                ) : (
                  <path d="M31 33L42 44M42 33L31 44" stroke={gray} strokeWidth={2} />
                )}
              </g>
            ))}
          </g>
          {cells.map(({ cell, d, identity }, i) => (
            <g key={cell} transform={shift(30 + i * 60, 201)}>
              <rect
                x={-27}
                y={-24}
                width={54}
                height={48}
                rx={d === 0 ? 21 : 9}
                fill={d === 0 ? mint : d === 1 && on ? lilac : mist}
                stroke={d === 0 ? green : d === 1 && on ? violet : gray}
                strokeWidth={1.8}
                strokeDasharray={identity === "待定" ? "4 3" : undefined}
              />
              <text y={6} fontWeight={d < 2 ? 650 : 500}>
                {identity}
              </text>
              <text y={47} fill={gray}>
                P{cell}.p
              </text>
            </g>
          ))}
          <text x={180} y={274} fill={gray}>
            直箭头为诱导，弧线为侧向输入
          </text>
        </Diagram>
      }
      footer={
        <Result>
          较强的 LIN-12 接收使 {which} 偏向腹侧子宫前体，{ac} 成为锚细胞。第二阶段 <b>P{center}.p</b>{" "}
          受最强直接诱导。
          {on ? "左右邻居经侧向信号成为次级。" : "邻居缺少侧向输入，单凭距离无法确定命运，故留作待定。"}
          典型中心为 P6.p，移动中心只为比较位置，远处假定为三级。
        </Result>
      }
    />
  );
}

function EyeNetwork() {
  const preset = usePreset();
  const [pulse, setPulse] = useState("有"),
    [competence, setCompetence] = useState("可响应"),
    [feedback, setFeedback] = useState(preset === 2 ? "缺少" : "保留"),
    [step, setStep] = useState(2);
  const trace = eyeTrace(pulse === "有", competence === "可响应", feedback === "保留");
  const state = trace[step],
    can = competence === "可响应",
    loop = feedback === "保留";
  const explanation =
    pulse === "无"
      ? "没有起始输入，网络维持关闭。"
      : step === 0
        ? "短暂输入只先点亮上游，下一步才读取下游。"
        : !can
          ? "上游输入曾经出现，但当前组织缺少响应条件。"
          : loop
            ? "下游活动回到上游，在这条简化规则中，短脉冲可留下持续活动。"
            : step === 1
              ? "下游短暂开启，失去反馈后上游已关闭。"
              : "没有反馈，下游的一次响应也已消退。";
  return (
    <Panel
      title="一次输入能否留下持续响应"
      caption="改变组织的响应能力与反馈，再逐步读出状态。上图显示当前一步，下图同时保留五个时点。"
      reset={() => {
        setPulse("有");
        setCompetence("可响应");
        setFeedback("保留");
        setStep(2);
      }}
      controls={
        <>
          <Seg showLabel label="第 0 步的启动脉冲" values={["有", "无"]} value={pulse} set={setPulse} />
          <Seg
            showLabel
            label="组织条件"
            values={["可响应", "不可响应"]}
            value={competence}
            set={setCompetence}
          />
          <Seg showLabel label="正反馈" values={["保留", "缺少"]} value={feedback} set={setFeedback} />
          <Range label="观察时点" min={0} max={4} value={step} set={setStep} unit="步" />
        </>
      }
      chart={
        <Diagram
          h={274}
          label={
            "第 " +
            step +
            " 步，上游" +
            (state.up ? "开" : "关") +
            "，下游" +
            (state.down ? "开" : "关") +
            "。" +
            explanation
          }
        >
          <path
            d="M281 69V24H80V63L74 55M80 63L86 55"
            stroke={loop ? violet : gray}
            strokeDasharray={loop ? undefined : "4 6"}
            fill="none"
            strokeWidth={2.6}
          />
          <rect x={123} y={7} width={115} height={31} rx={7} fill={loop ? lilac : mist} />
          <text x={180} y={29} fill={loop ? violet : gray}>
            {loop ? "正反馈" : "无反馈"}
          </text>
          {[state.up, state.down].map((open, i) => (
            <g key={i} transform={shift(80 + i * 200, 97)}>
              <rect
                x={-69}
                y={-30}
                rx={15}
                width={138}
                height={66}
                fill={open ? (i ? mint : lilac) : "white"}
                stroke={open ? (i ? green : violet) : gray}
                strokeWidth={2}
              />
              <text y={-5} fontWeight={600}>
                {i ? "so / eya" : "toy / ey"}
              </text>
              <text y={21}>
                {i ? "下游" : "上游"} · {open ? "开" : "关"}
              </text>
            </g>
          ))}
          {can ? (
            <Arrow x={154} y={100} w={53} color={green} />
          ) : (
            <path d="M167 89L193 111M167 111L193 89" stroke={amber} strokeWidth={3} />
          )}
          <path d="M10 149H350" stroke={grid} />
          <text x={40} y={181}>
            时点
          </text>
          <text x={40} y={216}>
            上游
          </text>
          <text x={40} y={255}>
            下游
          </text>
          {trace.map((e, i) => (
            <g key={i} transform={shift(103 + i * 55, 0)}>
              {i === step && (
                <rect
                  x={-24}
                  y={157}
                  width={48}
                  height={114}
                  rx={11}
                  stroke={ink}
                  fill="white"
                  strokeWidth={1.7}
                />
              )}
              <text y={181}>{i}</text>
              {[e.up, e.down].map((v, j) => (
                <g key={j} transform={shift(0, 210 + j * 38)}>
                  <circle r={17} fill={v ? (j ? green : violet) : mist} />
                  <text y={6} fill={v ? "white" : gray}>
                    {v ? "开" : "关"}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </Diagram>
      }
      footer={
        <Result>
          <b>第 {step} 步</b>，{explanation}{" "}
          每步先由上一步的上游活动和组织条件决定下游，再由新下游与反馈决定本步上游。节点合并表示调控层次，开关不等同于已有完整复眼或视觉功能。
        </Result>
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C15-U01": EggContents,
  "C15-U02": Variegation,
  "C15-U03": FungalInheritance,
  "C15-U04": Nucleoids,
  "C15-U05": Fertility,
  "C15-U06": Thresholds,
  "C15-U07": Snails,
  "C15-U08": MaternalAxis,
  "C16-U01": Cleavage,
  "C16-U02": FateWindow,
  "C16-U03": PositionThreshold,
  "C16-U04": Segments,
  "C16-U05": BodyIdentity,
  "C16-U06": FlowerIdentity,
  "C16-U07": NeighborSignals,
  "C16-U08": EyeNetwork,
};
