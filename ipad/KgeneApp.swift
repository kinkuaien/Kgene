import SwiftUI
import WebKit
import UIKit
import PDFKit
import UniformTypeIdentifiers

@main
struct KgeneApp: App {
    var body: some Scene {
        WindowGroup {
            CourseView()
                .preferredColorScheme(.light)
                .background(Color.white.ignoresSafeArea())
        }
    }
}

struct CourseView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.addScriptMessageHandler(context.coordinator, contentWorld: .page, name: "kgene")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.backgroundColor = .white
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        view.allowsLinkPreview = false
        context.coordinator.load(in: view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "kgene", contentWorld: .page)
        view.navigationDelegate = nil
    }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
        private let document = Bundle.module.url(forResource: "index", withExtension: "html", subdirectory: "Web")
        private lazy var file = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Genetics.json") // Preserve installed course records.
        private var ready = false
        private var bookPicker: BookPicker?

        func load(in view: WKWebView) {
            ready = false
            guard let document else {
                view.loadHTMLString("<h2>没有找到本机课程，请重新安装完整的课程包。</h2>", baseURL: nil)
                return
            }
            view.loadFileURL(document, allowingReadAccessTo: document.deletingLastPathComponent())
        }

        private func local(_ candidate: URL?) -> Bool {
            guard let url = candidate, url.isFileURL, let document else { return false }
            return url.standardizedFileURL.path == document.standardizedFileURL.path
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let url = action.request.url
            if local(url) && action.targetFrame?.isMainFrame == true {
                decisionHandler(.allow)
                return
            }
            if document == nil && url?.absoluteString == "about:blank" {
                decisionHandler(.allow)
                return
            }
            decisionHandler(.cancel)
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load(in: webView) }

        private func revision(_ bytes: Data) throws -> Int64 {
            guard bytes.count <= 8_000_000,
                  let json = try JSONSerialization.jsonObject(with: bytes) as? [String: Any],
                  let product = json["app"] as? String, ["Kgene", "Genetics"].contains(product), json["schema"] as? Int == 1,
                  let stamp = json["updated"] as? Int64, stamp >= 0 else {
                throw CocoaError(.fileReadCorruptFile)
            }
            return stamp
        }

        private func export(_ data: Data, from view: WKWebView?) throws {
            guard let view, var owner = view.window?.rootViewController else { throw CocoaError(.userCancelled) }
            while let next = owner.presentedViewController { owner = next }
            let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
            let fm = FileManager.default
            let folder = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            try fm.createDirectory(at: folder, withIntermediateDirectories: true)
            let url = folder.appendingPathComponent("__APP_NAME__ v\(version).json")
            try data.write(to: url, options: [.atomic, .completeFileProtection])
            let share = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            share.popoverPresentationController?.sourceView = view
            share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            share.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at: folder) }
            owner.present(share, animated: true)
        }

        func userContentController(_ userContentController: WKUserContentController,
                                   didReceive message: WKScriptMessage,
                                   replyHandler reply: @escaping (Any?, String?) -> Void) {
            guard message.frameInfo.isMainFrame, local(message.frameInfo.request.url),
                  let body = message.body as? [String: Any], let task = body["task"] as? String,
                  let payload = body["payload"] as? String, let bytes = payload.data(using: .utf8) else {
                reply(nil, "当前页面无法访问学习记录。")
                return
            }
            do {
                let fm = FileManager.default
                switch task {
                case "load":
                    if !fm.fileExists(atPath: file.path) { ready = true; reply("null", nil); return }
                    let existing = try Data(contentsOf: file)
                    _ = try revision(existing)
                    guard let text = String(data: existing, encoding: .utf8) else { throw CocoaError(.fileReadCorruptFile) }
                    ready = true
                    reply(text, nil)
                case "save":
                    let stamp = try revision(bytes)
                    // Compare on disk inside the main actor so simultaneous windows cannot overwrite one another.
                    let current = fm.fileExists(atPath: file.path) ? try revision(Data(contentsOf: file)) : 0
                    guard ready, let expected = body["expected"] as? Int64, expected == current, stamp > current else {
                        reply(nil, "其他窗口已保存进度。请先导出本页记录，再重新打开并合并。")
                        return
                    }
                    try fm.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try bytes.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
                    reply("ok", nil)
                case "book":
                    guard bookPicker == nil, let owner = message.webView?.window?.rootViewController,
                          owner.presentedViewController == nil else {
                        reply("请先关闭其他窗口。", nil)
                        return
                    }
                    let target = try JSONDecoder().decode(BookTarget.self, from: bytes)
                    guard (1...1000).contains(target.count), (1...target.count).contains(target.page),
                          !target.sizes.isEmpty else { reply("课本页码有误。", nil); return }
                    let picker = BookPicker(target: target, owner: owner) { [weak self] status in
                        self?.bookPicker = nil
                        reply(status, nil)
                    }
                    bookPicker = picker
                    picker.present()
                case "export":
                    _ = try revision(bytes)
                    try export(bytes, from: message.webView)
                    reply("ok", nil)
                default:
                    reply(nil, "未知操作。")
                }
            } catch {
                reply(nil, "无法读写本机记录。请保留备份并检查可用空间。")
            }
        }
    }
}

