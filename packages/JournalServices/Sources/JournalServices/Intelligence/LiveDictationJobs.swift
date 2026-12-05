import Foundation
@preconcurrency import Speech
@preconcurrency import AVFoundation

/// Measures only the latest input level; speech buffers are never retained by the meter.
private final class AudioInputMeter: @unchecked Sendable {
    private let lock = NSLock()
    private var latestLevel = 0.0
    private var canMeasure = true

    func update(with buffer: AVAudioPCMBuffer) {
        let frames = Int(buffer.frameLength)
        let channels = Int(buffer.format.channelCount)
        guard frames > 0, channels > 0 else {
            lock.lock(); latestLevel = 0; canMeasure = true; lock.unlock()
            return
        }
        var sum = 0.0
        if let samples = buffer.floatChannelData {
            let stride = max(1, Int(buffer.stride))
            for channel in 0..<channels {
                for frame in 0..<frames {
                    let sample = Double(samples[channel][frame * stride])
                    sum += sample * sample
                }
            }
        } else if let samples = buffer.int16ChannelData {
            let stride = max(1, Int(buffer.stride))
            for channel in 0..<channels {
                for frame in 0..<frames {
                    let sample = Double(samples[channel][frame * stride]) / 32_768
                    sum += sample * sample
                }
            }
        } else if let samples = buffer.int32ChannelData {
            let stride = max(1, Int(buffer.stride))
            for channel in 0..<channels {
                for frame in 0..<frames {
                    let sample = Double(samples[channel][frame * stride]) / 2_147_483_648
                    sum += sample * sample
                }
            }
        } else {
            lock.lock(); canMeasure = false; lock.unlock()
            return
        }
        let level = sqrt(sum / Double(frames * channels))
        lock.lock(); latestLevel = level; canMeasure = true; lock.unlock()
    }

    var reading: (level: Double, available: Bool) {
        lock.lock(); defer { lock.unlock() }
        return (latestLevel, canMeasure)
    }
}

public struct LiveDictationStatus: Codable, Sendable {
    public let id: String
    public var state: String
    public var message: String
    public var transcript: String
}

/// Streams microphone audio to Apple's on-device recognizer and exposes interim text to the UI.
@MainActor public final class LiveDictationJobs {
    private var statuses: [String: LiveDictationStatus] = [:]
    private var engines: [String: AVAudioEngine] = [:]
    private var requests: [String: SFSpeechAudioBufferRecognitionRequest] = [:]
    private var recognitionTasks: [String: SFSpeechRecognitionTask] = [:]
    private var timeouts: [String: Task<Void, Never>] = [:]
    private var inputMeters: [String: AudioInputMeter] = [:]
    private var inputRoutes: [String: String] = [:]

    public init() {}

