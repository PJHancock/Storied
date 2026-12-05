# Storied

A fresh React scrapbook interface in a native Swift WKWebView app. The visual style follows the supplied Figma reference with an open-book week, paper scraps and warm handwritten details. The app saves text memories and local photo, audio and video attachments; audio/video recording and file uploads are available on supported native WebViews. Opt-in Photos and system Calendar access show day-matched photos and events. OpenAI summaries are optional and use a user-supplied API key; the key is stored in Keychain. AI-enabled journal evidence is sent only after OpenAI summaries are explicitly enabled. Weather uses a selected city; backup and restore are local Mac features. Direct Google Calendar OAuth and cross-device sync remain incomplete. Use synthetic notes during evaluation.

**Architecture:** React and TypeScript present the journal in `apps/web`; feature code is grouped under `apps/web/src/features` and shared UI primitives under `apps/web/src/shared`. The SwiftUI/WKWebView host and Apple resource adapters live in `apps/apple`; native services are grouped by responsibility in `packages/JournalServices/Sources/JournalServices`. `packages/contracts/bridge.ts` defines the frontend bridge contract. See [the current module map](docs/decisions/0013-architecture-modularity.md).

## Build and run on Mac

Node 24 and a compatible Swift toolchain are required. The 23 pinned npm distributions under vendor/npm support an offline bootstrap; their licenses are retained inside each archive and installed package. No sibling project is needed to build or run this project. The offline snapshot targets Apple silicon macOS. Use the install command below: npm ci currently rejects missing lock entries for unbundled optional binaries on other platforms; this is an open dependency-bootstrap cleanup before standard CI.

```sh
npm install --offline --ignore-scripts --cache /private/tmp/storied-npm
npm run package
```

Open `.build/Storied.app`. It bundles the React assets and runs without Vite or internet. Its native vault is stored under `~/Library/Application Support/Storied`.

In Workshop, turn on Photos or Calendar to request OS permission. Photos are read from the system library (including iCloud Photos when available) and reduced to local thumbnails. Calendar reads events available to Apple Calendar, including Google calendars already synced to the device; direct Google account OAuth is still a planned step.

In Workshop, add an OpenAI API key to verify and store it in the native Keychain. Then separately enable OpenAI summaries to permit included journal evidence to be sent when summaries are generated. This uses OpenAI API billing, which may be separate from a ChatGPT subscription. OpenAI receives eligible written memories, included transcripts, local visual clues and selected day context; original media files are not uploaded.

On a day page, write text and save it, upload `.txt`/`.md` into the draft, or upload photos/audio/video (80 MB maximum each). **Record audio** keeps the original audio; **Record video** captures video with sound. Capture permissions are requested only after the respective Record action. Original media stays inside this device's journal vault and is not uploaded for OpenAI summaries. Included audio/video can be transcribed on device when available. OpenAI receives only summary evidence text and selected day context when its summary setting is enabled.

For isolated review use the executable with a disposable folder:

```sh
".build/Storied.app/Contents/MacOS/StoriedHost" --vault /private/tmp/storied-review
```

To view the browser-only interface:

```sh
npm run dev
```

The browser preview cannot save native memories and does not silently create a separate production browser journal. Native access is registered only by the packaged host. The macOS development package uses `com.prestonhancock.storied.development` and is signed ad hoc for local development.

## Checks

```sh
npm run build
npm test
```

The Swift test runner uses the installed Testing framework. Scripts select the installed 26.5 SDK when present to avoid the Command Line Tools 27 SwiftUI macro mismatch; they do not change system developer settings. Architecture and historical implementation decisions are documented in `docs/decisions/`.

## iPhone

The iOS target and shared scheme are at `apps/apple/Storied.xcodeproj`; the shared scheme is `Storied`. Xcode runs `scripts/prepare-ios.sh` before copying app resources, so each build refreshes the bundled React frontend. To refresh the assets separately before opening Xcode:

```sh
bash scripts/prepare-ios.sh
```

Open the project in Xcode, select Storied, choose a simulator or your signing team/device, and build. A successful Xcode build verifies compilation and packaging only; camera, microphone, dictation, and keyboard behavior still require a device check. The Mac build does not establish iPhone support.

## Next

Follow IMPLEMENTATION-PLAN.md. Finish bridge trust/lifecycle checks and iPhone packaging, then add managed media and original playback before enabling Photos, Calendar, weather or models. Export/import and a recovery bin must precede real-data cutover.
