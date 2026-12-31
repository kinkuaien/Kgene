import { investigations } from "../app/explorations.ts";
const formulaCount = (base, prefix = "") =>
  base + investigations.filter((s) => s.formula && s.key.startsWith(prefix)).length + " 组公式";
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { getContent, release, readJSON } from "../bin/content.mjs";
import { serve } from "../bin/serve.mjs";
const args = new Set(process.argv.slice(2));
const preview = args.has("--preview");
const sourceFile = path.resolve("outputs", release, release + ".html");
const smallFile = path.resolve("outputs/light", release, release + ".html");
const dir = "output/qa";
fs.mkdirSync(dir, { recursive: true });
const data = getContent(),
  questions = Object.values(data).flatMap((a) => a.flatMap((u) => u.questions));
const btn = (root, name) => root.getByRole("button", { name, exact: typeof name === "string" });
const waitText = (p, selector, text) =>
  p.waitForFunction(([s, t]) => document.querySelector(s)?.textContent.includes(t), [selector, text]);
const setRoute = async (p, url) => {
  const goal = "#/" + url;
  await p.evaluate((h) => (location.hash = h), goal);
  await p.waitForFunction((h) => document.querySelector(".learning")?.dataset.path === h, goal);
};
const errors = [];
const sourcePages = Object.keys(readJSON("planning/page-index.json").pages);
const track = (p) => {
  p.setDefaultTimeout(9500);
  p.on("pageerror", (e) => errors.push(e.message.slice(0, 240)));
  p.on("request", (r) => {
    if (!/^(?:about:|blob:|data:|file:|http:\/\/127\.0\.0\.1:)/.test(r.url()))
      errors.push("unexpected request: " + r.url().slice(0, 60));
  });
  p.on("console", (m) => {
    if (m.type() === "error" && !/404 \(Not Found\)|ServiceWorker|Service Worker/.test(m.text()))
      errors.push(m.text().slice(0, 250));
  });
  return p;
};
async function open(ctx, url) {
  const p = track(await ctx.newPage());
  await p.goto(url, { timeout: 45000, waitUntil: "domcontentloaded" });
  await p.locator(".learning").waitFor({ timeout: 23000 });
  return p;
}
async function dismiss(p) {
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "detached" });
}
async function find(p, text) {
  await p.keyboard.press("Control+k");
  const search = p.getByRole("searchbox");
  await search.waitFor();
  await search.fill(text);
  const hits = p.locator("dialog .list-item");
  await hits.first().waitFor();
  return hits;
}
async function save(p) {
  await btn(p, "学习设置").click();
  const [download] = await Promise.all([p.waitForEvent("download"), btn(p, "导出记录").click()]);
  const result = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
  assert.equal(download.suggestedFilename(), release + ".json");
  assert.equal(result.app, "Kgene");
  await dismiss(p);
  return result;
}
async function answer(p, correct, root = ".quiz") {
  const form = p.locator(root);
  const text = await form.locator("h2").textContent();
  const current = questions.find((v) => v.prompt === text);
  assert(current, text);
  if (current.kind === "choice")
    await form
      .locator(".choices button")
      .nth((current.correct + (correct ? 0 : 1)) % current.options.length)
      .click();
  else await form.locator("input").fill(String(current.answer + (correct ? 0 : 1000)));
  await form.locator("button[type=submit]").click();
  await form.locator(correct ? ".feedback.right" : ".feedback.wrong").waitFor();
  return current;
}
async function verifyReader(p, images) {
  await p.locator(".source-trigger").click();
  await p.locator(".reader-controls select").selectOption("C05-P042");
  await waitText(p, ".page-meta", "C05-P042");
  await waitText(p, ".reader-correction", "5,318");
  if (images) {
    await p.waitForFunction(() => document.querySelector(".slide img")?.naturalWidth > 1000);
    await btn(p, "放大").click();
    await waitText(p, ".reader-controls", "125%");
    await btn(p, "适合窗口").click();
    await waitText(p, ".reader-controls", "100%");
    await p.locator(".reader-controls select").selectOption("C05-P001");
    await p.locator(".no-slide").waitFor();
    await p.getByRole("checkbox", { name: "只看有图页" }).check();
    assert.equal(
      await p.locator(".reader-controls option").count(),
      sourcePages.filter((k) => k.startsWith("C05")).length,
    );
    await p.waitForFunction(() => document.querySelector(".slide img")?.naturalWidth > 1000);
  } else await p.locator(".no-slide").waitFor();
  await dismiss(p);
}
async function study(b, url) {
  const ctx = await b.newContext({
    viewport: { width: 1366, height: 900 },
    locale: "zh-CN",
    reducedMotion: "reduce",
  });
  const p = await open(ctx, url);
  try {
    const dialog = p.locator("dialog");
    await waitText(p, "h1", "遗传与变异");
    assert.equal(await p.locator(".chapter-name").count(), 17);
    assert.equal(await p.locator(".chapter-parts button").count(), 118);
    await waitText(p, ".controls", "25%");
    await btn(p, "试试 Aa × aa").click();
    await waitText(p, ".controls", "50%");
    await btn(p, "试试 AA × aa").click();
    await waitText(p, ".controls", "100%");
    await p.locator(".experiment .reset").click();
    await p.locator(".pea-children button").first().click();
    await waitText(p, ".pea-interp", "两份都是 A");
    await btn(p, "收藏本节").click();
    await btn(p, "单元笔记").click();
    await p.getByRole("textbox", { name: "我的笔记" }).fill("复习时先数遗传组合。");
    await btn(dialog, "保存笔记").click();
    await btn(p, "我的学习").click();
    await waitText(p, "dialog .list-item", "遗传与变异");
    await btn(dialog, "笔记").click();
    await waitText(p, "dialog .list-item", "先数遗传组合");
    await dismiss(p);
    await btn(p.locator(".lesson-tabs"), "随堂练习").click();
    await btn(p, "提交答案").click();
    await waitText(p, ".quiz [role=alert]", "请先选择");
    await answer(p, false);
    await btn(p, "再试一次").click();
    await answer(p, true);
    await btn(p, "下一题").click();
    await p.locator(".entry input").fill("1/0");
    await btn(p, "提交答案").click();
    await p.locator(".quiz [role=alert]").waitFor();
    await p.locator(".entry input").fill("２００／２");
    await btn(p, "提交答案").click();
    await p.locator(".feedback.right").waitFor();
    await btn(p, "下一题").click();
    await answer(p, true);
    await waitText(p, ".progress", "1 / 118");
    await btn(p, "我的学习").click();
    await btn(dialog, "错题").click();
    await waitText(p, "dialog .list-item", "已订正");
    await dismiss(p);
    await btn(p, "完成本节").click();
    await waitText(p, "h1", "学说");
    await p.goBack();
    await waitText(p, "h1", "遗传与变异");
    await p.goForward();
    await waitText(p, "h1", "学说");
    const term = await find(p, "conditional probability");
    await term.filter({ hasText: "条件概率" }).first().click();
    await waitText(p, ".glossary [data-found]", "条件概率");
    await p.waitForFunction(
      () => document.querySelector(".glossary [data-found]")?.getBoundingClientRect()?.top < innerHeight,
    );
    await p.reload();
    await waitText(p, ".glossary [data-found]", "条件概率");
    await btn(p.locator(".lesson-tabs"), "互动演示").click();
    await btn(p, "只看平滑").click();
    await waitText(p, ".genotype-list", "2 / 3");
    assert.equal(await p.locator(".punnett button.excluded").count(), 1);
    await btn(p, "再抽一批").click();
    await waitText(p, ".exp-footer", "第 2 次");
    await btn(p.getByRole("group", { name: "母本基因型" }), "aa").click();
    await btn(p.getByRole("group", { name: "父本基因型" }), "aa").click();
    await btn(p, "只看平滑").click();
    await waitText(p, ".genotype-list", "无法定义");
    for (const [s, text] of [
      ["Hardy-Weinberg", "平衡"],
      ["卡方", "χ²"],
      ["例 2.3", "例 2.3"],
      ["5.4", "三点测交"],
      ["三点测交", "5.4"],
    ]) {
      const list = await find(p, s);
      assert.ok((await list.first().innerText()).includes(text), s + " " + (await list.first().innerText()));
      await dismiss(p);
    }
    await p.keyboard.press("Control+k");
    await btn(dialog, "公式速查").click();
    await waitText(p, "dialog .subtle", formulaCount(82));
    await dialog.getByLabel("检索章节").selectOption("C05");
    await waitText(p, "dialog .subtle", formulaCount(14, "C05-"));
    await p.getByRole("searchbox").fill("5.4");
    await waitText(p, "dialog .subtle", formulaCount(2, "C05-U04/"));
    const formula = p.locator("dialog .lookup").first();
    await btn(formula, /展开 3 式/).click();
    await formula.locator(".symbols").waitFor();
    assert.equal(await formula.locator("math").count(), 3);
    await btn(formula, "查看讲解").click();
    await waitText(p, ".section[data-found]", "每一区都计入双交换");
    await p.keyboard.press("Control+k");
    await btn(dialog, "找练习").click();
    await waitText(p, "dialog .subtle", "354 道练习");
    await dialog.getByLabel("检索章节").selectOption("C05");
    await waitText(p, "dialog .subtle", "21 道练习");
    await p.getByRole("searchbox").fill("5.4");
    await waitText(p, "dialog .subtle", "3 道练习");
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => location.hash === "#/C05-U04/3/1");
    await find(p, "C05-P042");
    await p.keyboard.press("Enter");
    await waitText(p, ".page-meta", "C05-P042");
    await p.locator(".reader-topics button").first().click();
    await p.locator(".section[data-found]").waitFor();
    await btn(p.locator(".lesson-tabs"), "例题推演").click();
    await p.locator(".draft textarea").fill("先合并互惠类");
    await btn(p, "查看第一步").click();
    assert.equal(await p.locator(".walk-row").count(), 1);
    await btn(p, "完整解答").click();
    await waitText(p, ".conclusion", "5318");
    await verifyReader(p, false);
    await btn(p, "复习与自测").click();
    await btn(dialog, "专题").click();
    assert.equal(await dialog.locator(".scope option").count(), 17);
    await dialog.locator(".scope select").selectOption("topic-4");
    await dialog.locator(".topic-guide summary").click();
    await waitText(p, "dialog .topic-guide", "5–8");
    await btn(dialog, "术语翻卡").click();
    await dialog.locator(".flash").click();
    await dialog.locator(".flash strong").waitFor();
    await btn(dialog, "再想一次").click();
    await btn(dialog, "记住了").click();
    await waitText(p, ".review-stats", "记住 1 /");
    await btn(dialog, "打乱").click();
    await dialog.getByRole("checkbox", { name: "先看英文" }).check();
    assert.equal(await dialog.locator(".flash b").getAttribute("lang"), "en");
    await btn(dialog, "自测").click();
    await btn(dialog, /^只算数值题 /).click();
    await btn(dialog, /^开始自测/).click();
    const ids = new Set();
    for (let j = 0; j < 5; j++) {
      const tag = await dialog.locator(".round-tag").innerText();
      assert(!ids.has(tag));
      ids.add(tag);
      const entry = await answer(p, !!j, "dialog .quiz");
      assert.equal(entry.kind, "number");
      await btn(dialog, j === 4 ? "查看本轮结果" : "下一题").click();
    }
    await waitText(p, ".round-result", "答错 1 题");
    await btn(dialog, "只重做本轮错题").click();
    await answer(p, true, "dialog .quiz");
    await btn(dialog, "查看本轮结果").click();
    await waitText(p, ".round-result", "答错 0 题");
    await btn(dialog, "重新选题").click();
    await btn(dialog, "章节").click();
    await dialog.locator(".scope select").selectOption("all");
    await btn(dialog, /^待订正 0$/)
      .first()
      .click();
    await waitText(p, "dialog .empty", "没有待订正");
    await dismiss(p);
    await btn(p, "学习设置").click();
    await btn(dialog, "大号").click();
    await dismiss(p);
    const saved = await save(p);
    assert.equal(saved.size, 1.2);
    assert.equal(saved.notes["C01-U01"], "复习时先数遗传组合。");
    assert(saved.done.includes("C01-U01"));
    assert(saved.saved.includes("C01-U01"));
    assert.equal(Object.keys(saved.responses).length, 8);
    assert(saved.responses["C01-U01/q0"].correct && saved.responses["C01-U01/q0"].tries === 2);
    await p.reload();
    await waitText(p, ".progress", "1 / 118");
    await setRoute(p, "C01-U01/0");
    assert.equal(await btn(p, "收藏本节").getAttribute("aria-pressed"), "true");
    await btn(p, "单元笔记").click();
    assert.equal(await dialog.locator("textarea").inputValue(), saved.notes["C01-U01"]);
    await dismiss(p);
    console.log("学习路径、条件概率、资料定位、翻卡、专题自测、判题、错题、笔记与备份通过。");
    return saved;
  } catch (err) {
    await p.screenshot({ path: dir + "/study-failure.png" }).catch(() => {});
    console.error(
      "出错位置",
      p.url().split("#").at(-1),
      (await p.locator("dialog").allTextContents()).join("").slice(0, 180),
    );
    throw err;
  } finally {
    await ctx.close();
  }
}

