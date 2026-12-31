import type { ReactNode } from "react";
import type { Frame } from "./frame-kit.ts";
import { MapBar } from "../labs/linkage.tsx";
import { Rod } from "../labs/chromosome.tsx";
import { Figure } from "../labs/figures.tsx";
import { green, violet, gray, amber, ink, grid } from "../labs/ui.tsx";
import { seq } from "../labs/math.ts";
import { phenotypeDistribution } from "../labs/quantitative-math.ts";
import { xPath } from "../labs/population-math.ts";

// Diagrams are attached to a specific worked step, including the information
// boundary of that step. A selection uses the same row or column as the table.
type Context = { id?: string; step: number; frame: Frame; row: number; col: number };
function Sketch({ h, label, children }: { h: number; label: string; children: ReactNode }) {
  return (
    <Figure w={324} h={h} label={label} plain>
      {children}
    </Figure>
  );
}
function Division({ step, row }: { step: number; row: number }) {
  const stage = step === 1 ? 1 : row === -1 ? step : row + 1;
  const phase = ["", "减Ⅰ中期", "减Ⅰ后", "减Ⅱ后"][stage];
  return (
    <Sketch
      h={90}
      label={
        phase +
        "，一个细胞内有 " +
        (stage === 1 ? 8 : 4) +
        " 条染色体，" +
        (stage === 3 ? "每条含一份核 DNA" : "每条仍有两条姐妹单体")
      }
    >
      <rect x={1} y={7} width={198} height={76} rx={38} stroke="#ccd0e2" fill="white" />
      {seq(4).map((i) => (
        <g key={i} transform={"translate(" + (34 + i * 44) + " 45)"}>
          <Rod
            x={stage === 1 ? -9 : 0}
            y={0}
            h={43 - i * 3}
            paired={stage < 3}
            tone={stage === 1 || i % 2 === 0 ? violet : green}
          />
          {stage === 1 && <Rod x={9} y={0} h={43 - i * 3} paired tone={green} />}
        </g>
      ))}
      <text x={261} y={36} fontWeight="600">
        {phase}
      </text>
      <text x={261} y={61} fontSize={15} fill={gray}>
        单个细胞
      </text>
    </Sketch>
  );
}

