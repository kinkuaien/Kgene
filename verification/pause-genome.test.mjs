import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { genomePauses } from "../app/pause-genome.ts";
import { checkPoint, displayPoint } from "../app/guide.ts";

const worked = new Map();
for (const chapter of ["C11", "C12", "C13"]) {
  const course = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
  course.forEach((unit, i) => worked.set(chapter + "-U" + String(i + 1).padStart(2, "0"), unit.worked));
}
const checked = new Set();
const numbers = (s) =>
  s
    .replace(/(\d) (?=\d{3}\b)/g, "$1")
    .match(/\d+(?:\.\d+)?/g)
    ?.map(Number) ?? [];

function check(id, after, verify) {
  checked.add(id);
  test(id + " " + genomePauses[id].point.ask, () => {
    const { question, steps } = worked.get(id);
    const { point: p, after: n } = genomePauses[id];
    assert.equal(n, after);
    assert.ok(n >= 1 && n <= 2 && n < steps.length);
    assert.match(p.ask, /？/);
    assert.ok(p.hint.trim() && p.why.trim() && p.why !== p.hint);
    assert.doesNotMatch([p.ask, p.hint, p.why].join(""), /[：；]|NaN|undefined|Infinity/);
    assert.deepEqual(p.rows, []);
    assert.equal(checkPoint(p, ""), false);
    verify(p, question, numbers(question), steps.slice(0, n));
  });
}

function numeric(p, answer, unit, digits = 0) {
  assert.equal(p.kind, "number");
  assert.equal(p.unit, unit);
  assert.equal(p.digits, digits);
  assert.equal(p.answer, answer);
  const shown = answer.toFixed(digits);
  assert.ok(displayPoint(p).includes(shown));
  assert.ok(checkPoint(p, shown));
  for (const sign of [-1, 1]) {
    const neighbor = (Number(shown) + sign * 10 ** -digits).toFixed(digits);
    assert.equal(checkPoint(p, neighbor), false, neighbor);
  }
  if (digits > 0) assert.notEqual(answer, Number(answer.toFixed(digits - 1)));
  if (unit === "%") {
    assert.match(p.ask, /百分号前/);
    assert.equal(checkPoint(p, String(answer / 100)), false);
  }
}
function choice(p, valid) {
  assert.equal(p.kind, "choice");
  assert.equal(new Set(p.options).size, 2);
  const truth = p.options.map(valid);
  assert.equal(truth.filter(Boolean).length, 1);
  assert.equal(p.answer, truth.indexOf(true));
  truth.forEach((right, i) => assert.equal(checkPoint(p, String(i)), right));
}

check("C11-U01", 1, (p, q) => {
  const copies = q.match(/I⁺O[ᶜ⁺]Z[⁺⁻]Y[⁺⁻]/gu);
  assert.equal(copies.length, 2);
  // The diffusible repressor can occupy the normal site on either copy.
  choice(p, (option) => {
    const copy = copies[option.includes("同一份") ? 0 : 1];
    const site = option.match(/O[ᶜ⁺]/u)[0];
    assert.ok(copy.includes(site));
    return copy.includes("O⁺");
  });
});

check("C11-U02", 2, (p, q, [starts, earlyA, earlyB], steps) => {
  assert.ok(steps[1].includes(starts - earlyA + " 次到达"));
  numeric(p, starts - earlyB, "次");
  assert.equal(checkPoint(p, String(earlyB)), false);
});

check("C11-U03", 2, (p, q, [a, b, , , completedA, completedB]) => {
  const scale = b / a;
  numeric(p, completedA * scale, "个");
  assert.notEqual(p.answer, completedB);
});

check("C11-U04", 1, (p, q, [nascent, templates, , proteins]) => {
  numeric(p, proteins / templates, "个/份");
  assert.equal(checkPoint(p, String(proteins / nascent)), false);
});

check("C11-U05", 1, (p, q, [high, low, n1, h1, n2, h2]) => {
  const total = (n, h) => h * high + (n - h) * low;
  numeric(p, total(n2, h2) - total(n1, h1), "单位");
});

check("C11-U06", 1, (p, q, [sites]) => {
  assert.match(q, /一轮半保留复制/);
  const daughters = [
    ["旧甲", "新乙"],
    ["新甲", "旧乙"],
  ];
  numeric(p, daughters.flat().length * sites, "个");
});

check("C11-U07", 1, (p, q, [cores, link, coreWidth]) => {
  const startToEnd = coreWidth + (cores - 1) * (coreWidth + link);
  numeric(p, startToEnd - cores * coreWidth, "bp");
});

check("C11-U08", 2, (p, q, [rings, sites, targets, per]) => {
  numeric(p, targets - Math.min(rings * sites * per, targets), "个");
});

