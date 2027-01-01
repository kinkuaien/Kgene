import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evidencePauses as pauses } from "../app/pause-evidence.ts";

const examples = new Map();
for (const chapter of ["C07", "C08", "C09", "C10"]) {
  const lessons = JSON.parse(readFileSync(new URL(`../course/${chapter}.json`, import.meta.url), "utf8"));
  lessons.forEach((u, i) => examples.set(`${chapter}-U${String(i + 1).padStart(2, "0")}`, u.worked));
}
const question = (id) => examples.get(id).question;
const digitsIn = (s) => s.match(/\d+/g).map(Number);
const matches = (s, re) => Array.from(s.matchAll(re), (m) => m[1]);

function number(id, after, value, unit, precision = 0) {
  const { after: when, point } = pauses[id];
  assert.equal(when, after, id);
  assert.equal(point.kind, "number", id);
  assert.equal(point.unit, unit, id);
  assert.equal(point.digits, precision, id);
  assert.ok(Math.abs(point.answer - value) < 1e-10, id);
}
function reasoning(id, after, criterion) {
  const { after: when, point } = pauses[id];
  assert.equal(when, after);
  assert.equal(point.kind, "choice");
  const valid = point.options.map(criterion);
  assert.equal(valid.filter(Boolean).length, 1);
  assert.ok(valid[point.answer]);
}

test("每个原例在第一或第二步之后有一个自查点，后面保留未读步骤", () => {
  assert.deepEqual(Object.keys(pauses).sort(), [...examples.keys()].sort());
  const answers = new Set();
  for (const [id, { after, point }] of Object.entries(pauses)) {
    const worked = examples.get(id);
    assert.ok([1, 2].includes(after) && after < worked.steps.length, id);
    assert.match(point.ask, /？$/);
    assert.notEqual(worked.question, point.ask);
    assert.ok(point.hint.length > 0 && point.why.length > 0 && point.hint !== point.why);
    assert.deepEqual(point.rows, []);
    assert.doesNotMatch(JSON.stringify(point), /[；：;]|NaN|undefined|Infinity/);
    if (point.kind === "choice") {
      assert.equal(new Set(point.options).size, 2);
      answers.add(point.answer);
    } else {
      assert.ok(Number.isFinite(point.answer));
      assert.ok(point.digits === 0 ? Number.isInteger(point.answer) : !Number.isInteger(point.answer));
    }
  }
  assert.equal(answers.size, 2);
});

test("7.1 一位已携带的祖先足以覆盖题中所有蓝色末端", () => {
  const id = "C07-U01";
  const q = question(id);
  const [, blue, fromSameBranch] = digitsIn(q);
  assert.match(q, /全部属于同一支.*祖先已经带/);
  number(id, 1, blue - fromSameBranch, "次");
});

test("7.2 乙组中扣除交集，不能用甲组大小替代", () => {
  const id = "C07-U02";
  const [all, a, b, both] = digitsIn(question(id));
  const neither = all - a - b + both;
  number(id, 2, all - neither - a, "条");
  assert.notEqual(pauses[id].point.answer, a - both);
});

test("7.3 附加标记的额外一分只缩小两对档案的差距", () => {
  const id = "C07-U03";
  const [ab, ac] = digitsIn(question(id));
  assert.match(question(id), /甲丙.*独有同一枚/);
  number(id, 1, ab - ac - 1, "分");
});

test("7.4 用第一图的环坐标求正向间隔，目标取自第二图", () => {
  const id = "C07-U04";
  const [clockwise, second] = question(id)
    .match(/[A-E](?:、[A-E]){4}/g)
    .map((s) => s.split("、"));
  const start = clockwise.indexOf(second[0]);
  const target = clockwise.indexOf(second[1]);
  number(id, 1, (target - start + clockwise.length) % clockwise.length, "个");
});

test("7.5 百分点差也可用两组单标占比的差交叉核对", () => {
  const id = "C07-U05";
  const [onlyA, onlyB, both] = digitsIn(question(id));
  const diff = onlyA / (onlyA + both) - onlyB / (onlyB + both);
  number(id, 2, diff * 100, "个百分点");
});

test("7.6 逐列认出两种亲本型，计算相邻来源的改变", () => {
  const id = "C07-U06";
  const [one, two, child] = question(id).match(/[Aa][Bb][Cc]/g);
  const origin = [...child].map((s, i) => [one[i], two[i]].indexOf(s));
  assert.ok(!origin.includes(-1));
  number(id, 2, origin.slice(1).filter((v, i) => v !== origin[i]).length, "次");
});

test("8.1 用总数扣除供体型，判分值保留原始精度，解释给近似号", () => {
  const id = "C08-U01";
  const [all, donor, recipient] = digitsIn(question(id));
  assert.equal(all - donor, recipient);
  assert.match(examples.get(id).steps[0], /预期得到Ⅱ型/);
  number(id, 1, 100 * (1 - donor / all), "%", 1);
  assert.match(pauses[id].point.why, /≈\s*16\.7%/);
});

test("8.2 逐栏比外壳，不把 RNA 来源充当亲代外壳", () => {
  const id = "C08-U02";
  const records = [...question(id).matchAll(/配([甲乙])型外壳的亲代产生([甲乙])型子代外壳/g)];
  assert.equal(records.length, 2);
  number(id, 2, records.filter(([, p, c]) => p === c).length, "栏");
});

test("8.3 每个 AT 对有一份 A，A 与 T 的比例相加即该类配对占比", () => {
  const id = "C08-U03";
  const [bp, a] = digitsIn(question(id));
  number(id, 1, (bp * (a + a)) / 100, "对");
});

