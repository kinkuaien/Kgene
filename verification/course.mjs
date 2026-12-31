import fs from "node:fs";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { createRequire } from "node:module";
import katex from "katex";
import { getContent, project, release, readJSON, sources } from "../bin/content.mjs";
import { uid, pid, courseMap, serializeMap, mapFile } from "../bin/map.mjs";
import { grade, validAnswer } from "../app/grading.ts";
const atlas = getContent();
const topics = readJSON("course/topics.json");
const feedback = readJSON("course/feedback.json");
const linkedKeys = [];
let hintCount = 0,
  hintItems = 0,
  exampleValues = 0;
const index = readJSON("planning/page-index.json");
const selected = readJSON("planning/plates.json");
assert.equal(sources.length, 17);
assert.equal(project.chapters.length, sources.length);
assert.equal(readJSON("package.json").name, project.id);
const lock = readJSON("package-lock.json");
assert.equal(lock.version, readJSON("package.json").version);
assert.equal(lock.packages[""].version, lock.version);
assert.equal(lock.name, project.id);
assert(!release.includes("/") && !release.includes("\\"));
assert.match(release, /^\S+ v\d+\.\d+\.\d+$/);
assert(fs.readFileSync("README.md", "utf8").startsWith("# " + release + "\n"));
assert(
  fs
    .readFileSync("CHANGELOG.md", "utf8")
    .split("\n")
    .find((s) => s.startsWith("## "))
    ?.startsWith("## " + release + "（"),
);
const paragraphs = new Set(),
  prompts = new Set(),
  examples = new Set(),
  titles = new Set(),
  ids = [],
  numbers = [],
  keys = [];
let t = 0,
  b = 0,
  f = 0,
  c = 0,
  n = 0,
  a = 0,
  worked = 0,
  largest = 0,
  matched = 0;
