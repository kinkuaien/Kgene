import { chromium } from "playwright";
import { serve } from "../bin/serve.mjs";
import { inlineModels } from "../labs/reading-index.ts";
import { reviewTopics } from "../app/explorations.ts";
import { getContent } from "../bin/content.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const all = process.argv.includes("--all");
const within = process.argv.slice(2).filter((k) => k.includes("-U"));
const server = await serve(0, process.argv.includes("--preview") ? ".local/preview" : "dist"),
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const ctx = await browser.newContext({
  locale: "zh-CN",
  viewport: { width: 1194, height: 834 },
  reducedMotion: "reduce",
});
const req = createRequire(import.meta.url);
await ctx.addInitScript({ path: req.resolve("axe-core/axe.min.js") });
const page = await ctx.newPage(),
  problems = new Map();
let checked = 0;
async function audit(key) {
  await page.evaluate(() => document.fonts.ready);
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      resultTypes: ["violations"],
    });
    return result.violations.map((v) => ({
      rule: v.id,
      impact: v.impact,
      n: v.nodes.length,
      node: v.nodes[0].target[0],
      why: v.nodes[0].failureSummary?.slice(0, 280),
    }));
  });
  checked++;
  for (const item of issues) {
    const id = item.rule + " " + item.node;
    if (!problems.has(id)) problems.set(id, { item, keys: [key] });
    else problems.get(id).keys.push(key);
  }
}
try {
  await page.goto(server.url);
  await page.locator("h1").waitFor();
  const ids = Object.entries(getContent()).flatMap(([k, u]) =>
    u.map((_, i) => k + "-U" + String(i + 1).padStart(2, "0")),
  );
  const cases = within.length ? within : all ? ids : ids.filter((_, i) => i % 6 === 0);
  const extras = all
    ? [
        ...[...inlineModels.keys()].map((k) => k.replace("/", "/1/fig")),
        ...reviewTopics.map((t) => t.key.replace("/", "/2/")),
        "C13-U05/2/drill",
        "C02-U06/2/drill/example",
      ]
    : [];
  const others = [
    ...extras,
    "C01-U01/2/drill",
    "C05-U04/2/drill",
    "C02-U05/1",
    "C02-U05/2",
    "C02-U04/3/2",
    "C03-U04/3",
    "C05-U04/1",
    "C14-U02/2",
    "C14-U03/3",
    "C01-U04/2",
    "C16-U06/2",
    "C02-U03/2",
    "C03-U02/2/drill/example",
    "C02-U03/2/drill/extension",
    "C05-U04/2",
    "C07-U05/2",
    "C08-U05/2",
    "C13-U05/2",
    "C15-U07/2",
    "C01-U01/2",
    "C17-U03/2",
    "C17-U02/1",
    "C01-U01/0/x-reaction",
    "C01-U01/2/x-trait-scale",
    "C01-U05/0/x-coverage",
    "C01-U05/2/drill/x-coverage",
    "C07-U04/0/x-ring-changes",
    "C07-U04/0/x-time-window",
    "C17-U02/2/x-inbreeding",
    "C14-U02/0/x-variance-estimate",
    "C04-U01/0/x-karyotype",
    "C17-U03/0/x-shared-x",
    "C11-U03/0/x-nested-bars",
    "C18-U01/1/4",
    "C18-U02/1/4",
    "C18-U03/1/2",
    "C18-U04/1/1",
    "C18-U05/1/3",
    "C18-U01/2",
    "C18-U02/2",
    "C18-U03/2",
    "C18-U04/2",
    "C18-U05/2",
    "C18-U01/0/x-group-pairs",
    "C18-U02/0/x-trait-evidence",
    "C18-U03/0/x-family-lod",
    "C18-U04/2/x-study-design",
    "C18-U05/2/x-evidence-level",
    "C18-U03/2/drill/x-family-lod",
    "C18-U04/2/drill/x-cohort-ratio",
    "C18-U05/2/drill/x-rounded-count",
  ];
  for (let key of [...cases, ...(within.length ? [] : others)]) {
    const dest = "#/" + key + (key.includes("/") ? "" : "/0");
    await page.evaluate((s) => {
      location.hash = s;
    }, dest);
    await page.waitForFunction((h) => document.querySelector(".learning")?.dataset.path === h, dest);
    if (key === "C14-U02/2") await page.locator(".tomato summary").click();
    await audit(key);
    if (key.includes("/1/fig") && !key.startsWith("C18-")) {
      const target = page.locator("#figure-" + key.split("fig")[1]);
      await target.locator(".rd-buttons button").first().click();
      const axis = target.locator(".rd-controls > *").first();
      if (await axis.locator("input").count()) {
        const input = axis.locator("input");
        await input.press((await input.inputValue()) === (await input.getAttribute("max")) ? "Home" : "End");
      } else await axis.locator("button[aria-pressed=false]").first().click();
      await target.locator(".rd-original").waitFor();
      const mark = target.locator(".rd-current .rd-canvas button");
      if (await mark.count()) await mark.first().click();
      await audit(key + "-固定对照");
      if (key.startsWith("C02-U03/")) {
        await target.locator(".rd-close").click();
        await target.locator(".rd-closed").waitFor();
        await audit(key + "-收起图解");
        await target.locator(".rd-closed").click();
        await target.locator(".rd-original").waitFor();
        const next = target.locator(".rd-more");
        if (await next.count()) {
          await next.click();
          await audit(key + "-接着练");
        }
      }
    } else if (key.startsWith("C18-") && key.includes("/1/")) {
      const figure = page.locator(".kg18-inline");
      await figure.locator(".seg button").nth(1).click();
      await audit(key + "-改条件");
      if (key.startsWith("C18-U03/")) {
        await figure.getByRole("button", { name: "相位未知" }).click();
        await audit(key + "-未知");
      }
    } else if (key.includes("/0/x-")) {
      await page.locator(".topic-sources > button").click();
      await audit(key + "-书页");
      if (key.endsWith("/x-variance-estimate")) {
        await page.locator('.topic-reader select:has(option[value="71"])').selectOption("71");
        await page.locator(".reading-note summary").click();
        await audit(key + "-核对提示");
      }
    } else if (key.includes("/2/x-")) {
      if (await page.locator(".study .warm-option").count())
        await page.locator(".study .warm-option").first().click();
      await page.locator(".study .walk-timeline button").last().click();
      await audit(key + "-结论");
    } else if (!key.includes("/")) {
      await page.locator(".lab-original .compare-start:visible").click();
      await page.locator(".contrast-why button").click();
      await audit(key + "-对照");
    } else if (/-U\d+\/2$/.test(key)) {
      await page.locator(".warm-option").first().click();
      await page.locator(".walk-guide .primary").click();
      await page.locator(".data-figure button").last().click();
      await audit(key + "-点选");
      if (await page.locator(".try-step").count()) {
        await page.locator(".try-links button").click();
        await audit(key + "-试推提示");
        await page.locator(".try-links button").click();
        await audit(key + "-试推解答");
      }
      if (key === "C01-U04/2" || key === "C16-U06/2") {
        await page.locator(".walk-guide .text").click();
        await page.locator(".change-condition summary").click();
        await page.locator(".condition-options button").last().click();
        await page.locator(".change-condition .warm-option:visible").first().click();
        await audit(key + "-换条件");
      }
    } else if (key.includes("/2/drill")) {
      await page.locator(".guide-toggle").click();
      await audit(key + "-分步题");
      if (await page.locator(".guide-input").count()) {
        await page.locator(".guide-input").fill("-1000000");
        await page.locator(".guide-input").press("Enter");
      } else {
        await page.getByRole("button", { name: "本步提示", exact: true }).click();
      }
      await audit(key + "-中间提示");
      await page.getByRole("button", { name: "看本步解法", exact: true }).click();
      await audit(key + "-本步解法");
      await page.locator(".guide-toggle").click();
      await page.getByRole("button", { name: "给我提示" }).click();
      await page.getByRole("button", { name: "看第一步" }).click();
      await audit(key + "-分步提示");
      await page.getByRole("button", { name: "查看解法" }).click();
      await page.locator(".proof button").last().click();
      await audit(key + "-复算");
      await page.locator(".replay-steps button").nth(1).click();
      await audit(key + "-回看步骤");
      if (key.startsWith("C13-U05/")) {
        await page.locator(".interval-map button").first().click();
        await audit(key + "-对齐");
      }
    }
  }
  if (!within.length) {
    // 对照课本位于知识讲解，单独导航以免依赖测试用例的排列顺序。
    await page.goto(server.url + "#/C17-U02/1");
    await page.locator('.learning[data-path="#/C17-U02/1"]').waitFor();
    for (const item of [
      "复习与自测",
      "搜索课程",
      "我的学习",
      "单元笔记",
      "学习设置",
      "原课件",
      "课程说明",
      "对照课本",
    ]) {
      await page
        .getByRole("button", { name: item === "原课件" ? /^原课件 / : item, exact: true })
        .first()
        .click();
      await page.locator("dialog[open]").waitFor();
      await audit(item);
      if (item === "搜索课程") {
        for (const name of ["公式速查", "找练习", "换数练习", "专题探究", "查课本"]) {
          await page.locator("dialog").getByRole("button", { name, exact: true }).click();
          await audit(name);
        }
      }
      if (item === "复习与自测") {
        for (const name of ["专题", "术语翻卡", "自测"]) {
          await page.locator("dialog").getByRole("button", { name, exact: true }).click();
          await audit(name);
        }
        await page
          .locator("dialog")
          .getByRole("button", { name: /开始自测/ })
          .click();
        await audit("答题");
      }
      await page.keyboard.press("Escape");
      await page.locator("dialog").waitFor({ state: "detached" });
    }
    await page.keyboard.press("Control+k");
    await page.getByRole("searchbox").waitFor();
    assert.ok(await page.getByRole("searchbox").evaluate((el) => document.activeElement === el));
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 820, height: 1100 });
    const toggle = page.getByRole("button", { name: "课程目录", exact: true });
    await toggle.click();
    await page.locator(".sidebar").waitFor();
    await audit("小屏目录");
    await page.keyboard.press("Escape");
    await page.locator(".sidebar").waitFor({ state: "hidden" });
  }
  for (const { item, keys } of problems.values())
    console.log(keys.slice(0, 8).join("/"), keys.length, JSON.stringify(item));
  console.log("axe-core 无障碍规则检查", checked, "个界面，发现", problems.size, "类问题。");
  assert.equal(problems.size, 0);
} finally {
  await browser.close();
  server.stop();
}
