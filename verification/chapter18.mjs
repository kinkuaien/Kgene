// Real browser acceptance of chapter 18 and the optional v0.6.0 migration.
// The chapter works with no readers, no books and no connection.
import { chromium, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import { resolve, join } from "node:path";
import { readdirSync, statSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { release, readJSON } from "../bin/content.mjs";
import { btn, dialog, wait, openSide, dismiss, backup, importRecord } from "./learning-record.mjs";

const { books, guide, units } = readJSON("course/readings.json");
const flags = new Set(process.argv.slice(2));
const full = flags.has("--full");
const current = resolve("outputs", release, release + ".html");
const portable = pathToFileURL(current).href;
const light = pathToFileURL(resolve("outputs/light", release, release + ".html")).href;
const failures = [];
const server = await serve();
const shots = "output/playwright/application";
if (flags.has("--shots")) mkdirSync(shots, { recursive: true });

async function open(b, base, hash, width = 1280) {
  const p = await b.newPage({
    serviceWorkers: "block",
    locale: "zh-CN",
    viewport: { width, height: width < 500 ? 910 : 985 },
    reducedMotion: "reduce",
    hasTouch: width < 700,
    acceptDownloads: true,
  });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => failures.push(e.message));
  p.on("request", (r) => {
    if (!/^(?:about:|data:|blob:|file:|http:\/\/127\.0\.0\.1:)/.test(r.url())) failures.push("外部请求");
  });
  await p.goto(base + "#/" + hash, { waitUntil: "domcontentloaded" });
  await present(p, hash);
  return p;
}
function present(p, h) {
  return p.locator('.learning[data-path="#/' + h + '"]').waitFor();
}
async function go(p, h) {
  await p.evaluate((v) => {
    location.hash = "#/" + v;
  }, h);
  await present(p, h);
}
async function capture(p, name) {
  const errors = await p
    .locator(
      ".experiment:visible,.kg18-inline:visible,.kg18-inline *:visible,.kg18:visible,.kg18 *:visible,.kg18-table:visible,.kg18-table *:visible,.data-figure:visible,.figure-matrix:visible,.study :is(.step-frame,.study-live):visible",
    )
    .evaluateAll((els) =>
      els
        .filter((e) => e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 3)
        .map((e) => [e.tagName, e.className, e.clientWidth, e.scrollWidth]),
    );
  assert.deepEqual(errors, [], name + " " + p.viewportSize().width);
  if (flags.has("--shots"))
    await p.screenshot({ path: join(shots, name + "-" + p.viewportSize().width + ".png") });
}

async function demo(b, w) {
  const p = await open(b, light, "C17-U08/0", w);
  try {
    await p.context().setOffline(true);
    await btn(p.locator(".unit-end"), /^下一节/).click();
    await present(p, "C18-U01/0");
    const ex = p.locator(".experiment:visible");
    await ex.locator(".kg18-square button").first().click();
    await wait(p, ".kg18-note", "A/A");
    await btn(ex, "不同基因").click();
    await wait(p, ".kg18-square", "AaBb");
    assert.equal(await ex.getByText("浅色", { exact: true }).count(), 0);
    await btn(ex, "同一基因").click();
    const size = ex.getByRole("slider");
    await size.press("Home");
    for (let k = 0; k < 3; k++) await size.press("ArrowRight");
    await wait(p, ".experiment", "31.64%");
    await capture(p, "square");
    await btn(ex, "重置").click();
    assert.equal(await size.inputValue(), "12");
    await go(p, "C18-U02/0");
    await ex.getByRole("slider", { name: "根的权重" }).press("End");
    await wait(p, ".kg18-merge", "40 分");
    await btn(ex, "对照观察").click();
    await wait(p, ".contrast-cases", "总分为 60");
    await btn(p, "回到我的设置").click();
    assert.equal(await ex.getByRole("slider", { name: "根的权重" }).inputValue(), "100");
    await capture(p, "weight");
    await go(p, "C18-U03/0");
    assert.equal(await ex.locator(".kg18-family button").count(), 11);
    await ex.locator(".kg18-family button").nth(9).click();
    await wait(p, ".kg18-note", "2 人实心，3 人空心");
    await btn(ex, "标记 B").click();
    await wait(p, ".kg18-note", "5 人实心，0 人空心");
    assert.equal(await ex.locator('.kg18-family [data-same="true"]').count(), 5);
    await capture(p, "pedigree");
    await go(p, "C18-U03/2");
    await wait(p, ".data-figure", "标记 A");
    await wait(p, ".data-figure", "标记 B");
    await capture(p, "given");
    await go(p, "C18-U04/0");
    const expansion = ex.getByRole("slider", { name: "对照样本量" });
    await expansion.press("End");
    await wait(p, ".kg18-table", "360");
    await wait(p, ".kg18-note", "= 4");
    await wait(p, ".experiment", "资料不足");
    await btn(ex, "完整队列").click();
    await wait(p, ".kg18-note", "RR = 3.25");
    await ex.getByRole("slider", { name: "未发生人数" }).press("Home");
    await wait(p, ".kg18-note", "RR = 2.286");
    await ex.getByRole("slider", { name: "新发者中带标记" }).press("ArrowLeft");
    await wait(p, ".kg18-note", "24.43");
    await capture(p, "cohort");
    await go(p, "C18-U05/0");
    await wait(p, ".kg18-reading", "64.35%");
    for (const [i, t] of [
      [2, "8.41%"],
      [3, "7.98%"],
      [9, "2.28%"],
    ]) {
      await ex.locator(".kg18-projects button").nth(i).click();
      await wait(p, ".kg18-reading", t);
    }
    await capture(p, "projects");
    assert.equal(await btn(p.locator(".unit-end"), "查看错题").count(), 1);
    await p.locator(".source-trigger").click();
    await p.locator(".reader-controls select").selectOption("C18-P030");
    await wait(p, ".no-slide", "轻量版");
    await wait(p, "dialog", "64.35%");
    assert.equal(await dialog(p).locator('img,input[type="file"]').count(), 0);
    await dismiss(p);
    for (const [i, block, checks] of [
      [
        1,
        4,
        [
          ["短时响应", "正向化学遗传学"],
          ["作用对象", "反向化学遗传学"],
        ],
      ],
      [
        2,
        4,
        [
          ["版本乙", "一因多效"],
          ["版本丙", "其他影响"],
        ],
      ],
      [
        3,
        2,
        [
          ["2 与 T", "这次是重组"],
          ["标记相同", "无法判断"],
          ["相位未知", "没有给出"],
          ["已定相", "非重组"],
        ],
      ],
      [
        4,
        1,
        [
          ["图 b", "回顾性队列"],
          ["图 c", "前瞻性队列"],
          ["图 a", "病例对照"],
        ],
      ],
      [
        5,
        3,
        [
          ["乙表 · 40 份", "24 / 40 = 60%"],
          ["甲表 · 100 份", "30 / 100 = 30%"],
        ],
      ],
    ]) {
      await go(p, "C18-U0" + i + "/1/" + block);
      const chart = p.locator(".kg18-inline");
      await chart.waitFor();
      for (const [control, effect] of checks) {
        await btn(chart, control).click();
        await wait(p, ".kg18-inline", effect);
        if (control === "2 与 T") {
          assert.deepEqual(await chart.locator("[data-transmitted=true]").allTextContents(), ["T", "2"]);
          assert.equal(await chart.locator("[data-lit=true]").count(), 0);
        }
        await capture(p, "read-" + i);
      }
      if (flags.has("--shots"))
        await chart.screenshot({ path: join(shots, "diagram-" + i + "-" + w + ".png") });
    }
    await go(p, "C18-U05/2/x-rounded-count");
    await btn(p.locator(".study"), "完整解答").click();
    await wait(p, ".study-outcome", "1189");
    await capture(p, "interval");
    await btn(p, "同法换数").click();
    await present(p, "C18-U05/2/drill/x-rounded-count");
    await btn(p, "分步练习").click();
    await p.locator(".guide-input").fill("８／");
    await p.locator(".final-response input").fill("12/");
    const state = await backup(p);
    assert.equal(state.drills["C18-U05/x-rounded-count"].guide.items[0].text, "８／");
    assert.equal(state.drills["C18-U05/x-rounded-count"].input, "12/");
    await p.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await p.locator(".guide-input").inputValue(), "８／");
    assert.equal(await p.locator(".final-response input").inputValue(), "12/");
    console.log("五节演示、题设、轻量版对照提示、跨章、分步和终答离线续读通过", w);
  } finally {
    await p.context().close();
  }
}

