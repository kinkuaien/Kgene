import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { evolutionPauses } from "../app/pause-evolution.ts";
import { evolutionFrames } from "../app/frames-evolution.ts";
import { evolutionBridges } from "../app/bridge-evolution.ts";
import { checkPoint } from "../app/guide.ts";

const examples = {};
for (const c of [16, 17]) {
  const lessons = JSON.parse(readFileSync(new URL(`../course/C${c}.json`, import.meta.url), "utf8"));
  lessons.forEach(({ worked }, i) => {
    examples[`C${c}-U${String(i + 1).padStart(2, "0")}`] = worked;
  });
}

// Keep the evidence for each answer limited to what is visible at the pause.
function visible(id) {
  const { after, point } = evolutionPauses[id];
  const { question, steps } = examples[id];
  return { question, shown: steps.slice(0, after).join(""), frame: evolutionFrames[id][after], point };
}
const value = (s) => Number.parseFloat(s);
const row = (frame, name) =>
  frame.rows
    .find(([label]) => label === name)[1]
    .map((cell) => (typeof cell === "string" ? cell.replace(/\*$/, "") : cell));
function amount(point, expected, unit) {
  assert.equal(point.kind, "number");
  assert.equal(point.unit, unit);
  assert.ok(Math.abs(point.answer - expected) < 1e-10);
  assert.equal(point.digits, (String(point.answer).split(".")[1] ?? "").length);
  assert.ok(checkPoint(point, expected.toFixed(point.digits)));
  assert.ok(!checkPoint(point, (expected + 10 ** -point.digits).toFixed(point.digits)));
}
function choice(point, supported) {
  assert.equal(point.kind, "choice");
  const evidence = point.options.map(supported);
  assert.equal(evidence.filter(Boolean).length, 1);
  assert.ok(checkPoint(point, String(evidence.indexOf(true))));
  assert.ok(!checkPoint(point, String(evidence.indexOf(false))));
}

test("每道原例恰有一处停顿，仍有下一步，题前问与中途问不同", () => {
  assert.deepEqual(Object.keys(evolutionPauses).sort(), Object.keys(examples).sort());
  const positions = new Set();
  for (const [id, { after, point }] of Object.entries(evolutionPauses)) {
    assert.ok([1, 2].includes(after) && after < examples[id].steps.length, id);
    assert.ok(visible(id).frame && evolutionFrames[id][after + 1], id);
    assert.notEqual(point.ask, evolutionBridges[id].ask);
    assert.ok(point.ask && point.hint && point.why);
    assert.deepEqual(point.rows, []);
    for (const text of [point.ask, point.hint, point.why, ...(point.options ?? [])]) {
      assert.doesNotMatch(text, /[：:；;]|undefined|NaN|Infinity/);
    }
    if (point.kind === "choice") {
      assert.equal(new Set(point.options).size, 2);
      positions.add(point.answer);
    }
  }
  assert.equal(positions.size, 2);
});

test("16.1 第五轮开始时取第四轮末的数量", () => {
  const { frame, point } = visible("C16-U01");
  const counts = row(frame, "细胞数");
  const total = value(row(frame, "总体积")[0]);
  const initialCount = value(counts.at(-2));
  assert.equal(initialCount * 2, value(counts.at(-1)));
  amount(point, total / initialCount, "体积单位");
});

test("16.2 乙的去向已经稳定，分化证据还须对应记录时点", () => {
  const { frame, question, shown, point } = visible("C16-U02");
  assert.match(shown, /乙.*决定/);
  const [neutral, induced] = row(frame, "晚期乙");
  assert.equal(neutral, induced);
  assert.match(question, /记录当时乙尚无收缩结构/);
  choice(point, (s) => /当时|记录时/.test(s) && /肌节|收缩/.test(s));
});

test("16.3 用当前读数与乙阈值之间的降幅算剩余轴长", () => {
  const { frame, point } = visible("C16-U03");
  const threshold = Number(frame.headers[2].match(/\d+/)[0]);
  const start = value(row(frame, "前端")[0]),
    end = value(row(frame, "后端")[0]);
  const current = value(row(frame, "45%")[0]);
  amount(point, (100 * (current - threshold)) / (start - end), "%");
  assert.ok(!checkPoint(point, String((current - threshold) / (start - end))));
});

test("16.4 乙按整单元扣两个标记，丙按单元扣一个，差可为零", () => {
  const { frame, question, point } = visible("C16-U04");
  assert.match(question, /前、后标记/);
  assert.match(question, /图丙每单元都缺后标记/);
  const positions = frame.rows.flatMap(([, cells]) => cells);
  const whole = positions.filter((c) => c.startsWith("缺")).length;
  amount(point, Math.abs(whole * 2 - positions.length), "个");
});

test("16.5 用替代位置和新出现的结构共同辨别转化", () => {
  const { frame, question, point } = visible("C16-U05");
  const [normal, observed] = row(frame, "后胸");
  assert.notEqual(normal, observed);
  const [, site, organ] = question.match(/头部(.+?)位置出现(.+?)。/);
  choice(point, (s) => s.includes(site) && s.includes(organ));
});

test("16.6 用已标注且器官相同的轮次核对第三轮的功能", () => {
  const { frame, point } = visible("C16-U06");
  const organs = row(frame, "所见"),
    codes = row(frame, "功能");
  assert.equal(codes[2], "?");
  const reference = organs.findIndex((s, i) => s === organs[2] && codes[i] !== "?");
  assert.notEqual(reference, -1);
  const letters = codes[reference].match(/[ABC]/g);
  choice(point, (s) => s.match(/[ABC]/g)?.join("") === letters.join(""));
});

