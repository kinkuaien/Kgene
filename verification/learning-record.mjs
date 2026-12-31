// Drive the public record controls in temporary browser profiles.
import assert from "node:assert/strict";
import fs from "node:fs";
import { release } from "../bin/content.mjs";
const btn = (p, name) => p.getByRole("button", { name, exact: typeof name === "string" });
const dialog = (p) => p.locator("dialog[open]");
const wait = (p, selector, t) =>
  p.waitForFunction(
    ([selector, t]) => document.querySelector(selector)?.textContent.includes(t),
    [selector, t],
  );
const openSide = async (p, name) => {
  const menu = btn(p, "课程目录");
  if ((await menu.isVisible()) && (await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
  await btn(p.locator(".sidebar"), name).click();
};
const dismiss = async (p) => {
  await btn(dialog(p), "关闭").click();
  await dialog(p).waitFor({ state: "hidden" });
  const menu = btn(p, "课程目录");
  if ((await menu.isVisible()) && (await menu.getAttribute("aria-expanded")) === "true")
    await p.keyboard.press("Escape");
};
async function backup(p, legacy = false, name = release) {
  await openSide(p, "学习设置");
  const [download] = await Promise.all([p.waitForEvent("download"), btn(dialog(p), "导出记录").click()]);
  const data = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
  if (!legacy) assert.equal(download.suggestedFilename(), name + ".json");
  assert.equal(data.app, legacy ? "Genetics" : "Kgene");
  await dismiss(p);
  return data;
}
async function importRecord(p, data) {
  await openSide(p, "学习设置");
  await dialog(p)
    .locator('input[accept^=".json"]')
    .setInputFiles({
      name: "history.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await btn(dialog(p), "确认合并").click();
  await wait(p, "dialog", "已合并学习记录");
}

export { btn, dialog, wait, openSide, dismiss, backup, importRecord };
