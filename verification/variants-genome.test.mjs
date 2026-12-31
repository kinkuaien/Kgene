import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { genome } from "../app/variants-genome.ts";
import { seeded } from "../labs/math.ts";

// 参考解只读题面，整数比按余数精确舍入，不引用生成器使用的计算函数。
function hundredths(n, d) {
  assert.ok(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d > 0);
  const scaled = BigInt(n) * 100n,
    divisor = BigInt(d);
  const rounded = scaled / divisor + (2n * (scaled % divisor) >= divisor ? 1n : 0n);
  return Number(rounded) / 100;
}
const pct = (n, d) => hundredths(100 * n, d);
const tenths = (x) => Math.round(x * 10);
function numbers(text) {
  // H2A 是名称，不能把 2 当作已知量。
  return (String(text).match(/(?<![A-Za-z\d])\d+(?:\.\d+)?/g) ?? []).map(Number);
}

// 各行给出作答单位、图形与图中单位、由题面复算的预期值。
const checks = {
  "C11-U01/q1": ["份", "bars", "份", ([all, blocked]) => all - blocked],
  "C11-U02/q1": [
    "%",
    "pairs",
    null,
    ([base, rate, passed]) => {
      assert.equal((base * rate) % 100, 0);
      assert.ok(passed * 100 <= base * rate);
      return pct(passed * 100, base * rate);
    },
  ],
  "C11-U03/q1": [
    "次",
    "pairs",
    null,
    ([scans, upstream, main]) => {
      assert.ok(main <= scans && main >= scans - upstream);
      return upstream - (scans - main);
    },
  ],
  "C11-U04/q1": ["%", "pairs", null, ([a, pa, b, pb]) => pct(pb * a, b * pa)],
  "C11-U05/q1": ["%", "bars", "个", ([all, early, late]) => pct(all - (early + late), all)],
  "C11-U06/q0": [
    "%",
    "pairs",
    null,
    ([initial, cycles]) => {
      let share = initial;
      for (let i = 0; i < cycles; i++) share /= 2;
      return share;
    },
  ],
  "C11-U07/q0": [
    "bp",
    "pairs",
    null,
    ([n, span, wrapped]) => {
      assert.equal(wrapped, 147);
      const free = span - (n - 1) * wrapped;
      assert.equal(free % (n - 1), 0);
      return free / (n - 1);
    },
  ],
  "C11-U07/q1": ["个", "bars", "个", ([cores, regular]) => cores + cores - regular],
  "C11-U08/q1": ["个", "bars", "条", ([guides, free]) => guides - free],
  "C11-U09/q1": ["%", "parts", "个", ([a, b, c]) => pct(a + c, a + b + c)],
  "C12-U01/q1": [
    "次",
    "pairs",
    null,
    ([start, events, end]) => {
      assert.ok(start <= end && end <= start + events);
      return start + events - end;
    },
  ],
  "C12-U02/q0": [
    "bp",
    "bars",
    "bp",
    ([a, x, b, y]) => {
      const before = x + y,
        after = x + a + x + y + b + y;
      return after - before;
    },
  ],
  "C12-U03/q1": ["份", "parts", "组", ([joined, resolved]) => 2 * joined + resolved + resolved],
  "C12-U04/q0": [
    "轮",
    "bars",
    "个",
    ([small, big]) => {
      assert.ok(big > small && small > 0);
      let rounds = 0;
      while (small < big) {
        small *= 2;
        rounds++;
      }
      assert.equal(small, big);
      return rounds;
    },
  ],
  "C12-U05/q1": ["%", "parts", "张", ([p, q, x, y]) => pct(x + y, p + q + x + y)],
  "C13-U01/q0": [
    "nt",
    "bars",
    "位",
    (coords) => {
      const positions = new Set();
      for (let i = 0; i < 6; i += 2) {
        assert.ok(coords[i] <= coords[i + 1]);
        if (i) assert.ok(coords[i] > coords[i - 1]);
        for (let pos = coords[i]; pos <= coords[i + 1]; pos++) positions.add(pos);
      }
      return positions.size;
    },
  ],
  "C13-U02/q1": [
    "个/Mb",
    "pairs",
    null,
    ([mb, entries, twice]) => hundredths(10 * (entries - twice), tenths(mb)),
  ],
  "C13-U03/q0": [
    "种",
    "parts",
    "个",
    ([a, b, n]) => {
      let combinations = 0;
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) combinations++;
      for (let k = 0; k < n; k++) combinations += combinations;
      return combinations;
    },
  ],
  "C13-U04/q1": ["kb", "pairs", null, ([kb, a, b]) => kb * a + kb * b - 2 * kb],
  "C13-U04/q2": ["%", "bars", "%", ([a, b]) => pct(a * b, 10000)],
  "C13-U05/q0": [
    "Mb",
    "bars",
    "Mb",
    (coords) => {
      // 按 0.1 Mb 小段枚举被三组完整覆盖的部分，共用端点不贡献长度。
      const [a, b, c, d, e, f] = coords.map(tenths);
      assert.ok(a < b && c < d && e < f);
      let segments = 0;
      for (let i = a; i < b; i++) if (c <= i && i < d && e <= i && i < f) segments++;
      return segments / 10;
    },
  ],
  "C13-U06/q1": ["倍", "bars", "格", ([obs, x, y]) => hundredths(obs + obs, x + y)],
  "C13-U07/q0": [
    "kb",
    "bars",
    "kb",
    ([all, x, y, both]) => {
      assert.ok(both >= 0 && both <= x && both <= y);
      return all - (x - both) - (y - both) - both;
    },
  ],
  "C13-U08/q0": ["%", "bars", "%", ([m, p]) => pct(m * p, 10000)],
};

