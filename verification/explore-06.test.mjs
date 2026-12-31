import test from "node:test";
import assert from "node:assert/strict";
import { topics06 } from "../app/explore-06.ts";
import { checkPoint } from "../app/guide.ts";
import katex from "katex";

const topic = (name) => {
  const t = topics06.find((s) => s.key.endsWith("/x-" + name));
  assert.ok(t, name);
  return t;
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`);
}
function* settings([axis, ...rest]) {
  if (!axis) {
    yield [];
    return;
  }
  const values =
    "labels" in axis
      ? axis.labels.map((_, i) => i)
      : Array.from({ length: (axis.max - axis.min) / axis.step + 1 }, (_, i) => axis.min + i * axis.step);
  for (const x of values) for (const tail of settings(rest)) yield [x, ...tail];
}
function each(name, verify) {
  const t = topic(name);
  for (const xs of settings(t.axes)) verify(t.solve(xs), xs);
}
function checkFrame(f) {
  assert.ok(f.title.trim());
  if ("items" in f) {
    assert.ok(f.items.length >= 2 && f.items.length <= 8);
    if (f.kind === "bars" || f.kind === "parts")
      assert.ok(f.items.every(([, x]) => Number.isFinite(x) && x >= 0));
    if (f.kind === "parts") assert.ok(f.items.some(([, x]) => x > 0));
    assert.ok(f.items.every(([label, v]) => label.trim() && String(v).trim()));
    return;
  }
  assert.ok(f.rows.length <= 8 && f.rows.length > 0);
  if (f.kind === "tree") {
    assert.ok(f.root.trim() && f.rows.length >= 2 && f.rows.length <= 4);
    for (const row of f.rows) assert.ok(row.length === 3 && row.every((x) => x.trim()));
    return;
  }
  if (f.kind === "table") assert.ok(f.headers.length >= 1 && f.headers.length <= 4);
  for (const [label, values] of f.rows) {
    assert.ok(label.trim() && values.every((v) => String(v).trim()));
    if (f.kind === "tracks") assert.ok(values.length >= 2 && values.length <= 12);
    else assert.equal(values.length, f.headers.length);
  }
}

test("本章每个合法条件都能出题、逐步展示并判分", () => {
  assert.equal(new Set(topics06.map((t) => t.key)).size, topics06.length);
  for (const t of topics06) {
    assert.match(t.key, /^C06-U0[1-7]\/x-[a-z]+(?:-[a-z]+)*$/);
    assert.ok(t.axes.length >= 1 && t.axes.length <= 4);
    assert.ok(t.refs.zh || t.refs.en || t.refs.guide);
    for (const [k, ns] of Object.entries(t.refs))
      assert.ok(
        ns.length &&
          ns.every(
            (n) => Number.isInteger(n) && n >= 1 && n <= { slides: 113, zh: 526, en: 650, guide: 288 }[k],
          ),
      );
    if (t.formula) katex.renderToString(t.formula, { throwOnError: true, strict: "error" });
    for (const a of t.axes) {
      if ("labels" in a) assert.ok(a.labels.length >= 2 && a.labels[a.start]);
      else {
        const n = (a.max - a.min) / a.step + 1;
        assert.ok(
          [a.min, a.max, a.step, a.start, n].every(Number.isInteger) && a.step >= 1 && n >= 2 && n <= 31,
        );
        assert.ok(a.start >= a.min && a.start <= a.max && (a.start - a.min) % a.step === 0);
      }
    }
    const prompts = new Set(),
      answers = new Set();
    let count = 0;
    for (const xs of settings(t.axes)) {
      count++;
      const q = t.solve(xs);
      const where = t.key + " " + xs;
      assert.ok(q.prompt.trim() && q.steps.length >= 3 && q.steps.every((s) => s.trim()), where);
      assert.equal(q.stepFigures.length, q.steps.length, where);
      assert.doesNotMatch(
        JSON.stringify(q),
        /undefined|NaN|Infinity|\[object Object\]|[0-9]\.[0-9]{10,}[%份条次]/,
      );
      for (const frame of [q.figure, ...q.stepFigures, q.proof]) checkFrame(frame);
      assert.notDeepEqual(q.figure, q.proof, where);
      prompts.add(q.prompt);
      if (t.kind === "numeric") {
        assert.ok(t.metric.trim() && q.hint.trim() && Number.isFinite(q.answer) && q.answer >= 0, where);
        assert.ok(q.guide.length === 1 || q.guide.length === 2, where);
        for (const p of q.guide) {
          assert.ok(
            p.hint.trim() &&
              p.why.trim() &&
              p.rows.length &&
              p.rows.every((i) => Number.isInteger(i) && i >= 0 && i < q.figure.items.length),
            where,
          );
          assert.ok(checkPoint(p, p.kind === "number" ? p.answer.toFixed(p.digits) : String(p.answer)), where);
        }
        const digits = q.tolerance ? Math.round(-Math.log10(2 * q.tolerance)) : 0;
        if (q.tolerance) {
          assert.ok(Math.abs(((q.answer * 10 ** digits) % 1) - 0.5) > 1e-8, where + " 舍入中点");
          assert.ok(Math.abs(+q.answer.toFixed(digits) - q.answer) <= q.tolerance, where);
        } else assert.ok(Number.isInteger(q.answer), where);
        assert.ok(
          q.pitfalls.length &&
            q.pitfalls.every(
              ([x, tip]) => Number.isFinite(x) && Math.abs(x - q.answer) > q.tolerance && tip.trim(),
            ),
          where,
        );
        answers.add(q.answer.toFixed(digits));
      } else {
        assert.ok(
          q.check.options.length === 2 &&
            q.check.options[q.check.answer].trim() &&
            q.check.why.trim() &&
            q.result.trim(),
          where,
        );
        answers.add(q.check.answer);
      }
    }
    assert.ok(count <= 2000, t.key);
    assert.ok(prompts.size >= (t.kind === "numeric" ? 6 : 2) && answers.size > 1, t.key);
  }
});

test("用数轴上两断点的中点镜像着丝粒，独立求新臂长", () => {
  each("arm-index", (q, [p, long]) => {
    const cuts = q.figure.items
      .slice(2)
      .map(([tag, value]) => p + (tag[0] === "p" ? -1 : 1) * Number(value.split(" ")[2]));
    const [a, b] = cuts.sort((x, y) => x - y);
    const inside = p > a && p < b;
    const short = inside ? 2 * ((a + b) / 2) - p : p;
    const [x, y] = q.proof.rows[1][1];
    assert.equal(x, short);
    assert.equal(x + y, p + long);
    assert.equal(q.guide[0].answer, +!inside);
    near(q.answer, (100 * Math.min(x, y)) / (p + long));
  });
});
test("带序逐字比对，额外的带只在两侧拷贝数不同时出现", () => {
  each("band-pairing", (q, [mode, same]) => {
    const [reference, card] = q.figure.rows.map(([, row]) => row.join(""));
    const extra = card.length !== reference.length && !same;
    assert.equal(q.check.answer, +!extra);
    assert.ok(q.result.includes(["缺失", "串联重复", "臂内倒位", "臂间倒位", "相互易位"][mode]));
    const proof = q.proof.rows.map(([, row]) => row.map((x) => x.replace("*", "")).join(""));
    if (same) assert.equal(proof[0], proof[1]);
    if (extra) {
      const longer = +(card.length > reference.length),
        shorter = 1 - longer;
      assert.equal(proof[shorter].replaceAll("—", ""), proof[longer].replace("CD", ""));
      assert.equal(q.proof.rows[longer][1].filter((s) => s.endsWith("*")).length, 2);
    }
    if (mode === 2 || mode === 3) {
      const start = [...reference].findIndex((c, i) => c !== card[i]);
      const end = [...reference].reduce((j, c, i) => (c !== card[i] ? i + 1 : j), 0);
      const inverted = reference.slice(start, end);
      assert.equal([...inverted].reverse().join(""), card.slice(start, end));
      assert.equal(inverted.includes("●"), mode === 3);
    }
    if (mode === 4) {
      assert.deepEqual([...(proof[0] + proof[2])].sort(), [...(proof[1] + proof[3])].sort());
      if (!same) assert.match(q.result, /四价体/);
    }
  });
});

test("把估出的重组率还原为四类配子，再加权计入", () => {
  each("weighted-loss", (q, [phase, n, w]) => {
    const r = q.answer / 100;
    const original = [(1 - r) / 2, r / 2, r / 2, (1 - r) / 2];
    const visible = original.map((p, i) => p * (i === 0 || i === 2 ? w / 100 : 1));
    assert.ok(r > 0 && r < 0.5);
    near((400 * (visible[0] + visible[1])) / sum(visible), n);
    if (!w) near(q.answer, n / 4);
    assert.equal(q.guide[0].answer, phase);
    assert.equal(q.proof.rows[0][0], phase ? "d" : "D");
  });
});
test("枚举每个可能的连续缺口，性别计数不改变带序证据", () => {
  each("unmasked", (q, [, excluded]) => {
    const row = q.figure.rows[1][1];
    let matches = 0;
    for (let i = 0; i < 5; i++)
      for (let j = i; j < 5; j++) if (row.every((x, k) => (x === "有") === (k >= i && k <= j))) matches++;
    assert.equal(q.check.answer, +(matches === 0));
    assert.deepEqual(q.proof.rows[2][1], [120, (excluded ? 60 : 120) + "*"]);
  });
});
test("分家系的条件概率与汇总合子递推分别用闭式验证", () => {
  each("family-weights", (q, [pooled, generation]) => {
    for (let i = 0; i <= generation; i++) {
      const expected = [100 * (2 / 3) ** i, 200 / (2 ** i + 1)];
      assert.deepEqual(
        q.proof.rows[i][1].map((x) => parseFloat(x)),
        expected.map((x) => +x.toFixed(3)),
      );
      if (i === generation) near(q.answer, expected[pooled]);
    }
  });
  const t = topic("family-weights");
  near(t.solve([0, 2]).answer, 400 / 9);
  near(t.solve([1, 2]).answer, 40);
});
test("交替和邻接的互惠份数对称，交换相位后两个比例互补", () => {
  const t = topic("pseudolinkage");
  each("pseudolinkage", (q, [a, w, p]) => {
    const counts = q.proof.rows.map(([, row]) => parseFloat(row[2]));
    assert.equal(counts[0], counts[1]);
    assert.equal(counts[2], counts[3]);
    assert.equal(sum(counts), 2000 - ((100 - a) * (100 - w)) / 5);
    near(q.answer, (100 * (counts[0] + counts[1])) / sum(counts));
    near(q.answer + t.solve([a, w, 1 - p]).answer, 100);
    if (w === 0) assert.equal(q.answer, p * 100);
  });
  near(t.solve([60, 25, 0]).answer, 100 / 7);
});

test("同源四倍体逐条编号，无放回枚举两方的 36 种编号组合", () => {
  function pairs(k) {
    const result = [];
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) result.push(+(i < k) + +(j < k));
    return result;
  }
  each("four-copies", (q, [k, l, z]) => {
    const counts = Array(5).fill(0);
    for (const x of pairs(k)) for (const y of pairs(l)) counts[x + y]++;
    assert.deepEqual(
      q.proof.rows.map((r) => r[1][0]),
      counts,
    );
    near(q.answer, (100 * counts[z]) / 36);
    assert.equal(sum(counts), 36);
    assert.equal(q.guide[1].answer, pairs(k).filter((x) => x === 1).length);
  });
  const q = topic("four-copies").solve([2, 2, 0]);
  assert.deepEqual(
    q.proof.rows.map((r) => r[1][0]),
    [1, 8, 18, 8, 1],
  );
  near(q.answer, 100 / 36);
});

test("穷举不等大来源组，联会数应能唯一反解三组的条数", () => {
  each("shared-set", (q, [ab, ac, unpaired]) => {
    const candidates = [];
    for (let b = 1; b < ab; b++)
      for (let c = 1; c < ac; c++) {
        if (b + c === unpaired && ab - b === ac - c) candidates.push([ab - b, b, c]);
      }
    assert.equal(candidates.length, 1);
    const [a, b, c] = candidates[0];
    assert.equal(q.answer, c);
    assert.equal(q.proof.rows[0][1][1], a);
    assert.equal(q.proof.rows[1][1][2], b);
  });
  assert.equal(topic("shared-set").solve([12, 9, 11]).answer, 4);
});

test("按每种染色体的四条路径枚举，逐组判断是否整齐", () => {
  each("triploid-sets", (q, [x, t]) => {
    const probs = [t / 200, (100 - t) / 200, (100 - t) / 200, t / 200];
    const dist = Array(5).fill(0);
    function walk(state, w) {
      if (state.length === x) {
        dist[state.every((v) => v === state[0]) ? state[0] : 4] += w;
        return;
      }
      for (let i = 0; i < 4; i++) walk([...state, i], w * probs[i]);
    }
    walk([], 1);
    near(sum(dist), 1);
    near(q.answer, 100 * (dist[1] + dist[2]));
    near(dist[1], dist[2]);
    if (t === 0) near(q.answer, 200 / 2 ** x);
    for (const [j, i] of [1, 2, 3, 0, 4].entries())
      assert.ok(Math.abs(100 * dist[i] - parseFloat(q.proof.rows[j][1][1])) < 0.000006);
  });
  near(topic("triploid-sets").solve([2, 20]).answer, 32);
});

test("枚举每个编号的剂量向量，按联会证据过滤四体与双三体", () => {
  each("extra-pair", (q, [n, mode]) => {
    const set = new Set();
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const doses = Array(n).fill(2);
        doses[i]++;
        doses[j]++;
        if (mode === 1 && !doses.includes(4)) continue;
        if (mode === 2 && doses.filter((v) => v === 3).length !== 2) continue;
        set.add(doses.join(","));
      }
    assert.equal(q.answer, set.size);
  });
});

test("遍历三条染色体的一条、两条子集，分别复核隐性和剂量分母", () => {
  each("trisomic-marker", (q, [kind, p, mode]) => {
    let hidden = 0,
      kept = 0,
      three = 0;
    const xs = [...(kind ? "Aaa" : "AAa")];
    for (let bits = 1; bits <= 6; bits++) {
      const given = xs.filter((_, i) => bits & (1 << i));
      for (const other of mode ? [1, 2] : [1]) {
        const n = given.length + other;
        if (mode === 2 && n === 4) continue;
        const weight = (given.length === 1 ? p : 100 - p) / 3 / (mode ? 2 : 1);
        kept += weight;
        if (!given.includes("A")) hidden += weight;
        if (n === 3) three += weight;
      }
    }
    near(q.answer, (hidden * 100) / kept);
    near(q.proof.rows[2][1][0], kept * 6);
    near(parseFloat(q.proof.rows[2][1][1]), hidden * 6);
    assert.ok(q.steps.at(-1).includes(((100 * three) / kept).toFixed(2) + "%"));
  });
  const t = topic("trisomic-marker");
  near(t.solve([0, 50, 0]).answer, 100 / 6);
  assert.match(t.solve([1, 50, 2]).steps.at(-1), /66.67%/);
});

test("枚举来自同一或不同着丝粒的标记对，并复核分支的平均剂量", () => {
  each("origin", (q, [card, recombination]) => {
    if (card === 3) {
      const doses = q.figure.rows[1][1].map(Number);
      assert.equal(sum(doses) / doses.length, 2);
      assert.equal(new Set(doses).size, 3);
      assert.equal(q.check.answer, 1);
      assert.match(q.result, /有丝分裂/);
      return;
    }
    const two = card === 2 ? "CC" : "AB";
    const copies = [[two[0], two[0], two[1], two[1]]];
    if (recombination) copies.push([two[0], two[1], two[0], two[1]]);
    const target = ["AB", "AA", "CC"][card];
    const paths = new Set();
    for (const a of copies)
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) {
          if ([a[i], a[j]].sort().join("") === target) paths.add(i >> 1 === j >> 1 ? 1 : 0);
        }
    assert.equal(q.check.answer, paths.size > 1 ? 1 : 0);
    assert.ok(q.result.startsWith(card === 2 ? "乙方" : "甲方"));
    for (const i of [0, 1]) assert.equal(q.proof.rows[i][1][1] === "是*", paths.has(i));
  });
});
