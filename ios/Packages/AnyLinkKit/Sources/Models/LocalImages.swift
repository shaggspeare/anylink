import Foundation
import ImageIO
import UniformTypeIdentifiers
import Vision

/// The on-device copy of saved images, in the App Group so the share extension and the app see the same
/// files. A card shows the local file when there is one — instantly, offline — and the uploaded copy otherwise.
public enum LocalImages {
    public static let group = "group.com.shaggspeare.anylink"

    static var directory: URL {
        let base = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)
            ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let dir = base.appending(path: "Images", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }

    /// A JPEG, or a GIF kept as it came: a meme that moves is the whole point of it.
    public static func url(for id: String, gif: Bool = false) -> URL { directory.appending(path: "\(id).\(gif ? "gif" : "jpg")") }

    /// The local file for a link, if this device has one.
    public static func existing(for id: String) -> URL? {
        [url(for: id, gif: true), url(for: id)].first { FileManager.default.fileExists(atPath: $0.path(percentEncoded: false)) }
    }

    /// The same for a card, wherever its image plays, or is copied or shared. Moving the library to an account gives
    /// each card a new id there, and its file here keeps the old one.
    public static func existing(for link: LinkItem) -> URL? {
        existing(for: link.id) ?? link.clientId.flatMap { existing(for: $0) }
    }

    public static func isGIF(_ data: Data) -> Bool { data.starts(with: Array("GIF8".utf8)) }

    /// A GIF is kept as it came up to this size; a bigger one is flattened to a JPEG like any other image.
    public static let maxGIFBytes = 25 << 20

    /// The host in front of the server turns away a request over 4,500,000 bytes (413). A little less, for the
    /// punctuation between a request's parts.
    static let maxRequestBytes = 4_499_000

    @discardableResult
    public static func write(_ data: Data, id: String) -> URL? {
        let u = url(for: id, gif: isGIF(data))
        return (try? data.write(to: u, options: .atomic)) == nil ? nil : u
    }

    /// Temp id → server id once the upload lands, so the card keeps its local file.
    public static func rename(_ from: String, to: String) {
        for gif in [true, false] { try? FileManager.default.moveItem(at: url(for: from, gif: gif), to: url(for: to, gif: gif)) }
    }

    public static func remove(_ id: String) {
        for gif in [true, false] { try? FileManager.default.removeItem(at: url(for: id, gif: gif)) }
    }

    /// Every file, once this device has no library left. Not for package tests: on a Mac with AnyLink installed, the
    /// folder is that app's.
    public static func removeAll() { try? FileManager.default.removeItem(at: directory) }

    /// Any image (HEIC, PNG, …) → a JPEG no longer than `maxPixels` on its long side, orientation applied.
    /// The server can't read HEIC, and a phone photo doesn't need 48 MP to be remembered. A GIF passes through
    /// untouched, up to `maxGIFBytes`. Uses ImageIO's thumbnailer, so the share extension never decodes the full
    /// bitmap.
    public static func prepare(_ data: Data, maxPixels: Int = 2400) -> Data? {
        isGIF(data) && data.count <= maxGIFBytes ? data : jpeg(data, maxPixels: maxPixels)
    }

    /// What goes up for an image: the image itself when it fits in one request (in base64, beside the request's `other`
    /// bytes), a smaller still when it doesn't. That's a long GIF, nearly always, and the file on this device goes on
    /// moving. Nil when the image can't be read to make the still.
    public static func outgoing(_ image: Data, beside other: Int) -> Data? {
        // Base64 takes 4/3 of the bytes, and one more for each slash the encoder escapes: what could fit gets measured.
        if image.count < maxRequestBytes * 3 / 4, let json = try? JSONEncoder().encode(image),
           json.count + other <= maxRequestBytes { return image }
        // BACKEND: a signed upload straight to storage, past the host's limit, would keep a big GIF moving on the web too.
        return jpeg(image, maxPixels: 1600)
    }

    private static func jpeg(_ data: Data, maxPixels: Int) -> Data? {
        guard let src = CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary),
              let image = CGImageSourceCreateThumbnailAtIndex(src, 0, [
                  kCGImageSourceCreateThumbnailFromImageAlways: true,
                  kCGImageSourceCreateThumbnailWithTransform: true,
                  kCGImageSourceThumbnailMaxPixelSize: maxPixels,
              ] as CFDictionary) else { return nil }
        let out = NSMutableData()
        guard let dest = CGImageDestinationCreateWithData(out, UTType.jpeg.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.86] as CFDictionary)
        return CGImageDestinationFinalize(dest) ? out as Data : nil
    }

    /// The words on the image, one line per line of text, read on the device: that's how a meme or a
    /// screenshot gets found again. "" when there's none, or when Vision can't read the file.
    public static func text(in data: Data) async -> String {
        var request = RecognizeTextRequest()
        request.recognitionLevel = .accurate
        request.automaticallyDetectsLanguage = true
        request.usesLanguageCorrection = true
        guard let lines = try? await request.perform(on: data) else { return "" }
        return lines.compactMap { $0.topCandidates(1).first?.string.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
            .joined(separator: "\n")
    }

    /// A title for an image nobody captioned: its first line of text, like a note's.
    public static func title(caption: String?, text: String) -> String {
        if let caption = caption?.trimmingCharacters(in: .whitespacesAndNewlines), !caption.isEmpty { return caption }
        let line = text.split(separator: "\n").lazy.map { $0.trimmingCharacters(in: .whitespaces) }.first { !$0.isEmpty } ?? ""
        if line.isEmpty { return String(localized: "Image") }
        return line.count > 120 ? String(line.prefix(119)).trimmingCharacters(in: .whitespaces) + "…" : line
    }
}

public extension String {
    var nilIfEmpty: String? { isEmpty ? nil : self }
}

/// A note's title is its first non-empty line — same rule as the web's `noteTitle`.
public func noteTitle(_ text: String, max: Int = 120) -> String {
    let line = text.split(separator: "\n").lazy.map { $0.trimmingCharacters(in: .whitespaces) }.first { !$0.isEmpty } ?? ""
    if line.isEmpty { return String(localized: "Note") }
    return line.count > max ? String(line.prefix(max - 1)).trimmingCharacters(in: .whitespaces) + "…" : line
}