test("逐章从原 questions 数组核对全部数值题键和题数", () => {
  const keys = [];
  for (const [chapter, count] of [
    [11, 10],
    [12, 5],
    [13, 9],
  ]) {
    const units = JSON.parse(readFileSync(new URL(`../course/C${chapter}.json`, import.meta.url), "utf8"));
    const previous = keys.length;
    units.forEach((unit, i) =>
      unit.questions.forEach((q, j) => {
        if (q.kind === "number") keys.push(`C${chapter}-U${String(i + 1).padStart(2, "0")}/q${j}`);
      }),
    );
    assert.equal(keys.length - previous, count);
  }
  assert.deepEqual(Object.keys(genome).sort(), keys);
  assert.deepEqual(Object.keys(checks).sort(), keys);
  assert.equal(new Set(Object.values(genome).map((v) => v.title)).size, keys.length);
});

const high = 1 - Number.EPSILON;
function verify(id, drill) {
  const [unit, kind, scale, solve] = checks[id];
  const { prompt, answer, tolerance, hint, steps, figure } = drill;
  const given = numbers(prompt);
  assert.equal(drill.unit, unit);
  assert.equal(answer, solve(given), prompt);
  assert.ok(Number.isFinite(answer) && answer >= 0);
  const decimal = ["%", "倍", "个/Mb", "Mb"].includes(unit);
  if (decimal) {
    assert.match(prompt, /保留两位小数/);
    assert.ok(tolerance >= 0.005 && tolerance < 0.005001);
    if (unit === "%") assert.match(prompt, /百分号前/);
  } else {
    assert.match(prompt, /填整数/);
    assert.equal(tolerance, 0);
    assert.ok(Number.isSafeInteger(answer));
  }
  assert.ok(hint.trim() && figure.title.trim());
  assert.ok(steps.length >= 3 && steps.length <= 5);
  for (const step of steps) assert.ok(numbers(step).length, step);
  assert.ok(numbers(steps.at(-1)).includes(answer), steps.at(-1));
  const text = [genome[id].title, prompt, hint, ...steps, JSON.stringify(figure)].join("\n");
  assert.doesNotMatch(text, /[：；]|NaN|undefined|Infinity|\.\d{7,}/);
  assert.equal(figure.kind, kind);
  assert.equal(figure.unit, scale ?? undefined);
  assert.ok(figure.items.length >= 2 && figure.items.length <= 8);
  const labels = new Set();
  let total = 0;
  for (const [label, value] of figure.items) {
    assert.ok(label.trim() && label.length <= 8, label);
    labels.add(label);
    if (kind === "pairs") {
      assert.equal(typeof value, "string");
      assert.ok(prompt.includes(value), `${value} / ${prompt}`);
    } else {
      assert.ok(Number.isFinite(value) && value >= 0);
      if (scale === "位" || scale === "Mb") {
        const start = 2 * Math.floor((labels.size - 1) / 2);
        assert.ok(prompt.includes(`${given[start]}–${given[start + 1]} ${scale}`), prompt);
      } else assert.ok(prompt.includes(`${value}${scale === "%" ? "" : " "}${scale}`), prompt);
      total += value;
    }
  }
  assert.equal(labels.size, figure.items.length);
  if (scale) assert.ok(total > 0);
  assert.deepEqual(
    figure.items.flatMap(([, value]) => numbers(value)),
    given,
    prompt,
  );
  assert.ok(!given.includes(answer), prompt);
}