check("C11-U09", 2, (p, q, [n]) => {
  const crosses = [...q.matchAll(/(MEA\/(?:MEA|mea)) × (MEA\/(?:MEA|mea))/g)];
  assert.equal(crosses.length, 2);
  const fathers = crosses.flatMap((m) => m[2].split("/"));
  const paternal = (fathers.filter((a) => a === "mea").length * n) / 2;
  numeric(p, (paternal / (n * crosses.length)) * 100, "%");
});

check("C12-U01", 2, (p, q, [a, b, shareA, shareB]) => {
  const other = (n, s) => (n * (100 - s)) / 100;
  numeric(p, other(b, shareB) - other(a, shareA), "Mb");
});

check("C12-U02", 1, (p, q, values, [structure]) => {
  const members = structure.match(/([甲乙丙丁])、([甲乙丙丁])都有/).slice(1);
  const descriptions = q.split(/[，。]/);
  choice(p, (option) => {
    const entry = descriptions.find((s) => s.startsWith(option) && s.length > 1);
    assert.ok(entry && /借用|依赖/.test(entry));
    return members.includes(option);
  });
});

check("C12-U03", 2, (p, q) => {
  const joined = q.match(/暂时相连的分子含([一二两三])份/)[1];
  const perSide = q.match(/分开后两边各([一二两三])份/)[1];
  const counts = { 一: 1, 二: 2, 两: 2, 三: 3 };
  numeric(p, counts[perSide] * 2 - counts[joined], "份");
  assert.equal(checkPoint(p, "1"), false);
});

check("C12-U04", 1, (p, q, [one, many, size]) => {
  assert.equal(one, many * size);
  let rounds = 0;
  for (let cells = 1; cells < size; cells *= 2) rounds++;
  numeric(p, rounds, "轮");
});

check("C12-U05", 1, (p, q, [a, r1, b, r2, c]) => {
  assert.equal(r1, r2);
  const kept = a + r1 + c;
  numeric(p, a + r1 + b + r2 + c - kept, "kb");
});

check("C13-U01", 1, (p, q, [a, b, c, d, e, f]) => {
  const retained = b - a + 1 + d - c + 1 + f - e + 1;
  numeric(p, f - a + 1 - retained, "bp");
});

check("C13-U02", 2, (p, q) => {
  assert.match(q, /先复制.*此后物种分/);
  choice(p, (option) => {
    const [a, b] = option.match(/[甲乙][αβ]/gu);
    return a[0] !== b[0] && a[1] !== b[1];
  });
});

check("C13-U03", 2, (p, q) => {
  assert.match(q, /五个可变片段.*第二个启动子下第一个可变片段必须保留/);
  const valid = Array.from({ length: 32 }, (_, i) => i.toString(2).padStart(5, "0")).filter((s) =>
    s.startsWith("1"),
  );
  numeric(p, valid.length, "种");
});

check("C13-U04", 2, (p, q, [fixed, step, short, long]) => {
  const changedShort = fixed + (short - fixed) / 2;
  const changedLong = changedShort + (long - short);
  numeric(p, (changedLong - fixed) / step, "次");
  assert.notEqual(changedLong, long);
});

check("C13-U05", 1, (p, q, [a, b, c, d, e, f, gene]) => {
  const left = Math.max(a, c, e);
  const right = Math.min(b, d, f);
  assert.ok(gene < left && left < right);
  numeric(p, Math.min(Math.abs(gene - left), Math.abs(gene - right)), "Mb", 1);
});

check("C13-U06", 1, (p, q, [near, baseline, far, other]) => {
  numeric(p, (near * other) / baseline, "信号单位", 1);
  assert.ok(p.answer < far);
});

check("C13-U07", 2, (p, q, [a, b]) => {
  assert.match(q, /甲仅父源.*乙仅母源.*无代偿/);
  const normal = a + b;
  numeric(p, normal - b - (normal - a), "单位");
});

check("C13-U08", 1, (p, q) => {
  assert.match(q, /每个位置独立地以相等概率/);
  const inactive = [0, 1].flatMap((a) => [0, 1].map((b) => a + b)).filter((regular) => regular !== 2);
  numeric(p, inactive.filter((n) => n === 1).length / inactive.length, "", 2);
  assert.equal(checkPoint(p, "2/3"), true);
  assert.equal(checkPoint(p, "0.5"), false);
  assert.match(p.why, /2\/3 ≈ 0\.67/);
});

test("每个原例只有一个停点，数值与辨析都经过独立验证", () => {
  assert.deepEqual(checked, new Set(worked.keys()));
  assert.deepEqual(checked, new Set(Object.keys(genomePauses)));
  const positions = Object.values(genomePauses)
    .filter((s) => s.point.kind === "choice")
    .map((s) => s.point.answer);
  assert.deepEqual(new Set(positions), new Set([0, 1]));
});
