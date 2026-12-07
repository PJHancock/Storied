# Storied

Storied is a memory-focused journal that automatically collects your notes, photos, recordings, and contextual event data into a single timeline. Using LLM-powered summaries, it transforms everyday moments into organized, meaningful journal entries with minimal effort.

## Features

- **Automatic summaries:** Storied creates daily and weekly summaries from saved memories and refreshes them as the source material changes. Summaries use a first-person voice and avoid adding unsupported details or emotions.
- **Semantic search:** Search finds exact phrases and related ideas, with match percentages and the matching passage. Text is embedded in sentence-sized chunks; calendar events contribute their titles, while added event context is indexed separately.
- **Multimodal memories:** Add text, photos, audio, or video. Speech transcripts, visual descriptions, and recognized text from images and sampled video frames can inform summaries and search; Storied embeds that extracted text rather than raw media in a shared vector space.
- **On-device and optional AI:** Apple models can handle embeddings, transcription, and visual analysis on supported devices. OpenAI can be enabled for selected summaries, search, and image-understanding features.
- **Memory prompts and titles:** Varied prompts help you recall the people, details, and circumstances around a moment. Memories receive editable titles, and context you add becomes its own original memory.
- **Book-like journal:** Browse weekly spreads and day pages with scrapbook-inspired paper, color themes, photos, calendar events, and selected-city weather.
- **Recently Deleted:** Restore deleted memories for up to seven days.

<table>
  <tr>
    <td><img src="./assets/screenshots/weekly-journal.png" width="320" alt="Storied weekly journal page with day selector and weekly summary"></td>
    <td><img src="./assets/screenshots/semantic-search.png" width="320" alt="Storied search page showing semantic matches and match percentages"></td>
  </tr>
</table>

## Privacy and tools

Journal data and attached media are stored in the local device vault. When OpenAI features are enabled, selected queries, text, descriptions, or images may be sent to OpenAI; original audio and video files are not uploaded for summaries. API use may incur charges.

Storied uses React and TypeScript in a SwiftUI/WKWebView host, with SQLite storage and Apple frameworks for NaturalLanguage, Speech, Vision, AVFoundation, Photos, and Calendar. Optional AI providers are Apple Intelligence and OpenAI; weather comes from Open-Meteo.

## Run on Mac

Requires Node.js and a compatible Swift toolchain. From the repository root:

```sh
npm install --offline --ignore-scripts --cache /private/tmp/storied-npm
npm run package
```

Open `.build/Storied.app`. The local journal is stored under `~/Library/Application Support/Storied`.

## Run on iPhone or iPad

Open `apps/apple/Storied.xcodeproj` in Xcode, select the **Storied** scheme, choose a simulator or signed device, and build. Xcode refreshes the bundled interface as part of the build.

For a browser preview, run `npm run dev`; it does not provide native storage or device integrations.
