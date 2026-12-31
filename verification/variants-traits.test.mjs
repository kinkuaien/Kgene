import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { grade } from "../app/grading.ts";
import { traits } from "../app/variants-traits.ts";
import { seeded } from "../labs/math.ts";

// 从题面提取条件。下列参考解不读图示、解析或答案，也不复用生成函数的数学工具。
const checks = {
  "C14-U01/q0": [
    "级",
    0,
    "parts",
    "个",
    ([a, b]) => {
      let levels = new Set([0]);
      for (let j = 0; j < a + b; j++) levels = new Set([...levels].flatMap((v) => [v, v + 1, v + 2]));
      return levels.size;
    },
  ],
  "C14-U01/q2": [
    "%",
    2,
    "pairs",
    ["个", "份"],
    ([n, k]) => {
      // 逐位点合并零、一、两份的概率。
      let p = [1];
      for (let j = 0; j < n; j++) {
        const next = Array(p.length + 2).fill(0);
        p.forEach((v, i) => {
          next[i] += v / 4;
          next[i + 1] += v / 2;
          next[i + 2] += v / 4;
        });
        p = next;
      }
      assert.ok(k >= 1 && k <= 2 * n);
      return 100 * p[k];
    },
  ],
  "C14-U02/q0": [
    "平方克",
    2,
    "bars",
    "克",
    (values) => {
      const n = values.length;
      assert.equal(n, 4);
      const total = values.reduce((a, b) => a + b, 0);
      return (values.reduce((s, x) => s + x * x, 0) - total ** 2 / n) / (n - 1);
    },
  ],
  "C14-U02/q1": ["毫米", 2, "pairs", ["棵", "毫米"], ([n, s]) => Math.sqrt((s * s) / n)],
  "C14-U03/q0": ["%", 2, "parts", "平方毫米", ([a, d, i, e, x]) => 100 - (100 * (e + x)) / (a + d + i + e + x)],
  "C14-U03/q2": [
    "%",
    2,
    "bars",
    "厘米",
    ([base, parent, child]) => {
      assert.ok((parent - base) * (child - base) > 0);
      return 100 - (100 * (parent - child)) / (parent - base);
    },
  ],
  "C14-U04/q0": [
    "%",
    2,
    "pairs",
    ["个标准差", "个标准差", "个标准差", ""],
    ([z, r, mean, kin]) => {
      // 标准正态表的截尾均值，按题面精度核对。
      assert.equal(mean, { 1.5: 1.94, 2: 2.37, 2.5: 2.82 }[z]);
      assert.ok([0.25, 0.5].includes(kin));
      return ((z - r) * 100) / (kin * mean);
    },
  ],
  "C14-U04/q2": ["个标准差", 2, "bars", "个标准差", ([x, y]) => 10 - y - (10 - x)],
  "C14-U05/q0": [
    "%",
    2,
    "pairs",
    ["个", "个", "%"],
    ([n, k, h]) => {
      assert.equal(h, 75);
      return Math.sqrt((10000 * k) / n);
    },
  ],
  "C14-U05/q2": ["%", 2, "bars", "对", ([n, m, d]) => 100 * (1 - (n - m) / (n - d))],
  "C14-U06/q1": ["毫米", 2, "bars", "毫米", ([mmUpper, , mmLower]) => mmUpper - (mmUpper + mmLower) / 2],
  "C14-U07/q0": ["株", 2, "bars", "株", ([n, row, col]) => col - ((n - row) * col) / n],
  "C14-U07/q1": [
    "纵轴单位",
    2,
    "pairs",
    ["", ""],
    ([c, exponent]) => {
      assert.ok(c > 1 && c < 10 && exponent < 0);
      return -Math.log(c * 10 ** exponent) / Math.LN10;
    },
  ],
  "C14-U08/q1": ["个百分点", 2, "bars", "株", ([n, x, y]) => (100 * x) / n - (100 * y) / n],
  "C15-U01/q1": ["人", 0, "parts", "人", ([a, b, c]) => [a, b, c].reduce((n, v, i) => n + (i < 2 ? v : 0), 0)],
  "C15-U02/q2": [
    "%",
    2,
    "parts",
    "张",
    ([a, b]) => {
      // 按有序取卡，扣除同色两种途径。
      const n = a + b;
      return 100 * (1 - (a / n) * ((a - 1) / (n - 1)) - (b / n) * ((b - 1) / (n - 1)));
    },
  ],
  "C15-U03/q0": ["格", 0, "parts", "组", ([x, y]) => (4 * x + 4 * y) / 2],
  "C15-U04/q1": ["倍", 2, "pairs", ["千碱基对", "碱基对"], ([a, b]) => a / (b / 1000)],
  "C15-U05/q0": ["种", 0, "parts", "种", ([p, t, r]) => p + t + r - p],
  "C15-U05/q2": [
    "株",
    0,
    "parts",
    "株",
    ([s, n]) => {
      assert.equal(s % 4, 0);
      return s + n - n - (3 * s) / 4;
    },
  ],
  "C15-U06/q0": ["%", 2, "parts", "份", ([a, b, c]) => 100 - (100 * c) / (a + b + c)],
  "C15-U06/q2": [
    "份",
    0,
    "pairs",
    ["份", "%"],
    ([n, p]) => {
      for (let i = 0; i <= n; i++) if (i * 100 > n * p) return i;
      assert.fail("不存在可达阈值");
    },
  ],
  "C15-U07/q0": [
    "%",
    2,
    "parts",
    "只",
    ([a, b]) => {
      // 对两窝分别列出母方传递的两种等可能选择，旋向只由母方决定。
      let matches = 0;
      for (const [mother, size] of [
        ["Dd", a],
        ["dd", b],
      ]) {
        for (const allele of mother) if (mother.includes("D") && allele + "d" === "dd") matches += size / 2;
      }
      return (matches * 100) / (a + b);
    },
  ],
  "C15-U07/q2": ["%", 2, "parts", "只", ([a, b, c, d]) => 100 - (100 * (a + b)) / (a + b + c + d)],
  "C15-U08/q1": ["%", 2, "bars", "份", ([all, lost, z]) => 100 / (1 + (all - lost) / z)],
};

