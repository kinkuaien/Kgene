// Use a real pointer / touch and a new temporary profile. Nothing is sent off-device.
import { chromium, webkit } from "playwright";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { readJSON, release } from "../bin/content.mjs";
import { investigations, quantitative } from "../app/explorations.ts";
import { answerLabel, buildDrill } from "../app/drills.ts";
import { btn, backup, dialog, dismiss, importRecord, wait } from "./learning-record.mjs";
const host = await serve(0);
const url = pathToFileURL(join("outputs/light", release, release + ".html")).href;
const { books } = readJSON("course/readings.json");
const dir = "output/playwright/topics";
mkdirSync(dir, { recursive: true });
const args = new Set(process.argv.slice(2));
const target = "C01-U05/x-coverage";
const name = investigations.find((t) => t.key === target).title;
const chapter = investigations.filter((t) => t.key.startsWith("C01-"));
const capture = async (page, tag) => {
  const overflow = await page.evaluate(() =>
    Array.from(
      document.querySelectorAll(
        ".scroll,.learning,.study,.topic-actions,.walk-board,.topic-reader,.topic-sources,.topic-reading,.dialog-body,.lookup,.lookup-actions,.study-tabs,.topic-alert,.data-figure,.guide-board,.case-prompt,.study-live,.study-controls,.range-axis,.topic-slide,.drill-confirm,.curve-endpoints,.topic-back,.search-filters,.study-pick",
      ),
    )
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 3)
      .map((x) => [x.className, x.scrollWidth, x.clientWidth]),
  );
  assert.deepEqual(overflow, [], tag + " " + JSON.stringify(overflow));
  if (args.has("--shots"))
    await page.screenshot({ path: dir + "/" + tag + "-" + page.viewportSize().width + ".png" });
};
const route = async (p, where) => p.locator('.learning[data-path="#/' + where + '"]').waitFor();
const errors = [];
async function open(browser, width, at) {
  const p = await browser.newPage({
    viewport: { width, height: width >= 900 ? 980 : 844 },
    locale: "zh-CN",
    serviceWorkers: "block",
    reducedMotion: "reduce",
    hasTouch: width < 900,
    deviceScaleFactor: width >= 1280 ? 0.8 : 1,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!/^(?:about:|blob:|data:|file:|http:\/\/127\.0\.0\.1:)/.test(r.url()))
      errors.push("unexpected external request");
  });
  p.setDefaultTimeout(8000);
  await p.goto(at);
  await p.locator(".learning").waitFor();
  return p;
}
async function flow(browser, width) {
  const p = await open(browser, width, url + "#/C01-U01/0");
  const click = (el) => (width < 900 ? el.tap() : el.click());
  try {
    await click(p.locator(".chapter-topics"));
    const modal = dialog(p);
    assert.equal(await modal.getByLabel("检索章节").inputValue(), "C01");
    await wait(p, "dialog p[role=status]", chapter.length + " 个专题");
    await modal.getByRole("searchbox").fill("覆盖率和准确率");
    await click(modal.locator(".list-item").first());
    await route(p, "C01-U05/0/x-coverage");
    await capture(p, "coverage");
    const box = p.locator(".study");
    const graph = p.locator(".curve-field svg");
    await box.getByLabel("横轴").selectOption("1");
    const b = await graph.boundingBox();
    const point = { position: { x: Math.max(3, b.width * 0.03), y: b.height * 0.5 } };
    if (width < 900) await graph.tap(point);
    else await graph.click(point);
    assert.equal(await box.locator(".range-axis input").nth(1).inputValue(), "50");
    await wait(p, ".study-plot strong", "980");
    await click(btn(box, "对照原页"));
    await click(box.locator(".pg-link").nth(1));
    await wait(p, "dialog .page-meta", "C01-P071");
    assert.equal(await modal.locator(".slide img").count(), 0);
    await wait(p, "dialog .reader-correction", "2003");
    assert.equal(await modal.locator(".reader-topics .list-item").filter({ hasText: name }).count(), 1);
    await dismiss(p);
    if (process.env.BOOK_DIR && width >= 1200) {
      const files = readdirSync(process.env.BOOK_DIR).map((f) => join(process.env.BOOK_DIR, f));
      const pdf = files.find((f) => books.zh.sizes.includes(statSync(f).size));
      const slot = box.locator(".topic-reader").first();
      await slot.locator("input").setInputFiles(pdf);
      await slot.getByRole("link").waitFor({ timeout: 30000 });
      assert.match(await slot.getByRole("link").getAttribute("href"), /^blob:.*#page=18$/);
      await p.keyboard.press("Control+k");
      await btn(modal, "查课本").click();
      await modal.getByRole("searchbox").fill("1.5");
      await modal.locator(".list-item").first().click();
      const row = modal.locator(".reading-list section").first();
      await btn(row, "解除关联").click();
      await dismiss(p);
      assert.equal(await slot.getByRole("link").count(), 0, "解除关联后专题仍在引用失效链接");
    }
    await click(box.locator(".use-settings"));
    await route(p, "C01-U05/2/x-coverage");
    await wait(p, ".topic-worked .case-prompt", "50%");
    await click(box.locator(".next-stage"));
    const area = box.locator("textarea");
    await area.fill("分母还要再换一次");
    await p.reload();
    await route(p, "C01-U05/2/x-coverage");
    assert.equal(await area.inputValue(), "分母还要再换一次");
    assert.equal(await box.locator(".walk-timeline [aria-current=step]").textContent(), "1");
    await click(btn(box, "回到专题演示"));
    await click(box.locator(".reset-settings"));
    await click(box.locator(".use-settings"));
    await box.locator(".topic-alert").waitFor();
    await capture(p, "replace");
    await click(btn(box, "取消替换"));
    await click(btn(box, "回到上次推演"));
    assert.equal(await area.inputValue(), "分母还要再换一次");
    await wait(p, ".topic-worked .case-prompt", "50%");
    await click(btn(box, "回到专题演示"));
    await click(box.locator(".use-settings"));
    await click(btn(box, "确认替换"));
    await wait(p, ".topic-worked .case-prompt", "95%");
    assert.equal(await area.inputValue(), "");
    await click(btn(box, "完整解答"));
    await wait(p, ".study-outcome", "1862");
    await capture(p, "solution");
    await click(btn(box, "同法换数"));
    await route(p, "C01-U05/2/drill/x-coverage");
    await click(btn(p, "分步练习"));
    await p.locator(".guide-question:focus").waitFor();
    await p.locator(".guide-input").fill("7/");
    await p.locator(".final-response input").fill("３／");
    await click(btn(p, "换一题"));
    await p.locator(".drill-confirm").waitFor();
    await click(btn(p, "保留本题"));
    const record = await backup(p);
    assert.equal(record.drills[target].guide.items[0].text, "7/");
    assert.deepEqual(record.responses, {});
    assert.deepEqual(record.studies[target].example, [2000, 95, 98]);
    assert.ok(!JSON.stringify(record).includes("blob:"));
    const other = await open(browser, width, host.url);
    try {
      await importRecord(other, record);
      await click(dialog(other).locator(".imported-stop"));
      await route(other, "C01-U05/2/drill/x-coverage");
      assert.equal(await other.locator(".guide-input").inputValue(), "7/");
      const q = buildDrill(target, record.drills[target].seed);
      const input = other.locator(".final-response input");
      assert.equal(await input.inputValue(), "３／");
      await input.fill(answerLabel(q));
      await click(btn(other, "核对答案"));
      await other.locator(".drill .feedback.right").waitFor();
      await click(btn(other, "回看专题例题"));
      await wait(other, ".study-outcome", "1862");
      await click(other.locator(".chapter-topics"));
      await click(btn(dialog(other), "公式速查"));
      await dialog(other).getByRole("searchbox").fill(name);
      const formula = dialog(other).locator(".lookup").first();
      await click(btn(formula, "查看适用条件"));
      assert.equal(await formula.locator("math").count(), 1);
      await capture(other, "formula");
      await click(btn(formula, "互动演示"));
      await route(other, "C01-U05/0/x-coverage");
      await click(other.locator(".chapter-topics"));
      await click(btn(dialog(other), "换数练习"));
      await dialog(other).getByLabel("检索章节").selectOption("");
      await dialog(other).getByLabel("题型或作答状态").selectOption({ label: "探究配套" });
      await wait(other, "dialog p[role=status]", quantitative.length + " 种换数练习");
      await dismiss(other);
      await other.locator(".study-pick select").selectOption("C01-U05/x-reference");
      await route(other, "C01-U05/0/x-reference");
      await click(btn(other.locator(".study"), "按当前条件推演"));
      await other.locator(".study .warm-option").first().click();
      await other.locator(".warm-reason[data-okay=false]").waitFor();
      await other.reload();
      await other.locator(".warm-reason[data-okay=false]").waitFor();
      await other.locator(".study .warm-option").last().click();
      await other.locator(".warm-reason[data-okay=true]").waitFor();
      await click(other.locator(".study-original"));
      await route(other, "C01-U05/2");
      await other.goBack();
      await route(other, "C01-U05/2/x-reference");
      await other.locator(".warm-reason[data-okay=true]").waitFor();
      await other.goto(host.url + "#/C07-U04/0/x-ring-changes");
      await route(other, "C07-U04/0/x-ring-changes");
      await capture(other, "ring");
      await other.goto(host.url + "#/C07-U04/0/x-time-window");
      await route(other, "C07-U04/0/x-time-window");
      await capture(other, "window");
      await other.goto(host.url + "#/C17-U03/0/x-shared-x");
      await route(other, "C17-U03/0/x-shared-x");
      assert.match(await other.locator(".study-sketch svg").getAttribute("aria-label"), /100%/);
      await capture(other, "family");
      await click(other.locator(".choice-axis").first().locator("button").last());
      await wait(other, ".study-plot strong", "0.000%");
      assert.match(await other.locator(".study-sketch svg").getAttribute("aria-label"), /父亲的概率为 0%/);
      await other.goto(host.url + "#/C04-U01/0/x-karyotype");
      await route(other, "C04-U01/0/x-karyotype");
      await click(other.locator(".choice-axis").last().locator("button").last());
      await wait(other, ".study-decision", "每组恰有两条");
      assert.equal(await other.locator(".study-sketch svg text").count(), 6);
      await capture(other, "karyotype");
      await other.goto(host.url + "#/C11-U03/0/x-nested-bars");
      await route(other, "C11-U03/0/x-nested-bars");
      const originalSize = other.viewportSize();
      const strips = other.locator(".study .figure-strips");
      const at12 = strips.locator('button[aria-label*="第 12 列"]');
      await click(at12.last());
      await wait(other, ".study .figure-help", "第 12 列");
      for (const w of [320, 1366, 320]) {
        await other.setViewportSize({ width: w, height: 850 });
        const seg = strips.locator(".strip-interval").last();
        await seg.waitFor({ state: w === 320 ? "visible" : "hidden" });
        if (w === 320) assert.equal(await seg.innerText(), "第 7 至 12 列");
        assert.equal(await strips.locator('button[aria-pressed="true"]').count(), 4);
        assert.equal(await at12.count(), 4);
        assert.equal(await strips.locator("button").count(), 48);
        assert.ok(
          await strips
            .locator("button")
            .evaluateAll((elements) => elements.every((el) => el.getBoundingClientRect().width >= 24)),
        );
      }
      await click(at12.first());
      assert.equal(await strips.locator('button[aria-pressed="true"]').count(), 0);
      await click(strips.locator('button[aria-label*="第 6 列"]').last());
      await wait(other, ".study .figure-help", "第 6 列");
      await capture(other, "segments");
      await other.setViewportSize(originalSize);
      await other.goto(host.url + "#/C14-U02/0/x-paired-correlation");
      await route(other, "C14-U02/0/x-paired-correlation");
      await other.getByLabel("横轴").selectOption("2");
      const marks = await other.locator(".curve-field circle").evaluateAll((v) =>
        v.map((e) => {
          const b = e.getBoundingClientRect();
          return [e.getAttribute("cy"), Math.abs(b.width - b.height), e.querySelector("title")?.textContent];
        }),
      );
      assert.equal(marks.length, 2);
      assert.equal(marks[0][0], marks[1][0]);
      assert(marks.every(([, d, s]) => d < 0.2 && s?.includes("mm")));
      await capture(other, "invariant");
      await other.goto(host.url + "#/C14-U02/0/x-variance-estimate");
      await route(other, "C14-U02/0/x-variance-estimate");
      await click(btn(other.locator(".study"), "对照原页"));
      const noteRow = other
        .locator(".topic-reader")
        .filter({ has: other.locator('option[value="71"]') })
        .last();
      const field = noteRow.locator("select");
      assert.equal(await noteRow.locator(".reading-note").count(), 0);
      await field.selectOption("71");
      await click(noteRow.locator(".reading-note summary"));
      await wait(other, ".reading-note[open] p", "2.17");
      await capture(other, "reading-note");
      await field.selectOption("70");
      assert.equal(await noteRow.locator(".reading-note").count(), 0);
      await field.selectOption("71");
      assert.equal(await noteRow.locator(".reading-note[open]").count(), 0);
      await other.goto(host.url + "#/C01-U05/0/x-coverage");
      await route(other, "C01-U05/0/x-coverage");
      await click(btn(other.locator(".study"), "对照原页"));
      await click(other.locator(".study .pg-link").nth(1));
      await wait(other, "dialog .page-meta", "C01-P071");
      const reader = dialog(other);
      await reader.getByLabel("选择课件原页").selectOption("C01-P048");
      await wait(other, "dialog .reader-correction", "533.64");
      await capture(other, "note");
      await click(reader.locator(".reader-topics button").filter({ hasText: "对照相关例题" }));
      await route(other, "C05-U01/2");
    } finally {
      await other.close();
    }
    console.log(
      browser.browserType().name(),
      width,
      "按章、点图、来源、保护与替换、备份迁移、公式、筛选、历史回退通过",
    );
  } catch (e) {
    console.error(new URL(p.url()).hash);
    await p.screenshot({ path: dir + "/error-" + width + ".png" });
    throw e;
  } finally {
    await p.close();
  }
}
async function checkFormulaCards(items) {
  const $ = (s) => document.querySelector(s);
  const ticks = () => new Promise((r) => setTimeout(r, 0));
  const outside = [];
  let count = 0;
  const input = $("dialog[open] input[type=search]");
  const put = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  for (const [title, boundary, key] of items) {
    put.call(input, title);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    let card = null;
    for (let j = 0; j < 120 && !card; j++) {
      await ticks();
      card = [...document.querySelectorAll("dialog[open] .lookup")].find(
        (el) => el.querySelector("h3").textContent === title,
      );
    }
    if (!card) throw Error(key + " 按原题名查不到公式");
    if (!card.querySelector("math") || card.querySelector(".katex-error")) throw Error(key + " 算式不完整");
    const btn = (label) => [...card.querySelectorAll("button")].find((b) => b.textContent.trim() === label);
    if (!btn("互动演示") || !btn("分步推演") || !btn("换数练习")) throw Error(key + " 链接缺失");
    if (btn("查看适用条件")) btn("查看适用条件").click();
    await ticks();
    await document.fonts.ready;
    if (!card.textContent.includes(boundary)) throw Error(key + " 未显示边界");
    const eq = card.querySelector(".formula");
    if (eq.scrollWidth - eq.clientWidth > 2) outside.push([key, eq.scrollWidth - eq.clientWidth]);
    count++;
  }
  return { count, outside };
}
async function findEveryCalculation(browser, width) {
  const page = await open(browser, width, url + "#/C01-U01/0");
  try {
    const items = quantitative.map((item) => [item.title, item.boundary, item.key]);
    await page.locator(".chapter-topics").click();
    const d = dialog(page);
    await btn(d, "公式速查").click();
    await d.getByLabel("检索章节").selectOption("");
    const result = await page.evaluate(checkFormulaCards, items);
    assert.equal(result.count, items.length);
    assert.deepEqual(result.outside, [], "公式速查不应需要横向滚动");
    console.log(width, result.count, "个计算专题逐题检索、公式、适用条件与三个学习入口通过");
  } finally {
    await page.close();
  }
}

try {
  for (const engine of [chromium, webkit]) {
    if (args.has("--chrome") && engine !== chromium) continue;
    if (args.has("--webkit") && engine !== webkit) continue;
    const b = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    try {
      for (const w of engine === chromium ? [1366, 320] : [390, 1024]) await flow(b, w);
      await findEveryCalculation(b, engine === webkit ? 320 : 390);
    } finally {
      await b.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await host.stop();
}