function Dosage({ frame, row, col }: Context) {
  if (frame.kind !== "table") return null;
  const i = row === -1 ? 2 : row;
  const [label, data] = frame.rows[i];
  return (
    <Sketch
      h={92}
      label={label + " 的片段份数，A 到 D 依次为 " + data.map((v) => parseInt(String(v))).join("、")}
    >
      <text x={45} y={43} fontSize={16}>
        {label}
      </text>
      {data.map((v, j) => (
        <g
          key={j}
          opacity={col === -1 || col === j ? 1 : 0.4}
          transform={"translate(" + (123 + 53 * j) + " 0)"}
        >
          <rect x={-20} y={5} width={40} height={58} fill="white" rx={6} stroke={grid} />
          {seq(parseInt(String(v))).map((k) => (
            <rect
              key={k}
              x={-15}
              y={45 - k * 17}
              width={30}
              height={12}
              fill={i === 2 && k === 2 ? amber : k % 2 === 0 ? violet : green}
              rx={3}
            />
          ))}
          <text y={83}>{"ABCD"[j]}</text>
        </g>
      ))}
    </Sketch>
  );
}
function Overlap({ row }: Context) {
  const groups = [
    ["仅甲", 24, violet],
    ["双标", 36, green],
    ["仅乙", 12, amber],
    ["均无", 28, "#a0a9be"],
  ] as const;
  const included = (j: number) => (row === 0 ? j < 2 : row === 1 ? j === 1 || j === 2 : true);
  return (
    <Sketch h={111} label="100 个方格中仅甲 24、双标 36、仅乙 12、均无 28。点表中一行可突出对应的参照组。">
      {seq(100).map((i) => {
        const j = i < 24 ? 0 : i < 60 ? 1 : i < 72 ? 2 : 3;
        return (
          <rect
            key={i}
            x={3 + 16 * (i % 20)}
            y={3 + 16 * Math.floor(i / 20)}
            width={13}
            height={13}
            rx={2.5}
            fill={groups[j][2]}
            opacity={included(j) ? 1 : 0.12}
          />
        );
      })}
      {groups.map(([title, n, color], i) => (
        <g key={i} transform={"translate(" + (i * 81 + 2) + " 91)"}>
          <rect width={11} height={11} rx={3} fill={color} />
          <text
            x={16}
            y={11}
            fill={included(i) ? ink : gray}
            fontWeight={included(i) ? 620 : 420}
            fontSize={15}
            textAnchor="start"
          >
            {title} {n}
          </text>
        </g>
      ))}
    </Sketch>
  );
}
function BondPairs({ row }: Context) {
  return (
    <Sketch h={85} label="每对 AT 有两条氢键，每对 GC 有三条氢键。">
      {["AT", "GC"].map((pair, i) => (
        <g
          key={pair}
          opacity={row < 0 || row === i ? 1 : 0.42}
          transform={"translate(" + (i * 162 + 14) + " 4)"}
        >
          {[0, 1].map((j) => (
            <g key={j} transform={"translate(" + 100 * j + " 0)"}>
              <rect width={34} height={36} fill="white" rx={9} stroke={i ? green : violet} strokeWidth={1.5} />
              <text x={17} y={24} fontSize={20} fill={i ? green : violet}>
                {pair[j]}
              </text>
            </g>
          ))}
          {seq(2 + i).map((k) => (
            <path
              key={k}
              d={"M35 " + (13 - 5 * i + 10 * k) + "H100"}
              stroke={i ? green : violet}
              strokeDasharray="4 3"
              strokeWidth={2.7}
            />
          ))}
          <text x={67} y={65} fontSize={16}>
            {i ? "330 × 3" : "420 × 2"}
          </text>
        </g>
      ))}
    </Sketch>
  );
}
function Duplexes({ step, row }: Context) {
  const n = step === 1 ? 4 : 8;
  return (
    <Sketch
      h={84}
      label={(n === 4 ? "第二轮，4 个" : "第三轮，8 个") + "双链。深色粗线表示原有重链，浅色细线表示新轻链。"}
    >
      {seq(n).map((i) => (
        <g key={i} transform={"translate(" + (162 + (i - (n - 1) / 2) * 39) + " 4)"}>
          <rect x={-15} width={30} height={47} rx={8} fill="white" stroke={grid} />
          {[-1, 1].map((dx) => {
            const old = i < 2 && dx === -1;
            const dim =
              row === -1
                ? false
                : step === 2
                  ? (row === 0) !== i < 2
                  : step === 3
                    ? (row === 0) !== old
                    : false;
            return (
              <path
                key={dx}
                d={"M" + 5 * dx + " 8v31"}
                strokeLinecap="round"
                stroke={old ? violet : "#8494af"}
                opacity={dim ? 0.2 : 1}
                strokeWidth={old ? 6 : 3}
              />
            );
          })}
        </g>
      ))}
      <text x={162} y={75} fontSize={15} fill={gray}>
        {n === 4 ? "第二轮" : "第三轮"}　粗线为重链，细线为轻链
      </text>
    </Sketch>
  );
}
function Families({ col }: Context) {
  return (
    <Sketch h={69} label="八个祖细胞等量贡献，每支用两个末端示意。">
      {seq(8).map((i) => (
        <g key={i} transform={"translate(" + (20 + i * 40) + " 4)"} opacity={col < 0 || col === i ? 1 : 0.35}>
          <path d="M0 14V27L-9 39M0 27L9 39" fill="none" stroke="#9aa3bc" strokeWidth={2} />
          {[0, -9, 9].map((x) => (
            <circle
              key={x}
              cx={x}
              cy={x ? 48 : 10}
              r={x ? 7 : 10}
              fill={i ? "white" : violet}
              stroke={i ? gray : violet}
              strokeWidth={1.8}
            />
          ))}
        </g>
      ))}
    </Sketch>
  );
}
function Marks({ step, row }: Context) {
  const first = step === 1;
  return (
    <Sketch
      h={first ? 58 : 104}
      label={
        first
          ? "两条旧链在十个位点都带有标记。"
          : "每个双链有一条带标记的旧链和一条不带标记的新链。实心表示有标记。"
      }
    >
      {seq(first ? 1 : 2).map((i) => (
        <g
          key={i}
          transform={"translate(0 " + (i * 50 + 4) + ")"}
          opacity={step === 3 && row >= 0 && row < 2 && i !== row ? 0.32 : 1}
        >
          <text x={23} y={28} fontSize={15}>
            {first ? "原来" : i ? "乙" : "甲"}
          </text>
          {[0, 1].map((j) => {
            const old = first || j === i;
            return (
              <g
                key={j}
                transform={"translate(0 " + (j * 19 + 11) + ")"}
                opacity={step === 2 && row >= 0 && old !== (row === 0) ? 0.3 : 1}
              >
                <path d="M54 0H317" stroke={old ? violet : gray} strokeWidth={1.8} />
                {seq(10).map((k) => (
                  <circle
                    key={k}
                    cx={64 + 27 * k}
                    cy={0}
                    r={5.6}
                    fill={old ? violet : "white"}
                    stroke={old ? violet : gray}
                    strokeWidth={1.8}
                  />
                ))}
              </g>
            );
          })}
        </g>
      ))}
    </Sketch>
  );
}
function Spots({ row }: Context) {
  return (
    <Sketch h={91} label="按面积比较，甲是一大块，乙是八小块。每个小块面积为大块的八分之一。">
      {["甲", "乙"].map((label, i) => (
        <g
          key={label}
          opacity={row < 0 || row === 2 || row === i ? 1 : 0.38}
          transform={"translate(" + i * 162 + " 0)"}
        >
          <rect x={2} y={3} height={83} width={158} rx={19} stroke="#e4d49f" fill="#fff9e4" />
          <text x={22} y={50} fontSize={17}>
            {label}
          </text>
          {i === 0 ? (
            <rect x={49} y={21} width={96} height={48} fill={violet} />
          ) : (
            seq(8).map((j) => (
              <rect
                key={j}
                x={40 + (j % 4) * 29}
                y={17 + 31 * Math.floor(j / 4)}
                width={24}
                height={24}
                fill={violet}
              />
            ))
          )}
        </g>
      ))}
    </Sketch>
  );
}

