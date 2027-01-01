import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { investigations, quantitative } from "../app/explorations.ts";
import { axisCount, axisValue, defaults } from "../app/explore-kit.ts";
import { answerLabel, buildDrill } from "../app/drills.ts";
import { backup, btn, dialog, dismiss, importRecord, wait } from "./learning-record.mjs";

const args = new Set(process.argv.slice(2));
const output = "output/qa";
mkdirSync(output, { recursive: true });
function fixture(t, index) {
  const [unit, key] = t.key.split("/");
  const axes = t.axes.map((a) => ({
    start: a.start,
    range: "min" in a,
    change: axisValue(a, a.start === axisValue(a, 0) ? axisCount(a) - 1 : 0),
    n: axisCount(a),
  }));
  const initial = t.solve(defaults(t)),
    q = t.solve(axes.map((a) => a.change));
  const seed = Math.imul(index + 17, 0x9e3779b9) >>> 0;
  const practice = t.kind === "numeric" ? buildDrill(t.key, seed) : null;
  return {
    key: t.key,
    unit,
    title: t.title,
    axes,
    live: "#/" + unit + "/0/" + key,
    walk: "#/" + unit + "/2/" + key,
    drill: "#/" + unit + "/2/drill/" + key,
    initial: initial.prompt,
    q: {
      prompt: q.prompt,
      count: q.steps.length,
      figures: q.stepFigures.map((f) => f.title),
      proof: q.proof.title,
      first: q.figure.title,
      result: q.result,
      decision: q.check?.answer,
      firstTry: q.guide?.[0],
      answer: t.kind === "numeric" ? answerLabel(q) : null,
    },
    slides: t.refs.slides ?? [],
    books: Object.entries(t.refs)
      .filter(([k]) => k !== "slides")
      .map(([, ns]) => ns),
    seed,
    practice: practice && { prompt: practice.prompt, answer: answerLabel(practice) },
  };
}

