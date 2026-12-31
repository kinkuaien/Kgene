import fs from "node:fs";
import { chromium, webkit } from "playwright";
import { serve } from "../bin/serve.mjs";
import { pathToFileURL } from "node:url";
import { release, getContent } from "../bin/content.mjs";
import { uid } from "../bin/map.mjs";
const args = process.argv.slice(2);
const dest = "output/playwright";
fs.mkdirSync(dest, { recursive: true });
const server = await serve(0, args.includes("--preview") ? ".local/preview" : "dist");
const browser = args.includes("--webkit")
  ? await webkit.launch()
  : await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
const width = Number(process.env.WIDTH || 1440),
  height = Number(process.env.HEIGHT || 960);
const lists = Object.entries(getContent()).flatMap(([id, lessons]) => lessons.map((_, i) => uid(id, i)));
const routes = args.includes("--all") ? lists : args.filter((v) => !v.startsWith("--"));
if (!routes.length) routes.push("C01-U01", "C02-U03", "C05-U04", "C09-U01", "C14-U01", "C15-U07", "C17-U04");
try {
  const local = args.includes("--release");
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.DPR || 1),
    locale: "zh-CN",
    serviceWorkers: "block",
  });
  await page.goto(
    local ? pathToFileURL("outputs/light/" + release + "/" + release + ".html").href : server.url,
  );
  if (local)
    await page.waitForFunction(() =>
      document.querySelector(".offline-state")?.textContent.includes("本地课程"),
    );
  await page.locator(".learning").waitFor();
  for (const value of routes) {
    const [id, tab = "0", mode] = value.split("/");
    const path = "#/" + id + "/" + tab;
    await page.evaluate((h) => (location.hash = h), path);
    await page.waitForFunction((h) => document.querySelector(".learning")?.dataset.path === h, path);
    await page.evaluate(() => document.fonts.ready);
    if (mode) {
      if (width < 960) await page.getByRole("button", { name: "课程目录", exact: true }).click();
      await page.getByRole("button", { name: "复习与自测" }).click();
      await page.getByRole("button", { name: "专题", exact: true }).click();
      if (mode !== "专题")
        await page.getByRole("dialog").getByRole("button", { name: mode, exact: true }).click();
    }
    const name = dest + "/" + value.replaceAll("/", "_") + "-" + width + ".png";
    if (args.includes("--plot"))
      await page.locator(".experiment").first().screenshot({ path: name, animations: "disabled" });
    else await page.screenshot({ path: name, animations: "disabled" });
    if (local && value === "C01-U01" && width === 1440 && !args.includes("--plot")) {
      fs.mkdirSync("outputs/" + release, { recursive: true });
      fs.copyFileSync(name, "outputs/" + release + "/" + release + ".png");
    }
    if (mode) {
      await page.keyboard.press("Escape");
      if (width < 960) await page.keyboard.press("Escape");
    }
  }
} finally {
  await browser.close();
  server.stop();
}