test("8.4 从图中给出的两臂分别数位置，避开环区", () => {
  const id = "C08-U04";
  const [left, , right] = question(id)
    .match(/5′-(.*?)\s(.*?)\s(.*?)-3′/)
    .slice(1);
  assert.match(examples.get(id).steps[1], /三处都符合/);
  number(id, 2, left.length + right.length, "个");
});

test("8.5 完整重复单位末段多算一次连接，先补齐再扣回", () => {
  const id = "C08-U05";
  const [n, core, gap] = digitsIn(question(id));
  const span = n * (core + gap) - gap;
  number(id, 1, span - n * core, "bp");
});

test("8.6 乙已复制，排除同去取决于两个子细胞的实际分配", () => {
  const id = "C08-U06";
  assert.match(question(id), /乙已有2份却都进入同一个子细胞/);
  reasoning(id, 2, (s) => s.includes("分裂后") && /各.*一份/.test(s));
});

test("9.1 每轮每条旧链带来一条轻链，逐轮累加", () => {
  const id = "C09-U01";
  const [start, rounds] = digitsIn(question(id));
  let light = 0;
  for (let i = 0; i < rounds; i++) light += 2 * start + light;
  number(id, 2, light, "条");
});

test("9.2 两链反向平行，往左沿下链应与往右沿上链同向", () => {
  const id = "C09-U02";
  const [from, to] = digitsIn(question(id));
  assert.match(question(id), /反向平行/);
  reasoning(id, 2, (s) => digitsIn(s).join(",") === [from, to].join(","));
});

test("9.3 RNA 对应的字母差异数可由可见模板中的 A 总数独立推出", () => {
  const id = "C09-U03";
  const template = examples.get(id).steps[0].match(/3′-([A-Z ]+)-5′/)[1];
  number(id, 2, [...template].filter((c) => c === "A").length, "个");
});

test("9.4 三格中先占一格，余量与原第三组扣除末位后的长度一致", () => {
  const id = "C09-U04";
  const q = question(id);
  const third = q.match(/5′-(.*?)-3′/)[1].split(" ")[2];
  assert.match(q, /第三组最后一个G/);
  assert.match(examples.get(id).steps[0], /一个C被挤入/);
  number(id, 1, third.slice(0, -1).length, "个");
});

test("9.5 第一次移位后二肽在 P 位，A 位对应题面下一组", () => {
  const id = "C09-U05";
  const groups = question(id)
    .match(/5′-(.*?)-3′/)[1]
    .split(" ");
  assert.match(examples.get(id).steps[0], /二肽.*移位.*P位/);
  reasoning(id, 1, (s) => s.includes(groups[2]) && !s.includes(groups[1]));
});

test("9.6 枚举三格独立组合，数中间选项不属于固定一类的组合", () => {
  const id = "C09-U06";
  const [first, second, last] = digitsIn(question(id));
  let excluded = 0;
  for (let i = 0; i < first; i++)
    for (let j = 0; j < second; j++) for (let k = 0; k < last; k++) if (j !== 0) excluded++;
  number(id, 1, excluded, "种");
});

test("10.1 每支示意两个末端，分开统计全部和标记末端", () => {
  const id = "C10-U01";
  const [n, marked] = digitsIn(question(id));
  assert.match(pauses[id].point.ask, /每支画两个/);
  number(id, 1, n * 2 - marked * 2, "个");
});

test("10.2 根据给定的残基对应关系，与原版分别比较", () => {
  const id = "C10-U02";
  const q = question(id);
  const amino = new Map();
  for (const [, keys, product] of q.matchAll(/([UCAT]{3}(?:和[UCAT]{3})?)指定([^，。]+)/g))
    for (const k of keys.split("和")) amino.set(k, product);
  const records = matches(q, /5′-([A-Z]{3})-3′/g).map((s) => amino.get(s.replaceAll("T", "U")));
  assert.ok(records.length === 3 && records.every(Boolean));
  number(id, 1, records.slice(1).filter((product) => product !== records[0]).length, "处");
});

test("10.3 在首轮的两条链中，原先没有损伤标记的链才能给出不含 U 的新配对", () => {
  const id = "C10-U03";
  assert.match(question(id), /不发生修复/);
  const second = examples.get(id).steps[0].match(/得到1个U与([A-Z])双链/)[1];
  reasoning(id, 2, (s) => s.includes(second) && !s.includes("U"));
});

test("10.4 仅原位解除连接并不带走短链，扭曲本身不排除这种解释", () => {
  const id = "C10-U04";
  assert.match(question(id), /随一段短链一起消失/);
  reasoning(id, 2, (s) => /核苷酸/.test(s) && /消失/.test(s));
});

test("10.5 从各行原始计数找丙独有的差异", () => {
  const id = "C10-U05";
  const [base, , b, c] = question(id)
    .match(/\d+(?:、\d+){3}/g)
    .map(digitsIn);
  number(id, 1, base.filter((v, i) => v === b[i] && v !== c[i]).length, "列");
});

test("10.6 比较中间标记的计数，不混入乙的记录", () => {
  const id = "C10-U06";
  const [before, recordA] = question(id).split(/记录甲的产物为|，记录乙为/);
  const count = (s) => matches(s, /—(y)—/g).length;
  number(id, 1, count(recordA) - count(before), "份");
});

test("10.7 按原题的恢复集合找首个涉及 9 或 10 号的步骤", () => {
  const id = "C10-U07";
  const sets = matches(question(id), /[ABCD]只?恢复([\d、]+)号/g)
    .map(digitsIn)
    .sort((a, b) => a.length - b.length);
  assert.deepEqual(
    sets.map((s) => s.length),
    [1, 2, 3, 4],
  );
  number(
    id,
    2,
    sets.findIndex((s) => s.includes(9) || s.includes(10)),
    "步",
  );
});
