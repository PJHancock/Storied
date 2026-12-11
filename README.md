# Storied

Storied is a personal, scrapbook-style journal that brings notes, photos, recordings, and optional event context into a dated memory timeline. AI-assisted summaries and search make those memories easier to revisit.

## What it does

- Creates daily, weekly, and monthly summaries from original memories.
- Transcribes audio and video and extracts descriptions and recognized text from supported media so that memories can be summarized and searched.
- Searches by exact words and related meaning using sentence embeddings.
- Adds Apple Calendar context, Apple Photos, and selected-city weather when the user enables those integrations.
- Offers memory prompts, editable titles, color palettes, backup and restore, and a seven-day Recently Deleted area.

Apple's on-device models are used where available. OpenAI features are optional and can be configured for selected summaries, search, prompts, and image understanding.
<table>
  <tr>
    <td><img src="assets/weekly-journal.png" width="230" alt="Storied weekly journal with day selector and weekly summary"><br><sub>Weekly journal</sub></td>
    <td><img src="assets/day.png" width="230" alt="Storied day page showing original memories and day summary"><br><sub>Day page</sub></td>
  </tr>
  <tr>
    <td><img src="assets/calendar.png" width="230" alt="Storied calendar with monthly memory markers"><br><sub>Calendar</sub></td>
    <td><img src="assets/semantic-search.png" width="230" alt="Storied search results with semantic matches"><br><sub>Search</sub></td>
  </tr>
</table>

## Architecture

The web interface is shared by the Mac and iPhone apps. It runs in a `WKWebView`; the native bridge sends typed requests to Swift services, which handle journal storage and Apple integrations.

![UML architecture diagram for Storied](assets/UML-Architecture.png)

Apple frameworks provide access to features such as Photos, Calendar, Speech, Vision, and AVFoundation, subject to device support and user permission. Weather data comes from Open-Meteo. Journal records and attached media are stored locally. When an OpenAI-backed feature is enabled, the relevant query, text, description, or image may be sent to OpenAI; original audio and video files are not uploaded for summary generation. API use may incur charges.

## Repository layout

| Path | Purpose |
| --- | --- |
| `apps/web/src/` | Shared React interface, organized by feature: calendar, memories, search, settings, summaries, and weekly journal. |
| `apps/apple/` | SwiftUI host, Xcode project, app assets, and iOS build configuration. |
| `packages/JournalServices/` | Swift services for SQLite storage, summaries, search, media analysis, backup, and native integrations. |
| `packages/contracts/` | TypeScript definitions for messages exchanged over the native bridge. |
| `assets/` | App screenshots and the UML architecture diagram. |
| `scripts/` | Web build, Mac packaging, iOS asset preparation, diagnostics, and native test commands. |
| `vendor/npm/` | Vendored npm archives used by the offline install. |

`package.json` and `package-lock.json` define and lock the JavaScript dependencies. `node_modules/`, `.build/`, `apps/web/dist/`, and `apps/apple/WebAssets/` are generated locally and ignored by Git; build commands recreate the required outputs.

## Build and run on Mac

Requires macOS, Node.js, and Xcode command-line tools with a compatible Swift toolchain. From this directory:

```sh
npm install --offline --ignore-scripts --cache /private/tmp/storied-npm
npm run package
open .build/Storied.app
```

The journal database is stored under `~/Library/Application Support/Storied`.

For a browser preview without native storage or Apple integrations:

```sh
npm run dev
```

## Build for iPhone or iPad

Install the JavaScript dependencies with the offline command above, then open `apps/apple/Storied.xcodeproj` in Xcode. Select the **Storied** scheme and a simulator or signed device, then build. The Xcode build phase runs `scripts/prepare-ios.sh` to rebuild and copy the web assets.

## Development commands

```sh
npm run build       # Type-check and build the shared web interface
npm run test:web    # Run web-side unit tests
npm test            # Run JournalServices Swift tests
```
