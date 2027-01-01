import { useState } from "react";
import { usePreset } from "./compare.tsx";
import { fmt, percent } from "./math.ts";
import { Panel, Seg, Range, Meters, Insight, violet, green, amber } from "./ui.tsx";
import {
  square,
  tissue,
  descendants,
  familyCounts,
  margins,
  projectGroups,
  totalProjects,
  groupShare,
  type Marker,
} from "./application-math.ts";

const signed = (v: number) => (v > 0 ? "+" : "") + fmt(v);

function Blossom({ pale }: { pale: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse
          key={i}
          cx="32"
          cy="17"
          rx="10"
          ry="14"
          transform={"rotate(" + i * 60 + " 32 32)"}
          fill={pale ? "#fbfaff" : "#765cce"}
          stroke={pale ? "#706699" : "#4c349e"}
          strokeWidth="1.6"
        />
      ))}
      <circle cx="32" cy="32" r="8" fill="#ffda85" stroke={amber} strokeWidth="1.6" />
    </svg>
  );
}

function Match() {
  const [mode, change] = useState(usePreset() === 2 ? 1 : 0);
  const [n, size] = useState(12),
    [cell, choose] = useState(3);
  const { row, col, cells, pale, expected, none } = square(!!mode, n);
  const active = cells[cell];
  return (
    <Panel
      reset={() => {
        change(0);
        size(12);
        choose(3);
      }}
      title="哪一种组合会出现浅色？"
      caption="点选四格中的一格，追踪两个亲本各自传来的版本。双方独立传递，每格的机会都是 1/4。"
      chart={
        <div className="kg18">
          <div className="kg18-caption">
            <span>亲本组合</span>
            <b>{mode ? "AaBB × AABb" : "A/a₁ × A/a₂"}</b>
          </div>
          <div className="kg18-square" role="group" aria-label="等概率的四格组合">
            <span className="kg18-axis">甲 ↓ 乙 →</span>
            {col.map((y, j) => (
              <b key={y} className={j === cell % 2 ? "lit" : ""}>
                {y}
              </b>
            ))}
            {row.map((x, i) => (
              <div key={x} className="kg18-row">
                <b className={i === Math.floor(cell / 2) ? "lit" : ""}>{x}</b>
                {cells.slice(2 * i, 2 * i + 2).map(({ genotype, pale }, j) => (
                  <button
                    key={genotype}
                    aria-pressed={cell === 2 * i + j}
                    onClick={() => choose(2 * i + j)}
                    aria-label={x + " 与 " + col[j] + " 组合为 " + genotype + "，" + (pale ? "浅色" : "深色")}
                  >
                    <Blossom pale={pale} />
                    <span>
                      <b>{genotype}</b>
                      <small>{pale ? "浅色" : "深色"}</small>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
          <p className="kg18-note" aria-live="polite">
            <b>
              {active.x} ＋ {active.y} → {active.genotype}
            </b>
            　
            {mode
              ? "A、B 两个位置都至少有一份正常拷贝。"
              : active.pale
                ? "两份都失去功能，没有正常的 A。"
                : "有一份 A 就足以表现深色。"}
          </p>
        </div>
      }
      controls={
        <>
          <Seg
            showLabel
            label="两份隐性改变的位置"
            values={[0, 1]}
            names={["同一基因", "不同基因"]}
            value={mode}
            set={change}
          />
          <Range label="独立记录数" min={1} max={32} unit="条" value={n} set={size} />
          <Meters
            items={[
              ["浅色机会", percent(pale), violet],
              ["期望浅色", fmt(expected) + " 条"],
              ["一条浅色都没有", none < 0.0001 ? "< 0.01%" : percent(none, 2), green],
            ]}
          />
          <small>
            每次出现深色的机会是 {percent(1 - pale)}，连续 {n} 次全是深色的概率为 {fmt(1 - pale)} 的 {n} 次方。
          </small>
        </>
      }
      footer={
        <Insight>
          {mode
            ? "在这个完全隐性模型中，两处改变由对方的正常拷贝补足。试着换回同一基因，看右下格发生什么变化。"
            : "把记录数调到 4。期望有 1 条浅色，实际 4 条都为深色仍有约 32% 的机会。小样本里没有看到浅色，不能据此排除同一基因。"}
        </Insight>
      }
    />
  );
}

function Weight() {
  const [weight, setWeight] = useState(usePreset() === 2 ? 50 : 25);
  const [root, setRoot] = useState(40),
    [leaf, setLeaf] = useState(80);
  const { reference, r, l, a, b, total, difference } = tissue(root, leaf, weight);
  const bar = (name: string, points: number, share: number, delta: number) => (
    <div className="kg18-tissue">
      <div>
        <b>
          {name} {points} 分
        </b>
        <span>权重 {share}%</span>
      </div>
      <div className="kg18-score">
        <i style={{ width: points + "%" }} />
        <span style={{ left: reference + "%" }} />
      </div>
      <div>
        <span>
          ({points} − {reference}) × {share}%
        </span>
        <b style={{ color: delta < 0 ? amber : green }}>{signed(delta)} 分</b>
      </div>
    </div>
  );
  return (
    <Panel
      reset={() => {
        setRoot(40);
        setLeaf(80);
        setWeight(25);
      }}
      title="整株分数相同，根和叶也一样吗？"
      caption="竖线是参照组的 70 分。移动权重滑块，看根和叶的差异能否相互抵消。"
      chart={
        <div className="kg18">
          {bar("根", root, weight, r)}
          {bar("叶", leaf, 100 - weight, l)}
          <div className="kg18-tissue kg18-merge">
            <div>
              <b>加权合计</b>
              <b>{fmt(total)} 分</b>
            </div>
            <div className="kg18-score">
              <i style={{ width: a + "%", background: violet }} />
              <i style={{ width: b + "%", background: green }} />
              <span style={{ left: reference + "%" }} />
            </div>
            <div>
              <span>
                根 {fmt(a)} ＋ 叶 {fmt(b)}
              </span>
              <b>差 {signed(difference)} 分</b>
            </div>
          </div>
        </div>
      }
      controls={
        <>
          <Range
            label="根的权重"
            min={0}
            max={100}
            step={5}
            unit="%"
            value={weight}
            set={setWeight}
            hint={"叶的权重随之变为 " + (100 - weight) + "%。"}
          />
          <Range label="根的分值" min={0} max={100} step={5} value={root} set={setRoot} unit="分" />
          <Range label="叶的分值" min={0} max={100} step={5} value={leaf} set={setLeaf} unit="分" />
          <Meters items={[["相对参照", signed(difference) + " 分", difference < 0 ? amber : green]]} />
        </>
      }
      footer={
        <div aria-live="polite">
          <Insight>
            {!weight || weight === 100
              ? "一类组织的权重为零。改变它的分值不会影响整株分数。"
              : !difference
                ? r || l
                  ? "根与叶分别让整体变化 " +
                    signed(r) +
                    " 和 " +
                    signed(l) +
                    " 分，合起来为零。只看整体会漏掉两处变化。"
                  : "根与叶都等于参照值。这里两项本身就没有差异。"
                : "根对整体贡献 " +
                  signed(r) +
                  " 分的差异，叶贡献 " +
                  signed(l) +
                  " 分。总分" +
                  (difference > 0 ? "高于" : "低于") +
                  "参照组 " +
                  fmt(Math.abs(difference)) +
                  " 分。"}
          </Insight>
        </div>
      }
    />
  );
}

function Pedigree() {
  const [marker, setMarker] = useState<Marker>(usePreset() === 2 ? "B" : "A");
  const [picked, pick] = useState(0);
  const active = descendants[picked][marker];
  const counts = familyCounts(marker),
    current = counts.find((d) => d.code === active)!;
  const node = (n: number) => {
    const x = descendants[n],
      code = x[marker],
      same = code === active;
    return (
      <button
        key={n}
        aria-pressed={picked === n}
        data-same={same}
        onClick={() => pick(n)}
        aria-label={
          "家系" +
          x.family +
          "，" +
          x.level +
          x.index +
          "，" +
          (x.present ? "实心" : "空心") +
          "，标记 " +
          marker +
          " " +
          code
        }
      >
        <span className="kg18-dot" data-present={x.present} />
        <b>{code}</b>
      </button>
    );
  };
  const outsider = (name: string, spouse = false) => (
    <div className="kg18-out">
      <small>{name}</small>
      <span>{marker === "A" ? (spouse ? "2/2" : "1/2") : "3/4"}</span>
    </div>
  );
  const group = (family: 1 | 2) => (
    <section className="kg18-family" aria-label={"家系" + family}>
      <h3>家系{family === 1 ? "一" : "二"}</h3>
      <div className="kg18-parents">
        {outsider("亲代")}
        {outsider("亲代")}
      </div>
      <div className={"kg18-children" + (family === 2 ? " kg18-branch" : "")}>
        {family === 1 ? (
          [0, 1, 2, 3, 4].map(node)
        ) : (
          <>
            {[5, 6, 7, 8].map(node)}
            {outsider("配偶", true)}
          </>
        )}
      </div>
      {family === 2 && (
        <div className="kg18-grandchildren">
          {node(9)}
          {node(10)}
        </div>
      )}
    </section>
  );
  return (
    <Panel
      reset={() => {
        setMarker("A");
        pick(0);
      }}
      title="哪一个标记跟着性状走？"
      caption="点选任一圆点，找出两个家系里与它标记型相同的人。实心表示有该性状，空心表示没有。"
      chart={
        <div className="kg18">
          <div className="kg18-caption">
            <span>
              标记 {marker} · {marker === "A" ? 1 : 7} 号染色体
            </span>
            <b>比较 11 名子女和孙辈</b>
          </div>
          <div className="kg18-trees">
            {group(1)}
            {group(2)}
          </div>
          <p className="kg18-note" aria-live="polite">
            <b>{active} 型</b>　{current.filled} 人实心，{current.hollow} 人空心。
            {current.filled && current.hollow
              ? "两种表型都有，已找到反例。"
              : "这一型只见一种表型，再核对其他各型。"}
          </p>
        </div>
      }
      controls={
        <>
          <Seg
            showLabel
            label="查看同一批人"
            values={["A", "B"] as const}
            names={["标记 A", "标记 B"]}
            value={marker}
            set={setMarker}
          />
          <table className="kg18-table">
            <caption>按标记型合并两个家系</caption>
            <thead>
              <tr>
                <th scope="col">类型</th>
                <th scope="col">实心</th>
                <th scope="col">空心</th>
              </tr>
            </thead>
            <tbody>
              {counts.map(({ code, filled, hollow }) => (
                <tr key={code} className={code === active ? "lit" : ""}>
                  <th scope="row">{code}</th>
                  <td>{filled}</td>
                  <td>{hollow}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>只数双亲都在图中的子女与孙辈。圆点不区分性别。淡色底标出与所选成员同型的人。</small>
        </>
      }
      footer={
        <Insight>
          {marker === "A"
            ? "在家系一，1/1 和 2/2 各有实心和空心成员。先点一名实心成员，再切到标记 B，看同型的人如何变化。"
            : "5 名实心成员都是 3/3 型。另 6 名空心成员中，1 人是 3/4 型，5 人是 4/4 型。小家系的共分离提供位置线索，不能单凭这张图确定因果或计算重组率。"}
        </Insight>
      }
    />
  );
}

function Design() {
  const [design, setDesign] = useState(usePreset() === 2 ? 1 : 0);
  const [marked, mark] = useState(40),
    [scale, change] = useState(1);
  const { a, b, c, d, odds, risks } = margins(!!design, marked, scale);
  const stripe = (label: string, num: number, den: number) => (
    <div className="kg18-fraction">
      <span>{label}</span>
      <b>
        {num} / {den} = {risks ? percent(num / den, 2) : fmt(num / den, 3)}
      </b>
      <div className="kg18-score">
        <i style={{ width: percent(num / (risks ? den : num + den), 5) }} />
      </div>
    </div>
  );
  return (
    <Panel
      reset={() => {
        setDesign(0);
        mark(40);
        change(1);
      }}
      title="同一张表，先看入组依据"
      caption="按结局抽样时沿列读，按标记分组随访时沿行读。切换研究设计，观察分母的变化。"
      chart={
        <div className="kg18">
          <table className={"kg18-table kg18-data " + (risks ? "kg18-horizontal" : "kg18-vertical")}>
            <caption>{risks ? "起点无结局，完整随访一年 →" : "按结局抽得病例和对照 ↓"}　单位为人</caption>
            <thead>
              <tr>
                <th scope="col">标记</th>
                <th scope="col">{risks ? "新发" : "病例"}</th>
                <th scope="col">{risks ? "未发生" : "对照"}</th>
                <th scope="col">合计</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">带</th>
                <td>{a}</td>
                <td>{b}</td>
                <td>{a + b}</td>
              </tr>
              <tr>
                <th scope="row">不带</th>
                <td>{c}</td>
                <td>{d}</td>
                <td>{c + d}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">合计</th>
                <td>{a + c}</td>
                <td>{b + d}</td>
                <td>{a + b + c + d}</td>
              </tr>
            </tfoot>
          </table>
          {risks ? (
            <>
              {stripe("带标记组风险", a, a + b)}
              {stripe("不带组风险", c, c + d)}
            </>
          ) : (
            <>
              {stripe("病例的带标记比值", a, c)}
              {stripe("对照的带标记比值", b, d)}
            </>
          )}
          <p className="kg18-note" aria-live="polite">
            {risks ? (
              <>
                <b>RR = {fmt(risks.ratio, 3)}</b>
                　两条色带分别表示各组一年内的发生风险。按未舍入的风险计算，风险差为 {signed(risks.delta)}{" "}
                个百分点。
              </>
            ) : (
              <>
                <b>
                  OR = ({a} × {d}) ÷ ({b} × {c}) = {fmt(odds, 3)}
                </b>
                　色带表示各列带标记者所占比例。上方的比值比较带与不带两种人数。
              </>
            )}
          </p>
        </div>
      }
      controls={
        <>
          <Seg
            showLabel
            label="研究设计"
            values={[0, 1]}
            names={["病例对照", "完整队列"]}
            value={design}
            set={setDesign}
          />
          <Range
            label={risks ? "新发者中带标记" : "病例中带标记"}
            min={5}
            max={55}
            step={5}
            value={marked}
            set={mark}
            unit="人"
            hint="有结局者共 60 人。"
          />
          <Range
            label={risks ? "未发生人数" : "对照样本量"}
            min={1}
            max={4}
            value={scale}
            set={change}
            display={90 * scale + " 人"}
            hint="这一列带与不带始终为 1∶2。"
          />
          <Meters
            items={[
              ["比值比 OR", fmt(odds, 3), violet],
              ["风险比 RR", risks ? fmt(risks.ratio, 3) : "资料不足", risks ? green : amber],
            ]}
          />
        </>
      }
      footer={
        <Insight>
          {risks
            ? "改变未发生的人数，等于换了队列。即使交叉乘积比相同，各组风险及其比值也可能改变。"
            : "增加对照人数，两种标记型同步增加，OR 保持不变。病例和对照的总数由抽样决定，不能直接给出来源人群中的发生风险。"}
        </Insight>
      }
    />
  );
}

function Projects() {
  const preset = usePreset();
  const [index, select] = useState(preset === 2 ? 3 : preset === 1 ? 2 : 0);
  const { name, count, label, share, nearest, matches } = groupShare(index);
  return (
    <Panel
      reset={() => {
        select(0);
      }}
      title="把扇区换回项目数"
      caption="点选第 30 页图例中的任一类，按十类合计复算。试试同标 8% 的两类，实际相差几项？"
      chart={
        <div className="kg18">
          <div className="kg18-caption">
            <span>历史项目类别</span>
            <b>合计 {totalProjects} 项</b>
          </div>
          <div className="kg18-projects" role="group" aria-label="各类项目数">
            {projectGroups.map(([label, n], i) => (
              <button key={label} aria-pressed={i === index} onClick={() => select(i)}>
                <span>{label}</span>
                <span className="kg18-track">
                  <i style={{ width: percent(n / totalProjects, 5) }} />
                </span>
                <b>{n}</b>
              </button>
            ))}
          </div>
          <small>每条底轨长为全部 {totalProjects} 项，色带长为该类占比。</small>
        </div>
      }
      controls={
        <div className="kg18 kg18-reading" aria-live="polite">
          <h3>{name}</h3>
          <div className="kg18-ratio">
            <span>
              {count} ÷ {totalProjects} × 100%
            </span>
            <b>{share.toFixed(2)}%</b>
          </div>
          <Meters
            items={[
              ["图上标注", label + "%", violet],
              ["复算取整", nearest + "%", matches ? green : amber],
            ]}
          />
          <p>
            {matches
              ? "按图例项数计算，四舍五入到整数百分比与标注一致。"
              : "按图例项数计算，四舍五入到整数百分比与标注相差 " +
                Math.abs(label - nearest) +
                " 个百分点。无法仅凭这张图确定原因。"}
          </p>
        </div>
      }
      footer={
        <Insight>
          心血管病和感染性疾病分别为 155 和 147 项，前者多 8
          项。项目数可用来描述这份历史资料的构成，无法告诉我们有多少人接受治疗或从中受益。
        </Insight>
      }
    />
  );
}

export const models = {
  "C18-U01": Match,
  "C18-U02": Weight,
  "C18-U03": Pedigree,
  "C18-U04": Design,
  "C18-U05": Projects,
};
