// Open every curated route on the rendered page, in independent disposable
// profiles. The existing walking and practice suites check the destinations.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { serve } from "../bin/serve.mjs";
import { practiceByFigure, practiceAfterFigure } from "../app/figure-practice.ts";
import { drillKey } from "../app/drills.ts";

const cases = [];
for (const k of Object.keys(practiceByFigure)) {
  const [id, n] = k.split("/");
  for (const [index, item] of practiceAfterFigure(id, Number(n)).entries()) {
    const origin = "#/" + id + "/1/fig" + n;
    const common = { origin, index, title: item.title };
    if (item.example)
      cases.push({
        ...common,
        button: "分步推演",
        target:
          "#/" + item.example.id + "/2" + (item.example.topic ? "/" + item.example.topic.split("/")[1] : ""),
        selector: item.example.topic ? ".study .walk-timeline" : ".walk .walk-timeline",
      });
    if (item.practice) {
      const [dest, choice] = drillKey(item.practice).split("/");
      cases.push({
        ...common,
        button: "换数练习",
        target: "#/" + dest + "/2/drill" + (choice ? "/" + choice : ""),
        selector: ".final-response input",
      });
    }
  }
}
async function run(list) {
  const check = (v, key) => {
    if (!v) throw Error(location.hash + " " + key);
  };
  const wait = async (path) => {
    for (let n = 0; n < 350; n++) {
      if (document.querySelector(".learning")?.dataset.path === path) return;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw Error("目标未打开 " + path + " 当前 " + location.hash);
  };
  for (const { origin, index, title, button, target, selector } of list) {
    location.hash = origin;
    await wait(origin);
    const root = document.querySelector("#figure-" + origin.split("fig")[1]);
    const more = root?.querySelector(".rd-more");
    check(more?.clientWidth, "找不到接着练");
    more.click();
    await Promise.resolve();
    const item = root.querySelectorAll(".rd-task")[index];
    check(item?.querySelector("b").innerText === title, "练习题名 " + title);
    const entry = Array.from(item.querySelectorAll("button")).find((b) => b.innerText === button);
    check(entry?.clientWidth, "缺少 " + button);
    entry.click();
    await wait(target);
    check(
      location.hash === target && document.querySelector(".learning " + selector),
      "入口不对应 " + origin + " " + target,
    );
  }
  return list.length;
}
const server = await serve(0);
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    let opened = 0;
    const errors = [];
    try {
      // Smaller batches also bound the number of writes to the history stack.
      for (let i = 0; i < cases.length; i += 35) {
        const page = await browser.newPage({
          viewport: { width: engine === chromium ? 1194 : 390, height: 844 },
          reducedMotion: "reduce",
          locale: "zh-CN",
          serviceWorkers: "block",
        });
        page.on("pageerror", (e) => errors.push(e.message));
        try {
          await page.goto(server.url);
          await page.locator(".learning").waitFor();
          opened += await page.evaluate(run, cases.slice(i, i + 35));
        } finally {
          await page.context().close();
        }
      }
      assert.equal(opened, cases.length);
      assert.deepEqual(errors, []);
      console.log(
        engine.name(),
        "由",
        Object.keys(practiceByFigure).length,
        "幅讲解图打开",
        opened,
        "条例题与换数路径",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  server.stop();
}
