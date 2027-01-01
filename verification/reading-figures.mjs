// Operate the rendered controls with a disposable profile, including offline single files.
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { axisCount, axisValue, defaults, replaceValue } from "../app/explore-kit.ts";
import { inlineModels, inlineTitles, applicationTitles, illustratedBlocks } from "../labs/reading-index.ts";
import { practiceAfterFigure } from "../app/figure-practice.ts";
import { dismiss } from "./learning-record.mjs";

const args = new Set(process.argv.slice(2));
const folder = "output/playwright/reading";
mkdirSync(folder, { recursive: true });
const server = process.env.READING_EDITION ? null : await serve(0);
const url = server?.url ?? pathToFileURL(process.env.READING_EDITION).href;
const route = (k) => "#/" + k.replace("/", "/1/fig");
const specs = [...inlineModels].map(([key, s]) => {
  const x = defaults(s);
  const get = (v) => {
    const { graphic, outcome, why } = s.show(v);
    return { outcome, why, title: graphic.title, kind: graphic.kind };
  };
  const moves = s.axes.map((a, i) => {
    const v = axisValue(a, x[i] === axisValue(a, 0) ? axisCount(a) - 1 : 0);
    return { i, v, ...get(replaceValue(x, i, v)) };
  });
  const [unit, block] = key.split("/");
  const tasks = practiceAfterFigure(unit, Number(block)).map((x) => ({
    title: x.title,
    buttons: [...(x.example ? ["分步推演"] : []), ...(x.practice ? ["换数练习"] : [])],
  }));
  return { key, title: s.title, route: route(key), initial: get(x), moves, tasks };
});
const cases = args.has("--fast")
  ? [[chromium, 375]]
  : args.has("--narrow")
    ? [[webkit, 320, true]]
    : args.has("--files")
      ? [[webkit, 1024]]
      : [
          [chromium, 1366],
          [webkit, 390],
          [chromium, 320],
          [webkit, 1024],
          [webkit, 320, true],
        ];