    public func start() async throws -> LiveDictationStatus {
        guard !statuses.values.contains(where: { $0.state == "running" || $0.state == "stopping" }) else {
            throw ServiceError("busy", "Finish the current dictation before starting another.")
        }
        try await authorizeSpeech()
        try await authorizeMicrophone()
        guard let recognizer = SFSpeechRecognizer(locale: .current), recognizer.isAvailable,
              recognizer.supportsOnDeviceRecognition else {
            throw ServiceError("speechUnavailable", "On-device speech recognition is unavailable for this language. Dictation stays on this device.")
        }

        #if os(iOS)
        let audioSession = AVAudioSession.sharedInstance()
        try audioSession.setCategory(.playAndRecord, mode: .measurement, options: [.defaultToSpeaker])
        try audioSession.setActive(true)
        if let microphone = audioSession.availableInputs?.first(where: { $0.portType == .builtInMic }) {
            try audioSession.setPreferredInput(microphone)
        }
        guard audioSession.isInputAvailable, !audioSession.currentRoute.inputs.isEmpty else {
            try? audioSession.setActive(false, options: .notifyOthersOnDeactivation)
            throw ServiceError("microphoneUnavailable", "iOS has no active microphone input route. Connect or select a microphone, then try dictation again.")
        }
        let routeName = audioSession.currentRoute.inputs.first?.portName ?? "Microphone"
        #else
        let routeName = "Microphone"
        #endif

        let id = UUID().uuidString
        let engine = AVAudioEngine()
        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        guard format.channelCount > 0 else {
            #if os(iOS)
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            #endif
            throw ServiceError("microphoneUnavailable", "No microphone input is available.")
        }
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = true
        request.taskHint = .dictation
        let meter = AudioInputMeter()
        input.installTap(onBus: 0, bufferSize: 1_024, format: format) { buffer, _ in
            meter.update(with: buffer)
            request.append(buffer)
        }
        engine.prepare()
        do { try engine.start() }
        catch {
            input.removeTap(onBus: 0)
            #if os(iOS)
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            #endif
            throw ServiceError("microphoneUnavailable", "Could not start microphone dictation. Check microphone access and try again.")
        }

        statuses[id] = LiveDictationStatus(id: id, state: "running", message: "Listening…", transcript: "")
        engines[id] = engine
        requests[id] = request
        inputMeters[id] = meter
        inputRoutes[id] = routeName
        recognitionTasks[id] = recognizer.recognitionTask(with: request) { [weak self] result, error in
            Task { @MainActor [weak self] in self?.receive(id: id, result: result, error: error) }
        }
        timeouts[id] = Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 120_000_000_000)
            guard !Task.isCancelled else { return }
            self?.stop(id: id, message: "Two-minute limit reached. Finishing dictation…")
        }
        return statuses[id]!
    }

    public func status(id: String) throws -> LiveDictationStatus {
        guard var status = statuses[id] else { throw ServiceError("notFound", "Dictation session expired.") }
        if status.state == "running", let meter = inputMeters[id] {
            let reading = meter.reading
            if !reading.available {
                status.message = "Listening · microphone active, input level unavailable · \(inputRoutes[id] ?? "Microphone")"
            } else if reading.level < 0.0001 {
                status.message = "Listening · no microphone signal detected · \(inputRoutes[id] ?? "Microphone")"
            } else {
                let percent = max(1, Int((min(1, reading.level) * 100).rounded()))
                status.message = "Listening · microphone signal \(percent)% · \(inputRoutes[id] ?? "Microphone")"
            }
            statuses[id] = status
        }
        return status
    }

    public func stop(id: String) -> LiveDictationStatus {
        stop(id: id, message: "Finishing dictation…")
        return statuses[id] ?? LiveDictationStatus(id: id, state: "failed", message: "Dictation session expired.", transcript: "")
    }

    public func cancel(id: String) -> LiveDictationStatus {
        guard var status = statuses[id] else {
            return LiveDictationStatus(id: id, state: "cancelled", message: "Dictation cancelled.", transcript: "")
        }
        status.state = "cancelled"
        status.message = "Dictation cancelled. Draft text was restored."
        statuses[id] = status
        recognitionTasks[id]?.cancel()
        stopAudio(id: id)
        return status
    }

    private func stop(id: String, message: String) {
        guard var status = statuses[id], status.state == "running" else { return }
        status.state = "stopping"
        status.message = message
        statuses[id] = status
        timeouts[id]?.cancel()
        requests[id]?.endAudio()
        engines[id]?.stop()
        timeouts[id] = Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 10_000_000_000)
            guard let self, !Task.isCancelled, self.statuses[id]?.state == "stopping" else { return }
            self.fail(id: id, message: "Speech recognition did not finish. Any recognized text remains in the draft.")
        }
    }

    private func receive(id: String, result: SFSpeechRecognitionResult?, error: Error?) {
        guard var status = statuses[id], status.state == "running" || status.state == "stopping" else { return }
        if let result {
            let transcript = result.bestTranscription.formattedString
            guard transcript.utf8.count <= 100_000 else {
                fail(id: id, message: "Dictation exceeded the 100 KB text limit. Recognized text up to that point remains in the draft.")
                return
            }
            status.transcript = transcript
            if result.isFinal {
                status.state = "complete"
                status.message = "Dictation complete. Review the recognized text."
                statuses[id] = status
                stopAudio(id: id)
                return
            }
        }
        if let error {
            fail(id: id, message: "Speech recognition stopped: \(error.localizedDescription)")
            return
        }
        statuses[id] = status
    }

    private func fail(id: String, message: String) {
        guard var status = statuses[id], status.state == "running" || status.state == "stopping" else { return }
        status.state = "failed"
        status.message = message
        statuses[id] = status
        recognitionTasks[id]?.cancel()
        stopAudio(id: id)
    }

    private func stopAudio(id: String) {
        timeouts[id]?.cancel(); timeouts.removeValue(forKey: id)
        inputMeters.removeValue(forKey: id)
        inputRoutes.removeValue(forKey: id)
        if let engine = engines.removeValue(forKey: id) {
            engine.stop()
            engine.inputNode.removeTap(onBus: 0)
        }
        requests.removeValue(forKey: id)
        recognitionTasks.removeValue(forKey: id)
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        #endif
    }

    private func authorizeSpeech() async throws {
        let current = SFSpeechRecognizer.authorizationStatus()
        let status: SFSpeechRecognizerAuthorizationStatus
        if current == .notDetermined {
            status = await withCheckedContinuation { continuation in
                SFSpeechRecognizer.requestAuthorization { continuation.resume(returning: $0) }
            }
        } else { status = current }
        guard status == .authorized else {
            throw ServiceError("speechPermission", "Allow Speech Recognition for Storied in Settings, then try dictation again.")
        }
    }

    private func authorizeMicrophone() async throws {
        let current = AVCaptureDevice.authorizationStatus(for: .audio)
        let authorized: Bool
        if current == .notDetermined {
            authorized = await withCheckedContinuation { continuation in
                AVCaptureDevice.requestAccess(for: .audio) { continuation.resume(returning: $0) }
            }
        } else { authorized = current == .authorized }
        guard authorized else { throw ServiceError("microphonePermission", "Allow microphone access for Storied in Settings, then try dictation again.") }
    }
}