// The web view sends only a reading reference. The user chooses the actual
// PDF in Files. No file path, PDF data or persistent access crosses the bridge.
struct BookTarget: Decodable {
    let page: Int
    let count: Int
    let sizes: [Int]
    let title: String
}

@MainActor
final class BookPicker: NSObject, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate {
    let target: BookTarget
    private weak var owner: UIViewController?
    private var onResult: ((String) -> Void)?

    init(target: BookTarget, owner: UIViewController, completion: @escaping (String) -> Void) {
        self.target = target
        self.owner = owner
        self.onResult = completion
    }

    func present() {
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.pdf], asCopy: false)
        picker.delegate = self
        picker.allowsMultipleSelection = false
        picker.modalPresentationStyle = .formSheet
        picker.presentationController?.delegate = self
        owner?.present(picker, animated: true)
    }

    private func finish(_ status: String) {
        let callback = onResult
        onResult = nil
        callback?(status)
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) { finish("ok") }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish("ok") }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let owner, let file = urls.first, let reader = BookReader(file: file, target: target) else {
            finish("文件与所标版本不符或无法读取，请核对书名和版本。")
            return
        }
        controller.presentationController?.delegate = nil
        let show = { [weak owner] in
            guard let owner else { return }
            let nav = UINavigationController(rootViewController: reader)
            nav.modalPresentationStyle = .fullScreen
            owner.present(nav, animated: true)
        }
        if let transition = controller.transitionCoordinator, controller.isBeingDismissed {
            if !transition.animate(alongsideTransition: nil, completion: { _ in show() }) {
                DispatchQueue.main.async { show() }
            }
        } else if controller.presentingViewController != nil {
            controller.dismiss(animated: true, completion: show)
        } else { show() }
        finish("ok")
    }
}

@MainActor
final class BookReader: UIViewController {
    let pdf = PDFView()
    let target: BookTarget
    private let scopedURL: URL?
    private var positioned = false
    init?(file: URL, target: BookTarget) {
        let scoped = file.startAccessingSecurityScopedResource()
        guard let size = try? file.resourceValues(forKeys: [.fileSizeKey]).fileSize,
              target.sizes.contains(size), let book = PDFDocument(url: file),
              !book.isLocked, book.pageCount == target.count, target.page > 0, target.page <= book.pageCount else {
            if scoped { file.stopAccessingSecurityScopedResource() }
            return nil
        }
        self.scopedURL = scoped ? file : nil
        self.target = target
        super.init(nibName: nil, bundle: nil)
        pdf.document = book
        title = target.title + " · PDF 第 \(target.page) 页"
        navigationItem.rightBarButtonItem = UIBarButtonItem(barButtonSystemItem: .done, target: self, action: #selector(done))
    }
    required init?(coder: NSCoder) { nil }
    deinit { scopedURL?.stopAccessingSecurityScopedResource() }
    override func loadView() {
        view = pdf
        pdf.displayMode = .singlePageContinuous
        pdf.displayDirection = .vertical
        pdf.autoScales = true
    }
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        if !positioned, pdf.bounds.width > 0, pdf.bounds.height > 0, let page = pdf.document?.page(at: target.page - 1) {
            positioned = true
            pdf.go(to: page)
        }
    }
    @objc private func done() { dismiss(animated: true) }
}
