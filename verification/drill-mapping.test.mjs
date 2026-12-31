import { test } from "node:test";
import assert from "node:assert/strict";
import { mapping } from "../app/drill-mapping.ts";
import { grade } from "../app/grading.ts";
import { seeded } from "../labs/math.ts";

const rounded = 0.00500001;

// 只从题面读条件。参考解不调用生成器所用的连锁、数量遗传或群体遗传函数。
const checks = {
  "C05-U01": [
    "%",
    0,
    ([r], prompt) => {
      const target = prompt.match(/F₂ 中 ([AaBb]{4})/)[1];
      const parental = prompt.split("。")[0].includes(target);
      return (parental ? 100 - r : r) ** 2 / 400;
    },
  ],
  "C05-U03": [
    "cM",
    rounded,
    ([AB, Ab, aB, ab], prompt) => {
      const recombined = prompt.includes("Ab/aB") ? AB + ab : Ab + aB;
      return (100 * recombined) / (AB + Ab + aB + ab);
    },
  ],
  "C05-U04": [
    "cM",
    rounded,
    ([parent, l, r, d1, d2]) => (100 * (l + r + 2 * (d1 + d2))) / (parent + l + r + d1 + d2),
  ],
  "C05-U05": ["", rounded, ([n, l, r, d]) => 1 - (n * d) / ((l + d) * (r + d))],
  "C05-U07": [
    "个",
    0,
    ([l, r, interference, n]) => (n * ((100 - l) * (100 - r) - l * r * interference)) / 20000,
  ],
  "C14-U01": [
    "株",
    0,
    ([loci, base, effect, plants, height]) => {
      const k = (height - base) / effect;
      assert.ok(Number.isInteger(k) && k >= 0 && k <= 2 * loci);
      // 逐位点合并 1∶2∶1 的三个分离等级。
      let counts = [plants];
      for (let i = 0; i < loci; i++) {
        const next = Array(counts.length + 2).fill(0);
        counts.forEach((count, j) => {
          next[j] += count / 4;
          next[j + 1] += count / 2;
          next[j + 2] += count / 4;
        });
        counts = next;
      }
      return counts[k];
    },
  ],
  "C14-U02": [
    "个",
    rounded,
    ([n, count], prompt) => Math.log2((prompt.includes("合计") ? 2 * n : n) / count) / 2,
  ],
  "C14-U03": ["克", rounded, ([base, selected, a, d, e]) => (selected * a + base * (d + e)) / (a + d + e)],
  "C17-U01": [
    "%",
    0,
    ([AA, Aa, aa, share, migrant]) =>
      ((100 - share) * (AA + Aa / 2)) / (AA + Aa + aa) + (share * migrant) / 100,
  ],
  "C17-U02": [
    "%",
    rounded,
    ([aa]) => {
      const q = Math.sqrt(aa / 100);
      return (200 * q) / (1 + q);
    },
  ],
  "C17-U03": [
    "%",
    0,
    ([start, f, m, end]) => {
      assert.equal(start, 0);
      assert.equal(end, 2);
      return (f * (f + m)) / 200;
    },
  ],
  "C17-U04": ["%", rounded, ([frequency, n]) => 100 - 100 * ((100 - frequency) / 100) ** (2 * n)],
  "C17-U05": [
    "%",
    rounded,
    ([q, wAA, wAa, waa]) => {
      // 以两种等位基因各自的边际适合度复算。
      const p = 100 - q;
      const A = p * (p * wAA + q * wAa);
      const a = q * (p * wAa + q * waa);
      return (100 * a) / (A + a);
    },
  ],
};

