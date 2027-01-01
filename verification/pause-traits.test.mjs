import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { traitsPauses } from "../app/pause-traits.ts";
import { traitsFrames } from "../app/frames-traits.ts";
import { traitsBridges } from "../app/bridge-traits.ts";
import { checkPoint } from "../app/guide.ts";

const worked = {};
for (const chapter of ["C14", "C15"]) {
  const lessons = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
  lessons.forEach(({ worked: example }, i) => {
    worked[chapter + "-U" + String(i + 1).padStart(2, "0")] = example;
  });
}
const numbers = (text) => (text.replaceAll("−", "-").match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

test("每个原例只有一个中途停点，前一步和下一步都能对上题图", () => {
  assert.deepEqual(Object.keys(traitsPauses).sort(), Object.keys(worked).sort());
  const positions = new Set();
  for (const [id, { after, point: p }] of Object.entries(traitsPauses)) {
    const { question, steps, answer } = worked[id];
    assert.ok((after === 1 || after === 2) && after < steps.length, id);
    assert.ok(traitsFrames[id][after] && traitsFrames[id][after + 1], id);
    assert.notEqual(p.ask, question);
    assert.notEqual(p.ask, traitsBridges[id].ask);
    assert.notEqual(p.why, answer);
    assert.ok(p.hint && p.why && p.hint !== p.why, id);
    assert.match(p.ask, /？/);
    assert.doesNotMatch(JSON.stringify(p), /NaN|Infinity|undefined|[：；;]/);
    if (p.kind === "choice") {
      assert.equal(new Set(p.options).size, 2);
      assert.ok([0, 1].includes(p.answer));
      positions.add(p.answer);
      assert.ok(checkPoint(p, String(p.answer)));
      assert.ok(!checkPoint(p, String(1 - p.answer)));
    } else {
      const visible = [
        question,
        ...steps.slice(0, after),
        JSON.stringify(traitsFrames[id].slice(0, after + 1)),
      ].join(" ");
      assert.ok(!numbers(visible).includes(p.answer), id + " 中间量已经给出");
      assert.ok(!numbers(p.hint).includes(p.answer), id + " 提示泄漏数值");
      if (p.unit === "%") assert.match(p.ask, /百分号前/);
    }
  }
  assert.deepEqual(positions, new Set([0, 1]));
});

// Each calculation receives just the original givens and the already visible steps.
function calculation(id, after, unit, solve) {
  test(id + " 从题设及已读步骤复算中间量", () => {
    const pause = traitsPauses[id],
      p = pause.point;
    assert.equal(pause.after, after);
    assert.equal(p.kind, "number");
    const { question, steps } = worked[id];
    const expected = solve(numbers(question), question, steps.slice(0, after));
    assert.equal(p.answer, expected);
    assert.equal(p.unit, unit);
    const digits = String(expected).split(".")[1]?.length ?? 0;
    assert.equal(p.digits, digits);
    assert.ok(checkPoint(p, String(expected)));
    assert.ok(!checkPoint(p, String(expected + 10 ** -digits)));
    assert.ok(!checkPoint(p, ""));
  });
}

calculation("C14-U01", 2, "种", ([increment, base, , height], question) => {
  const slots = question.match(/F₁ 为 ([A-Za-z]+)/)[1].length;
  const copies = (height - base) / increment;
  // Enumerate binary transmissions instead of using the combination formula in the hint.
  return Array.from({ length: 2 ** slots }, (_, i) => i.toString(2)).filter(
    (s) => s.replaceAll("0", "").length === copies,
  ).length;
});

calculation("C14-U02", 1, "", (_, question) => {
  assert.match(question, /独立分离/);
  assert.match(traitsPauses["C14-U02"].point.ask, /三个独立位点/);
  // A fully heavy genotype requires the one heavy gamete out of eight from each side.
  const gametes = 2 ** 3;
  return gametes * gametes;
});

calculation("C14-U03", 1, "英寸", ([mean, selected, h]) => (selected - mean) * h);
calculation("C14-U04", 1, "个标准差", (given) => {
  const [population, , relative] = given.slice(-3);
  // With the threshold at zero, both means are negative coordinates.
  return (-Math.round(1000 * relative) + Math.round(1000 * population)) / 1000;
});
calculation("C14-U05", 1, "", ([, , pairs, both]) => 1 - both / pairs);

test("C14-U06 带丙足以增重的反例必须有丙且不增重", () => {
  const id = "C14-U06",
    { after, point: p } = traitsPauses[id];
  assert.equal(after, 2);
  assert.equal(p.kind, "choice");
  const records = traitsFrames[id][0].rows.map(([label, row]) => ({
    segments: row.filter((s) => s !== "·").join(""),
    gain: numbers(label)[0],
  }));
  assert.deepEqual(
    records.map((r) => r.gain),
    numbers(worked[id].question),
  );
  const refutes = p.options.map((option) => {
    const record = records.find((r) => option.includes(r.segments));
    assert.ok(record);
    return record.segments.includes("丙") && record.gain === 0;
  });
  assert.equal(refutes.filter(Boolean).length, 1);
  assert.ok(refutes[p.answer]);
});

calculation("C14-U07", 2, "", ([cases, controls, carriers, others]) => {
  const expected = (cases * (carriers + others)) / (cases + controls);
  return (carriers - expected) ** 2 / expected;
});
calculation("C14-U08", 2, "人", ([size, high]) => size - high);

test("C15-U01 由互交题图的供精方核基因型找到对应亲本的线粒体标记", () => {
  const id = "C15-U01",
    { after, point: p } = traitsPauses[id];
  assert.equal(after, 1);
  assert.equal(p.kind, "choice");
  const [, first, markerA, second, markerB] = worked[id].question.match(
    /核基因型为 (\w+)、线粒体标记为(.)，乙系为 (\w+)、标记为(.)/,
  );
  const byParent = new Map([
    [first, markerA],
    [second, markerB],
  ]);
  const rows = traitsFrames[id][after].rows;
  const predicted = rows.map(([, cells]) => byParent.get(cells[1]));
  const observed = rows.map(([, cells]) => byParent.get(cells[0]));
  assert.notDeepEqual(predicted, observed);
  const markers = (option) => Array.from(option).filter((letter) => letter === markerA || letter === markerB);
  assert.deepEqual(markers(p.options[p.answer]), predicted);
  assert.deepEqual(markers(p.options[1 - p.answer]), observed);
});

calculation("C15-U02", 1, "%", ([green, mixed, white]) => 100 - (white * 100) / (green + mixed + white));
calculation("C15-U03", 1, "%", ([, , , forward, reverse], question) => {
  assert.match(question, /后代全慢，反向时 .*全正常/);
  return (100 * forward) / (forward + reverse);
});
calculation("C15-U04", 1, "份", ([plastids, nucleoids, copies], question) => {
  assert.match(question, /每份含某标记一份/);
  return plastids * nucleoids * copies;
});
calculation("C15-U05", 1, "株", ([rrDominant, het, rrSterile, rrNormal], question) => {
  assert.match(question, /只在 S 背景且植株核基因型为 rr 时雄性不育/);
  const sample = rrDominant + het + rrSterile + rrNormal;
  return sample - rrSterile;
});
calculation("C15-U06", 1, "个百分点", ([, , n, count, , limit]) => (100 * count) / n - limit);
calculation("C15-U07", 1, "%", (_, question, [step]) => {
  assert.match(question, /F₁ 自交/);
  const alleles = Array.from(step.match(/F₁ 全为 ([Dd]{2})/)[1]);
  const paths = alleles.flatMap((a) => alleles.map((b) => a !== b));
  return (paths.filter(Boolean).length * 100) / paths.length;
});
calculation(
  "C15-U08",
  1,
  "相对单位",
  ([templates, , , posterior]) => templates - (templates * posterior) / 100,
);
