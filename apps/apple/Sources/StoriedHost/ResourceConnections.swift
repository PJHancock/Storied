import Foundation
import CryptoKit
import Photos
import EventKit
import CoreLocation
import ImageIO
import JournalServices
#if os(macOS)
import AppKit
#else
import UIKit
#endif

@MainActor
final class ResourceConnections {
    private let preferences = UserDefaults.standard
    private let store: JournalStore
    private let eventStore = EKEventStore()
    private let photoKey = "resource.photos.enabled"
    private let photoLocationContextKey = "resource.photos.locationContext.enabled"
    private let photoValidationKey = "resource.photos.lastValidation"
    private var visualCache: [String: (Date?, Int, String?)] = [:]
    private var photoPlaceCache: [String: String] = [:]
    private var photoPlaceMisses = Set<String>()
    private let calendarKey = "resource.calendar.enabled"
    private let photoValidationInterval: TimeInterval = 300

    private var photoVisualAnalysisVersion: Int {
        let providerStatus = OpenAIProviderSettings.status()
        return providerStatus.configured && providerStatus.connectedPhotosVisualEnabled
            ? OnDeviceVisualAnalyzer.analysisVersion + 1
            : OnDeviceVisualAnalyzer.analysisVersion
    }

    init(store: JournalStore) throws {
        self.store = store
        for (name, key) in [("photos", photoKey), ("calendar", calendarKey)] where try store.resourceEnabled(name) == nil {
            if let oldValue = preferences.object(forKey: key) as? Bool { try store.setResourceEnabled(name, enabled: oldValue) }
        }
    }

    func status() throws -> [String: Any] {
        let photos = photoAccess()
        let calendar = calendarAccess()
        if photos != "authorized" && photos != "limited", try store.resourceEnabled("photos") == true {
            try store.setResourceEnabled("photos", enabled: false)
            preferences.set(false, forKey: photoKey)
        }
        if calendar != "fullAccess" && calendar != "authorized", try store.resourceEnabled("calendar") == true {
            try store.setResourceEnabled("calendar", enabled: false)
            preferences.set(false, forKey: calendarKey)
        }
        return ["photos": ["enabled": try store.resourceEnabled("photos") == true && (photos == "authorized" || photos == "limited"), "access": photos,
                            "locationContextEnabled": preferences.bool(forKey: photoLocationContextKey)],
                "calendar": ["enabled": try store.resourceEnabled("calendar") == true && (calendar == "fullAccess" || calendar == "authorized"), "access": calendar]]
    }

    func setPhotoLocationContextEnabled(_ enabled: Bool) throws -> [String: Any] {
        preferences.set(enabled, forKey: photoLocationContextKey)
        preferences.set(0.0, forKey: photoValidationKey)
        return try status()
    }

