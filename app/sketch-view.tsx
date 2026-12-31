import type { Ring, Windows, Family, Karyotype, Sketch } from "./sketch.ts";

function CircleMap({ data }: { data: Ring }) {
  const { nodes, marked } = data;
  const xy = (i: number, r = 75) => {
    const a = (2 * Math.PI * i) / nodes.length;
    return [152 + Math.sin(a) * r, 107 - Math.cos(a) * r];
  };
  return (
    <svg
      viewBox="0 0 304 215"
      role="img"
      aria-label={
        "从顶部顺时针读，" +
        nodes.join("、") +
        "。" +
        (marked.length ? "标出的边从第 " + marked.map((i) => i + 1).join("、") + " 格起。" : "没有标出的边。")
      }
    >
      {nodes.map((_, i) => {
        const start = xy(i),
          end = xy(i + 1),
          mid = xy(i + 0.5);
        const active = marked.includes(i);
        return (
          <g key={i}>
            <path
              d={"M" + start.join(" ") + " A75 75 0 0 1 " + end.join(" ")}
              fill="none"
              strokeWidth={active ? 5 : 3}
              stroke={active ? "#a65317" : "#b9bfd6"}
            />
            {active && (
              <rect
                x={mid[0] - 4}
                y={mid[1] - 4}
                width={8}
                height={8}
                rx={1}
                fill="#8c430f"
                transform={"rotate(45 " + mid.join(" ") + ")"}
              />
            )}
          </g>
        );
      })}
      {nodes.map((label, i) => {
        const [x, y] = xy(i);
        const [tx, ty] = xy(i, 99);
        const fill = label === "乙" ? "#0c705c" : label === "?" ? "#f3f3f9" : "#5642ad";
        return (
          <g key={i} textAnchor="middle">
            <circle
              r={14}
              cx={x}
              cy={y}
              stroke={label === "?" ? "#70758d" : "white"}
              strokeDasharray={label === "?" ? "3 3" : undefined}
              fill={fill}
            />
            <text x={x} y={y + 5.5} fontSize={16} fontWeight={580} fill={label === "?" ? "#33415f" : "#fff"}>
              {label}
            </text>
            <text x={tx} y={ty + 4.5} fontSize={12.2} fill="#515d78">
              {i + 1}
            </text>
          </g>
        );
      })}
      <text x={152} y={105} fill="#33415f" textAnchor="middle" fontSize={14}>
        顺时针读
      </text>
      <path d="M130 117h42l-5 -5 M172 117l-5 5" stroke="#516486" fill="none" strokeWidth={1.5} />
    </svg>
  );
}
function WindowsMap({ data }: { data: Windows }) {
  const left = Math.min(...data.windows.map((e) => e[0])) - 1,
    right = Math.max(...data.windows.map((e) => e[1])) + 1;
  const x = (n: number) => 35 + (254 * (n - left)) / (right - left);
  return (
    <svg
      viewBox="0 0 304 122"
      role="img"
      aria-label={data.windows
        .map(([a, b], i) => (i ? "乙" : "甲") + "在第 " + a + " 拍以后、至迟第 " + b + " 拍出现")
        .join("。")}
    >
      {Array.from({ length: right - left + 1 }, (_, i) => left + i).map((t) => (
        <line key={t} x1={x(t)} x2={x(t)} y1={28} y2={107} stroke="#ccd0df" strokeDasharray="3 3" />
      ))}
      {data.windows.map(([a, b], i) => {
        const y = 38 + 53 * i;
        const color = i ? "#0c705c" : "#5642ad";
        return (
          <g key={i} fill={color} fontSize="14" textAnchor="middle">
            <text x={14} y={y + 5}>
              {i ? "乙" : "甲"}
            </text>
            <line y1={y} y2={y} x1={35} x2={289} stroke="#b4bacf" />
            <line y1={y} y2={y} x1={x(a)} x2={x(b)} stroke={color} strokeWidth={4} />
            <circle cx={x(a)} cy={y} r={5} fill="white" strokeWidth={2.5} stroke={color} />
            <circle cx={x(b)} cy={y} r={6} />
            <text x={x(a)} y={y - 13}>
              {a}
            </text>
            <text x={x(b)} y={y - 13}>
              {b}
            </text>
          </g>
        );
      })}
      <text x="302" y="118" fontSize="12" textAnchor="end" fill="#4d5671">
        时间（拍） →
      </text>
    </svg>
  );
}
function FamilyMap({ data }: { data: Family }) {
  const branch = (i: number) => (i ? "乙" : "甲");
  const parent = (i: number) => branch(i) + "的" + (data.parents[i] ? "父亲" : "母亲");
  const child = (i: number) => branch(i) + " · " + (data.children[i] ? "XY" : "XX");
  const probability = (i: number) => 100 * data.weights[i] + "%";
  const description = [0, 1]
    .map((i) => child(i) + " 的随机一份 X 来自" + parent(i) + "的概率为 " + probability(i))
    .join("。");
  return (
    <svg viewBox="0 0 304 234" role="img" aria-label={"两位手足的双亲是共同祖辈。" + description}>
      <g textAnchor="middle" fontSize="14" fill="#33415f">
        <path
          d="M108 23 H196 M152 23 V57 H72 V83 M152 57 H232 V83"
          stroke="#687491"
          strokeWidth="2.2"
          fill="none"
        />
        {[0, 1].map((i) => {
          const x = i ? 232 : 72;
          const ok = data.weights[i] > 0;
          const color = ok ? "#5642ad" : "#666d86";
          return (
            <g key={i}>
              <rect x={x - 47} y={6} width={94} height={34} rx={9} fill="#ebeff8" stroke="#7584a1" />
              <text x={x} y={28}>
                {i ? "祖辈 · XY" : "祖辈 · XX"}
              </text>
              <rect x={x - 58} y={80} width={116} height={34} rx={9} fill="#e0f3ec" stroke="#0c705c" />
              <text x={x} y={102}>
                {parent(i)} · {data.parents[i] ? "XY" : "XX"}
              </text>
              <path
                d={"M" + x + " 114V186"}
                fill="none"
                stroke={color}
                strokeWidth={3}
                strokeDasharray={ok ? undefined : "4 5"}
              />
              {ok ? (
                <path d={"M" + (x - 6) + " 128l6 -8 6 8"} stroke={color} fill="none" strokeWidth={2.5} />
              ) : (
                <path d={"M" + (x - 6) + " 146l12 12 m0 -12l-12 12"} stroke="#934613" strokeWidth={3} />
              )}
              <text x={x + 34} y={156} fontWeight="650" fill={color}>
                {probability(i)}
              </text>
              <rect x={x - 43} y={185} width={86} height={34} rx={9} fill={color} />
              <text x={x} y={207} fill="white" fontWeight="650">
                {child(i)}
              </text>
            </g>
          );
        })}
        <text x={152} y={74} fontSize="12.5">
          同胞手足
        </text>
      </g>
    </svg>
  );
}
function KaryotypeMap({ data }: { data: Karyotype }) {
  return (
    <svg
      viewBox="0 0 304 171"
      role="img"
      aria-label={data.labels.map((s, i) => String.fromCharCode(65 + i) + " " + s).join("，")}
    >
      {[10, 57, 104, 138].map((y) => (
        <path key={y} d={"M2 " + y + "h300"} stroke="#bdc4d9" strokeDasharray="4 4" />
      ))}
      {data.labels.map((s, i) => {
        const long = s[0] === "长";
        const length = long ? 128 : 94;
        const center = s[1] === "中" ? length * 0.5 : length * 0.3;
        const lower = center + 9;
        const band = lower + (length - lower) * 0.38;
        return (
          <g key={i} transform={"translate(" + (27 + 50 * i) + " 10)"}>
            {!s[1] ? (
              <rect x={-12} width="24" height={length} fill="#c9c6e7" stroke="#514589" rx="12" />
            ) : (
              <>
                <path
                  d={
                    "M-12 13 Q-12 0 0 0 Q12 0 12 13 V" +
                    (center - 11) +
                    " Q12 " +
                    (center - 6) +
                    " 5 " +
                    (center - 1) +
                    " V" +
                    (center + 1) +
                    " Q12 " +
                    (center + 6) +
                    " 12 " +
                    (center + 11) +
                    " V" +
                    (length - 13) +
                    " Q12 " +
                    length +
                    " 0 " +
                    length +
                    " Q-12 " +
                    length +
                    " -12 " +
                    (length - 13) +
                    " V" +
                    (center + 11) +
                    " Q-12 " +
                    (center + 6) +
                    " -5 " +
                    (center + 1) +
                    " V" +
                    (center - 1) +
                    " Q-12 " +
                    (center - 6) +
                    " -12 " +
                    (center - 11) +
                    "Z"
                  }
                  fill="#c9c6e7"
                  stroke="#514589"
                  strokeWidth={1.4}
                />
                <line x1={-5} x2={5} y1={center} y2={center} stroke="#514589" strokeWidth={3} />
              </>
            )}
            {s[2] && <rect x={-12} width={24} y={band - 3} height="6" fill="#43377d" />}
            {s[2] === "二" && <rect x={-12} width={24} y={band + 7} height="6" fill="#43377d" />}
            <text y={153} textAnchor="middle" fontSize={15} fill="#33415f" fontWeight={630}>
              {String.fromCharCode(65 + i)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export function StudySketch({ data }: { data: Sketch }) {
  return (
    <figure className="study-sketch">
      <figcaption>{data.title}</figcaption>
      {data.kind === "karyotype" ? (
        <KaryotypeMap data={data} />
      ) : data.kind === "ring" ? (
        <CircleMap data={data} />
      ) : data.kind === "family" ? (
        <FamilyMap data={data} />
      ) : (
        <WindowsMap data={data} />
      )}
      <p>{data.caption}</p>
    </figure>
  );
}
