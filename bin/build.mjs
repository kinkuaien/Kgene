import { build } from "esbuild";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { getContent, readJSON, project, release } from "./content.mjs";

const preview = process.argv.includes("--preview");
const privateMode = process.argv.includes("--private");
const standalone = !preview && !privateMode;
if ((standalone && (privateMode || preview)) || (preview && privateMode)) throw Error("不能打包预览版");

const root = preview ? ".local/preview" : "dist",
  output = (standalone ? "outputs/light/" : "outputs/") + release;
const atlas = getContent(preview);
const manifest =
  preview && !fs.existsSync("planning/page-index.json")
    ? { pages: {}, size: 0, digest: "preview" }
    : readJSON("planning/page-index.json");
const read = (p) => fs.readFileSync(p, "utf8");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const inputs = ["app", "labs"].flatMap((d) =>
  fs
    .readdirSync(d)
    .sort()
    .filter((n) => /^[\w-]+\.(tsx?|css|svg)$/.test(n))
    .map((n) => d + "/" + n),
);
inputs.push(
  "bin/build.mjs",
  "bin/worker.js",
  "bin/headers",
  "bin/content.mjs",
  "planning/sources.json",
  "project.json",
  "course/topics.json",
  "course/feedback.json",
  "course/readings.json",
  "package.json",
  "package-lock.json",
);
const rev = hash(
  JSON.stringify(atlas) + JSON.stringify(manifest) + inputs.map((p) => hash(read(p))).join(""),
).slice(0, 12);
const define = {
  __ATLAS__: JSON.stringify(atlas),
  __PAGES__: JSON.stringify(manifest),
  __REVISION__: JSON.stringify(rev),
  "process.env.NODE_ENV": '"production"',
};
const bundle = await build({
  entryPoints: ["app/main.tsx"],
  platform: "browser",
  target: ["safari16", "chrome110"],
  bundle: true,
  format: "iife",
  minify: true,
  write: false,
  metafile: true,
  define,
  charset: "utf8",
  legalComments: "none",
  supported: { "inline-script": true },
  loader: { ".txt": "text", ".svg": "dataurl" },
});
const js = bundle.outputFiles[0].text;
if (/<\/script\b/i.test(js)) throw Error("打包脚本含有未转义的 script 结束标签");
const katex = read("node_modules/katex/dist/katex.min.css").replace(
  /src:url\((fonts\/[^)]*\.woff2)\)[^}]*/g,
  (_, font) =>
    "src:url(data:font/woff2;base64," +
    fs.readFileSync("node_modules/katex/dist/" + font).toString("base64") +
    ") format('woff2')",
);
if (katex.includes("url(fonts")) throw Error("外部字体未封入");
const css =
  katex +
  "\n" +
  read("app/style.css") +
  "\n" +
  [
    "app/explore.css",
    "labs/style.css",
    ...inputs.filter((p) => p.startsWith("labs/") && p.endsWith(".css") && p !== "labs/style.css"),
  ]
    .map(read)
    .join("\n");
const assets = {};
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
const add = (file, data) => {
  fs.writeFileSync(root + "/" + file, data);
  assets[file] = hash(data);
};
const icon = read("app/icon.svg");
for (const size of [180, 192, 512]) {
  add("kgene-" + size + ".png", await sharp(Buffer.from(icon)).resize(size).removeAlpha().png().toBuffer());
}
add("icon.svg", icon);
const manifestWeb = {
  name: project.name,
  short_name: project.short,
  id: "./",
  description: "用图解、推演和练习学习遗传学",
  lang: "zh-Hans",
  start_url: "./",
  scope: "./",
  display: "standalone",
  theme_color: "#5742ae",
  background_color: "#ffffff",
  icons: [192, 512].flatMap((n) =>
    ["any", "maskable"].map((purpose) => ({
      src: "kgene-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
      purpose,
    })),
  ),
};
add("manifest.webmanifest", JSON.stringify(manifestWeb));
const scriptName = "study-" + hash(js).slice(0, 12) + ".js",
  cssName = "study-" + hash(css).slice(0, 12) + ".css";
add(scriptName, js);
add(cssName, css);

const deps = new Map(),
  lics = new Map();
