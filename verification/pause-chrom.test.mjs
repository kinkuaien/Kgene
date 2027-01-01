import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromPauses } from "../app/pause-chrom.ts";

const examples = new Map();
for (const chapter of ["C04", "C05", "C06"]) {
  const lessons = JSON.parse(readFileSync(new URL("../course/" + chapter + ".json", import.meta.url), "utf8"));
  lessons.forEach(({ worked }, i) => examples.set(chapter + "-U" + String(i + 1).padStart(2, "0"), worked));
}

test("三章的每个原例恰有一次中途自查，位置在结束前", () => {
  assert.deepEqual(Object.keys(chromPauses).sort(), [...examples.keys()].sort());
  const positions = new Set();
  for (const [id, { after, point: p }] of Object.entries(chromPauses)) {
    const { question, steps } = examples.get(id);
    assert.ok((after === 1 || after === 2) && after < steps.length, id);
    assert.match(p.ask, /？/);
    assert.ok(p.hint && p.why && p.hint !== p.why);
    assert.doesNotMatch([p.ask, p.hint, p.why].join(""), /NaN|undefined|Infinity|[：:；;]/);
    assert.ok(![question, ...steps.slice(0, after)].some((s) => s.includes(p.ask)));
    if (p.kind === "choice") {
      assert.equal(new Set(p.options).size, 2);
      positions.add(p.answer);
    } else {
      assert.ok(Number.isFinite(p.answer));
      if (p.unit === "%") assert.ok(p.answer >= 0 && p.answer <= 100 && p.ask.includes("百分之"));
    }
  }
  assert.deepEqual([...positions].sort(), [0, 1]);
});

function verify(id, after, check) {
  test(id + " " + chromPauses[id].point.ask, () => {
    const pause = chromPauses[id],
      worked = examples.get(id);
    assert.equal(pause.after, after);
    check(pause.point, worked.question, worked.steps.slice(0, after));
  });
}
function quantity(p, value, unit, digits = 0) {
  assert.equal(p.kind, "number");
  assert.equal(p.unit, unit);
  assert.equal(p.digits, digits);
  assert.ok(Math.abs(p.answer - value) < 1e-10);
}
function prediction(p, plausible) {
  assert.equal(p.kind, "choice");
  const matches = p.options.map(plausible);
  assert.equal(matches.filter(Boolean).length, 1);
  assert.equal(matches.indexOf(true), p.answer);
}
const total = (values) => values.reduce((a, b) => a + b, 0);

// Reclassify each original count directly from the two-marker comparisons.
// The first listed parental X or chromosome defines one origin in all three examples.
function recombinations(question, order) {
  const rows = [...question.matchAll(/([+a-z³]+) ([+a-z³]+) ([+a-z³]+) 有 (\d+)/g)];
  assert.equal(rows.length, 8);
  const counts = (i, j) =>
    total(
      rows.map((row) => {
        const a = order[i] + 1,
          b = order[j] + 1;
        return (row[a] === rows[0][a]) !== (row[b] === rows[0][b]) ? +row[4] : 0;
      }),
    );
  return { left: counts(0, 1), right: counts(1, 2), outer: counts(0, 2), n: total(rows.map((r) => +r[4])) };
}

verify("C04-U01", 1, (p, q, steps) => {
  assert.match(steps[0], /TtVvIi/);
  const n = +q.match(/(\d+) 株/)[1];
  let hits = 0;
  // The low two bits record V and I. No restriction on T.
  for (let egg = 0; egg < 8; egg++)
    for (let pollen = 0; pollen < 8; pollen++) if (((egg | pollen) & 3) === 0) hits++;
  quantity(p, (n * hits) / 64, "株");
});
verify("C04-U02", 2, (p, _, steps) => {
  const [, chr, dna] = steps[1].match(/分到 (\d+) 条.*?有 (\d+) 个核 DNA/).map(Number);
  assert.equal(dna, 2 * chr);
  const before = { DNA: dna, 染色体: chr },
    after = { DNA: dna, 染色体: dna };
  prediction(p, (s) => Object.keys(before).some((k) => s.includes(k) && after[k] === before[k] * 2));
});
verify("C04-U03", 1, (p, q, steps) => {
  assert.match(q, /女儿 XʷXʷY/);
  assert.match(steps[0], /父方得到 X⁺/);
  const union = p.ask
    .match(/(XʷY) 卵.*?(X⁺) 精子/)
    .slice(1)
    .join("");
  const female = union.match(/X/g).length === 2,
    red = union.includes("X⁺");
  prediction(p, (s) => (female && s.includes("雄")) || (!red && s.includes("红")));
});
verify("C04-U04", 2, (p, q) => {
  const autosomes = +q.match(/(\d+) 条常染色体/)[1];
  quantity(p, autosomes + "XX".length, "条");
});
verify("C04-U05", 1, (p, q, steps) => {
  assert.match(q, /X⁺Y/);
  const eggs = steps[0].match(/X⁺Xʰ/)[0].match(/X[⁺ʰ]/g);
  const daughters = eggs.map((egg) => egg + "X⁺");
  quantity(p, (100 * daughters.filter((s) => s === "XʰXʰ").length) / daughters.length, "%");
});
verify("C04-U06", 1, (p, q) => {
  const copies = [...q.split("另有")[0].matchAll(/\d+,([XY]+)/g)].map((m) => m[1].match(/X/g).length);
  assert.equal(copies.length, 3);
  quantity(p, 100 * (1 - copies.length / total(copies)), "%");
});