for (const id of Object.keys(checks)) {
  test(`${id} 独立验算随机端点、种子复现和输入图示`, () => {
    const { title, make } = genome[id];
    assert.ok(title.trim() && title.length <= 20);
    assert.doesNotMatch(title, /^(?:C\d|第|\d)/);
    const prompts = new Set(),
      answers = new Set();
    function check(d) {
      verify(id, d);
      prompts.add(d.prompt);
      answers.add(d.answer);
    }
    check(make(() => 0));
    check(make(() => high));
    for (let i = 0; i < 192; i++) {
      const seed = i === 0 ? 0xffffffff : Math.imul(i, 0x9e3779b9) >>> 0;
      const d = make(seeded(seed));
      assert.deepEqual(make(seeded(seed)), d);
      check(d);
    }
    assert.ok(prompts.size >= 10);
    assert.ok(answers.size >= 5);
  });
}

function fixed(id, ...values) {
  let index = 0;
  const drill = genome[id].make(() => values[index++]);
  assert.equal(index, values.length);
  verify(id, drill);
  return drill;
}

test("持续沉默比例恰逢百分位舍入中点，旧标记经历最大轮数", () => {
  // 192 个谱系中剩 150 个，准确比例为 78.125%。
  assert.equal(fixed("C11-U05/q1", 32.5 / 61, 0, high).answer, 78.13);
  assert.equal(fixed("C11-U06/q0", 0, high).answer, 4.5);
});
test("份数与轮次只计净增，已解离组不重复计数", () => {
  assert.equal(fixed("C12-U01/q1", 0, 0, high).answer, 4);
  assert.equal(fixed("C12-U03/q1", 0, high).answer, 42);
  assert.equal(fixed("C12-U04/q0", high, 0).answer, 1);
  assert.equal(fixed("C12-U04/q0", 0, high).answer, 6);
});
test("闭区间单点计一个位点，连续区间区分相交、相接和分离", () => {
  assert.equal(fixed("C13-U01/q0", 0, 0, 0, 0, 0, 0).answer, 27);
  const shared = fixed("C13-U05/q0", 0, 0, 0, 0, 0, 0);
  const touch = fixed("C13-U05/q0", 0, 0, 23.5 / 38, 0, 0, 0);
  const disjoint = fixed("C13-U05/q0", 0, 0, high, 0, 0, 0);
  const shortest = fixed("C13-U05/q0", 0, high, 0, high, high, 0);
  assert.equal(shortest.answer, 0.1);
  assert.equal(shared.answer, 2.3);
  assert.equal(touch.answer, 0);
  assert.match(touch.steps.at(-1), /只共用一点/);
  assert.equal(disjoint.answer, 0);
  assert.match(disjoint.steps.at(-1), /没有共同区间/);
});
test("接触信号可以低于或等于背景，两层注释可以完全分离或嵌套", () => {
  assert.equal(fixed("C13-U06/q1", 0, 0, 0).answer, 0.6);
  assert.equal(fixed("C13-U06/q1", 10.5 / 101, 0, 0).answer, 1);
  assert.equal(fixed("C13-U07/q0", 0, 0, 0, 0).answer, 590);
  assert.equal(fixed("C13-U07/q0", 0, 0, 0, high).answer, 760);
  assert.equal(fixed("C13-U08/q0", 10.5 / 21, 0).answer, 100);
});