function Coordinates({ step, row, col }: Context) {
  const x = (mb: number) => 44 + 19 * mb;
  const intervals = [
    [2, 11],
    [5, 13],
    [4, 9],
  ];
  const candidates = [4.5, 7, 10];
  const focus = step === 2 ? [4.5, 5, 7, 9, 10][col] : undefined;
  return (
    <Sketch
      h={step === 2 ? 172 : 128}
      label={
        "同一把尺上的三段区间，单位 Mb。" +
        (step > 0 ? "竖带标出共同覆盖的 5 到 9。" : "") +
        (step === 2 ? "候选甲、乙、丙分别在 4.5、7、10。" : "")
      }
    >
      {step > 0 && <rect x={x(5)} y={2} width={x(9) - x(5)} height={83} rx={3} fill="#c6e9de" />}
      {intervals.map(([start, end], i) => (
        <g
          key={i}
          transform={"translate(0 " + (16 + 27 * i) + ")"}
          opacity={step < 2 && row >= 0 && row < 3 && row !== i ? 0.32 : 1}
        >
          <text x={19} y={5} fontSize={15}>
            {"一二三"[i]}
          </text>
          <path d={"M" + x(start) + " 0H" + x(end)} stroke={violet} strokeWidth={10} />
          {step > 0 && <path d={"M" + x(5) + " 0H" + x(9)} stroke={green} strokeWidth={10} />}
          {[start, end].map((v) => (
            <circle key={v} cx={x(v)} cy={0} r={5} stroke={violet} strokeWidth={2} fill="white" />
          ))}
        </g>
      ))}
      {step > 0 &&
        [5, 9].map((mb) => (
          <path key={mb} d={"M" + x(mb) + " 2V89"} stroke={green} strokeDasharray="4 3" strokeWidth={1.7} />
        ))}
      <path d="M44 89H310" stroke={gray} />
      <text x={19} y={113} fontSize={15}>
        Mb
      </text>
      {seq(15).map((mb) => (
        <g key={mb} transform={"translate(" + x(mb) + " 89)"}>
          <path d="M0 0v5" stroke={gray} />
          {(step === 0 ? mb % 2 === 0 : [0, 2, 5, 7, 9, 11, 14].includes(mb)) && (
            <text y={24} fontSize={15} fill={step > 0 && (mb === 5 || mb === 9) ? green : ink}>
              {mb}
            </text>
          )}
        </g>
      ))}
      {step === 2 &&
        candidates.map((mb, j) => (
          <g
            key={mb}
            transform={"translate(" + x(mb) + " 120)"}
            opacity={focus === undefined || focus === mb ? 1 : 0.4}
          >
            <path d="M0 1l-6 12h12Z" fill={mb === 7 ? green : violet} />
            <text y={35} fontWeight="600" fontSize={16}>
              {"甲乙丙"[j]}
            </text>
          </g>
        ))}
      {focus != null && <path d={"M" + x(focus) + " 2V89"} stroke={ink} strokeWidth={2.3} />}
    </Sketch>
  );
}
function TraitPlot() {
  const { ps, values } = phenotypeDistribution(3, 1);
  return (
    <Sketch
      h={148}
      label="理论分布，从 30 到 42 厘米，每隔两厘米一组，对应期望株数为 5、30、75、100、75、30、5。"
    >
      {ps.map((p, i) => {
        const n = Math.round(p * 320);
        return (
          <g key={i} transform={"translate(" + (24 + 46 * i) + " 0)"}>
            <rect
              x={-16}
              y={113 - n * 0.86}
              width={32}
              height={n * 0.86}
              rx={3}
              fill={i === 3 ? green : "#a29cce"}
            />
            <text y={106 - n * 0.86} fontSize={16} fontWeight={i === 3 ? 650 : 470}>
              {n}
            </text>
            <text y={136} fill={i === 3 ? green : gray} fontSize={16} fontWeight={i === 3 ? 650 : 460}>
              {values[i]}
            </text>
          </g>
        );
      })}
      <path d="M3 114H320" stroke={gray} />
      <text x={4} textAnchor="start" y={20} fontSize={15} fill={gray}>
        期望株数
      </text>
      <text x={320} textAnchor="end" y={20} fontSize={15} fill={gray}>
        横轴为厘米
      </text>
    </Sketch>
  );
}
function SexLine({ step, row, col }: Context) {
  const last = step === 3 ? 7 : step;
  const d = xPath(0, 1, last);
  const y = (p: number) => 136 - 102 * p;
  const x = (i: number) => 49 + (252 * i) / last;
  return (
    <Sketch
      h={169}
      label={
        "a 的频率。圆点表示雌性，方形表示雄性。每代雌性取双亲频率的平均，雄性取上代雌性的频率。" +
        (step === 3 ? "两条线逐渐接近三分之一。" : "")
      }
    >
      {[0, 0.5, 1].map((v) => (
        <g key={v} transform={"translate(0 " + y(v) + ")"}>
          <path d="M45 0H311" stroke={grid} />
          <text x={38} textAnchor="end" fontSize={14} y={5}>
            {100 * v}%
          </text>
        </g>
      ))}
      {step === 3 && (
        <path d={"M45 " + y(d.target) + "H311"} stroke={gray} strokeWidth={1.6} strokeDasharray="5 4" />
      )}
      {seq(last + 1).map((i) => (
        <text key={i} x={x(i)} y={158} fontSize={15}>
          {i}
        </text>
      ))}
      <text x={18} y={158} fontSize={14}>
        代
      </text>
      {[d.female, d.male].map((series, j) => {
        const c = j ? green : violet;
        return (
          <g key={j} opacity={col >= 0 && col < 2 && col !== j ? 0.33 : 1}>
            <text x={114 + j * 100} y={17} fontSize={15} fill={c}>
              {j ? "■ 雄性" : "● 雌性"}
            </text>
            <polyline
              points={series.map((p, i) => x(i) + "," + y(p)).join(" ")}
              stroke={c}
              strokeWidth={2.4}
              fill="none"
            />
            {series.map((p, i) => (
              <g key={i} transform={"translate(" + x(i) + " " + y(p) + ")"}>
                {row === i && row < 3 && <circle r={9} stroke={c} fill="white" strokeWidth={1.8} />}
                {j ? <rect x={-4} y={-4} width={8} height={8} fill={c} /> : <circle r={4.8} fill={c} />}
              </g>
            ))}
          </g>
        );
      })}
    </Sketch>
  );
}
export function Inset(ctx: Context) {
  const { id, step, row } = ctx;
  if (!id) return null;
  let plot: ReactNode = null;
  let segment = -1;
  switch (id) {
    case "C04-U02":
      if (step > 0 && step < 4) plot = <Division step={step} row={row} />;
      break;
    case "C05-U04":
      if (step >= 5) {
        plot = <MapBar names={["ec", "cv", "ct"]} left={546 / 5318} right={448 / 5318} />;
        if (step === 5) segment = row;
      }
      break;
    case "C05-U05":
      if (step >= 3) {
        plot = <MapBar names={["w", "sn³", "m"]} left={0.2} right={0.151} />;
        if (step === 3) segment = row;
      }
      break;
    case "C05-U07":
      if (step >= 4) {
        plot = <MapBar names={["v", "b", "y"]} left={0.18} right={0.28} />;
        if (step === 4) segment = row;
      }
      break;
    case "C06-U05":
      if (step === 4) plot = <Dosage {...ctx} />;
      break;
    case "C07-U05":
      if (step >= 1) plot = <Overlap {...ctx} />;
      break;
    case "C08-U03":
      if (step === 3) plot = <BondPairs {...ctx} />;
      break;
    case "C09-U01":
      if (step >= 1) plot = <Duplexes {...ctx} />;
      break;
    case "C10-U01":
      if (step <= 1) plot = <Families {...ctx} />;
      break;
    case "C11-U06":
      if (step >= 1) plot = <Marks {...ctx} />;
      break;
    case "C12-U04":
      if (step !== 2) plot = <Spots {...ctx} />;
      break;
    case "C13-U05":
      if (step <= 2) plot = <Coordinates {...ctx} />;
      break;
    case "C14-U01":
      if (step === 3) plot = <TraitPlot />;
      break;
    case "C17-U03":
      if (step > 0) plot = <SexLine {...ctx} />;
      break;
  }
  return plot ? (
    <div className="topic-inset" data-for={id} data-segment={segment}>
      {plot}
    </div>
  ) : null;
}
