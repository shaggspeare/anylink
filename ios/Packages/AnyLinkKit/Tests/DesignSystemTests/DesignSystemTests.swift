import Testing
import Foundation
import CoreGraphics
import ImageIO
@testable import DesignSystem

@Suite struct DesignSystemTests {
    @Test func identityIsStable() {
        #expect(AL.identity(for: "nasa.gov").tint == AL.identity(for: "nasa.gov").tint)
        #expect(AL.identity(for: "nasa.gov").initial == "N")
    }

    @Test func brandFontPicksWeightInstance() {
        #expect(AL.Font.postScriptName(.semibold) == "InstrumentSans-Regular_SemiBold")
        #expect(AL.Font.postScriptName(.regular) == "InstrumentSans-Regular")
    }
}

@Suite struct PasteAccessoryTests {
    @Test func extractsFirstWebURL() {
        #expect(PasteAccessory.firstWebURL(in: "look https://nasa.gov/x and http://a.b")?.absoluteString == "https://nasa.gov/x")
        #expect(PasteAccessory.firstWebURL(in: "mailto:a@b.c") == nil)
        #expect(PasteAccessory.firstWebURL(in: "no link here") == nil)
    }
}

@Suite struct ImageLoaderTests {
    @Test func downsamplesToTheLongestSide() throws {
        // A 400×200 PNG drawn with CoreGraphics, downsampled to 100 px.
        let ctx = CGContext(data: nil, width: 400, height: 200, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.setFillColor(CGColor(red: 1, green: 0.35, blue: 0.12, alpha: 1))
        ctx.fill(CGRect(x: 0, y: 0, width: 400, height: 200))
        let data = NSMutableData()
        let dest = CGImageDestinationCreateWithData(data, "public.png" as CFString, 1, nil)!
        CGImageDestinationAddImage(dest, ctx.makeImage()!, nil)
        CGImageDestinationFinalize(dest)
        let small = try #require(ImageLoader.downsample(data as Data, maxPixels: 100))
        #expect(small.width == 100 && small.height == 50)
        #expect(ImageLoader.downsample(Data("nope".utf8), maxPixels: 100) == nil)
    }

    @Test(.timeLimit(.minutes(1))) @MainActor func aGIFShowsEveryFrameInTimeAndComesRoundAgain() async throws {
        let data = NSMutableData()
        let dest = CGImageDestinationCreateWithData(data, "com.compuserve.gif" as CFString, 3, nil)!
        CGImageDestinationSetProperties(dest, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 0]] as CFDictionary)
        for gray in [0, 0.5, 1] {
            let ctx = CGContext(data: nil, width: 8, height: 8, bitsPerComponent: 8, bytesPerRow: 0,
                                space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
            ctx.setFillColor(gray: gray, alpha: 1)
            ctx.fill(CGRect(x: 0, y: 0, width: 8, height: 8))
            CGImageDestinationAddImage(dest, ctx.makeImage()!, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFDelayTime: 0.1]] as CFDictionary)
        }
        CGImageDestinationFinalize(dest)
        let file = FileManager.default.temporaryDirectory.appending(path: "\(UUID().uuidString).gif")
        try (data as Data).write(to: file)
        defer { try? FileManager.default.removeItem(at: file) }

        let pixel = CGContext(data: nil, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 0,
                              space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
        var shades: [UInt8] = []
        let start = ContinuousClock.now
        let playing = Task {
            try await ImageLoader.shared.play(file, maxPixels: 100) {
                pixel.draw($0, in: CGRect(x: 0, y: 0, width: 1, height: 1))
                shades.append(pixel.data!.load(as: UInt8.self))
            }
        }
        while shades.count < 4 { try await Task.sleep(for: .milliseconds(5)) }
        playing.cancel()
        #expect(shades.prefix(4) == [0, 128, 255, 0])
        #expect(.now - start >= .milliseconds(300))
    }

    @Test(.timeLimit(.minutes(1))) func aFileThatCantPlayEndsWithoutAFrame() async throws {
        let file = FileManager.default.temporaryDirectory.appending(path: "\(UUID().uuidString).gif")
        try Data("nope".utf8).write(to: file)
        defer { try? FileManager.default.removeItem(at: file) }
        try await ImageLoader.shared.play(file, maxPixels: 100) { _ in Issue.record("There was nothing to play") }
    }
}

@Suite struct LinkifiedTests {
    @Test func findsWebLinksNotEmails() {
        let text = linkified("mail me@site.com or see example.com/a and https://b.co.")
        let links = text.runs.compactMap { $0.link?.absoluteString }
        #expect(links == ["http://example.com/a", "https://b.co"])
        #expect(String(text.characters) == "mail me@site.com or see example.com/a and https://b.co.")
    }
}
