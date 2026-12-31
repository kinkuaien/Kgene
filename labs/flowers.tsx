import { usePreset } from "./compare.tsx";
import { useId, useState } from "react";
import { Dices } from "lucide-react";
import { Panel, Seg, Meters, green, violet } from "./ui.tsx";
import { cross, counts, percent, seq, sample, seeded } from "./math.ts";

// Each flower is a small botanical drawing, so its petals can respond to the model.
export function Pea({
  white = false,
  pink = false,
  red = false,
  mirror = false,
  compact = false,
}: {
  white?: boolean;
  pink?: boolean;
  red?: boolean;
  mirror?: boolean;
  compact?: boolean;
}) {
  const id = "pea" + useId().replace(/\W/g, ""),
    url = (name: string) => "url(#" + id + name + ")";
  const c = white
    ? ["#FFFFFF", "#FCFCF9", "#D6DDD9", "#ADB8C2", "#FCFEFC", "#CFD8D9", "#F3F3EB", "#BDC7D0"]
    : pink
      ? ["#fff3f5", "#ffb4cc", "#e27093", "#b43b66", "#fff9fa", "#c0496a", "#fa8eb2", "#e596a8"]
      : red
        ? ["#ffa6ae", "#e25268", "#bb2549", "#831c40", "#ffcdcd", "#9e2340", "#ec6774", "#a9274d"]
        : ["#d7beff", "#996cde", "#6840ad", "#49257f", "#eedfff", "#532680", "#aa7ce7", "#784fb6"];
  return (
    <svg viewBox="0 0 140 134" aria-hidden="true" focusable="false" className="pea-flower">
      <defs>
        <linearGradient id={id + "front"} x1="0%" x2="90%" y1="0%" y2="100%">
          <stop stopColor={c[4]} />
          <stop offset=".49" stopColor={c[6]} />
          <stop offset="1" stopColor={c[5]} />
        </linearGradient>
        <radialGradient id={id + "banner"} cx="45%" cy="100%" r="92%">
          <stop stopColor={c[4]} />
          <stop offset=".26" stopColor={c[2]} />
          <stop offset=".69" stopColor={c[1]} />
          <stop offset="1" stopColor={c[0]} />
        </radialGradient>
        <linearGradient id={id + "leaf"} x1="16%" x2="80%" y1="0" y2="100%">
          <stop stopColor="#9dc46e" />
          <stop offset=".52" stopColor="#579864" />
          <stop offset="1" stopColor="#337255" />
        </linearGradient>
        <linearGradient id={id + "green"} x1="0" x2="1">
          <stop stopColor="#347157" />
          <stop offset=".5" stopColor="#74a957" />
          <stop offset="1" stopColor="#a3bf60" />
        </linearGradient>
        <linearGradient id={id + "wing"} x1="0" y1="0" x2=".5" y2="1">
          <stop stopColor={c[0]} />
          <stop offset=".45" stopColor={c[6]} />
          <stop offset="1" stopColor={c[2]} />
        </linearGradient>
        <g id={id + "leafshape"}>
          <path
            d="M0 0 Q-7 -34 39 -38 C41 -16 32 1 0 0Z"
            fill={url("leaf")}
            stroke="#4b865b"
            strokeWidth=".85"
          />
          <path d="M0 0C9 -11 21 -17 39 -38C34 -8 19 -2 0 0Z" fill="#1a6049" opacity=".16" />
          <g stroke="#cae6a4" opacity=".8" strokeWidth=".9" fill="none">
            <path d="M0 0Q21 -17 38 -37M8 -7L9 -22M17 -15L20 -29M18 -16L31 -17M8 -7L22 -8" />
          </g>
        </g>
      </defs>
      <g transform={mirror ? "translate(140 0) scale(-1 1)" : undefined}>
        {!compact && (
          <path
            d="M55 107C39 82 15 87 12 64C10 49 27 51 23 61C21 67 15 65 17 60M92 88 C110 57 126 78 130 51C132 42 121 41 121 49C121 54 126 55 126 51"
            fill="none"
            stroke="#6a9b53"
            strokeWidth="1.65"
            strokeLinecap="round"
          />
        )}
        <path
          d="M58 130 Q57 109 68 93Q75 81 66 61M62 110 Q47 99 39 86 M64 103 Q85 100 99 78"
          fill="none"
          stroke="#347450"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M59 128 Q60 109 70 93Q75 81 67 62 M65 102 Q86 98 99 78"
          fill="none"
          stroke="#9ac764"
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <use href={"#" + id + "leafshape"} transform="translate(93 85) rotate(-12) scale(.78)" />
        <use href={"#" + id + "leafshape"} transform="translate(55 105) scale(-1 1) rotate(5) scale(.95)" />
        <use href={"#" + id + "leafshape"} transform="translate(65 105) rotate(36) scale(1.23 .92)" />
        <path d="M59 122 Q41 128 25 110Q43 101 59 122" fill={url("green")} />
        <path d="M60 122 Q45 114 29 111" stroke="#d7e99f" fill="none" strokeWidth="1" />
        <path d="M70 78 L54 66 L61 64 L53 49 Q70 55 73 61 L83 54 Q81 71 70 78Z" fill={url("green")} />
        <g stroke={c[3]} strokeLinejoin="round" strokeWidth={white ? 1.35 : 0.83}>
          <path
            d="M65 60 C49 55 24 46 31 23 Q34 12 47 10 C59 8 61 14 66 12 C75 3 91 3 99 11 C113 20 111 34 105 42 C100 49 91 52 83 53 Q70 55 65 60Z"
            fill={url("banner")}
          />
          <path d="M66 55 C53 36 38 37 33 23 C33 43 52 55 66 55Z" fill={c[2]} opacity=".32" stroke="none" />
          <g stroke={c[7]} strokeWidth=".79" fill="none" opacity=".67">
            <path d="M67 53 C60 32 64 25 65 14M68 54 C67 36 75 28 77 12M66 51 C59 34 51 33 45 18M71 51 C85 33 95 31 102 18M73 50C86 41 101 41 105 31M64 51C55 39 46 39 34 29M69 48C74 35 83 29 88 15" />
            <path stroke={c[4]} d="M63 48 C55 28 59 23 54 16M73 47C79 34 92 31 97 13M68 45C68 32 72 21 70 14" />
          </g>
          <path d="M70 68 Q65 59 76 48 C86 37 103 35 107 44 C114 63 89 75 70 68Z" fill={url("wing")} />
          <path d="M66 67 C78 50 95 48 96 57 C96 66 76 73 66 67Z" fill={c[3]} opacity=".66" />
          <path
            d="M74 64 C70 53 60 46 51 44 C41 41 29 45 29 54 Q30 66 42 70 C57 76 65 70 74 64Z"
            fill={url("front")}
          />
          <path d="M70 68 C61 54 43 51 34 56 C41 73 55 75 70 68Z" fill={c[5]} opacity=".46" strokeWidth=".5" />
          <path d="M37 52 Q56 50 67 63" fill="none" stroke={c[4]} strokeWidth="1.3" opacity=".64" />
          <path d="M59 57C68 49 72 56 80 57Q90 59 90 51 C92 64 75 67 68 66Q64 65 59 57Z" fill="#fff4dd" />
          <path d="M71 59Q82 59 85 57" fill="none" stroke="#eeb83d" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M66 78 Q64 74 53 69 L67 70 L77 65 Q75 73 66 78" fill="#619650" />
      </g>
    </svg>
  );
}
const genes = ["AA", "Aa", "aa"] as const;
type Gene = (typeof genes)[number];
function ParentTools({ mother, father, set }: { mother: Gene; father: Gene; set: (a: Gene, b: Gene) => void }) {
  return (
    <>
      <Seg<Gene> label="母本基因型" showLabel values={genes} value={mother} set={(m) => set(m, father)} />
      <Seg<Gene> label="父本基因型" showLabel values={genes} value={father} set={(f) => set(mother, f)} />
    </>
  );
}
function Ratios({ purple }: { purple: number }) {
  return (
    <div className="pea-ratio" aria-live="polite">
      <div>
        <span>
          <i />
          紫花 <b>{percent(purple)}</b>
        </span>
        <span>
          <i />
          白花 <b>{percent(1 - purple)}</b>
        </span>
      </div>
      <div className="pea-line">
        <i style={{ width: percent(purple) }} />
      </div>
    </div>
  );
}
export function Family() {
  const preset = usePreset();
  const [m, mother] = useState<Gene>("Aa"),
    [f, father] = useState<Gene>(preset === 2 ? "aa" : "Aa"),
    [focus, pick] = useState(3);
  const cells = cross(m, f),
    colored = cells.filter((c) => c.g !== "aa").length;
  const chosen = cells[focus];
  function change(a: Gene, b: Gene) {
    mother(a);
    father(b);
    pick(3);
  }
  return (
    <Panel
      title="追踪豌豆的花色"
      caption="改变双亲的基因型，点一株子代，看看它的两个字母来自哪里。"
      reset={() => change("Aa", "Aa")}
      chart={
        <div className="pea-stage">
          <div className="pea-parents">
            <div>
              <Pea white={m === "aa"} />
              <span>
                母本 <b>{m}</b>
              </span>
            </div>
            <span className="pea-cross" aria-label="杂交">
              ×
            </span>
            <div>
              <Pea white={f === "aa"} mirror />
              <span>
                父本 <b>{f}</b>
              </span>
            </div>
          </div>
          <svg className="pea-branches" aria-hidden="true" viewBox="0 0 400 32" preserveAspectRatio="none">
            <path
              d="M200 0V14M50 32V21Q50 14 57 14H343Q350 14 350 21V32M150 14V32M250 14V32"
              stroke="#a6afc6"
              strokeWidth="1.4"
              fill="none"
            />
            {[50, 150, 250, 350].map((v, i) => (
              <circle
                key={v}
                cx={v}
                cy={28}
                r={i === focus ? 3.2 : 2.5}
                fill={i === focus ? violet : "#8791a6"}
              />
            ))}
          </svg>
          <div className="pea-children" role="group" aria-label="四个等可能的子代组合">
            {cells.map(({ m, f, g }, i) => (
              <button
                key={i}
                aria-label={
                  "子代组合 " +
                  (i + 1) +
                  "，" +
                  g +
                  "，" +
                  (g === "aa" ? "白花" : "紫花") +
                  "，母方 " +
                  m +
                  " 父方 " +
                  f
                }
                aria-pressed={focus === i}
                onClick={() => pick(i)}
              >
                <Pea white={g === "aa"} compact mirror={i % 2 === 1} />
                <span>
                  <b>{g}</b> <small>{g === "aa" ? "白花" : "紫花"}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      }
      controls={
        <>
          <ParentTools mother={m} father={f} set={change} />
          <Ratios purple={colored / 4} />
          <button
            className="secondary"
            onClick={() => (m === "Aa" && f === "aa" ? change("AA", "aa") : change("Aa", "aa"))}
          >
            {m === "Aa" && f === "aa" ? "试试 AA × aa" : "试试 Aa × aa"}
          </button>
        </>
      }
      footer={
        <div className="pea-interp" aria-live="polite">
          <span>
            <b style={{ color: violet }}>母方 {chosen.m}</b> ＋ <b style={{ color: green }}>父方 {chosen.f}</b>
            　→　<b>{chosen.g}</b>
          </span>
          <p>
            {chosen.g === "aa"
              ? "两份都是 a，没有显性 A，因此开白花。"
              : chosen.g === "Aa"
                ? "一份 A 已足以表现紫花。另一份 a 仍可传给下一代。"
                : "两份都是 A，开紫花。它在这个位点只能传出 A。"}
            四格表示四条等可能的组合路径，实际四株的花色会有随机差异。
          </p>
        </div>
      }
    />
  );
}
export function Alleles() {
  const preset = usePreset();
  const [a, changeA] = useState(preset === 2 ? "a" : "A"),
    [b, changeB] = useState("a");
  const g = [a, b].sort().join(""),
    types = a === b ? a : "A、a";
  return (
    <Panel
      title="一个位置，两份信息"
      caption="逐条切换同源染色体上的版本。先猜花色，再看能产生几类配子。"
      reset={() => {
        changeA("A");
        changeB("a");
      }}
      chart={
        <>
          <div className="locus-view">
            <div className="homologs">
              {[a, b].map((v, i) => (
                <button
                  key={i}
                  aria-label={(i === 0 ? "母" : "父") + "方 " + v + "，点击改变版本"}
                  onClick={() => [changeA, changeB][i](v === "A" ? "a" : "A")}
                >
                  <span>{i === 0 ? "母方" : "父方"}</span>
                  <i>
                    <strong>{v}</strong>
                  </i>
                </button>
              ))}
            </div>
            <div className="locus-arrow">→</div>
            <div className="flower-call">
              <Pea white={g === "aa"} />
              <b>
                {g}　{g === "aa" ? "白花" : "紫花"}
              </b>
            </div>
          </div>
          <Meters
            items={[
              ["基因座", "1 个"],
              ["等位基因组合", g, violet],
              ["可传递的版本", types, green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Seg label="母方版本" values={["A", "a"]} value={a} set={changeA} showLabel />
          <Seg label="父方版本" values={["A", "a"]} value={b} set={changeB} showLabel />
          <p className="explain">A 对 a 完全显性。两条同源染色体上，标出的都是同一个基因座。</p>
        </>
      }
      footer={
        <>
          {a === b ? "两份相同，这是纯合子。" : "两份不同，这是杂合子。正常分离时，两类配子各约一半。"} 试着比较
          AA 和 Aa。紫花外观不能把这两种基因型分开。
        </>
      }
    />
  );
}
export function Seed({ wrinkled = false }: { wrinkled?: boolean }) {
  const id = "seed" + useId().replace(/\W/g, "");
  return (
    <svg aria-hidden="true" viewBox="0 0 80 76" className="pea-flower">
      <defs>
        <radialGradient id={id} cx=".32" cy=".23" r=".8">
          <stop stopColor="#fff1a0" />
          <stop offset=".48" stopColor="#ecc451" />
          <stop offset=".84" stopColor="#dda338" />
          <stop offset="1" stopColor="#b77721" />
        </radialGradient>
      </defs>
      <ellipse fill="#574020" opacity=".11" cx={41} cy={66} rx={24} ry={5} />
      {!wrinkled ? (
        <>
          <path
            d="M9 36 C9 19 20 7 36 6 C52 5 70 15 70 36 C70 55 60 66 44 67 C23 69 9 56 9 36Z"
            fill={"url(#" + id + ")"}
            stroke="#ba8027"
            strokeWidth="1.2"
          />
          <path d="M14 29Q18 12 37 10" fill="none" stroke="#fff9bb" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M53 51Q58 48 60 43"
            fill="none"
            stroke="#bb7a25"
            strokeWidth="3"
            strokeLinecap="round"
            opacity=".6"
          />
        </>
      ) : (
        <>
          <path
            d="M9 38Q4 26 18 25Q18 5 35 12 Q45 2 51 16 Q69 8 67 28 Q78 42 65 49 Q62 65 44 60 C31 73 30 54 21 59 Q6 60 12 49 Q2 46 9 38Z"
            stroke="#9f671d"
            strokeWidth="1.2"
            fill={"url(#" + id + ")"}
          />
          <g fill="none" strokeWidth="2.8" strokeLinecap="round">
            <path
              d="M19 25 Q23 32 35 31T49 43Q55 48 65 48 M37 14 C28 37 56 17 51 16 M12 49Q19 34 28 42T44 60 M66 29Q53 23 56 34"
              stroke="#9c671f"
              opacity=".7"
            />
            <path
              d="M13 33Q15 35 25 35 M18 47Q27 38 33 50 M21 22Q25 13 29 16M40 34Q52 31 54 43 M54 20 Q63 14 63 23"
              stroke="#fff2a1"
            />
          </g>
        </>
      )}
    </svg>
  );
}
export function Punnett() {
  const preset = usePreset();
  const [m, mother] = useState<Gene>("Aa"),
    [f, father] = useState<Gene>("Aa"),
    [n, size] = useState(16),
    [seed, reroll] = useState(6);
  const [smooth, restrict] = useState(preset === 2 ? true : false);
  const cells = cross(m, f),
    distribution = counts(
      cells.map((t) => t.g),
      Array.from(genes),
    ),
    p = distribution[2] / 4;
  const white = sample(n, p, seeded(seed)),
    denominator = smooth ? 4 - distribution[2] : 4;
  const [ix, pick] = useState(preset ? 1 : 3);
  function change(a: Gene, b: Gene) {
    mother(a);
    father(b);
    pick(3);
    restrict(false);
    reroll(6);
  }
  return (
    <Panel
      title="从四格棋盘到条件概率"
      caption="行取母方配子，列取父方配子。切换到「只看平滑」，观察留下几格，其中有几格是 Aa。"
      reset={() => {
        change("Aa", "Aa");
        size(16);
      }}
      chart={
        <>
          <div className="punnett-with-result">
            <div className="punnett" role="group" aria-label="孟德尔棋盘">
              <span>母＼父</span>
              {f.split("").map((v, i) => (
                <b key={i} className={i === ix % 2 ? "active" : ""}>
                  {v}
                </b>
              ))}
              {seq(2).map((row) => (
                <div className="grid-row" key={row}>
                  <b className={Math.floor(ix / 2) === row ? "active" : ""}>{m[row]}</b>
                  {seq(2).map((col) => {
                    const i = row * 2 + col,
                      g = cells[i].g,
                      deleted = smooth && g === "aa";
                    return (
                      <button
                        key={col}
                        className={deleted ? "excluded" : ""}
                        aria-pressed={ix === i}
                        onClick={() => pick(i)}
                        aria-label={
                          "第" + (row + 1) + "行第" + (col + 1) + "列 " + g + (deleted ? "，不纳入分母" : "")
                        }
                      >
                        <Seed wrinkled={g === "aa"} />
                        <b>{g}</b>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="genotype-list">
              <p>{smooth ? "平滑种子中" : "全部种子中"}</p>
              {genes.map((g, i) => (
                <div key={g}>
                  <span>{g}</span>
                  <b>
                    {denominator
                      ? i === 2 && smooth
                        ? "已排除"
                        : percent(distribution[i] / denominator)
                      : "无样本"}
                  </b>
                </div>
              ))}
              <p>杂合子的比例</p>
              <strong>{denominator ? distribution[1] + " / " + denominator : "无法定义"}</strong>
              <small>每格原本等可能</small>
            </div>
          </div>
          <p className="explain">
            选中格由母方 {cells[ix].m} 和父方 {cells[ix].f} 组成，写作 {cells[ix].g}。
            {cells[ix].g === "aa"
              ? smooth
                ? "皱褶种子不再计入分母。"
                : "它是一粒皱褶种子。"
              : "它是一粒平滑种子。"}
            {smooth && denominator === 0 ? "当前双亲不会产生平滑后代。" : ""}
          </p>
        </>
      }
      controls={
        <>
          <ParentTools mother={m} father={f} set={change} />
          <Seg
            label="计算范围"
            showLabel
            values={[0, 1]}
            names={["所有种子", "只看平滑"]}
            value={+smooth}
            set={(v) => restrict(!!v)}
          />
          <Seg label="随机抽取种子数" showLabel values={[16, 100, 1000]} value={n} set={size} />
          <button className="secondary" onClick={() => reroll((s) => s + 1)}>
            <Dices size={17} />
            再抽一批
          </button>
        </>
      }
      footer={
        <span aria-live="polite">
          从全部后代中第 {seed - 5} 次抽样，{n} 粒中有 {white} 粒皱褶，实测 {percent(white / n)}，理论值为{" "}
          {percent(p)}。
          {p === 0
            ? "至少一方只能传出 A。"
            : p === 1
              ? "双方都只能传出 a。"
              : "增大样本量通常会缩小比例的波动，但单次结果仍有随机性。"}
        </span>
      }
    />
  );
}
