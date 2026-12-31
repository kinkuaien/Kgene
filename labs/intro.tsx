import { usePreset } from "./compare.tsx";
import { useState } from "react";
import { Family, Alleles, Punnett, Pea } from "./flowers.tsx";
import { Panel, Seg, Range, Meters, violet, green, amber, gray } from "./ui.tsx";
import { Bars, Figure } from "./figures.tsx";
import { seq, percent, fmt } from "./math.ts";
function Predictions() {
  const preset = usePreset();
  const [k, set] = useState(preset === 1 ? 1 : 2),
    [n, size] = useState(80);
  const particle = k === 2 ? [0, 1, 1, 2] : k === 1 ? [1, 1] : [0, 2];
  const mix = k === 0 ? [0, 2] : [1, 1, 1, 1];
  const row = (vals: number[], label: string) => (
    <div className="theory-line">
      <b>{label}</b>
      <div className="model-line" style={{ gridTemplateColumns: "repeat(" + vals.length + ",minmax(0,1fr))" }}>
        {vals.map((v, i) => (
          <div key={i}>
            <Pea red={v === 0} pink={v === 1} white={v === 2} compact mirror={i % 2 === 1} />
            <small>{["红花", "粉花", "白花"][v]}</small>
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <Panel
      title="让两种学说各作一次预测"
      caption="使用假想的花色材料。按代切换，找出何时能把两种解释区分开。"
      reset={() => {
        set(2);
        size(80);
      }}
      chart={
        <>
          {row(mix, "永久融合模型")}
          {row(particle, "颗粒遗传模型")}
          <small>每行的图示等可能，展示该模型预测的花色比例。</small>
        </>
      }
      controls={
        <>
          <Seg label="观察世代" showLabel values={[0, 1, 2]} names={["亲本", "F₁", "F₂"]} value={k} set={set} />
          <Range
            label="假设 F₂ 株数"
            min={20}
            max={200}
            step={4}
            unit="株"
            value={n}
            set={size}
            disabled={k !== 2}
          />
          {k === 2 ? (
            <Meters
              items={[
                ["永久融合 · 红花", "0 株", gray],
                ["颗粒遗传 · 红花", n / 4 + " 株", violet],
              ]}
            />
          ) : (
            <p>选择 F₂ 查看红花能否重新出现。</p>
          )}
        </>
      }
      footer={
        [
          "红花和白花是起点。两个模型都必须能解释亲本现象。",
          "第一代全为粉花。在不完全显性下，杂合体也能呈中间型，此时两种解释都成立。",
          "颗粒遗传保留 R 和 r，Rr × Rr 可重现两端的纯合花色，比例为 1∶2∶1。观察到这种分离，可排除最简单的永久融合解释。",
        ][k]
      }
    />
  );
}
function LinkEvidence() {
  const preset = usePreset();
  const [r, set] = useState(preset === 2 ? 50 : 20),
    [n, total] = useState(100);
  const ps = [(100 - r) / 200, (100 - r) / 200, r / 200, r / 200];
  return (
    <Panel
      title="四类后代一定一样多吗"
      caption="假定 AB / ab 与 ab / ab 测交。把重组率移到 50%，再和较小的值比较。"
      reset={() => {
        set(20);
        total(100);
      }}
      chart={
        <>
          <Bars
            values={ps}
            labels={["AB　亲本型", "ab　亲本型", "Ab　重组型", "aB　重组型"]}
            palette={[violet, violet, green, green]}
            limit={0.5}
            f={(v) => fmt(v * n, 2) + " 株"}
          />
          <small>按双杂合亲本给出的配子记名。条形全长代表后代总数的一半，显示的是期望数。</small>
          <Meters
            items={[
              ["两类亲本型合计", fmt(n * (1 - r / 100)) + " 株", violet],
              ["两类重组型合计", fmt((n * r) / 100) + " 株", green],
            ]}
          />
        </>
      }
      controls={
        <>
          <Range label="重组率" min={0} max={50} unit="%" value={r} set={set} />
          <Seg label="测交后代总数" showLabel values={[100, 200, 800]} value={n} set={total} />
          <button className="secondary" onClick={() => set(r === 50 ? 20 : 50)}>
            {r === 50 ? "恢复到 20%" : "比较独立分配"}
          </button>
        </>
      }
      footer={
        r === 50
          ? "四类各占 1/4。这个结果可来自独立分配，也可能来自同一染色体上相隔很远的位点。"
          : r === 0
            ? "图中两个位点总是一起传递，只有亲本组合。真实样本没有观察到重组型，还可能因为样本太少。"
            : "亲本组合比重组组合更常见。已假定各类存活率相同，且测交能把配子类型一一显示出来。"
      }
    />
  );
}
function Pathway() {
  const preset = usePreset();
  const [first, setA] = useState(preset === 1 ? 0 : 100),
    [second, setB] = useState(preset === 1 ? 100 : 0);
  const left = 100 - first,
    mid = (first * (100 - second)) / 100,
    last = (first * second) / 100;
  return (
    <Panel
      title="白花背后的两个堵点"
      caption="一批前体共 100 份。依次改变两个环节能通过的比例，查看反应结束后各物质剩多少。"
      reset={() => {
        setA(100);
        setB(0);
      }}
      chart={
        <>
          <Figure
            label={"前体剩余" + left + "份，中间物剩余" + fmt(mid) + "份，最终色素" + fmt(last) + "份"}
            h={197}
          >
            {[left, mid, last].map((v, i) => {
              const x = 62 + i * 163,
                col = [gray, amber, violet][i];
              return (
                <g key={i} transform={"translate(" + x + " 0)"}>
                  <rect x={-45} y={36} width={90} height={108} fill="#fff" stroke="#c7cde0" rx={12} />
                  <rect
                    x={-40}
                    width={80}
                    y={139 - 0.98 * v}
                    height={0.98 * v}
                    fill={col}
                    opacity=".8"
                    rx={6}
                  />
                  <text y={25} fontWeight={560}>
                    {["前体 P", "中间物 I", "色素 Z"][i]}
                  </text>
                  <text y={174} fontSize={21} fill={col} fontWeight="bold">
                    {fmt(v)} 份
                  </text>
                  {i < 2 && (
                    <g transform="translate(81 95)">
                      <text y={-22} fill={gray}>
                        {i ? "酶乙" : "酶甲"}
                      </text>
                      <path
                        d="M-24 0H22M12 -9L22 0L12 9"
                        stroke={(i ? second : first) ? green : "#b0384f"}
                        strokeWidth="3"
                        strokeLinecap="round"
                        fill="none"
                      />
                      {!(i ? second : first) && (
                        <path d="M-7 -8L7 8 M-7 8L7 -8" stroke="#b0384f" strokeWidth={3} />
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </Figure>
          <p>这个两步模型假定各份物质等量转化，没有其他来源或消耗。三者之和始终为 100 份。</p>
        </>
      }
      controls={
        <>
          <Range label="第一步通过比例" min={0} max={100} step={10} unit="%" value={first} set={setA} />
          <Range label="第二步通过比例" min={0} max={100} step={10} unit="%" value={second} set={setB} />
          <button
            className="secondary"
            onClick={() => {
              setA(first ? 0 : 100);
              setB(first ? 100 : 0);
            }}
          >
            {first ? "改为第一步受阻" : "改为第二步受阻"}
          </button>
          <button
            className="text"
            onClick={() => {
              setA(100);
              setB(100);
            }}
          >
            两步全部通过
          </button>
        </>
      }
      footer={
        first === 0
          ? "没有前体能变成中间物，色素自然为零。此时单看物质含量，无法判断第二步是否也有问题。"
          : second === 0
            ? "第二步完全受阻。中间物有积累，说明第一步仍有产出。"
            : "最终色素量为 100 × " +
              percent(first / 100) +
              " × " +
              percent(second / 100) +
              " = " +
              fmt(last) +
              " 份。单看最终色素量并不能确定每一步的通过比例。"
      }
    />
  );
}
function Scale() {
  const preset = usePreset();
  const [hetero, set] = useState(preset === 1 ? 0 : preset === 2 ? 16 : 10);
  const cnt = [16 - hetero, hetero, 4];
  return (
    <Panel
      title="同一片花田，两种分母"
      caption="20 株花中有 16 株紫花。保持花色不变，把其中一些 AA 换成 Aa，观察 A 的频率。"
      reset={() => set(10)}
      chart={
        <>
          <div className="flower-field">
            {seq(20).map((i) => (
              <div key={i}>
                <Pea compact white={i >= 16} mirror={!!(i % 2)} />
                <b>{i < cnt[0] ? "AA" : i < 16 ? "Aa" : "aa"}</b>
              </div>
            ))}
          </div>
          <Bars
            labels={["紫花个体", "A 的拷贝"]}
            values={[0.8, (32 - hetero) / 40]}
            f={(v, i) => (i ? 32 - hetero + " / 40" : "16 / 20") + " · " + percent(v)}
          />{" "}
        </>
      }
      controls={
        <>
          <Range label="紫花中 Aa 株数" value={hetero} min={0} max={16} set={set} />
          <Meters items={cnt.map((n, i) => [["AA", "Aa", "aa"][i], n + " 株"])} />
          <button className="secondary" onClick={() => set(hetero === 16 ? 0 : 16)}>
            {hetero === 16 ? "紫花全部是 AA" : "紫花全部是 Aa"}
          </button>
        </>
      }
      footer={
        "每株 AA 贡献两份 A，每株 Aa 贡献一份。A 的总数为 2 × " +
        cnt[0] +
        " + " +
        hetero +
        " = " +
        (32 - hetero) +
        "。仅凭紫花占 80%，无法确定 A 的频率。"
      }
    />
  );
}
export const models: Record<string, () => React.JSX.Element> = {
  "C01-U01": Family,
  "C01-U02": Predictions,
  "C01-U03": LinkEvidence,
  "C01-U04": Pathway,
  "C01-U05": Scale,
  "C02-U01": Alleles,
  "C02-U03": Punnett,
};