    func interviewContext(source: InterviewSource) throws -> InterviewSourceContext {
        try JournalStore.validateDay(source.day)
        guard source.origin == "library", ["photo", "video", "calendar"].contains(source.kind),
              let cache = try store.connectedDayCache(day: source.day), let raw = decodeCache(cache.payload) else {
            throw ServiceError("source_unavailable", "This selected source is no longer available in the journal day.")
        }
        let access = try status()
        if source.kind == "photo" || source.kind == "video" {
            let interval = try dayInterval(source.day)
            let livePhoto = PHAsset.fetchAssets(withLocalIdentifiers: [source.id], options: nil).firstObject
            guard (access["photos"] as? [String: Any])?["enabled"] as? Bool == true,
                  let livePhoto, let createdAt = livePhoto.creationDate, interval.contains(createdAt),
                  try !store.contextItemHidden(day: source.day, source: "photo", itemID: source.id),
                  let photo = (raw["photos"] as? [[String: Any]])?.first(where: { $0["id"] as? String == source.id }),
                  (photo["kind"] as? String ?? "photo") == source.kind else {
                throw ServiceError("source_unavailable", "This photo or video is hidden, disconnected, or no longer available.")
            }
            let clues = (photo["analysisText"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let favorite = photo["favorite"] as? Bool == true ? "It is marked as a favorite." : ""
            let usesPhotoLocations = (access["photos"] as? [String: Any])?["locationContextEnabled"] as? Bool == true
            let locationLabel = usesPhotoLocations ? (photo["locationLabel"] as? String ?? "") : ""
            let assetVersion = (photo["assetVersion"] as? NSNumber)?.stringValue ?? ""
            let existingContext = try store.sourceContext(kind: source.kind, origin: "library", id: source.id, day: source.day) ?? ""
            let existingContextTitle = try store.sourceContextTitle(kind: source.kind, origin: "library", id: source.id, day: source.day) ?? ""
            let sourceLabel = source.kind == "video" ? "connected video" : "connected photo"
            let details = ["A \(sourceLabel) from \(source.day).", favorite,
                           locationLabel.isEmpty ? "" : "The photo's embedded location metadata places it near \(locationLabel); this does not establish where the user was for other activities.",
                           clues.isEmpty ? "No visual clues are available; ask only what the user remembers." : "Uncertain visual clues, not verified facts: \(clues)",
                           existingContext.isEmpty ? "" : "Previously added context: \(existingContext)",
                           existingContextTitle.isEmpty ? "" : "Previously saved context title: \(existingContextTitle)"].filter { !$0.isEmpty }.joined(separator: "\n")
            let revision = Self.interviewRevision([source.day, assetVersion, clues, favorite, locationLabel, existingContext, existingContextTitle])
            return InterviewSourceContext(revision: revision, details: details,
                                          userContext: existingContext.isEmpty ? nil : existingContext,
                                          userContextTitle: existingContextTitle.isEmpty ? nil : existingContextTitle)
        }
        guard (access["calendar"] as? [String: Any])?["enabled"] as? Bool == true,
              let cachedEvent = (raw["events"] as? [[String: Any]])?.first(where: { $0["id"] as? String == source.id }),
              try !store.contextItemHidden(day: source.day, source: "calendar", itemID: source.id) else {
            throw ServiceError("source_unavailable", "This event is hidden, disconnected, or no longer available.")
        }
        let liveEvent = eventStore.event(withIdentifier: source.id)
        let title = liveEvent?.title ?? (cachedEvent["title"] as? String) ?? "Untitled event"
        let start = (cachedEvent["start"] as? String) ?? liveEvent.map { ISO8601DateFormatter().string(from: $0.startDate) } ?? ""
        let end = (cachedEvent["end"] as? String) ?? liveEvent.map { ISO8601DateFormatter().string(from: $0.endDate) } ?? ""
        let location = liveEvent?.location ?? (cachedEvent["location"] as? String) ?? ""
        let existingContext = try store.sourceContext(kind: "calendar", origin: "library", id: source.id, day: source.day) ?? ""
        let existingContextTitle = try store.sourceContextTitle(kind: "calendar", origin: "library", id: source.id, day: source.day) ?? ""
        let details = "Calendar plan for \(source.day). Title: \(title). Start: \(start). Location: \(location). This record is a plan and does not establish attendance." + (existingContext.isEmpty ? "" : "\nPreviously added context: \(existingContext)") + (existingContextTitle.isEmpty ? "" : "\nPreviously saved context title: \(existingContextTitle)")
        let revision = Self.interviewRevision([source.day, title, start, end, location, existingContext, existingContextTitle])
        return InterviewSourceContext(revision: revision, details: details,
                                      userContext: existingContext.isEmpty ? nil : existingContext,
                                      userContextTitle: existingContextTitle.isEmpty ? nil : existingContextTitle)
    }

    private static func interviewRevision(_ fields: [String]) -> String {
        let digest = SHA256.hash(data: Data(fields.joined(separator: "\u{0}").utf8))
        return digest.map { String(format: "%02x", $0) }.joined()
    }

    func notePhotosChanged() {
        preferences.set(0.0, forKey: photoValidationKey)
    }

    func setEnabled(resource: String, enabled: Bool) async throws -> [String: Any] {
        guard resource == "photos" || resource == "calendar" else { throw ServiceError("invalid", "Unknown resource connection.") }
        let key = resource == "photos" ? photoKey : calendarKey
        if !enabled {
            try store.setResourceEnabled(resource, enabled: false)
            preferences.set(false, forKey: key)
            return try status()
        }
        let granted: Bool
        if resource == "photos" {
            let current = PHPhotoLibrary.authorizationStatus(for: .readWrite)
            let result = current == .notDetermined ? await PHPhotoLibrary.requestAuthorization(for: .readWrite) : current
            granted = result == .authorized || result == .limited
        } else {
            let current = EKEventStore.authorizationStatus(for: .event)
            if current == .notDetermined {
                granted = (try? await eventStore.requestFullAccessToEvents()) ?? false
            } else {
                granted = current == .fullAccess
            }
        }
        try store.setResourceEnabled(resource, enabled: granted)
        preferences.set(granted, forKey: key)
        return try status()
    }

    func day(_ rawDay: String, previewLimit: Int = 12) async throws -> [String: Any] {
        let interval = try dayInterval(rawDay)
        guard (0...12).contains(previewLimit) else { throw ServiceError("invalid", "Request at most 12 Photos previews at a time.") }
        let photosAreConnected = try store.resourceEnabled("photos") == true && (photoAccess() == "authorized" || photoAccess() == "limited")
        let calendarAreConnected = try store.resourceEnabled("calendar") == true && (calendarAccess() == "fullAccess" || calendarAccess() == "authorized")
        let photoSnapshot = photosAreConnected ? photoSnapshot(start: interval.start, end: interval.end) : nil
        if previewLimit > 0,
           let cache = try store.connectedDayCache(day: rawDay),
           let syncedAt = ISO8601DateFormatter().date(from: cache.syncedAt),
           Date().timeIntervalSince(syncedAt) >= 0,
           Date().timeIntervalSince(syncedAt) < 24 * 60 * 60,
           let raw = decodeCache(cache.payload),
           photoCacheMatches(raw, snapshot: photoSnapshot),
           hasRequestedPreviews(raw, limit: previewLimit, snapshot: photoSnapshot),
           hasAnalyzedPreviews(raw, version: photoVisualAnalysisVersion),
           (!preferences.bool(forKey: photoLocationContextKey) || hasPhotoLocationMetadata(raw)),
           (!photosAreConnected || raw["photosIncluded"] as? Bool == true),
           (!calendarAreConnected || raw["calendarIncluded"] as? Bool == true) {
            return try present(raw, day: rawDay)
        }
        // Analyze bounded previews locally by default. A separate opt-in can
        // route these previews through OpenAI; PhotoKit originals are never sent.
        let raw = try await fetchDay(interval: interval, previewLimit: previewLimit, analyzePreviews: true)
        if previewLimit > 0 { try save(raw, day: rawDay) }
        return try present(raw, day: rawDay)
    }

    func needsSync(days: [String]) throws -> Bool {
        guard days.count <= 7 else { throw ServiceError("invalid", "Select at most seven days.") }
        let status = try status()
        let photosEnabled = (status["photos"] as? [String: Any])?["enabled"] as? Bool == true
        let calendarEnabled = (status["calendar"] as? [String: Any])?["enabled"] as? Bool == true
        guard photosEnabled || calendarEnabled else { return false }
        let now = Date()
        let validatePhotoChanges = photosEnabled && now.timeIntervalSince1970 - preferences.double(forKey: photoValidationKey) >= photoValidationInterval
        for day in days {
            let interval = try dayInterval(day)
            guard let cache = try store.connectedDayCache(day: day),
                  let date = ISO8601DateFormatter().date(from: cache.syncedAt),
                  now.timeIntervalSince(date) >= 0, now.timeIntervalSince(date) < 86400,
                  let raw = decodeCache(cache.payload) else { return true }
            if photosEnabled && raw["photosIncluded"] as? Bool != true { return true }
            if calendarEnabled && raw["calendarIncluded"] as? Bool != true { return true }
            if photosEnabled && !photosComplete(raw) && now.timeIntervalSince(date) >= 15 * 60 { return true }
            if validatePhotoChanges {
                let current = photoSnapshot(start: interval.start, end: interval.end)
                if !photoCacheMatches(raw, snapshot: current) { return true }
            }
        }
        if validatePhotoChanges { preferences.set(now.timeIntervalSince1970, forKey: photoValidationKey) }
        return false
    }

    func sync(days: [String]) async throws -> [String: Any] {
        guard !days.isEmpty, days.count <= 7, Set(days).count == days.count else {
            throw ServiceError("invalid", "Sync up to seven distinct journal days at a time.")
        }
        let connections = try status()
        let photosEnabled = (connections["photos"] as? [String: Any])?["enabled"] as? Bool == true
        let calendarEnabled = (connections["calendar"] as? [String: Any])?["enabled"] as? Bool == true
        guard photosEnabled || calendarEnabled else {
            throw ServiceError("notConnected", "Turn on Photos or Calendar in Workshop before syncing.")
        }
        for day in days {
            let interval = try dayInterval(day)
            // Refresh counts and calendar details cheaply. Full previews load only when a day is opened.
            var raw = try await fetchDay(interval: interval, previewLimit: 0)
            if let cache = try store.connectedDayCache(day: day), let previous = decodeCache(cache.payload) {
                raw["photos"] = previous["photos"]
                raw["previewsIncluded"] = previous["previewsIncluded"]
            }
            try save(raw, day: day)
        }
        return ["syncedDays": days.count, "syncedAt": ISO8601DateFormatter().string(from: Date())]
    }

    func syncBatch(day: String, offset: Int) async throws -> [String: Any] {
        guard offset >= 0 else { throw ServiceError("invalid", "Invalid Photos batch.") }
        let interval = try dayInterval(day)
        var raw = try await fetchDay(interval: interval, previewLimit: 0)
        let enabled = raw["photosIncluded"] as? Bool == true
        let previousRaw = try store.connectedDayCache(day: day).flatMap { decodeCache($0.payload) }
        let previousPhotos = previousRaw?["photos"] as? [[String: Any]] ?? []
        let batch = enabled ? await photosForDay(start: interval.start, end: interval.end, limit: 12, offset: offset, reusable: previousPhotos) : (items: [[String: Any]](), totalCount: 0)
        var photos: [[String: Any]] = []
        photos = previousPhotos
        let ids = Set(batch.items.compactMap { $0["id"] as? String })
        photos.removeAll { ids.contains($0["id"] as? String ?? "") }
        photos.append(contentsOf: batch.items)
        if offset + 12 >= batch.totalCount, enabled {
            let options = PHFetchOptions()
            options.predicate = NSPredicate(format: "creationDate >= %@ AND creationDate < %@", interval.start as NSDate, interval.end as NSDate)
            let assets = PHAsset.fetchAssets(with: options)
            var currentIDs = Set<String>()
            assets.enumerateObjects { asset, _, _ in currentIDs.insert(asset.localIdentifier) }
            photos.removeAll { !currentIDs.contains($0["id"] as? String ?? "") }
        }
        raw["photos"] = photos
        raw["photoCount"] = batch.totalCount
        let nextOffset = min(offset + 12, batch.totalCount)
        raw["previewsIncluded"] = nextOffset >= batch.totalCount && photos.count >= batch.totalCount
        try save(raw, day: day)
        return ["nextOffset": nextOffset, "hasMore": nextOffset < batch.totalCount,
                "photoCount": batch.totalCount, "loadedCount": photos.count]
    }

    private func dayInterval(_ rawDay: String) throws -> DateInterval {
        try JournalStore.validateDay(rawDay)
        var journalCalendar = Calendar(identifier: .gregorian)
        journalCalendar.timeZone = .current
        let dateParts = rawDay.split(separator: "-").compactMap { Int($0) }
        guard dateParts.count == 3,
              let date = journalCalendar.date(from: DateComponents(year: dateParts[0], month: dateParts[1], day: dateParts[2])),
              let interval = journalCalendar.dateInterval(of: .day, for: date) else {
            throw ServiceError("invalid", "Supply a valid journal day.")
        }
        return interval
    }

    private func fetchDay(interval: DateInterval, previewLimit: Int = 12, analyzePreviews: Bool = true) async throws -> [String: Any] {
        var photos: [[String: Any]] = []
        var photoCount = 0
        var events: [[String: Any]] = []
        let photoAccess = photoAccess()
        let calendarAccess = calendarAccess()
        let photosIncluded = try store.resourceEnabled("photos") == true && (photoAccess == "authorized" || photoAccess == "limited")
        let calendarIncluded = try store.resourceEnabled("calendar") == true && (calendarAccess == "fullAccess" || calendarAccess == "authorized")
        let photoSnapshot = photosIncluded ? photoSnapshot(start: interval.start, end: interval.end) : (count: 0, latestID: nil)
        if photosIncluded {
            let fetched = await photosForDay(start: interval.start, end: interval.end, limit: previewLimit, analyzeVisuals: analyzePreviews)
            photos = fetched.items; photoCount = photoSnapshot.count
        }
        if calendarIncluded {
            let predicate = eventStore.predicateForEvents(withStart: interval.start, end: interval.end, calendars: nil)
            events = eventStore.events(matching: predicate).map { event in
                ["id": event.eventIdentifier ?? UUID().uuidString,
                 "title": event.title ?? "Untitled event",
                 "start": ISO8601DateFormatter().string(from: event.startDate),
                 "end": ISO8601DateFormatter().string(from: event.endDate),
                 "allDay": event.isAllDay,
                 "location": event.location ?? "",
                 "timeZone": event.timeZone?.identifier ?? TimeZone.current.identifier]
            }
        }
        return ["photos": photos, "photoCount": photoCount, "events": events,
                "photosIncluded": photosIncluded, "calendarIncluded": calendarIncluded,
                "latestPhotoID": photoSnapshot.latestID as Any? ?? NSNull(),
                "previewsIncluded": previewLimit == 12]
    }

    private func photoSnapshot(start: Date, end: Date) -> (count: Int, latestID: String?) {
        let predicate = NSPredicate(format: "creationDate >= %@ AND creationDate < %@", start as NSDate, end as NSDate)
        let countOptions = PHFetchOptions()
        countOptions.predicate = predicate
        let count = PHAsset.fetchAssets(with: countOptions).count
        let latestOptions = PHFetchOptions()
        latestOptions.predicate = predicate
        latestOptions.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        latestOptions.fetchLimit = 1
        return (count, PHAsset.fetchAssets(with: latestOptions).firstObject?.localIdentifier)
    }

    private func photoCacheMatches(_ raw: [String: Any], snapshot: (count: Int, latestID: String?)?) -> Bool {
        guard let snapshot else { return true }
        return raw["photoCount"] as? Int == snapshot.count && (raw["latestPhotoID"] as? String) == snapshot.latestID
    }

    private func hasRequestedPreviews(_ raw: [String: Any], limit: Int, snapshot: (count: Int, latestID: String?)?) -> Bool {
        if raw["previewsIncluded"] as? Bool == true { return true }
        guard limit == 1, let snapshot else { return false }
        if snapshot.count == 0 { return true }
        let photos = raw["photos"] as? [[String: Any]] ?? []
        return photos.first?["id"] as? String == snapshot.latestID
    }

    private func hasAnalyzedPreviews(_ raw: [String: Any], version: Int) -> Bool {
        (raw["photos"] as? [[String: Any]] ?? []).allSatisfy {
            $0["visualAnalyzed"] as? Bool == true && $0["visualAnalysisVersion"] as? Int == version
        }
    }

    private func photosComplete(_ raw: [String: Any]) -> Bool {
        raw["previewsIncluded"] as? Bool == true
    }

    private func save(_ raw: [String: Any], day: String) throws {
        let data = try JSONSerialization.data(withJSONObject: raw, options: [.sortedKeys])
        guard let payload = String(data: data, encoding: .utf8) else {
            throw ServiceError("cache", "Could not encode connected day data.")
        }
        try store.saveConnectedDayCache(day: day, syncedAt: ISO8601DateFormatter().string(from: Date()), payload: payload)
    }

    private func decodeCache(_ payload: String) -> [String: Any]? {
        guard let data = payload.data(using: .utf8),
              let value = try? JSONSerialization.jsonObject(with: data),
              let object = value as? [String: Any], object["photos"] is [[String: Any]],
              object["events"] is [[String: Any]], object["photoCount"] is Int,
              object["photosIncluded"] is Bool, object["calendarIncluded"] is Bool,
              object["previewsIncluded"] is Bool else { return nil }
        return object
    }

    private func present(_ raw: [String: Any], day: String) throws -> [String: Any] {
        let photoAccess = photoAccess()
        let calendarAccess = calendarAccess()
        let photosEnabled = try store.resourceEnabled("photos") == true && (photoAccess == "authorized" || photoAccess == "limited")
        let calendarEnabled = try store.resourceEnabled("calendar") == true && (calendarAccess == "fullAccess" || calendarAccess == "authorized")
        let allPhotos = raw["photos"] as? [[String: Any]] ?? []
        let allEvents = raw["events"] as? [[String: Any]] ?? []
        var photos: [[String: Any]] = []
        if photosEnabled {
            photos = try allPhotos.filter { photo in
                guard let id = photo["id"] as? String else { return false }
                return try !store.contextItemHidden(day: day, source: "photo", itemID: id)
            }
            let order = try store.photoOrder(day: day)
            let ranks = Dictionary(uniqueKeysWithValues: order.enumerated().map { ($0.element, $0.offset) })
            photos = photos.enumerated().sorted { left, right in
                let leftRank = ranks[left.element["id"] as? String ?? ""] ?? Int.max
                let rightRank = ranks[right.element["id"] as? String ?? ""] ?? Int.max
                return leftRank == rightRank ? left.offset < right.offset : leftRank < rightRank
            }.map(\.element)
            if !preferences.bool(forKey: photoLocationContextKey) {
                for index in photos.indices { photos[index].removeValue(forKey: "locationLabel") }
            }
            for index in photos.indices {
                if let id = photos[index]["id"] as? String,
                   let context = try store.sourceContext(kind: photos[index]["kind"] as? String == "video" ? "video" : "photo", origin: "library", id: id, day: day) {
                    photos[index]["contextText"] = context
                    let kind = photos[index]["kind"] as? String == "video" ? "video" : "photo"
                    if let title = try store.sourceContextTitle(kind: kind, origin: "library", id: id, day: day) { photos[index]["contextTitle"] = title }
                }
            }
        }
        var events = calendarEnabled ? try allEvents.filter { event in
            guard let id = event["id"] as? String else { return false }
            return try !store.contextItemHidden(day: day, source: "calendar", itemID: id)
        } : []
        for index in events.indices {
            if let id = events[index]["id"] as? String,
               let context = try store.sourceContext(kind: "calendar", origin: "library", id: id, day: day) {
                events[index]["contextText"] = context
                if let title = try store.sourceContextTitle(kind: "calendar", origin: "library", id: id, day: day) { events[index]["contextTitle"] = title }
            }
        }
        return ["photos": photos,
                "photoCount": photosEnabled ? (raw["photoCount"] as? Int ?? 0) : 0,
                "events": events,
                "photosAccess": photoAccess,
                "calendarAccess": calendarAccess,
                "photoOrder": try store.photoOrder(day: day),
                "weatherHidden": try store.contextItemHidden(day: day, source: "weather", itemID: day),
                "headlinePhotoID": try store.headlinePhotoID(day: day) as Any? ?? NSNull()]
    }

    func setItemHidden(day: String, source: String, id: String, hidden: Bool) throws {
        try store.setContextItemHidden(day: day, source: source, itemID: id, hidden: hidden)
    }

    func setPhotoOrder(day: String, ids: [String]) throws -> [String: Any] {
        try JournalStore.validateDay(day)
        guard ids.count <= 100, Set(ids).count == ids.count,
              ids.allSatisfy({ !$0.isEmpty && $0.utf8.count <= 500 }) else {
            throw ServiceError("invalid", "Photo order is invalid.")
        }
        let media = try store.mediaAssets(day: day).filter { ($0.kind == "photo" || $0.kind == "video") && $0.hasPreview }
        var available = Set(media.map(\.id))
        let access = photoAccess()
        if try store.resourceEnabled("photos") == true && (access == "authorized" || access == "limited"), !ids.isEmpty {
            let interval = try dayInterval(day)
            let assets = PHAsset.fetchAssets(withLocalIdentifiers: ids, options: nil)
            assets.enumerateObjects { asset, _, _ in
                if let createdAt = asset.creationDate, interval.contains(createdAt) {
                    available.insert(asset.localIdentifier)
                }
            }
        }
        guard ids.allSatisfy(available.contains) else {
            throw ServiceError("notFound", "One or more photos are no longer available for this day.")
        }
        let included = Set(ids)
        let mergedOrder = ids + (try store.photoOrder(day: day)).filter { !included.contains($0) }
        try store.savePhotoOrder(day: day, ids: mergedOrder)
        return ["photoOrder": mergedOrder]
    }

    func setHeadlinePhoto(day: String, id: String?) throws -> [String: Any] {
        try JournalStore.validateDay(day)
        if let id {
            if let asset = try store.mediaAsset(id: id) {
                guard asset.day == day, asset.kind == "photo", asset.hasPreview else {
                    throw ServiceError("invalid", "Choose a saved photo from this day.")
                }
            } else {
                let access = photoAccess()
                guard try store.resourceEnabled("photos") == true,
                      access == "authorized" || access == "limited" else {
                    throw ServiceError("notFound", "This photo is not available in the connected Photos library.")
                }
                let interval = try dayInterval(day)
                let matches = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil)
                guard let photo = matches.firstObject, photo.mediaType == .image,
                      let createdAt = photo.creationDate, interval.contains(createdAt) else {
                    throw ServiceError("notFound", "Choose an available photo from this day.")
                }
            }
        }
        try store.saveHeadlinePhotoID(day: day, photoID: id)
        return ["headlinePhotoID": id as Any? ?? NSNull()]
    }

    private func photoAccess() -> String {
        switch PHPhotoLibrary.authorizationStatus(for: .readWrite) {
        case .notDetermined: "notDetermined"
        case .restricted: "restricted"
        case .denied: "denied"
        case .authorized: "authorized"
        case .limited: "limited"
        @unknown default: "unknown"
        }
    }

    private func calendarAccess() -> String {
        switch EKEventStore.authorizationStatus(for: .event) {
        case .notDetermined: "notDetermined"
        case .restricted: "restricted"
        case .denied: "denied"
        case .fullAccess: "fullAccess"
        case .writeOnly: "writeOnly"
        case .authorized: "authorized"
        @unknown default: "unknown"
        }
    }

    private func photosForDay(start: Date, end: Date, limit: Int, offset: Int = 0, reusable: [[String: Any]] = [], analyzeVisuals: Bool = true) async -> (items: [[String: Any]], totalCount: Int) {
        let countOptions = PHFetchOptions()
        countOptions.predicate = NSPredicate(format: "creationDate >= %@ AND creationDate < %@", start as NSDate, end as NSDate)
        let totalCount = PHAsset.fetchAssets(with: countOptions).count
        guard limit > 0 else { return ([], totalCount) }
        let options = PHFetchOptions()
        options.predicate = NSPredicate(format: "creationDate >= %@ AND creationDate < %@", start as NSDate, end as NSDate)
        // The daily preview limit should prioritize the photos the user just took.
        options.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        options.fetchLimit = offset + limit
        let assets = PHAsset.fetchAssets(with: options)
        let analysisVersion = photoVisualAnalysisVersion
        let openAIProvider = try? OpenAIProviderSettings.makeConnectedPhotosVisualDescriptionProvider()
        var result: [[String: Any]] = []
        for index in min(offset, assets.count)..<assets.count {
            let asset = assets.object(at: index)
            let version = asset.modificationDate?.timeIntervalSince1970 ?? 0
            if let cached = reusable.first(where: {
                $0["id"] as? String == asset.localIdentifier && $0["assetVersion"] as? Double == version &&
                $0["favorite"] as? Bool == asset.isFavorite && (!analyzeVisuals || (
                    $0["visualAnalyzed"] as? Bool == true && $0["visualAnalysisVersion"] as? Int == analysisVersion
                )) && (!preferences.bool(forKey: photoLocationContextKey) || asset.location == nil || $0["locationMetadataChecked"] as? Bool == true)
            }) {
                var reusablePhoto = cached
                if preferences.bool(forKey: photoLocationContextKey) { reusablePhoto["locationMetadataChecked"] = true }
                result.append(reusablePhoto); continue
            }
            guard let data = await thumbnailData(for: asset),
                  let date = asset.creationDate else { continue }
            let clues: String?
            if !analyzeVisuals { clues = nil }
            else if let cached = visualCache[asset.localIdentifier], cached.0 == asset.modificationDate, cached.1 == analysisVersion { clues = cached.2 }
            else {
                clues = await Task.detached(priority: .utility) {
                    try? await OnDeviceVisualAnalyzer().analyze(imageData: data, openAIProvider: openAIProvider)
                }.value
                if visualCache.count > 200 { visualCache.removeAll() }
                visualCache[asset.localIdentifier] = (asset.modificationDate, analysisVersion, clues)
            }
            let wantsLocationContext = preferences.bool(forKey: photoLocationContextKey)
            let locationLabel = wantsLocationContext ? await photoPlaceLabel(for: asset.location) : nil
            var photo: [String: Any] = ["id": asset.localIdentifier,
                           "assetVersion": version,
                           "analysisText": clues ?? "",
                           "visualAnalyzed": analyzeVisuals,
                           "visualAnalysisVersion": analyzeVisuals ? analysisVersion : 0,
                           "thumbnail": "data:image/jpeg;base64," + data.base64EncodedString(),
                           "createdAt": ISO8601DateFormatter().string(from: date),
                           "favorite": asset.isFavorite,
                           "kind": asset.mediaType == .video ? "video" : "photo"]
            if wantsLocationContext {
                photo["locationMetadataChecked"] = true
                if let locationLabel { photo["locationLabel"] = locationLabel }
            }
            result.append(photo)
        }
        return (result, totalCount)
    }

    private func hasPhotoLocationMetadata(_ raw: [String: Any]) -> Bool {
        (raw["photos"] as? [[String: Any]] ?? []).allSatisfy { $0["locationMetadataChecked"] as? Bool == true }
    }

    private func photoPlaceLabel(for location: CLLocation?) async -> String? {
        guard let location else { return nil }
        let key = String(format: "%.2f,%.2f", location.coordinate.latitude, location.coordinate.longitude)
        if let cached = photoPlaceCache[key] { return cached }
        if photoPlaceMisses.contains(key) { return nil }
        let geocoder = CLGeocoder()
        do {
            let placemarks = try await geocoder.reverseGeocodeLocation(location)
            guard let placemark = placemarks.first else { photoPlaceMisses.insert(key); return nil }
            // Keep only a broad locality label; never expose or persist the exact coordinate.
            let locality = placemark.locality ?? placemark.subAdministrativeArea
            let region = placemark.administrativeArea ?? placemark.country
            let label = [locality, region].compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
                .filter { !$0.isEmpty }.reduce(into: [String]()) { parts, value in if !parts.contains(value) { parts.append(value) } }
                .joined(separator: ", ")
            guard !label.isEmpty else { photoPlaceMisses.insert(key); return nil }
            photoPlaceCache[key] = label
            return label
        } catch {
            photoPlaceMisses.insert(key)
            return nil
        }
    }

    private func thumbnailData(for asset: PHAsset) async -> Data? {
        await withCheckedContinuation { continuation in
            let options = PHImageRequestOptions()
            // Opportunistic delivery gives us a bounded mid-resolution rendition
            // for both preview and local recognition; prefer final quality over
            // an early degraded frame when PhotoKit provides one.
            options.deliveryMode = .opportunistic
            options.resizeMode = .exact
            options.isNetworkAccessAllowed = true // Allows a small rendition to load from iCloud when needed.
            let gate = PhotoPreviewReply(continuation)
            let requestID = PHImageManager.default().requestImage(for: asset,
                                                  targetSize: CGSize(width: 768, height: 768),
                                                  contentMode: .aspectFit,
                                                  options: options) { image, info in
                let isDegraded = (info?[PHImageResultIsDegradedKey] as? Bool) == true
                #if os(macOS)
                let cgImage = image?.cgImage(forProposedRect: nil, context: nil, hints: nil)
                #else
                let cgImage = image?.cgImage
                #endif
                guard let cgImage else { gate.finish(nil); return }
                let output = NSMutableData()
                guard let destination = CGImageDestinationCreateWithData(output, "public.jpeg" as CFString, 1, nil) else {
                    gate.finish(nil); return
                }
                CGImageDestinationAddImage(destination, cgImage, [kCGImageDestinationLossyCompressionQuality: 0.82] as CFDictionary)
                guard CGImageDestinationFinalize(destination) else {
                    if !isDegraded { gate.finish(nil) }
                    return
                }
                let data = output as Data
                if isDegraded { gate.storeFallback(data) }
                else { gate.finish(data) }
            }
            DispatchQueue.global().asyncAfter(deadline: .now() + 20) {
                if gate.finish(nil) { PHImageManager.default().cancelImageRequest(requestID) }
            }
        }
    }
}

/// PhotoKit can reply late or more than once; resume each request exactly once.
private final class PhotoPreviewReply: @unchecked Sendable {
    private let lock = NSLock()
    private var continuation: CheckedContinuation<Data?, Never>?
    private var fallbackData: Data?
    init(_ continuation: CheckedContinuation<Data?, Never>) { self.continuation = continuation }
    func storeFallback(_ data: Data) {
        lock.lock()
        if continuation != nil { fallbackData = data }
        lock.unlock()
    }
    @discardableResult func finish(_ data: Data?) -> Bool {
        lock.lock()
        let reply = continuation; continuation = nil
        let result = data ?? fallbackData
        fallbackData = nil
        lock.unlock()
        reply?.resume(returning: result)
        return reply != nil
    }
}
