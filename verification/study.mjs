// Offline end-to-end checks for the additional study paths. Optional local
// files exercise migration and the PDF picker without embedding any books.
import { chromium, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { release, readJSON } from "../bin/content.mjs";
import { drillIds, drillKeys, buildDrill } from "../app/drills.ts";
import { btn, dialog, wait, openSide, dismiss, backup, importRecord } from "./learning-record.mjs";
const args = new Set(process.argv.slice(2));
const { books, units: references } = readJSON("course/readings.json");
const edition = pathToFileURL("outputs/light/" + release + "/" + release + ".html").href;
const dest = "output/playwright";
fs.mkdirSync(dest, { recursive: true });
const server = await serve(0, "dist");
const next = async (p, key) => {
  const hash = "#/" + key;
  await p.evaluate((h) => {
    location.hash = h;
  }, hash);
  await p.waitForFunction((h) => document.querySelector(".learning")?.dataset.path === h, hash);
};
async function capture(p, slug) {
  const root = dialog(p);
  const overflow = await p.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll(
      ".scroll,.paper,.dialog-main,.dialog-body,.reading-list,.study-overview,.drill,.deck,.entry,.flash,.review-body",
    )) {
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
        out.push([el.className, el.scrollWidth, el.clientWidth]);
    }
    return out;
  });
  assert.deepEqual(overflow, [], slug + " " + JSON.stringify(overflow));
  if (await root.isVisible())
    assert(await root.evaluate((x) => x.contains(document.activeElement)), "弹窗内键盘焦点 " + slug);
  if (args.has("--shots") && (!slug.startsWith("drill-") || /C02-U03|C05-U04|C11-U03|C17-U04/.test(slug)))
    await p.screenshot({ path: dest + "/" + slug + "-" + p.viewportSize().width + ".png" });
}
async function getPage(browser, url, width) {
  const ctx = await browser.newContext({
    locale: "zh-CN",
    reducedMotion: "reduce",
    viewport: { width, height: width >= 1000 ? 910 : 815 },
    hasTouch: width < 700,
    acceptDownloads: true,
    serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (!/^(?:about:|blob:|data:|file:|http:\/\/127\.0\.0\.1:)/.test(r.url())) errors.push("external request");
  });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator(".learning").waitFor();
  return page;
}
const errors = [];
async function migration(browser) {
  if (!process.env.OLD_EDITION) return;
  const p = await getPage(browser, pathToFileURL(process.env.OLD_EDITION).href + "#/C05-U04/3/1", 1250);
  try {
    await btn(p, "收藏本节").click();
    await btn(p, "单元笔记").click();
    await dialog(p).getByRole("textbox").fill("旧版记录核对");
    await btn(dialog(p), "保存笔记").click();
    await p.locator(".entry input").fill("13");
    await btn(p, "提交答案").click();
    await p.locator(".feedback.right").waitFor();
    const data = await backup(p, true);
    assert.equal(data.notes["C05-U04"], "旧版记录核对");
    assert.equal(data.position, "#/C05-U04/3/1");
    await p.goto(edition);
    await p.locator(".learning").waitFor();
    const q = await getPage(browser, server.url, 1280);
    try {
      await importRecord(q, data);
      await dialog(q).locator(".imported-stop").click();
      await dialog(q).waitFor({ state: "hidden" });
      await q.waitForFunction((hash) => location.hash === hash, data.position);
      await q.locator(".feedback.right").waitFor();
      const record = await backup(q);
      assert.deepEqual(record.saved, data.saved);
      assert.deepEqual(record.responses, data.responses);
      assert.equal(record.notes["C05-U04"], data.notes["C05-U04"]);
      assert.equal(record.places["C05-U04/3"].to, data.position);
      assert.deepEqual(record.terms, {});
      await q.reload();
      await q.locator(".learning").waitFor();
      assert.deepEqual((await backup(q)).responses, data.responses);
      console.log("真实旧版导出、跨来源导入、笔记收藏题目位置与重启读档通过");
    } finally {
      await q.context().close();
    }
  } finally {
    await p.context().close();
  }
}
async function previousDrill(browser, file, version) {
  if (!file) return;
  const old = await getPage(browser, pathToFileURL(file).href + "#/C05-U04/2", 1280);
  try {
    await old.locator(".case textarea").fill("先合并两种双交换");
    await btn(old, "查看第一步").click();
    await next(old, "C05-U04/2/drill");
    await old.locator(".drill input").fill("１３／");
    const prompt = await old.locator(".drill form p").first().innerText();
    const data = await backup(old, false, version);
    const p = await getPage(browser, server.url, 1280);
    try {
      await importRecord(p, data);
      await dialog(p).locator(".imported-stop").click();
      await p.locator(".drill .problem-prompt").first().waitFor();
      assert.equal(await p.locator(".drill .problem-prompt").first().innerText(), prompt);
      assert.equal(await p.locator(".drill input").inputValue(), "１３／");
      const d = data.drills["C05-U04"];
      const q = buildDrill("C05-U04", d.seed);
      await p.locator(".drill input").fill(q.pitfalls[1][0].toFixed(2));
      await btn(p, "核对答案").click();
      await wait(p, ".drill-tip", "只算了一次");
      assert.equal(await p.locator(".proof").count(), 0);
      await btn(p, "再算一次").click();
      await p.locator(".drill input").fill(q.answer.toFixed(2));
      await btn(p, "核对答案").click();
      await p.locator(".drill .feedback.right").waitFor();
      const proof = p.locator(".proof .data-figure");
      await proof.locator("button").last().click();
      assert.equal(await proof.locator("button[aria-pressed=true]").count(), 1);
      assert.equal(await p.locator(".proof .replay-steps button[aria-pressed=true]").textContent(), "结果");
      await next(p, "C05-U04/2");
      assert.equal(await p.locator("#case-draft").inputValue(), "先合并两种双交换");
      assert.equal(await p.locator(".walk-timeline [aria-current=step]").textContent(), "1");
      const restored = await backup(p);
      assert.equal(restored.drills["C05-U04"].seed, d.seed);
      assert.deepEqual(restored.responses, {});
      console.log(version, "实际备份迁移、原题种子、推演位置、错因提示和复算通过");
    } finally {
      await p.context().close();
    }
  } finally {
    await old.context().close();
  }
}
async function previousGuide(browser) {
  if (!process.env.GUIDED_EDITION) return;
  const key = "C05-U04",
    hash = "#/" + key + "/2/drill";
  const p = await getPage(browser, pathToFileURL(process.env.GUIDED_EDITION).href + hash, 1024);
  try {
    const prompt = await p.locator(".problem-prompt").innerText();
    const original = await backup(p, false, "Kgene v0.5.0");
    const q = buildDrill(key, original.drills[key].seed);
    assert.equal(q.prompt, prompt);
    await p.locator(".guide-toggle").click();
    // v0.5.0 moves focus to the question on the next animation frame.
    await p.locator(".guide-question:focus").waitFor();
    await p.locator(".guide-input").fill(String(q.guide[0].answer));
    assert.equal(await p.locator(".guide-input").inputValue(), String(q.guide[0].answer));
    await btn(p, "核对这步").click();
    await p.locator(".guide-response[data-status=right]").waitFor();
    await btn(p, "继续下一步").click();
    await p.locator(".guide-question:focus").waitFor();
    await p.locator(".guide-input").fill("６／");
    await p.locator(".final-response input").fill("３／");
    const data = await backup(p, false, "Kgene v0.5.0");
    assert.equal(data.studies, undefined);
    const page = await getPage(browser, server.url, 1024);
    try {
      await importRecord(page, data);
      await dialog(page).locator(".imported-stop").click();
      await wait(page, ".problem-prompt", prompt);
      assert.equal(await page.locator(".guide-input").inputValue(), "６／");
      assert.equal(await page.locator(".final-response input").inputValue(), "３／");
      const restored = await backup(page);
      assert.deepEqual(restored.studies, {});
      assert.deepEqual(restored.drills[key], data.drills[key]);
      await page.locator(".guide-input").fill(String(q.guide[1].answer));
      await btn(page, "核对这步").click();
      await page.locator(".guide-response[data-status=right]").waitFor();
      assert.equal((await backup(page)).drills[key].submitted, false);
      console.log("Kgene v0.5.0 真实备份保留种子和两处未完成输入，分步结果可继续核对");
    } finally {
      await page.context().close();
    }
  } finally {
    await p.context().close();
  }
}
async function checkGuide(browser, width) {
  const mobile = width < 700;
  const source = await getPage(browser, edition + "#/C02-U03/2/drill", width);
  const guide = (p) => p.locator(".guide-input");
  const field = (p) => p.locator(".final-response input");
  const state = (p, code) => p.locator('.guide-response[data-status="' + code + '"]').waitFor();
  try {
    await btn(source, "分步练习").click();
    await guide(source).fill("２／");
    await guide(source).press("Enter");
    await source.locator(".guide-panel [role=alert]").waitFor();
    assert.equal(await field(source).inputValue(), "");
    await guide(source).fill("２／３");
    await guide(source).press("Enter");
    await state(source, "right");
    assert.match(await source.locator(".guide-notes").innerText(), /2\/3 ≈ 0\.6667/);
    await btn(source, "继续下一步").click();
    assert.equal(await source.locator(".guide-board .data-figure").count(), 1);
    await guide(source).fill("１２／");
    await btn(source, "换一题").click();
    await btn(source, "保留本题").click();
    await source.reload();
    await guide(source).waitFor();
    assert.equal(await guide(source).inputValue(), "１２／");
    await source.waitForFunction(() => {
      const input = document.querySelector(".guide-input"),
        area = document.querySelector(".scroll");
      if (!input || !area) return false;
      const r = input.getBoundingClientRect(),
        v = area.getBoundingClientRect();
      return r.top >= v.top && r.bottom <= v.bottom + 1;
    });
    await field(source).fill("７／");
    await capture(source, "guide-half");
    const data = await backup(source);
    const row = data.drills["C02-U03"];
    assert.equal(row.input, "７／");
    assert.deepEqual(row.guide, {
      open: true,
      at: 1,
      items: [
        { text: "２／３", mode: "check" },
        { text: "１２／", mode: "edit" },
      ],
    });
    assert.deepEqual(data.done, []);
    assert.deepEqual(data.responses, {});
    const p = await getPage(browser, server.url, width);
    try {
      await importRecord(p, data);
      await dialog(p).locator(".imported-stop").click();
      await guide(p).waitFor();
      assert.equal(await guide(p).inputValue(), "１２／");
      assert.equal(await field(p).inputValue(), "７／");
      await btn(p, "上一步").click();
      await state(p, "right");
      await btn(p, "继续下一步").click();
      assert.equal(await guide(p).inputValue(), "１２／");
      await guide(p).fill("1");
      await btn(p, "核对这步").click();
      await state(p, "retry");
      assert.equal(await p.locator(".proof").count(), 0);
      await btn(p, "看本步解法").click();
      await state(p, "shown");
      await btn(p, "重做这步").click();
      const q = buildDrill("C02-U03", row.seed);
      await guide(p).fill(String(q.guide[1].answer));
      await btn(p, "核对这步").click();
      await state(p, "right");
      await btn(p, "去写最终答案").click();
      await p.waitForFunction(() => document.activeElement === document.querySelector(".final-response input"));
      assert.equal(await field(p).inputValue(), "７／");
      assert.equal(await p.locator(".guide-notes button").count(), 2);
      await field(p).fill(String(q.answer));
      await btn(p, "核对答案").click();
      await p.locator(".drill-result .feedback.right").waitFor();
      await btn(p, "回看分步").click();
      await state(p, "right");
      await btn(p, "回看解法").click();
      await p.waitForFunction(() => document.activeElement === document.querySelector(".drill-result h3"));
      await btn(p, "重做这题").click();
      assert.equal(await field(p).inputValue(), "");
      assert.equal(await p.locator(".guide-notes, .guide-panel,.drill-result").count(), 0);
      await next(p, "C01-U01/2/drill");
      await btn(p, "分步练习").click();
      await p.locator(".guide-options button").first().click();
      await state(p, "retry");
      await p.locator(".guide-options button").last().click();
      await state(p, "right");
      await btn(p, "继续下一步").click();
      await guide(p).fill("１／");
      await btn(p, "收起分步").click();
      await btn(p, "换一题").click();
      await btn(p, "确认换题").click();
      await btn(p, "分步练习").click();
      assert.equal(await p.locator(".guide-options button[aria-pressed=true]").count(), 0);
      await next(p, "C05-U04/2/drill");
      await btn(p, "分步练习").click();
      const values = [...(await p.locator(".problem-prompt").innerText()).matchAll(/(\d+) 个/g)].map((m) =>
        Number(m[1]),
      );
      assert.equal(values.length, 5);
      const [, l, r, d1, d2] = values;
      await guide(p).fill(String(d1 + d2));
      await btn(p, "核对这步").click();
      await btn(p, "继续下一步").click();
      assert.equal(await p.locator(".guide-board .figure-values [data-mark=true]").count(), 4);
      await guide(p).fill(String(l + r + d1 + d2));
      await guide(p).press("Enter");
      await state(p, "retry");
      await guide(p).fill(String(l + r + 2 * (d1 + d2)));
      await guide(p).press("Enter");
      await state(p, "right");
      if (mobile) await p.locator(".guide-board").evaluate((n) => n.scrollIntoView({ block: "start" }));
      await capture(p, "guide-map");
      const after = await backup(p);
      assert.deepEqual(after.responses, {});
      assert.deepEqual(after.done, []);
      assert.equal(after.drills["C02-U03"].guide, undefined);
      assert(!after.drills["C05-U04"].submitted);
      assert.equal(after.drills["C05-U04"].input, "");
      assert.equal(after.drills["C05-U04"].guide.at, 1);
      console.log("独立分步判分、单文件到站点迁移、分数草稿、错因、换题与恢复通过", width);
    } finally {
      await p.context().close();
    }
  } finally {
    await source.context().close();
  }
}
async function visualStudy(p) {
  await next(p, "C01-U01/0");
  const original = p.locator(".lab-original");
  await original.locator(".pea-children button").first().click();
  await wait(p, ".lab-original .pea-interp", "两份都是 A");
  await original.locator(".compare-start").click();
  const preview = p.locator(".contrast-diagram").nth(1);
  await preview.scrollIntoViewIfNeeded();
  const rect = await preview.boundingBox();
  await p.mouse.click(rect.x + rect.width / 2, rect.y + Math.min(rect.height / 2, 220));
  await p.locator(".trial-shell").waitFor();
  assert.match(await p.locator(".trial-status").innerText(), /乙组/);
  await p.locator(".trial-shell .pea-children button").last().click();
  await p.locator(".trial-shell .reset").click();
  await btn(p.locator(".trial-shell"), "回到我的设置").click();
  await original.locator(".pea-interp").waitFor();
  assert.match(await original.locator(".pea-interp").innerText(), /两份都是 A/);
  await next(p, "C02-U03/2");
  await p.locator(".warm-option").first().click();
  await p.locator(".warm-reason").waitFor();
  await p.locator(".walk-guide .primary").click();
  assert.equal(await p.locator(".strip-cells [data-cut=true]").count(), 2);
  await p.locator(".seed-filter button").first().click();
  assert.equal(await p.locator(".strip-cells [data-cut=true]").count(), 0);
  await p.locator(".seed-filter button").last().click();
  await capture(p, "select-smooth");
  const draft = p.locator("#case-draft");
  const note = "先筛平滑，再数杂合子";
  await draft.fill(note);
  await btn(p, "清空草稿").click();
  await btn(p, "保留草稿").click();
  await p.locator(".walk-guide .primary").click();
  await btn(p, "上一步").click();
  await p.reload();
  await p.locator(".seed-filter").waitFor();
  assert.equal(await draft.inputValue(), note);
  await btn(p, "清空草稿").click();
  await btn(p, "确认清空").click();
  assert.equal(await draft.inputValue(), "");
  await btn(p, "完整解答").click();
  await btn(p, "按原例换数").click();
  const choices = p.locator(".kind-options");
  const answer = p.locator(".drill input");
  await answer.fill("８／");
  const prompt = await p.locator(".drill .problem-prompt").first().innerText();
  assert.equal(new URL(p.url()).hash, "#/C02-U03/2/drill/example");
  const chooser = p.locator(".kind-current");
  if (await chooser.isVisible()) {
    assert(!(await choices.isVisible()));
    assert.match(await chooser.innerText(), /平滑亲本中杂合子的期望数/);
    await chooser.click();
    await choices.waitFor();
    await chooser.click();
    assert(!(await choices.isVisible()));
    await chooser.click();
  }
  await choices.getByRole("button", { name: /测交子代反推/ }).click();
  await p.waitForURL("**/drill/extension");
  await answer.fill("12/");
  await p.reload();
  await answer.waitFor();
  assert.equal(await answer.inputValue(), "12/");
  await btn(p, "全部题型").click();
  const d = dialog(p);
  await d.locator(".matches").waitFor();
  assert.match(
    await d.locator("p[role=status]").innerText(),
    new RegExp("找到 " + drillKeys.length + " 种换数练习"),
  );
  const scope = d.getByLabel("题型或作答状态");
  await scope.selectOption("进阶练习");
  await wait(p, "dialog p[role=status]", "找到 55 种");
  await scope.selectOption("原例同法");
  await wait(p, "dialog p[role=status]", "找到 87 种");
  await scope.selectOption("随堂配套");
  await wait(p, "dialog p[role=status]", "找到 179 种");
  await scope.selectOption("有草稿");
  await d.getByLabel("检索章节").selectOption("C02");
  assert.equal(await d.locator("[data-match]").count(), 2);
  await d.locator("input").first().fill("平滑亲本中杂合子");
  await capture(p, "catalog");
  const result = d.locator("[data-match]");
  assert.equal(await result.count(), 1);
  await btn(d, "抽一题").click();
  await p.waitForURL("**/drill/example");
  await answer.waitFor();
  assert.equal(await answer.inputValue(), "８／");
  assert.equal(await p.locator(".drill .problem-prompt").first().innerText(), prompt);
  const data = await backup(p);
  assert.equal(data.drills["C02-U03/example"].input, "８／");
  assert.equal(data.drills["C02-U03/extension"].input, "12/");
  assert.equal(data.solutions["C02-U03"].draft, "");
  console.log(
    "对照保留自选值、筛选、推演回退、清空确认、按章检索、不同题型的独立记录通过",
    p.viewportSize().width,
  );
}
async function attachBooks(p) {
  if (!process.env.BOOK_DIR) return;
  const files = fs.readdirSync(process.env.BOOK_DIR).map((v) => process.env.BOOK_DIR + "/" + v);
  for (const [i, [k, meta]] of Object.entries(books).entries()) {
    const paths = files.filter((f) => meta.sizes.includes(fs.statSync(f).size));
    assert.equal(paths.length, meta.sizes.length);
    for (const file of paths) {
      const slot = dialog(p).locator(".reading-list section").nth(i);
      await slot.locator("input").setInputFiles(file);
      const open = slot.getByRole("link");
      await open.waitFor({ timeout: 30000 });
      const pg = k === "zh" ? 164 : k === "en" ? 162 : 105;
      const href = await open.getAttribute("href");
      assert(href.startsWith("blob:") && href.endsWith("#page=" + pg));
      if (k === "zh") {
        await dialog(p).getByLabel("课本对应小节").selectOption("C02-U03");
        await dialog(p).getByRole("link").waitFor();
        assert((await dialog(p).getByRole("link").getAttribute("href")).endsWith("#page=25"));
        await dialog(p).getByLabel("课本对应小节").selectOption("C05-U04");
      }
      const [tab] = await Promise.all([p.waitForEvent("popup"), open.click()]);
      await tab.waitForURL(/blob:.*#page=/, { waitUntil: "commit", timeout: 8500 });
      assert.equal(tab.url(), href);
      await tab.close();
      await btn(slot, "解除关联").click();
      await slot.locator("input").waitFor({ state: "attached" });
    }
  }
  console.log("核对四份本机 PDF 的关联、换节、打开目标页链接及解除关联");
}
// Pause only the header lookup. No cloud login, transfer or real book is required.
async function slowFile(p, slot) {
  const input = slot.locator("input");
  await input.evaluate((el, size) => {
    el.addEventListener(
      "change",
      () => {
        const file = el.files[0];
        Object.defineProperty(file, "size", { value: size });
        file.slice = () => ({
          text: () =>
            new Promise((resolve) => {
              window.finishSlowBook = () => resolve("%PDF-");
            }),
        });
      },
      { capture: true, once: true },
    );
  }, books.zh.sizes[0]);
  await input.setInputFiles({ name: "cloud.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-") });
  await slot.locator("[role=status]").waitFor();
  await btn(slot, /取消关联/).click();
  await p.evaluate(async () => {
    window.finishSlowBook();
    delete window.finishSlowBook;
    await new Promise(requestAnimationFrame);
  });
  await btn(slot, /关联本机 PDF/).waitFor();
  assert.equal(await slot.getByRole("link").count(), 0);
  assert.equal(await slot.locator("[role=status]").count(), 0);
}
async function readingAndReview(p, look) {
  const d = dialog(p);
  await next(p, "C05-U04/1");
  const title = await p.title();
  assert(title.includes("Kgene"));
  assert.equal(await p.locator(".brand strong").textContent(), "Kgene");
  await btn(p, "对照课本").click();
  await wait(p, "dialog", "书上第 152 页");
  await wait(p, "dialog", "PDF 第 164 页");
  await wait(p, "dialog", "PDF 第 162 页");
  await capture(p, "books");
  await d
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "wrong.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.6") });
  await d.locator("[role=alert]").waitFor();
  await slowFile(p, d.locator(".reading-list section").first());
  if (look) await attachBooks(p);
  await dismiss(p);
  const routeCount = await p.evaluate(() => history.length);
  await p.locator("#section-2").evaluate((e) => e.scrollIntoView({ block: "start" }));
  await p.waitForFunction(() => location.hash === "#/C05-U04/1/2");
  assert.equal(await p.evaluate(() => history.length), routeCount);
  await p.reload();
  await p.locator("#section-2[data-found]").waitFor();
  await p.waitForFunction(() => document.querySelector(".scroll").scrollTop > 60);
  await p.getByLabel("本节目录", { exact: true }).selectOption("summary");
  await p.locator("#summary[data-found]").waitFor();
  await p.goBack();
  await p.locator("#section-2[data-found]").waitFor();
  await btn(p.locator(".lesson-tabs"), "互动演示").evaluate((b) => b.click());
  await btn(p.locator(".lesson-tabs"), "知识讲解").click();
  await p.locator("#section-2[data-found]").waitFor();
  await openSide(p, "搜索课程");
  await btn(d, "查课本").click();
  await wait(p, "dialog .subtle", "123 节课本索引");
  await d.getByRole("searchbox").fill("中文 PDF 164");
  await d.locator(".list-item").filter({ hasText: "5.4" }).first().click();
  await wait(p, "dialog", "PDF 第 164 页");
  await dismiss(p);
  await openSide(p, "复习与自测");
  await btn(d, "术语翻卡").click();
  await d.locator(".flash").first().click();
  const first = await d.locator(".flash b").innerText();
  await btn(d, "再想一次").click();
  await btn(d, "记住了").click();
  await capture(p, "terms");
  await dismiss(p);
  await p.reload();
  await p.locator(".learning").waitFor();
  await openSide(p, "我的学习");
  await capture(p, "overview");
  assert.equal(await d.locator(".study-chapters button").count(), 18);
  await btn(d, /复习到期术语/).click();
  await d.locator(".flash").waitFor();
  assert.equal(await d.locator(".flash b").innerText(), first);
  await btn(d, "记住了").click();
  await wait(p, ".deck .empty", "已记住 1");
  await dismiss(p);
  const progress = await backup(p);
  assert.equal(Object.keys(progress.terms).length, 2);
  assert(Object.values(progress.terms).every((m) => m.level === 1));
  assert(!JSON.stringify(progress).includes("blob:"));
  await openSide(p, "我的学习");
  await d.locator(".study-chapters button").nth(4).click();
  await d.locator(".round-setup").waitFor();
  assert.equal(await d.locator(".scope select").inputValue(), "C05");
  assert.equal(await btn(d, /^未作答 21/).getAttribute("aria-pressed"), "true");
  await capture(p, "test-setup");
  await dismiss(p);
  console.log("课本定位、回到讲解、翻卡到期与学习进度通过", p.viewportSize().width);
}
async function exampleChecks(p) {
  await next(p, "C14-U02/1");
  const links = p.locator(".section-practice button");
  assert.equal(await links.count(), 3);
  await btn(p, "练习第 2 题").click();
  await p.waitForFunction(() => location.hash === "#/C14-U02/3/1");
  await next(p, "C14-U02/2");
  const check = p.locator(".tomato");
  await check.locator("summary").click();
  await wait(p, ".tomato ol", "1.1369 盎司");
  assert((await check.locator("ol").innerText()).includes("1.14 盎司"));
  await btn(check, "F₂ · 72 株").click();
  const last = btn(check, "18 盎司，1 株");
  await last.click();
  if (p.viewportSize().width < 440) {
    const range = check.getByRole("slider", { name: "选取果重" });
    await range.press("ArrowLeft");
    await wait(p, ".tomato-focus", "17 盎司的有 0 株");
    await range.press("ArrowRight");
    assert.equal(await last.getAttribute("aria-pressed"), "true");
  }
  await wait(p, ".tomato-focus", "18 盎司的有 1 株");
  await wait(p, ".tomato ol", "2.0662 盎司");
  await check.locator(".tomato-controls").scrollIntoViewIfNeeded();
  await capture(p, "tomato");
  await btn(check, "除以 n").click();
  await wait(p, ".tomato ol", "2.0518 盎司");
  await btn(check, "F₁ · 52 株").click();
  await wait(p, ".tomato-focus", "18 盎司的有 0 株");
  await p.locator(".case .pg-link").click();
  await wait(p, ".reader-correction", "1.13 和 2.06");
  await dismiss(p);
  console.log("考点跳题、果重原表复算与原页注释通过", p.viewportSize().width);
}
async function drillChecks(p, extensive) {
  const ids = extensive ? drillIds : ["C05-U04", "C02-U03", "C17-U01"];
  const form = p.locator(".drill"),
    input = p.getByRole("textbox", { name: "变式答案" });
  for (const id of ids) {
    const route = id + "/2/drill";
    await next(p, route);
    await form.waitFor();
    await input.waitFor();
    await capture(p, "drill-" + id);
    if (id === "C05-U04") {
      await input.fill("１３／");
      await btn(form, "核对答案").click();
      await form.getByRole("alert").waitFor();
      const old = await form.locator(".problem-prompt").first().innerText();
      await btn(form, "换一题").click();
      await btn(form, "保留本题").click();
      await p.reload();
      await input.waitFor();
      assert.equal(await input.inputValue(), "１３／");
      assert.equal(await form.locator(".problem-prompt").first().innerText(), old);
      await btn(form, "换一题").click();
      await btn(form, "确认换题").click();
      assert.notEqual(await form.locator(".problem-prompt").first().innerText(), old);
      await btn(form, "给我提示").click();
      await btn(form, "查看解法").click();
      await form.locator(".walk-row").first().waitFor();
      await btn(form, "重做这题").click();
    }
    await input.fill("-1000000001");
    await btn(form, "核对答案").click();
    await form.locator(".feedback.wrong").waitFor();
    assert.equal(await form.locator(".walk-row").count(), 0);
    await btn(form, "再算一次").click();
    const d = (await backup(p)).drills[id],
      q = buildDrill(id, d.seed);
    assert.equal(
      (await form.locator(".problem-prompt").first().innerText()).replace(/\s/g, ""),
      q.prompt.replace(/\s/g, ""),
    );
    await input.fill(String(q.answer));
    await btn(form, "核对答案").click();
    await form.locator(".feedback.right").waitFor();
    assert.equal(await form.locator(".walk-row").count(), q.steps.length);
    if (id === "C05-U04") await capture(p, "solution");
    await btn(form, "换一组数据").click();
    assert.notEqual(await form.locator(".problem-prompt").first().innerText(), q.prompt);
  }
  const record = await backup(p);
  assert.equal(Object.keys(record.drills).length, ids.length);
  assert.equal(Object.keys(record.responses).length, 0);
  assert.deepEqual(record.done, []);
  await openSide(p, "我的学习");
  await btn(dialog(p), "草稿").click();
  await dialog(p).locator(".list-item").filter({ hasText: "换数练习 · 5.4" }).first().click();
  await form.waitFor();
  assert.equal(new URL(p.url()).hash, "#/C05-U04/2/drill");
  console.log("变式练习输入、提示、换题、刷新、判分隔离、草稿通过", ids.length, "节", p.viewportSize().width);
}
try {
  for (const engine of [chromium, webkit]) {
    if (args.has("--chrome") && engine !== chromium) continue;
    if (args.has("--webkit") && engine !== webkit) continue;
    const b =
      engine === chromium
        ? await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" })
        : await webkit.launch();
    console.log(engine.name(), b.version());
    try {
      if (args.has("--guides")) {
        for (const width of engine === chromium ? [1280, 320] : [390, 1024]) await checkGuide(b, width);
        continue;
      }
      await migration(b);
      await previousDrill(b, process.env.PREVIOUS_EDITION, "Kgene v0.3.0");
      await previousDrill(b, process.env.ILLUSTRATED_EDITION, "Kgene v0.4.0");
      await previousGuide(b);
      const widths = engine === chromium ? [1280, 320] : [390, 1024];
      for (const width of widths) {
        await checkGuide(b, width);
        const first = width === widths[0];
        const p = await getPage(b, first ? edition : server.url, width);
        try {
          await readingAndReview(p, first);
          await exampleChecks(p);
          await drillChecks(p, first && !args.has("--quick"));
          await visualStudy(p);
        } catch (e) {
          console.error(new URL(p.url()).hash, await p.locator(".save-error").allTextContents());
          await p.screenshot({ path: dest + "/study-error-" + width + ".png" });
          throw e;
        } finally {
          await p.context().close();
        }
        if (args.has("--quick")) break;
      }
    } finally {
      await b.close();
    }
  }
  assert.deepEqual(errors, []);
  console.log("所有新增学习路径验证通过，无外部请求或运行时错误。");
} finally {
  server.stop();
}