async function backup(b, url, source) {
  const ctx = await b.newContext({
    locale: "zh-CN",
    viewport: { width: 1152, height: 850 },
    reducedMotion: "reduce",
  });
  try {
    const p = await open(ctx, url);
    await btn(p, "单元笔记").click();
    await p.getByRole("textbox", { name: "我的笔记" }).fill("另一台设备上记录的想法");
    await btn(p, "保存笔记").click();
    await btn(p, "学习设置").click();
    const input = p.locator("dialog input[type=file]");
    const load = (obj) =>
      input.setInputFiles({
        name: "test.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(obj)),
      });
    for (const invalid of [
      { ...source, app: "Kstat" },
      { ...source, notes: { bad: "invalid" } },
      { ...source, responses: { "C01-U01/q0": { ...source.responses["C01-U01/q0"], correct: false } } },
    ]) {
      await load(invalid);
      await waitText(p, "dialog", "记录无效");
      assert.equal(await btn(p, "确认合并").count(), 0);
    }
    await load(source);
    await btn(p, "确认合并").click();
    await waitText(p, "dialog", "已合并学习记录");
    await dismiss(p);
    const saved = await save(p);
    assert.equal(saved.notes["C01-U01"], "另一台设备上记录的想法\n\n" + source.notes["C01-U01"]);
    assert.deepEqual(saved.responses, source.responses);
    assert.deepEqual(saved.saved, source.saved);
    assert.deepEqual(saved.done, source.done);
    await btn(p, "学习设置").click();
    await load(source);
    await btn(p, "确认合并").click();
    await dismiss(p);
    assert.deepEqual((await save(p)).notes, saved.notes);
    await p.reload();
    await waitText(p, ".progress", "1 / 118");
    const other = await open(ctx, url);
    await btn(other, "收藏本节").click();
    await other.waitForFunction(async () => {
      const req = indexedDB.open("Genetics");
      return await new Promise((resolve, reject) => {
        req.onsuccess = () => {
          const db = req.result;
          const r = db.transaction("saved").objectStore("saved").get("Genetics.learn.v1");
          r.onsuccess = () => {
            resolve(!JSON.parse(r.result).saved.length);
            db.close();
          };
          r.onerror = reject;
        };
        req.onerror = reject;
      });
    });
    await btn(p, "下一节").first().click();
    await waitText(p, ".save-error", "其他窗口已保存进度");
    await other.reload();
    assert.equal(await btn(other, "收藏本节").getAttribute("aria-pressed"), "false");
    console.log("跨设备合并、重复合并、无效记录拒绝、窗口冲突保护通过。");
  } finally {
    await ctx.close();
  }
}