function verify(id, drill) {
  const { prompt, answer, unit, tolerance, hint, steps } = drill;
  const [expectedUnit, expectedTolerance, solve] = checks[id];
  assert.equal(unit, expectedUnit);
  assert.equal(tolerance, expectedTolerance);
  assert.ok(Number.isFinite(answer) && answer >= 0, prompt);
  if (unit === "%") {
    assert.match(prompt, /填百分号前/);
    assert.ok(answer <= 100);
  }
  if (tolerance) assert.match(prompt, /保留两位小数/);
  else assert.match(prompt, /准确数值|填整数|填精确值/);
  assert.match(hint, /^[^。！？]+。$/);
  assert.ok(steps.length >= 2 && steps.length <= 4);
  for (const text of [prompt, hint, ...steps]) {
    assert.ok(text.trim());
    assert.doesNotMatch(text, /NaN|Infinity|undefined|null|\d+\.\d{5,}|[<>$`\\]/);
  }
  const result = tolerance ? answer.toFixed(2) : String(answer);
  const suffix = unit && unit !== "%" ? " " + unit : unit;
  assert.ok(steps.at(-1).endsWith(`${result}${suffix}。`), steps.at(-1));
  const expected = solve(prompt.match(/\d+(?:\.\d+)?/g).map(Number), prompt);
  const question = { ...drill, kind: "number" };
  assert.ok(grade(question, String(expected)), `${prompt} 得到 ${answer}，独立复算为 ${expected}`);
  assert.ok(grade(question, result));
  assert.ok(!grade(question, String(answer + 0.01)));
  if (!tolerance) assert.ok(!grade(question, String(answer + 0.001)));
}

test("仅覆盖指定的 13 节", () => {
  assert.deepEqual(Object.keys(mapping).sort(), Object.keys(checks).sort());
});

const upper = 1 - Number.EPSILON / 2;

for (const id of Object.keys(checks)) {
  test(`${id} 题面可复现，单位、精度、边界及独立复算一致`, () => {
    const generate = mapping[id];
    const prompts = new Set();
    const answers = new Set();
    let draws = 0;
    const middle = generate(() => {
      draws++;
      return 0.5;
    });
    verify(id, middle);
    // 每个参数分别取 0 或小于 1 的最大浮点数，遍历当前题型的全部端点组合。
    for (let mask = 0; mask < 2 ** draws; mask++) {
      const endpoints = Array.from({ length: draws }, (_, i) => (mask & (1 << i) ? upper : 0));
      sample(id, ...endpoints);
    }
    for (let i = 1; i <= 128; i++) {
      const seed = Math.imul(i, 0x9e3779b1);
      const drill = generate(seeded(seed));
      assert.deepEqual(drill, generate(seeded(seed)));
      verify(id, drill);
      prompts.add(drill.prompt);
      answers.add(drill.answer);
    }
    assert.ok(prompts.size >= 10);
    assert.ok(answers.size >= 10);
  });
}

// 按给定顺序取数，缺少参数时立即报错。
function sample(id, ...values) {
  let i = 0;
  const drill = mapping[id](() => {
    assert.ok(i < values.length, id);
    return values[i++];
  });
  verify(id, drill);
  return drill.answer;
}

test("完全连锁时亲本相决定 AABB 能否出现，重组率为 50% 时四类配子等频", () => {
  assert.equal(sample("C05-U01", 0, 0, 0), 0);
  assert.equal(sample("C05-U01", upper, 0, 0), 25);
  assert.equal(sample("C05-U01", upper, upper, 0), 6.25);
});

test("互惠类实测数不等，某个双交换型计数为零时也保留另一类", () => {
  // 两点题为 19/419，三点题两段合计为 52/501。
  assert.equal(sample("C05-U03", 0, 0, 0.5, 0, 0), 4.53);
  assert.equal(sample("C05-U04", 0, 0, 0, 0, 0), 10.38);
});

test("独立期望为 12 个时分别实测 0、6、12 个，反推单类期望时不取整", () => {
  assert.equal(sample("C05-U05", 0, 0.3, 0), 1);
  assert.equal(sample("C05-U05", 0, 0.3, 0.5), 0.5);
  assert.equal(sample("C05-U05", 0, 0.3, upper), 0);
  // 两区各 780 个，双交换 50.7 个，亲本型合计 4490.7 个。
  assert.equal(sample("C05-U07", 0.5, 0.5, 0.5, 0.5), 2245.35);
});

test("四位点中间级占 70/256，320 株中 5 株极端型要区分单侧与两侧", () => {
  assert.equal(sample("C14-U01", 0.5, 0.5, 0.5, 0.5, 0.5), 420);
  assert.equal(sample("C14-U02", 0.17, 0.35, 0), 3);
  assert.equal(sample("C14-U02", 0.17, 0.35, upper), 3.5);
});

test("狭义遗传率 1/4，亲本比原均值高或低 4 克时，子代均值相应高或低 1 克", () => {
  assert.equal(sample("C14-U03", 0, 0, 0.12, 0, 0, 0), 49);
  assert.equal(sample("C14-U03", 0, 0, 0.12, 0, 0, upper), 51);
});

test("按配子份额加权，平衡群体的条件比例另取分母", () => {
  // 本地频率 121/200，外地频率 20%，外来份额 22%。
  assert.equal(sample("C17-U01", 0.5, 0.5, 0.5, 0.5), 51.59);
  // aa 占 4%，故 Aa 在非 aa 个体中占 32/96。
  assert.equal(sample("C17-U02", 0.19), 33.33);
});

test("对调雌雄起始频率，第一代雌性频率均为 27%，雄性频率随母方改变", () => {
  assert.equal(sample("C17-U03", 0, 0, 0), 0.54);
  assert.equal(sample("C17-U03", 0, 0, upper), 14.04);
});

test("建群抽取 10 份拷贝取补事件，选择后 46.875% 按两位小数进位", () => {
  assert.equal(sample("C17-U04", 0.3, 0.3), 65.13);
  assert.equal(sample("C17-U05", 0.5, 0.5, 0.5), 46.88);
});
