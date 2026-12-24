import SwiftUI
import UIKit
import WebKit

/// Hosts the bundled game (the `store` folder) and gives it native saves, haptics and the clipboard.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "native")
        if let script = Bridge.saveScript() {
            config.userContentController.addUserScript(
                WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }

        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.078, green: 0.067, blue: 0.075, alpha: 1)
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.navigationDelegate = context.coordinator

        if let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "store") {
            view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        } else {
            assertionFailure("The store folder is missing from the app bundle.")
        }
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    private static let key = "crosstown.v1"

    /// Hands the last save to the page before its own scripts run.
    static func saveScript() -> String? {
        guard let save = UserDefaults.standard.string(forKey: key),
              let json = try? JSONEncoder().encode(save),
              let literal = String(data: json, encoding: .utf8) else { return nil }
        return "window.__save = \(literal);"
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["t"] as? String else { return }
        switch type {
        case "save":
            if let data = body["data"] as? String { UserDefaults.standard.set(data, forKey: Self.key) }
        case "copy":
            if let data = body["data"] as? String { UIPasteboard.general.string = data }
        case "haptic":
            haptic(body["k"] as? String ?? "tap")
        default:
            break
        }
    }

    private func haptic(_ kind: String) {
        switch kind {
        case "good", "sell", "end": UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "bad": UINotificationFeedbackGenerator().notificationOccurred(.error)
        case "shot": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
        case "ride", "buy": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        default: UISelectionFeedbackGenerator().selectionChanged()
        }
    }

    /// iOS can end the page's process in the background. Reload with the newest save.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let content = webView.configuration.userContentController
        content.removeAllUserScripts()
        if let script = Self.saveScript() {
            content.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView.reload()
    }
}
