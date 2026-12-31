import { usePreset } from "./compare.tsx";
import { useState, type ReactNode } from "react";
import { Panel, Seg, Range, Select, Meters, ink, green, violet, amber, blue, gray, grid } from "./ui.tsx";
import { Figure } from "./figures.tsx";
import { percent, seq, seeded } from "./math.ts";
import {
  arm,
  changes,
  deletion,
  division,
  dosage,
  errors,
  flyGametes,
  flyResult,
  genomes,
  inheritance,
  insertion,
  movedSegments,
  inversion,
  inversions,
  karyotype,
  nondisjunction,
  pBands,
  ploidy,
  qBands,
  reference,
  robChoices,
  robertsonian,
  segregation,
  sexOutcome,
  sexSystem,
  translocated,
  unequal,
  type FlyCross,
  type Inheritance,
  type System,
} from "./chromosome-math.ts";

const mint = "#e0f3ed",
  lilac = "#eeeafa",
  sky = "#e5eefc",
  sand = "#f9ecdf",
  wash = "#f1f3f8";
const xSteps = [0, 1, 2] as const;
const sexes = ["果蝇", "人类", "鸟类", "蝗虫", "西方蜜蜂"] as const;
const patterns = ["X 隐性", "X 显性", "Y 连锁"] as const;

function Canvas({ label, h, children }: { label: string; h: number; children: ReactNode }) {
  return (
    <Figure label={label} h={h} w={360}>
      <g fontSize={18} fontWeight={520}>
        {children}
      </g>
    </Figure>
  );
}
function Result({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-atomic="true">
      {children}
    </div>
  );
}
function Line({
  d,
  color = grid,
  dotted = false,
  width = 2,
}: {
  d: string;
  color?: string;
  dotted?: boolean;
  width?: number;
}) {
  return (
    <path
      d={d}
      stroke={color}
      strokeWidth={width}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dotted ? "4 5" : undefined}
    />
  );
}
function Box({
  x,
  y,
  w,
  h = 34,
  tone = ink,
  bg = "white",
  children,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  tone?: string;
  bg?: string;
  children: ReactNode;
}) {
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={9} fill={bg} stroke={tone} strokeWidth={1.3} />
      <text x={x} y={y + 6} fill={tone} fontWeight={600}>
        {children}
      </text>
    </g>
  );
}

// A chromosome has one waist even when two stained chromatids are shown.
export function Rod({
  x,
  y,
  h = 46,
  tone,
  paired = false,
  mark = false,
}: {
  x: number;
  y: number;
  h?: number;
  tone: string;
  paired?: boolean;
  mark?: boolean;
}) {
  const width = h > 60 ? 9 : h > 35 ? 6 : 4;
  const spread = paired ? h * 0.12 : 0;
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      {(paired ? [-1, 1] : [1]).map((side) => {
        const dx = spread * side;
        return (
          <g key={side}>
            <Line
              color={tone}
              width={width}
              d={
                "M" +
                dx +
                " " +
                -h * 0.46 +
                " Q" +
                dx +
                " " +
                -h * 0.22 +
                " 0 " +
                -h * 0.06 +
                " Q" +
                -dx +
                " " +
                h * 0.17 +
                " " +
                -dx +
                " " +
                h * 0.47
              }
            />
            {mark && (
              <circle
                cx={dx * 0.91}
                cy={-h * 0.31}
                r={width * 0.6}
                fill="white"
                stroke={tone}
                strokeWidth={2}
              />
            )}
          </g>
        );
      })}
      <circle cy={-h * 0.06} r={width * 0.55} fill={tone} stroke="white" strokeWidth={1.2} />
    </g>
  );
}
const origin = (a: string) => (a === a.toUpperCase() ? green : violet);

