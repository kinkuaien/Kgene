import { usePreset } from "./compare.tsx";
import { useState, type ReactNode } from "react";
import { Panel, Range, Seg, Select, Meters, ink, green, violet, amber, blue, gray, grid } from "./ui.tsx";
import { fmt, percent, seq } from "./math.ts";
import {
  cisTrans,
  sugars,
  translation,
  silence,
  methylation,
  corePosition,
  binding,
  transposition,
  cointegrates,
  mosaic,
  recombination,
  transcript,
  ancestor,
  splice,
  chooseExon,
  markers,
  intersection,
  contact,
  parentalLoss,
  steadyState,
} from "./regulation-math.ts";

const pale = (color: string) =>
  color === green
    ? "#e2f4ed"
    : color === violet
      ? "#eeeafb"
      : color === blue
        ? "#e6effe"
        : color === amber
          ? "#fbeedd"
          : "#eef0f6";
type Child = { children: ReactNode };
function Scene({ label, height, children }: Child & { label: string; height: number }) {
  return (
    <svg
      className="regulation-scene"
      viewBox={"0 0 360 " + height}
      width={360}
      height={height}
      role="img"
      aria-label={label}
    >
      {children}
    </svg>
  );
}
function T({
  x,
  y,
  c = ink,
  anchor = "middle",
  size = 18,
  bold = false,
  children,
}: Child & {
  x: number;
  y: number;
  c?: string;
  anchor?: "middle" | "start" | "end";
  size?: number;
  bold?: boolean;
}) {
  return (
    <text
      x={x}
      y={y}
      fill={c}
      fontSize={size}
      fontWeight={bold ? 640 : 500}
      textAnchor={anchor}
      dominantBaseline="central"
    >
      {children}
    </text>
  );
}
function Box({
  x,
  y,
  w,
  h = 34,
  c = violet,
  dash = false,
  children,
}: Child & { x: number; y: number; w: number; h?: number; c?: string; dash?: boolean }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={7}
        fill={dash ? "white" : pale(c)}
        stroke={c}
        strokeWidth={1.5}
        strokeDasharray={dash ? "5 4" : undefined}
      />
      <T x={x + w / 2} y={y + h / 2} c={c} bold>
        {children}
      </T>
    </g>
  );
}
function Arrow({ x, to, y, c = gray }: { x: number; to: number; y: number; c?: string }) {
  const d = to >= x ? 1 : -1;
  return (
    <path
      d={
        "M" +
        x +
        " " +
        y +
        "H" +
        (to - 2 * d) +
        " M" +
        (to - d * 8) +
        " " +
        (y - 6) +
        "L" +
        to +
        " " +
        y +
        "l" +
        -8 * d +
        " 6"
      }
      fill="none"
      stroke={c}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function Bar({
  y,
  label,
  value,
  limit = 100,
  c,
  unit = "",
}: {
  y: number;
  label: string;
  value: number;
  limit?: number;
  c: string;
  unit?: string;
}) {
  return (
    <g>
      <T x={12} y={y} anchor="start">
        {label}
      </T>
      <rect x={114} y={y - 8} width={153} height={16} rx={5} fill={grid} />
      <rect x={114} y={y - 8} width={(153 * value) / limit} height={16} rx={5} fill={c} />
      <T x={348} y={y} anchor="end" c={c} bold>
        {fmt(value)}
        {unit}
      </T>
    </g>
  );
}
function Result({ children }: Child) {
  return (
    <div className="regulation-result" role="status" aria-atomic="true">
      {children}
    </div>
  );
}
type Control = { label: string; names: string[]; value: number; set: (n: number) => void };
function Pick({ names, ...props }: Control) {
  return <Seg showLabel {...props} names={names} values={seq(names.length)} />;
}
function Menu({ names, ...props }: Control) {
  return <Select {...props} names={names} values={seq(names.length)} />;
}

// 第 11 章
function Copies() {
  const preset = usePreset();
  const [protein, setProtein] = useState(1),
    [local, setLocal] = useState(preset === 2 ? 2 : 1),
    [signal, setSignal] = useState(0);
  const { active, blocked } = cisTrans(protein, local, signal);
  const result = ["甲的 Z", "乙的 Y"].map((s, i) => s + (blocked[i] ? "受阻遏" : "表达")).join("，");
  return (
    <Panel
      title="两份 DNA 共用阻遏蛋白"
      caption="先改变诱导物，再交换异常操纵序列的位置，观察哪一份仍能表达。"
      reset={() => {
        setProtein(1);
        setLocal(1);
        setSignal(0);
      }}
      chart={
        <Scene
          label={
            ["没有功能阻遏蛋白", "正常阻遏蛋白", "超阻遏蛋白"][protein] +
            "，" +
            ["两份都是 O⁺", "甲是 Oᶜ", "乙是 Oᶜ"][local] +
            "。" +
            result
          }
          height={258}
        >
          <Box x={67} y={12} w={226} c={active ? amber : gray}>
            {["无功能阻遏蛋白", signal ? "正常蛋白已结合诱导物" : "正常蛋白可结合", "Iˢ 蛋白可结合"][protein]}
          </Box>
          {["甲", "乙"].map((name, i) => {
            const y = 99 + i * 94,
              off = blocked[i],
              resistant = local === i + 1;
            return (
              <g key={i}>
                <path d={"M35 " + y + "H343"} stroke={gray} strokeWidth={3} />
                <T x={17} y={y} bold>
                  {name}
                </T>
                <Box x={43} y={y - 17} w={47} c={gray}>
                  P
                </Box>
                <Box x={98} y={y - 17} w={64} c={resistant ? violet : blue} dash={resistant}>
                  {resistant ? "Oᶜ" : "O⁺"}
                </Box>
                <Box x={174} y={y - 17} w={55} c={off ? gray : green}>
                  {i ? "Y⁺" : "Z⁺"}
                </Box>
                <T x={130} y={y - 34} c={off ? amber : gray} size={17}>
                  {off ? "已占据" : resistant ? "不能结合" : "未占据"}
                </T>
                {off ? (
                  <path d={"M238 " + (y - 8) + "l16 16 m0 -16l-16 16"} stroke={amber} strokeWidth={4} />
                ) : (
                  <Arrow x={236} to={257} y={y} c={green} />
                )}
                <Box x={264} y={y - 17} w={77} c={off ? amber : green}>
                  {off ? "受阻遏" : "表达"}
                </Box>
                <T x={181} y={y + 36} size={17} c={gray}>
                  {i ? "乳糖透过酶" : "β-半乳糖苷酶"}
                </T>
              </g>
            );
          })}
        </Scene>
      }
      controls={
        <>
          <Pick
            label="细胞内的阻遏蛋白来源"
            names={["仅 I⁻", "有 I⁺", "有 Iˢ"]}
            value={protein}
            set={setProtein}
          />
          <Pick label="Oᶜ 所在的 DNA" names={["都没有", "甲", "乙"]} value={local} set={setLocal} />
          <Pick label="诱导物" names={["无", "有"]} value={signal} set={setSignal} />
        </>
      }
      footer={
        <Result>
          <strong>{result}。</strong>
          {active ? "有活性的蛋白可以同时作用于两份 O⁺。" : "此时没有能占据 O⁺ 的活性阻遏蛋白。"}
          {local ? "Oᶜ 只使相连的那份免于阻遏。" : ""}仅显示各自的功能基因，假定正调控充分，忽略漏表达。
        </Result>
      }
    />
  );
}

function Operons() {
  const preset = usePreset();
  const [mode, setMode] = useState(0),
    [l, setL] = useState(1),
    [g, setG] = useState(preset === 2 ? 1 : 0),
    [rich, setRich] = useState(0),
    [r, setR] = useState(1);
  const { blocked, activated, level } = sugars(l, g);
  const levels = ["极低", "较弱", "强"];
  const starts = r && rich ? 20 : 100,
    through = starts * (rich ? 0.2 : 0.9);
  return (
    <Panel
      title="转录为何开而不强"
      caption="切换两种糖，比较阻遏和激活。再看色氨酸如何分别影响起始与读穿。"
      reset={() => {
        setMode(0);
        setL(1);
        setG(0);
        setRich(0);
        setR(1);
      }}
      chart={
        mode === 0 ? (
          <>
            <Scene
              height={149}
              label={
                "乳糖操纵子。LacI " +
                (blocked ? "占据" : "释放") +
                "，CAP " +
                (activated ? "激活" : "激活弱") +
                "，表达" +
                levels[level]
              }
            >
              <T x={87} y={22} bold c={blue}>
                cAMP 与 CAP
              </T>
              <T x={267} y={22} bold c={amber}>
                LacI
              </T>
              <Box x={14} y={43} w={146} c={activated ? blue : gray}>
                {activated ? "促进起始" : "激活不足"}
              </Box>
              <Box x={199} y={43} w={146} c={blocked ? amber : green}>
                {blocked ? "占据 O" : "解除阻遏"}
              </Box>
              <path d="M87 77 V94 H272 V77 M180 94 V108" fill="none" stroke={gray} strokeWidth={2} />
              <Box x={83} y={106} w={194} c={[gray, amber, green][level]}>
                lac 转录{levels[level]}
              </Box>
            </Scene>
            <div className="table-wrap">
              <table className="study-table regulation-matrix" aria-label="两种糖的四种背景">
                <thead>
                  <tr>
                    <th scope="col">乳糖</th>
                    <th scope="col">低葡萄糖</th>
                    <th scope="col">高葡萄糖</th>
                  </tr>
                </thead>
                <tbody>
                  {[0, 1].map((i) => (
                    <tr key={i}>
                      <th scope="row">{i ? "有" : "无"}</th>
                      {[0, 1].map((j) => (
                        <td key={j} aria-current={i === l && j === g ? "true" : undefined}>
                          {i === l && j === g ? "✓ " : ""}
                          {levels[sugars(i, j).level]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <Scene height={243} label={"色氨酸衰减。起始 " + starts + " 次，读穿 " + through + " 次"}>
            <T x={180} y={22} c={ink} bold>
              {rich ? "核糖体前进，遮住第 2 区" : "核糖体停在第 1 区"}
            </T>
            <path d="M16 96H344" stroke={gray} strokeWidth={3} />
            <path
              d={"M" + (rich ? 219 : 141) + " 82 v-12 q0 -18 18 -18h42q18 0 18 18v12"}
              stroke={rich ? amber : green}
              fill="none"
              strokeWidth={4}
            />
            {seq(4).map((i) => (
              <Box
                key={i}
                x={36 + 78 * i}
                y={79}
                w={52}
                c={i === 2 || i === (rich ? 3 : 1) ? (rich ? amber : green) : gray}
              >
                {i + 1}
              </Box>
            ))}
            <T x={180} y={139} c={rich ? amber : green}>
              {rich ? "3 与 4 配对，易提前终止" : "2 与 3 配对，利于读穿"}
            </T>
            <Bar label="转录起始" y={180} value={starts} c={blue} unit=" 次" />
            <Bar label="通过前导区" y={216} value={through} c={green} unit=" 次" />
          </Scene>
        )
      }
      controls={
        <>
          <Pick label="操纵子" names={["乳糖 lac", "色氨酸 trp"]} value={mode} set={setMode} />
          {mode === 0 ? (
            <>
              <Pick label="乳糖" names={["无", "有"]} value={l} set={setL} />
              <Pick label="葡萄糖" names={["低", "高"]} value={g} set={setG} />
            </>
          ) : (
            <>
              <Pick label="色氨酸供应" names={["不足", "充足"]} value={rich} set={setRich} />
              <Pick label="TrpR 功能" names={["缺失", "正常"]} value={r} set={setR} />
            </>
          )}
        </>
      }
      footer={
        <Result>
          {mode === 0 ? (
            <>
              <strong>转录{levels[level]}。</strong>
              {blocked
                ? "无诱导物时，LacI 的阻遏仍在。"
                : activated
                  ? "异乳糖解除阻遏，低葡萄糖又有利于 CAP 激活。"
                  : "异乳糖解除阻遏后，还缺少充分的 CAP 激活。"}
              假定有乳糖时诱导物充足，忽略糖摄取差异。
            </>
          ) : (
            <>
              <strong>
                读穿 {through} 次，另有 {starts - through} 次提前终止。
              </strong>
              虚构计数中，色氨酸与已装载 tRNA 同步变化。
              {r ? "TrpR 控制起始，" : "失去 TrpR 后，起始不再随供给改变，"}前导区仍独立调节读穿。
            </>
          )}
        </Result>
      }
    />
  );
}

function Footprints() {
  const preset = usePreset();
  const [scans, setScans] = useState(8),
    [divert, setDivert] = useState(25),
    [seconds, setSeconds] = useState(preset === 2 ? 120 : 60);
  const { complete, occupied } = translation(scans, divert, seconds);
  return (
    <Panel
      title="核糖体多，完成的蛋白就多吗"
      caption="固定进入主读框的流量，延长通过时间，再改变上游读框的分流比例。"
      reset={() => {
        setScans(8);
        setDivert(25);
        setSeconds(60);
      }}
      chart={
        <>
          <Scene
            height={233}
            label={"每条 mRNA 平均有 " + occupied + " 个核糖体在主读框，每分钟完成 " + complete + " 条多肽"}
          >
            <T x={16} y={23} anchor="start" bold>
              每分钟扫描
            </T>
            <Box x={16} y={48} w={96} c={blue}>
              {scans} 个
            </Box>
            <path d="M112 65 H146 V41 H173 M146 65 V99 H173" fill="none" stroke={gray} strokeWidth={2} />
            <Box x={173} y={24} w={172} c={amber}>
              上游分流 {scans - complete}
            </Box>
            <Box x={173} y={82} w={172} c={green}>
              进入主读框 {complete}
            </Box>
            <T x={180} y={148} c={gray}>
              主读框平均占据量
            </T>
            <path d="M29 186 H331" stroke={gray} strokeWidth={3} />
            {seq(occupied).map((i) => (
              <g
                key={i}
                transform={
                  "translate(" +
                  (180 + (i - (occupied - 1) / 2) * Math.min(38, 282 / Math.max(1, occupied - 1))) +
                  " 186)"
                }
              >
                <ellipse cy={-6} rx={8} ry={10} fill={pale(violet)} stroke={violet} strokeWidth={2} />
                <rect y={2} x={-8} width={16} height={8} rx={4} fill={violet} />
              </g>
            ))}
            <T x={180} y={218} c={violet} bold>
              {occupied} 个核糖体
            </T>
          </Scene>
          <Meters
            items={[
              ["每分钟完成", complete + " 条", green],
              ["平均通过", seconds + " 秒", blue],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="每分钟扫描" min={4} max={8} step={4} value={scans} set={setScans} unit="个" />
          <Range label="上游分流" min={0} max={100} step={25} unit="%" value={divert} set={setDivert} />
          <Range label="主读框耗时" min={60} max={120} step={60} value={seconds} set={setSeconds} unit="秒" />
        </>
      }
      footer={
        <Result>
          <strong>
            每分钟进入 {complete} 个，平均停留 {seconds / 60} 分钟，平均占据 {occupied} 个。
          </strong>
          稳态模型中分流者不再起始，进入者均完成且不拥堵。只延长停留可增加足迹，不会增加单位时间的完成量。
        </Result>
      }
    />
  );
}

function SmallRNA() {
  const preset = usePreset();
  const [site, setSite] = useState(1),
    [retained, setRetained] = useState(preset === 2 ? 100 : 50),
    [eff, setEff] = useState(preset === 1 ? 100 : 50);
  const { rna, yieldPerRNA, protein } = silence(retained, eff, !!site);
  const why =
    rna === 100
      ? yieldPerRNA === 100
        ? "各层读数保持原水平。"
        : "成熟模板未减，每份产出下降。"
      : yieldPerRNA === 100
        ? "只有成熟模板减少。"
        : "成熟模板和每份产出均下降。";
  return (
    <Panel
      title="从蛋白下降追溯原因"
      caption="在相同转录量下比较两种损失。切换到缺少配对位点的对照，检查效应是否还在。"
      reset={() => {
        setSite(1);
        setRetained(50);
        setEff(50);
      }}
      chart={
        <Scene
          label={"对照为 100%。成熟 RNA " + rna + "%，每份产出 " + yieldPerRNA + "%，新蛋白 " + protein + "%"}
          height={263}
        >
          <T x={13} y={26} anchor="start" c={violet}>
            引导链
          </T>
          <T x={13} y={69} anchor="start" c={blue}>
            靶 RNA
          </T>
          <path d="M97 68H337" stroke={blue} strokeWidth={5} strokeLinecap="round" />
          <path
            d={site ? "M150 25H262" : "M100 19H212"}
            stroke={violet}
            strokeWidth={6}
            strokeLinecap="round"
          />
          {site ? (
            seq(7).map((i) => (
              <path
                key={i}
                d={"M" + (158 + i * 16) + " 34v25"}
                stroke={green}
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            ))
          ) : (
            <T x={267} y={40} c={gray}>
              未配对
            </T>
          )}
          <T x={180} y={99} size={17} c={gray}>
            各项均以无作用时为 100%
          </T>
          <Bar y={130} label="新生转录" value={100} c={gray} unit="%" />
          <Bar y={166} label="成熟模板" value={rna} c={blue} unit="%" />
          <Bar y={202} label="每份产出" value={yieldPerRNA} c={amber} unit="%" />
          <Bar y={238} label="新蛋白" value={protein} c={green} unit="%" />
        </Scene>
      }
      controls={
        <>
          <Pick label="靶 RNA 的配对位点" names={["缺少", "完整"]} value={site} set={setSite} />
          <Range
            label="配对后模板保留"
            min={25}
            max={100}
            step={25}
            value={retained}
            set={setRetained}
            unit="%"
            disabled={!site}
          />
          <Range
            label="每份产出保留"
            min={25}
            max={100}
            step={25}
            value={eff}
            set={setEff}
            unit="%"
            disabled={!site}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {rna}% × {yieldPerRNA}% = {protein}%。
          </strong>
          {why}本模型只展示依赖配对的两种作用。新合成量不等于已有蛋白总量，模板减少也不足以证明发生直接切割。
        </Result>
      }
    />
  );
}

function Memory() {
  const preset = usePreset();
  const [rounds, setRounds] = useState(3),
    [memory, setMemory] = useState(preset === 1 ? 0 : 1),
    [pulse, setPulse] = useState(0);
  const active = (r: number) => r <= pulse || !!memory;
  const product = 1 / 2 ** Math.max(0, rounds - pulse);
  const count = 2 ** rounds;
  return (
    <Panel
      title="信号撤去后还在转录吗"
      caption="沿同一谱系多看几轮分裂，分开追踪旧蛋白的去向与有没有新转录。"
      reset={() => {
        setRounds(3);
        setMemory(1);
        setPulse(0);
      }}
      chart={
        <>
          <Scene
            height={263}
            label={
              "第 " +
              rounds +
              " 轮共有 " +
              count +
              " 个细胞，" +
              (active(rounds) ? "仍有" : "没有") +
              "新转录，单细胞旧蛋白剩 " +
              percent(product, 2)
            }
          >
            <T x={12} y={22} anchor="start" c={green}>
              实心有新转录
            </T>
            <T x={348} y={22} anchor="end" c={gray}>
              空心已停止
            </T>
            {seq(rounds + 1).map((r) => {
              const x = (i: number, n: number) => 74 + ((i + 0.5) * 272) / 2 ** n,
                y = 55 + r * 43;
              return (
                <g key={r}>
                  <T x={7} y={y} anchor="start" size={17} c={r <= pulse ? amber : gray}>
                    {r <= pulse ? "有信号" : "撤去后"}
                  </T>
                  {seq(2 ** r).map((i) => (
                    <g key={i}>
                      {r > 0 && (
                        <line
                          x1={x(Math.floor(i / 2), r - 1)}
                          x2={x(i, r)}
                          y1={y - 33}
                          y2={y - 9}
                          stroke="#bac3d6"
                          strokeWidth={1.8}
                        />
                      )}
                      <circle
                        cx={x(i, r)}
                        cy={y}
                        r={r < 4 ? 11 : 6.7}
                        stroke={active(r) ? green : gray}
                        strokeWidth={1.7}
                        fill={active(r) ? green : "white"}
                      />
                    </g>
                  ))}
                </g>
              );
            })}
            {rounds < 4 && (
              <T x={180} y={242} c={gray}>
                再走一轮，后代数加倍
              </T>
            )}
          </Scene>
          <Meters
            items={[
              ["末代细胞", count + " 个"],
              ["每细胞旧蛋白", percent(product, 2), amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Pick label="撤去信号的时间" names={["首轮前", "首轮后"]} value={pulse} set={setPulse} />
          <Pick label="分裂后的表达" names={["随信号停止", "状态维持"]} value={memory} set={setMemory} />
          <Range label="分裂轮数" min={1} max={4} value={rounds} set={setRounds} unit="轮" />
        </>
      }
      footer={
        <Result>
          <strong>
            {rounds <= pulse
              ? "当前记录还没有撤去信号后的子代。"
              : memory
                ? "撤去后仍有新转录，符合状态维持。"
                : "新转录已停，旧蛋白仍可以检出。"}
          </strong>
          以最后有信号时的单细胞旧蛋白量为
          100%，假定旧蛋白平分且不降解。判断表观记忆还需排除序列变化与持续刺激。
        </Result>
      }
    />
  );
}

function Marks() {
  const preset = usePreset();
  const [rounds, setRounds] = useState(2),
    [maintain, setMaintain] = useState(preset === 1 ? 0 : 1);
  const { copies, half, full, bare, marked, any } = methylation(rounds, maintain);
  return (
    <Panel
      title="沿着旧链找甲基"
      caption="设定最初几轮能补写，再推进复制。每对横线是一份双链 DNA，圆点是同一 CpG 位点两条链上的目标 C。"
      reset={() => {
        setRounds(2);
        setMaintain(1);
      }}
      chart={
        <>
          <Scene
            height={262}
            label={copies.length + " 份双链中全甲基化 " + full + "，半甲基化 " + half + "，无标记 " + bare}
          >
            <T x={180} y={16} c={gray}>
              实心有甲基，空心无甲基
            </T>
            {copies.map((pair, i) => {
              const cols = Math.min(4, copies.length),
                rows = copies.length / cols;
              const x = 180 + ((i % cols) - (cols - 1) / 2) * 84,
                y = 115 + (Math.floor(i / cols) - (rows - 1) / 2) * 40;
              return (
                <g key={i}>
                  {pair.map((m, j) => (
                    <g key={j}>
                      <path
                        d={"M" + (x - 31) + " " + (y - 8 + j * 16) + "h62"}
                        stroke={blue}
                        strokeWidth={2.8}
                        strokeLinecap="round"
                      />
                      <circle
                        cx={x - 7 + j * 14}
                        cy={y - 8 + j * 16}
                        r={6.5}
                        fill={m ? violet : "white"}
                        stroke={m ? violet : gray}
                        strokeWidth={2}
                      />
                    </g>
                  ))}
                </g>
              );
            })}
            <Bar y={212} label="按目标 C" value={100 * marked} c={violet} unit="%" />
            <Bar y={242} label="按双链" value={100 * any} c={blue} unit="%" />
          </Scene>
          <Meters
            items={[
              ["全标记", full + " 份", violet],
              ["半标记", half + " 份", blue],
              ["未标记", bare + " 份", gray],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="复制轮数" min={0} max={4} value={rounds} set={setRounds} unit="轮" />
          <Range
            label="开头连续补写"
            min={0}
            max={4}
            value={maintain}
            set={setMaintain}
            unit="轮"
            hint="超过当前轮数的部分暂不生效。"
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {copies.length * 2} 个目标 C 中有 {2 * full + half} 个带标记，{copies.length} 份双链中有{" "}
            {full + half} 份至少带一个标记。
          </strong>
          {rounds > maintain ? "停止补写后，旧链保留标记，新链不带标记。" : "目前每份双链都保留完整标记。"}
          起点完全甲基化，不考虑主动去除与从头建立。
        </Result>
      }
    />
  );
}

function Nucleosome() {
  const preset = usePreset();
  const [center, setCenter] = useState(preset === 1 ? 273 : preset === 2 ? 274 : 200),
    [variant, setVariant] = useState(1);
  const { left, right, covered } = corePosition(center);
  const x = (pos: number) => 16 + ((pos - 1) * 328) / 398;
  const names = [variant ? "2A.Z" : "2A", "2B", "3", "4", variant === 2 ? "2A.Z" : "2A", "2B", "3", "4"];
  return (
    <Panel
      title="滑动核小体，还是换掉变体"
      caption="让一个核心沿 DNA 移动，观察第 200 位。再改变八聚体中的 H2A.Z 数量，比较占据范围。"
      reset={() => {
        setCenter(200);
        setVariant(1);
      }}
      chart={
        <>
          <Scene
            height={285}
            label={
              "核心包裹 " +
              left +
              " 到 " +
              right +
              "，第 200 位" +
              (covered ? "受覆盖" : "在外侧") +
              "，核心有 " +
              variant +
              " 个 H2A.Z"
            }
          >
            <T x={180} y={22} c={covered ? amber : green} bold>
              第 200 位{covered ? "在核心内" : "已露出"}
            </T>
            <path d="M16 67 H344" stroke={gray} strokeWidth={4} />
            <rect
              x={x(left)}
              y={49}
              width={x(right) - x(left)}
              height={36}
              rx={15}
              fill={pale(blue)}
              stroke={blue}
              strokeWidth={2}
            />
            <path d="M180 38 V98" stroke={covered ? amber : green} strokeWidth={3.5} strokeDasharray="5 3" />
            <T x={180} y={116} c={blue}>
              {left}–{right} bp，含两端共 147 bp
            </T>
            <T x={180} y={149} c={gray} size={17}>
              核心组蛋白组成（共 8 个）
            </T>
            {names.map((name, i) => (
              <Box
                key={i}
                x={14 + (i % 4) * 85}
                y={172 + Math.floor(i / 4) * 46}
                w={77}
                h={37}
                c={name === "2A.Z" ? violet : name === "2A" ? blue : i % 4 < 2 ? amber : green}
              >
                H{name}
              </Box>
            ))}
          </Scene>
          <Meters
            items={[
              ["完整核心", "1 个", blue],
              ["常规 H2A", 2 - variant + " 个", blue],
              ["H2A.Z", variant + " 个", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="核心中心坐标" min={80} max={320} value={center} set={setCenter} unit="bp" />
          <Pick label="H2A.Z 分子数" names={["0", "1", "2"]} value={variant} set={setVariant} />
        </>
      }
      footer={
        <Result>
          <strong>{covered ? "标记位点被核心覆盖。" : "标记位点在核心范围外。"}</strong>
          滑动改变覆盖坐标，变体替换改变组成。模型固定包裹 147 bp，未计连接组蛋白
          H1。露出只表示有接触机会，不能保证启动转录。
        </Result>
      }
    />
  );
}

function Rings() {
  const preset = usePreset();
  const [copies, setCopies] = useState(4),
    [sites, setSites] = useState(3),
    [pool, setPool] = useState(18),
    [same, setSame] = useState(preset === 1 ? 0 : 1);
  const { capacity, bound, free } = binding(copies, sites, pool, !!same);
  return (
    <Panel
      title="闭环的结合容量"
      caption="观察固定数量的 miRNA 能否同时被环状 RNA 容纳。分处不同区室时，看看容量还能否兑现。"
      reset={() => {
        setCopies(4);
        setSites(3);
        setPool(18);
        setSame(1);
      }}
      chart={
        <>
          <Scene
            height={239}
            label={"可用 miRNA " + pool + " 个，至多结合 " + bound + " 个，至少剩余 " + free + " 个"}
          >
            <T x={180} y={19} c={gray}>
              {same ? "同一区室" : "分隔区室"} · 实心点为已占位
            </T>
            {seq(copies).map((i) => {
              const x = 62 + (i % 3) * 118,
                y = 69 + Math.floor(i / 3) * 68;
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r={24} stroke={violet} fill={pale(violet)} strokeWidth={3} />
                  {seq(sites).map((j) => (
                    <circle
                      key={j}
                      cx={x + 24 * Math.cos((j * 2 * Math.PI) / sites)}
                      cy={y + 24 * Math.sin((j * 2 * Math.PI) / sites)}
                      r={7}
                      stroke={green}
                      strokeWidth={2}
                      fill={i * sites + j < bound ? green : "white"}
                    />
                  ))}
                </g>
              );
            })}
            {!copies && (
              <T x={180} y={104} c={gray}>
                没有环状 RNA
              </T>
            )}
            <path
              d="M14 174H346"
              stroke={same ? grid : amber}
              strokeWidth={same ? 1 : 4}
              strokeDasharray={same ? "4 4" : undefined}
            />
            <T x={15} y={204} anchor="start" c={green}>
              未结合
            </T>
            {seq(free).map((i) => (
              <circle
                key={i}
                cx={101 + (i % 12) * 21}
                cy={195 + Math.floor(i / 12) * 22}
                r={6.4}
                fill={green}
              />
            ))}
            {free === 0 && (
              <T x={174} y={204} c={green}>
                0 个
              </T>
            )}
          </Scene>
          <Meters
            items={[
              ["总位点", capacity],
              ["最多结合", bound, green],
              ["至少剩下", free, amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="环状 RNA" min={0} max={6} value={copies} set={setCopies} unit="个" />
          <Range label="每环位点" min={1} max={4} value={sites} set={setSites} unit="个" />
          <Range label="miRNA" min={1} max={24} value={pool} set={setPool} unit="个" />
          <Pick label="两类 RNA" names={["分隔", "同处"]} value={same} set={setSame} />
        </>
      }
      footer={
        <Result>
          <strong>至多占用 {percent(bound / pool)} 的 miRNA。</strong>
          {same
            ? "每个位点最多结合一个，实际数量还受亲和力和竞争影响。"
            : "假定区室之间没有交换，即使存在位点也无法相遇。"}
          图中按容量上限排布，不代表实际结合比例。
        </Result>
      }
    />
  );
}

function XClones() {
  const preset = usePreset();
  const [maternal, setMaternal] = useState(3),
    [size, setSize] = useState(2),
    [escape, setEscape] = useState(preset === 2 ? 1 : 0);
  const denominator = maternal * size + 8 - maternal;
  const m = escape ? 0.5 : (maternal * size) / denominator;
  return (
    <Panel
      title="八个克隆的 X 选择"
      caption="让表达母源 X 的克隆贡献更多细胞，再比较完全服从失活和完全逃逸的两个基因。"
      reset={() => {
        setMaternal(3);
        setSize(2);
        setEscape(0);
      }}
      chart={
        <Scene
          height={243}
          label={"母源 X 活跃的克隆 " + maternal + " 个，当前基因的母源转录本占 " + percent(m)}
        >
          <T x={180} y={24} c={ink}>
            每列代表一个祖细胞的后代
          </T>
          {seq(8).map((i) => {
            const mother = i < maternal,
              c = mother ? violet : blue,
              x = 33 + 42 * i;
            return (
              <g key={i}>
                <T x={x} y={58} c={c} bold>
                  {mother ? "母" : "父"}
                </T>
                {seq(mother ? size : 1).map((j) => (
                  <g key={j}>
                    <circle cx={x} cy={89 + j * 31} r={13} fill={pale(c)} stroke={c} strokeWidth={1.5} />
                    <path
                      d={"M" + (x - 6) + " " + (83 + 31 * j) + "l12 12 m0 -12l-12 12"}
                      stroke={c}
                      strokeWidth={2.5}
                    />
                  </g>
                ))}
              </g>
            );
          })}
          <rect x={12} y={182} width={336} height={15} rx={4} fill={blue} />
          <rect x={12} y={182} width={336 * m} height={15} rx={4} fill={violet} />
          <T x={12} y={219} anchor="start" c={violet} bold>
            母源 {percent(m)}
          </T>
          <T x={348} y={219} anchor="end" c={blue} bold>
            父源 {percent(1 - m)}
          </T>
        </Scene>
      }
      controls={
        <>
          <Range label="母源 X 活跃" min={0} max={8} value={maternal} set={setMaternal} unit="组" />
          <Range
            label="母源活跃组大小"
            min={1}
            max={3}
            value={size}
            set={setSize}
            unit="倍"
            hint="以每个父源 X 活跃组的大小为 1。"
          />
          <Pick label="目标基因" names={["服从失活", "完全逃逸"]} value={escape} set={setEscape} />
        </>
      }
      footer={
        <Result>
          <strong>
            母源 X 活跃的细胞占 {percent((maternal * size) / denominator)}，该基因的母源转录本占 {percent(m)}。
          </strong>
          {escape
            ? "假定完全逃逸且每个细胞双份等量表达，克隆大小不改变来源比例。"
            : "假定每个细胞仅活跃 X 上的一份等量表达。各克隆保留早期选择，组织比例未必各半。"}
        </Result>
      }
    />
  );
}

// 第 12 章
function Route() {
  const preset = usePreset();
  const [mode, setMode] = useState(preset === 1 ? 0 : preset === 2 ? 1 : 2),
    [n, setN] = useState(3);
  const { retained, empty, total } = transposition(5, n, mode);
  const sites = (count: number, y: number, c: string) =>
    seq(5).map((i) => (
      <g key={i}>
        <rect
          x={115 + 47 * i}
          y={y - 14}
          width={40}
          height={28}
          rx={4}
          stroke={i < count ? c : gray}
          strokeDasharray={i < count ? undefined : "4 3"}
          fill={i < count ? pale(c) : "white"}
        />
        <T x={135 + 47 * i} y={y} c={i < count ? c : gray} size={17}>
          {i < count ? "TE" : "空"}
        </T>
      </g>
    ));
  return (
    <Panel
      title="旧位置留下了什么"
      caption="从相同的 5 个旧插入出发，比较成功事件数一致时的拷贝总数和中间体。"
      reset={() => {
        setMode(2);
        setN(3);
      }}
      chart={
        <Scene
          height={241}
          label={"完成 " + n + " 次，旧位点 " + (5 - empty) + " 份，新位点 " + n + " 份，共 " + total + " 份"}
        >
          <T x={12} y={33} anchor="start">
            起始拷贝
          </T>
          {sites(5, 33, blue)}
          <path d="M22 57H338" stroke={grid} />
          <Box x={16} y={75} w={82} c={blue}>
            DNA
          </Box>
          <Arrow x={102} to={127} y={92} />
          <Box x={132} y={75} w={99} c={mode === 2 ? violet : amber}>
            {["切出", "复制", "RNA"][mode]}
          </Box>
          <Arrow x={235} to={260} y={92} />
          <Box x={264} y={75} w={80} c={green}>
            DNA
          </Box>
          <T x={180} y={133} c={gray}>
            {["原片段直接移动", "直接复制 DNA", "RNA 经逆转录产生新拷贝"][mode]}
          </T>
          <T x={12} y={172} anchor="start">
            旧位置
          </T>
          {sites(5 - empty, 172, blue)}
          <T x={12} y={215} anchor="start">
            新位置
          </T>
          {sites(n, 215, green)}
        </Scene>
      }
      controls={
        <>
          <Menu
            label="移动路径"
            names={["剪切粘贴型 DNA", "复制型 DNA", "逆转座"]}
            value={mode}
            set={setMode}
          />
          <Range label="独立事件" min={0} max={5} value={n} set={setN} unit="次" />
          <Meters
            items={[
              ["净增加", retained + " 份", green],
              ["总拷贝", total + " 份", blue],
            ]}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            原有 5 份，空出 {empty} 个旧位点，新增 {n} 个占据位点。
          </strong>
          {mode === 0
            ? "不补回切出的拷贝，总数保持。"
            : "此路径保留原拷贝，仅凭总数增加无法区别复制型 DNA 转座和逆转座。"}
          每次使用不同的原始拷贝，忽略其他增减。
        </Result>
      }
    />
  );
}

function Ends() {
  const preset = usePreset();
  const [family, setFamily] = useState(0),
    [encoded, setEncoded] = useState(1),
    [width, setWidth] = useState(preset === 1 ? 4 : preset === 2 ? 8 : 6);
  const label = ["反向末端", "长同向末端", "无 LTR"][family];
  const edge = (x: number, right: boolean) => (
    <g>
      <rect x={x} y={141} width={48} height={40} rx={5} stroke={violet} fill={pale(violet)} />
      <Arrow x={x + (right && !family ? 39 : 9)} to={x + (right && !family ? 9 : 39)} y={161} c={violet} />
    </g>
  );
  return (
    <Panel
      title="分开看末端和宿主重复"
      caption="比较三种示意结构。改变宿主短重复的长度，观察元件本身的边界和净增量。"
      reset={() => {
        setFamily(0);
        setEncoded(1);
        setWidth(6);
      }}
      chart={
        <Scene
          height={276}
          label={
            "插入前一份宿主短序列，插入后两份，每份 " +
            width +
            " bp。" +
            label +
            "，" +
            (encoded ? "自主" : "非自主")
          }
        >
          <T x={180} y={22} bold>
            插入前 · 宿主只有一份
          </T>
          <path d="M18 60 H342 M9 161 H351" stroke={gray} strokeWidth={3} />
          {[180, 32, 328].map((x, i) => (
            <g key={x}>
              <rect
                x={x - 12 - width}
                y={(i ? 161 : 60) - 16}
                width={24 + width * 2}
                height={32}
                rx={4}
                stroke={amber}
                fill={pale(amber)}
              />
              <Arrow x={x - 10} to={x + 10} y={i ? 161 : 60} c={amber} />
            </g>
          ))}
          <path d="M64 128V117 H296 V128 M64 195V205 H296 V195" fill="none" stroke={violet} strokeWidth={2} />
          <T x={180} y={97} c={violet} bold>
            元件自身 · {label}
          </T>
          {family !== 2 && (
            <>
              {edge(64, false)}
              {edge(248, true)}
            </>
          )}
          <Box
            x={family === 2 ? 66 : 116}
            y={144}
            w={family === 2 ? 228 : 128}
            c={encoded ? green : gray}
            dash={!encoded}
          >
            {encoded ? "自供蛋白" : "依赖别处"}
          </Box>
          <T x={180} y={226} c={amber}>
            外侧各有 {width} bp 宿主重复
          </T>
          <T x={180} y={255} c={gray} size={17}>
            箭头表方向，长度不按比例
          </T>
        </Scene>
      }
      controls={
        <>
          <Menu
            label="示意结构"
            names={["带 TIR 的 DNA 元件", "LTR 逆转座元件", "非 LTR 逆转座元件"]}
            value={family}
            set={setFamily}
          />
          <Pick label="能否提供所需关键蛋白" names={["不能", "能"]} value={encoded} set={setEncoded} />
          <Range label="靶位点长度" min={4} max={10} value={width} set={setWidth} unit="bp" />
        </>
      }
      footer={
        <Result>
          <strong>
            {encoded ? "自主型" : "非自主型"}，净增元件全长再加 {width} bp。
          </strong>
          宿主短序列原有一份，只多算一份。
          {family === 1 && !encoded
            ? "即使不能提供蛋白，仍保留 LTR 结构。"
            : "这里假定识别结构完整，且三种示例都形成靶位点重复。"}
          图中只画主要重复结构。
        </Result>
      }
    />
  );
}

function Cointegrate() {
  const preset = usePreset();
  const [joined, setJoined] = useState(4),
    [done, setDone] = useState(preset === 1 ? 0 : preset === 2 ? 4 : 2);
  const { original, linked, separated, molecules, copies } = cointegrates(6, joined, done);
  const ring = (x: number, y: number, copy: boolean) => (
    <g>
      <circle cx={x} cy={y} r={15} stroke={blue} strokeWidth={2.5} fill={pale(blue)} />
      {copy && <rect x={x - 7} y={y - 19} width={14} height={9} rx={2} fill={violet} />}
    </g>
  );
  return (
    <Panel
      title="共整合体中的分子与拷贝"
      caption="六对环形 DNA 各有一份 Tn3。调节已发生复制的对数和已解离的对数，分别清点分子与元件。"
      reset={() => {
        setJoined(4);
        setDone(2);
      }}
      chart={
        <>
          <Scene
            height={248}
            label={
              "原始 " +
              original +
              " 对，共整合体 " +
              linked +
              " 个，已解离 " +
              separated +
              " 对，共 " +
              molecules +
              " 个 DNA 分子，" +
              copies +
              " 份元件"
            }
          >
            <T x={180} y={20} c={gray}>
              每格一对来源，紫色短块为 Tn3
            </T>
            {seq(6).map((i) => {
              const state = i < separated ? 2 : i < joined ? 1 : 0;
              const x = 64 + (i % 3) * 116,
                y = 79 + 103 * Math.floor(i / 3);
              return (
                <g key={i}>
                  <rect x={x - 53} y={y - 36} width={106} height={90} rx={9} fill="white" stroke={grid} />
                  {state === 1 ? (
                    <g>
                      <rect
                        x={x - 36}
                        y={y - 15}
                        width={72}
                        height={30}
                        rx={15}
                        stroke={green}
                        strokeWidth={2.5}
                        fill={pale(green)}
                      />
                      {[-15, 15].map((d) => (
                        <rect key={d} x={x - 7} y={y + d - 4} width={14} height={8} rx={2} fill={violet} />
                      ))}
                    </g>
                  ) : (
                    <>
                      {ring(x - 22, y, true)}
                      {ring(x + 22, y, state === 2)}
                    </>
                  )}
                  <T x={x} y={y + 35} c={state === 1 ? green : ink} size={17}>
                    {["原始", "共整合", "已解离"][state]}
                  </T>
                </g>
              );
            })}
          </Scene>
          <Meters
            items={[
              ["DNA 分子", molecules + " 个", blue],
              ["元件拷贝", copies + " 份", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range
            label="曾形成共整合体"
            min={0}
            max={6}
            value={joined}
            set={(n) => {
              setJoined(n);
              setDone(Math.min(n, done));
            }}
            unit="对"
          />
          <Range
            label="其中已解离"
            min={0}
            max={joined}
            value={done}
            set={setDone}
            disabled={joined === 0}
            unit="对"
          />
        </>
      }
      footer={
        <Result>
          <strong>
            仍连接 {linked} 对，DNA 分子比初始少 {linked} 个，元件却多 {joined} 份。
          </strong>
          经典复制型转座模型中的复制已在共整合体形成时完成，随后解离把一条环分成两条，不再复制元件。
        </Result>
      }
    />
  );
}

function Kernel() {
  const preset = usePreset();
  const [rounds, setRounds] = useState(preset === 2 ? 3 : 5),
    [events, setEvents] = useState(preset === 2 ? 4 : 1),
    [state, setState] = useState(2);
  const { painted, size, count, share, cells } = mosaic(rounds, events, state === 2);
  return (
    <Panel
      title="追溯玉米籽粒上的紫斑"
      caption="比较一次恢复后分裂 5 轮与四次恢复后各分裂 3 轮，观察相同数量的有色细胞怎样分布。"
      reset={() => {
        setRounds(5);
        setEvents(1);
        setState(2);
      }}
      chart={
        <>
          <Scene
            height={274}
            label={
              ["缺少 Ac，Ds 未切出", "切出后功能未恢复", "切出后功能恢复"][state] +
              "。籽粒 256 格，" +
              count +
              " 个着色克隆，共 " +
              painted.size +
              " 个有色细胞"
            }
          >
            <path
              d="M36 19Q108 -2 180 19 Q222 35 214 120 L195 224 Q186 259 111 264 Q42 259 29 224 L10 120 Q1 39 36 19Z"
              fill="#fbeedd"
              stroke={amber}
              strokeWidth={2}
            />
            {cells.map(({ x, y }, i) => {
              const w = 11.5 - 2.4 * (y / 15) ** 2 - 1.8 * ((7.5 - y) / 7.5) ** 2;
              const curve = ((7.5 - x) / 7.5) ** 2;
              const cy = 28 + y * 13.6 + curve * (9 - 1.2 * y);
              return (
                <rect
                  key={i}
                  x={112 + (x - 8) * w}
                  y={cy}
                  width={w - 0.8}
                  height={12.5 - 1.2 * curve}
                  rx={2.7}
                  fill={painted.has(i) ? violet : "#eac08d"}
                  stroke={painted.has(i) ? ink : "none"}
                  strokeWidth={0.4}
                />
              );
            })}
            <path
              d="M65 242 Q111 216 157 242 Q112 270 65 242 Z"
              fill="#fffaf2"
              stroke="#d2a064"
              strokeWidth={1.4}
            />
            <T x={285} y={36} c={gray} size={17}>
              着色克隆
            </T>
            <T x={285} y={66} bold c={violet} size={22}>
              {count} 个
            </T>
            <T x={285} y={119} c={gray} size={17}>
              每个克隆
            </T>
            <T x={285} y={149} bold c={violet} size={22}>
              {count ? size : 0} 格
            </T>
            <T x={285} y={202} c={gray} size={17}>
              有色占比
            </T>
            <T x={285} y={232} bold c={green} size={21}>
              {percent(share, 2)}
            </T>
          </Scene>
          <Meters
            items={[
              ["有色细胞", painted.size + " 个", violet],
              ["无色细胞", 256 - painted.size + " 个", amber],
            ]}
          />
        </>
      }
      controls={
        <>
          <Menu
            label="色素基因的观察结果"
            names={["缺少 Ac，Ds 留在原位", "Ds 切出，功能未恢复", "Ds 切出，功能恢复"]}
            value={state}
            set={setState}
          />
          <Range
            label="独立切出事件"
            min={1}
            max={4}
            value={events}
            set={setEvents}
            disabled={!state}
            display={!state ? "0 次" : events + " 次"}
          />
          <Range
            label="事件后又分裂"
            min={0}
            max={6}
            value={rounds}
            set={setRounds}
            unit="轮"
            disabled={!state}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {state === 0
              ? "没有发生切出。"
              : state === 1
                ? "已有切出，但足迹仍使基因失活。"
                : events + " 个祖细胞各产生 " + size + " 个着色后代。"}
          </strong>
          假定其他拷贝不补偿，克隆等速二分，每格计一个细胞。
          {state === 2 ? "克隆接壤时，肉眼可辨的斑块可能更少。" : "无色不等于一定没有切出。"}
        </Result>
      }
    />
  );
}

function OldRepeats() {
  const preset = usePreset();
  const [opposite, setOpposite] = useState(preset === 2 ? 1 : 0),
    [middle, setMiddle] = useState(5),
    [repeat, setRepeat] = useState(2);
  const { original, lost, linear } = recombination(middle, repeat, !!opposite);
  const track = (y: number, after: boolean) => {
    const parts =
      after && !opposite
        ? [
            ["甲", blue],
            ["R→", violet],
            ["丙", green],
          ]
        : [
            ["甲", blue],
            ["R→", violet],
            [after ? "←乙" : "乙→", amber],
            [opposite ? "←R" : "R→", violet],
            ["丙", green],
          ];
    return (
      <g>
        <path d={"M15 " + y + "H345"} stroke={gray} strokeWidth={3} />
        {parts.map(([label, c], i) => (
          <Box key={i} x={180 + (i - (parts.length - 1) / 2) * 67 - 29} y={y - 17} w={58} c={c}>
            {label}
          </Box>
        ))}
      </g>
    );
  };
  return (
    <Panel
      title="旧重复之间的一次交换"
      caption="改变两份 R 的相对方向，比较保留下来的线性产物。再观察中段和重复长度各影响多少。"
      reset={() => {
        setOpposite(0);
        setMiddle(5);
        setRepeat(2);
      }}
      chart={
        <Scene
          height={313}
          label={
            "交换前 " +
            original +
            " kb，交换后 " +
            linear +
            " kb，" +
            (opposite ? "中段倒位" : "分离出 " + lost + " kb")
          }
        >
          <T x={180} y={21} bold>
            原分子 · {original} kb
          </T>
          {track(57, false)}
          <path d="M180 85v17m-7 -6l7 7 7 -7" stroke={gray} strokeWidth={2.5} fill="none" />
          <T x={180} y={125} c={green} bold>
            线性产物 · {linear} kb
          </T>
          {track(162, true)}
          {opposite ? (
            <T x={180} y={215} c={amber} bold>
              乙方向反转，长度不变
            </T>
          ) : (
            <g>
              <ellipse cx={76} cy={218} rx={52} ry={22} fill={pale(amber)} stroke={amber} strokeWidth={2} />
              <T x={76} y={218} c={amber}>
                乙 + R
              </T>
              <T x={240} y={218} c={amber}>
                环形产物 {lost} kb
              </T>
            </g>
          )}
          <T x={180} y={260} c={gray} size={16}>
            甲 3 kb，丙 4 kb · 下方深色为保留比例
          </T>
          <rect x={15} y={278} width={330} height={18} rx={4} fill={pale(amber)} stroke={amber} />
          <rect x={15} y={278} width={(330 * linear) / original} height={18} rx={4} fill={green} />
          {lost > 0 && (
            <path d={"M" + (15 + (330 * linear) / original) + " 273v27"} stroke={ink} strokeWidth={2} />
          )}
        </Scene>
      }
      controls={
        <>
          <Pick label="两份重复 R" names={["同向", "反向"]} value={opposite} set={setOpposite} />
          <Range label="中段乙" min={2} max={12} unit="kb" value={middle} set={setMiddle} />
          <Range label="每份重复 R" min={1} max={4} unit="kb" value={repeat} set={setRepeat} />
        </>
      }
      footer={
        <Result>
          <strong>
            {opposite
              ? "反向重复使中段倒位。"
              : "线性产物少了 " + middle + " + " + repeat + " = " + lost + " kb。"}
          </strong>
          线性产物保留 {percent(linear / original)}。假定同一条 DNA 上两份重复在对应位置交换一次，
          {opposite ? "两个重复仍在。" : "中段与一份重复长度的 DNA 另成一环。"}全程无需有新的插入。
        </Result>
      }
    />
  );
}

// 第 13 章
function Annotation() {
  const preset = usePreset();
  const [keep, setKeep] = useState(1),
    [strand, setStrand] = useState(preset === 2 ? 1 : 0);
  const { blocks, order, span, mature, removed, lengths } = transcript(!!keep, !!strand);
  const x = (p: number) => 20 + ((p - 51) * 320) / span;
  const colors = [blue, amber, green];
  const names = order.map((i) => "ABC"[i]).join(" → ");
  const step = 302 / mature;
  const dest = (j: number) => 29 + order.slice(0, j).reduce((s, i) => s + lengths[i] * step, 0);
  return (
    <Panel
      title="拼回一条成熟转录本"
      caption="沿 5′ 到 3′ 读出匹配块。切换链方向，或让中间外显子被跳过。"
      reset={() => {
        setKeep(1);
        setStrand(0);
      }}
      chart={
        <>
          <Scene
            height={245}
            label={"基因组跨度 " + span + " bp，转录本顺序 " + names + "，合计 " + mature + " nt"}
          >
            <T x={180} y={20} c={gray}>
              转录方向 · 坐标{strand ? "递减" : "递增"}
            </T>
            <Arrow x={strand ? 340 : 20} to={strand ? 20 : 340} y={44} c={violet} />
            <path d="M20 75H340" stroke={gray} strokeWidth={3} />
            {blocks.map(([a, b], i) => (
              <g key={i}>
                <rect
                  x={x(a)}
                  y={60}
                  width={x(b + 1) - x(a)}
                  height={30}
                  rx={5}
                  stroke={colors[i]}
                  strokeDasharray={!order.includes(i) ? "4 3" : undefined}
                  fill={order.includes(i) ? pale(colors[i]) : "white"}
                />
                <T x={(x(a) + x(b + 1)) / 2} y={75} c={colors[i]} bold>
                  {"ABC"[i]}
                </T>
                <T
                  x={i === 0 ? 9 : i === 2 ? 351 : 180}
                  anchor={i === 0 ? "start" : i === 2 ? "end" : "middle"}
                  y={110}
                  size={17}
                >
                  {a}–{b}
                </T>
              </g>
            ))}
            {order.map((i, j) => {
              const from = x(blocks[i][0] + lengths[i] / 2),
                to = dest(j) + (step * lengths[i]) / 2;
              return (
                <g key={i}>
                  <path
                    d={"M" + from + " 124 C" + from + " 148 " + to + " 143 " + to + " 165"}
                    fill="none"
                    stroke={colors[i]}
                    strokeWidth={2.5}
                  />
                  <rect
                    x={dest(j) + 1}
                    y={164}
                    width={step * lengths[i] - 2}
                    height={37}
                    rx={5}
                    fill={pale(colors[i])}
                    stroke={colors[i]}
                  />
                  <T x={to} y={182} c={colors[i]} bold>
                    {"ABC"[i]} {lengths[i]}
                  </T>
                </g>
              );
            })}
            <T x={13} y={181}>
              5′
            </T>
            <T x={347} y={181}>
              3′
            </T>
            <T x={180} y={225} c={violet} bold>
              成熟 RNA · {mature} nt
            </T>
          </Scene>
          <Meters
            items={[
              ["跨度", span + " bp", blue],
              ["未保留", removed + " bp", gray],
            ]}
          />
        </>
      }
      controls={
        <>
          <Pick label="转录方向" names={["正链", "负链"]} value={strand} set={setStrand} />
          <Pick label="外显子 B" names={["跳过", "保留"]} value={keep} set={setKeep} />
        </>
      }
      footer={
        <Result>
          <strong>
            从 5′ 端开始为 {names}，{order.map((i) => lengths[i]).join(" + ")} = {mature} nt。
          </strong>
          各区间两端均计入，负链沿参考坐标递减。上下两行分别缩放，长度包含可能的非翻译区。
        </Result>
      }
    />
  );
}

function GeneTree() {
  const preset = usePreset();
  const [early, setEarly] = useState(1),
    [which, setWhich] = useState(preset === 1 ? 0 : 2);
  const tips = early ? ["甲α", "乙α", "甲β", "乙β"] : ["甲α", "甲β", "乙"];
  const pairs = early
    ? [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 2],
        [1, 3],
        [2, 3],
      ]
    : [
        [0, 1],
        [0, 2],
        [1, 2],
      ];
  const [a, b] = pairs[which];
  const { siblings, duplication } = ancestor(!!early, a, b)!;
  const ys = early ? [63, 116, 176, 229] : [67, 123, 208];
  const parentY = (i: number) => (early ? (i < 2 ? 89.5 : 202.5) : 95);
  const node = (x: number, y: number, dup: boolean, focus: boolean) => (
    <g>
      {focus && <circle cx={x} cy={y} r={23} fill="white" stroke={ink} strokeWidth={2.5} />}
      <circle cx={x} cy={y} r={16} fill={dup ? violet : green} />
      <T x={x} y={y} c="white" bold>
        {dup ? "复" : "分"}
      </T>
    </g>
  );
  const rootY = early ? 146 : 151;
  const selected = (i: number) => i === a || i === b;
  return (
    <Panel
      title="追到两支最近的共同祖先"
      caption="选择两个末端，看加粗路径最先汇合在复制还是物种分化。再改变事件先后。"
      reset={() => {
        setEarly(1);
        setWhich(2);
      }}
      chart={
        <Scene
          height={273}
          label={
            tips[a] +
            "和" +
            tips[b] +
            "最近的共同分叉为" +
            (duplication ? "基因复制，旁系同源" : "物种分化，直系同源")
          }
        >
          <T x={12} y={20} anchor="start" c={violet}>
            复 · 基因复制
          </T>
          <T x={348} y={20} anchor="end" c={green}>
            分 · 物种分化
          </T>
          {[0, 2].map((i) => {
            const direct = !early && i === 2,
              active = !siblings;
            return (
              <path
                key={i}
                d={"M45 " + rootY + "V" + (direct ? ys[i] : parentY(i)) + "H" + (direct ? 252 : 146)}
                stroke={active ? ink : "#c4cadb"}
                strokeWidth={active ? 4 : 2}
                fill="none"
              />
            );
          })}
          {tips.map((name, i) => (
            <g key={name}>
              {(early || i !== 2) && (
                <path
                  d={"M146 " + parentY(i) + "V" + ys[i] + "H252"}
                  fill="none"
                  stroke={selected(i) ? ink : "#c4cadb"}
                  strokeWidth={selected(i) ? 4 : 2}
                />
              )}
              <Box x={252} y={ys[i] - 17} w={92} c={selected(i) ? blue : gray} dash={!selected(i)}>
                {selected(i) ? "✓ " : ""}
                {name}
              </Box>
            </g>
          ))}
          {node(45, rootY, !!early, !siblings)}
          {node(146, parentY(0), !early, siblings && a < 2)}
          {!!early && node(146, parentY(2), false, siblings && a >= 2)}
          <T x={180} y={258} size={17} c={gray}>
            双圈标记所选两支的共同分叉
          </T>
        </Scene>
      }
      controls={
        <>
          <Pick
            label="较早的事件"
            names={["物种分化", "基因复制"]}
            value={early}
            set={(v) => {
              setEarly(v);
              setWhich(v ? 2 : 1);
            }}
          />
          <Menu
            label="比较的末端"
            names={pairs.map(([i, j]) => tips[i] + " 与 " + tips[j])}
            value={which}
            set={setWhich}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {tips[a]} 与 {tips[b]} 为{duplication ? "旁系同源" : "直系同源"}。
          </strong>
          两支最近一次分开源于{duplication ? "基因复制" : "物种分化"}。
          {early
            ? "来自不同物种的 α 和 β 也可能是旁系同源。"
            : "物种分化后仅甲支发生复制，乙的一份与甲的两份分别构成直系同源关系。"}
        </Result>
      }
    />
  );
}

function Isoforms() {
  const preset = usePreset();
  const [mode, setMode] = useState(preset === 2 ? 1 : 0),
    [mask, setMask] = useState(21),
    [promoter, setPromoter] = useState(0);
  const { indices, chosen, count, sizes, nt } = splice(mask, mode, promoter);
  const pieces = ["P" + (promoter + 1), ...indices.map((i) => "ABCDE"[i]), "末"];
  return (
    <Panel
      title="剪接选择可以自由组合吗"
      caption="点选 A 至 E 决定保留哪些片段。切换前两段的组合规则，观察上限和当前转录本。"
      reset={() => {
        setMode(0);
        setMask(21);
        setPromoter(0);
      }}
      chart={
        <>
          <Scene
            height={192}
            label={"选择 " + pieces.join("、") + "，当前长 " + nt + " nt，允许的组合共 " + count + " 种"}
          >
            <T x={180} y={21} c={gray}>
              前体 RNA · 五段可选
            </T>
            <path d="M11 61 H349" stroke={gray} strokeWidth={3} />
            {["P" + (promoter + 1), ..."ABCDE", "末"].map((t, i) => {
              const fixed = i === 0 || i === 6,
                on = fixed || indices.includes(i - 1);
              const j = pieces.indexOf(t),
                from = 30 + i * 50,
                to = 180 + (j - (pieces.length - 1) / 2) * 50;
              return (
                <g key={i}>
                  {on && (
                    <path
                      d={"M" + from + " 78 L" + to + " 121"}
                      stroke={fixed ? blue : green}
                      strokeWidth={2}
                      fill="none"
                    />
                  )}
                  <Box x={from - 21} y={44} w={42} c={fixed ? blue : on ? green : gray} dash={!on}>
                    {t}
                  </Box>
                  {on && (
                    <Box x={to - 21} y={121} w={42} c={fixed ? blue : green}>
                      {t}
                    </Box>
                  )}
                </g>
              );
            })}
            <T x={180} y={175} c={green} bold>
              成熟 RNA · {nt} nt
            </T>
          </Scene>
          <div className="regulation-exons" role="group" aria-label="保留或跳过可变片段">
            {sizes.map((size, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={indices.includes(i)}
                aria-label={"片段 " + "ABCDE"[i] + "，" + size + " nt"}
                onClick={() => setMask(chooseExon(chosen, mode, i))}
              >
                {"ABCDE"[i]}
                {indices.includes(i) ? " ✓" : " −"}
                <small>{size} nt</small>
              </button>
            ))}
          </div>
        </>
      }
      controls={
        <>
          <Pick label="首段来源" names={["P1", "P2"]} value={promoter} set={setPromoter} />
          <Menu
            label="A、B 的关系"
            names={["相互独立", "一起保留或跳过", "必须二选一"]}
            value={mode}
            set={(v) => {
              setMode(v);
              setMask(splice(chosen, v, promoter).chosen);
            }}
          />
          <Meters
            items={[
              ["每个启动子", count / 2 + " 种", blue],
              ["两个共计", count + " 种", green],
            ]}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            2 个首段 × {mode ? 2 : 4} 种 A、B 组合 × 8 种其余组合，共 {count} 种。
          </strong>
          首段分别为 90、120 nt，末段固定 150
          nt。各段等宽示意，所选片段长度相加得到当前转录本长度。转录本种数不等于蛋白种数。
        </Result>
      }
    />
  );
}

function Resolution() {
  const preset = usePreset();
  const [repeat, setRepeat] = useState(preset ? 6 : 8),
    [snp, setSnp] = useState(1),
    [scope, setScope] = useState(preset === 2 ? 1 : 0);
  const len = 96 + 4 * repeat;
  const delta = len - 120;
  const seen = scope === 0 ? delta !== 0 : scope === 1 ? !!snp : !!snp || delta !== 0;
  const record =
    scope === 0
      ? len + " bp"
      : scope === 1
        ? snp
          ? "另一型"
          : "参考型"
        : repeat + " 次，" + (snp ? "另一型" : "参考型");
  return (
    <Panel
      title="同一差异能被哪份记录看见"
      caption="同时改变重复次数和一个预设单碱基位点，看看只报片段长度、只报位点或两者兼报时，会遗漏什么。"
      reset={() => {
        setRepeat(8);
        setSnp(1);
        setScope(0);
      }}
      chart={
        <Scene
          height={246}
          label={
            "参考片段 120 bp，比较片段 " +
            len +
            " bp。预设位点" +
            (snp ? "不同" : "相同") +
            "。当前记录为 " +
            record
          }
        >
          {[6, repeat].map((n, i) => {
            const y = 53 + i * 87,
              other = i === 1 && !!snp;
            return (
              <g key={i}>
                <T x={12} y={y - 29} anchor="start" c={gray}>
                  {i ? "比较" : "参考"} · {96 + n * 4} bp
                </T>
                <T x={348} y={y - 29} c={green} anchor="end">
                  {n} 个重复
                </T>
                <path d={"M15 " + y + "h" + (130 + n * 18)} stroke={gray} strokeWidth={2.5} />
                <Box x={15} y={y - 16} w={74} h={32} c={other ? amber : blue}>
                  {other ? "另一型" : "参考型"}
                </Box>
                {seq(n).map((j) => (
                  <rect
                    key={j}
                    x={103 + 18 * j}
                    y={y - 12}
                    width={15}
                    height={24}
                    rx={3}
                    fill={pale(green)}
                    stroke={green}
                    strokeWidth={1.6}
                  />
                ))}
              </g>
            );
          })}
          <path d="M14 170H346" stroke={grid} />
          <T x={180} y={193} c={gray}>
            所选记录显示
          </T>
          <T x={180} y={222} c={seen ? violet : gray} bold>
            {record} · {seen ? "有差异" : "无差异"}
          </T>
        </Scene>
      }
      controls={
        <>
          <Range label="短单位重复次数" min={3} max={11} value={repeat} set={setRepeat} unit="次" />
          <Pick label="预设单碱基位点" names={["参考型", "另一型"]} value={snp} set={setSnp} />
          <Menu
            label="可查阅的记录"
            names={["仅片段长度", "仅预设 SNP", "两处完整信息"]}
            value={scope}
            set={setScope}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {seen
              ? "当前记录能区分两个片段。"
              : delta || snp
                ? "两个片段有差异，当前记录却相同。"
                : "两个片段在本例设定的两处都相同。"}
          </strong>
          固定区合计 96 bp，绿色每格 4 bp。
          {scope === 0
            ? "等长的碱基替换不会改变片段长度。"
            : scope === 1
              ? "预设位点记录不覆盖短串联重复。"
              : "仅比较这两处，不能外推到整个基因组。"}
        </Result>
      }
    />
  );
}

function SharedRegion() {
  const preset = usePreset();
  const [start, setStart] = useState(preset === 2 ? 11 : 5),
    [end, setEnd] = useState(10),
    [phase, setPhase] = useState(0);
  const spans = [
      [2, 13],
      [start, 15],
      [0, end],
    ],
    { left, right, empty, length, candidates } = intersection(spans);
  const x = (n: number) => 44 + 19.4 * n;
  const names = markers.map((m, i) => (candidates.includes(m) ? "ABCD"[i] : "")).filter(Boolean);
  const status = empty ? "无交集" : left === right ? "仅 " + left + " Mb 这一点" : left + "–" + right + " Mb";
  return (
    <Panel
      title="三条区间的共同部分"
      caption="向右移动乙的左端，再向左移动丙的右端。观察哪些候选点还在交集内，以及它们是否符合隐性模型。"
      reset={() => {
        setStart(5);
        setEnd(10);
        setPhase(0);
      }}
      chart={
        <>
          <Scene
            height={344}
            label={
              "共同区间 " +
              status +
              "，候选 " +
              (names.join("、") || "无") +
              "。B 点相位" +
              ["未知", "同为父源", "分属两份拷贝"][phase]
            }
          >
            <T x={12} y={19} anchor="start" c={gray} size={17}>
              染色体位置（Mb）
            </T>
            {[0, 3, 6, 9, 12, 15].map((n) => (
              <g key={n}>
                <T x={x(n)} y={47} c={gray} size={17}>
                  {n}
                </T>
                <path d={"M" + x(n) + " 61V226"} stroke={grid} strokeWidth={1.5} />
              </g>
            ))}
            {!empty && (
              <rect
                x={x(left) - 1.5}
                y={58}
                width={length * 19.4 + 3}
                height={147}
                fill={pale(green)}
                stroke={green}
                strokeDasharray="4 3"
              />
            )}
            {spans.map(([a, b], i) => {
              const y = 80 + i * 38,
                c = [blue, violet, amber][i];
              return (
                <g key={i}>
                  <T x={19} y={y} c={c} bold>
                    {"甲乙丙"[i]}
                  </T>
                  <path
                    d={"M" + x(a) + " " + y + "H" + x(b)}
                    stroke={c}
                    strokeWidth={10}
                    strokeLinecap="round"
                  />
                  {[a, b].map((v) => (
                    <circle key={v} cx={x(v)} cy={y} r={5} fill="white" stroke={c} strokeWidth={2} />
                  ))}
                </g>
              );
            })}
            <T x={19} y={194} bold c={green}>
              交
            </T>
            {empty ? (
              <T x={180} y={193} c={amber}>
                没有共同位置
              </T>
            ) : (
              <path
                d={"M" + x(left) + " 194H" + x(right)}
                stroke={green}
                strokeWidth={10}
                strokeLinecap="round"
              />
            )}
            {markers.map((m, i) => (
              <Box
                key={m}
                x={x(m) - 23}
                y={216}
                w={46}
                c={candidates.includes(m) ? green : gray}
                dash={!candidates.includes(m)}
              >
                {"ABCD"[i]}
              </Box>
            ))}
            <path d="M12 261H348" stroke={grid} />
            <T x={12} y={281} anchor="start" c={candidates.includes(6) ? green : gray} bold>
              B 点
            </T>
            <T x={12} y={311} anchor="start" c={candidates.includes(6) ? green : gray} size={17}>
              {candidates.includes(6) ? "在区间内" : "在区间外"}
            </T>
            {phase === 0 ? (
              <>
                <Box x={103} y={283} w={61} c={blue} dash>
                  ①
                </Box>
                <Box x={169} y={283} w={61} c={violet} dash>
                  ②
                </Box>
                <T x={291} y={300} c={gray}>
                  相位未知
                </T>
              </>
            ) : (
              ["父源", "母源"].map((label, i) => (
                <g key={label}>
                  <T x={143} y={284 + i * 34} size={17}>
                    {label}
                  </T>
                  <path d={"M175 " + (284 + i * 34) + "H344"} stroke={i ? violet : blue} strokeWidth={3} />
                  {["①", "②"].map(
                    (v, j) =>
                      i === (phase === 1 ? 0 : j) && (
                        <g key={v}>
                          <circle cx={221 + 74 * j} cy={284 + i * 34} r={14} fill="white" />
                          <T x={221 + 74 * j} y={284 + i * 34} size={24} c={i ? violet : blue}>
                            {v}
                          </T>
                        </g>
                      ),
                  )}
                </g>
              ))
            )}
          </Scene>
          <Meters
            items={[
              ["交集", status, green],
              ["候选点", names.join("、") || "无", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="乙的左端" min={1} max={14} value={start} set={setStart} unit="Mb" />
          <Range label="丙的右端" min={1} max={14} value={end} set={setEnd} unit="Mb" />
          <Menu
            label="B 点两处变异的相位"
            names={["尚不清楚", "同一父源拷贝", "分别来自父母"]}
            value={phase}
            set={setPhase}
          />
        </>
      }
      footer={
        <Result>
          <strong>
            {empty
              ? "左端超过右端，应复核共同来源假设。"
              : left === right
                ? "只有一个共同坐标，连续跨度为 0 Mb。"
                : "交集长 " + length + " Mb，取最大的左端和最小的右端。"}
          </strong>
          {!candidates.includes(6)
            ? "B 不在共同区间内，相位不能弥补位置冲突。"
            : [
                "B 在区间内，仍需判断两处变异是否分属两份拷贝。",
                "B 虽在区间内，两处都在同一份拷贝，不能单独解释双份受损。",
                "B 的两处变异分属不同拷贝，符合复合杂合的位置条件，功能尚未确定。",
              ][phase]}
          按共同祖先片段和完全外显的隐性模型推断，各基因简化为一个点。
        </Result>
      }
    />
  );
}

function Contacts() {
  const preset = usePreset();
  const [partner, setPartner] = useState(4),
    [gain, setGain] = useState(3),
    [relative, setRelative] = useState(preset === 2 ? 1 : 0);
  const { baseline, observed } = contact(0, partner, partner, gain);
  const letters = "ABCDEF";
  return (
    <Panel
      title="把接触放回距离背景"
      caption="选择 A 的远端或近端伙伴，在原始接触矩阵与背景校正后的矩阵之间切换。"
      reset={() => {
        setPartner(4);
        setGain(3);
        setRelative(0);
      }}
      chart={
        <>
          <Scene
            height={298}
            label={
              "六个等宽区段，A 与 " +
              letters[partner] +
              " 的接触信号 " +
              observed +
              "，距离背景 " +
              baseline +
              "，为 " +
              gain +
              " 倍。" +
              (relative ? "图中显示倍数" : "图中显示原始值")
            }
          >
            {seq(6).map((i) => (
              <g key={i}>
                <T x={92 + i * 43} y={19} c={i === partner || i === 0 ? violet : gray} bold>
                  {letters[i]}
                </T>
                <T x={46} y={54 + i * 43} c={i === partner || i === 0 ? violet : gray} bold>
                  {letters[i]}
                </T>
                {seq(6).map((j) => {
                  const v = contact(i, j, partner, gain),
                    value = relative ? v.ratio : v.observed;
                  const shade = relative ? (value - 1) / 4 : Math.min(1, value / 120);
                  const selected = (i === 0 && j === partner) || (j === 0 && i === partner);
                  const x = 92 + j * 43,
                    y = 54 + i * 43;
                  return (
                    <g key={j}>
                      <rect
                        x={x - 20}
                        y={y - 20}
                        width={40}
                        height={40}
                        rx={4}
                        fill={shade >= 0.65 ? violet : shade > 0.25 ? "#d4cdf6" : pale(violet)}
                        stroke={selected ? ink : grid}
                        strokeWidth={selected ? 3 : 1}
                      />
                      <T x={x} y={y} c={shade >= 0.65 ? "white" : ink} bold={selected} size={17}>
                        {value}
                      </T>
                    </g>
                  );
                })}
              </g>
            ))}
          </Scene>
          <Meters
            items={[
              ["观察值", observed, blue],
              ["同距离背景", baseline, gray],
              ["相对富集", gain + " 倍", violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Pick label="格内读数" names={["接触值", "背景倍数"]} value={relative} set={setRelative} />
          <Range label="A 的伙伴" value={partner} min={1} max={5} set={setPartner} display={letters[partner]} />
          <Range label="相对背景" value={gain} min={1} max={5} set={setGain} unit="倍" />
        </>
      }
      footer={
        <Result>
          <strong>
            A 与 {letters[partner]} 相隔 {partner} 个格距，{observed} ÷ {baseline} = {gain}。
          </strong>
          黑框两格代表同一对接触。虚构背景随距离衰减，
          {gain === 1 ? "当前没有额外富集。" : "校正后可见这对位置的相对富集。"}
          群体接触值不等于单细胞成环概率，也不指明调控方向。
        </Result>
      }
    />
  );
}

function Origin() {
  const preset = usePreset();
  const [loss, setLoss] = useState(preset === 2 ? 2 : 1),
    [restricted, setRestricted] = useState(1);
  const { paternal, maternal, a, b } = parentalLoss(loss, !!restricted);
  return (
    <Panel
      title="缺失相同，表达损失相同吗"
      caption="比较同一区段缺失在父源或母源时的结果。切换组织，查看乙的表达来源改变后会怎样。"
      reset={() => {
        setLoss(1);
        setRestricted(1);
      }}
      chart={
        <>
          <Scene
            height={248}
            label={
              "父源区段" +
              (paternal ? "在" : "缺失") +
              "，母源区段" +
              (maternal ? "在" : "缺失") +
              "，甲表达 " +
              a +
              " 单位，乙表达 " +
              b +
              " 单位"
            }
          >
            <T x={146} y={22} bold>
              基因甲
            </T>
            <T x={283} y={22} bold>
              基因乙
            </T>
            {[paternal, maternal].map((exists, i) => {
              const y = 63 + 51 * i,
                c = i ? violet : blue;
              const amounts = [i ? 0 : 80, restricted ? (i ? 60 : 0) : 30];
              return (
                <g key={i}>
                  <T x={34} y={y} c={c} bold>
                    {i ? "母源" : "父源"}
                  </T>
                  <path
                    d={"M72 " + y + "H346"}
                    stroke={exists ? c : gray}
                    strokeWidth={3}
                    strokeDasharray={exists ? undefined : "5 4"}
                  />
                  {amounts.map((value, j) => (
                    <Box
                      key={j}
                      x={91 + j * 137}
                      y={y - 17}
                      w={110}
                      c={exists && value ? c : gray}
                      dash={!exists}
                    >
                      {!exists ? "缺失" : value ? value + " 单位" : "沉默"}
                    </Box>
                  ))}
                </g>
              );
            })}
            <path d="M14 147H346" stroke={grid} />
            <Bar label="甲合计" value={a} y={178} c={blue} limit={80} unit=" 单位" />
            <Bar label="乙合计" value={b} y={218} c={violet} limit={80} unit=" 单位" />
          </Scene>
          <Meters
            items={[
              ["每基因 DNA", paternal + maternal + " 份"],
              ["甲表达保留", percent(a / 80), blue],
              ["乙表达保留", percent(b / 60), violet],
            ]}
          />
        </>
      }
      controls={
        <>
          <Menu label="完整区段缺失" names={["无缺失", "父源缺失", "母源缺失"]} value={loss} set={setLoss} />
          <Pick label="该组织中的乙" names={["双份等量", "仅母源"]} value={restricted} set={setRestricted} />
        </>
      }
      footer={
        <Result>
          <strong>
            {loss === 0
              ? "两份 DNA 都在，甲却只有父源表达。"
              : loss === 1
                ? "甲失去唯一活跃的父源拷贝。"
                : "母源甲原本就沉默，甲的总量不变。"}
          </strong>
          {restricted ? "乙只靠母源拷贝。" : "乙由父母两份各贡献一半。"}
          两基因为虚构示例，各自以无缺失时为基准，忽略代偿。
        </Result>
      }
    />
  );
}

function Omics() {
  const preset = usePreset();
  const [rna, setRNA] = useState(150),
    [output, setOutput] = useState(100),
    [decay, setDecay] = useState(preset === 1 ? 100 : 150);
  const { synthesis, protein } = steadyState(rna, output, decay);
  return (
    <Panel
      title="合成加快，存量也会升高吗"
      caption="比较转录本、合成通量和稳态蛋白量。试着找到 RNA 增加、蛋白存量却保持原值的条件。"
      reset={() => {
        setRNA(150);
        setOutput(100);
        setDecay(150);
      }}
      chart={
        <>
          <Scene
            height={249}
            label={"基准为 100%，合成通量 " + fmt(synthesis) + "%，稳态蛋白 " + fmt(protein) + "%"}
          >
            <Box x={14} y={16} w={133} c={blue}>
              RNA {rna}%
            </Box>
            <T x={166} y={33} bold>
              ×
            </T>
            <Box x={185} y={16} w={160} c={green}>
              单份产出 {output}%
            </Box>
            <path d="M81 50V66H265V50M173 66V81" fill="none" stroke={gray} strokeWidth={2} />
            <Box x={69} y={81} w={208} c={violet}>
              合成通量 {fmt(synthesis)}%
            </Box>
            <T x={180} y={139} c={amber}>
              除以降解速率常数的相对值
            </T>
            <Bar label="基准存量" value={100} y={184} c={gray} limit={Math.max(100, protein)} unit="%" />
            <Bar label="新稳态" value={protein} y={221} c={green} limit={Math.max(100, protein)} unit="%" />
          </Scene>
          <Meters
            items={[
              ["合成通量", fmt(synthesis) + "%", violet],
              ["蛋白存量", fmt(protein) + "%", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="RNA 数量" min={50} max={200} step={25} value={rna} set={setRNA} unit="%" />
          <Range label="每份合成速率" min={50} max={150} step={25} value={output} set={setOutput} unit="%" />
          <Range label="降解速率常数" min={50} max={200} step={25} value={decay} set={setDecay} unit="%" />
        </>
      }
      footer={
        <Result>
          <strong>
            新稳态存量为原来的 {fmt(protein / 100, 3)} 倍，
            {protein === 100 ? "保持不变" : protein > 100 ? "高于原水平" : "低于原水平"}。
          </strong>
          各项原值均为
          100%，按恒定合成和一级降解估算新稳态。降解常数描述单位时间内每份蛋白的降解倾向。此图不推断过渡时间或酶活性。
        </Result>
      }
    />
  );
}

export const models: Record<string, () => React.JSX.Element> = {
  "C11-U01": Copies,
  "C11-U02": Operons,
  "C11-U03": Footprints,
  "C11-U04": SmallRNA,
  "C11-U05": Memory,
  "C11-U06": Marks,
  "C11-U07": Nucleosome,
  "C11-U08": Rings,
  "C11-U09": XClones,
  "C12-U01": Route,
  "C12-U02": Ends,
  "C12-U03": Cointegrate,
  "C12-U04": Kernel,
  "C12-U05": OldRepeats,
  "C13-U01": Annotation,
  "C13-U02": GeneTree,
  "C13-U03": Isoforms,
  "C13-U04": Resolution,
  "C13-U05": SharedRegion,
  "C13-U06": Contacts,
  "C13-U07": Origin,
  "C13-U08": Omics,
};