// Use visible controls throughout. Batch related clicks in the page to keep
// the per-condition checks affordable on WebKit as well as Chromium.
async function runInPage({ items, extended }) {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s));
  const issues = new Set();
  const counts = { live: 0, axes: 0, figures: 0, steps: 0, checks: 0, links: 0, practice: 0 };
  const next = () => new Promise((r) => setTimeout(r, 0));
  function check(ok, msg) {
    if (!ok) throw Error(location.hash + " " + msg);
  }
  async function until(cb, msg) {
    for (let i = 0; i < 160; i++) {
      if (cb()) return;
      await next();
    }
    check(false, msg);
  }
  async function nav(hash) {
    if (location.hash !== hash) location.hash = hash;
    await until(() => $(".learning")?.dataset.path === hash, "无法定位 " + hash);
  }
  async function click(node) {
    check(node && !node.disabled, "按钮缺失");
    node.click();
    await Promise.resolve();
    await Promise.resolve();
  }
  async function emit(el, value) {
    const base = el.tagName === "SELECT" ? HTMLSelectElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(base.prototype, "value").set.call(el, String(value));
    el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
  }
  function inspect(part) {
    const root = $(".study") ?? $(".drill");
    if (/undefined|NaN|Infinity|\[object Object\]|待补|�|这页暂时无法显示/.test(root.innerText))
      issues.add(location.hash + " " + part + " 文字异常");
    for (const el of all(
      ".scroll,.learning,.study,.study-tabs,.study-pick,.study-live,.study-observe,.study-plot,.range-axis,.choice-axis,.choice-axis button,.curve-field,.curve-endpoints,.walk-timeline,.step-frame,.study .walk-board,.study .walk-actions,.study .walk-guide,.study .data-figure,.study .figure-matrix,.study .strip-cells,.study .figure-tree,.study .data-figure button,.study .warm-option,.study .warm-up,.study .walk-row,.study .study-recap,.study .topic-explanation,.study .topic-reader,.study .topic-actions,.study .topic-reader button,.topic-worked,.study .study-sketch,.study .study-draft,.drill .topic-back,.drill .proof,.try-step,.try-links,.try-input,.try-response,.try-options button",
    )) {
      if (!el.clientWidth || el.scrollWidth <= el.clientWidth + 3) continue;
      issues.add(
        location.hash +
          " " +
          part +
          " " +
          el.className +
          " " +
          el.scrollWidth +
          "/" +
          el.clientWidth +
          " " +
          el.textContent.trim().slice(0, 26),
      );
    }
    for (const btn of all(".study .data-figure button")) {
      const r = btn.getBoundingClientRect();
      if (r.width && (r.width < 23.99 || r.height < 23.99))
        issues.add(
          location.hash + " " + part + " 触控范围 " + Math.round(r.width) + "×" + Math.round(r.height),
        );
    }
    for (const el of all(".study .study-sketch svg")) {
      const r = el.getBoundingClientRect(),
        boxes = [];
      for (const label of el.querySelectorAll("text")) {
        const b = label.getBoundingClientRect();
        if (b.left < r.left - 2 || b.top < r.top - 2 || b.bottom > r.bottom + 2 || b.right > r.right + 2)
          issues.add(location.hash + " 图注越界 " + label.textContent);
        for (const a of boxes)
          if (
            Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
            Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1
          )
            issues.add(location.hash + " 图注重叠 " + label.textContent);
        boxes.push(b);
      }
    }
  }
  async function mark(name) {
    const f = $(".study .data-figure");
    check(f?.querySelector("figcaption").textContent.trim() === name, "图题不符 " + name);
    const button = f.querySelector("button");
    await click(button);
    check(button.getAttribute("aria-pressed") === "true", "图示点选未被记录");
    counts.figures++;
  }
  for (const t of items) {
    try {
      await nav(t.live);
      const root = $(".study");
      check(
        root?.dataset.study === t.key && root.querySelector("h2").textContent.includes(t.title),
        "专题不符",
      );
      check($(".study-context").textContent.includes(t.initial), "预设题面有误");
      check($(".chapter-topics"), "缺少本章入口");
      counts.live++;
      inspect("初始");
      const axes = all(".study-controls > .range-axis,.study-controls > .choice-axis");
      check(axes.length === t.axes.length, "条件数不符");
      for (const [i, a] of t.axes.entries()) {
        const axis = axes[i];
        if (a.range) {
          await emit(axis.querySelector("input"), a.change);
          check(+axis.querySelector("input").value === a.change, "数轴未更新");
        } else {
          const button = axis.querySelectorAll("button")[a.change];
          await click(button);
          check(button.getAttribute("aria-pressed") === "true", "条件未更新");
        }
        counts.axes++;
      }
      await until(() => $(".study-context")?.textContent.includes(t.q.prompt), "条件变化未生成对应题目");
      await mark(t.q.proof);
      if (t.practice) {
        check($(".study-plot strong").textContent.startsWith(t.q.answer), "曲线当前答案不符");
        if (t.axes.length > 1) {
          for (const [i, a] of t.axes.entries()) {
            await emit($(".curve-top select"), i);
            check(all(".curve-field circle").length === a.n, "横轴点数不符");
          }
        }
      } else check($(".study-decision").textContent === t.q.result, "判断结果有误");
      await click($(".topic-sources > button"));
      const links = all(".topic-slide .pg-link");
      check(
        links.length === t.slides.length &&
          t.slides.every((n, i) => links[i].textContent.includes("第 " + n + " 页")),
        "课件定位不符",
      );
      const books = all(".topic-reader");
      check(books.length === t.books.length, "阅读定位数有误");
      const actual = books.map((b) =>
        b.querySelector("select")
          ? Array.from(b.querySelector("select").options, (o) => +o.value)
          : [Number(b.querySelector("strong").textContent.match(/\d+/)[0])],
      );
      check(
        t.books.every((ns) => actual.some((v) => String(v) === String(ns))),
        "未显示指定的课本页",
      );
      counts.links += books.length + links.length;
      inspect("条件与来源");
      await click($(".use-settings"));
      await until(() => $(".learning")?.dataset.path === t.walk, "不能转入推演");
      check($(".study .case-prompt")?.textContent === t.q.prompt, "推演未带入条件");
      await mark(t.q.first);
      if (!t.practice) {
        const options = all(".warm-up button");
        await click(options[1 - t.q.decision]);
        check($(".warm-reason")?.dataset.okay === "false", "错误判断应可纠正");
        await click(options[t.q.decision]);
        check($(".warm-reason")?.dataset.okay === "true", "正解未确认");
        counts.checks++;
      } else {
        const p = t.q.firstTry;
        check($(".try-step")?.dataset.status === "editing" && !$(".try-response"), "专题自查初始状态");
        await click($(".try-links button"));
        check($(".try-response") && !$(".study-outcome"), "提示未显示或结论泄露");
        if (p.kind === "choice") await click(all(".try-options button")[p.answer]);
        else {
          await emit($(".try-input input"), p.answer);
          await click($(".try-input button"));
        }
        check($(".try-step").dataset.status === "right" && !$(".study-outcome"), "当前条件下的专题试算");
        await click($(".study-hint summary"));
      }
      inspect("题设");
      for (let j = 1; j <= t.q.count; j++) {
        await click($(".next-stage"));
        check($(".walk-timeline [aria-current=step]").textContent === String(j), "步号有误");
        await mark(t.q.figures[j - 1]);
        counts.steps++;
        inspect("第" + j + "步");
      }
      await click($(".next-stage"));
      check($(".study-recap[open]") && all(".study-recap li").length === t.q.count, "结论漏步");
      check($(".study-outcome").textContent.includes(t.q.result ?? t.q.answer), "结论数据不符");
      await mark(t.q.proof);
      inspect("结论");
      if (extended && t.practice) {
        await click($(".study .walk-actions .primary"));
        await until(() => $(".learning")?.dataset.path === t.drill && $(".problem-prompt"), "转入练习失败");
        check($(".problem-prompt").textContent === t.practice.prompt, "换数题未恢复");
        await emit($(".drill .final-response input"), t.practice.answer);
        await click($(".drill [type=submit]"));
        check($(".drill-result .feedback.right"), "正确数值未通过");
        inspect("换数解答");
        counts.practice++;
        await click($(".topic-back button"));
        await until(() => $(".learning")?.dataset.path === t.walk, "从练习回跳有误");
        check($(".study-recap[open]"), "返回时推演步骤丢失");
      }
    } catch (err) {
      issues.add(t.key + " " + err.message);
    }
  }
  return { counts, issues: [...issues] };
}
const modes = args.has("--fast")
  ? [[chromium, 320, true]]
  : args.has("--touch")
    ? [[webkit, 390, true]]
    : [
        [chromium, 1366, true],
        [webkit, 390, true],
        [chromium, 320, false],
        [webkit, 1024, false],
      ];