async function oldBackup(b) {
  if (!process.env.EXPLORED_EDITION) return;
  const key = "C01-U05/x-coverage",
    hash = "C01-U05/2/drill/x-coverage";
  const old = await open(b, pathToFileURL(process.env.EXPLORED_EDITION).href, hash);
  let state, prompt;
  try {
    prompt = await old.locator(".drill .problem-prompt").first().innerText();
    await btn(old, "分步练习").click();
    await old.locator(".guide-input").fill("7/");
    await old.locator(".final-response input").fill("２／");
    await go(old, "C17-U08/2/x-coalescence");
    await old.locator(".study textarea").fill("两个分支分别计时");
    await old.locator(".study .next-stage").click();
    await btn(old, "收藏本节").click();
    state = await backup(old, false, "Kgene v0.6.0");
    assert.ok(state.saved.includes("C17-U08"));
  } finally {
    await old.context().close();
  }
  const p = await open(b, server.url, "C18-U03/0");
  try {
    await importRecord(p, state);
    await dismiss(p);
    await go(p, hash);
    assert.equal(await p.locator(".drill .problem-prompt").first().innerText(), prompt);
    assert.equal(await p.locator(".guide-input").inputValue(), "7/");
    assert.equal(await p.locator(".final-response input").inputValue(), "２／");
    await go(p, "C17-U08/2/x-coalescence");
    assert.equal(await p.locator(".study textarea").inputValue(), "两个分支分别计时");
    assert.equal(await p.locator(".study .walk-timeline [aria-current=step]").textContent(), "1");
    await go(p, "C18-U03/0");
    await btn(p, "收藏本节").click();
    await p.reload();
    const after = await backup(p);
    assert.deepEqual(after.drills[key], state.drills[key]);
    assert.ok(["C17-U08", "C18-U03"].every((id) => after.saved.includes(id)));
    assert.equal(after.studies["C17-U08/x-coalescence"].draft, "两个分支分别计时");
    console.log("v0.6.0 实际导出导入，旧专题种子、推演、分步、终答和新旧收藏共存通过");
  } finally {
    await p.context().close();
  }
}