test("16.7 按与中心的编号差独立定位远处前体", () => {
  const { frame, point } = visible("C16-U07");
  const indices = row(frame, "前体").map((s) => Number(s.match(/\d+/)[0]));
  const center = indices[row(frame, "诱导").findIndex((s) => s.includes("最强"))];
  const remote = indices.filter((i) => Math.abs(i - center) > 1);
  assert.deepEqual(remote, [3, 4, 8]);
  amount(point, remote.length, "个");
});

test("16.8 分别数甲、乙的反例，剔除没有早期信号的丙", () => {
  const { question, frame, point } = visible("C16-U08");
  const [, total, eyes] = question.match(/(\d+) 个区域中 (\d+) 个出现小眼/);
  const b = Number(question.match(/乙同样有早期信号[^，]+，(\d+) 个均无小眼/)[1]);
  assert.match(question, /丙无早期信号/);
  assert.equal(frame.items.find(([s]) => s === "无小眼")[1], total - eyes);
  amount(point, total - eyes + b, "处");
});

test("17.1 从三型计数与外地份额求本地 A 对全库的贡献", () => {
  const { frame, question, point } = visible("C17-U01");
  const [AA, Aa, aa] = ["AA", "Aa", "aa"].map((s) => row(frame, s)[0]);
  const external = Number(question.match(/(\d+)% 的配子来自另一岛/)[1]) / 100;
  const localA = (2 * AA + Aa) / (2 * (AA + Aa + aa));
  amount(point, localA * (1 - external), "");
  assert.ok(!checkPoint(point, String(Aa)));
});

test("17.2 一条杂合路径只取一个配子组合格", () => {
  const { frame, question, point } = visible("C17-U02");
  const total = Number(question.match(/每 (\d+) 人/)[1]);
  const [p, q] = frame.headers.map((s) => Number(s.split(" ")[1]));
  assert.equal(p + q, 1);
  amount(point, total * p * q, "人");
  assert.ok(!checkPoint(point, String(total * 2 * p * q)));
});

test("17.3 等权对照值不同于按两条和一条 X 加权的合并值", () => {
  const { frame, question, point } = visible("C17-U03");
  assert.match(question, /雌雄等数/);
  const [f, m] = row(frame, "第二代").map(value);
  amount(point, (100 * (f + m)) / 2, "%");
  assert.ok(!checkPoint(point, String((100 * (2 * f + m)) / 3)));
  assert.match(point.why, /拷贝数加权/);
});

test("17.4 一组都未抽到与一组至少命中一次互补", () => {
  const { frame, question, point } = visible("C17-U04");
  const p = Number(question.match(/频率为 ([\d.]+)/)[1]);
  const hitOnce = 2 * p * (1 - p),
    hitBoth = p * p;
  amount(point, 1 - hitOnce - hitBoth, "");
  const [individuals, copies] = question
    .match(/\d+ 个二倍体的 \d+ 份/)[0]
    .match(/\d+/g)
    .map(Number);
  const miss = value(frame.items.find(([label]) => label === "单份落空")[1]);
  assert.ok(Math.abs(point.answer ** individuals - miss ** copies) < 1e-12);
});

test("17.5 归一化前把各型加权贡献相加，SS 零贡献仍占选择前的份数", () => {
  const { frame, question, point } = visible("C17-U05");
  const fitness = question
    .match(/依次为 ([\d.]+)、([\d.]+)、(\d+)/)
    .slice(1)
    .map(Number);
  const chunks = ["AA", "AS", "SS"].map((name) => value(row(frame, name)[1]));
  assert.equal(
    chunks.reduce((a, b) => a + b),
    36,
  );
  assert.ok(chunks[2] > 0 && fitness[2] === 0);
  amount(
    point,
    chunks.reduce((sum, n, i) => sum + n * fitness[i], 0),
    "份",
  );
});

test("17.6 共支上的一次变化要传给它的全部后代", () => {
  const { question, frame, point } = visible("C17-U06");
  assert.match(question, /无重组/);
  assert.match(question, /只发生一次且无回复/);
  const branch = frame.rows.find(([, event]) => event.includes("新增乙"));
  const descendants = branch[2].match(/[一二三]/g);
  const observed = question.match(/丙仅见于样本(.)/)[1];
  const missing = descendants.filter((id) => id !== observed);
  assert.equal(missing.length, 1);
  choice(point, (s) => s.includes(missing[0]));
});

test("17.7 合子形成后的损失只从已配对的记录中扣", () => {
  const { question, frame, point } = visible("C17-U07");
  assert.match(question, /每次成功配对形成一个合子/);
  const paired = value(frame.items.find(([name]) => name === "配对")[1]);
  const adults = Number(question.match(/(\d+) 个合子发育至成体/)[1]);
  amount(point, paired - adults, "个");
});

test("17.8 在两个汇合点构成的树上分别追溯两对支系", () => {
  const { frame, question, point } = visible("C17-U08");
  assert.match(question, /不改变节点连接/);
  const [start, near, early] = frame.items.map(([, s]) => s);
  assert.match(start, /四足动物/);
  assert.match(near, /肺鱼/);
  assert.match(early, /腔棘鱼/);
  const paths = new Map([
    [start, [near, early]],
    [near, [near, early]],
    [early, [early]],
  ]);
  const ancestor = (other) => paths.get(early).find((n) => paths.get(other).includes(n));
  const shared = ancestor(near) === ancestor(start);
  assert.equal(ancestor(start), early);
  choice(point, (s) => /同一|相同/.test(s) === shared);
});