test("两章每道数值题都使用 questions 原下标，且没有多余的键", () => {
  const keys = [];
  for (const chapter of ["C14", "C15"]) {
    const units = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
    units.forEach((u, i) =>
      u.questions.forEach((q, j) => {
        if (q.kind === "number") keys.push(`${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      }),
    );
  }
  assert.equal(keys.length, 25);
  assert.deepEqual(Object.keys(traits).sort(), keys.sort());
  assert.deepEqual(Object.keys(checks).sort(), keys);
  assert.equal(new Set(Object.values(traits).map((x) => x.title)).size, keys.length);
});

function verify(key, drill) {
  const { prompt, unit, answer, steps, hint, figure, tolerance } = drill;
  const [expectedUnit, digits, kind, scale, solve] = checks[key];
  const inputs = prompt
    .replace("10^", "")
    .match(/−?\d+(?:\.\d+)?/g)
    .map((s) => Number(s.replace("−", "-")));
  assert.equal(unit, expectedUnit);
  assert.equal(figure.kind, kind);
  assert.ok(figure.items.length >= 2 && figure.items.length <= 8);
  assert.equal(figure.items.length, inputs.length, prompt);
  assert.equal(new Set(figure.items.map(([label]) => label)).size, inputs.length);
  if (kind === "pairs") assert.equal(scale.length, inputs.length);
  else {
    assert.equal(figure.unit, scale);
    assert.ok(inputs.every((v) => v >= 0) && inputs.some((v) => v > 0));
  }
  figure.items.forEach(([label, value], i) => {
    assert.ok(label.trim() && label.length <= 9);
    let expected = inputs[i];
    if (kind === "pairs" && scale[i]) expected += (scale[i] === "%" ? "" : " ") + scale[i];
    assert.equal(value, expected, prompt);
  });
  assert.match(hint, /^[^。！？]+。$/);
  assert.ok(steps.length >= 3 && steps.length <= 5);
  for (const line of [
    traits[key].title,
    prompt,
    hint,
    ...steps,
    figure.title,
    ...figure.items.flat().map(String),
  ]) {
    assert.ok(line.trim());
    assert.doesNotMatch(line, /[：；]|NaN|undefined|Infinity|null|\d+\.\d{5,}/);
  }
  assert.doesNotMatch(traits[key].title, /^\d|C\d+-U/);
  assert.match(prompt, digits ? /保留两位小数。$/ : /填整数。$/);
  assert.equal(prompt.includes("填百分号前的数值"), unit === "%");
  assert.equal(tolerance, digits ? 0.005 + 1e-10 : 0);
  const raw = solve(inputs);
  assert.ok(Number.isFinite(raw) && raw > 0 && (unit !== "%" || raw <= 100), prompt);
  // 参考式有补事件和浮点减法，消除半分边界上最多约 1e-13 的误差。
  const expected = digits ? Math.round(raw * 100 + 1e-9) / 100 : raw;
  assert.equal(answer, expected, prompt);
  const result = expected.toFixed(digits);
  assert.ok(steps.at(-1).endsWith(result + (unit === "%" ? "%" : " " + unit) + "。"), steps.at(-1));
  const q = { ...drill, kind: "number" };
  assert.ok(grade(q, result));
  assert.ok(grade(q, String(raw)), prompt);
  for (const delta of [-1, 1]) assert.ok(!grade(q, String(expected + delta * 0.01)));
  assert.ok(!grade(q, ""));
}

const upper = 1 - Number.EPSILON / 2;

function sample(key, ...draws) {
  let i = 0;
  const drill = traits[key].make(() => {
    assert.ok(i < draws.length, key);
    return draws[i++];
  });
  assert.equal(i, draws.length);
  verify(key, drill);
  return drill;
}

for (const [key, variant] of Object.entries(traits)) {
  test(`${key} ${variant.title}，逐项核对题面、图示、精度、判分与独立参考解`, () => {
    let count = 0;
    verify(
      key,
      variant.make(() => {
        count++;
        return 0.5;
      }),
    );
    for (let mask = 0; mask < 2 ** count; mask++) {
      sample(key, ...Array.from({ length: count }, (_, i) => (mask & (1 << i) ? upper : 0)));
    }
    const prompts = new Set(),
      answers = new Set();
    for (let i = 0; i < 256; i++) {
      const seed = Math.imul(i, 0x9e3779b1) >>> 0;
      const drill = variant.make(seeded(seed));
      assert.deepEqual(drill, variant.make(seeded(seed)));
      verify(key, drill);
      prompts.add(drill.prompt);
      answers.add(drill.answer);
    }
    assert.ok(prompts.size >= 10 && answers.size >= 10, `${prompts.size} 种题面，${answers.size} 个答案`);
  });
}

test("百分位遇到半分向上取整，四格期望允许小数", () => {
  // 6/64 = 9.375%，101 × 42 / 400 = 10.605 株。
  assert.equal(sample("C14-U01/q2", 0, 0).answer, 9.38);
  assert.equal(sample("C14-U07/q0", 200.5 / 221, 11.5 / 76, 2.5 / 46).answer, 10.61);
});

test("同幅上升和下降给出相同的实现遗传率，亲缘系数减半则推算值加倍", () => {
  const down = sample("C14-U03/q2", 0, 0, 0, 0.5);
  const up = sample("C14-U03/q2", 0, upper, 0, 0.5);
  assert.deepEqual(
    down.figure.items.map((x) => x[1]),
    [80, 70, 75],
  );
  assert.deepEqual(
    up.figure.items.map((x) => x[1]),
    [80, 90, 85],
  );
  assert.equal(down.answer, 50);
  assert.equal(up.answer, 50);
  // 两组阈值离差之差 0.10，普通组截尾均值按题面取 1.94。
  assert.equal(sample("C14-U04/q0", 0, 0, 0).answer, 20.62);
  assert.equal(sample("C14-U04/q0", 0, 0, upper).answer, 10.31);
});

test("母系家谱排除儿子家，双色质体不放回，N 胞质计数不影响 S 组", () => {
  assert.equal(sample("C15-U01/q1", 0, 0, upper).answer, 4);
  assert.equal(sample("C15-U02/q2", 0, 0).answer, 66.67);
  assert.equal(sample("C15-U05/q2", 0, 0).answer, 16);
  assert.equal(sample("C15-U05/q2", 0, upper).answer, 16);
});

test("严格越界分别覆盖正好 72 份、72.6 份和正好 73 份", () => {
  const equal = sample("C15-U06/q2", 15.5 / 96, 7.5 / 12); // 120 × 60%
  const between = sample("C15-U06/q2", 16.5 / 96, 7.5 / 12); // 121 × 60%
  const next = sample("C15-U06/q2", 41.5 / 96, 5.5 / 12); // 146 × 50%
  assert.equal(equal.answer, 73);
  assert.equal(between.answer, 73);
  assert.equal(next.answer, 74);
  assert.match(equal.steps[1], /等于/);
  assert.match(between.steps[1], /低于/);
});

test("螺壳联合概率以全部幼螺为分母，RNA 占比只用当前存量", () => {
  // 24 只右旋中的一半为 dd，另有 36 只左旋。
  assert.equal(sample("C15-U07/q0", 0, 6.5 / 45).answer, 20);
  // 左旋两窝共 48 只，右旋两窝共 67 只。
  assert.equal(sample("C15-U07/q2", upper, upper, 0, 0).answer, 41.74);
  // 母源 90 − 25 = 65，合子现存 65。
  assert.equal(sample("C15-U08/q1", 0, 0, 35.5 / 56).answer, 50);
});