const host = await serve(0);
const entries = investigations.map(fixture);
try {
  for (const [engine, width, extended] of modes) {
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    const label = engine.name() + "-" + width;
    const errors = [],
      totals = {};
    const options = {
      viewport: { width, height: 890 },
      locale: "zh-CN",
      serviceWorkers: "block",
      reducedMotion: "reduce",
      hasTouch: engine === webkit,
    };
    try {
      const context = await browser.newContext(options);
      let page = await context.newPage();
      page.setDefaultTimeout(10000);
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(host.url);
      await page.waitForSelector(".learning");
      if (extended) {
        const data = await backup(page);
        data.updated = Date.now();
        for (const t of entries)
          if (t.practice)
            data.drills[t.key] = {
              seed: t.seed,
              when: data.updated,
              input: "",
              submitted: false,
              revealed: false,
            };
        await importRecord(page, data);
        await dismiss(page);
      }
      for (const ch of new Set(entries.map((t) => t.unit.slice(0, 3)))) {
        // Reopen each chapter in the same temporary profile. This exercises persisted
        // drafts without sending hundreds of rapid history changes to one document.
        await page.close();
        page = await context.newPage();
        page.on("pageerror", (e) => errors.push(e.message));
        const items = entries.filter((t) => t.unit.startsWith(ch));
        await page.goto(host.url + items[0].live);
        await page.waitForSelector(".study");
        await page.evaluate(() => document.fonts.ready);
        const { issues, counts } = await page.evaluate(runInPage, { items, extended });
        for (const [key, n] of Object.entries(counts)) totals[key] = (totals[key] ?? 0) + n;
        errors.push(...issues);
        if (issues.length) console.log(label, ch, issues.slice(0, 3));
      }
      const records = await backup(page);
      assert.equal(Object.keys(records.studies).length, entries.length);
      for (const t of entries) {
        const saved = records.studies[t.key];
        assert.equal(saved.level, t.q.count + 1, t.key);
        assert.deepEqual(
          saved.settings,
          t.axes.map((a) => a.change),
          t.key,
        );
        assert.deepEqual(saved.example, saved.settings);
      }
      assert.deepEqual(records.responses, {});
      assert.equal(totals.live, entries.length);
      assert.equal(totals.practice, extended ? quantitative.length : 0);
      await context.close();
    } catch (err) {
      errors.push(err.stack?.slice(0, 750) ?? String(err));
    } finally {
      await browser.close();
    }
    writeFileSync(
      output + "/explorations-" + label + ".json",
      JSON.stringify({ label, totals, errors }, null, 2),
    );
    console.log(label, totals, "问题", errors.length);
    if (errors.length) {
      console.log(errors.slice(-3));
      process.exitCode = 1;
    }
  }
} finally {
  await host.stop();
}