function phrase(v) {
  assert.equal(typeof v, "string");
  assert(v.trim().length > 0);
  assert(
    !/(?:\ufffd|[\x00-\x08]|<script\b|<iframe\b|file:\/\/|\/Users\/|\[object Object\]|(?:\S+)@(?:\S+)\.\w{2,}|待补充|TODO|Lorem ipsum)/i.test(
      v,
    ),
    v.slice(0, 60),
  );
}
function unique(pool, value) {
  phrase(value);
  assert(!pool.has(value), "内容重复 " + value.slice(0, 68));
  pool.add(value);
}
const outside = Object.keys(index.pages);
for (const [i, s] of sources.entries()) {
  assert.equal(s.id, "C" + String(i + 1).padStart(2, "0"));
  assert.match(s.sha256, /^[a-f0-9]{64}$/);
  assert(["PPTX", "PDF"].includes(s.format));
  const list = atlas[s.id];
  let next = 1;
  for (const [j, u] of list.entries()) {
    const id = uid(s.id, j);
    ids.push(id);
    numbers.push(i + 1 + "." + (j + 1));
    assert.equal(u.start, next, id + " 页码不连续");
    assert(Number.isInteger(u.end) && u.end >= u.start && u.end <= s.count, id);
    next = u.end + 1;
    unique(titles, u.title);
    [u.goal, u.intro, u.trap, u.takeaway].forEach(phrase);
    assert(u.terms.length >= 2 && u.terms.length <= 5);
    assert.equal(new Set(u.terms.map((x) => x[0])).size, u.terms.length, id + " 重复术语");
    for (const term of u.terms) {
      assert.equal(term.length, 3);
      term.forEach(phrase);
      t++;
    }
    function verifyPages(ns) {
      assert(Array.isArray(ns) && ns.length > 0, id + " 缺少页码");
      assert.deepEqual(
        ns,
        [...new Set(ns)].sort((x, y) => x - y),
        id + " 页码顺序",
      );
      for (const n of ns)
        assert(Number.isInteger(n) && n >= u.start && n <= u.end, id + " 讲解或例题页码越界 " + n);
    }
    assert(u.blocks.length >= 3 && u.blocks.length <= 5);
    matched += new Set(u.blocks.flatMap((v) => v.pages)).size;
    for (const v of u.blocks) {
      b++;
      phrase(v.title);
      unique(paragraphs, v.body);
      assert(v.body.length > 45, id);
      verifyPages(v.pages);
      for (const tex of v.formula ?? []) {
        phrase(tex);
        const html = katex.renderToString(tex, {
          throwOnError: true,
          strict: false,
          trust: false,
          displayMode: true,
          output: "htmlAndMathml",
        });
        assert(html.includes("katex-mathml") && !html.includes("katex-error"), id + " " + tex);
        f++;
      }
      if (v.symbols) phrase(v.symbols);
    }
    const { question, steps, answer, source } = u.worked;
    unique(examples, question);
    phrase(answer);
    assert(steps.length >= 3);
    steps.forEach(phrase);
    if (source) {
      verifyPages(source);
      worked++;
    }
    const e = u.explore;
    [e.title, e.task].forEach(phrase);
    assert(e.groups.length >= 2 && e.groups.length <= 4);
    assert(e.items.length >= 4);
    for (const g of e.groups) {
      assert.equal(g.length, 2);
      g.forEach(phrase);
    }
    assert.equal(new Set(e.items.map((r) => r[1])).size, e.groups.length, id + " 归类缺一种");
    assert.equal(new Set(e.items.map((r) => r[0])).size, e.items.length, id + " 材料重复");
    for (const [text, g, why] of e.items) {
      assert(Number.isInteger(g) && !!e.groups[g], id);
      [text, why].forEach(phrase);
      a++;
    }
    assert.equal(u.questions.length, 3, id);
    for (const [qi, q] of u.questions.entries()) {
      const key = id + "/q" + qi;
      linkedKeys.push(key);
      const link = feedback[key];
      assert(link && Number.isInteger(link.block) && u.blocks[link.block - 1], key + " 未定位到讲解");
      assert(Array.isArray(link.hints) && (q.kind === "number" || !link.hints.length), key);
      const wrong = [];
      if (link.hints.length) hintItems++;
      for (const [values, message] of link.hints) {
        assert.equal(q.kind, "number", key);
        assert(Array.isArray(values) && values.length, key);
        phrase(message);
        hintCount++;
        for (const v of values) {
          assert(Number.isFinite(v) && !grade(q, String(v)), key + " 提示与正确项重合");
          assert(!wrong.some((x) => Math.abs(x - v) <= 1e-9 * Math.max(1, Math.abs(x))), key + " 重复提示");
          wrong.push(v);
          exampleValues++;
        }
      }
      unique(prompts, q.prompt);
      assert(!validAnswer(q, ""), id);
      if (q.kind === "choice") {
        c++;
        assert([3, 4].includes(q.options.length), id);
        assert.equal(new Set(q.options).size, q.options.length, id);
        assert.equal(q.feedback.length, q.options.length, id);
        assert(Number.isInteger(q.correct) && q.options[q.correct], id);
        q.options.forEach(phrase);
        q.feedback.forEach(phrase);
        if (q.options[q.correct].length >= Math.max(...q.options.map((x) => x.length))) largest++;
        q.options.forEach((_, k) => assert.equal(grade(q, "" + k), k === q.correct, id));
      } else {
        n++;
        assert.equal(q.kind, "number");
        assert(Number.isFinite(q.answer) && Number.isFinite(q.tolerance) && q.tolerance >= 0, id);
        assert.equal(typeof q.unit, "string");
        phrase(q.explanation);
        assert(grade(q, String(q.answer)) && !grade(q, String(q.answer + q.tolerance + 1)), id);
        assert(grade(q, String(Number(q.answer.toPrecision(10)))), id + " 参考答案精度不足");
      }
    }
  }
  assert.equal(next, s.count + 1, s.id + " 有未覆盖页");
  for (const h of s.hidden) assert(h > 0 && h <= s.count);
  for (const range of selected[s.id].split(" ")) {
    const ends = range.split("-").map(Number);
    assert(ends.length <= 2 && ends[0] >= 1 && ends.at(-1) <= s.count && ends[0] <= ends.at(-1));
    for (let x = ends[0]; x <= ends.at(-1); x++) keys.push(pid(s.id, x));
  }
}
assert.deepEqual(Object.keys(feedback).sort(), linkedKeys.sort());
assert.equal(hintItems, n);
assert.deepEqual(keys, outside);
assert.equal(new Set(keys).size, keys.length);
let bytes = 0;
for (const key of keys) {
  const [offset, size] = index.pages[key];
  assert.equal(offset, bytes, key);
  assert(size > 256 && size % 4 === 0);
  bytes += size;
}
assert.equal(bytes, index.size);
assert.match(index.digest, /^[a-f0-9]{64}$/);
const covered = new Set();
for (const { title, guide, path, refs } of topics) {
  [title, guide].forEach(phrase);
  const route = path.split(" ");
  assert.equal(new Set(route).size, route.length);
  for (const num of route) {
    assert(numbers.includes(num), num);
    covered.add(num);
  }
  for (const [doc, ns] of refs) {
    const last = [0, 10, 22, 18][doc];
    assert(last);
    for (const r of ns.split("、")) {
      const span = r.split("–").map(Number);
      assert(span[0] > 0 && span.at(-1) <= last && span[0] <= span.at(-1));
    }
  }
}
assert.deepEqual(covered, new Set(numbers));
assert.equal(fs.readFileSync(mapFile, "utf8"), serializeMap(courseMap()), "请运行 npm run map 后核对页码");
const expected = {
  pages: 1408,
  units: 118,
  images: 1184,
  blocks: 511,
  terms: 453,
  questions: 354,
  numbers: 171,
  activities: 617,
  formulas: 103,
  adapted: 34,
  topics: 17,
};
const actual = {
  pages: sources.reduce((a, s) => a + s.count, 0),
  units: ids.length,
  images: keys.length,
  blocks: b,
  terms: t,
  questions: c + n,
  numbers: n,
  activities: a,
  formulas: f,
  adapted: worked,
  topics: topics.length,
};
assert.deepEqual(actual, expected);
const registry = await build({
  entryPoints: ["labs/index.tsx"],
  jsx: "automatic",
  bundle: true,
  platform: "node",
  format: "cjs",
  write: false,
  packages: "external",
});
const exports = {};
new Function("require", "module", registry.outputFiles[0].text)(createRequire(import.meta.url), exports);
const models = exports.exports.models;
assert.deepEqual(Object.keys(models).sort(), [...ids].sort(), "演示与单元不匹配");
assert.equal(new Set(Object.values(models)).size, ids.length, "重复演示");
console.log(release, JSON.stringify(actual));
console.log(
  linkedKeys.length,
  "道题关联考点",
  hintItems,
  "道数值题",
  hintCount,
  "条错答提示",
  exampleValues,
  "个匹配值",
);
console.log(
  matched,
  "页直接关联到讲解段落，其余按所在小节索引。全部演示唯一。最长或并列最长的正确选项",
  largest,
  "/",
  c,
);
