import XCTest

final class KgeneUITests: XCTestCase {
    @MainActor
    func testTablet() throws {
        continueAfterFailure = false
        let device = XCUIDevice.shared
        let tablet = XCUIApplication(bundleIdentifier: "app.genetics.interactivebook")
        tablet.launchArguments = ["--ui"]
        tablet.launch()
        let web = tablet.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 28))
        let rotate: (UIDeviceOrientation, Bool) -> Void = { direction, isWide in
            device.orientation = direction
            let check = NSPredicate { value, _ in
                guard let view = value as? XCUIElement, view.exists else { return false }
                let s = view.frame.size
                return s.width > 100 && s.height > 100 && (s.width > s.height) == isWide
            }
            let expectation = XCTNSPredicateExpectation(predicate: check, object: web)
            let result = XCTWaiter().wait(for: [expectation], timeout: 20)
            print("KGENE_WINDOW", device.orientation.rawValue, web.frame.width, web.frame.height)
            XCTAssertEqual(result, .completed)
        }
        func snap(_ name: String) {
            let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            shot.name = name
            shot.lifetime = .keepAlways
            add(shot)
        }
        rotate(.landscapeLeft,true)
        let byLabel: (String) -> XCUIElement = { s in
            web.descendants(matching:.button).matching(NSPredicate(format:"label BEGINSWITH %@",s)).firstMatch
        }
        let slides = byLabel("原课件")
        XCTAssertTrue(slides.waitForExistence(timeout: 16))
        snap("landscape")
        slides.tap()
        let close = byLabel("关闭")
        XCTAssertTrue(close.waitForExistence(timeout: 10))
        XCTAssertTrue(byLabel("下一页").waitForExistence(timeout: 10))
        if byLabel("放大").exists {
            byLabel("放大").tap()
            byLabel("缩小").tap()
        } else {
            byLabel("下一页").tap()
            let notice = web.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", "不含课件原图")).firstMatch
            XCTAssertTrue(notice.waitForExistence(timeout: 10))
        }
        snap("landscape-reader")
        close.tap()
        XCTAssertTrue(byLabel("知识讲解").waitForExistence(timeout: 10))
        byLabel("知识讲解").tap()
        XCTAssertTrue(web.staticTexts.count > 0)
        snap("landscape-lesson")
        XCTAssertTrue(byLabel("我的学习").waitForExistence(timeout: 10))
        byLabel("我的学习").tap()
        let mistakes = web.descendants(matching: .any).matching(NSPredicate(format:"label == %@", "错题")).firstMatch
        XCTAssertTrue(mistakes.waitForExistence(timeout: 12))
        mistakes.tap()
        snap("landscape-progress")
        close.tap()
        byLabel("搜索课程").tap()
        // WKWebView exposes an aria-pressed button as an AX switch.
        let formulas = web.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "公式速查")).firstMatch
        XCTAssertTrue(formulas.waitForExistence(timeout: 15))
        formulas.tap()
        XCTAssertTrue(byLabel("查看讲解").waitForExistence(timeout: 10))
        snap("landscape-formulas")
        close.tap()
        rotate(.portrait,false)
        snap("portrait")
        XCTAssertTrue(byLabel("互动演示").waitForExistence(timeout: 10))
        byLabel("互动演示").tap()
        XCTAssertTrue(byLabel("再抽一次").waitForExistence(timeout: 10))
        byLabel("再抽一次").tap()
        snap("portrait-drift")
        rotate(.landscapeRight,true)
        snap("landscape-drift")
    }
}
