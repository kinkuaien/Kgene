// Included only in the ephemeral Debug simulator build, never the iPad distribution.
#if DEBUG && targetEnvironment(simulator)
import UIKit
import WebKit
import PDFKit
extension CourseView.Coordinator {
    private func verifyPDF(in root: UIView) -> Bool {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString + ".pdf")
        defer { try? FileManager.default.removeItem(at: url) }
        let data = UIGraphicsPDFRenderer(bounds: CGRect(x: 0, y: 0, width: 540, height: 750)).pdfData { ctx in
            for n in 1...5 {
                ctx.beginPage()
                NSString(string: "Page \(n)").draw(at: CGPoint(x: 42, y: 42), withAttributes: nil)
            }
        }
        guard (try? data.write(to: url)) != nil else { return false }
        let invalid = BookTarget(page: 6, count: 5, sizes: [data.count], title: "Invalid")
        let valid = BookTarget(page: 3, count: 5, sizes: [data.count], title: "Kgene")
        guard BookReader(file: url, target: invalid) == nil,
              let reader = BookReader(file: url, target: valid) else { return false }
        reader.loadViewIfNeeded()
        reader.view.frame = CGRect(x: -640, y: 0, width: 540, height: 690)
        root.addSubview(reader.view)
        defer { reader.view.removeFromSuperview() }
        reader.view.layoutIfNeeded()
        reader.viewDidLayoutSubviews()
        reader.pdf.layoutDocumentView()
        guard let book = reader.pdf.document, let page = reader.pdf.currentPage else { return false }
        return book.index(for: page) == 2
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let arg = ProcessInfo.processInfo.arguments.first(where: { $0.hasPrefix("--check-") }) else { return }
        let stage = String(arg.dropFirst("--check-".count))
        guard ["first","resume","portrait"].contains(stage) else { return }
        let scene = webView.window?.windowScene
        let portrait = stage == "portrait"
        scene?.requestGeometryUpdate(.iOS(interfaceOrientations: portrait ? .portrait : .landscapeRight)) { _ in }
        let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        let output = folder.appendingPathComponent("Kgene-\(stage).txt")
        if stage == "first" && !verifyPDF(in: webView) {
            try? "FAIL PDFKit page target".write(to: output, atomically: true, encoding: .utf8)
            return
        }
        let script = #"""
        const $=s=>document.querySelector(s)
        const all=s=>Array.from(document.querySelectorAll(s))
        const pause=n=>new Promise(ok=>setTimeout(ok,n))
        async function until(pred,msg){
          for(let i=0;i<160;i++){if(pred())return;await pause(55)}
          throw Error(msg+" "+document.body.innerText.slice(-120))
        }
        function check(v,m){if(!v)throw Error(m)}
        function tap(selector){const e=$(selector);check(e,"missing "+selector);e.click()}
        async function visit(route) {
           location.hash="#/"+route
           await until(()=>$(".learning")?.dataset.path==="#/"+route,"路线 "+route)
        }
        async function read() {
           await pause(360)
           return JSON.parse(await window.webkit.messageHandlers.kgene.postMessage({task:"load",payload:""}))
        }
        await until(()=>$(".learning")&&$(".offline-state")?.textContent.includes("本地课程"),"本地课程启动失败")
        await pause(700)
        check(all(".chapter-name").length===18&&all(".chapter-parts button").length===123,"目录")
        const checks=[]
        if(stage==="first"){
           await until(()=>$(".pea-children"),"首屏花色")
           check(all(".pea-children button").length===4,"组合数量")
           tap(".pea-children button")
           await until(()=>$(".pea-interp")?.textContent.includes("两份都是 A"),"花色切换")
           tap(".lab-original .compare-start")
           await until(()=>all(".contrast-legend button").length===2,"对照观察")
           all(".contrast-legend button")[1].click()
           await until(()=>$(".trial-shell .pea-children"),"操作乙组")
           tap(".trial-top button")
           await until(()=>$(".lab-original .pea-interp")?.textContent.includes("两份都是 A")&&!$(".trial-shell"),"返回时保留原设置")
           checks.push("compare")
           tap('button[aria-label="收藏本节"]')
           const r=await read()
           check(r.saved.includes("C01-U01")&&r.app==="Genetics","收藏写入")
           check(document.title.includes("Kgene") && $(".brand strong").textContent==="Kgene","Kgene")
           checks.push("family","save","pdfKit","brand")
        }else if(stage==="resume"){
           const r=await read()
           check(r.saved.includes("C01-U01")&&$('button[aria-label="收藏本节"]').getAttribute("aria-pressed")==="true","重启读档")
           checks.push("reload")
           await visit("C05-U04/0")
           tap(".source-trigger")
           await until(()=>$(".reader-controls select"),"原页按钮")
           const e=$(".reader-controls select")
           e.value="C05-P042";e.dispatchEvent(new Event("change",{bubbles:true}))
           await until(()=>$(".slide img")?.naturalWidth>=1400&&$(".page-meta")?.textContent.includes("C05-P042"),"个人版原页")
           check($(".reader-correction")?.textContent.includes("5,318"),"校对说明")
           const width=$(".slide img").getBoundingClientRect().width
           tap('button[aria-label="放大"]')
           await until(()=>$(".slide img").getBoundingClientRect().width>width*1.2,"放大")
           tap('dialog button[aria-label="关闭"]')
           checks.push("plate","zoom")
           await visit("C01-U01/3/1")
           const input=$(".entry input")
           Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,"２００／２")
           input.dispatchEvent(new Event("input",{bubbles:true}))
           await pause(120)
           tap(".quiz button[type=submit]")
           await until(()=>$(".feedback.right"),"判分")
           const q=await read()
           check(q.responses["C01-U01/q1"].correct,"保存判分")
           checks.push("grade","store")
           await visit("C05-U04/0")
           tap(".controls .text")
           await until(()=>$(".exp-footer [role=status]")?.textContent.includes("ec — cv — ct"),"三点作图")
           const counts=$(".exp-footer [role=status]").textContent
           check(["(538 + 8) / 5318","(440 + 8) / 5318","978"].every(x=>counts.includes(x)),"互惠类计数 "+counts)
           check($(".controls").textContent.includes("18.39%"),"外侧重组率")
           checks.push("map")
           await visit("C02-U03/2")
           tap(".warm-option")
           await until(()=>$(".warm-reason"),"起步判断")
           tap(".walk-guide .primary")
           await until(()=>all(".strip-cells [data-cut=true]").length===2,"排除皱粒")
           tap(".seed-filter button")
           await until(()=>all(".strip-cells [data-cut=true]").length===0,"显示全部")
           tap(".walk-guide .text")
           await until(()=>$(".conclusion"),"结论")
           tap(".walk-guide .primary")
           await until(()=>location.hash.endsWith("/2/drill/example")&&$(".drill input"),"按原例换数")
           checks.push("walk","exampleDrill")
           await visit("C05-U04/1")
           const books=all(".reading-tools button").find(b=>b.textContent.trim()==="对照课本")
           check(books,"对照课本");books.click()
           await until(()=>$(".reading-list"),"课本入口")
           check($(".reading-list").textContent.includes("PDF 第 164 页")&&all(".book-actions button").length===3,"印刷页对照")
           tap('dialog button[aria-label="关闭"]')
           await visit("C05-U04/2/drill")
           await until(()=>$(".drill input"),"换数题")
           const box=$(".drill input")
           Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(box,"８／")
           box.dispatchEvent(new Event("input",{bubbles:true}))
           tap(".guide-toggle")
           await until(()=>$(".guide-input"),"中间量")
           const point=$(".guide-input")
           Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(point,"４／")
           point.dispatchEvent(new Event("input",{bubbles:true}))
           const ds=await read()
           check(ds.drills["C05-U04"].guide?.items[0].text==="４／","分步写入")
           check(ds.drills["C05-U04"].input==="８／","变式写入")
           checks.push("books","drill")
        }else{
           const r=await read()
           check(r.responses["C01-U01/q1"].correct,"重启保留作答")
           check($(".final-response input")?.value==="８／","重启保留变式草稿")
           check($(".guide-input")?.value==="４／"&&all(".guide-board [data-mark=true]").length===2,"重启保留中间步骤")
           tap(".guide-actions button")
           await until(()=>$(".guide-response")?.textContent.includes("中间一位"),"本步提示")
           await visit("C17-U04/0")
           if($('button[aria-label="课程目录"][aria-expanded=false]')){
             tap('button[aria-label="课程目录"]');await pause(150)
           }
           const action=all(".side-library").find(b=>b.textContent.includes("复习与自测"))
           check(action,"复习入口");action.click()
           await until(()=>$(".review-body"),"复习页面")
           const mode=s=>all("dialog button").find(b=>b.textContent.trim()===s).click()
           mode("专题");await pause(150)
           check(all(".scope option").length===18,"专题数")
           mode("术语翻卡");await until(()=>$(".flash"),"卡片")
           tap(".flash");await until(()=>$(".flash strong"),"翻面")
           tap(".deck-actions .primary")
           const afterCard=await read()
           check(Object.keys(afterCard.terms).length===1,"术语卡记录")
           checks.push("term","drillReload")
           tap('dialog button[aria-label="关闭"]');await pause(150)
           if($('button[aria-label="收起目录"]')?.getBoundingClientRect().width)tap('button[aria-label="收起目录"]')
           tap(".chart .secondary")
           await until(()=>$(".chart").textContent.includes("第 2 组"),"漂变重抽")
           checks.push("reloadScore","review","drift")
           await visit("C18-U03/0")
           check(all(".kg18-family button").length===11,"家系图的后代数")
           all(".experiment .seg button")[1].click()
           await until(()=>$(".kg18-note")?.textContent.includes("5 人实心"),"标记 B 读图")
           await visit("C18-U05/1/3")
           all(".kg18-inline .seg button")[1].click()
           await until(()=>$(".kg18-inline")?.textContent.includes("24 / 40 = 60%"),"转录本比例")
           await visit("C18-U05/0")
           await until(()=>$(".kg18-reading")?.textContent.includes("64.35%"),"历史图复算")
           checks.push("marker","transcript","counts")
           await visit("C02-U03/1/fig2")
           tap("#figure-2 .rd-buttons button")
           await until(()=>$("#figure-2 .rd-message"),"固定原图")
           const showAll=all("#figure-2 .seg button").find(b=>b.textContent.trim()==="所有种子")
           check(showAll,"观察全部");showAll.click()
           await until(()=>$("#figure-2 .rd-original .rd-summary")?.textContent.includes("2/3")&&$("#figure-2 .rd-current .rd-summary")?.textContent.includes("2/4"),"分母对照")
           await visit("C02-U03/2")
           all(".walk .walk-timeline button")[2].click()
           await until(()=>$(".try-step"),"原例自查")
           const hint=all(".try-step button").find(b=>b.textContent.trim()==="给点提示")
           check(hint,"分步提示");hint.click()
           await until(()=>$(".try-step").textContent.includes("看这一步的解法"),"提示后可见解法")
           const solve=all(".try-step button").find(b=>b.textContent.trim()==="看这一步的解法")
           check(solve,"核对中间量");solve.click()
           await until(()=>$('.try-step[data-status="shown"]'),"查看试算")
           await visit("C05-U07/2/drill/x-maize-map")
           await until(()=>$(".drill .problem-prompt")?.textContent.includes("玉米"),"三点测交的新题")
           checks.push("pairedFigures","tryStep","maize")
        }
        await pause(400)
        const box=$(".scroll")
        check(box.scrollWidth<=box.clientWidth+2,"横向溢出")
        check(!$(".save-error"),"写入进度失败")
        return JSON.stringify({stage,width:innerWidth,height:innerHeight,heading:$("h1").innerText,mode:$(".offline-state").textContent,checks})
        """#
        webView.callAsyncJavaScript(script, arguments:["stage":stage], in:nil, in:.page) { result in
            let text: String
            switch result {
            case .success(let value): text = String(describing:value)
            case .failure(let error): text = "FAIL " + String(describing:error)
            }
            try? text.write(to:output, atomically:true, encoding:.utf8)
        }
    }
}
#endif
