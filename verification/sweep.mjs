import fs from "node:fs";
import { chromium, webkit } from "playwright";
import { getContent } from "../bin/content.mjs";
import { serve } from "../bin/serve.mjs";
import assert from "node:assert/strict";
const args = new Set(process.argv.slice(2));
const content = getContent();
const targets = JSON.parse(fs.readFileSync("course/feedback.json", "utf8"));
const results = [];
const target = args.has("--preview") ? ".local/preview" : "dist";
const server = await serve(0, target);
const screens = args.has("--fast")
  ? [[chromium, 375, false]]
  : args.has("--mobile")
    ? [[webkit, 320, true]]
    : args.has("--wide")
      ? [[chromium, 1280, true]]
      : [
          [chromium, 1366, true],
          [webkit, 390, true],
          [chromium, 320, false],
          [webkit, 1024, false],
        ];
const logdir = "output/qa";
fs.mkdirSync(logdir, { recursive: true });
async function chapter({ lessons, id, extended, geometry, anchors }) {
  const issues = [],
    overlap = [],
    metrics = { lessons: 0, checks: 0, exercises: 0, materials: 0, controls: 0, roundTrips: 0 };
  const $ = (s) => document.querySelector(s),
    $$ = (s) => Array.from(document.querySelectorAll(s));
  let unit = id,
    context = "";
  const note = (s) => issues.push([unit, context, s]);
  const tick = () => new Promise((r) => setTimeout(r, 0));
  async function until(ok, hint) {
    for (let i = 0; i < 100; i++) {
      if (ok()) return;
      await tick();
    }
    throw Error(unit + " " + context + " " + hint + " " + $(".learning")?.innerText.slice(0, 180));
  }
  const contentBox = () => $(".learning");
  function check() {
    metrics.checks++;
    const t = contentBox().innerText;
    if (/(?:NaN|Infinity|undefined|\\frac\{|这页暂时无法显示|null%|\[object Object\])/.test(t))
      note(
        "文本异常 " +
          t.match(
            /.{0,15}(?:NaN|Infinity|undefined|\\frac\{|这页暂时无法显示|null%|\[object Object\]).{0,22}/,
          )?.[0],
      );
    if ($(".katex-error")) note("公式错误");
    for (const n of $$(
      ".scroll,.lesson,.headline,.learning,.exp-body,.experiment,.controls,.chart,.paper,.challenge,.case,.quiz,.case-options,.exp-head,.lesson-tabs,.unit-end,.walk,.exp-footer,.q-nav,.case-prompt,.glossary,.legend,.step-tools",
    )) {
      if (n.clientWidth && n.scrollWidth > n.clientWidth + 2)
        note(
          "超宽 " + n.className + " " + n.scrollWidth + "/" + n.clientWidth + " " + n.innerText.slice(0, 23),
        );
    }
    for (const n of $$(
      ".learning button,.learning select,.learning input,.learning label,.learning svg[role=img]",
    )) {
      const b = n.getBoundingClientRect();
      if (!b.width) continue;
      const clip = n.closest(".formula, .table-scroll, .table-wrap, .wide-table, .link-table, .matrix-scroll");
      if ((b.right > innerWidth + 3 || b.left < -2) && !clip)
        note("控件超出屏幕 " + n.tagName + " " + (n.textContent || n.getAttribute("aria-label"))?.slice(0, 25));
    }
    if (!geometry) return;
    for (const plot of $$(".learning svg")) {
      const items = [...plot.querySelectorAll("text")].filter(
        (n) => n.textContent.trim() && n.getBoundingClientRect().width,
      );
      const labels = items.map((n) => ({ text: n.textContent, b: n.getBoundingClientRect() })),
        bounds = plot.getBoundingClientRect();
      for (let i = 0; i < labels.length; i++) {
        const { text, b } = labels[i];
        if (
          b.left < bounds.left - 3 ||
          b.right > bounds.right + 3 ||
          b.top < bounds.top - 3 ||
          b.bottom > bounds.bottom + 3
        )
          overlap.push([
            unit,
            context,
            text,
            "out",
            Math.round(
              Math.max(
                bounds.left - b.left,
                b.right - bounds.right,
                bounds.top - b.top,
                b.bottom - bounds.bottom,
              ),
            ),
          ]);
        for (let j = 0; j < i; j++) {
          const r = labels[j].b;
          const dx = Math.min(b.right, r.right) - Math.max(b.left, r.left);
          const dy = Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top);
          if (dx > 1 && dy > 1 && dx * dy > 0.12 * Math.min(b.width * b.height, r.width * r.height))
            overlap.push([unit, context, text, labels[j].text, Math.round(dx) + "×" + Math.round(dy)]);
        }
      }
    }
  }
  async function click(el) {
    if (!el) throw Error("缺少按钮 " + unit + " " + context);
    el.click();
    await Promise.resolve();
    await Promise.resolve();
  }
  async function change(el, val) {
    const isInput = el.tagName === "INPUT";
    Object.getOwnPropertyDescriptor(
      isInput ? HTMLInputElement.prototype : HTMLSelectElement.prototype,
      "value",
    ).set.call(el, String(val));
    el.dispatchEvent(new Event(isInput ? "input" : "change", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
  }
  for (const [i, u] of lessons.entries()) {
    context = "互动演示";
    unit = id + "-U" + String(i + 1).padStart(2, "0");
    await click($$("#units-" + id + " button")[i]);
    await until(() => contentBox()?.dataset.path === "#/" + unit + "/0" && $(".experiment"), "互动页未出现");
    metrics.lessons++;
    if (!$("h1").innerText.includes(u.title)) note("标题不符 " + $("h1").innerText);
    check();
    const controls = $$(
      ".experiment button:not(.reset):not(.compare-start):not(:disabled),.experiment input:not(:disabled),.experiment select:not(:disabled)",
    );
    if (!controls.length) note("缺少交互控件");
    let chosen = 0;
    for (const c of controls) {
      if (!c.isConnected || c.disabled || !c.getBoundingClientRect().width) continue;
      if (c.matches("input[type=range]")) {
        for (const v of [c.max, c.min]) {
          context = c.getAttribute("aria-label") + "=" + v;
          await change(c, v);
          metrics.controls++;
          check();
        }
      } else if (c.matches("select")) {
        context = c.getAttribute("aria-label") + "=末项";
        await change(c, c.options[c.options.length - 1].value);
        metrics.controls++;
        check();
      } else if (
        chosen < 2 &&
        c.matches("button,input[type=checkbox]") &&
        !c.matches('[aria-pressed="true"]')
      ) {
        context = "切换 " + (c.innerText || c.getAttribute("aria-label") || "").slice(0, 18);
        await click(c);
        chosen++;
        metrics.controls++;
        check();
      }
    }
    if ($(".experiment .reset")) await click($(".experiment .reset"));
    context = "归类";
    await click($(".extra-challenge summary"));
    check();
    for (const [k, [prompt, g]] of u.explore.items.entries()) {
      if (k && !extended) break;
      await click($$(".challenge-chips button")[k]);
      if ($(".case-prompt")?.textContent !== prompt) note("材料不符");
      await click($$(".case-options button")[g]);
      metrics.materials++;
      if (!$(".case-options .ok")) note("归类答案不符");
    }
    check();
    if (!extended) continue;
    context = "知识讲解";
    await click($$(".lesson-tabs button")[1]);
    await until(() => $(".glossary"), "缺少术语");
    if ($$(".section .line-title").length !== u.blocks.length) note("讲解段数");
    for (const btn of $$(".step-tools button")) if (btn.textContent === "全部展开") await click(btn);
    if ($$(".eq-row .katex").length !== u.blocks.flatMap((b) => b.formula ?? []).length) note("未呈现全部公式");
    // A scrolling formula can be clipped even when the entire page fits.
    await document.fonts.ready;
    for (const node of $$(".paper .formula:not(.inline)")) {
      if (node.scrollWidth > node.clientWidth + 2)
        note("算式需横向滚动 " + node.querySelector("annotation")?.textContent);
      if (!node.querySelector("math")) note("缺少可读算式");
    }
    check();
    context = "例题推演";
    await click($$(".lesson-tabs button")[2]);
    await until(() => $(".case"), "缺少例题");
    await click($(".walk .text"));
    if ($$(".walk-row").length !== u.worked.steps.length || $(".conclusion p")?.textContent !== u.worked.answer)
      note("例题解答不全");
    check();
    context = "随堂练习";
    await click($$(".lesson-tabs button")[3]);
    await until(() => $(".quiz"), "缺少练习");
    for (const [k, q] of u.questions.entries()) {
      if (k) await click($$(".q-nav button")[k]);
      if ($(".quiz h2")?.textContent !== q.prompt) note("题目不符 " + k);
      if (q.kind === "number") await change($(".quiz input"), q.answer);
      else await click($$(".quiz .choices button")[q.correct]);
      if ($(".quiz .feedback")) await click($(".walk-actions .text.alt"));
      if (q.kind === "number" && $(".quiz input")?.value === "") await change($(".quiz input"), q.answer);
      if (q.kind === "choice" && !$(".quiz .picked")) await click($$(".quiz .choices button")[q.correct]);
      await click($(".quiz button[type=submit]"));
      if (!$(".feedback.right")) note("未判为正确 " + k);
      metrics.exercises++;
      check();
      const back = $$(".walk-actions button").find((b) => b.textContent.trim() === "复习讲解");
      await click(back);
      const index = anchors[unit + "/q" + k] - 1;
      await until(() => $("#section-" + index + "[data-found]"), "复习讲解没有返回对应考点");
      const related = $$("#section-" + index + " .section-practice button").find(
        (b) => b.textContent.replace(/\s/g, "") === "练习第" + (k + 1) + "题",
      );
      await click(related);
      await until(
        () => contentBox()?.dataset.path === "#/" + unit + "/3/" + k && $(".quiz .feedback.right"),
        "考点未回到原题与答题反馈",
      );
      if ($(".quiz h2")?.textContent !== q.prompt) note("回跳到其他题目 " + k);
      metrics.roundTrips++;
    }
  }
  return { issues, overlap, metrics };
}
try {
  for (const [engine, width, extended] of screens) {
    const b = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    try {
      const ctx = await b.newContext({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
        locale: "zh-CN",
        serviceWorkers: "block",
      });
      const browser = engine.name();
      const issues = [],
        overlap = [],
        stats = {};
      for (const [id, lessons] of Object.entries(content)) {
        const page = await ctx.newPage();
        try {
          page.on("pageerror", (e) => issues.push([id, "JS", e.message]));
          page.on("console", (e) => {
            if (
              e.type() === "error" &&
              !/Service Worker|ServiceWorker|Failed to load resource: the server responded with a status of 404/.test(
                e.text(),
              )
            )
              issues.push([id, "console", e.text().slice(0, 220)]);
          });
          await page.goto(server.url + "#/" + id + "-U01/0");
          await page.waitForSelector(".learning");
          await page.evaluate(() => document.fonts.ready);
          const anchors = Object.fromEntries(
            Object.entries(targets)
              .filter(([key]) => key.startsWith(id + "-"))
              .map(([key, v]) => [key, v.block]),
          );
          const r = await page.evaluate(chapter, { id, lessons, extended, geometry: true, anchors });
          for (const k in r.metrics) stats[k] = (stats[k] || 0) + r.metrics[k];
          issues.push(...r.issues);
          overlap.push(...r.overlap);
        } catch (e) {
          issues.push([id, "执行异常", e.message.slice(0, 310)]);
        } finally {
          await page.close();
        }
      }
      const report = { browser, width, extended, stats, issues, overlap };
      console.log(browser, width, stats, "异常", issues.length, "需查看图中文字", overlap.length);
      if (issues.length) console.log(issues.slice(0, 4));
      if (overlap.length) console.log(overlap.slice(0, 4));
      fs.writeFileSync(logdir + "/sweep-" + browser + width + ".json", JSON.stringify(report, null, 2));
      results.push(report);
    } finally {
      await b.close();
    }
  }
} finally {
  server.stop();
}
for (const r of results) {
  assert.equal(r.issues.length, 0, r.browser + " " + r.width + " 见 " + logdir);
  assert.equal(r.stats.lessons, 123);
  if (r.extended) {
    assert.equal(r.stats.exercises, 369);
    assert.equal(r.stats.materials, 642);
  }
}
