import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { release } from "../bin/content.mjs";
import { backup, btn, importRecord, dismiss } from "./learning-record.mjs";
import { applicableDraw, buildDrill, workedKey, drillTarget } from "../app/drills.ts";
import { pauses } from "../app/pauses.ts";

const errors = [];
async function open(b, which, hash, width = 1170) {
  const p = await b.newPage({
    serviceWorkers: "block",
    viewport: { width, height: 950 },
    locale: "zh-CN",
    reducedMotion: "reduce",
    acceptDownloads: true,
  });
  p.setDefaultTimeout(15000);
  p.on("request", (r) => {
    if (!/^(?:file:|data:|blob:|about:)/.test(r.url())) errors.push("离线文件发出外部请求");
  });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.context().setOffline(true);
  await p.goto(pathToFileURL(which).href + "#/" + hash, { waitUntil: "domcontentloaded" });
  await at(p, hash);
  return p;
}
function at(p, h) {
  return p.locator('.learning[data-path="#/' + h + '"]').waitFor();
}
async function go(p, h) {
  await p.evaluate((v) => (location.hash = "#/" + v), h);
  await at(p, h);
}
const current = resolve("outputs/light", release, release + ".html");
let outside = 0;
while (applicableDraw("C14-U05", buildDrill("C14-U05", outside))) outside++;
async function oldRecord(b) {
  if (!process.env.LAST_EDITION) return;
  const p = await open(b, process.env.LAST_EDITION, "C05-U07/2/drill/q1");
  try {
    const prompt = await p.locator(".problem-prompt").innerText();
    await p.locator(".final-response input").fill("７／");
    await go(p, "C18-U03/2");
    await p.locator("#case-draft").fill("同一个家系只数一次");
    await p.locator(".walk-guide .primary").click();
    await btn(p, "收藏本节").click();
    const data = await backup(p, false, "Kgene v0.7.0");
    data.drills["C14-U05"] = {
      seed: outside,
      input: "2/",
      submitted: false,
      revealed: false,
      when: data.updated,
    };
    return { prompt, data };
  } finally {
    await p.context().close();
  }
}
async function examine(b, which, old, width) {
  const p = await open(b, which, "C02-U03/1/fig2", width);
  try {
    if (old) {
      await importRecord(p, old.data);
      await dismiss(p);
      await go(p, "C05-U07/2/drill/q1");
      assert.equal(await p.locator(".problem-prompt").innerText(), old.prompt);
      assert.equal(await p.locator(".final-response input").inputValue(), "７／");
      await go(p, "C18-U03/2");
      assert.equal(await p.locator("#case-draft").inputValue(), "同一个家系只数一次");
      assert.equal(await p.locator(".walk-timeline [aria-current=step]").textContent(), "1");
      await go(p, "C14-U05/2/drill");
      await p.locator(".drill-boundary").waitFor();
      assert.equal(await p.locator(".final-response input").inputValue(), "2/");
      await btn(p, "换一题").click();
      await btn(p, "确认换题").click();
      await p.locator(".drill-boundary").waitFor({ state: "detached" });
      assert.equal(await p.locator(".final-response input").inputValue(), "");
    }
    await go(p, "C02-U03/1/fig2");
    const root = p.locator("#figure-2");
    await btn(root, "固定对照").click();
    await btn(root, "所有种子").click();
    assert.match(await root.locator(".rd-original .rd-summary").textContent(), /2\/3/);
    assert.match(await root.locator(".rd-current .rd-summary").textContent(), /2\/4/);
    await root.locator(".rd-current .rd-square button").nth(1).click();
    assert.match(await root.locator(".rd-current .rd-hint").textContent(), /Aa/);
    await btn(root, "重置").click();
    assert.equal(await root.locator(".rd-original").count(), 0);
    const jumps = [
      ["C05-U07", "C05-U07/x-maize-map"],
      ["C15-U07", "C15-U07/extension"],
    ];
    for (const [id, key] of jumps) {
      assert.equal(workedKey(id), key);
      await go(p, id + "/2");
      await p.locator(".walk .walk-timeline button").nth(pauses.get(id).after).click();
      await p.locator(".try-step").waitFor();
      await btn(p, "给点提示").click();
      await btn(p, "看这一步的解法").click();
      await p.locator('.try-step[data-status="shown"]').waitFor();
      await p.locator(".walk .walk-timeline button").last().click();
      const links = p.locator(".related-exercises");
      await links.locator("summary").click();
      assert((await links.locator("button").count()) >= 1);
      await btn(p, "按原例换数").click();
      await at(p, id + "/2/drill/" + drillTarget(key).variation);
      const answer = p.locator(".final-response input");
      await answer.fill("3/");
      await btn(p, "换一题").click();
      await btn(p, "保留本题").click();
      assert.equal(await answer.inputValue(), "3/");
      await answer.fill("");
      await btn(p, "给我提示").click();
      await btn(p, "查看解法").click();
      await p.locator(".replay-steps button").first().click();
      assert.equal(await p.locator(".replay-steps button[aria-pressed=true]").textContent(), "题设");
      const prev = await p.locator(".problem-prompt").textContent();
      await btn(p, "换一组数据").click();
      await p.locator(".compare-givens summary").click();
      assert((await p.locator(".compare-givens p").textContent()).includes(prev));
      assert.equal(await p.locator(".proof").count(), 0);
      assert.equal(await answer.inputValue(), "");
      await answer.fill("3/");
    }
    for (const id of ["C13-U01", "C13-U05"]) {
      await go(p, id + "/2/drill");
      const row = p.locator(".interval-map button").nth(1);
      await row.click();
      assert.equal(await p.locator(".interval-axis b").count(), 3);
      await row.click();
      assert.equal(await p.locator(".interval-axis b").count(), 0);
    }
    await go(p, "C02-U06/2/drill/example");
    await btn(p, "给我提示").click();
    await btn(p, "查看解法").click();
    await btn(p, "逐格贡献").click();
    assert.match(await p.locator(".proof .data-figure figcaption").textContent(), /期望数/);
    await go(p, "C07-U04/1/fig0");
    await p.locator("#figure-0 .rd-wheel button").first().click();
    const data = await backup(p);
    for (const [, key] of jumps) assert.equal(data.drills[key].input, "3/");
    if (old) {
      assert(data.saved.includes("C18-U03"));
      assert.deepEqual(data.drills["C05-U07/q1"], old.data.drills["C05-U07/q1"]);
      assert(applicableDraw("C14-U05", buildDrill("C14-U05", data.drills["C14-U05"].seed)));
    }
    assert.deepEqual(data.responses, {});
    await p.reload();
    await at(p, "C07-U04/1/fig0");
    await go(p, "C05-U07/2/drill/x-maize-map");
    assert.equal(await p.locator(".compare-givens").count(), 0);
    assert.equal(await p.locator(".final-response input").inputValue(), "3/");
  } finally {
    await p.context().close();
  }
}
for (const engine of [chromium, webkit]) {
  const b = await engine.launch(engine === chromium ? { channel: process.env.CHROME_CHANNEL || "chrome" } : {});
  try {
    const old = await oldRecord(b);
    if (old) console.log(engine.name(), "已在 v0.7.0 导出真实旧题草稿与收藏");
    await examine(b, current, old, 390);
    console.log(engine.name(), "轻量单文件离线操作、原例跳转、换题与重载通过");
    if (process.argv.includes("--full")) {
      await examine(b, resolve("outputs", release, release + ".html"), old, 1024);
      console.log(engine.name(), "个人单文件离线操作与重载通过");
    }
  } finally {
    await b.close();
  }
}
assert.deepEqual(errors, []);