function Homologues() {
  const preset = usePreset();
  const [pairs, setPairs] = useState(3),
    [stage, setStage] = useState(preset === 1 ? 0 : 1);
  const [maternal, setM] = useState("A"),
    [paternal, setP] = useState("a");
  const genotype = [maternal, paternal].sort().join("");
  const copies = stage + 1;
  return (
    <Panel
      title="一对同源体的两种计数"
      caption="改变染色体对数和复制状态。白色圆点标出第 1 对上的同一个基因座。"
      reset={() => {
        setPairs(3);
        setStage(1);
        setM("A");
        setP("a");
      }}
      chart={
        <>
          <Canvas
            h={249}
            label={pairs + " 对同源染色体，基因型 " + genotype + "，每条含 " + copies + " 个 DNA 双链分子"}
          >
            <text x={42} y={81} fill={green}>
              母源
            </text>
            <text x={42} y={186} fill={violet}>
              父源
            </text>
            <Line d="M10 127H349" dotted />
            {seq(pairs).map((i) => {
              const x = 74 + ((i + 0.5) * 280) / pairs;
              return (
                <g key={i}>
                  <rect
                    x={x - 31}
                    y={29}
                    width={62}
                    height={206}
                    rx={24}
                    fill={i === 0 ? sky : "white"}
                    stroke={i === 0 ? blue : grid}
                  />
                  <text x={x} y={20} fill={i === 0 ? blue : gray}>
                    {i + 1} 号
                  </text>
                  {[maternal, paternal].map((allele, j) => (
                    <g key={j}>
                      <Rod
                        x={x}
                        y={69 + 104 * j}
                        h={57 - 7 * i}
                        paired={!!stage}
                        tone={j ? violet : green}
                        mark={!i}
                      />
                      {!i && (
                        <text x={x} y={118 + 104 * j} fill={j ? violet : green} fontWeight={650}>
                          {allele.repeat(copies)}
                        </text>
                      )}
                    </g>
                  ))}
                </g>
              );
            })}
          </Canvas>
          <Meters
            items={[
              ["染色体", 2 * pairs + " 条", green],
              ["核 DNA", 2 * pairs * copies + " 个", violet],
              ["座位拷贝", 2 * copies + " 份", blue],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="同源染色体" value={pairs} set={setPairs} min={1} max={4} unit="对" />
          <Seg
            showLabel
            label="细胞周期"
            values={[0, 1]}
            names={["G₁ 期", "复制完成"]}
            value={stage}
            set={setStage}
          />
          <Seg showLabel label="母源 1 号" values={["A", "a"]} value={maternal} set={setM} />
          <Seg showLabel label="父源 1 号" values={["A", "a"]} value={paternal} set={setP} />
        </>
      }
      footer={
        <Result>
          基因型为 <b>{genotype}</b>，
          {maternal === paternal ? "两个亲本给了相同版本，仍是两条同源体。" : "两个版本分处一对同源体。"}
          {stage
            ? "复制后，字母的重复只表示 DNA 拷贝，每条母、父源染色体各带两条姐妹。着丝粒尚未分离，染色体数不变。"
            : "每条染色体只含一个双链 DNA 分子。"}
          这里只统计核染色体，忽略突变和交换。
        </Result>
      }
    />
  );
}

function Cell({
  x,
  y,
  genes,
  paired,
  w = 148,
}: {
  x: number;
  y: number;
  genes: string;
  paired: boolean;
  w?: number;
}) {
  return (
    <g transform={"translate(" + x + " " + y + ")"}>
      <rect x={-w / 2} y={-45} width={w} height={90} rx={37} fill="white" stroke={blue} strokeWidth={1.6} />
      {[...genes].map((a, i) => {
        const dx = (i - (genes.length - 1) / 2) * Math.min(37, (w - 10) / genes.length);
        return (
          <g key={i}>
            <Rod x={dx} y={-10} h={a.toUpperCase() === "A" ? 41 : 29} tone={origin(a)} paired={paired} />
            <text x={dx} y={32} fill={origin(a)} fontWeight={650}>
              {a}
            </text>
          </g>
        );
      })}
    </g>
  );
}
function Division() {
  const preset = usePreset();
  const [path, setPath] = useState("减数分裂"),
    [stage, setStage] = useState(preset === 2 ? 3 : 2),
    [orientation, orient] = useState(0);
  const meiosis = path === "减数分裂";
  const { cells, c, dna, chromosomes, ploidy: sets, copied, pole } = division(meiosis, stage, !!orientation);
  const phases = meiosis ? ["G₁ 期", "复制后", "减Ⅰ后", "减Ⅱ后"] : ["G₁ 期", "复制后", "有丝分裂后"];
  const description =
    stage === 0
      ? "每条染色体含一个 DNA 分子，两套合计 2C。"
      : stage === 1
        ? "复制后姐妹仍相连，DNA 已加倍。"
        : !meiosis
          ? "姐妹分离，每个子细胞都保留同源双方。"
          : stage === 2
            ? "同源体分离，姐妹仍成对。每个次级细胞的 DNA 与 G₁ 等量，但只有一套染色体。"
            : "姐妹分离，四个产物各保留一套。第二轮分裂前没有再次复制。";
  return (
    <Panel
      title="追踪两轮分离"
      caption="按阶段查看同一个细胞的后代。大写标母源，小写标父源，长、短两对分别带 A 和 B 座位。"
      reset={() => {
        setPath("减数分裂");
        setStage(2);
        orient(0);
      }}
      chart={
        <>
          <Canvas
            h={258}
            label={
              phases[stage] +
              "，" +
              cells.length +
              " 个细胞，标记为 " +
              cells.join("、") +
              "。每个细胞 " +
              chromosomes +
              " 条染色体，" +
              c +
              "C"
            }
          >
            {cells.length === 1 ? (
              <>
                <text x={180} y={27} fill={gray}>
                  一个细胞 · {phases[stage]}
                </text>
                <Cell x={180} y={109} genes="AaBb" paired={copied} w={202} />
                <Line d="M67 179H293" dotted />
                <text x={180} y={213} fill={blue}>
                  {copied ? "姐妹相连，仍为 2n" : "两对同源体，尚未复制"}
                </text>
              </>
            ) : (
              <>
                {stage === 2 ? (
                  <Cell x={180} y={52} genes={meiosis ? pole[0] + pole[1] : "AaBb"} paired w={189} />
                ) : (
                  pole.map((p, i) => <Cell key={p} x={90 + i * 180} y={52} genes={p} paired w={125} />)
                )}
                {cells.map((g, i) => {
                  const x = ((i + 0.5) * 360) / cells.length;
                  const parent = cells.length === 2 ? 180 : i < 2 ? 90 : 270;
                  return (
                    <g key={i}>
                      <Line color={gray} d={"M" + parent + " 98 Q" + parent + " 113 " + x + " 127"} />
                      <Cell x={x} y={180} genes={g} paired={copied} w={cells.length === 2 ? 148 : 84} />
                    </g>
                  );
                })}
                <text x={180} y={248} fill={gray}>
                  {phases[stage]} · 下排每个细胞单独计数
                </text>
              </>
            )}
          </Canvas>
          <Meters
            items={[
              ["细胞数", cells.length + " 个"],
              ["每个细胞", sets + "＝" + chromosomes + " 条", green],
              ["核 DNA 分子", dna + " 个", blue],
              ["核 DNA 含量", c + "C", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Seg
            label="分裂方式"
            values={["减数分裂", "有丝分裂"]}
            value={path}
            set={(v) => {
              setPath(v);
              setStage(2);
            }}
          />
          <Select label="观察时点" values={seq(phases.length)} names={phases} value={stage} set={setStage} />
          {meiosis && (
            <Seg
              showLabel
              label="减Ⅰ时两条母源染色体"
              values={[0, 1]}
              names={["同极", "异极"]}
              value={orientation}
              set={(v) => {
                orient(v);
                if (stage < 2) setStage(2);
              }}
            />
          )}
        </>
      }
      footer={
        <Result>
          <b>{phases[stage]}</b>　{description}
          {meiosis && stage >= 2 ? "本次得到 " + pole.join(" 和 ") + " 两种组合。不同细胞可有不同取向。" : ""}
          本图固定 2n＝4，不计交换，只比较分裂完成后的产物。
        </Result>
      }
    />
  );
}

const flyTypes = ["red", "f1", "white", "secondary"] as const;
const flyNames = [
  "正交 · 纯红雌 × 白眼雄",
  "正交 F₁ · 红眼双亲",
  "反交 · 白眼雌 × 红眼雄",
  "次级 · 白眼 XXY 雌 × 红眼雄",
];
function FlyEvidence() {
  const preset = usePreset();
  const [cross, setCross] = useState<FlyCross>("white"),
    [egg, setEgg] = useState(preset === 1 ? 0 : 2),
    [sperm, setSperm] = useState(0);
  const { eggs, sperm: types } = flyGametes[cross];
  const child = flyResult(cross, egg, sperm);
  const explanation = !child.x
    ? "卵和精子都没有 X，无法取得 X 上的必需信息。"
    : child.x === 3
      ? "卵中两条 X 又遇到含 X 的精子。此类个体活力很低，不宜用存活计数直接推算卵的比例。"
      : child.rare && child.eye === "红眼"
        ? "唯一的红眼 X 来自父方。" +
          (child.y
            ? "Y 来自 XXY 母亲，次级例外雄蝇通常可育。"
            : "卵不含性染色体，初级例外雄蝇缺少 Y，通常不育。")
        : child.rare
          ? "两条白眼 X 同来自母亲，父亲只给 Y，因此没有显性红眼版本。"
          : child.eye === "红眼"
            ? "有一条 X⁺ 即可表现红眼。" +
              (child.sperm === "X⁺" ? "这次父亲传给了子代一条红眼 X。" : "这次红眼版本来自母亲。")
            : "没有 X⁺，母亲给的 Xʷ 得以表现。Y 不携带对应的眼色座位。";
  function change(v: FlyCross) {
    setCross(v);
    setEgg(v === "white" ? 2 : v === "secondary" ? 3 : 0);
    setSperm(0);
  }
  return (
    <Panel
      title="追查例外果蝇的 X"
      caption="选择一组亲本，再点选表格中的受精组合。横向比较精子，纵向比较卵。"
      reset={() => change("white")}
      chart={
        <>
          <div className="table-wrap">
            <table className="study-table chromosome-table">
              <thead>
                <tr>
                  <th scope="col">卵 ↓</th>
                  {types.map((s) => (
                    <th scope="col" key={s}>
                      精子 {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {eggs.map((e, i) => (
                  <tr key={e}>
                    <th scope="row">{e}</th>
                    {types.map((s, j) => {
                      const a = flyResult(cross, i, j);
                      return (
                        <td key={s}>
                          <button
                            type="button"
                            aria-pressed={i === egg && j === sperm}
                            aria-label={
                              a.type +
                              " " +
                              (a.eye ? a.result : a.x ? "活力低" : "无 X") +
                              "，" +
                              e +
                              " 卵与 " +
                              s +
                              " 精子" +
                              (a.eye ? "" : "，" + a.result)
                            }
                            onClick={() => {
                              setEgg(i);
                              setSperm(j);
                            }}
                          >
                            <b>{a.type}</b>
                            <span>{a.eye ? a.result : a.x ? "活力低" : "无 X"}</span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Meters
            items={[
              ["母源", child.egg, green],
              ["父源", child.sperm, violet],
              ["核型", child.type, blue],
              ["结果", child.result, amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select label="亲本组合" values={flyTypes} names={flyNames} value={cross} set={change} />
          <p>X⁺ 为红眼版本，Xʷ 为白眼版本。O 表示没有性染色体。</p>
          <p>
            {cross === "white"
              ? "母方两条 X 可偶尔一起进入同一个卵，另一类卵不带 X。"
              : cross === "secondary"
                ? "母方有额外的 Y，两条 X 同去一极时，另一个卵可只得 Y。"
                : "这里先看 X 正常分离时的组合。"}
          </p>
        </>
      }
      footer={
        <Result>
          <b>{child.rare ? "母方两条 X 同向分离" : "母方两条 X 分开"}</b>　{explanation}
          只列所选模型下可能的组合，各格不代表等概率。
        </Result>
      }
    />
  );
}

function SexSystems() {
  const preset = usePreset();
  const [system, choose] = useState<System>(preset === 2 ? "人类" : "果蝇"),
    [egg, setEgg] = useState(1),
    [sperm, setSperm] = useState(1);
  const { eggs, sperm: types } = sexSystem(system);
  const r = sexOutcome(system, egg, sperm);
  const mammal = system === "人类",
    bee = system === "西方蜜蜂";
  const xy = mammal || system === "果蝇";
  function change(v: System) {
    const sameXY = xy && (v === "果蝇" || v === "人类");
    choose(v);
    if (!sameXY) {
      setEgg(0);
      setSperm(0);
    }
  }
  function symbols(t: string, x: number, y: number, color: string) {
    if (bee)
      return t === "未受精" ? (
        <text x={x} y={y + 5} fill={gray}>
          无
        </text>
      ) : (
        <g>
          {seq(16).map((i) => (
            <rect
              key={i}
              x={x - 32 + (i % 8) * 8.5}
              y={y - 16 + Math.floor(i / 8) * 18}
              rx={3}
              width={6}
              height={14}
              fill={color}
            />
          ))}
        </g>
      );
    if (t === "O")
      return (
        <text x={x} y={y + 6} fill={gray}>
          O
        </text>
      );
    return (
      <g>
        {[...t].map((ch, i) => {
          const xx = x + (i - (t.length - 1) / 2) * 25;
          return (
            <g key={i}>
              <Rod x={xx} y={y - 7} tone={color} h={ch === "Y" || ch === "W" ? 20 : 31} />
              <text x={xx} y={y + 26} fill={color}>
                {ch}
              </text>
            </g>
          );
        })}
      </g>
    );
  }
  return (
    <Panel
      title="看两方各给了什么"
      caption="切换果蝇与人类时保留同一对配子。再换成鸟、蝗虫或蜜蜂，比较决定组合的来源。"
      reset={() => {
        choose("果蝇");
        setEgg(1);
        setSperm(1);
      }}
      chart={
        <>
          <Canvas
            h={250}
            label={system + "，母方 " + r.egg + "，父方 " + r.father + "，子代 " + r.type + "，" + r.outcome}
          >
            {[r.egg, r.father].map((t, i) => {
              const x = i ? 268 : 92,
                color = i ? violet : green;
              return (
                <g key={i}>
                  <text x={x} y={21} fill={color}>
                    {i ? "父方" : "母方"}
                  </text>
                  <ellipse
                    cx={x}
                    cy={69}
                    rx={56}
                    ry={37}
                    fill={i ? lilac : mint}
                    stroke={color}
                    strokeWidth={1.5}
                  />
                  {symbols(t, x, 69, color)}
                  <Line
                    d={"M" + x + " 107 V121 Q" + x + " 134 " + (i ? 214 : 146) + " 134 V146"}
                    color={color}
                    dotted={t === "未受精" || t === "O"}
                  />
                </g>
              );
            })}
            <rect x={82} y={147} width={196} height={72} rx={36} fill="white" stroke={blue} strokeWidth={2} />
            {symbols(r.egg, 139, 183, green)}
            {symbols(r.father, 221, 183, violet)}
            <text x={180} y={243} fill={blue}>
              {system} · {r.type}
            </text>
          </Canvas>
          <Meters
            items={[
              [bee ? "子代条数" : "性染色体", r.type, blue],
              ["模型预测", r.outcome, green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select label="性别决定系统" values={sexes} value={system} set={change} />
          {eggs.length > 1 ? (
            <Seg showLabel label="卵携带" values={seq(eggs.length)} names={eggs} value={egg} set={setEgg} />
          ) : (
            <p>卵均带 {r.egg}。</p>
          )}
          {types.length > 1 ? (
            <Seg
              showLabel
              label={bee ? "父方贡献" : "精子携带"}
              values={seq(types.length)}
              names={bee ? ["未受精", "受精"] : types}
              value={sperm}
              set={setSperm}
            />
          ) : (
            <p>精子均带 Z。</p>
          )}
          {xy && <small>XX 和 O 卵表示母方 X 异常分离。O 表示不带性染色体。</small>}
        </>
      }
      footer={
        <Result>
          {r.reason}{" "}
          {xy
            ? "仅比较常见课堂模型，不据核型推断个体的全部发育特征。"
            : bee
              ? "点列每一短条代表一条染色体。"
              : "图中省略常染色体。"}
        </Result>
      }
    />
  );
}

function SexLinked() {
  const preset = usePreset();
  const [mode, method] = useState<Inheritance>("X 隐性"),
    [m, setM] = useState(1),
    [f, setF] = useState(0),
    [filter, focus] = useState(preset === 2 ? 2 : 0);
  const { eggs, sperm, rows } = inheritance(mode, m, f);
  const y = mode === "Y 连锁";
  const active = (son: boolean) => !filter || son === (filter === 2);
  const cells = rows.flat().filter((r) => active(r.son));
  const passed = cells.filter((r) => r.copies > 0).length,
    shows = cells.filter((r) => r.expresses).length;
  const labels = ["全部孩子", "只看女儿", "只看儿子"];
  return (
    <Panel
      title="传到和表现是两件事"
      caption="改变双亲携带的版本，再缩小统计范围。实线格进入分母，虚线格仅供对照。"
      reset={() => {
        method("X 隐性");
        setM(1);
        setF(0);
        focus(0);
      }}
      chart={
        <>
          <div className="table-wrap">
            <table className="study-table chromosome-table">
              <thead>
                <tr>
                  <th scope="col">卵 ↓</th>
                  {sperm.map((s, i) => (
                    <th key={s} scope="col">
                      {i ? "儿子" : "女儿"}
                      <br />
                      父方 {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i}>
                    <th scope="row">{eggs[i]}</th>
                    {row.map((g) => (
                      <td key={String(g.son)}>
                        <div
                          className="chromosome-cell"
                          style={{
                            background: active(g.son)
                              ? g.expresses
                                ? sand
                                : g.copies
                                  ? lilac
                                  : mint
                              : "white",
                            border: active(g.son) ? "1px solid " + grid : "1px dashed " + gray,
                          }}
                        >
                          <b>{g.genotype}</b>
                          <span style={{ color: g.expresses ? amber : g.copies ? violet : green }}>
                            {g.expresses ? "表现" : g.copies ? "带 m，未显" : "未带 m"}
                          </span>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Meters
            items={[
              ["计入组合", cells.length + " 格"],
              ["有 m", percent(passed / cells.length), violet],
              ["表现性状", percent(shows / cells.length), amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select
            label="遗传模型"
            values={patterns}
            value={mode}
            set={(v) => {
              method(v);
              if (v === "Y 连锁") setF(1);
            }}
          />
          {!y && <Seg showLabel label="母亲的 m 拷贝数" values={xSteps} value={m} set={setM} />}
          <Seg
            showLabel
            label={y ? "父方 Y 上的版本" : "父方 X 上的版本"}
            values={[0, 1]}
            names={["+", "m"]}
            value={f}
            set={setF}
          />
          <Select label="统计分母" values={xSteps} names={labels} value={filter} set={focus} />
        </>
      }
      footer={
        <Result>
          <b>
            {labels[filter]}中，{shows}/{cells.length} 表现。
          </b>{" "}
          {y
            ? "m 位于 Y 特有区，儿子才会继承父亲的 Y。"
            : mode === "X 隐性"
              ? "女儿需两份 m，儿子只需一份。父方的 X 不传给儿子。"
              : "一个 m 即可表现。父亲的 X 会传给所有女儿。"}
          假设完全外显且性别等可能，重复格也各占一次等概率传递。
        </Result>
      }
    />
  );
}

function Mosaic({ maternal, layout }: { maternal: number; layout: number }) {
  const rng = seeded(899 + layout * 179);
  const centers = seq(8)
    .map((i) => ({
      index: i,
      x: 44 + 89 * (i % 4) + (rng() - 0.5) * 43,
      y: 50 + Math.floor(i / 4) * 95 + (rng() - 0.5) * 48,
      order: rng(),
    }))
    .sort((a, b) => a.order - b.order);
  const cells = seq(36 * 20).map((i) => {
    const x = (i % 36) * 10 + 5,
      y = 5 + Math.floor(i / 36) * 10;
    const distance = (p: (typeof centers)[number]) => (x - p.x) ** 2 + (y - p.y) ** 2;
    const closest = centers.reduce((best, p) => (distance(p) < distance(best) ? p : best));
    return { x, y, m: centers.indexOf(closest) < maternal };
  });
  const n = cells.filter((c) => c.m).length;
  return (
    <>
      <Canvas
        h={236}
        label={"8 个祖细胞中 " + maternal + " 个保留母源 X 活跃，示意区域有 " + n + " 个橙色细胞，共 720 个"}
      >
        {cells.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={4.65} fill={c.m ? amber : ink} />
        ))}
        {centers.map((c, i) => (
          <g key={c.index}>
            <circle cx={c.x} cy={c.y} r={15} fill="white" stroke={i < maternal ? amber : ink} strokeWidth={2} />
            <text x={c.x} y={c.y + 6} fill={i < maternal ? amber : ink}>
              {i < maternal ? "母" : "父"}
            </text>
          </g>
        ))}
        <text x={89} y={228} fill={amber}>
          母源活跃 · 橙
        </text>
        <text x={271} y={228}>
          父源活跃 · 黑
        </text>
      </Canvas>
      <Meters
        items={[
          ["母源活跃祖细胞", maternal + "/8", amber],
          ["橙色细胞占比", percent(n / cells.length), amber],
          ["黑色细胞占比", percent(1 - n / cells.length), ink],
        ]}
      />
    </>
  );
}

function Compensation() {
  const preset = usePreset();
  const [view, change] = useState(preset ? 1 : 0),
    [m, setM] = useState(4),
    [layout, setLayout] = useState(0);
  const [x, setX] = useState(2),
    [escape, setEscape] = useState(preset === 1 ? 0 : 20);
  const { activity, barr } = dosage(x, escape);
  return (
    <Panel
      title="X 失活留下的痕迹"
      caption="比较组织中的克隆斑块，或切换到单个细胞，查看逃逸表达如何改变总剂量。"
      reset={() => {
        change(0);
        setM(4);
        setLayout(0);
        setX(2);
        setEscape(20);
      }}
      chart={
        view === 0 ? (
          <Mosaic maternal={m} layout={layout} />
        ) : (
          <>
            <Canvas
              h={x * 50 + 12}
              label={x + " 条 X，一条活跃，" + barr + " 条凝缩，目标基因总表达 " + activity + " 单位"}
            >
              {seq(x).map((i) => {
                const y = 30 + i * 50,
                  w = i ? escape : 100;
                return (
                  <g key={i}>
                    {i ? (
                      <ellipse cx={18} cy={y} rx={11} ry={8} fill={violet} />
                    ) : (
                      <Rod x={18} y={y} h={31} tone={green} />
                    )}
                    <text x={64} y={y + 6} fill={i ? violet : green}>
                      X{i + 1}
                    </text>
                    <rect x={97} y={y - 10} width={194} height={20} fill={wash} rx={6} stroke={grid} />
                    {w > 0 && (
                      <rect x={97} y={y - 10} width={1.94 * w} height={20} fill={i ? violet : green} rx={5} />
                    )}
                    <text x={350} textAnchor="end" y={y + 6}>
                      {w}
                    </text>
                  </g>
                );
              })}
            </Canvas>
            <Meters
              items={[
                ["巴氏小体", barr + " 个", violet],
                ["目标基因总表达", activity + " 单位", green],
              ]}
            />
          </>
        )
      }
      controls={
        <>
          <Seg label="观察尺度" values={[0, 1]} names={["组织斑块", "细胞剂量"]} value={view} set={change} />
          {!view ? (
            <>
              <Range
                label="母源 X 活跃"
                unit="个"
                min={0}
                max={8}
                value={m}
                set={setM}
                hint="共 8 个祖细胞，每个只保留一条主要活跃的 X。"
              />
              <Seg
                showLabel
                label="祖细胞空间分布"
                values={xSteps}
                names={["甲", "乙", "丙"]}
                value={layout}
                set={setLayout}
              />
            </>
          ) : (
            <>
              <Range label="X 数目" unit="条" min={1} max={4} value={x} set={setX} />
              <Range
                label="每条失活 X 仍表达"
                unit="%"
                min={0}
                max={100}
                step={5}
                value={escape}
                set={setEscape}
                disabled={x === 1}
                hint="仅针对一个基因，以活跃拷贝表达 100 单位为基准。"
              />
            </>
          )}
        </>
      }
      footer={
        <Result>
          {view ? (
            <>
              <b>
                100 ＋ {barr} × {escape} ＝ {activity} 单位。
              </b>{" "}
              在常染色体为两套的简化模型中，凝缩的 X 仍保留 DNA。
              {x === 1
                ? "此时没有失活 X，逃逸比例不会影响结果。"
                : "目标基因即使完全逃逸，整条 X 也不会因此全部恢复活跃。"}
            </>
          ) : (
            <>
              以雌猫皮肤为例，母源和父源的 X 分别带橙、黑版本。<b>{m} 个祖细胞</b>
              的后代主要表达橙色版本。每个点归入最近的祖细胞，模拟克隆大小不一。格局仅作示意，不预测真实毛色面积。
            </>
          )}
        </Result>
      }
    />
  );
}

function Karyotype() {
  const preset = usePreset();
  const [change, alter] = useState<(typeof changes)[number]>(preset === 1 ? "原结构" : "短臂末端缺失"),
    [target, probe] = useState("p15");
  const sample = karyotype(change, target);
  const bands = (x: number, p: string[], q: string[]) => {
    const stripe = (b: string, i: number, short: boolean) => {
      const y = short ? 125 - 18 * i : 158 + 20 * i;
      const selected = b === target;
      const n = Number(b.slice(-1));
      return (
        <g key={b + i}>
          <rect
            x={x - 17}
            y={y - (short ? 8.5 : 9.5)}
            width={34}
            height={short ? 17 : 19}
            rx={2}
            fill={selected ? amber : n % 2 ? blue : sky}
            stroke={selected ? ink : blue}
            strokeWidth={0.7}
          />
          <text
            x={x + 29}
            textAnchor="start"
            fontSize={short ? 15 : 16.5}
            y={y + 5}
            fill={selected ? amber : gray}
            fontWeight={selected ? 700 : 450}
          >
            {b}
          </text>
          {selected && <circle cx={x} cy={y} r={5.5} fill="white" stroke={amber} strokeWidth={2} />}
        </g>
      );
    };
    return !p.length ? (
      <g>
        <Line d={"M" + x + " 65V287"} dotted />
        <text x={x} y={138} fill={gray}>
          缺少整条
        </text>
      </g>
    ) : (
      <g>
        {p.map((b, i) => stripe(b, i, true))}
        <path
          d={
            "M" +
            (x - 15) +
            " 134 Q" +
            x +
            " 141 " +
            (x - 15) +
            " 148 H" +
            (x + 15) +
            " Q" +
            x +
            " 141 " +
            (x + 15) +
            " 134Z"
          }
          fill={ink}
        />
        {q.map((b, i) => stripe(b, i, false))}
      </g>
    );
  };
  const standard = pBands.includes(target) ? pBands : qBands;
  const original = standard.indexOf(target) + 1,
    after = (target[0] === "p" ? sample.p : sample.q).indexOf(target) + 1;
  return (
    <Panel
      title="沿带纹寻找靶区"
      caption="对照一对简化的 5 号染色体。带纹编号从着丝粒向两端读，白点标出靶区。"
      reset={() => {
        alter("短臂末端缺失");
        probe("p15");
      }}
      chart={
        <>
          <Canvas
            h={324}
            label={
              "甲为原结构，乙为" +
              change +
              "。5" +
              target +
              " 共 " +
              sample.copies +
              " 份。乙的短臂由近及远 " +
              (sample.p.join("、") || "无")
            }
          >
            <text x={15} y={88} fill={blue}>
              p
            </text>
            <text x={15} y={219} fill={blue}>
              q
            </text>
            <Line d="M23 141H333" dotted />
            {bands(78, pBands, qBands)}
            {bands(245, sample.p, sample.q)}
            <text x={78} y={316}>
              甲 · 参照
            </text>
            <text x={245} y={316}>
              乙 · 比较
            </text>
          </Canvas>
          <Meters
            items={[
              ["全细胞染色体", sample.total + " 条", blue],
              ["5" + target + " 靶区", sample.copies + " 份", amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select label="乙的结构" values={changes} value={change} set={alter} />
          <Select
            label="追踪的带区"
            values={[...pBands, ...qBands]}
            names={[...pBands, ...qBands].map((s) => "5" + s)}
            value={target}
            set={probe}
          />
          <p>横虚线标出着丝粒。以虚构带序练习辨认区段，带号与带宽均为示意。</p>
        </>
      }
      footer={
        <Result>
          <b>乙的 5{target}</b>
          {!after
            ? " 已缺少。"
            : sample.copies === 3
              ? " 出现两次，甲另有一份。"
              : original !== after
                ? " 从近端第 " + original + " 格移至第 " + after + " 格，拷贝数未变。"
                : " 位置与拷贝数都保留。"}
          {change === "短臂倒位" ? "倒位使 p12 至 p14 的先后次序颠倒。" : "只看一处靶区不能排除其他区段变化。"}
          按每条同源体上的靶区计数，不把复制后的姐妹双点另算一份。
        </Result>
      }
    />
  );
}

function Duplication() {
  const preset = usePreset();
  const [copies, setCopies] = useState(3),
    [offset, slide] = useState(preset === 1 ? 0 : 1);
  const { larger, smaller, shift } = unequal(copies, offset);
  const step = 37,
    start = 196 - (larger * step) / 2,
    cut = start + (shift + 0.8) * step;
  const repeat = (
    label: string,
    y: number,
    count: number,
    indent: number,
    before: string,
    after: string,
    join: number,
  ) => {
    const x = start + step * indent;
    return (
      <g>
        <text x={26} y={y + 6} fill={gray}>
          {label}
        </text>
        <Line d={"M" + (x - 12) + " " + y + "H" + (x + count * step + 12)} width={4} color={grid} />
        {seq(count).map((i) => (
          <g key={i}>
            <rect
              x={x + i * step + 1}
              y={y - 16}
              rx={5}
              width={step - 2}
              height={32}
              fill={i <= join ? before : after}
            />
            {i === join && before !== after && (
              <rect
                x={x + i * step + step * 0.8}
                y={y - 16}
                width={step * 0.2 - 1}
                height={32}
                rx={2}
                fill={after}
              />
            )}
            <text x={x + (i + 0.45) * step} y={y + 6} fill="white">
              R
            </text>
          </g>
        ))}
      </g>
    );
  };
  return (
    <Panel
      title="错开一格，多出一份"
      caption="移动相似单元的相对位置。沿虚线交换右侧片段，再比较两个互惠产物。"
      reset={() => {
        setCopies(3);
        slide(1);
      }}
      chart={
        <>
          <Canvas
            h={245}
            label={
              "两条单体原来各有 " +
              copies +
              " 个单元，相差 " +
              shift +
              " 个位置，交换后分别为 " +
              larger +
              " 和 " +
              smaller +
              " 份"
            }
          >
            {repeat("甲", 30, copies, shift, green, green, -1)}
            {repeat("乙", 80, copies, 0, violet, violet, -1)}
            <Line d={"M" + cut + " 5 V106"} width={3} color={amber} dotted />
            <path fill={amber} d={"M" + (cut - 5) + " 104 h10 l-5 8Z"} />
            <text x={180} y={135} fill={gray}>
              交换后的两条单体
            </text>
            {repeat("乙甲", 171, larger, 0, violet, green, shift)}
            {repeat("甲乙", 219, smaller, shift, green, violet, 0)}
          </Canvas>
          <Meters
            items={[
              ["乙左接甲右", larger + " 份", violet],
              ["甲左接乙右", smaller + " 份", green],
              ["合计", 2 * copies + " 份"],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range
            label="每条原有"
            min={2}
            max={4}
            unit="份"
            value={copies}
            set={(v) => {
              setCopies(v);
              slide(Math.min(offset, v - 1));
            }}
          />
          <Range label="错位距离" min={0} max={copies - 1} value={shift} set={slide} unit="格" />
          <p>每个 R 代表同方向的重复单元。绿色来自甲，紫色来自乙。仅画参与交换的两条非姐妹单体。</p>
        </>
      }
      footer={
        <Result>
          {shift ? (
            <>
              <b>
                一个产物增加 {shift} 份，另一个减少 {shift} 份。
              </b>{" "}
              两产物的总量没变，拷贝在单条染色体上的排列却改变了。
            </>
          ) : (
            <>
              <b>两条仍各有 {copies} 份。</b> 等位对齐时互换的区段等长。
            </>
          )}
          这里只核算结构，不能据此假定表达量一定同比变化。
        </Result>
      }
    />
  );
}

function Deletion() {
  const preset = usePreset();
  const [start, left] = useState(2),
    [end, right] = useState(preset === 1 ? 2 : 4),
    [active, setActive] = useState(0),
    [threshold, setThreshold] = useState(1);
  const r = deletion(start, end, !!active, threshold);
  const X = (n: number) => 33 + n * 49;
  const mid = (X(start) + X(end)) / 2;
  return (
    <Panel
      title="缺口露出了哪一份"
      caption="改变长臂缺失的左右边界，检查第 4 个座位。调整另一条染色体的版本与维持功能所需的份数。"
      reset={() => {
        left(2);
        right(4);
        setActive(0);
        setThreshold(1);
      }}
      chart={
        <>
          <Canvas
            h={232}
            label={
              "一条臂缺少 " +
              r.lost +
              "，另一条带 " +
              (active ? "D" : "d") +
              "。D 座位保留 " +
              r.physical +
              " 份，其中 " +
              r.functional +
              " 份有功能"
            }
          >
            <text x={180} y={20} fill={green}>
              完整同源臂 · 目标版本 {active ? "D" : "d"}
            </text>
            <rect x={X(3) - 23} y={30} width={46} height={163} rx={10} fill={sand} />
            {[...arm].map((a, i) => {
              const missing = start <= i && i <= end;
              const x = X(i),
                label = i === 3 && !active ? "d" : a;
              return (
                <g key={a}>
                  <Box x={x} y={61} w={39} tone={i === 3 ? amber : green} bg={i === 3 ? "white" : mint}>
                    {label}
                  </Box>
                  {missing ? (
                    <rect
                      x={x - 19}
                      y={140}
                      width={38}
                      height={34}
                      rx={7}
                      fill="white"
                      stroke={amber}
                      strokeWidth={2}
                      strokeDasharray="4 4"
                    />
                  ) : (
                    <>
                      <Line d={"M" + x + " 81 V137"} dotted color={gray} />
                      <Box x={x} y={157} w={39} tone={i === 3 ? amber : violet} bg={i === 3 ? "white" : lilac}>
                        {a}
                      </Box>
                    </>
                  )}
                </g>
              );
            })}
            <Line d={"M" + (X(start) - 18) + " 126 V117 H" + (X(end) + 18) + " V126"} color={amber} />
            <text x={mid} y={107} fill={amber}>
              −{end - start + 1}
            </text>
            <text x={180} y={219} fill={violet}>
              {r.terminal ? "末端" : "中间"}缺失 · 少了 {r.lost}
            </text>
          </Canvas>
          <Meters
            items={[
              ["D 座位", r.physical + " 份"],
              ["功能拷贝", r.functional + " 份", green],
              ["表型判断", r.status, amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range
            label="缺失起点"
            min={1}
            max={6}
            value={start}
            display={arm[start]}
            set={(i) => {
              left(i);
              right(Math.max(end, i));
            }}
          />
          <Range
            label="缺失终点"
            min={1}
            max={6}
            value={end}
            display={arm[end]}
            set={(i) => {
              right(i);
              left(Math.min(start, i));
            }}
            hint="跨过另一端时，两端会合在同一个区段。"
          />
          <Seg
            label="完整臂上的版本"
            showLabel
            values={[0, 1]}
            names={["d 无功能", "D 正常"]}
            value={active}
            set={setActive}
          />
          <Seg
            label="功能阈值"
            showLabel
            values={[1, 2]}
            names={["一份足够", "需两份"]}
            value={threshold}
            set={setThreshold}
          />
        </>
      }
      footer={
        <Result>
          <b>{r.status}。</b>{" "}
          {r.exposed
            ? "缺失覆盖 D 座位，功能取决于对侧版本。"
            : "缺失没有覆盖 D，变化的一侧仍贡献一个功能版本。"}
          {r.status === "假显性"
            ? "原本可被 D 遮盖的 d 现在单独表现。"
            : r.status === "单倍剂量不足"
              ? "有一个正常版本，但达不到两份的阈值。"
              : "这里只判断 D 的功能，不推断整段缺失的其他影响。"}
          虚线框标记原位置，没有保留相应材料。
        </Result>
      }
    />
  );
}

// Each row follows a chromosome from one end to the other.
// Matching letters give homology, color and a break in the outline show origin.
function Strip({
  chunks,
  y,
  name,
  from = 0,
  marked = [],
}: {
  chunks: string[];
  y: number;
  name: string;
  from?: number;
  marked?: number[];
}) {
  const tokens = chunks.join(""),
    w = Math.min(32, 281 / tokens.length);
  const start = 199 - (w * tokens.length) / 2;
  return (
    <g>
      <text x={18} y={y + 6} fill={gray}>
        {name}
      </text>
      {[...tokens].map((token, i) => {
        const first = i < chunks[0].length;
        const same = (from === 0) === first,
          x = start + i * w;
        const tone = same ? green : violet;
        return (
          <g key={i}>
            <rect
              x={x + 1}
              y={y - 15}
              width={w - 2}
              height={30}
              rx={4}
              fill={same ? mint : lilac}
              stroke={marked.includes(i) ? amber : tone}
              strokeWidth={marked.includes(i) ? 2.2 : 0.85}
            />
            {token === "●" ? (
              <circle cx={x + w / 2} cy={y} r={6} fill={ink} />
            ) : (
              <text x={x + w / 2} y={y + 6} fill={tone} fontWeight={650}>
                {token}
              </text>
            )}
          </g>
        );
      })}
      {chunks.length > 1 && (
        <Line color={amber} width={2.6} d={"M" + (start + chunks[0].length * w) + " " + (y - 18) + "v36"} />
      )}
    </g>
  );
}
function Inversion() {
  const preset = usePreset();
  const [region, setRegion] = useState<(typeof inversions)[number]>("DEFG"),
    [exchange, setExchange] = useState(preset === 1 ? 0 : 1);
  const r = inversion(region);
  const marked = seq(r.j - r.i).map((k) => r.i + k);
  const x = (i: number) => 199 + (281 / reference.length) * (i - reference.length / 2);
  const name = r.peri ? "臂间倒位" : "臂内倒位";
  const joined = r.products.map((p) => p.join("")).join(" 和 ");
  return (
    <Panel
      title="倒位环内交换的去向"
      caption="选择倒转区，比较琥珀色边框内的带序。沿连线找同源位置，再数两个产物中的黑点。"
      reset={() => {
        setRegion("DEFG");
        setExchange(1);
      }}
      chart={
        <>
          <Canvas
            h={284}
            label={
              name +
              "，参照 " +
              reference +
              "，倒位 " +
              r.inverted +
              "。" +
              (exchange
                ? "重组产物 " + joined + "，着丝粒数为 " + r.centers.join(" 和 ")
                : "无交换，两条都保留原序")
            }
          >
            <Strip y={24} chunks={[reference]} name="甲" marked={marked} />
            <Strip y={122} chunks={[r.inverted]} from={1} name="乙" marked={marked} />
            {seq(reference.length).map((i) => {
              const j = r.inverted.indexOf(reference[i]);
              return (
                <Line
                  key={i}
                  d={"M" + x(i + 0.5) + " 40L" + x(j + 0.5) + " 106"}
                  width={i === j ? 1.4 : 2}
                  color={i === j ? gray : blue}
                  dotted={i === j}
                />
              );
            })}
            {!!exchange && (
              <>
                <Line
                  d={"M" + x(r.cut) + " 5V42 L" + x(r.mirror) + " 104V141"}
                  color={amber}
                  width={3}
                  dotted
                />
                <circle cx={x(r.cut)} cy={42} r={4} fill={amber} />
                <circle cx={x(r.mirror)} cy={104} r={4} fill={amber} />
              </>
            )}
            <text x={180} y={171} fill={gray}>
              {exchange ? "参与交换的两个产物" : "未交换的两条单体"} · ● 着丝粒
            </text>
            <Strip y={207} chunks={exchange ? r.products[0] : [reference]} name="①" />
            <Strip y={257} chunks={exchange ? r.products[1] : [r.inverted]} name="②" from={1} />
          </Canvas>
          <Meters
            items={[
              ["类型", name, blue],
              ["① 着丝粒", (exchange ? r.centers[0] : 1) + " 个", green],
              ["② 着丝粒", (exchange ? r.centers[1] : 1) + " 个", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select
            label="反向区段"
            values={inversions}
            value={region}
            set={setRegion}
            names={inversions.map((s) => s + (s.includes("●") ? "　含着丝粒" : "　同臂"))}
          />
          <Seg
            label="环内事件"
            showLabel
            values={[0, 1]}
            names={["无交换", "一次交换"]}
            value={exchange}
            set={setExchange}
          />
          <p>上方两行按各自带序展开。斜线表示同源带配对，实际联会时可形成倒位环。绿色为甲，紫色为乙。</p>
        </>
      }
      footer={
        <Result>
          {!exchange ? (
            <>
              <b>两条均平衡。</b> 乙的方向改变，但所有标记各出现一次。
            </>
          ) : r.peri ? (
            <>
              <b>每条都有一个着丝粒，仍然失衡。</b> ① 重复 {reference.slice(0, r.i)}，缺少{" "}
              {reference.slice(r.j)}。② 正好相反。
            </>
          ) : (
            <>
              <b>① 双着丝粒，② 无着丝粒。</b> 两个活性着丝粒向相反两极移动可形成桥，另一片段难以稳定分配。
            </>
          )}{" "}
          另两条未参与交换的单体保留原结构，存活后代未必能反映全部交换。
        </Result>
      }
    />
  );
}

const coord = [
  [78, 59],
  [282, 161],
  [282, 59],
  [78, 161],
];
const segmentColor = [green, blue, violet, amber];
const segmentBg = [mint, sky, lilac, sand];
function Insertion({ back, reset }: { back: () => void; reset: () => void }) {
  const [segment, pick] = useState<(typeof movedSegments)[number]>("BC"),
    [slot, move] = useState(2),
    [flip, turn] = useState(0);
  const r = insertion(segment, slot, !!flip);
  const row = (letters: string, base: string, y: number, cut: number[]) => {
    const left = 201 - letters.length * 17;
    return (
      <g>
        <text x={28} y={y + 6} fill={gray}>
          {base}
        </text>
        {[...letters].map((a, i) => {
          const moved = segment.includes(a),
            first = r.source.includes(a);
          return (
            <Box
              key={i}
              x={left + 17 + i * 34}
              y={y}
              w={30}
              tone={moved ? amber : first ? green : violet}
              bg={moved ? sand : first ? mint : lilac}
            >
              {a}
            </Box>
          );
        })}
        {cut.map((i) => (
          <Line key={i} d={"M" + (left + 34 * i) + " " + (y - 23) + "v46"} color={amber} width={2.5} />
        ))}
      </g>
    );
  };
  return (
    <Panel
      title="一段移动，三处新连接"
      caption="改变转移片段、方向与接入位置。比较前后两行，检查每个字母的拷贝数与新邻居。"
      reset={reset}
      chart={
        <>
          <Canvas
            h={308}
            label={
              "片段 " +
              segment +
              " 从 ABCDE 移至 KLMNO，供方变为 " +
              r.donor +
              "，受方变为 " +
              r.result +
              "。新连接 " +
              r.junctions.join("、")
            }
          >
            <text x={180} y={21} fill={gray}>
              原结构 · 竖线标出三处断点
            </text>
            {row(r.source, "供方", 60, [r.start, r.start + segment.length])}
            {row(r.recipient, "受方", 116, [slot])}
            <Line d="M10 154H350" dotted />
            <text x={180} y={182} fill={amber}>
              移入 {r.placed} 后的结构
            </text>
            {row(r.donor, "供方", 221, [r.start])}
            {row(r.result, "受方", 278, [slot, slot + segment.length])}
          </Canvas>
          <Meters
            items={[
              ["供方新连接", r.junctions[0], green],
              ["受方新连接", r.junctions.slice(1).join("、"), violet],
              ["区段总数", r.result.length + r.donor.length + " 个"],
            ]}
          />
        </>
      }
      controls={
        <>
          <Seg
            label="重排形式"
            values={[0, 1]}
            names={["相互易位", "插入"]}
            value={1}
            set={(v) => {
              if (v === 0) back();
            }}
          />
          <Seg showLabel label="转移的连续区段" values={movedSegments} value={segment} set={pick} />
          <Range
            label="接入位置"
            min={1}
            max={4}
            value={slot}
            display={r.recipient[slot - 1] + " 与 " + r.recipient[slot] + " 之间"}
            set={move}
          />
          <Seg showLabel label="插入方向" values={[0, 1]} names={["顺向", "反向"]} value={flip} set={turn} />
        </>
      }
      footer={
        <Result>
          <b>
            {segment} 离开供方，{r.junctions[0]} 相邻。
          </b>{" "}
          受方多出 {r.placed}
          ，没有区段换回。每种标记在两条染色体上合计仍为一份，断点或新的邻接关系仍可能影响基因功能。
        </Result>
      }
    />
  );
}

function Translocation() {
  const preset = usePreset();
  const [view, switchView] = useState(0);
  const [direction, divide] = useState(preset === 2 ? 1 : 0),
    [side, choose] = useState(0),
    [stage, setStage] = useState(0);
  const r = segregation(direction, side, !!stage);
  const [a, b] = r.chosen.map((i) => coord[i]);
  function reset() {
    divide(0);
    choose(0);
    setStage(0);
    switchView(0);
  }
  if (view === 1) return <Insertion back={() => switchView(0)} reset={reset} />;
  return (
    <Panel
      title="四价体怎样分向两极"
      caption="改变四条染色体的分离方向。粗线连接同一极的两条，再核对 A 到 D 每个区段的份数。"
      reset={reset}
      chart={
        <>
          <Canvas
            h={344}
            label={
              "进入所选极的两条为 " +
              r.segments.join(" 和 ") +
              "。" +
              (stage ? "受精后" : "配子中") +
              " A 到 D 的份数为 " +
              r.doses.join("、")
            }
          >
            <Line d="M78 59H282V161H78Z" dotted color={gray} />
            <Line d={"M" + a.join(" ") + " L" + b.join(" ")} color={green} width={6} />
            {translocated.map((s, i) => {
              const [x, y] = coord[i],
                selected = r.chosen.includes(i);
              return (
                <g key={s}>
                  <rect
                    x={x - 57}
                    y={y - 28}
                    width={114}
                    height={56}
                    rx={20}
                    stroke={selected ? green : grid}
                    strokeWidth={selected ? 3 : 1.7}
                    fill="white"
                  />
                  {[...s].map((part, j) => {
                    const k = "ABCD".indexOf(part);
                    return (
                      <Box
                        key={part}
                        x={x + (j ? 23 : -23)}
                        y={y}
                        w={42}
                        tone={segmentColor[k]}
                        bg={segmentBg[k]}
                      >
                        {part}
                      </Box>
                    );
                  })}
                  <circle cx={x - 40} cy={y - 13} r={5} fill={ink} stroke="white" />
                  <text x={x} y={i === 0 || i === 2 ? 20 : 212} fill={selected ? green : gray}>
                    {i < 2 ? "原结构" : "衍生"}
                    {selected ? " ✓" : ""}
                  </text>
                </g>
              );
            })}
            <text x={180} y={242}>
              {stage ? "加上正常配子后" : "所选配子"} · 每段应有 {r.goal} 份
            </text>
            {r.doses.map((v, i) => {
              const x = 45 + i * 90;
              return (
                <g key={i}>
                  {seq(3).map((j) => (
                    <rect
                      key={j}
                      x={x - 27}
                      y={292 - 18 * j}
                      width={54}
                      height={14}
                      rx={4}
                      fill={j < v ? segmentColor[i] : wash}
                      stroke={j < v ? segmentColor[i] : grid}
                    />
                  ))}
                  <text x={x} y={332} fill={v === r.goal ? ink : amber} fontWeight={650}>
                    {"ABCD"[i]} {v}份
                  </text>
                </g>
              );
            })}
          </Canvas>
          <Meters
            items={[
              ["所选组合", r.segments.join(" ＋ "), green],
              ["区段剂量", r.balanced ? "平衡" : r.gain + " 多，" + r.loss + " 少", r.balanced ? green : amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Seg label="重排形式" values={[0, 1]} names={["相互易位", "插入"]} value={view} set={switchView} />
          <Select
            label="二对二分离"
            values={xSteps}
            names={["交替分离", "邻接Ⅰ · 同源着丝粒分开", "邻接Ⅱ · 同源着丝粒同极"]}
            value={direction}
            set={divide}
          />
          <Seg
            showLabel
            label="查看另一极"
            values={[0, 1]}
            names={["甲极", "乙极"]}
            value={side}
            set={choose}
          />
          <Seg
            showLabel
            label="核算阶段"
            values={[0, 1]}
            names={["配子", "受精后"]}
            value={stage}
            set={setStage}
          />
          <p>A 与 C 含着丝粒，黑点标出。B 与 D 为互换的远端。方框表示分离关系，不表示染色体长度。</p>
        </>
      }
      footer={
        <Result>
          <b>{r.balanced ? "四段齐全。" : r.gain + " 多一份，" + r.loss + " 少一份。"}</b>{" "}
          {direction === 0
            ? "两条原结构同去一极，两条衍生结构同去另一极。"
            : direction === 1
              ? "每极各得一个 A 和一个 C，同一种远端随两条染色体一起到达，另一种远端缺失。"
              : "同源着丝粒一起移动，近端出现重复和缺失。"}
          {stage ? "正常配子给每一段各加一份，无法抵消原有差异。" : ""}忽略区间交换，三种方向不代表等概率。
        </Result>
      }
    />
  );
}

const genomeNames = [
  "AA · 二倍体",
  "AAA · 同源三倍体",
  "AAAA · 同源四倍体",
  "AB · 异源杂种",
  "AABB · 异源四倍体",
  "AABBDD · 普通小麦模型",
];
const genomeTone = (g: string) => (g === "A" ? green : g === "B" ? violet : blue);
function Ploidy() {
  const preset = usePreset();
  const [genome, change] = useState<(typeof genomes)[number]>(preset === 1 ? "AABB" : "AABBDD"),
    [x, base] = useState(7),
    [extras, setExtra] = useState(3);
  const r = ploidy(genome, x, extras);
  const wheat = genome === "AABBDD";
  const cellY = (i: number) => 51 + 34 * i,
    cellX = (i: number) => 38 + ((i + 0.5) * 318) / x;
  const bottom = cellY(genome.length - 1) + 41;
  const letters = [...genome];
  const groups = r.triploid
    ? "一或两份"
    : r.unpaired
      ? "缺少同源体"
      : genome === "AAAA"
        ? "AA"
        : letters.filter((_, i) => i % 2 === 0).join("");
  return (
    <Panel
      title="基本组与配子数"
      caption="每行是一套基本组，每列为组内的编号。换一种组成，看哪些染色体能在同一来源内找到伙伴。"
      reset={() => {
        change("AABBDD");
        base(7);
        setExtra(3);
      }}
      chart={
        <>
          <Canvas
            h={bottom + 64}
            label={
              genome +
              "，基本数 " +
              x +
              "，共 " +
              r.size +
              " 条，" +
              (r.unpaired
                ? "缺少真正同源体"
                : r.triploid
                  ? "示例配子各编号份数 " +
                    seq(x)
                      .map((i) => (i < r.added ? 2 : 1))
                      .join("、")
                  : "均分后每个配子 " + r.gamete + " 条")
            }
          >
            {seq(x).map((i) => (
              <text key={i} x={cellX(i)} y={20} fill={gray}>
                {i + 1}
              </text>
            ))}
            {letters.map((g, i) => {
              const y = cellY(i);
              return (
                <g key={i}>
                  <text x={17} y={y + 6} fill={genomeTone(g)} fontWeight={700}>
                    {g}
                  </text>
                  <rect
                    x={38}
                    y={y - 15}
                    width={316}
                    height={30}
                    rx={8}
                    fill={g === "A" ? mint : g === "B" ? lilac : sky}
                  />
                  {seq(x).map((j) => (
                    <Rod key={j} x={cellX(j)} y={y} h={24 - 1.5 * j} tone={genomeTone(g)} />
                  ))}
                </g>
              );
            })}
            <Line d={"M5 " + (bottom - 15) + "H355"} dotted />
            <text x={180} y={bottom + 7}>
              {r.unpaired
                ? "A、B 之间不能规则配对"
                : r.triploid
                  ? "一个示例配子中各编号的份数"
                  : "均等分离后 · " + groups + " 配子"}
            </text>
            {r.unpaired ? (
              <text fill={amber} x={180} y={bottom + 43}>
                总数是偶数，仍可能不育
              </text>
            ) : (
              seq(x).map((i) => (
                <Box
                  x={cellX(i)}
                  y={bottom + 39}
                  key={i}
                  w={Math.min(56, 300 / x - 3)}
                  bg={r.triploid && i < r.added ? sand : "white"}
                  tone={r.triploid && i < r.added ? amber : blue}
                >
                  {r.triploid ? (i < r.added ? 2 : 1) : letters.length / 2}
                </Box>
              ))
            )}
          </Canvas>
          <Meters
            items={[
              ["基本数 x", x + " 条"],
              ["体细胞", r.size + " 条", green],
              [r.triploid ? "示例配子" : "规则配子 n", r.gamete === null ? "不定" : r.gamete + " 条", blue],
            ]}
          />
        </>
      }
      controls={
        <>
          <Select
            label="染色体组成"
            values={genomes}
            names={genomeNames}
            value={genome}
            set={(v) => {
              change(v);
              if (v === "AABBDD") base(7);
            }}
          />
          <Range
            label="每套基本组"
            value={x}
            set={(v) => {
              base(v);
              setExtra(Math.min(v, extras));
            }}
            min={2}
            max={7}
            unit="条"
            disabled={wheat}
            hint={wheat ? "普通小麦的基本数固定为 7。" : "用虚构的基本组数比较不同倍性。"}
          />
          {r.triploid && (
            <Range
              label="分得两份的编号"
              min={0}
              max={x}
              value={r.added}
              set={setExtra}
              unit="种"
              hint="按编号从左向右标示，其他编号都只得一份。"
            />
          )}
        </>
      }
      footer={
        <Result>
          <b>
            {genome.length} × {x} ＝ {r.size} 条。
          </b>{" "}
          {r.triploid ? (
            <>
              {r.uniform ? "这一个配子恰好成套。" : "各编号份数不等，这一个配子不平衡。"}
              若每种独立按二比一分离，得一份与两份等可能，全部同为一份或同为两份的总概率为{" "}
              {percent(r.probability, 2)}。
            </>
          ) : r.unpaired ? (
            "两来源各只有一套。假设 A、B 不能正常联会，不将总数除以二当作稳定的配子数。"
          ) : genome === "AAAA" ? (
            "这里假设四条同源体按二比二分离。实际可形成多价体，也可能出现三比一分离。"
          ) : (
            "同一来源的对应染色体两两配对，正常配子为 " +
            groups +
            "，共 " +
            r.gamete +
            " 条。下排数字是各编号在所有来源中的合计份数。"
          )}
        </Result>
      }
    />
  );
}

function SeparationTree({
  mode,
  n,
  fertilized,
}: {
  mode: (typeof errors)[number];
  n: number;
  fertilized: boolean;
}) {
  const r = nondisjunction(mode, n, fertilized);
  const node = (x: number, y: number, g: string, copied: boolean, w: number) => {
    return (
      <g>
        <rect
          x={x - w / 2}
          y={y - 28}
          rx={22}
          width={w}
          height={56}
          stroke={grid}
          strokeWidth={2}
          fill="white"
        />
        {!g && (
          <text x={x} y={y + 6} fill={gray}>
            空
          </text>
        )}
        {[...g].map((letter, i) => {
          const dx = x + (i - (g.length - 1) / 2) * 22,
            color = letter === "A" ? green : letter === "B" ? violet : blue;
          return (
            <g key={i}>
              <Rod x={dx} y={y - 9} h={21} tone={color} paired={copied} />
              <text x={dx} y={y + 20} fill={color}>
                {letter}
              </text>
            </g>
          );
        })}
      </g>
    );
  };
  return (
    <>
      <Canvas
        h={286}
        label={
          mode +
          "，四个" +
          (fertilized ? "合子" : "配子") +
          "分别有 " +
          r.totals.join("、") +
          " 条染色体，异常 " +
          r.abnormal +
          " 个"
        }
      >
        <text x={46} y={37} fill={gray}>
          复制后
        </text>
        {node(180, 31, "AB", true, 108)}
        <text x={180} y={90} fill={mode === "减Ⅰ不分离" ? amber : gray}>
          减Ⅰ
        </text>
        {r.first.map((g, i) => {
          const x = 90 + i * 180;
          return (
            <g key={i}>
              <Line d={"M180 60L" + x + " 88"} color={gray} />
              {node(x, 116, g, true, 100)}
            </g>
          );
        })}
        <text
          x={180}
          y={174}
          paintOrder="stroke"
          stroke="#f8f9fd"
          strokeWidth={5}
          fill={mode === "减Ⅱ不分离" ? amber : gray}
        >
          减Ⅱ{fertilized ? " ＋ 受精" : ""}
        </text>
        {r.ends.map((g, i) => {
          const x = i * 90 + 45,
            a = i < 2 ? 90 : 270;
          return (
            <g key={i}>
              <Line d={"M" + a + " 145L" + x + " 191"} color={gray} />
              {node(x, 219, g, false, 84)}
              <text x={x} y={274} fontWeight={650} fill={r.gametes[i].length === 1 ? green : amber}>
                {r.totals[i]} 条
              </text>
            </g>
          );
        })}
      </Canvas>
      <Meters
        items={[
          ["正常数目", (fertilized ? 2 : 1) * n + " 条"],
          ["数目异常", r.abnormal + "/4", amber],
          ["数目正常", 4 - r.abnormal + "/4", green],
        ]}
      />
    </>
  );
}
function Fusion({ choice }: { choice: (typeof robChoices)[number] }) {
  const r = robertsonian(choice);
  const crest = (a: string, x: number, y: number) => {
    const isT = a === "T";
    return (
      <g>
        <text x={x} y={y - 31}>
          {a}
        </text>
        <circle cx={x} cy={y - 15} r={5} fill={ink} />
        {a !== "21" && (
          <>
            <Line d={"M" + x + " " + (y - 8) + " l" + (isT ? -17 : 0) + " 43"} color={green} width={10} />
            <text x={isT ? x - 21 : x} y={y + 58} fill={green}>
              14q
            </text>
          </>
        )}
        {a !== "14" && (
          <>
            <Line d={"M" + x + " " + (y - 8) + " l" + (isT ? 17 : 0) + " 28"} color={violet} width={10} />
            <text x={isT ? x + 21 : x} y={y + 58} fill={violet}>
              21q
            </text>
          </>
        )}
      </g>
    );
  };
  return (
    <>
      <Canvas
        h={259}
        label={"父方 " + choice + "，母方正常。合子中 14q 为 " + r.q14 + " 份，21q 为 " + r.q21 + " 份"}
      >
        <text x={87} y={20} fill={gray}>
          父方配子
        </text>
        <text x={273} y={20} fill={gray}>
          母方配子
        </text>
        <rect x={2} y={33} width={170} height={125} rx={18} fill="white" stroke={grid} />
        <rect x={188} y={33} width={170} height={125} rx={18} fill="white" stroke={grid} />
        {r.parts.map((a, i) => (
          <g key={a}>{crest(a, 87 + (i - (r.parts.length - 1) / 2) * 78, 87)}</g>
        ))}
        {crest("14", 236, 87)}
        {crest("21", 313, 87)}
        {[r.q14, r.q21].map((v, i) => (
          <g key={i}>
            <text x={43} y={195 + i * 46} fill={i ? violet : green}>
              {i ? "21q" : "14q"}
            </text>
            {seq(3).map((j) => (
              <rect
                key={j}
                x={83 + j * 64}
                y={175 + i * 46}
                rx={5}
                width={58}
                height={27}
                stroke={j < v ? (i ? violet : green) : grid}
                fill={j < v ? (i ? lilac : mint) : "white"}
                strokeDasharray={j < v ? undefined : "4 4"}
              />
            ))}
            <text x={314} y={195 + i * 46} fill={v === 2 ? ink : amber}>
              {v} 份
            </text>
          </g>
        ))}
      </Canvas>
      <Meters
        items={[
          ["合子染色体", r.total + " 条", blue],
          ["主要长臂", r.balanced ? "平衡" : "失衡", r.balanced ? green : amber],
        ]}
      />
    </>
  );
}
function Aneuploidy() {
  const preset = usePreset();
  const [view, change] = useState(0),
    [mode, choose] = useState<(typeof errors)[number]>(preset === 2 ? "减Ⅱ不分离" : "减Ⅰ不分离");
  const [n, count] = useState(7),
    [stage, setStage] = useState(0),
    [combo, select] = useState<(typeof robChoices)[number]>("T＋21");
  const r = robertsonian(combo);
  return (
    <Panel
      title="按条数与长臂分别核算"
      caption="追踪分离错误发生在哪一轮，或切换到 14 与 21 号融合，比较整条染色体和长臂的数量。"
      reset={() => {
        change(0);
        choose("减Ⅰ不分离");
        count(7);
        setStage(0);
        select("T＋21");
      }}
      chart={view ? <Fusion choice={combo} /> : <SeparationTree mode={mode} n={n} fertilized={!!stage} />}
      controls={
        <>
          <Seg label="改变类型" values={[0, 1]} names={["不分离", "长臂融合"]} value={view} set={change} />
          {view ? (
            <>
              <Select label="父方传递" values={robChoices} value={combo} set={select} />
              <p>T 为带 14q 与 21q 的一条衍生染色体。只画有关的三价体分离结果，其他各对正常。</p>
            </>
          ) : (
            <>
              <Select label="分离过程" values={errors} value={mode} set={choose} />
              <Range label="正常配子 n" min={2} max={23} unit="条" value={n} set={count} />
              <Seg
                showLabel
                label="末排统计"
                values={[0, 1]}
                names={["配子", "受精后"]}
                value={stage}
                set={setStage}
              />
              <p>
                A、B 是所追踪的一对同源体。空表示没有该种染色体。
                {stage ? "C 来自另一方的正常配子。" : "省略其他正常分配的染色体。"}
              </p>
            </>
          )}
        </>
      }
      footer={
        <Result>
          {view ? (
            <>
              <b>
                {r.total} 条，14q 有 {r.q14} 份，21q 有 {r.q21} 份。
              </b>{" "}
              {r.balanced
                ? combo === "T"
                  ? "两条长臂合在一条上，数目减少但主要剂量平衡。"
                  : "两条正常染色体各自传递。"
                : r.q21 === 3
                  ? "总数虽为 46，21 号主要长臂仍有三份，符合易位型 21 三体的剂量。"
                  : "某条长臂多一份或少一份，不能单凭染色体总数判断。"}
              仅展示理论组合，不能按六种配子等概率估算出生风险。
            </>
          ) : (
            <>
              <b>{mode}。</b>{" "}
              {mode === "正常分离"
                ? "两轮依次分开同源体和姐妹单体，每个产物各得一份。"
                : mode === "减Ⅰ不分离"
                  ? "A、B 同去一极，四个产物都异常，两个多一条、两个少一条。"
                  : "只有左侧次级细胞的姐妹未分开，右侧仍产生两个正常配子。"}
              {stage
                ? "每个配子再加 " + n + " 条，等同于和一个正常配子结合。"
                : "假设其余分裂均正常，不考虑交换和存活选择。"}
            </>
          )}
        </Result>
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C04-U01": Homologues,
  "C04-U02": Division,
  "C04-U03": FlyEvidence,
  "C04-U04": SexSystems,
  "C04-U05": SexLinked,
  "C04-U06": Compensation,
  "C06-U01": Karyotype,
  "C06-U02": Duplication,
  "C06-U03": Deletion,
  "C06-U04": Inversion,
  "C06-U05": Translocation,
  "C06-U06": Ploidy,
  "C06-U07": Aneuploidy,
};
