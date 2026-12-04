import Foundation
import NaturalLanguage

public struct SemanticHit: Codable, Equatable {
    public let id: String
    public let day: String
    public let kind: String
    public let text: String
    public let score: Double
}

/// Uses the OS sentence model only. There is deliberately no remote fallback.
public final class LocalSemanticIndex {
    private struct ContextDocument {
        let id: String
        let day: String
        let kind: String
        let revision: Int
        let text: String
    }

    private let store: JournalStore
    private let embedding = NLEmbedding.sentenceEmbedding(for: .english)
    private let modelName = "NaturalLanguage.sentenceEmbedding.english.v2"

    public init(store: JournalStore) { self.store = store }

    @discardableResult public func index(id: String, type: String, revision: Int, text: String) throws -> Bool {
        guard let embedding else { return false }
        let pieces = text.components(separatedBy: CharacterSet.newlines.union(CharacterSet(charactersIn: ".!?")))
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }.prefix(64)
        let vectors = pieces.compactMap { embedding.vector(for: $0) }
        guard let first = vectors.first, vectors.allSatisfy({ $0.count == first.count }) else { return false }
        let vector = first.indices.map { dimension in vectors.reduce(0.0) { $0 + $1[dimension] } / Double(vectors.count) }
        try store.saveSemanticEmbedding(id: id, type: type, revision: revision, model: modelName, vector: vector)
        return true
    }

    private func searchableText(for asset: MediaAsset) -> String {
        [asset.filename, asset.transcript, asset.analysisText]
            .compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }
            .joined(separator: "\n")
    }

    @discardableResult public func index(asset: MediaAsset) throws -> Bool {
        try index(id: asset.id, type: asset.kind, revision: asset.analysisRevision ?? 0, text: searchableText(for: asset))
    }

    private func connectedDocuments() throws -> [String: ContextDocument] {
        let photosEnabled = try store.resourceEnabled("photos") == true
        let calendarEnabled = try store.resourceEnabled("calendar") == true
        guard photosEnabled || calendarEnabled else { return [:] }
        var documents: [String: ContextDocument] = [:]
        for cache in try store.connectedDayCaches() {
            guard let data = cache.payload.data(using: .utf8),
                  let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { continue }
            if photosEnabled, root["photosIncluded"] as? Bool == true {
                for photo in root["photos"] as? [[String: Any]] ?? [] {
                    guard let itemID = photo["id"] as? String, !itemID.isEmpty, itemID.utf8.count <= 500,
                          try !store.contextItemHidden(day: cache.day, source: "photo", itemID: itemID) else { continue }
                    let kind = photo["kind"] as? String == "video" ? "video-library" : "photo-library"
                    let clues = (photo["analysisText"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                    let favorite = photo["favorite"] as? Bool == true ? "Favorite photo. " : ""
                    let text = ["Photo from \(cache.day). \(favorite)", clues].filter { !$0.isEmpty }.joined(separator: "\n")
                    let id = "connected:photo:\(cache.day):\(itemID)"
                    documents[id] = ContextDocument(id: id, day: cache.day, kind: kind, revision: Self.stableRevision(text), text: text)
                }
            }
            if calendarEnabled, root["calendarIncluded"] as? Bool == true {
                for event in root["events"] as? [[String: Any]] ?? [] {
                    guard let itemID = event["id"] as? String, !itemID.isEmpty, itemID.utf8.count <= 500,
                          try !store.contextItemHidden(day: cache.day, source: "calendar", itemID: itemID) else { continue }
                    let title = (event["title"] as? String ?? "Untitled event").trimmingCharacters(in: .whitespacesAndNewlines)
                    let location = (event["location"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                    let start = event["start"] as? String ?? ""
                    let text = ["Calendar event on \(cache.day): \(title)", location.isEmpty ? nil : "Location: \(location)", start.isEmpty ? nil : "Starts: \(start)"].compactMap { $0 }.joined(separator: "\n")
                    let id = "connected:calendar:\(cache.day):\(itemID)"
                    documents[id] = ContextDocument(id: id, day: cache.day, kind: "calendar", revision: Self.stableRevision(text), text: text)
                }
            }
        }
        return documents
    }

    private static func stableRevision(_ text: String) -> Int {
        let hash = text.utf8.reduce(UInt64(14695981039346656037)) { ($0 ^ UInt64($1)) &* 1099511628211 }
        return Int(hash & 0x7fffffff)
    }

    private static func isInScope(_ kind: String, scope: String) -> Bool {
        let visual = ["photo", "video", "photo-library", "video-library"].contains(kind)
        return scope == "all" || (scope == "visual" ? visual : !visual)
    }

    public func search(_ query: String, scope: String = "all", limit: Int = 30, fromDay: String? = nil, toDay: String? = nil) throws -> (hits: [SemanticHit], semanticAvailable: Bool) {
        let query = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty else { return ([], embedding != nil) }
        if let fromDay { try JournalStore.validateDay(fromDay) }
        if let toDay { try JournalStore.validateDay(toDay) }
        if let fromDay, let toDay, fromDay > toDay { throw ServiceError("invalid", "The start date must be on or before the end date.") }
        func isInRange(_ day: String) -> Bool {
            if let fromDay, day < fromDay { return false }
            if let toDay, day > toDay { return false }
            return true
        }
        let entries = try store.entries()
        let media = try store.mediaAssets()
        let context = try connectedDocuments()
        // Rebuild missing local embeddings for every saved text and media memory.
        if embedding != nil {
            let known = Set(try store.semanticEmbeddings().map { "\($0.id):\($0.revision):\($0.model)" })
            for entry in entries {
                if !known.contains("\(entry.id):\(entry.revision):\(modelName)") { _ = try index(id: entry.id, type: "text", revision: entry.revision, text: entry.body) }
            }
            for asset in media {
                let revision = asset.analysisRevision ?? 0
                if !known.contains("\(asset.id):\(revision):\(modelName)") {
                    _ = try index(asset: asset)
                }
            }
            for document in context.values where !known.contains("\(document.id):\(document.revision):\(modelName)") {
                _ = try index(id: document.id, type: document.kind, revision: document.revision, text: document.text)
            }
        }
        guard let embedding, let queryVector = embedding.vector(for: query) else {
            let matches = entries.filter { isInRange($0.day) && $0.body.localizedCaseInsensitiveContains(query) }.prefix(limit)
            let textHits = scope == "visual" ? [] : matches.map { SemanticHit(id: $0.id, day: $0.day, kind: "text", text: $0.body, score: 0) }
            let mediaHits = media.compactMap { asset -> SemanticHit? in
                guard isInRange(asset.day), Self.isInScope(asset.kind, scope: scope) else { return nil }
                let content = searchableText(for: asset)
                guard !content.isEmpty, content.localizedCaseInsensitiveContains(query) else { return nil }
                return SemanticHit(id: asset.id, day: asset.day, kind: asset.kind, text: content, score: 0)
            }
            let contextHits = context.values.compactMap { document -> SemanticHit? in
                guard isInRange(document.day), Self.isInScope(document.kind, scope: scope),
                      document.text.localizedCaseInsensitiveContains(query) else { return nil }
                return SemanticHit(id: document.id, day: document.day, kind: document.kind, text: document.text, score: 0)
            }
            return (Array((textHits + mediaHits + contextHits).prefix(limit)), false)
        }
        let current = Dictionary(uniqueKeysWithValues: entries.map { ($0.id, $0) })
        let currentMedia = Dictionary(uniqueKeysWithValues: media.map { ($0.id, $0) })
        let currentContext = context
        let indexed = try store.semanticEmbeddings()
        let ranked: [SemanticHit] = indexed.compactMap { record in
            guard record.model == modelName, record.vector.count == queryVector.count else { return nil }
            let score = Self.cosine(queryVector, record.vector)
            if record.type == "text", scope != "visual", let entry = current[record.id], entry.revision == record.revision {
                return SemanticHit(id: entry.id, day: entry.day, kind: "text", text: entry.body, score: score)
            }
            if let asset = currentMedia[record.id], Self.isInScope(asset.kind, scope: scope),
               (asset.analysisRevision ?? 0) == record.revision {
                let content = searchableText(for: asset)
                if !content.isEmpty { return SemanticHit(id: asset.id, day: asset.day, kind: asset.kind, text: content, score: score) }
            }
            if let document = currentContext[record.id], document.revision == record.revision,
               Self.isInScope(document.kind, scope: scope) {
                return SemanticHit(id: document.id, day: document.day, kind: document.kind, text: document.text, score: score)
            }
            return nil
        }.filter { isInRange($0.day) }.sorted { $0.score > $1.score }
        return (Array(ranked.prefix(limit)), true)
    }

    private static func cosine(_ a: [Double], _ b: [Double]) -> Double {
        var dot = 0.0, normA = 0.0, normB = 0.0
        for index in a.indices { dot += a[index] * b[index]; normA += a[index] * a[index]; normB += b[index] * b[index] }
        let denominator = sqrt(normA) * sqrt(normB)
        return denominator > 0 ? dot / denominator : 0
    }
}
