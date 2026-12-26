import SwiftUI
import DesignSystem
import Models
import Fixtures
import Store

/// S21: Five saves.
struct FiveView: View {
    @Environment(LibraryStore.self) private var store
    @Environment(Router.self) private var router
    @Environment(\.dynamicTypeSize) private var typeSize
    @AppStorage(FiveReminder.onKey) private var reminds = false
    /// When the library's card was last finished or closed.
    @AppStorage(FiveBanner.hiddenKey) private var hiddenAt = 0.0
    @State private var model: FiveModel

    init(store: LibraryStore) {
        _model = State(initialValue: FiveModel(store: store))
    }

    var body: some View {
        VStack(spacing: 16) {
            if let link = model.current {
                ProgressView(value: model.progress)
                    .tint(AL.lime)
                    .scaleEffect(y: 1.4)
                    .animation(AL.Motion.progress, value: model.progress)
                    .accessibilityHidden(true)   // "{i} of {total}" in the title says it
                SwipeCardStack(
                    items: Array(model.remaining.prefix(2)),
                    rightStamp: passLabel,
                    leftStamp: String(localized: "Archive"),
                    showsButtons: false,
                    onCommit: { item, dir in if dir == .left { model.archive(item) } else { model.pass(item) } },
                    card: { TriageCard(link: $0) }
                )
                .padding(.horizontal, 30)
                Spacer(minLength: 0)
                bottomRow(link)
            } else {
                done
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 8)
        .padding(.bottom, 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .background { ZStack { AL.canvas; Orbs(.library) }.ignoresSafeArea() }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .principal) {
                VStack(spacing: 0) {
                    Text("Five saves").font(.headline)
                    if !model.isDone {
                        Text("\(model.position) of \(model.total)").font(.caption).foregroundStyle(.secondary)
                    }
                }
                .accessibilityElement(children: .combine)
            }
        }
        .onChange(of: model.isDone, initial: true) { _, isDone in if isDone, model.total > 0 { hiddenAt = Date.now.timeIntervalSince1970 } }
    }

    /// Opened, there's nothing left to put off.
    private func passLabel(_ link: LinkItem) -> String {
        link.openedAt == nil ? String(localized: "Later") : String(localized: "Next")
    }

    private func bottomRow(_ link: LinkItem) -> some View {
        // At accessibility sizes Open gets a row of its own, so no label breaks inside a word.
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(spacing: 10)) : AnyLayout(HStackLayout(spacing: 10))
        return layout {
            HStack(spacing: 10) {
                Button { model.archive(link) } label: {
                    Image(systemName: "archivebox")
                        .font(.title3.weight(.semibold))
                        .dynamicTypeSize(...DynamicTypeSize.xxxLarge)   // stays inside its circle
                        .foregroundStyle(AL.onInk)
                        .frame(width: 60, height: 60)
                        .background(AL.ink, in: Circle())
                }
                .accessibilityLabel("Archive")
                Button(passLabel(link)) { model.pass(link) }
                    .buttonStyle(.glass)
                    .controlSize(.large)
            }
            Button("Open") { router.open(.link(link.id)) }
                .buttonStyle(.alSignal)
        }
        .sensoryFeedback(.success, trigger: model.remaining.count)
    }

    private var done: some View {
        VStack(spacing: 14) {
            Spacer()
            Image(systemName: "checkmark")
                .font(.title.weight(.bold))
                .foregroundStyle(AL.onAccent)
                .frame(width: 64, height: 64)
                .background(AL.lime, in: Circle())
                .accessibilityHidden(true)
            Text("That's all for now").font(AL.Font.title).tracking(-0.66).foregroundStyle(AL.ink)
            Text("Anything you left for later will come round again.")
                .font(AL.Font.lead).foregroundStyle(AL.ink.opacity(AL.Ink.a60))
                .multilineTextAlignment(.center)
            Button("Back to library") {
                router.setPath(router.tab, [])
                router.tab = .library
            }
            .buttonStyle(.alPrimary)
            .padding(.top, 8)
            if !reminds {
                Button("Remind me every week") {
                    Task {
                        reminds = await FiveReminder.turnOn()
                        store.toasts.show(reminds ? String(localized: "Reminder set. Change the day and time in Profile.") : FiveReminder.refused)
                    }
                }
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(AL.ink)
                .frame(minHeight: 44)
            }
            Spacer()
        }
        .padding(.horizontal, 20)
    }
}

/// The way in, on the library. It comes back a week after it was finished or closed.
struct FiveBanner: View {
    static let hiddenKey = "five.hiddenAt"

    /// Frosted card around it; off in the dense list, as `UnsortedBanner`'s.
    let framed: Bool
    @Environment(LibraryStore.self) private var store
    @Environment(Router.self) private var router
    @Environment(\.dynamicTypeSize) private var typeSize
    @AppStorage(hiddenKey) private var hiddenAt = 0.0

    var body: some View {
        if Date.now.timeIntervalSince1970 - hiddenAt > FiveModel.week, FiveModel.pick(store.live).count == FiveModel.size {
            if framed {
                row.padding(.init(top: 8, leading: 14, bottom: 8, trailing: 8)).frosted(0.62, radius: 18)
            } else {
                row
            }
        }
    }

    private var row: some View {
        // At accessibility sizes the buttons go under the text, which needs the whole width.
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(spacing: 2))
        return layout {
            VStack(alignment: .leading, spacing: 2) {
                Text("Five saves to come back to")
                    .font(AL.Font.brand(14, .semibold, relativeTo: .subheadline))
                    .foregroundStyle(AL.ink)
                Text("Open one, archive one, or leave it for later")
                    .font(AL.Font.meta)
                    .foregroundStyle(AL.ink.opacity(AL.Ink.a50))
            }
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: 2) { buttons }
        }
    }

    @ViewBuilder private var buttons: some View {
        Button { hiddenAt = Date.now.timeIntervalSince1970 } label: {
            Image(systemName: "xmark")
                .font(.caption.weight(.bold))
                .foregroundStyle(AL.ink.opacity(AL.Ink.a50))
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Hide for a week")
        Button { router.open(.five) } label: {
            Text("Start")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(AL.ink)
                .padding(.horizontal, 16)
                .frame(minHeight: AL.Control.md)
                .background(AL.ink.opacity(AL.Ink.a06), in: Capsule())
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .accessibilityIdentifier("five-start")
    }
}

#Preview("Five") {
    let env = AppEnvironment.mock(latency: false)
    NavigationStack { FiveView(store: env.store) }.environment(env.store).environment(env.router)
}

#Preview("Five — Dark") {
    let env = AppEnvironment.mock(latency: false)
    NavigationStack { FiveView(store: env.store) }.environment(env.store).environment(env.router).preferredColorScheme(.dark)
}