async function bookPages(b) {
  if (!process.env.BOOK_DIR) return;
  const p = await open(b, light, "C18-U01/1");
  const files = readdirSync(process.env.BOOK_DIR).map((f) => join(process.env.BOOK_DIR, f));
  try {
    await btn(p, "对照课本").click();
    const d = dialog(p);
    for (const [i, [key, meta]] of Object.entries(books).entries()) {
      const file = files.find((f) => meta.sizes.includes(statSync(f).size));
      assert.ok(file, key);
      const row = d.locator(".reading-list section").nth(i);
      await row.locator("input").setInputFiles(file);
      // A section change intentionally cancels a pending file read.
      await row.getByRole("link").waitFor({ timeout: 30000 });
      for (let n = 1; n <= 5; n++) {
        const id = "C18-U0" + n;
        await d.getByLabel("课本对应小节").selectOption(id);
        const pg = key === "guide" ? guide[units[id].guide - 1].pdf : units[id][key].pdf;
        await row.locator('a[href$="#page=' + pg + '"]').waitFor({ timeout: 30000 });
      }
      await btn(row, "解除关联").click();
    }
    await dismiss(p);
    assert.ok(!JSON.stringify(await backup(p)).includes("blob:"));
    console.log("三本书的 15 个新阅读入口与解除关联通过");
  } finally {
    await p.context().close();
  }
}

async function selectSlide(p, id) {
  await p.locator(".reader-controls select").selectOption(id);
  await wait(p, ".page-meta", id);
}
async function imageReady(p) {
  await p.waitForFunction(() => document.querySelector(".slide img")?.naturalWidth > 1000, null, {
    timeout: 90000,
  });
}

async function personal(b) {
  const p = await open(b, portable, "C18-U03/0");
  try {
    await p.context().setOffline(true);
    await p.locator(".source-trigger").click();
    const drop = p.locator(".reader-controls select");
    assert.equal(await drop.locator("option").count(), 38);
    const only = dialog(p).getByRole("checkbox", { name: "只看有图页" });
    await only.check();
    const ids = await drop.locator("option").evaluateAll((opts) => opts.map((o) => o.value));
    assert.equal(ids.length, 19);
    for (const key of ids) {
      await selectSlide(p, key);
      await imageReady(p);
      const img = p.locator(".slide img");
      assert.ok((await img.getAttribute("alt")).includes("第 " + Number(key.slice(-3)) + " 页"));
    }
    await selectSlide(p, "C18-P022");
    await imageReady(p);
    await wait(p, "dialog", "11 人不能直接");
    await selectSlide(p, "C18-P030");
    await imageReady(p);
    await wait(p, "dialog", "64.35%");
    await only.uncheck();
    await selectSlide(p, "C18-P036");
    await wait(p, ".no-slide", "本页保留页码索引");
    await wait(p, "dialog", "SMN2");
    await selectSlide(p, "C18-P038");
    assert.equal(await p.locator(".slide img").count(), 0);
    console.log("个人版 38 页、19 张原图逐页离线解码、无图页讲解和校注通过");
  } finally {
    await p.context().close();
  }
}