async function offline(b, url, full) {
  const ctx = await b.newContext({
    locale: "zh-CN",
    viewport: { width: 1230, height: 850 },
    reducedMotion: "reduce",
  });
  try {
    const p = await open(ctx, url + "#/C05-U04/0");
    await p.waitForFunction(
      () => document.querySelector(".offline-state")?.textContent.includes("可离线学习"),
      null,
      { timeout: 31000 },
    );
    if (full) {
      await p.locator(".source-trigger").click();
      const input = p.locator("dialog input[type=file]");
      await input.setInputFiles({
        name: "bad.html",
        mimeType: "text/html",
        buffer: Buffer.from("<html></html>"),
      });
      await waitText(p, "dialog [role=status]", "本版完整的离线 HTML");
      await input.setInputFiles(sourceFile, { timeout: 90000 });
      await p.waitForFunction(() => document.querySelector(".slide img")?.naturalWidth > 1000, null, {
        timeout: 90000,
      });
      await dismiss(p);
    }
    await ctx.setOffline(true);
    await p.reload({ waitUntil: "domcontentloaded" });
    await waitText(p, "h1", "三点测交");
    await verifyReader(p, full);
    await setRoute(p, "C17-U04/0");
    await btn(p, "再抽一次").click();
    await waitText(p, ".chart", "第 2 组");
    await btn(p, "收藏本节").click();
    if (full) {
      await btn(p, "学习设置").click();
      await btn(p, "移除已导入的原页").click();
      await btn(p, /确认仅移除/).click();
      await waitText(p, "dialog", "已移除此浏览器内的原页副本");
      await dismiss(p);
      await setRoute(p, "C05-U04/0");
      await verifyReader(p, false);
      assert((await save(p)).saved.includes("C17-U04"));
    }
    console.log("断网刷新、缓存校验、跨章操作" + (full ? "、本机原页导入和移除" : "") + "通过。");
  } finally {
    await ctx.close();
  }
}
async function localPage(b, full) {
  const ctx = await b.newContext({
    locale: "zh-CN",
    viewport: { width: 1320, height: 915 },
    reducedMotion: "reduce",
    offline: true,
  });
  try {
    const p = await open(ctx, pathToFileURL(full ? sourceFile : smallFile).href + "#/C05-U04/0");
    await waitText(p, "h1", "三点测交");
    await waitText(p, ".offline-state", "本地课程");
    await verifyReader(p, full);
    if (full) {
      for (const ch of Object.keys(data)) {
        const ids = sourcePages.filter((k) => k.startsWith(ch));
        await setRoute(p, ch + "-U01/0");
        await p.locator(".source-trigger").click();
        for (const id of [ids[0], ids.at(-1)]) {
          await p.locator(".reader-controls select").selectOption(id);
          await p.waitForFunction(
            (k) =>
              document.querySelector(".page-meta")?.textContent.includes(k) &&
              document.querySelector(".slide img")?.naturalWidth > 1000,
            id,
          );
        }
        await dismiss(p);
      }
    }
    await setRoute(p, "C02-U03/0");
    await btn(p, "只看平滑").click();
    await waitText(p, ".genotype-list", "2 / 3");
    await btn(p, "收藏本节").click();
    await p.reload({ timeout: 35000 });
    await waitText(p, "h1", "分离定律");
    assert.equal(await btn(p, "收藏本节").getAttribute("aria-pressed"), "true");
    console.log(full ? "个人版 17 章首尾选图" : "轻量版无图索引", "文件直开、断网学习、重启读档通过。");
  } finally {
    await ctx.close();
  }
}

