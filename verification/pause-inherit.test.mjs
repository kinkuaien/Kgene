import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inheritPauses } from "../app/pause-inherit.ts";
import { checkPoint } from "../app/guide.ts";

const worked = {};
for (const chapter of ["C01", "C02", "C03"]) {
  const lessons = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
  lessons.forEach((u, i) => {
    worked[chapter + "-U" + String(i + 1).padStart(2, "0")] = u.worked;
  });
}

test("每个原例只在前两步之间或第二步之后暂停一次，且仍有未读步骤", () => {
  assert.deepEqual(Object.keys(inheritPauses).sort(), Object.keys(worked).sort());
  const answers = new Set();
  for (const [id, { after, point: p }] of Object.entries(inheritPauses)) {
    assert.ok((after === 1 || after === 2) && after < worked[id].steps.length, id);
    assert.deepEqual(p.rows, []);
    assert.match(p.ask, /？$/);
    assert.ok(p.hint && p.why && p.hint !== p.why);
    assert.doesNotMatch([p.ask, p.hint, p.why, ...(p.options ?? [])].join(""), /[；;：:]/);
    assert.ok(!checkPoint(p, ""));
    if (p.kind === "choice") {
      answers.add(p.answer);
      assert.equal(new Set(p.options).size, 2);
      assert.ok(!checkPoint(p, String(1 - p.answer)));
    } else {
      const typed = p.answer.toFixed(p.digits);
      assert.ok(checkPoint(p, typed), id);
      assert.ok(!checkPoint(p, String(+typed + 10 ** -p.digits)), id);
      assert.ok(!checkPoint(p, String(+typed - 10 ** -p.digits)), id);
      if (p.unit === "%") assert.ok(!checkPoint(p, String(p.answer / 100)));
      if (+typed !== p.answer) assert.ok(p.why.includes("≈ " + typed), id);
    }
  }
  assert.deepEqual(answers, new Set([0, 1]));
});

function numeric(id, step, unit, derive, digits = 0) {
  const { after, point } = inheritPauses[id];
  test(id + " " + point.ask, () => {
    assert.equal(after, step);
    assert.equal(point.kind, "number");
    assert.equal(point.unit, unit);
    assert.equal(point.digits, digits);
    const { question, steps } = worked[id];
    const expected = derive(question, steps.slice(0, after));
    assert.ok(Math.abs(point.answer - expected) < 1e-12);
    assert.ok(checkPoint(point, expected.toFixed(digits)));
  });
}
function choice(id, step, valid) {
  const { after, point } = inheritPauses[id];
  test(id + " " + point.ask, () => {
    assert.equal(after, step);
    assert.equal(point.kind, "choice");
    const { question, steps } = worked[id];
    const matches = point.options.map((s) => valid(s, question, steps.slice(0, after)));
    assert.equal(matches.filter(Boolean).length, 1);
    assert.ok(checkPoint(point, String(matches.indexOf(true))));
  });
}
const pairs = (xs, ys) => xs.flatMap((x) => ys.map((y) => x + y));
const self = (g) => pairs([...g], [...g]);
const number = (text, pattern) => Number(text.match(pattern)[1]);

numeric("C01-U01", 1, "", (q, [s]) => {
  assert.match(q, /不考虑新突变/);
  assert.match(s, /分别来自/);
  const hypothetical = [..."AA"];
  return hypothetical.filter((v) => v === "a").length / hypothetical.length;
});
numeric("C01-U02", 1, "种", (q) => {
  const pink = q.match(/(Rr) 为粉花/)[1];
  return self(pink).filter((g) => new Set(g).size === 2).length;
});
numeric("C01-U03", 2, "次", (q) => {
  const observations = [...q.matchAll(/([Aa][Bb]) (\d+)/g)];
  const n = observations.reduce((s, m) => s + Number(m[2]), 0);
  const nonparent = pairs(["A", "a"], ["B", "b"]).filter((g) => !["AB", "ab"].includes(g));
  return (nonparent.length * n) / observations.length;
});
choice("C01-U04", 2, (edge, q) => {
  assert.match(q, /乙品系的 I 多/);
  const path = ["P", "I", "Z"];
  const [from, to] = edge.split(" → ");
  const i = path.indexOf(from);
  assert.equal(path[i + 1], to);
  return !path.slice(0, i + 1).includes("I");
});
numeric("C01-U05", 2, "份", (q) => {
  const genotypes = [...q.matchAll(/(\d+) 株 ([Aa]{2})/g)];
  return genotypes.reduce((n, [, qty, g]) => n + Number(qty) * [...g].filter((v) => v === "A").length, 0);
});