verify("C05-U01", 2, (p, q) => {
  const rows = q
    .match(/依次为 ([\d、]+) 株/)[1]
    .split("、")
    .map(Number);
  assert.ok(Math.abs((p.answer / 100) ** 2 * total(rows) - rows[3]) < 1e-10);
  assert.ok(p.answer > 0 && p.answer < 50);
  assert.equal(p.answer.toFixed(2), "46.01");
  assert.equal(p.digits, 2);
  assert.equal(p.unit, "%");
  assert.match(p.why, /≈/);
});
verify("C05-U02", 2, (p, q) => {
  const markers = q
    .match(/乙依次为([^。]+)/)[1]
    .split("、")
    .slice(1, 3);
  assert.match(p.ask, /两个基因的右侧/);
  prediction(p, (s) => s.split(/\s+/).every((v, i) => v === markers[i]));
});
verify("C05-U03", 1, (p, q, steps) => {
  assert.match(steps[0], /Ab\/aB/);
  const counts = q
    .match(/分别为 ([\d、]+) 个/)[1]
    .split("、")
    .map(Number);
  const recombinants = total(counts) - counts[1] - counts[2];
  quantity(p, recombinants - 2 * counts[0], "个");
});
verify("C05-U04", 2, (p, q, steps) => {
  assert.match(steps[1], /ec—cv—ct/);
  const { left, n } = recombinations(q, [0, 2, 1]);
  assert.equal(n, 5318);
  quantity(p, left, "个");
});
verify("C05-U05", 2, (p, q, steps) => {
  assert.match(steps[0], /w—sn³—m/);
  const { left, right, n } = recombinations(q, [1, 0, 2]);
  quantity(p, (left / n) * (right / n) * n, "个", 1);
});
verify("C05-U06", 1, (p, q) => {
  const [[a, b], [c, d]] = [...q.matchAll(/缺失 (\d+) 至 (\d+)/g)].map((m) => m.slice(1).map(Number));
  const [, e, f] = q.match(/(\d+) 至 (\d+) 带重复/).map(Number);
  const common = [];
  for (let i = e; i <= f; i++) if (i >= a && i <= b && i >= c && i <= d) common.push(i);
  quantity(p, common.length, "个带");
});
verify("C05-U07", 2, (p, q, steps) => {
  assert.match(steps[1], /v—b—y/);
  const { left, right, outer } = recombinations(q, [1, 0, 2]);
  quantity(p, left + right - outer, "次");
});

verify("C06-U01", 1, (p, q) => {
  assert.match(q, /5p15 只在甲/);
  const original = q.match(/甲依次为 ([\d、]+)/)[1].split("、");
  const hypothetical = original.filter((x) => x !== "14");
  quantity(p, [original, hypothetical].filter((row) => row.includes("15")).length, "处");
});
verify("C06-U02", 2, (p, q) => {
  assert.match(q, /原来各含两份/);
  assert.match(q, /没有额外的复制或丢失/);
  quantity(p, 4 * "RR".length, "份");
});
verify("C06-U03", 1, (p, q) => {
  const locus = Number(p.ask.match(/第 (\d+) 带/)[1]);
  const deletions = [...q.matchAll(/缺失 (\d+) 至 (\d+)/g)];
  assert.equal(deletions.length, 3);
  quantity(p, deletions.filter((m) => +m[1] <= locus && locus <= +m[2]).length, "种");
});
verify("C06-U04", 1, (p, q) => {
  assert.match(q, /女儿均存活/);
  const zygotes = ["ClB", "Xᵀ"].flatMap((egg) => ["X⁺", "Y"].map((sperm) => [egg, sperm]));
  const daughters = zygotes.filter(([, s]) => s !== "Y");
  quantity(p, (100 * daughters.filter(([m]) => m === "ClB").length) / daughters.length, "%");
});
verify("C06-U05", 1, (p, q) => {
  const pair = q
    .match(/含 ([A-D]{2}) 和 ([A-D]{2}) 的配子/)
    .slice(1)
    .join("");
  quantity(p, [..."ABCD"].filter((letter) => [...pair].filter((v) => v === letter).length !== 1).length, "种");
});
verify("C06-U06", 1, (p, q) => {
  const [, genome, n] = q.match(/为 ([ABD]+)，体细胞 (\d+) 条/);
  const included = genome.replaceAll("D", "").length;
  quantity(p, (n * included) / genome.length / 2, "个");
});
verify("C06-U07", 2, (p, q) => {
  assert.match(q, /T，携带一份 14q 和一份 21q/);
  let possible = 0;
  for (let mask = 1; mask < 7; mask++) {
    const gamete = ["T", "14", "21"].filter((_, i) => mask & (1 << i));
    if (gamete.includes("T") !== gamete.includes("21")) possible++;
  }
  quantity(p, possible, "种");
});
