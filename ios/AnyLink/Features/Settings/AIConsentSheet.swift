import SwiftUI
import DesignSystem
import Store

/// Asks once whether saves may go to Anthropic (App Store 5.1.2(i)): an account after it signs in, a local library
/// before its first grouping. Until it's answered nothing goes. Web twin: ai-consent-dialog.tsx.
struct AIConsentSheet: View {
    var onAnswer: () -> Void = {}
    @Environment(LibraryStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var busy = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("Let AI read your saves?")
                    .font(AL.Font.largeTitle).tracking(-1.65).foregroundStyle(AL.ink)
                    .accessibilityAddTraits(.isHeader)
                Text("AnyLink uses Claude, an AI service from Anthropic, to write summaries, suggest tags and group links into collections.")
                    .foregroundStyle(AL.ink)
                Text("If you allow it, we send Anthropic the text of pages you save and the images you save. When you group imported links, we also send their titles, sites, folders and chat text, and your answers to our questions. Your notes and account details aren't sent. Anthropic doesn't train its models on this data.")
                    .foregroundStyle(AL.ink.opacity(AL.Ink.a75))
                Text("AnyLink works without it, and you can change this in Profile.")
                    .foregroundStyle(AL.ink.opacity(AL.Ink.a75))
                Link(destination: URL(string: "https://www.anylink.space/privacy-policy")!) {
                    Text("Privacy Policy").underline().foregroundStyle(AL.ink)
                        .frame(minHeight: 44).contentShape(Rectangle())
                }
            }
            .font(AL.Font.lead)
            .fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(24)
        }
        .scrollBounceBehavior(.basedOnSize)
        .safeAreaInset(edge: .bottom) {
            VStack(spacing: 4) {
                Button("Allow") { answer(true) }.buttonStyle(.alPrimary)
                Button { answer(false) } label: {
                    Text("Don't allow")
                        .font(.subheadline.weight(.semibold)).foregroundStyle(AL.ink.opacity(AL.Ink.a75))
                        .frame(maxWidth: .infinity, minHeight: 44).contentShape(Rectangle())
                }
            }
            .disabled(busy)
            .padding(.horizontal, 24).padding(.top, 12)
            .background(AL.canvas.ignoresSafeArea(edges: .bottom))
        }
        .background { ZStack { AL.canvas; Orbs(.sheet) }.ignoresSafeArea() }
        .presentationDetents([.large])
        .interactiveDismissDisabled()
    }

    /// Closes either way: an answer that didn't reach the server counts as no, and it's asked again later.
    private func answer(_ allowed: Bool) {
        busy = true
        Task {
            await store.setAIConsent(allowed)
            dismiss()
            onAnswer()
        }
    }
}

#Preview("AI") { AIConsentSheet().environment(AppEnvironment.mock(latency: false).store) }
#Preview("AI — Dark") { AIConsentSheet().environment(AppEnvironment.mock(latency: false).store).preferredColorScheme(.dark) }
