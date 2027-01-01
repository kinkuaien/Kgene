// Exercise the rendered figures, every preset and every question route.
// This uses visible UI only and a temporary learning record per browser.
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { getContent } from "../bin/content.mjs";
import { backup, dismiss, importRecord } from "./learning-record.mjs";
import { buildDrill, choicesFor, drillIds, drillKeys, workedKey } from "../app/drills.ts";
import { conditions } from "../app/conditions.ts";
import { pauses } from "../app/pauses.ts";
import { replay } from "../app/replay.ts";
import { stories } from "../app/stories.ts";
import { bridges } from "../app/bridges.ts";
import { comparisons } from "../labs/comparisons.ts";
const args = new Set(process.argv.slice(2));
const atlas = getContent();
function route(key) {
  const [id, suffix] = key.split("/");
  return "#/" + id + "/2/drill" + (suffix ? "/" + suffix : "");
}
const lessons = drillIds.map((id) => {
  const [chapter, j] = id.split("-U");
  const unit = atlas[chapter][Number(j) - 1];
  const worked = workedKey(id);
  return {
    id,
    pause: pauses.get(id),
    steps: unit.worked.steps,
    answer: unit.worked.answer,
    comparison: comparisons[id],
    titles: stories[id].map((f) => f.title),
    follow: conditions[id],
    first: bridges[id].answer,
    why: bridges[id].why,
    matched: worked && route(worked),
    choices: choicesFor(id).map((c) => ({
      ...c,
      route: route(c.key),
      answer: c.quiz == null ? null : String(unit.questions[c.quiz].answer),
    })),
  };
});
async function renderTests({ lessons, extended }) {
  const $ = (q) => document.querySelector(q),
    all = (q) => [...document.querySelectorAll(q)];
  const issues = [],
    seen = new Set();
  const count = {
    pairs: 0,
    trials: 0,
    examples: 0,
    frames: 0,
    pauses: 0,
    replays: 0,
    matchedDraws: 0,
    inspect: 0,
    types: 0,
    links: 0,
    guided: 0,
    sameMethod: 0,
    conditions: 0,
  };
  let part = "";
  const next = () => new Promise((r) => setTimeout(r, 0));
  const expect = (ok, desc) => {
    if (!ok)
      throw Error(part + " " + desc + " " + location.hash + " " + $(".learning")?.innerText.slice(0, 80));
  };
  const until = async (fn, desc) => {
    for (let i = 0; i < 180; i++) {
      if (fn()) return;
      await next();
    }
    expect(false, desc);
  };
  const jump = async (hash) => {
    if (location.hash !== hash) location.hash = hash;
    await until(() => $(".learning")?.dataset.path === hash, "定位不符 " + hash);
  };
  const click = async (node) => {
    expect(node && !node.disabled, "按钮不可用");
    node.click();
    await Promise.resolve();
    await Promise.resolve();
  };
  const fill = async (node, value) => {
    Object.getOwnPropertyDescriptor(
      node instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
      "value",
    ).set.call(node, value);
    node.dispatchEvent(new Event("input", { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();
  };
  const named = (scope, label) => all(scope + " button").find((n) => n.textContent.trim() === label);
  function inspect() {
    const html = $(".learning").innerText;
    if (/undefined|NaN|Infinity|这页暂时无法显示|\[object Object\]/.test(html)) issues.push([part, "文本异常"]);
    for (const el of all(
      ".learning,.paper,.experiment,.chart,.contrast-side,.contrast-diagram,.contrast-legend,.compare-panel,.walk,.walk-guide,.walk-board,.walk-timeline,.kind-current,.kind-options,.data-figure,.strip-cells,.drill,.drill .feedback,.entry,.figure-tree,.figure-values,.figure-matrix,.warm-up,.data-figure button,.warm-option,.kind-line,.drill-result,.proof,.drill .walk-row,.guide-panel,.guide-board,.guide-response,.guide-number,.guide-options,.guide-notes,.guide-question,.guide-actions,.final-response,.try-step,.try-input,.try-options button,.try-response,.replay-top,.replay-steps,.replay-info,.compare-givens,.compare-givens table",
    )) {
      if (!el.clientWidth || el.scrollWidth <= el.clientWidth + 2) continue;
      const note = [part, el.className, el.scrollWidth, el.clientWidth, el.textContent.trim().slice(0, 28)];
      if (!seen.has(String(note))) {
        issues.push(note);
        seen.add(String(note));
      }
    }
    for (const svg of all(".topic-inset svg")) {
      const r = svg.getBoundingClientRect();
      const labels = [];
      for (const text of svg.querySelectorAll("text")) {
        const b = text.getBoundingClientRect();
        if (!b.width) continue;
        if (b.left < r.left - 2 || b.top < r.top - 2 || b.bottom > r.bottom + 2 || b.right > r.right + 2)
          issues.push([part, "图注越界", text.textContent]);
        for (const [name, a] of labels) {
          if (
            Math.min(b.right, a.right) - Math.max(b.left, a.left) > 2 &&
            Math.min(b.bottom, a.bottom) - Math.max(b.top, a.top) > 2
          )
            issues.push([part, "图注重叠", text.textContent, name]);
        }
        labels.push([text.textContent, b]);
      }
    }
    for (const btn of all(
      ".data-figure button,.contrast-legend button,.kind-current,.kind-options button,.warm-option,.walk-actions button,.walk-timeline button,.guide-board button,.guide-input,.guide-notes button",
    )) {
      const rr = btn.getBoundingClientRect();
      if (!rr.width) continue;
      if (rr.left < -1 || rr.right > innerWidth + 2 || rr.width < 23.99 || rr.height < 23.99)
        issues.push([part, "触控范围", btn.textContent, Math.round(rr.width), Math.round(rr.height)]);
    }
  }
  const trace = async (selector = ".data-figure") => {
    const grid = $(selector);
    expect(grid, "缺少题图");
    const buttons = [...grid.querySelectorAll("button:not(.seed-filter button)")];
    const node = buttons.at(-1);
    const old = grid.querySelector(".figure-help").textContent;
    await click(node);
    expect(node.getAttribute("aria-pressed") === "true", "点选无效");
    expect(grid.querySelector(".figure-help").textContent !== old, "说明未变");
    inspect();
    await click(node);
    expect(node.getAttribute("aria-pressed") === "false", "不能取消点选");
    count.inspect++;
  };
  const normalize = (node) => node.innerHTML.replace(/_r_[a-z0-9]+_|[a-z]*(?:_R_|:r)[0-9a-z]+:?/gi, "ID");
  for (const u of lessons) {
    const { id } = u;
    part = id + " 对照观察";
    await jump("#/" + id + "/0");
    const initial = $(".lab-original .chart").textContent;
    await click($(".lab-original .compare-start"));
    const views = all(".contrast-diagram .chart");
    expect(views.length === 2, "对照组数目");
    expect(normalize(views[0]) !== normalize(views[1]), "两图完全相同");
    expect($(".contrast-title").textContent === u.comparison[0], "对照问题不符");
    for (let j = 0; j < 2; j++) {
      expect(all(".contrast-result")[j].textContent === u.comparison[3 + j], "结果不符");
      expect(views[j].closest("[inert]"), "预览中的控件不应抢焦点");
    }
    await click($(".contrast-why button"));
    expect($(".contrast-why p").textContent === u.comparison[5], "解释不符");
    inspect();
    count.pairs++;
    for (const j of extended ? [0, 1] : [1]) {
      const text = all(".contrast-diagram .chart")[j].textContent;
      await click(all(".contrast-legend button")[j]);
      expect($(".trial-shell .chart").textContent === text, "预设和操作不一致");
      expect($(".trial-top strong").textContent.includes(u.comparison[1 + j]), "预设名称不一致");
      await click($(".trial-shell .reset"));
      expect($(".trial-shell .chart").textContent === text, "重置未恢复预设");
      inspect();
      count.trials++;
      await click($(".trial-shell .compare-start"));
    }
    await click($(".contrast-top button"));
    expect($(".lab-original .chart").textContent === initial, "对照改变原图");
    part = id + " 原例";
    await jump("#/" + id + "/2");
    const row = () => $(".walk-guide .walk-row p");
    expect(!row() && !$(".conclusion") && !$(".warm-reason"), "提前给出解释");
    const check = all(".warm-option");
    await click(check[1 - u.first]);
    expect($(".warm-reason")?.dataset.okay === "false", "起步判断");
    await click(check[u.first]);
    expect(
      $(".warm-reason")?.dataset.okay === "true" && $(".warm-reason").textContent.includes(u.why),
      "起步解释",
    );
    inspect();
    for (const [i, title] of u.titles.entries()) {
      part = id + " 第 " + i + " 帧";
      if (i) await click($(".walk-guide .primary"));
      expect($(".data-figure figcaption").textContent === title, "图题不对应");
      expect(all(".walk-timeline button")[i].getAttribute("aria-current") === "step", "步数不一致");
      if (i) expect(row()?.textContent === u.steps[i - 1], "步骤不一致");
      expect(!$(".conclusion"), "提前揭晓");
      expect(!!$(".try-step") === (i === u.pause.after), "自查步骤不符");
      if (i === u.pause.after) {
        const p = u.pause.point;
        const state = () => $(".try-step").dataset.status;
        expect(state() === "editing" && !$(".try-response"), "试推提前揭晓");
        const answer = async (correct) => {
          if (p.kind === "choice") return click(all(".try-options button")[correct ? p.answer : 1 - p.answer]);
          await fill($(".try-input input"), correct ? String(p.answer) : "-100000000");
          await click($(".try-input button"));
        };
        if (p.kind === "number") {
          await fill($(".try-input input"), "1/0");
          await click($(".try-input button"));
          expect($(".try-step [role=alert]") && state() === "editing", "无效分数");
        }
        await answer(false);
        expect(state() === "retry" && $(".try-response") && !$(".conclusion"), "自查纠错");
        inspect();
        await answer(true);
        expect(state() === "right" && $(".try-response") && !$(".conclusion"), "自查正确");
        expect(row().textContent === u.steps[i - 1], "自查改变了进度");
        inspect();
        await click($(".try-links button"));
        await click($(".try-links button"));
        expect(state() === "editing" && $(".try-response"), "自查提示");
        await click($(".try-links button"));
        expect(state() === "shown" && $(".try-response"), "自查解释");
        count.pauses++;
      }
      await trace();
      count.frames++;
    }
    await click($(".walk-guide .primary"));
    expect($(".conclusion p")?.textContent === u.answer, "结论不一致");
    inspect();
    count.examples++;
    await click($(".walk-back"));
    expect(!$(".conclusion") && row().textContent === u.steps.at(-1), "返回失败");
    await click($(".walk-guide .text"));
    if (u.matched) {
      await click($(".walk-guide .primary"));
      await until(() => $(".learning")?.dataset.path === u.matched, "未跳转到原例同法题");
      count.sameMethod++;
    } else {
      const details = $(".change-condition");
      expect(details && !details.open, "换条件判断缺失或提前打开");
      await click(details.querySelector("summary"));
      for (const [j, ex] of u.follow.entries()) {
        await click(all(".condition-options button")[j]);
        const q = details.querySelector("div:not([hidden])>.warm-up");
        expect(q?.querySelector("h3").textContent === ex.ask, "换条件题目切换错误");
        expect(!q.querySelector(".warm-reason"), "换条件答案提前出现");
        for (const a of [1 - ex.answer, ex.answer]) {
          await click(q.querySelectorAll(".warm-option")[a]);
          expect(q.querySelector(".warm-reason")?.dataset.okay === String(a === ex.answer), "换条件判定错误");
          expect(q.querySelector(".warm-reason")?.textContent.includes(ex.why), "换条件解析错误");
        }
        inspect();
        count.conditions++;
      }
      await click(all(".condition-options button")[0]);
      expect(
        details.querySelector("div:not([hidden])>.warm-up .warm-reason")?.dataset.okay === "true",
        "切换时丢失判断",
      );
      await click(details.querySelector("summary"));
    }
    for (const item of u.choices) {
      part = item.key + " 变式";
      await jump(item.route);
      await until(() => $(".drill .problem-prompt"), "变式未初始化");
      const link = $(".kind-options button[aria-pressed=true]") || $(".kind-line b");
      expect(link?.textContent.includes(item.title), "选中题型与地址不符");
      const chooser = $(".kind-current");
      if (chooser?.offsetWidth) {
        expect(chooser.textContent.includes(item.title) && !$(".kind-options").offsetWidth, "窄屏题型未收拢");
        await click(chooser);
        expect($(".kind-options").offsetWidth > 0, "窄屏题型不能展开");
        inspect();
        await click(chooser);
      }
      await trace();
      const prompt = $(".drill .problem-prompt").textContent;
      expect(prompt === item.prompt, "导入的题面与种子不符");
      await click($(".guide-toggle"));
      for (const [position, point] of item.guide.entries()) {
        part = item.key + " 分步 " + (position + 1);
        expect(
          all(".guide-board .data-figure").length === 1 && all(".guide-panel").length === 1,
          "图或步骤有重复",
        );
        expect($(".guide-question")?.textContent === point.ask, "步骤题面不符");
        const source = all(".guide-board .figure-values button");
        expect(
          source.length > 0 && source.every((node, j) => node.dataset.mark === String(point.rows.includes(j))),
          "标记行错误",
        );
        expect(!$(".drill-result") && !$(".guide-response"), "未作答时泄露答案");
        inspect();
        if (point.kind === "number") {
          await fill($(".guide-input"), "-100000000");
          await click($(".guide-panel button[type=submit]"));
        } else {
          await click(all(".guide-options button")[1 - point.answer]);
        }
        expect($(".guide-response")?.dataset.status === "retry" && !$(".proof"), "未按错值处理");
        if (extended) inspect();
        if (point.kind === "number") {
          await fill($(".guide-input"), point.answer.toFixed(point.digits));
          await click($(".guide-panel button[type=submit]"));
        } else {
          await click(all(".guide-options button")[point.answer]);
        }
        expect($(".guide-response")?.dataset.status === "right" && !$(".proof"), "正确中间值未通过");
        expect(!$(".final-response input").value && !$(".final-response input").readOnly, "干扰了终答");
        inspect();
        await click($(".guide-actions .primary"));
        count.guided++;
      }
      expect(!$(".guide-panel") && all(".guide-board .data-figure").length === 1, "分步未正确收起");
      expect(
        all(".guide-notes button").length === item.guide.filter((p) => p.kind === "number").length,
        "中间结果遗漏",
      );
      part = item.key + " 变式";
      await click(named(".drill", "给我提示"));
      expect(!$(".drill .walk-row") && !$(".proof"), "提示泄题");
      await click(named(".drill", "看第一步"));
      expect($(".partial-step") && !$(".drill .walk-row"), "分步提示不符");
      await click(named(".drill", "查看解法"));
      expect(all(".drill .walk-row").length >= 2, "未显示计算过程");
      await trace(".proof .data-figure");
      const tabs = all(".replay-steps button");
      expect(
        tabs.length === item.scenes.length && tabs.at(-1).getAttribute("aria-pressed") === "true",
        "复算初始图",
      );
      for (const [i, x] of item.scenes.entries()) {
        await click(tabs[i]);
        expect(
          tabs[i].getAttribute("aria-pressed") === "true" &&
            $(".proof .data-figure figcaption").textContent === x.title,
          "本题数据复算",
        );
        if (x.focus)
          expect(
            all(".proof .figure-values button").every(
              (el, k) => el.dataset.mark === String(x.focus.includes(k)),
            ),
            "复算条件行",
          );
        inspect();
      }
      count.replays++;
      inspect();
      await click(named(".drill", "换一组数据"));
      expect(
        $(".drill .problem-prompt").textContent !== prompt && !$(".partial-step") && !$(".proof"),
        "换题失败",
      );
      expect(
        !$(".guide-panel") && !$(".guide-notes") && $(".guide-toggle").textContent === "分步练习",
        "旧步骤带到新题",
      );
      const diff = $(".compare-givens");
      expect(diff && !diff.open, "换题对照初始状态");
      await click(diff.querySelector("summary"));
      expect(diff.open && diff.querySelector("p").textContent.includes(prompt), "上一题题设");
      expect(!$(".replay-steps") && !$(".guide-response") && !$(".drill-result"), "对照泄题");
      inspect();
      count.matchedDraws++;
      count.types++;
      if (extended && item.quiz != null) {
        await click(named(".drill", "回看随堂第 " + (item.quiz + 1) + " 题"));
        await until(() => $(".learning")?.dataset.path === "#/" + id + "/3/" + item.quiz, "回看题号错误");
        if (!$(".quiz .feedback")) {
          await fill($(".quiz input"), item.answer);
          await click(named(".quiz", "提交答案"));
        }
        expect($(".quiz .feedback.right"), "随堂题回答错误");
        await click(named(".paper", "同类换数练习"));
        await until(() => $(".learning")?.dataset.path === item.route, "同类换数跳转错误");
        count.links++;
      }
    }
  }
  return { count, issues };
}
const profiles = args.has("--fast")
  ? [[chromium, 375, true]]
  : args.has("--narrow")
    ? [[webkit, 320, true]]
    : [
        [chromium, 1366, true],
        [webkit, 390, true],
        [chromium, 320, false],
        [webkit, 1024, false],
      ];
const server = await serve(0);
try {
  for (const [engine, width, extended] of profiles) {
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    const label = engine.name() + "-" + width;
    const output = { engine: engine.name(), width, extended, issues: [], count: {} };
    try {
      const context = await browser.newContext({
        viewport: { width, height: 880 },
        serviceWorkers: "block",
        locale: "zh-CN",
        reducedMotion: "reduce",
      });
      // Populate a real exported record with stable draws via the normal import
      // flow. The test never reads the app's internal store or overrides its RNG.
      const setup = await context.newPage();
      await setup.goto(server.url);
      await setup.locator(".learning").waitFor();
      const data = await backup(setup);
      const now = Date.now();
      const fixtures = lessons.map((u) => ({
        ...u,
        choices: u.choices.map((item) => {
          const seed = Math.imul(width + drillKeys.indexOf(item.key), 0x9e3779b9) >>> 0;
          data.drills[item.key] = { seed, input: "", submitted: false, revealed: false, when: now };
          const q = buildDrill(item.key, seed);
          return {
            ...item,
            prompt: q.prompt,
            guide: q.guide,
            scenes: replay(q, item.key).map(({ frame }) => ({
              title: frame.title,
              focus: "items" in frame ? frame.focus : undefined,
            })),
          };
        }),
      }));
      data.updated = now;
      await importRecord(setup, data);
      await dismiss(setup);
      assert.equal(Object.keys((await backup(setup)).drills).length, drillKeys.length);
      await setup.close();
      for (const ch of Object.keys(atlas)) {
        const page = await context.newPage();
        try {
          page.on("pageerror", (err) => output.issues.push([ch, err.message]));
          await page.goto(server.url + "#/" + ch + "-U01/0");
          await page.waitForSelector(".learning");
          await page.evaluate(() => document.fonts.ready);
          const { issues, count } = await page.evaluate(renderTests, {
            lessons: fixtures.filter((l) => l.id.startsWith(ch + "-")),
            extended,
          });
          for (const [k, v] of Object.entries(count)) output.count[k] = (output.count[k] || 0) + v;
          output.issues.push(...issues);
        } catch (err) {
          output.issues.push([ch, err.message.slice(0, 225)]);
        } finally {
          await page.close();
        }
      }
    } finally {
      await browser.close();
    }
    mkdirSync("output/qa", { recursive: true });
    writeFileSync("output/qa/illustrations-" + label + ".json", JSON.stringify(output, null, 2));
    console.log(label, output.count, "问题", output.issues.length);
    if (output.issues.length) {
      console.log(output.issues.slice(0, 6));
      process.exitCode = 1;
    } else {
      assert.equal(output.count.pairs, 123);
      assert.equal(output.count.examples, 123);
      assert.equal(output.count.conditions, 72);
      assert.equal(output.count.frames, 537);
      assert.equal(output.count.types, drillKeys.length);
      assert.equal(output.count.pauses, lessons.length);
      assert.equal(output.count.replays, drillKeys.length);
      assert.equal(output.count.matchedDraws, drillKeys.length);
      assert.equal(
        output.count.guided,
        drillKeys.reduce(
          (total, key, i) => total + buildDrill(key, Math.imul(width + i, 0x9e3779b9) >>> 0).guide.length,
          0,
        ),
      );
      assert.equal(output.count.inspect, 537 + 2 * drillKeys.length);
      assert.equal(output.count.sameMethod, lessons.filter((u) => u.matched).length);
      assert.equal(output.count.links, extended ? 179 : 0);
    }
  }
} finally {
  server.stop();
}