async function exercise(specs) {
  const $ = (s) => document.querySelector(s);
  const issues = new Set(),
    probes = new Set();
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const cost = { figures: 0, axes: 0, inspect: 0, compare: 0, links: 0 };
  const ensure = (v, msg) => {
    if (!v) throw Error(location.hash + " " + msg);
  };
  const fire = async (el) => {
    ensure(el && !el.disabled, "控件不可用");
    el.click();
    await Promise.resolve();
    await Promise.resolve();
  };
  const set = async (el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
  };
  function overflow(box, tag) {
    const rect = box.getBoundingClientRect();
    for (const el of [box, ...box.querySelectorAll("*")]) {
      if (
        !(el instanceof HTMLElement) ||
        el.matches(".rd-assist,.rd-scale em,small.power-label,.rd-gridlines") ||
        !el.clientWidth
      )
        continue;
      const b = el.getBoundingClientRect();
      if (el.scrollWidth > el.clientWidth + 2 || b.right > rect.right + 3 || b.left < rect.left - 3) {
        const key =
          tag +
          " " +
          (el.className || el.tagName) +
          " " +
          el.clientWidth +
          "/" +
          el.scrollWidth +
          " " +
          el.textContent.trim().slice(0, 16);
        issues.add(key);
      }
    }
  }
  for (const { route, key, title, initial, moves, tasks } of specs) {
    location.hash = route;
    for (let i = 0; i < 350 && $(".learning")?.dataset.path !== route; i++) await tick();
    const root = $(`.reading-graphic[data-key="${key}"]`);
    ensure(root && $(".learning")?.dataset.path === route, "定位图解");
    ensure(root.querySelector("figcaption").textContent.includes(title), title);
    const current = (s) => root.querySelector(".rd-current " + s);
    const check = (spec) => {
      const box = current(".rd-canvas");
      ensure(box?.dataset.kind === spec.kind && box.textContent.includes(spec.title), "图题 " + spec.title);
      ensure(
        current(".rd-summary").textContent === spec.outcome &&
          root.querySelector(".rd-why").textContent === spec.why,
        "读图解释 " + spec.outcome,
      );
    };
    const [pin, reset] = root.querySelectorAll(".rd-buttons button");
    check(initial);
    overflow(root, key);
    const more = root.querySelector(".rd-more");
    ensure(!!more === !!tasks.length, "练习入口");
    if (more) {
      await fire(more);
      const rows = [...root.querySelectorAll(".rd-task")].map((row) => ({
        title: row.querySelector("b").innerText,
        buttons: [...row.querySelectorAll("button")].map((b) => b.innerText),
      }));
      ensure(JSON.stringify(rows) === JSON.stringify(tasks), "练习标题和按钮 " + key);
      cost.links += rows.reduce((n, row) => n + row.buttons.length, 0);
      overflow(root, key + " 接着练");
      await fire(more);
      ensure(!root.querySelector(".rd-task"), "收起关联");
    }
    probes.add(initial.kind);
    cost.figures++;
    const inspect = current(".rd-drawing button[aria-pressed],.data-figure button[aria-pressed]");
    if (inspect) {
      await fire(inspect);
      ensure(inspect.getAttribute("aria-pressed") === "true", "点选图中元素");
      await fire(inspect);
      ensure(inspect.getAttribute("aria-pressed") === "false", "取消点选");
      cost.inspect++;
    }
    const chart = current(".rd-plot input");
    if (chart) {
      const prev = chart.getAttribute("aria-valuetext");
      await set(chart, chart.value === "0" ? chart.max : 0);
      ensure(chart.getAttribute("aria-valuetext") !== prev, "移动读数");
      check(initial);
      cost.inspect++;
    }
    for (const move of moves) {
      await fire(pin);
      ensure(root.querySelector(".rd-message") && pin.getAttribute("aria-pressed") === "true", "固定");
      const axis = root.querySelector(".rd-controls").children[move.i];
      if (axis.querySelector("input")) await set(axis.querySelector("input"), move.v);
      else await fire(axis.querySelectorAll("button")[move.v]);
      check(move);
      cost.axes++;
      ensure(root.querySelector(".rd-original .rd-summary")?.textContent === initial.outcome, "固定值变化");
      cost.compare++;
      overflow(root, key + " 对照");
      await fire(pin);
      check(move);
      ensure(!root.querySelector(".rd-original"), "取消对照");
      await fire(reset);
      check(initial);
    }
  }
  return { cost, issues: [...issues], kinds: [...probes] };
}

