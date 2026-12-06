import AppKit
import EventKit
import WebKit

final class StudyHub: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate, WKScriptMessageHandlerWithReply {
#if LOCAL_PREVIEW
    private let home = URL(string: "http://127.0.0.1:43635")!
#else
    private let home = URL(string: "https://lm32-study-hub.vercel.app")!
#endif
    private let verifying = CommandLine.arguments.contains("--verify")
    private var window: NSWindow!
    private var webView: WKWebView!
    private lazy var eventStore = EKEventStore()
    private let calendarName = "Lezioni università"

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "studyHubCalendar")
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 800),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Study Hub"
        window.contentView = webView
        window.minSize = NSSize(width: 540, height: 420)
        window.center()
        window.setFrameAutosaveName("Study Hub")
        installMenus()
        NotificationCenter.default.addObserver(
            self, selector: #selector(calendarChanged), name: .EKEventStoreChanged, object: nil
        )
        if !verifying {
            window.makeKeyAndOrderFront(nil)
            NSApp.activate()
        }
        webView.load(URLRequest(url: home))
    }

    func applicationDidBecomeActive(_ notification: Notification) {
        calendarChanged()
    }

    @objc private func calendarChanged() {
        DispatchQueue.main.async { [weak self] in
            guard let self, self.webView?.url?.host == self.home.host,
                  self.webView?.url?.scheme == self.home.scheme,
                  self.webView?.url?.port == self.home.port else { return }
            self.webView.evaluateJavaScript("window.dispatchEvent(new Event('studyhub-calendar-change'))")
        }
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        let expectedPort = home.port ?? 443
        let trustedPort = origin.port == expectedPort || (home.port == nil && origin.port == 0)
        guard message.frameInfo.isMainFrame, origin.protocol == home.scheme,
              origin.host == home.host, trustedPort,
              let command = message.body as? String, command == "connect" || command == "read" else {
            replyHandler(nil, "Richiesta calendario non valida.")
            return
        }

        switch EKEventStore.authorizationStatus(for: .event) {
        case .fullAccess:
            readCalendar(replyHandler)
        case .notDetermined, .writeOnly:
            guard command == "connect" else {
                replyHandler(nil, "Collega il calendario per autorizzare la lettura.")
                return
            }
            eventStore.requestFullAccessToEvents { [self] granted, _ in
                DispatchQueue.main.async {
                    if granted {
                        self.readCalendar(replyHandler)
                    } else {
                        replyHandler(nil, "Consenti l’accesso a Study Hub in Impostazioni di Sistema → Privacy e sicurezza → Calendari.")
                    }
                }
            }
        default:
            replyHandler(nil, "Consenti l’accesso a Study Hub in Impostazioni di Sistema → Privacy e sicurezza → Calendari.")
        }
    }

    private func readCalendar(_ reply: (Any?, String?) -> Void) {
        let matches = eventStore.calendars(for: .event).filter {
            $0.title.caseInsensitiveCompare(calendarName) == .orderedSame
        }
        guard matches.count == 1, let calendar = matches.first else {
            let reason = matches.isEmpty ? "Calendario «\(calendarName)» non trovato." :
                "Ci sono più calendari chiamati «\(calendarName)». Assegna un nome univoco a quello da mostrare."
            reply(nil, reason)
            return
        }

        let today = Calendar.current.startOfDay(for: Date())
        guard let end = Calendar.current.date(byAdding: .day, value: 7, to: today) else {
            reply(nil, "Impossibile calcolare i prossimi sette giorni.")
            return
        }
        let formatter = ISO8601DateFormatter()
        let predicate = eventStore.predicateForEvents(withStart: today, end: end, calendars: [calendar])
        let events: [[String: Any]] = eventStore.events(matching: predicate)
            .sorted { $0.startDate < $1.startDate }
            .map { event in
                let start = formatter.string(from: event.startDate)
                return [
                    "id": "\(event.calendarItemIdentifier)-\(start)",
                    "title": event.title ?? "Lezione",
                    "start": start,
                    "end": formatter.string(from: event.endDate),
                    "room": event.location ?? "",
                    "allDay": event.isAllDay,
                ]
            }
        reply(events, nil)
    }

    private func installMenus() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Esci da Study Hub", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        main.addItem(appItem)

        let navItem = NSMenuItem()
        let nav = NSMenu(title: "Navigazione")
        for (title, action, key) in [
            ("Pagina iniziale", #selector(goHome), "1"),
            ("Indietro", #selector(goBack), "["),
            ("Avanti", #selector(goForward), "]"),
            ("Ricarica", #selector(reload), "r")
        ] {
            let item = nav.addItem(withTitle: title, action: action, keyEquivalent: key)
            item.target = self
        }
        nav.addItem(withTitle: "Chiudi finestra", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        navItem.submenu = nav
        main.addItem(navItem)
        NSApp.mainMenu = main
    }

    @objc private func goHome() { webView.load(URLRequest(url: home)) }
    @objc private func goBack() { webView.goBack() }
    @objc private func goForward() { webView.goForward() }
    @objc private func reload() { webView.reload() }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if action.shouldPerformDownload {
            decisionHandler(.download)
        } else if let url = action.request.url, action.targetFrame?.isMainFrame == true,
                  action.navigationType == .linkActivated, url.host != home.host,
                  ["https", "http", "mailto"].contains(url.scheme) {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url {
            if url.host == home.host {
                webView.load(action.request)
            } else if ["https", "http", "mailto"].contains(url.scheme) {
                NSWorkspace.shared.open(url)
            }
        }
        return nil
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.canShowMIMEType ? .allow : .download)
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = suggestedFilename
        panel.directoryURL = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first
        panel.beginSheetModal(for: window) { answer in
            completionHandler(answer == .OK ? panel.url : nil)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard verifying else { return }
        let smokeCheck = "typeof window.webkit?.messageHandlers?.studyHubCalendar?.postMessage === 'function' ? document.title : null"
        webView.evaluateJavaScript(smokeCheck) { value, _ in
            if let title = value as? String,
               title.localizedCaseInsensitiveContains("Study Hub") || title.hasPrefix("Università"),
               webView.url?.host == self.home.host {
                print("Study Hub caricato in WebKit")
                exit(0)
            }
            fputs("Il titolo della pagina non corrisponde a Study Hub.\n", stderr)
            exit(1)
        }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if verifying {
            fputs("\(error.localizedDescription)\n", stderr)
            exit(1)
        }
        let alert = NSAlert()
        alert.messageText = "Study Hub non è raggiungibile"
        alert.informativeText = error.localizedDescription
        alert.addButton(withTitle: "Riprova")
        alert.addButton(withTitle: "Chiudi")
        alert.beginSheetModal(for: window) { answer in
            if answer == .alertFirstButtonReturn { self.goHome() } else { self.window.close() }
        }
    }
}

let app = NSApplication.shared
let delegate = StudyHub()
app.setActivationPolicy(CommandLine.arguments.contains("--verify") ? .accessory : .regular)
app.delegate = delegate
app.run()