for (const file of [...Object.keys(bundle.metafile.inputs), "node_modules/katex/dist/katex.min.css"]) {
  if (!file.includes("node_modules/")) continue;
  for (let dir = path.dirname(file); dir.includes("node_modules"); dir = path.dirname(dir)) {
    const pkg = dir + "/package.json";
    if (!fs.existsSync(pkg)) continue;
    const mod = readJSON(pkg);
    if (!mod.name || !mod.version) continue;
    const key = mod.name + " " + mod.version;
    if (deps.has(key)) break;
    deps.set(key, mod.license);
    const ls = fs.readdirSync(dir).filter((x) => /^(licen[sc]e|notice|copyright)(\..+)?$/i.test(x));
    const text = ls
      .sort()
      .map((x) => read(dir + "/" + x).trim())
      .join("\n");
    if (!text) throw Error("缺少许可信息 " + key);
    lics.set(text, [...(lics.get(text) || []), key]);
    break;
  }
}
const credits = [
  project.name + " · Open source notices",
  ...Array.from(lics, ([text, pkgs]) => pkgs.sort().join(", ") + "\n\n" + text),
].join("\n\n----------------------------\n\n");
add("licenses.txt", credits);
const top = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow,noarchive"><meta name="theme-color" content="#ffffff"><meta name="application-name" content="${project.short}"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${project.short}"><meta name="description" content="${project.name} ${project.subject}。观察杂交、基因连锁与群体频率变化，逐步推演例题。"><meta name="kgene" content="${release} / ${rev}"><title>${project.name}</title>`;
const body = `</head><body><div id="app"><p style="margin:12vh auto;text-align:center;font:18px system-ui">正在打开 ${project.name}…</p></div><noscript>请允许本页运行 JavaScript 以使用离线互动教材。</noscript>`;
const links = `<link rel="icon" href="./icon.svg"><link rel="apple-touch-icon" href="./kgene-180.png"><link rel="manifest" href="./manifest.webmanifest"><link rel="stylesheet" href="./${cssName}">`;
const load = `<script src="./${scriptName}"></script>`;
const end = "</body></html>";
add("index.html", top + links + body + load + end);
const prefix = `const RELEASE=${JSON.stringify(rev)},ASSETS=${JSON.stringify(assets)},STORE='kgene@'+self.registration.scope+'#${hash(JSON.stringify(assets)).slice(0, 18)}';\n`;
fs.writeFileSync(root + "/sw.js", prefix + read("bin/worker.js"));
fs.writeFileSync(root + "/robots.txt", "User-agent: *\nDisallow: /\n");
fs.copyFileSync("bin/headers", root + "/_headers");
if (privateMode || standalone) {
  fs.mkdirSync(".local", { recursive: true });
  const sourcePath = ".local/reader/content.b64";
  if (privateMode && (!fs.existsSync(sourcePath) || hash(fs.readFileSync(sourcePath)) !== manifest.digest))
    throw Error("请先从课件生成匹配的本地原页");
  fs.mkdirSync(output, { recursive: true });
  const versionPath = output + "/" + release + ".html";
  const csp =
    "default-src 'none'; base-uri 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; form-action 'none'";
  const restrictions = `<meta http-equiv="Content-Security-Policy" content="${csp}">`;
  const header = standalone ? top + '<meta name="kgene-public" content="offline">' : top;
  const html =
    header +
    restrictions +
    `<link rel="icon" href="data:image/svg+xml;base64,${Buffer.from(icon).toString("base64")}"><style>${css}</style>` +
    body +
    `<template id="kgene-licenses">${credits.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</template><script>document.addEventListener('DOMContentLoaded',function(){${js}\n});</script>`;
  if (standalone) {
    fs.writeFileSync(versionPath, html + end);
  } else {
    fs.writeFileSync(versionPath, html + '<script type="application/octet-stream" id="kgene-plates">');
    fs.appendFileSync(versionPath, fs.readFileSync(sourcePath));
    fs.appendFileSync(versionPath, "</script>" + end);
  }
  const nativeCSP = csp
    .replace("img-src", "img-src 'self' file:")
    .replace("style-src", "style-src 'self' file:")
    .replace("script-src 'unsafe-inline'", "script-src 'self' file:");
  const notices = `<template id="kgene-licenses">${credits.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</template>`;
  fs.writeFileSync(
    ".local/native-index.html",
    header +
      `<meta http-equiv="Content-Security-Policy" content="${nativeCSP}"><link rel="stylesheet" href="./${cssName}">` +
      body +
      notices +
      load +
      end,
  );
}
fs.mkdirSync(".local", { recursive: true });
fs.writeFileSync(".local/assets.json", JSON.stringify({ release, rev, assets, preview }, null, 2));
console.log(
  release,
  rev,
  root,
  "·",
  Object.values(atlas).flat().length,
  "单元 ·",
  deps.size,
  "开源依赖 ·",
  Math.ceil(Buffer.byteLength(js) / 1024),
  "KiB",
  privateMode ? "已生成个人离线版及 iPad 资源" : "",
);
