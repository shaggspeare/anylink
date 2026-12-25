import TipKit

/// `07` § TipKit: each shown once, in context. Without the limit, a bubble closed by a tap elsewhere came back with its
/// tab, and no sheet can open while a bubble does: New link did nothing.
struct LongPressTip: Tip {
    var title: Text { Text("More on a card") }
    var message: Text? { Text("Long-press a card for Move, Favorite and Trash.") }
    var options: [any TipOption] { MaxDisplayCount(1) }
}

struct SearchTip: Tip {
    var title: Text { Text("Filters") }
    var message: Text? { Text("Search takes filters like type:video or #design.") }
    var options: [any TipOption] { MaxDisplayCount(1) }
}

/// Part of the page, not a bubble, in Settings and in an empty library: it stays until it's closed.
struct ShareSheetTip: Tip {
    var title: Text { Text("Share sheet") }
    var message: Text? { Text("In Safari, tap Share, scroll the app row, tap More and pin AnyLink.") }
}

enum AppTips {
    static func configure() {
        if UserDefaults.standard.bool(forKey: "resetTipsOnLaunch") {
            try? Tips.resetDatastore()
            UserDefaults.standard.set(false, forKey: "resetTipsOnLaunch")
        } else if AppConfig.isUITesting {
            Tips.hideAllTipsForTesting()   // a test of the tips launches with `-resetTipsOnLaunch YES`
        }
        try? Tips.configure([.displayFrequency(.daily)])
    }
}
