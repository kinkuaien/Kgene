// macOS fallback for inspecting the actual iPad HTML and storage path.
// This is not an iOS simulator or an installation test. No window is shown.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { realpathSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { release } from "../bin/content.mjs";
assert.equal(process.platform, "darwin", "需要本机 macOS 和 Swift 编译环境");
const work = realpathSync(mkdtempSync(join(tmpdir(), "kgene-hostcheck-")));
const root = join(work, "Web");
const app = readFileSync("ipad/KgeneApp.swift", "utf8");
const probe = readFileSync("verification/Simulator.swift", "utf8");
function take(s, a, b) {
  const start = s.indexOf(a);
  const end = s.indexOf(b, start + a.length);
  assert(start >= 0 && end > start, "请核对原生入口和验证脚本的边界");
  return s.slice(start, end);
}
try {
  mkdirSync(join(root, "pages"), { recursive: true });
  const read = (file, light = false) =>
    execFileSync(
      "unzip",
      [
        "-p",
        "outputs/" + (light ? "light/" : "") + release + "/" + release + ".ipa",
        "Payload/Kgene.app/Web/" + file,
      ],
      { maxBuffer: 8000000 },
    );
  const page = read("index.html");
  assert.deepEqual(page, readFileSync(".local/native-index.html"));
  const light = read("index.html", true);
  assert(!page.includes('name="kgene-public"') && light.includes('name="kgene-public"'));
  const { assets } = JSON.parse(readFileSync(".local/assets.json", "utf8"));
  for (const name of Object.keys(assets)) {
    if (name === "index.html") continue;
    assert(/^[a-z0-9.-]+$/.test(name) && !name.includes(".."));
    const raw = read(name);
    assert.deepEqual(raw, read(name, true), name + " 与轻量版不一致");
    assert.deepEqual(raw, readFileSync(join("dist", name)), name);
    writeFileSync(join(root, name), raw);
  }

  // Reuse the app's local URL policy, record validation and load/save cases.
  // The host writes only to the temporary directory and has no picker or share sheet.
  const delegate = take(app, "func load(in view:", "private func export(");
  const messages = take(app, "func userContentController(", 'case "book":').replace(
    ".atomic, .completeFileProtectionUntilFirstUserAuthentication",
    ".atomic",
  );
  const js = take(probe, "const $=s=>document.querySelector(s)", '"""#').replace('"pdfKit",', "");
  assert(!js.includes('"pdfKit"'));
  const privateViewer = take(js, 'await until(()=>$(".slide img")', 'await visit("C01-U01/3/1")');
  const indexOnly = `
      await until(()=>$(".page-meta")?.textContent.includes("C05-P042"),"轻量版页码")
      check(!$(".slide img")&&$(".no-slide")?.textContent.includes("轻量版保留页码"),"轻量版不含图")
      check($(".reader-correction")?.textContent.includes("5,318"),"轻量版校对说明")
      tap('dialog button[aria-label="关闭"]')
      checks.push("indexOnly","annotation")
  `;
  const swift = `import AppKit
import WebKit
import Foundation
let work=URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
let stage=CommandLine.arguments[2]
let script=try String(contentsOf:work.appendingPathComponent("probe.js"),encoding:.utf8)
final class Coordinator:NSObject,WKNavigationDelegate,WKScriptMessageHandlerWithReply {
    let document:URL?=work.appendingPathComponent("Web/index.html")
    let file=work.appendingPathComponent("test-record.json")
    var ready=false
    var started=false
    ${delegate}
    ${messages}
                default:reply(nil,"Unsupported task in offline check.")
                }
            }catch{reply(nil,"Read/write error.")}
        }
    func webView(_ view:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){print("provisional",error);exit(1)}
    func webView(_ view:WKWebView,didFail navigation:WKNavigation!,withError error:Error){print("navigation",error);exit(1)}
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!){
        if started{return}
        started=true
        view.callAsyncJavaScript(script,arguments:["stage":stage],in:nil,in:.page){result in
            switch result {
                case .success(let value):print(String(describing:value));exit(0)
                case .failure(let error):print("FAIL",error);exit(1)
            }
        }
    }
}
let application=NSApplication.shared
application.setActivationPolicy(.prohibited)
let delegate=Coordinator()
let config=WKWebViewConfiguration()
config.websiteDataStore = .nonPersistent()
if #available(macOS 14, *){config.preferences.inactiveSchedulingPolicy = .none}
config.userContentController.addScriptMessageHandler(delegate,contentWorld:.page,name:"kgene")
let size=stage=="portrait" ? CGSize(width:820,height:1180):CGSize(width:1180,height:820)
let view=WKWebView(frame:CGRect(origin:.zero,size:size),configuration:config)
view.navigationDelegate=delegate
let window=NSWindow(contentRect:view.frame,styleMask:.borderless,backing:.buffered,defer:false)
window.contentView=view
delegate.load(in:view)
DispatchQueue.main.asyncAfter(deadline:.now()+25){
  view.evaluateJavaScript("[document.readyState,location.hash,document.querySelector('h1')?.innerText]"){result,error in
    print("Timeout",delegate.started,String(describing:result),String(describing:error));exit(1)
  }
}
application.run()
`;
  const host = join(work, "host");
  writeFileSync(join(work, "main.swift"), swift);
  execFileSync("xcrun", ["swiftc", "-swift-version", "5", join(work, "main.swift"), "-o", host], {
    timeout: 100000,
    stdio: "inherit",
  });
  for (const [edition, html, script] of [
    ["轻量版", light, js.replace(privateViewer, () => indexOnly)],
    ["个人版", page, js],
  ]) {
    rmSync(join(work, "test-record.json"), { force: true });
    writeFileSync(join(root, "index.html"), html);
    writeFileSync(join(work, "probe.js"), script);
    if (edition === "个人版") writeFileSync(join(root, "pages/C05-P042.webp"), read("pages/C05-P042.webp"));
    for (const [stage, n] of [
      ["first", 4],
      ["resume", 10],
      ["portrait", 11],
    ]) {
      const data = JSON.parse(execFileSync(host, [work, stage], { timeout: 65000, encoding: "utf8" }));
      assert.equal(data.stage, stage);
      assert.equal(data.checks.length, n);
      assert.equal(data.width, stage === "portrait" ? 820 : 1180);
      assert.equal(data.height, stage === "portrait" ? 1180 : 820);
      console.log("macOS WKWebView", edition, stage, data.width, data.height, data.checks.join(" "));
    }
  }
  console.log(
    "两版 IPA 内页、页码、个人版原图、临时记录与两种窗口尺寸通过。未验证 UIKit、系统选择器和设备安装。",
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