const btn = (p, name) => p.getByRole("button", { name, exact: typeof name === "string" });
async function jumps(page) {
  const wait = (k) =>
    page.waitForFunction((k) => document.querySelector(".learning")?.dataset.path === k, route(k));
  const first = specs.find((s) => illustratedBlocks(s.key.split("/")[0]).length > 1);
  const id = first.key.split("/")[0];
  const [a, b] = illustratedBlocks(id);
  await page.goto(url + "#/" + id + "/1");
  await btn(page, /本节图解/).click();
  await wait(id + "/" + a);
  const fig = page.locator("#figure-" + a);
  await fig.locator(".rd-buttons button").first().click();
  await btn(fig, "下一幅").click();
  await wait(id + "/" + b);
  await btn(page.locator("#figure-" + b), "上一幅").click();
  await wait(id + "/" + a);
  assert(await fig.locator(".rd-message").isVisible());
  await page.getByLabel("本节目录", { exact: true }).selectOption("figure-" + b);
  await wait(id + "/" + b);
  await page.goBack();
  await wait(id + "/" + a);
  await fig.locator(".rd-message").waitFor();
  await fig.locator(".rd-close").click();
  await fig.locator(".rd-closed").waitFor();
  assert(await fig.locator(".rd-message").isHidden());
  await fig.locator(".rd-closed").click();
  assert(await fig.locator(".rd-message").isVisible());
  await btn(page, "收起图解").click();
  assert.equal(await page.locator(".reading-graphic .rd-closed").count(), illustratedBlocks(id).length);
  await btn(page, "展开图解").click();
  assert(await fig.locator(".rd-message").isVisible());
  await btn(page, "收起图解").click();
  await page.getByLabel("本节目录", { exact: true }).selectOption("figure-" + b);
  await wait(id + "/" + b);
  await page.locator("#figure-" + b + " .rd-current").waitFor();
  assert(await fig.locator(".rd-message").isHidden());
  await btn(page, "搜索课程").filter({ visible: true }).first().click();
  const dialog = page.locator("dialog[open]");
  await btn(dialog, "互动图解").click();
  const summary = dialog.locator(".result-summary");
  await summary.filter({ hasText: String(inlineTitles.size) }).waitFor();
  await dialog.locator("input").first().fill(first.title);
  await dialog.locator("button").filter({ hasText: first.title }).first().click();
  await wait(first.key);
  await page.locator("#figure-" + first.key.split("/")[1] + " .rd-current").waitFor();
  // Open a formula linked to an in-paragraph figure even when the current section is collapsed.
  await page.goto(url + "#/C02-U03/1");
  await btn(page, "收起图解").click();
  await btn(page, "搜索课程").filter({ visible: true }).first().click();
  await btn(dialog, "公式速查").click();
  await dialog.getByLabel("检索章节").selectOption("C02");
  await dialog.getByRole("searchbox").fill("2.3");
  const card = dialog.locator(".lookup").filter({ hasText: "已知平滑就要换分母" });
  await btn(card, "看图解").click();
  await wait("C02-U03/2");
  await page.locator("#figure-2 .rd-current .rd-square").waitFor();
  const grid = page.locator("#figure-2");
  await btn(grid, "固定对照").click();
  await btn(grid, "所有种子").click();
  await btn(grid, "接着练").click();
  await btn(grid, "换数练习").click();
  await page.locator('.learning[data-path="#/C02-U03/2/drill/example"]').waitFor();
  await page.locator(".final-response input").fill("７／");
  await page.goBack();
  await grid.locator(".rd-original").waitFor();
  assert.match(await grid.locator(".rd-original .rd-summary").textContent(), /2\/3/);
  assert.match(await grid.locator(".rd-current .rd-summary").textContent(), /2\/4/);
  await btn(grid, "接着练").click();
  await btn(grid, "换数练习").click();
  assert.equal(await page.locator(".final-response input").inputValue(), "７／");
  await page.goBack();
  await grid.locator(".rd-original").waitFor();
  await btn(grid, "重置").click();
  for (const [key, title] of Object.entries(applicationTitles)) {
    await page.goto(url + route(key));
    await wait(key);
    await page.locator(".reading-graphic").filter({ hasText: title }).first().waitFor();
  }
}
let faults = 0;
try {
  for (const [engine, width, big] of cases) {
    const label = engine.name() + "-" + width + (big ? "-large" : "");
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    const errors = [];
    try {
      const page = await browser.newPage({
        viewport: { width, height: 932 },
        locale: "zh-CN",
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(7500);
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 160));
      });
      await page.goto(url);
      await page.locator(".learning").waitFor();
      if (big) {
        await btn(page, "课程目录").click();
        await btn(page.locator(".sidebar"), "学习设置").click();
        await btn(page, "大号").click();
        await dismiss(page);
      }
      const result = await page.evaluate(exercise, specs);
      const file = folder + "/" + label;
      writeFileSync(file + ".json", JSON.stringify({ ...result, errors }, null, 2));
      console.log(
        label,
        result.cost,
        "种类",
        result.kinds.length,
        "溢出",
        result.issues.length,
        result.issues.slice(0, 2),
      );
      assert.equal(result.cost.figures, specs.length);
      if (result.issues.length) faults++;
      if (!args.has("--no-shots")) {
        const seen = new Set();
        for (const s of specs) {
          if (seen.has(s.initial.kind)) continue;
          seen.add(s.initial.kind);
          await page.goto(url + s.route);
          const fig = page.locator(`.reading-graphic[data-key="${s.key}"]`);
          await fig.screenshot({ path: file + "-" + s.initial.kind + ".png" });
        }
      }
      await jumps(page);
      assert.deepEqual(errors, []);
      console.log(label, "检索、前进后退、节内切换及第 18 章定位通过");
    } finally {
      await browser.close();
    }
  }
} finally {
  server?.stop();
}
assert.equal(faults, 0, "检查图解容器的宽度");
