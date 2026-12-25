import Foundation
import ImageIO
import SwiftUI

/// One shared loader for hero images: URLCache-backed memory + disk cache, decoded and downsampled to the
/// display size with ImageIO (WebP included), so grids don't hold full-size bitmaps.
public actor ImageLoader {
    public static let shared = ImageLoader()

    private let session: URLSession
    private let decoded = NSCache<NSString, CGImageBox>()

    init() {
        let config = URLSessionConfiguration.default
        config.urlCache = URLCache(memoryCapacity: 32 << 20, diskCapacity: 256 << 20)
        config.requestCachePolicy = .returnCacheDataElseLoad
        session = URLSession(configuration: config)
        decoded.countLimit = 300
    }

    final class CGImageBox: @unchecked Sendable { let image: CGImage; init(_ i: CGImage) { image = i } }

    /// `maxPixels` is the longest side in pixels (points × display scale).
    public func image(for url: URL, maxPixels: Int) async throws -> CGImage {
        let key = "\(url.absoluteString)#\(maxPixels)" as NSString
        if let hit = decoded.object(forKey: key) { return hit.image }
        let (data, _) = try await session.data(from: url)
        guard let image = Self.downsample(data, maxPixels: maxPixels) else { throw URLError(.cannotDecodeContentData) }
        decoded.setObject(CGImageBox(image), forKey: key)
        return image
    }

    /// Shows a GIF's frames, each when it's due, over and over until the task is cancelled. Nothing to play, one frame
    /// or a broken file, ends it at once.
    /// Not `CGAnimateImageDataWithBlock`: that decodes on the main thread, and plays a 1080 × 1920 GIF a third too slowly.
    @concurrent
    public nonisolated func play(_ gif: URL, maxPixels: Int, show: @MainActor (CGImage) -> Void) async throws {
        let (data, _) = try await session.data(from: gif)
        guard let src = Self.source(data), CGImageSourceGetCount(src) > 1 else { return }
        var due = ContinuousClock.now
        while true {
            for index in 0..<CGImageSourceGetCount(src) {
                guard let frame = Self.frame(index, of: src, maxPixels: maxPixels) else { return }
                try await Task.sleep(until: due)
                await show(frame)
                let info = CGImageSourceCopyPropertiesAtIndex(src, index, nil) as? [CFString: Any]
                let delay = (info?[kCGImagePropertyGIFDictionary] as? [CFString: Any])?[kCGImagePropertyGIFDelayTime] as? Double
                // From now, not from when it was due, after a stay in the background: the GIF doesn't race to catch up.
                due = max(.now, due + .seconds(delay ?? 0.1))
            }
        }
    }

    static func downsample(_ data: Data, maxPixels: Int) -> CGImage? {
        source(data).flatMap { frame(0, of: $0, maxPixels: maxPixels) }
    }

    private static func source(_ data: Data) -> CGImageSource? {
        CGImageSourceCreateWithData(data as CFData, [kCGImageSourceShouldCache: false] as CFDictionary)
    }

    private static func frame(_ index: Int, of src: CGImageSource, maxPixels: Int) -> CGImage? {
        CGImageSourceCreateThumbnailAtIndex(src, index, [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceShouldCacheImmediately: true,
            kCGImageSourceThumbnailMaxPixelSize: max(1, maxPixels),
        ] as CFDictionary)
    }
}