choice("C02-U01", 1, (rule, q) => {
  const [, a, b] = q.match(/甲为 (AA).*乙为 (aa)/);
  assert.match(q, /丙开紫花/);
  const required = rule.includes("两份") ? 2 : 1;
  return pairs([...a], [...b]).every((g) => [...g].filter((v) => v === "A").length < required);
});
numeric("C02-U02", 2, "粒", (q) => {
  const n = number(q, /(\d+) 粒平滑/) + number(q, /(\d+) 粒皱褶/);
  const [, a, b] = q.match(/理论比为 (\d+)∶(\d+)/);
  return (n * Number(b)) / (Number(a) + Number(b));
});
numeric(
  "C02-U03",
  2,
  "",
  (q) => {
    assert.match(q, /A 对 a 完全显性/);
    const offspring = self("Aa");
    return offspring.filter((g) => g.includes("A")).length / offspring.length;
  },
  2,
);
numeric(
  "C02-U04",
  2,
  "%",
  (q) => {
    assert.match(q, /YYRR 与 yyrr/);
    const gametes = pairs(["Y", "y"], ["R", "r"]);
    const offspring = pairs(gametes, gametes);
    return (100 * offspring.filter((g) => g.includes("Y") && g.includes("R")).length) / offspring.length;
  },
  2,
);
numeric("C02-U05", 2, "倍", (q, [s]) => {
  assert.match(q, /hhRRll/);
  assert.match(s, /HhRrLl/);
  const offspring = pairs(pairs(self("Hh"), self("Rr")), self("Ll")).filter(
    (g) => g.startsWith("hh") && g.endsWith("ll"),
  );
  return offspring.filter((g) => g.includes("R")).length / offspring.filter((g) => g.includes("RR")).length;
});
numeric(
  "C02-U06",
  2,
  "无量纲",
  (q, [, s]) => {
    const observed = q
      .match(/观察到 ([\d、]+) 株/)[1]
      .split("、")
      .map(Number);
    const total = observed.reduce((a, b) => a + b);
    const weights = q
      .match(/给出的 ([\d∶]+)/)[1]
      .split("∶")
      .map(Number);
    const expected = (total * weights.at(-1)) / weights.reduce((a, b) => a + b);
    assert.ok(s.includes(String(expected)));
    const ratio = observed.at(-1) / expected;
    return expected * (ratio - 1) ** 2;
  },
  3,
);
numeric("C02-U07", 2, "种", (q, [s]) => {
  assert.match(q, /两个妹妹和一个弟弟均未表现/);
  assert.match(s, /二人都为 Aa/);
  const each = self("Aa");
  return pairs(each, each).filter((g) => g.slice(0, 2) !== "aa" && g.slice(2) !== "aa").length;
});
numeric(
  "C02-U08",
  2,
  "%",
  (q, [s]) => {
    assert.match(q, /白花缢缩荚 aabbcc/);
    assert.match(s, /AaBbCc/);
    const all = pairs(pairs(self("Aa"), self("Bb")), self("Cc"));
    return (100 * all.filter((g) => g.endsWith("bbcc")).length) / all.length;
  },
  2,
);

numeric("C03-U01", 2, "株", (q) => {
  const n = number(q, /记录 (\d+) 株/),
    pink = number(q, /粉 (\d+)/);
  const all = self("RW");
  return pink - (n * all.filter((g) => g[0] !== g[1]).length) / all.length;
});
numeric("C03-U02", 2, "份", (q) => {
  assert.match(q, /A 型 D 阳性和 B 型 D 阳性.*O 型 D 阴性/);
  const positive = ["DD", "Dd"];
  const possible = pairs(positive, positive).filter((g) =>
    pairs([...g.slice(0, 2)], [...g.slice(2)]).includes("dd"),
  );
  assert.equal(possible.length, 1);
  return [...possible[0]].filter((c) => c === "d").length;
});
numeric("C03-U03", 2, "株", (q, [s]) => {
  assert.match(s, /F₁ 是 AaBb/);
  const n = number(q, /(\d+) 株 F₂/);
  const all = pairs(self("Aa"), self("Bb"));
  return (n * all.filter((g) => g.endsWith("bb") && g[0] !== g[1]).length) / all.length;
});
choice("C03-U04", 2, (option, q, [s]) => {
  assert.match(q, /甲与丁.*紫花/);
  assert.match(s, /甲与丙.*乙与丁/);
  const missing = { 甲: "A", 丁: "B" };
  const received = [...option.matchAll(/([甲丁])给 ([AB])/g)];
  assert.equal(received.length, 2);
  return (
    received.every(([, source, g]) => missing[source] !== g) && new Set(received.map((m) => m[2])).size === 2
  );
});
numeric("C03-U05", 2, "只", (q) => {
  const total = number(q, /(\d+) 只已确认/);
  return total - number(q, /(\d+) 只无斑/) - number(q, /(\d+) 只仅有小斑/);
});
numeric("C03-U06", 2, "倍", (q, [, s]) => {
  assert.match(q, /AaBb 自交/);
  assert.match(s, /AAbb.*AaBb/);
  const gametes = pairs(["A", "a"], ["B", "b"]);
  const all = pairs(gametes, gametes);
  return all.filter((g) => g[0] !== g[2] && g[1] !== g[3]).length / all.filter((g) => g === "AbAb").length;
});