async function continuity(b, url) {
  const opts = { locale: "zh-CN", viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" };
  const ctx = await b.newContext(opts),
    other = await b.newContext(opts);
  const p = await open(ctx, url + "#/C05-U04/0");
  try {
    const dialog = p.locator("dialog"),
      tab = (name) => btn(p.locator(".lesson-tabs"), name).click();
    const input = p.locator(".entry input");
    await btn(p.getByRole("group", { name: "哪个标记在中间？" }), "cv").click();
    await waitText(p, ".exp-footer", "ec — cv — ct");
    await p.locator(".extra-challenge summary").click();
    await tab("随堂练习");
    await btn(p, "第 2 题").click();
    await input.fill("12/");
    await tab("例题推演");
    await p.locator(".draft textarea").fill("每段都计入双交换");
    await btn(p, "查看第一步").click();
    await tab("互动演示");
    await waitText(p, ".exp-footer", "ec — cv — ct");
    assert(await p.locator(".extra-challenge").evaluate((x) => x.open));
    await tab("随堂练习");
    assert.equal(await input.inputValue(), "12/");
    await p.reload();
    assert.equal(await input.inputValue(), "12/");
    await input.fill("12");
    await btn(p, "提交答案").click();
    await waitText(p, ".reason-hint", "只计了");
    await p.locator(".reason-lesson summary").click();
    await waitText(p, ".reason-lesson", "每一区都计入双交换");
    await btn(p, "全部展开").click();
    assert.equal(await p.locator(".reason-lesson math").count(), 3);
    await btn(p, "复习讲解").click();
    await waitText(p, ".section[data-found]", "每一区都计入双交换");
    await tab("随堂练习");
    await btn(p, "再试一次").click();
    await p.reload();
    assert.equal(await input.inputValue(), "");
    await input.fill("13");
    await btn(p, "提交答案").click();
    await p.locator(".feedback.right").waitFor();
    await btn(p, "我的学习").click();
    await btn(dialog, "草稿").click();
    await dialog.locator(".list-item").filter({ hasText: "三点测交" }).first().click();
    assert.equal(await p.locator(".draft textarea").inputValue(), "每段都计入双交换");
    assert.equal(await p.locator(".walk-row").count(), 1);
    await btn(p, "单元笔记").click();
    await dialog.locator("textarea").fill("保留这段");
    await p.keyboard.press("Escape");
    await waitText(p, "dialog [role=alert]", "还没有保存");
    await btn(dialog, "继续编辑").click();
    assert.equal(await dialog.locator("textarea").inputValue(), "保留这段");
    await btn(dialog, "保存笔记").click();
    await btn(p, "单元笔记").click();
    await dialog.locator("textarea").fill("不要写入");
    await btn(dialog, "关闭").click();
    await btn(dialog, "放弃修改").click();
    const read = await save(p);
    assert.equal(read.notes["C05-U04"], "保留这段");
    assert.equal(read.responses["C05-U04/q1"].tries, 2);
    await btn(p, "收藏本节").click();
    await btn(p, "复习与自测").click();
    await dialog.locator(".scope select").selectOption("saved");
    await waitText(p, ".scope-counts", "未作答 2");
    await btn(dialog, "自测").click();
    await btn(dialog, /^曾经答错 1/).click();
    await btn(dialog, /开始自测 · 1/).waitFor();
    await dialog.locator(".scope select").selectOption("all");
    await btn(dialog, /^只算数值题 /).click();
    await btn(dialog, /^开始自测/).click();
    const prompt = await dialog.locator(".quiz h2").innerText();
    await dialog.locator(".entry input").fill("7/");
    await dismiss(p);
    await p.reload();
    await btn(p, "复习与自测").click();
    await btn(dialog, "继续自测").click();
    assert.equal(await dialog.locator(".quiz h2").innerText(), prompt);
    assert.equal(await dialog.locator(".entry input").inputValue(), "7/");
    await answer(p, true, "dialog .quiz");
    await dismiss(p);
    const first = await save(p);
    assert(first.round.feedback && first.round.picks.length === 1);
    const key = first.round.keys[0];
    await p.reload();
    await btn(p, "复习与自测").click();
    await btn(dialog, "自测").click();
    await btn(dialog, /^开始自测/).click();
    await btn(dialog, /^确认替换/).waitFor();
    await btn(dialog, "取消").click();
    await btn(dialog, "继续自测").click();
    await dialog.locator(".feedback.right").waitFor();
    assert.equal(await dialog.locator("button[type=submit]").count(), 0);
    await btn(dialog, "下一题").click();
    await waitText(p, ".round-score", "第 2 / 5 题");
    await dialog.locator(".entry input").fill("5/");
    await dismiss(p);
    const backup = await save(p);
    assert.equal(backup.responses[key].tries, first.responses[key].tries);
    // A different device must restore the same set in the same order and the unfinished fraction.
    const q = await open(other, url);
    await btn(q, "学习设置").click();
    await q.locator("dialog input[type=file]").setInputFiles({
      name: "progress.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await btn(q, "确认合并").click();
    await waitText(q, "dialog", "已合并学习记录");
    await dismiss(q);
    const imported = await save(q);
    assert.deepEqual(imported.round, backup.round);
    assert.deepEqual(imported.solutions, backup.solutions);
    await btn(q, "复习与自测").click();
    await btn(q, "继续自测").click();
    assert.equal(await q.locator("dialog .entry input").inputValue(), "5/");
    await btn(q, "结束本轮").click();
    await waitText(q, ".round-result", "已答 1 / 5");
    await dismiss(q);
    assert.equal((await save(q)).round, null);
    console.log("续学、半个分数、例题步骤、跨页演示、笔记保护、错因提示、收藏选题、自测暂停与跨设备续做通过。");
  } catch (e) {
    await p.screenshot({ path: dir + "/resume-failure.png" }).catch(() => {});
    throw e;
  } finally {
    await other.close();
    await ctx.close();
  }
}

async function mobile(b, url) {
  const ctx = await b.newContext({
    locale: "zh-CN",
    viewport: { width: 360, height: 800 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  const p = await open(ctx, url);
  try {
    const dialog = p.locator("dialog");
    const nav = btn(p, "课程目录");
    await nav.tap();
    await p.locator(".sidebar").waitFor();
    await p.locator(".chapter-name").nth(16).tap();
    const selected = p.locator("#units-C17 button").nth(3);
    await selected.tap();
    await waitText(p, "h1", "漂变");
    assert(!(await p.locator(".sidebar").isVisible()));
    await btn(p, "再抽一次").tap();
    await waitText(p, ".chart", "第 2 组");
    await nav.tap();
    await btn(p, "复习与自测").tap();
    await btn(dialog, "专题").tap();
    assert((await dialog.locator(".scope select").boundingBox()).height > 40);
    await btn(dialog, "自测").tap();
    await btn(dialog, /开始自测/).tap();
    await answer(p, true, "dialog .quiz");
    await btn(dialog, "结束本轮").tap();
    await waitText(p, ".round-result", "已答 1 / 5");
    await btn(dialog, "关闭").tap();
    await btn(p, "收起目录").tap();
    await btn(p, "搜索课程").tap();
    await btn(dialog, "公式速查").tap();
    await waitText(p, "dialog .subtle", formulaCount(82));
    assert(await dialog.locator(".dialog-body").evaluate((el) => el.scrollWidth <= el.clientWidth + 2));
    await btn(dialog, "全部").tap();
    await p.getByRole("searchbox").fill("C05-P042");
    await p.locator("dialog .list-item").first().tap();
    await waitText(p, ".page-meta", "C05-P042");
    await btn(dialog, "下一页课件").tap();
    await waitText(p, ".page-meta", "C05-P043");
    await btn(dialog, "关闭").tap();
    await p.setViewportSize({ width: 1024, height: 768 });
    await p.locator(".sidebar").waitFor();
    assert.equal(await p.locator(".chapter-parts [aria-current=page]").count(), 1);
    console.log("触屏目录、跨章、专题、提前交卷、原页翻页、横竖屏切换通过。");
  } finally {
    await ctx.close();
  }
}
const server = await serve(0, preview ? ".local/preview" : "dist");
const full = !preview && fs.existsSync(sourceFile) && !args.has("--light");
if (args.has("--full")) assert(full && fs.existsSync(smallFile), "请先构建轻量版与个人版");
try {
  for (const engine of args.has("--chrome")
    ? [chromium]
    : args.has("--webkit")
      ? [webkit]
      : [chromium, webkit]) {
    const b = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    try {
      console.log(engine.name(), b.version());
      if (!args.has("--files")) await continuity(b, server.url);
      if (args.has("--continuity")) continue;
      if (!args.has("--files")) {
        const saved = await study(b, server.url);
        await backup(b, server.url, saved);
        await mobile(b, server.url);
        await offline(b, server.url, full);
      }
      if (!preview) {
        await localPage(b, false);
        if (full) await localPage(b, true);
      }
    } finally {
      await b.close();
    }
  }
  console.log("捕获运行错误", errors.length);
  assert.deepEqual(errors, []);
} finally {
  server.stop();
}