async function updatePages(b) {
  const { PREVIOUS_SITE, PREVIOUS_PERSONAL } = process.env;
  if (!PREVIOUS_SITE || !PREVIOUS_PERSONAL) return;
  const old = await serve(0, PREVIOUS_SITE);
  const p = await open(b, server.url, "C05-U04/0");
  const room = () => p.locator(".source-trigger").click();
  const input = dialog(p).locator("input[type=file]");
  async function createOld() {
    // Respond with the old site at the same temporary origin, as on an upgrade.
    await p.route(server.url + "**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      const response = await route.fetch({ url: new URL(path, old.url).href });
      await route.fulfill({ response });
    });
    await p.reload({ waitUntil: "domcontentloaded" });
    await present(p, "C05-U04/0");
    assert.equal(await p.locator(".chapter-name").count(), 17);
    await room();
    await input.setInputFiles(PREVIOUS_PERSONAL, { timeout: 90000 });
    await imageReady(p);
    await dismiss(p);
    await btn(p, "收藏本节").click();
    await p.unrouteAll({ behavior: "wait" });
    await p.reload({ waitUntil: "domcontentloaded" });
    await present(p, "C05-U04/0");
    assert.equal(await p.locator(".chapter-name").count(), 18);
  }
  try {
    await createOld();
    await room();
    await selectSlide(p, "C05-P042");
    await imageReady(p);
    await dismiss(p);
    await openSide(p, "学习设置");
    await btn(dialog(p), "移除已导入的原页").click();
    await wait(p, "dialog", "确认仅移除 1184 张");
    await btn(dialog(p), "更新原页至第 18 章").click();
    await wait(p, ".page-meta", "C18-P022");
    await wait(p, ".no-slide", "前 17 章");
    await input.setInputFiles({
      name: "wrong.html",
      mimeType: "text/html",
      buffer: Buffer.from("<html></html>"),
    });
    await wait(p, "dialog [role=status]", "本版完整的离线 HTML");
    await dismiss(p);
    await room();
    await imageReady(p);
    await dismiss(p);
    await go(p, "C18-U03/0");
    await room();
    await selectSlide(p, "C18-P022");
    await input.setInputFiles(current, { timeout: 90000 });
    await imageReady(p);
    await dismiss(p);
    await p.reload();
    await present(p, "C18-U03/0");
    await room();
    await selectSlide(p, "C18-P022");
    await imageReady(p);
    await dismiss(p);
    await go(p, "C05-U04/0");
    await room();
    await imageReady(p);
    await dismiss(p);
    await openSide(p, "学习设置");
    await btn(dialog(p), "移除已导入的原页").click();
    await btn(dialog(p), "确认仅移除 1203 张本机原页").click();
    await wait(p, "dialog", "学习进度保留");
    await dismiss(p);
    await p.reload();
    await present(p, "C05-U04/0");
    await room();
    await wait(p, ".no-slide", "可从本机个人版");
    await dismiss(p);
    assert.ok((await backup(p)).saved.includes("C05-U04"));
    console.log("v0.6.0 原站点导入 1184 页，升级保留、错误文件拒绝、替换为 1203 页、移除与收藏保留通过");
  } finally {
    old.stop();
    await p.context().close();
  }
}

try {
  for (const engine of [chromium, webkit]) {
    if ((flags.has("--chrome") && engine !== chromium) || (flags.has("--webkit") && engine !== webkit))
      continue;
    const b = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    try {
      console.log(engine.name(), b.version());
      if (!flags.has("--upgrade-only")) {
        for (const width of engine === chromium ? [1366, 320] : [390, 1024]) await demo(b, width);
        await bookPages(b);
        if (full) await personal(b);
      }
      await oldBackup(b);
      if (full) await updatePages(b);
    } finally {
      await b.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  server.stop();
}
