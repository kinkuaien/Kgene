import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { serve } from "../bin/serve.mjs";
import { release } from "../bin/content.mjs";
import { pathToFileURL } from "node:url";
const served = await serve();
// Exercise the exact gap between first DOM commit and deferred React effects.
// The initial chapter must not replace a newer link or close a dialog the
// reader opened as soon as the controls appeared.
async function firstInteraction(browser, base) {
  for (const action of ["navigate", "open"]) {
    const p = await browser.newPage({ serviceWorkers: "block", locale: "zh-CN" });
    try {
      await p.addInitScript((action) => {
        const observer = new MutationObserver(() => {
          if (document.querySelector(".learning")?.dataset.path !== "#/C05-U04/2") return;
          observer.disconnect();
          if (action === "navigate") location.hash = "#/C02-U03/1/fig2";
          else document.querySelector(".chapter-topics").click();
        });
        observer.observe(document, { childList: true, subtree: true });
      }, action);
      await p.goto(base + "#/C05-U04/2");
      if (action === "navigate") {
        await p.locator('.learning[data-path="#/C02-U03/1/fig2"] #figure-2 .rd-square').waitFor();
        assert.equal(new URL(p.url()).hash, "#/C02-U03/1/fig2");
      } else {
        const filter = p.locator("dialog[open]").getByLabel("检索章节");
        await filter.waitFor();
        assert.equal(await filter.inputValue(), "C05");
      }
    } finally {
      await p.close();
    }
  }
}
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {},
    );
    try {
      for (const base of [
        pathToFileURL("outputs/light/" + release + "/" + release + ".html").href,
        served.url,
      ]) {
        const ctx = await browser.newContext({ serviceWorkers: "block", locale: "zh-CN" });
        const page = await ctx.newPage();
        await page.goto(base + "#/C01-U01/0");
        const btn = page.locator("button[aria-label='收藏本节']");
        let fail = 0;
        for (let i = 0; i < 6; i++) {
          const before = await btn.getAttribute("aria-pressed");
          const stamp = await page.evaluate(() => performance.timeOrigin);
          await page.evaluate(async () => {
            // Keep IndexedDB busy to model a slow disk while the page is closed.
            const req = indexedDB.open("Genetics");
            const db = await new Promise((r, j) => {
              req.onsuccess = () => r(req.result);
              req.onerror = j;
            });
            const tx = db.transaction("saved", "readwrite"),
              o = tx.objectStore("saved");
            const t = Date.now();
            function slow() {
              if (Date.now() - t < 600) o.get("test").onsuccess = slow;
            }
            slow();
            setTimeout(() => {
              document.querySelector('button[aria-label="收藏本节"]').click();
              location.reload();
            }, 10);
          });
          await page.waitForFunction(
            (start) =>
              performance.timeOrigin !== start &&
              document.readyState === "complete" &&
              document.querySelector(".learning"),
            stamp,
          );
          await page.waitForLoadState("load");
          const after = await btn.getAttribute("aria-pressed");
          if (before === after) fail++;
        }
        assert.equal(fail, 0, "快速刷新时丢失收藏");
        assert.equal(await btn.getAttribute("aria-pressed"), "false");
        // Neither malformed data nor a later timestamp based on a different, old
        // session may displace valid progress. Install a checkpoint before navigation.
        for (const invalid of [true, false]) {
          await page.waitForFunction(() => !localStorage.getItem("Genetics.learn.v1.pending"));
          await page.evaluate(async (damaged) => {
            const req = indexedDB.open("Genetics");
            const db = await new Promise((r, j) => {
              req.onsuccess = () => r(req.result);
              req.onerror = j;
            });
            const r = db.transaction("saved").objectStore("saved").get("Genetics.learn.v1");
            const state = JSON.parse(
              await new Promise((ok, no) => {
                r.onsuccess = () => ok(r.result);
                r.onerror = no;
              }),
            );
            db.close();
            const latest = { ...state, updated: state.updated + 2500, saved: ["C01-U01"] };
            const record = { versions: [0, latest.updated], data: JSON.stringify(latest) };
            localStorage.setItem("Genetics.learn.v1.pending", damaged ? "{bad-json" : JSON.stringify(record));
          }, invalid);
          await page.reload({ waitUntil: "load" });
          await page.locator(".learning").waitFor();
          assert.equal(await btn.getAttribute("aria-pressed"), "false");
          assert.equal(await page.locator(".save-error").count(), 0);
        }
        console.log(engine.name(), base.slice(0, 5), "快速刷新 6 次通过，损坏与旧窗口暂存各 1 次通过。");
        await ctx.close();
        await firstInteraction(browser, base);
        console.log(engine.name(), base.slice(0, 5), "首次显示时立即打开图解和本章专题通过。");
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  served.stop();
}
