# Plain-language surprise prompts (2026-12-03)

Changed Surprise Me topics to everyday activities and events—where someone went, who they saw, what they ate, conversations, errands, work or school, and how the day went. Tightened both on-device and OpenAI prompt instructions to ask one short, direct, conversational question and avoid poetic, abstract, or flowery phrasing. Theme-based prompts follow the same plain style.

Evaluation: `swift build --package-path packages/JournalServices` and an iOS Simulator Debug `xcodebuild` passed. Xcode also rebuilt and bundled the web assets. No tests or live model request were run.

# Add Context button copy (2026-12-03)

Changed the Photos and Calendar Add Context actions to read “Share more.” Their existing source-specific context flow is unchanged.

Evaluation: `bash scripts/prepare-ios.sh` and `git diff --check` passed.

# Joined home week navigation (2026-12-03)

Reworked the weekly home header to place a connected Previous / Today / Next control on the same line as “This Week,” with the week date range directly below. Kept the next-week control disabled while viewing the current week and preserved Today navigation. Updated the narrow-screen layout to keep the title and control on one row.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. No simulator visual review was performed.

# Simplified Add Context dialog (2026-12-03)

Changed the Add Context dialog title to “Add to your memory,” removed the long source explanation, and reduced the prompt action to one “Generate Prompt Ideas” button. Kept the generated suggestion above a single “Your answer” field. Added explicit native dictation controls with live transcription, stop, cancel, and answer insertion at the cursor. Retained a short AI-provider disclosure and Save/Cancel actions.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. No tests, simulator visual review, microphone permission request, or live dictation was performed.

# Compact Add Memory prompt control (2026-12-03)

Replaced the Add Memory writing inspiration/template panel with one collapsed “Give me a prompt” control. Expanding it offers “Surprise me” for a random prompt or “Choose a theme” with a short topic field. Generated results show the theme and prompt; only the explicit “Insert prompt” action appends the prompt to the unsaved memory draft.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. No tests or simulator visual review were performed.

# Simplified Your Memories photo groups (2026-12-03)

Kept the photo-group date at the upper left and Add context at the upper right. The Your Memories feed now presents image/video previews without generated photo descriptions, generated count titles, or photo-location labels. Photo location labels remain available to summary context through the separate source path.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. No tests or personal-library/UI review were performed.

# Photo location context (2026-12-03)

Confirmed connected Apple Photos previews previously used capture dates and visual clues but did not use `PHAsset.location`. Added a separate opt-in in Workshop. When enabled, the native Photos adapter reads only location already embedded in connected photo assets, asks Apple reverse geocoding for a broad locality/region label, and stores/returns only that label (not coordinates). The UI disclosure explains that Apple receives photo coordinates for geocoding. No live device location permission or tracking is requested. Place labels are available to day/week summaries and connected-photo interview context, subject to existing AI-summary consent. The setting defaults off and is disabled until Photos is connected. Uploaded-photo EXIF metadata is not read by this change.

Evaluation: `npm run build`, `swift build` in `apps/apple`, and an iOS Simulator Debug `xcodebuild` succeeded. The first sandboxed Xcode attempt could not access Xcode's SwiftPM cache; the build succeeded after allowing Xcode access to its cache and simulator services. No tests were run, and no personal Photos library or live UI was used for review.

# iPhone glass controls across journal surfaces (2026-12-03)

Confirmed the native iPhone bottom navigation already used SwiftUI Liquid Glass; most WKWebView controls were still opaque. Added a selected-item highlight to the native glass bar and a coordinated translucent, blurred glass treatment for week navigation and sync, calendar controls, day navigation, settings actions/info buttons, and transient drawers. Kept reading cards and journal text surfaces opaque for legibility; primary save actions retain a solid forest fill. Older iOS keeps its native material fallback and the web controls use the same restrained frosted styling.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, `git diff --check`, and an iOS 27.2 simulator Debug build passed. Installed and launched on the empty “Storied Synthetic Review” iPhone 18 Pro simulator and visually inspected the loaded weekly page screenshot; the glass navigation and week controls rendered. Calendar, day, and settings screens were not visually inspected. No personal journal or library access was used.

# Workshop info controls and compact location (2026-12-03)

Standardized Workshop features as compact cards with concise actions and a pressable info control that expands details on demand. Added info disclosures for Photos, Calendar, Weather, OpenAI, summary style, backup/restore, and cross-device sync. Reduced the weather location input to a fixed 155 px width with a mobile-safe maximum; summary preferences now open only when requested. Kept backup actions available in the Mac app.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. Xcode web assets were refreshed. No simulator or device visual review was performed.

# Compact settings rows and info disclosures (2026-12-03)

Standardized Workshop features as compact cards with concise actions and a pressable info control that expands details on demand. Added info disclosures for Photos, Calendar, Weather, OpenAI, summary style, backup/restore, and cross-device sync. Reduced the weather location input to a fixed compact width with a mobile-safe maximum; summary preferences now open only when requested. Kept backup actions available in the Mac app.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. Xcode web assets were refreshed. No simulator or device visual review was performed.

# Workshop settings cleanup (2026-12-03)

Simplified Workshop connections to one Connect/Disconnect button each for Photos and Calendar, plus a city field and Set location action without explanatory success copy. Removed the settings-only week sync button and integration details, removed OpenAI summary/visual toggles and their explanations while retaining API-key setup, and removed the People & Events editing interface and Writing & Memory Help panel. Kept the concise summary-style preference editor, backup controls, and cross-device sync availability.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. Xcode web assets were refreshed. No visual simulator/device review was performed. Existing saved People & Events context was not deleted.

# Weekly header cleanup (2026-12-03)

Removed the duplicate Search and Workshop controls from the weekly home header; they remain in the persistent bottom navigation. Reworked the header as a two-column layout with the week range on the left and week navigation on the upper right. The date text can wrap in its own column, so the Today control keeps a stable position regardless of the date-range label length.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. The Xcode-bundled web assets were refreshed. No simulator or physical-device visual review was performed.

# Storied identity and local Mac review (2026-12-02)

Confirmed the iOS Debug and Release targets use `com.prestonhancock.storied`. Renamed the active OpenAI Keychain service and preference keys to Storied; the native service can migrate the existing key and enabled settings without exposing the key to React. Changed the default Mac vault path to `~/Library/Application Support/Storied`. Existing data in the old `MemoryCatcher3` folder is left untouched and is not automatically migrated.

Evaluation: `npm run package` passed, including the React production build, Swift build, ad hoc Mac package signing, and signature verification. Opened a separate local review copy with bundle ID `com.prestonhancock.storied.review` and an empty disposable vault. The day page showed the People & events panel removed and the shortened Add to this day composer. A first launch attempt briefly opened the ordinary development app against its existing vault; it was closed without edits or permission changes. Subsequent UI review used the isolated vault and did not enable Photos or Calendar. The local review copy is `.build/Storied Review.app`.

# Week controls and summary placed around the book frame (2026-12-02)

Moved week navigation to a centered control immediately above the book. The week title now sits in the left page header; Sync week and Edit spread sit in the right page header. The center gutter spans from those headers through the full day spread, and the weekly summary now follows below the book frame. Kept the same placement responsive on phone and Mac widths.

Evaluation: `npm run package` and `bash scripts/prepare-ios.sh` passed. The iPhone 17 simulator build passed with Xcode using four compile jobs after freeing disk space by removing regenerable Xcode module cache and an old failed temporary build folder. Mac signature verification, CSS/JS equality checks across web, Mac and simulator bundles, and `git diff --check` passed. The simulator was not launched and a physical iPhone was not installed or reviewed.

# Book spread bundled for Mac and iPhone (2026-12-02)

Kept the two-page book and center spine at MacBook and phone widths. Rebuilt the signed Mac app at `.build/Storied.app`, refreshed the Xcode project’s `apps/apple/WebAssets`, and built the iOS simulator target using the existing Xcode DerivedData folder. The Mac app, Xcode source assets, and simulator app contain matching generated CSS/JS, so restarting the packaged Mac app or rebuilding from the Storied Xcode scheme uses the book layout.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, and `xcodebuild -project apps/apple/Storied.xcodeproj -scheme Storied -sdk iphonesimulator -derivedDataPath /Users/prestonhancock/Library/Developer/Xcode/DerivedData/Storied-ckabewpnbdnqgicxkdaojpbwzgpz CODE_SIGNING_ALLOWED=NO build` passed; Mac app signature verification, CSS/JS bundle comparisons, and `git diff --check` passed. No simulator/app launch or physical iPhone install was performed. Device signing is still required to install on the phone.

# Compact weekly book spread (2026-12-02)

Removed the weekly memory-count/year footer and device-save notes. Moved “Sync week” into the week header beside navigation, kept the “THIS WEEK” label only for the current week, and retained summary progress only while work is active. The week now stays as a two-page spread at phone widths, with a continuous shaded center spine and compact day cards/padding for narrow pages.

Evaluation: `npm run build` passed (TypeScript check, production Vite build, and generated HTML finalization); `git diff --check` passed. Search confirmed the removed count and device-save phrases are absent from the web source. No device/browser screenshot review was performed, so visual fit on an actual phone remains unverified.

# Preserve the installed iOS app identity (2026-12-02)

The display rename had changed the iOS bundle ID from the existing `com.prestonhancock.memorycatcher3` to `com.prestonhancock.storied`. That would make the updated target a separate app with separate iOS app-container data and Photos authorization. Restored the prior iOS bundle ID in Debug and Release while keeping the app's displayed name and product name Storied, so a signed install updates the existing app identity.

Evaluation: Xcode project and Info plist lint passed. The iPhone device-SDK target was rebuilt and its Info plist confirms `CFBundleDisplayName=Storied` with the restored `com.prestonhancock.memorycatcher3` identifier. Signing/install still requires a valid development identity and reachable iPhone.

# iPhone Photos fix built, but not installed (2026-12-02)

The iPhone device-SDK target compiled with the cache-change detection and limited-Photos picker code before the bundle-ID correction above. That build used `CODE_SIGNING_ALLOWED=NO`, so it is not installable on a physical iPhone. `security find-identity` found no valid signing identities, and `devicectl list devices` timed out initializing CoreDeviceService; no app was installed or opened.

Evaluation: `xcodebuild ... -sdk iphoneos -destination 'generic/platform=iOS' -arch arm64 CODE_SIGNING_ALLOWED=NO build` passed. The previous `npm run test:web` (29 tests), `npm test` (44 tests), and `npm run package` passed. No personal Photos library was queried, no Photos permission was changed, and no physical-device install or sync was attempted. To verify the actual photo, the current target must be signed and installed on the iPhone; the final image visibility still depends on Photos access including that asset.

# Refresh recently added Photos assets (2026-12-02)

New Photos assets could remain absent because connected-day cache reuse and automatic refresh only checked a 24-hour timestamp. Added a five-minute, per-visible-week inventory check comparing each cached day’s accessible Photos count and newest asset ID; a mismatch enters the existing sequential sync path. Cached previews must now include the current newest asset before the day view reuses them. Incomplete preview batches become eligible for retry after 15 minutes. When iOS Photos access is limited, Workshop now offers an explicit system picker to add selected items, then starts a week sync; it does not broaden access without user selection.

Evaluation: `npm run build`, `npm run test:web` (29 tests), `npm test` (44 native tests), and `npm run package` passed. The shared native cache logic compiled for macOS; the iPhone simulator build for the latest picker change could not complete because Xcode exhausted available temporary disk while generating SDK modules. Its temporary build folders were removed. No personal Photos/Calendar library was queried and no device UI test was performed. A limited Photos selection will still only expose assets the user explicitly includes; images not available in that device's authorized Photos library cannot sync.

# Storied product name applied across app surfaces (2026-12-02)

Updated the browser title, native iOS and macOS display names, Mac package filename, native error and backup prompts, and backup folder labels to use Storied. Kept existing bundle IDs, host symbols, storage paths, and legacy backup format identifiers stable so this display rename does not change app identity or data compatibility.

Evaluation: `npm run build` passed, including TypeScript checking, the production Vite build, and generated HTML finalization. `plutil -lint` passed for the iOS Info plist and Xcode project. Full Xcode and iPhone builds remain unavailable per the toolchain evidence below; no device UI review was performed.

# Photos and Calendar day-load timeout investigation (2026-12-02)

The week-context effect launched `resources.day` for all seven days concurrently, while the selected-day effect could request the same day again. Each uncached native read could perform PhotoKit thumbnail work and synchronous Vision analysis. The web bridge timeout only rejected the waiting UI promise; it did not cancel that native work, so retries could add load. The week now queues connected-day reads one at a time, identical pending day reads share one bridge request, and automatic day display skips Vision analysis. Explicit week sync continues to run preview analysis. Updated Workshop copy to describe the one-preview automatic load.

Evaluation: `npm run build` and `npm run package` passed; the latter rebuilt and signature-verified the Mac app. No tests, personal Photos/Calendar access, or device UI review were performed. Full Xcode/device evidence remains as recorded above.

# Rename active app identity to Storied (2026-12-02)

Renamed the iOS Xcode project and shared scheme to `Storied`, renamed the Xcode target, Swift package/executable and host source folder, and aligned both Apple bundle products and the iOS bundle ID with Storied. Updated the app entry-point symbol, development bundle keys, build scripts, README, implementation plan and workspace instructions. The installed app name and icons already said Storied and remain so. Existing on-disk vault path, Keychain service/preferences, browser weather key, and backup format/receipt identifiers remain stable so the rename does not strand saved journal data, credentials, or old backups. Historical reports retain the names that appeared in their original build evidence.

Evaluation: `bash scripts/prepare-ios.sh` passed. `xcodebuild -project apps/apple/Storied.xcodeproj -scheme Storied -sdk iphonesimulator -configuration Debug -derivedDataPath /private/tmp/storied-ios-build CODE_SIGNING_ALLOWED=NO build` passed for the iOS simulator. `npm run package` passed and produced/verifed `.build/Storied.app`. Xcode project/plist and scheme XML lint and Swift syntax parsing passed. The simulator app was compiled but not launched; physical-device signing/install and UI behavior remain unverified. No journal content or credentials were opened or changed. Legacy on-disk and Keychain identifiers remain for data continuity; old report/log text is historical evidence.

# iOS bundle ID configured; signing account unavailable (2026-12-02)

Replaced the iOS target's generic `org.example.MemoryCatcher3` bundle ID in Debug and Release with `com.prestonhancock.memorycatcher3`. Automatic signing remains enabled. The actual Personal Team cannot be selected or registered from this workspace because full Xcode is not installed/selected and no Xcode account session is available here. Xcode must confirm that the ID is available and create its development provisioning profile after the user adds their Apple Account and connects a device. The ID may need to change if Apple reports it is already registered.

Evaluation: Xcode project plist lint passed and `rg` confirms both iOS configurations use the same ID. `xcodebuild` cannot run because `/Applications/Xcode.app` is absent and the selected developer directory is Command Line Tools. No account credentials were requested or changed. Phone installation is not yet configured or verified.

# iPhone shell safe-area and keyboard foundation (2026-12-02)

Started the phone MVP on the existing iOS SwiftUI/WKWebView shell. The bundled page now opts into iPhone safe-area insets, and the native web view lets the keyboard dismiss interactively while keeping vertical scrolling available. Missing bundled assets now point iOS developers to the iOS preparation script and Xcode scheme. The first usable phone slice remains text journal CRUD and durable drafts through the existing native SQLite bridge; this change does not claim that slice has passed device acceptance.

Evaluation: `bash scripts/prepare-ios.sh` passed, including TypeScript checking, the Vite production build and copying production assets into `apps/apple/WebAssets`. `plutil -lint` passed for the iOS Info plist and Xcode project; `git diff --check` passed. An iOS simulator build was attempted but could not start: `xcodebuild` reports that the active developer directory is Command Line Tools and requires full Xcode. `simctl` and the iPhone SDK are unavailable, so iOS compilation, signing, install, phone layout, keyboard behavior, and journal restart behavior remain unverified. No tests, permissions, personal data, or device resources were used. No project phase is complete.

# Web feature-boundary cleanup (2026-12-02)

Moved original-memory actions, search media previews, and weekly card-style presentation rules from the root web module into `apps/web/src/features/`. The application keeps orchestration and native bridge calls; the extracted leaf modules keep their UI or pure presentation behavior. Removed four unreachable summary-edit handlers, their stale state, and unused React imports discovered with TypeScript's unused-local check; enabled `noUnusedLocals` in the normal compile. Added an architecture review describing existing trust boundaries, cleanup decisions and the next cohesive extraction targets. No confidently disposable source or evidence file was removed; package manifests, offline npm archives, reports, and the synthetic review asset remain intentionally available.

Evaluation: `npm run build` passed (TypeScript check, Vite production build and asset finalization). No automated tests or native packaging were run. No synthetic vault, personal journal, Photos/Calendar permission or live provider was used. This is a structural frontend slice only; the page-flow and native store extractions remain follow-up work. No phase completion is claimed. See [Architecture review and modularization](../docs/decisions/0013-architecture-modularity.md).

## Move original memories between days (2026-11-19)

Text memories and user-uploaded photo, audio, and video attachments can now be moved from their day page with a destination date picker. Text uses the existing revision-checked entry update; media uses a new validated native `media.move` bridge method that updates its SQLite day index and metadata while retaining the same ID and managed original file. A moved memory opens on its destination day. Moves invalidate day summary overrides for both dates, and a moved selected uploaded photo carries its headline selection when the destination has no existing choice. Automatically connected Photos-library items remain external context and are not moved by this control.

Evaluation: `npm run package` passed, including the TypeScript/Vite build, Swift build, and signed Mac app package. SwiftPM emitted its existing read-only user-cache and deprecation warnings. No tests or synthetic-vault UI review were run; interaction, moved-media playback, and summary refresh across both days remain visually/runtime unverified. No personal journal or library permission was used.

## Image headline and weekly layout breathing room (2026-11-19)

The weekly spread can now promote one suitable photo day into an image-led card. It selects the day with the most displayed images, breaking ties in favor of shorter source text and summary detail; manually edited titles/details or custom photo placement/size keep their current text-first layout. The hero image fills the card frame without cropping, and its date remains overlaid and readable. The hero card omits its generated weekly headline/subheading, and other multi-image cards can omit their generated subheading. Day pages retain the complete generated or saved text, and page-edit mode keeps text visible. Content-aware balancing assigns the hero card extra height and rebalances the week across the two pages.

Evaluation: `npm run build`, `npm run package`, all 29 web tests, and all 44 native tests passed. Synthetic tests cover photo-headline choice, preservation of custom text/layout, photo-count and content tie-breaking, and extra height in page balancing. No personal journal or Photos permission was used. The packaged app was not opened for a synthetic visual review; image fit, weather label overlap, and text readability with real photos remain unverified. No phase completion is claimed.

## Photo-forward weekly scrapbook spread (2026-11-19)

Weekly day cards now display a larger lead image and a compact strip of extra unique photo/video previews from the same date. Extra images are included only when another past day has no visible photo, and the spread never shows the same asset identifier twice. PhotoKit video items and uploaded video previews receive a Video label. Existing selected headline photos remain first. The spread uses already-cached Photos previews and saved upload previews; it does not broaden the scan on page entry. Synced Photos previews can now contribute additional images, up to four visuals on one day card and seven total across the week. Content-aware page balancing accounts for the extra image strip, while the existing page editor and date navigation remain available. Photo frame sizes were increased for desktop and mobile layouts.

Evaluation: `npm run build` and `npm run package` passed; all 44 native tests and 26 web tests passed. Synthetic web coverage checks scarcity-based extras, no duplication, one-per-day behavior when every day has photos, headline-photo priority, video type/date retention, and future-day handling. No personal journal or Photos permission was accessed. The packaged app was not opened for live visual inspection, so the final fit with real previews and long card text still needs a desktop UI review. SwiftPM reported its existing read-only cache/deprecation warnings. No phase completion is claimed.

## Desktop journal backup and separate-copy restore (2026-11-19)

Added Workshop controls to create a verified directory backup, restore that backup into a new separate journal folder, and open a validated restored folder in a separate app instance. Backups use a consistent SQLite online snapshot and include saved memories, drafts, page edits, summary/cache data, and managed original uploads/previews. Each database/media file is recorded with size and SHA-256 and verified on restore. Restore checks SQLite integrity, validates attachment records, disables Photos and Calendar connections in the copy, and leaves the open journal untouched. Restore has to be explicitly opened; it does not silently replace the current journal. The bridge exposes no filesystem paths to web content and is unavailable in browser/iOS builds.

The settings explain that backups are unencrypted folders, can contain cached Photos and Calendar details, omit Keychain API keys and the browser-stored default weather city, and require Photos/Calendar to be reconnected after restore. Native storage remains authoritative; browser React only starts the native file-picker operations. A standalone WAL-mode SQLite snapshot is opened in immutable read-only mode for integrity checks so validation does not depend on sidecar files.

Evaluation: all 44 native tests and 22 web tests passed; `npm run build` and `npm run package` passed and rebuilt the signed Mac app. Synthetic-vault tests cover WAL-backed drafts, entries, page edits and media bytes across restore, disabled copied Photos connection, source-vault preservation, tampered/missing media cleanup, invalid manifest paths and nested destinations. No personal journal, Photos/Calendar permission, or external data was used. The desktop picker flow and visual interaction were not exercised in a live UI; opening the restored app instance remains an unverified runtime integration. No phase completion is claimed.

## Integrated individual-day edit control (2026-11-19)

The individual-day page's Edit page action now sits in the day header beside previous/next navigation, matching the weekly page's integrated edit trigger. Its editing controls open in a header-anchored panel, and the former separate toolbar row is removed. The trigger remains stationary while editing; Save & close uses the existing revision-checked save, and Cancel still discards draft edits.

Evaluation: `npm run build` passed, including the TypeScript check and production Vite build. No tests or synthetic-vault visual review were run; rendered panel placement and keyboard interaction remain visually unverified. No personal journal data or library access was used.

## Week-to-week day-card variety and tilt (2026-11-19)

Automatic day cards now rotate through the eight available paper/color treatments using a deterministic week offset, so each week gets a different mix while all seven dates use distinct styles. Cards also receive seven rotating tilt angles with both positive and negative lean. Saved per-day card-style choices remain in effect; photo placement, ordering and content are unchanged. Reduced-motion settings continue to remove transforms.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signed. SwiftPM emitted existing read-only user-cache warnings. No tests or synthetic-vault visual review were run; actual treatment balance and overlapping photos remain visually unverified.

## Save when closing weekly edit tools (2026-11-19)

The weekly spread’s edit-tools toggle now saves the current page draft and exits page editing when activated from the open tools panel; its label communicates “Save & close.” The explicit Cancel button still discards unsaved edits. This uses the existing native revision-checked page-text save path.

Evaluation: `npm run build` and `npm run package` passed. No tests or UI review were performed; no personal journal data was accessed.

## Automatic day-card spacing and equal spread height (2026-11-19)

On desktop, the two scrapbook pages now stretch to one shared height, with a viewport-based minimum. Each page's day grid fills the space left by its heading, weekly recap and footer; its rows divide that space automatically. The phone layout keeps its existing vertical scrolling. The production type check also exposed and fixed an extra JSX brace in the page-editor toolbar conditional.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signed. SwiftPM emitted existing read-only user-cache warnings. No tests or synthetic-vault UI review were performed; actual spacing with long text, photos, editing controls and narrow viewports remains visually unverified.

## Summary source links (2026-11-19)

Completed daily and weekly generated summaries now offer View summary sources with the referenced original writing, recognized speech, user media clues, connected-photo clues/count, calendar plans, selected-city weather, linked context and summary guidance as applicable. Source links navigate to and focus the relevant saved memory, recording, calendar item, photo or appropriate section; ambiguous photo descriptions open the Photos section rather than guessing. Source list copy distinguishes uncertain photo clues and calendar plans. User-edited summaries/headings do not claim generated-source attribution.

The trusted native bridge resolves only IDs cited by the selected completed summary job, checks that its native evidence snapshot remains current, and rejects unknown jobs/scopes. Excluded/deleted original entries and media are absent from the native evidence; host filtering hides photo/calendar sources after permission loss, excludes hidden matching photos and hidden weather, and reports unavailable references. Matching cached PhotoKit clues link to an individual asset only when one visible matching photo is identifiable. No new permission is requested and nothing is sent to a provider to view sources.

Evaluation: npm run package rebuilt/signed the desktop app; all 41 native and 22 web tests passed. Synthetic native coverage exercises daily/weekly source scoping, invalid jobs/scopes, running-job rejection, excluded memories, deletion and stale-summary rejection. Host permission filtering, photo matching, browser navigation/focus, keyboard interaction, live Photos/Calendar, and visual rendering remain unverified; the browser access host was unavailable in the preceding review. No personal journal, live model or personal library was used. iPhone/device gates remain open; no phase completion is claimed.

## Preview and reset scrapbook layouts (2026-11-19)

The page editor now has Preview layout / Continue editing, an unsaved-changes indicator, and separate Reset day layout and Reset week layout controls. Preview hides editing outlines and selection controls, keeps the draft, and applies the same content-aware spread balancing used after saving. Reset day removes only that day's card style and photo placement/size; Reset week removes those layout overrides for all seven days plus the custom day order. Both operate only on the unsaved draft and offer Undo reset; Save page commits through the existing native revision check and Cancel reloads saved edits. Text edits, original memories and headline-photo selection are retained.

Evaluation: npm run package rebuilt/signed the desktop app; all 22 web tests passed, including synthetic checks that reset preserves text and unrelated days, restores day order only at week scope, and supports undo and order-independent dirty detection. No personal data or interactive visual/keyboard UI review was used; the browser access host was unavailable in the preceding review. Actual rendered preview, long text and narrow viewport behavior remain unverified. Device gates remain open.

## Content-aware weekly spread balance (2026-11-19)

The weekly spread now estimates the rendered weight of each day's headline, subheading, written content, selected photo size and placement, and the weekly recap. It compares 3/4/5-day left-page splits against the two-column card layout, including full-width cards, while retaining the saved day order, card styles and photo choices. Empty weeks keep the existing four-day split. The current split stays stable while resources reload and while the user is editing; balance is recalculated after the updated content or saved page edits settle. This is a deterministic estimate, not a measurement of actual rendered heights.

Evaluation: npm run package rebuilt/signed the desktop app; all 19 web tests passed, including synthetic heavy-left/heavy-right balance, empty/default behavior, input order preservation and deterministic output. No personal journal/library or live UI review was used. Actual fit with varied screen sizes, fonts, zoom, extreme text and photos remains unverified; the browser access host was unavailable in the preceding review. No phase completion is claimed.

## Per-day photo placement and size (2026-11-19)

The week page editor now exposes independently selectable photo placement (automatic, above, beside, overlap) and size (automatic, small, medium, large) for the selected day, with immediate preview. Choices save/cancel with the revision-checked per-week page record and survive reopening; Automatic removes just the corresponding override. Native validation accepts only allowed choices for dates in that week. The existing headline-photo selector chooses which photo to show; these settings control its presentation only and do not change source media, card style, photo selection or AI evidence. Whole-image fitting is retained. No visual UI or personal-library review was performed, and side-by-side/overlap placement on narrow widths and accessibility remain unverified.

Evaluation: npm run package rebuilt/signed the Mac app. All 40 native tests and 16 web tests passed. Synthetic storage coverage verifies persistence/restart, independent reset, invalid choices, out-of-week dates and revision conflicts. Browser access was unavailable in the preceding UI review; iPhone/device gates remain open.

## Per-day card style choice (2026-11-19)

The week page editor now offers eight card styles for the selected day, with immediate preview and an Automatic option that removes that day's override and restores the existing weekday-based treatment. Explicit styles also expand compact empty days so the choice remains visible. Style choices are stored in the existing native, revision-checked per-week page-edit record and save/cancel together with text and ordering. Native validation restricts styles to the supported names and dates to the selected week. Existing source memories, photo placement and summary evidence are unchanged; content-aware style suggestions are not yet implemented.

Evaluation: npm run package rebuilt/signed the Mac app; all 39 native tests and 16 web tests passed. A synthetic native test covers persistence across restart, reset of one style without affecting other edits, invalid styles/out-of-week dates, and conflicting revisions. No personal library or journal was used. Visual and keyboard interaction remain unverified because the browser access host was unavailable in the preceding review; iPhone/device gates remain open.

## Scrapbook layout and page-editor corrections (2026-11-19)

Day cards now use a separate Select day button in page editing mode, with editable text outside an interactive card button. Edit-mode subheadings expand instead of truncating text. Normal navigation remains a full clickable day button and its accessible label includes a custom headline. Photo format selection uses measured thumbnail proportions with a safe fallback and deterministic variation; all frames use contain so the whole image is visible. Long-text card sizing accounts for all written entries for the day. The existing colorful paper palette and order are retained.

Evaluation: npm run package rebuilt/signed the desktop app and all 16 web tests passed, including synthetic portrait, landscape and square format checks. An isolated browser-preview review was attempted, but the browser access host was unavailable. Keyboard, screen-reader and rendered photo/layout behavior remain unverified; no personal data or library permissions were used.

## Colorful scrapbook cards (2026-11-19)

Restored distinct colorful paper fills across weekday styles, including sage, clay, butter, blue and lavender. Compact day tabs use the same palette; existing shapes and forced-colors support remain. npm run package passed and rebuilt/signed the desktop app. No visual review or personal journal access was performed.

## Scrapbook day-card variety (2026-11-19)

Added seven weekday-stable paper treatments inspired by index cards, lined notes, tickets, postcards and tags. They share existing typography, colors, focus and responsive sizing; compact empty days remain small tabs and selected/photo controls continue to work. A synthetic Superdesign draft was created for visual direction; the shipped app uses local CSS and existing photo treatments. No private journal or Photos assets were used for design.

Evaluation: npm run package rebuilt/signed the Mac app; all 15 web tests passed. No interactive visual review or personal-library access was performed, so visual fit with long text, photos, page editing, and narrow widths remains unverified.

## Rearrange days from the weekly page editor (2026-11-19)

The existing Edit page toolbar now supports selecting a day card and moving it earlier or later in the week. The full seven-day order is saved atomically with that week’s page-text edits, restored when the week is reopened, and discarded by Cancel. The responsive 3–5 day split and photo-format assignment follow the saved order. Native storage validates that a submitted order is exactly a permutation of the seven dates for that week.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host compile, signed Mac app). No tests or UI walkthrough were run; interaction and persisted ordering with a synthetic vault remain unreviewed.

## Full page text editing (2026-11-19)

Added a single Edit page toolbar on week/day pages, replacing the separate edit button inside the weekly recap and the day heading editor. Edit mode makes week headings/subheadings, page notes/labels, weekly recap heading/body, day headlines/subheadings, and day section headings editable directly within the existing layout. Day headline/detail fields are shared between week cards and day pages. Save commits all edited fields atomically to native SQLite preferences with a revision check; Cancel discards the draft and reloads the saved version; Reset selected text removes that field's page override. Blank fields and paragraph breaks are supported. Native key/value and payload limits reject malformed or oversized requests. Page text overrides are presentation edits, independent of original entries, source caches, AI evidence and generated summaries; source updates therefore preserve them. Existing original-memory edit controls remain available for changes to source writing. Generated dates/counts, controls, status messages and synced calendar contents retain their original meanings.

Page navigation and automatic/manual sync are guarded while the page editor is active. Saved edits survive process restarts and concurrent-window conflicts are reported without overwriting. Browser preview shows the page but saving requires the native app.

Evaluation: npm test passed all 38 native tests, including page-text persistence, reset, revision conflict rejection, invalid fields and independence from source updates. All 15 web tests passed. npm run package passed and rebuilt/signed the desktop app. No personal journal/library, live provider, or interactive UI review was used. In-place caret behavior and narrow-width layout remain visually unverified. No phase completion is claimed.

## Varied day-card photo layouts (2026-11-19)

Week date cards now assign each available photo preview a stable visual treatment based on its day and selected source: pinned print, wide landscape crop, square crop, or framed postcard. Consecutive photo cards avoid repeating the same treatment, while retaining the original photo and existing alt text.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host compile, signed Mac bundle). No automated tests or UI walkthrough were run; crop/placement behavior across varied synthetic images and compact screens still needs visual review.

## Month and year review projections (2026-11-19)

Extended Dates & review with All days, Month, and Year views. The month/year projections show saved-day and memory totals and list the matching source days; selecting a date opens the original day page. The view is derived from the native saved-day index and does not generate or edit memories. Narrative rollups and shareable reviewed copies remain future work.

Evaluation: `npm run build` passed, including TypeScript checking and production Vite build. No tests or UI walkthrough were run. No personal journal, Photos, or Calendar data was accessed; month/year behavior with a synthetic vault remains visually unreviewed.

## Cached monthly photo synopsis (2026-11-19)

Expanded Month review with a first-person bullet list built from each day's saved summary override or local source preview, plus up to 12 representative connected or uploaded photo previews. Connected-photo dates are considered across the selected month when Photos is already enabled; this review flow does not request permission. Monthly bullets are saved in native journal preferences with a source fingerprint covering entry revisions, uploaded-media content/analysis, connected photo IDs/clues/counts and day-summary overrides. The saved bullet list is reused until that fingerprint changes; photos are loaded for display from their existing native sources. Year review remains a date/count projection.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt/signed. No tests or synthetic-vault UI walkthrough were run. No personal journal or Photos/Calendar data was accessed; image loading, monthly duration and content quality remain unreviewed. Photos remain dependent on prior explicit Photos connection and cached/iCloud availability.

## Hide and restore On this day dates (2026-11-19)

Completed the next planned On this day slice. A user can hide an anniversary card from the weekly section; the original saved day is unchanged, and the preference applies to future matching weeks. A collapsed Hidden dates list allows restoring any hidden date. The hidden-date list is persisted in native journal preferences and validated as calendar dates. Browser preview displays the section but disables persistence controls.

Evaluation: `npm run build` passed. `npm run package` passed and rebuilt/signed the Mac app, compiling the app and JournalServices dependency. A standalone `swift build --package-path packages/JournalServices` attempt failed before compilation because Swift could not write its user-level Clang module cache; the package build succeeded with the project script. No tests, UI walkthrough, or synthetic-vault review were run; no personal journal or Photos/Calendar data was accessed.

## Adaptive weekly scrapbook spread (2026-11-19)

The week spread now defaults to four days on the left page and three on the right. After week context loads, the split can move within a 3–5 day range when available image previews make another distribution more balanced; weeks without images retain the 4/3 default. Past days with no saved memories, summary detail, or available photos remain visible as compact date tabs, preserving navigation while reserving page space for content.

Evaluation: `npm run build` and `npm run package` passed; the Mac app bundle was rebuilt and signed. No tests or UI walkthrough were run. Split behavior with varied synthetic image distributions and responsive layouts remains visually unreviewed.

## Per-day weather location overrides (2026-11-19)

Added native journal-preference storage and bridge methods for a location override per day, with validation for the city name and coordinate ranges. The day Weather card now lets the user look up and set a city for that date or clear the override to use the default city. Week weather context and manual refresh resolve each day's saved override, so summaries use the matching place and existing weather cache keys distinguish cities. No GPS or source permission is involved. Updated the future-feature list; historical/forecast-basis labels remain future work.

Evaluation: `npm run build`, `swift build --package-path packages/JournalServices`, and `npm run package` passed; the Mac app was rebuilt and signed. SwiftPM reported existing read-only user-cache, deprecation, Sendable, and framework search-path warnings. No UI review or native-vault integration walkthrough was performed; no personal journal, Photos, or Calendar data was accessed. Existing per-day overrides use the current `journal_preferences` table, so no schema migration was needed.

## Apply saved summaries without preview flash (2026-11-19)

Week cards, the weekly recap, and the day heading now show a compact Loading saved summary indicator while native source validation/cache lookup is pending, instead of briefly rendering an extracted fallback heading. Missing summaries switch to Creating summary during actual generation. Previously validated saved summaries remain visible when returned with an updating job; terminal failures still permit source previews. Reduced the extra hook scheduling delay from 1500 ms to 100 ms after sources are ready. Weekly editing is disabled until a saved/fallback summary has resolved. Layout reserves space around loading copy.

Evaluation: npm run package passed and rebuilt/signed the desktop app; all 15 existing web tests passed. No personal data or live UI/provider review was performed. This removes 1.4 seconds of intentional scheduling delay; total load time still depends on source validation, PhotoKit, weather and actual generation. No measured UI latency claim is made.

## Fluid source sync and reusable summaries (2026-11-17)

Implemented a native per-selection summary coordinator with serialized model calls and preference for the most recently viewed selection. React no longer cancels jobs on navigation. Identical running evidence reuses its job; source/model fingerprints govern cache reuse rather than refresh counters or presentation-only photo IDs. The fingerprint format advances to version 9, so older results require one regeneration. Valid prior summaries are served while updating only if every cited source remains eligible; deletion/exclusion removes old display eligibility. Each validated daily result is committed immediately, survives subsequent weekly failure, and is reused after restarting. Weekly recaps still use original included evidence. Calendar plan evidence now reads actual cached event details, so edits to an existing event affect the fingerprint.

Weather results are stored in native SQLite preferences by city/date/units/version, reused for 24 hours, deduplicated while in flight, and retained on offline reads. Manual sync forces a refresh. Photo batches reuse unchanged asset versions (preview and Vision clues), retain previous previews while batches progress, and reconcile removed asset IDs at completion. All authorized previews can be synced, while summary visual evidence remains explicitly bounded to 12 previews per day; this resolves the >12-preview request validation mismatch. Opening the week preserves existing context during reload and summary generation waits for the newly requested context snapshot to settle. Stale checks run on launch/focus/visibility and each minute while visible; stale connected days use the manual sync path, which cancels running jobs across weeks and blocks new summaries until sync finishes. Background work here means while the desktop process is open, not closed-app execution. Cancelled jobs in other weeks resume from saved daily results when that week is revisited.

Evaluation: npm run test:web passed 15 tests; npm test passed 36 native tests, including duplicate running-request reuse, navigation survival, persistence through weekly failure/restart, exclusion removing old summaries, and weather persistence. npm run package rebuilt/signed the desktop app. No personal library, journal, live OpenAI call, or UI walkthrough was used. Existing SwiftPM cache and EventKit warnings remain. iPhone/device gates remain open. Initial display still waits for native source validation; job scheduling is in process, with completed results durable across restarts. This does not claim all phase acceptance gates complete.

## Pause summaries during week sync (2026-11-17)

Starting the week sync now cancels a running summary job and gates new summary starts until all photo/video, calendar and weather refresh work finishes. The progress indicator reports that summaries are paused. Once sync completes and the refreshed source snapshot is ready, normal cache validation resumes and only stale summaries regenerate.

Evaluation: desktop packaging passed. No tests or personal source access were used.

## Bound initial Photos day loading (2026-11-17)

Opening a day now requests at most one uncached Photos preview instead of up to 12 sequential previews, each of which can wait for iCloud and run local Vision analysis. A previously synced cached photo set is still returned in full; users can load all available previews with the week sync action. This bounds the slow work most likely to exceed the 120-second bridge deadline without removing automatic day context.

Evaluation: `npm run build` and `npm run package` passed. SwiftPM emitted existing read-only user-cache warnings. No live Photos/Calendar permissions or personal library data were used, so runtime load times remain unmeasured.

## Editable weekly summary (2026-11-17)

Added a compact Edit button to the weekly summary. The user can edit its heading and text, save an override specific to the displayed week in native SQLite preferences, or restore the automatic summary. Removed the direct memory link from the summary panel because all days are already on the week page.

Evaluation: `npm run build` and `npm run package` passed. SwiftPM emitted existing read-only cache, deprecation, and Sendable warnings. No synthetic-vault UI review or personal journal data was used.

## Summary footer and OpenAI completion handling (2026-11-17)

Moved week summary progress into the bottom-right footer next to Sync week, with compact spinner, elapsed time, stage/cancel controls and Retry summary after failure/cancellation. Day status remains visible above the reader. OpenAI summaries previously had a 500-token cap and parsed output text before checking response completion. Increased the allowance to 4000 tokens, reject explicitly incomplete responses before parsing, join output text parts, and distinguish truncation, refusal, invalid JSON and invalid evidence references. Grounding validation remains required. The exact reason for the reported live failure is unknown because its response was not captured; truncation is a plausible cause, not a confirmed diagnosis. Larger output allowances can permit additional billed generation.

Evaluation: npm test passed all 33 native tests, including three synthetic response parser checks for completed multipart text, truncated output and refusal. npm run package passed, rebuilding/signing the desktop app. No API key, personal data, live provider call, or visual UI review was used.

## Visible summary generation status (2026-11-17)

Added a prominent status banner to week/day views with a spinner, elapsed time, source-loading versus generation stages, native per-day/weekly recap progress, cancellation, and terminal error text. Elapsed time measures the current loading/generation phase and is not a completion estimate. Native generation retains its existing 180-second deadline; source loading happens before that deadline starts. No live provider speed measurements are available.

Evaluation: npm run package passed and rebuilt/signed the desktop app; all 15 existing web tests passed. No personal journal access or live provider/UI check was performed; tests do not exercise the new timer visually.

## Planned past-journal import and date assignment (2026-11-19)

Added a future import feature that places clearly dated journal entries on historical days, allowing already-enabled Photos and Calendar context for those days to appear alongside them. The plan includes preview, date evidence, review for ambiguous dates, duplicate handling, local/native storage, and synthetic-only evaluation. Import must not request source permissions or inspect predecessor live journals. This is planning only; no importer was implemented.

## Restore normal sizing for empty past days (2026-11-19)

Removed the compact day-tab treatment from past dates with no saved memories. They again use the regular empty-day card size, weekday paper styling, headline and invitation text. The spread-balancing estimate now accounts for those normal-sized cards so it does not lay out the week as if they were tiny tabs. Saved day order, explicit card styles, and photo settings are unchanged.

Evaluation: `npm run build` and `npm run package` passed. No tests or live UI review were performed; no personal journal data was accessed.

## Planned AI memory interviewer (2026-11-19)

Added a future optional feature to the roadmap: an AI interviewer that asks user-controlled follow-up questions about a selected photo or calendar event to help capture specific recollections. The milestone defines source grounding, user review before saving, calendar-plan versus attendance handling, privacy/provider boundaries, and synthetic-vault acceptance gates. This is a planning change only; the feature is not implemented.

## Browser viewport responsive layout (2026-11-19)

The scrapbook now follows the live browser viewport height, uses fluid page widths and outer spacing, and has wider but still bounded reading pages on desktop. The existing narrow-screen navigation/layout remains in effect, with bottom safe-area spacing for phones. Content can continue scrolling when it exceeds the window height.

Evaluation: `npm run build` passed. No tests or UI review were performed; no personal journal data was accessed.

## Hide completed generation note on weekly summary (2026-11-19)

Removed the completed weekly summary status blurb that described its generator and asked the reader to review the result. The live generation status and cancel control remain visible while a summary is running. Daily summary status behavior is unchanged.

Evaluation: `npm run build` passed. No tests or UI review were performed; no personal journal data was accessed.

## Content-based media card titles (2026-11-17)

Uploaded audio cards now use the opening words of the saved transcript as their title; photos and videos use saved visual analysis, falling back to transcript when available. Titles are shortened for readability, update automatically as saved content changes, and show the original upload filename beneath them. Before analysis or transcription exists, the upload filename remains the title. The original media files and native storage names are unchanged.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signature-replaced. SwiftPM emitted existing read-only user-cache warnings. No tests or live UI review were performed, and no personal media or journal data was accessed.

## Week sync placement (2026-11-17)

Moved Sync week into the right page footer inside the weekly book spread, aligned to the bottom right next to the year/memory count. Progress stays beneath the button and wraps within the page. Removed the detached panel below the book. npm run package passed and rebuilt/signed the Mac app. No live UI or personal journal review was performed.

## Week sync button and complete preview batches (2026-11-17)

Added a bottom-of-week sync button for the displayed week. Manual sync walks elapsed days sequentially, fetching all authorized Apple Photos image/video previews in batches of 12, refreshing Calendar and weather, and reporting loaded versus matched counts, disconnected sources, and individual failures. Native SQLite accumulates each batch; completed partial results remain available and the next manual sync retries unavailable previews. Regular metadata sync preserves previously cached previews. PhotoKit thumbnail requests have a six-second deadline, cancel late requests, ignore degraded callbacks, and resume their continuation exactly once. Weather requests bypass HTTP cache and have a 15-second timeout. Originals remain in Apple Photos; video results are poster previews, not imported playable videos. No source permission is requested implicitly.

Evaluation: npm run test:web passed (15 tests); npm run package passed, compiling TypeScript and the Swift host and rebuilding/signing the desktop app. Existing web tests do not exercise PhotoKit. No personal library or live journal was accessed. Live iCloud previews, library mutation during pagination, and device UI behavior remain unverified; this does not complete the Photos automation acceptance gates.

## Original-memory delete confirmation placement (2026-11-17)

The original text-memory Delete button now opens its confirmation directly beneath the button in the memory header. It overlays long memory content instead of appearing after it, so confirmation stays immediately available without scrolling. Keep memory closes it; permanent deletion behavior is unchanged.

Evaluation: `npm run build` and `npm run package` passed. SwiftPM emitted existing read-only cache warnings. No UI review or personal journal data was used.

## Video duration loading for visual analysis (2026-11-17)

Visual analysis now loads AVFoundation duration asynchronously instead of reading the deprecated synchronous property, and supplies the saved video MIME type when opening the vault's extensionless `.bin` file. This lets AVFoundation identify the container before sampling frames. If a malformed or unsupported video still cannot be inspected, analysis reports that visual analysis is unavailable while preserving the playable original.

Evaluation: `npm run package` passed and rebuilt/signed the Mac app. SwiftPM emitted existing read-only cache and deprecation warnings. No synthetic video fixture was available for an end-to-end analysis check; no personal media was accessed. iOS/device behavior remains unverified.

## Per-day headline photo selection (2026-11-17)

The day view now lets the user choose a connected Photos image or uploaded photo as that day's week-card headline image, and restore automatic selection. The selected photo ID is persisted in native SQLite preferences and is validated against that day’s cached Photos items or uploaded assets; deleting/hiding the selected image clears the choice. Week cards use the selected image when available, while original media remains in its existing source/storage.

Evaluation: `npm run build` and `npm run package` passed. SwiftPM printed existing read-only user-cache warnings. No UI review or personal Photos library/journal data was used; photo-choice persistence and week-card rendering were not exercised against a synthetic native vault.

## Week cards for summarized days (2026-11-17)

Week cards now use a filled colored entry style when the day has original memory content or a non-empty summary detail, including connected-photo summaries. Days with no substantive summary remain invitation cards with the dotted outline.

Evaluation: `npm run build` passed. No UI review or personal journal data was used.

## Live dictation and cursor insertion (2026-11-17)

Dictate text now uses native `SFSpeechAudioBufferRecognitionRequest` with partial results and `requiresOnDeviceRecognition`; the React draft updates as recognition arrives. The insertion range is captured from the draft textarea when dictation starts. Final/interim text replaces that range, so a caret inserts in the middle or end and a selection is replaced. Discard restores the pre-dictation draft. Permission requests remain tied to the explicit Dictate text action; audio and video recording flows are unchanged.

Evaluation: `npm run build`, the configured JournalServices build, and `npm run package` passed; the Mac app was rebuilt and signature-verified. No microphone/Speech permission prompt or live recognition was exercised, no tests were added or run, and iPhone/device behavior remains unverified.

# Collapsible OpenAI API key entry (2026-11-17)

Workshop no longer displays the password field by default. It shows “Add API key” before setup and “Replace API key” after setup; either opens the entry form with Verify and Cancel controls. Successful verification closes the form and keeps the key in Keychain. The configured summary and visual-understanding switches remain visible independently.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signature-verified. No tests or UI review were performed.

# First-person daily and weekly summaries (2026-11-17)

Apple Intelligence and OpenAI summary instructions now require a first-person journal voice, referring to the journal owner as I/me/my rather than they/he/she. Source references are recast only when they clearly refer to the journal owner; other people remain distinct, and no thoughts or actions are invented. Deterministic web previews likewise use first-person phrasing, including for connected-photo clues and count-only photo summaries. Summary cache fingerprint version 7 invalidates previously generated third-person summaries.

Evaluation: `npm run build`, all 15 web tests, and all 30 native tests passed. Tests cover first-person fallback phrasing and correction of a vague generated heading. No live Apple Intelligence/OpenAI summary generation was run, so model adherence to the first-person instruction remains unverified.

## macOS upload-file picker (2026-11-17)

The upload button already triggered the bundled HTML file input, but the macOS WKWebView host did not implement WebKit's open-panel delegate callback; macOS therefore treated file selection as cancellation. Added a trusted-main-frame-only `NSOpenPanel` handler, including multiple-selection support and filters for accepted image, audio, video, plain-text, and Markdown files. The existing native media import and text-file draft flows are unchanged.

Evaluation: `npm run package` passed and rebuilt/signed the Mac app. A disposable synthetic-vault UI smoke attempt did not reach the picker because the review instance timed out on an earlier native bridge operation and left the composer disabled, so file selection/upload was not observed end-to-end. No user file was selected or imported. iOS 17 relies on WKWebView's built-in Safari-style file selection; no iOS device/UI check was available.

# Journal context library (2026-11-17)

Added a native SQLite-backed summary-guidance field and reusable person/event context library. Workshop manages the global guidance and context records; each day can explicitly link relevant people/events from the library. Only linked records are passed to that day’s summary. Apple and OpenAI summary instructions allow them to clarify a name/reference from original memories while preserving original-source priority and avoiding claims of attendance or event occurrence from a link alone. Summary evidence fingerprints include the saved guidance and linked records, so automatic summaries refresh when these inputs change. The native database remains authoritative; SQLite migration is additive (schema 9).

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signed. SwiftPM emitted read-only user-cache warnings. A separate direct Swift build was blocked writing to the default home-directory module cache; the project package script's temporary-cache build succeeded. No tests were added or run, and no personal journal data was accessed. Migration, live model inference, and UI/device behavior remain unverified. See `docs/milestones/Journal-context-library.md`.

## Unified memory actions (2026-11-17)

Text memory cards now show right-aligned Delete, Edit and “Use for AI features” controls. Uploaded and recorded media cards show Delete and the same inclusion toggle; an Edit transcript button appears only when recognized speech exists. Transcript edits use a native revision-checked method, remove stale search embeddings, save the text with native storage, and reindex it locally. The original media is unchanged. Uploaded text files are normal text entries; OCR and visual descriptions are not editable through transcript controls.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signed. Existing EventKit deprecation and SwiftPM cache warnings were emitted. No tests were added or run. No personal journal data was accessed; live UI/transcript behavior and iPhone/device behavior remain unverified. See `docs/milestones/Unified-memory-actions.md`.

## Connected Photos produce daily summaries (2026-11-17)

Connected Photos are now enough to create a daily heading and subheading even when no original text or user-added media exists. When uncertain visual clues are available, Apple Intelligence/OpenAI may summarize them with explicit “Photos may show” qualification. When only the connected-photo count is available, the app generates “A day in photos” with a count-based subheading and makes no claim about image contents. Calendar/weather-only days retain the blank-subheading invitation. Summary cache fingerprint version 6 invalidates summaries made under the previous photo-only invitation behavior; this supersedes the earlier context-only rule for days with connected Photos.

Evaluation: `npm run build`, all 15 web tests, and all 30 native tests passed. Synthetic checks cover visual-clue summaries, count-only summaries, and invitations when photos are absent. No personal Photos library, live model output, or packaged UI was used or reviewed.

# Automatic daily-summary refresh on memory save (2026-11-17)

After an original text memory is saved, the UI clears its in-memory daily/week override that native storage invalidates, selects that memory’s week, and refetches the source snapshot. The existing summary hook reacts to the updated source fingerprint and regenerates the changed daily summary automatically. This also works when the Add drawer saves to a date outside the previously selected week. Native evidence generation still filters by `allowsAI`; excluded memories are not sent, and unchanged summaries remain cached. The save status indicates that an included memory’s summary is updating.

Evaluation: `npm run build` and `npm run package` passed; the Mac app was rebuilt and signed. Existing SwiftPM read-only user-cache warnings were emitted. No tests were added or run, no personal data was accessed, and live model/UI/device behavior was not evaluated. See `docs/milestones/Auto-refresh-daily-summary-on-memory-save.md`.

## Original-memory AI inclusion controls (2026-11-17)

On each day, the “Original memories” heading now has a bulk control: it adds every original text memory to AI summaries and local semantic search if any are excluded, and offers bulk opt-out when all are included. Each memory has its own stateful toggle. Both actions use the existing revision-checked native entry update; native storage remains authoritative and keeps local embeddings in sync. A bulk update reloads the day after success or partial failure and reports its result. Browser preview remains read-only.

Evaluation: `npm run build` passed. `npm run package` passed and rebuilt/signed the Mac app. Existing EventKit deprecation and SwiftPM cache warnings were emitted. No tests were added or run. No personal journal data was accessed; live UI interaction and iPhone/device behavior remain unverified. See `docs/milestones/Original-Memory-AI-Controls.md`.

## Recent past weather routing (2026-11-17)

Recent dates up to seven days before the device-local date now use Open-Meteo Forecast API with `past_days=7` and `forecast_days=16`; returned daily data is selected by matching the requested ISO date. Older dates continue to use the historical archive endpoint, while today/future dates retain the forecast route. This avoids requesting the previous few days from the delayed reanalysis archive.

Evaluation: `npm run build` passed. Updated the existing `.build/Memory Catcher 3.app` web assets and verified its ad-hoc signature. No live Open-Meteo call or automated test was run; restart the app to load the updated bundle.

Weather request fix (2026-11-17): a live request reproduced HTTP 400 because the today/future branch combined `forecast_days` with explicit `start_date`/`end_date`, which Open-Meteo rejects as mutually exclusive. Removed `forecast_days` from that branch; the equivalent Provo request then returned HTTP 200 with the requested date. Recent-past `past_days=7&forecast_days=16` also returned HTTP 200. Corrected the day-card temperature label from °C to °F to match the requested API units. A stale dictation status conditional in `MediaComposer` also failed TypeScript compilation despite that function accepting only audio/video; removed the impossible branch so the package could build. `npm run package` passed and rebuilt/signed `.build/Memory Catcher 3.app`. No UI walkthrough or personal data was used; relaunch the app to load the fix.

# Optional OpenAI visual understanding (2026-11-17)

Added an independent Settings toggle for OpenAI visual descriptions alongside the existing OpenAI summary toggle. The API key remains in native Keychain. With visual understanding off, uploaded media uses the local Apple Intelligence/Vision path. When enabled, uploaded photos are resized and video analysis sends at most three sampled, resized frames to GPT-6 Luna; it does not upload the original video or audio. Connected Photos-library assets are excluded. Descriptions are marked as uncertain, retain local Vision clues, and feed the local semantic index. API failures keep the original and report the failure, with local Vision fallback when available.

Evaluation: `npm run build`, `swift build --package-path packages/JournalServices --sdk /Library/Developer/CommandLineTools/SDKs/MacOSX27.2.sdk`, and `npm run package` all passed. The package script built and signed the Mac app. Existing compiler deprecation/Sendable warnings were emitted. No tests were added or run for this request. No key, real media, personal journal, or Photos permission was used, so live provider behavior and output quality remain unverified; no iPhone/device build or UI runtime review was performed. See `docs/milestones/Optional-OpenAI-Visual-Understanding.md`.

## OpenAI API key and summaries (2026-11-17)

Added an OpenAI key entry in Workshop. The key is verified through `GET /v1/models`, stored in native Keychain with device-only accessibility on iOS, and never returned to the web UI. Key storage is separate from the default-off “Use OpenAI for summaries” setting. When enabled, the existing summary pipeline uses OpenAI Responses API (`gpt-6-luna`) with strict structured output and the existing source-grounding validation. Only AI-included evidence text and selected day context are sent; raw photo/audio/video bytes are not uploaded. OpenAI failure is surfaced without silently switching providers. API verification does not send journal content.

Desktop evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, `swift build --package-path packages/JournalServices`, and `npm run package` passed. Packaging uses the installed macOS 26.5 Command Line Tools SDK and omits the unavailable Foundation Models visual attachment path, retaining local Vision label/OCR fallback. The resulting `.build/Memory Catcher 3.app` was packaged and signature-verified. A disposable `.build/Memory Catcher 3 Desktop Review.app` was opened against an empty synthetic vault at `/private/tmp/memory-catcher3-openai-desktop-review-20261117`; Workshop visibly includes the OpenAI key field and summary controls. The field is empty (the visible `sk-…` is its placeholder), OpenAI is unconfigured, and the verify button is disabled. No API key was entered, no live OpenAI calls were made, and no personal journal or library was accessed. No tests were run. Full Xcode, iPhone SDK, and `simctl` remain unavailable, so iOS compilation, signing, installation, and device/Keychain behavior are unverified. No public release occurred. See `docs/decisions/0012-openai-api-key-summaries.md`.

Weekly-summary source fix (2026-11-17): the weekly provider now receives the full eligible source snapshot directly, including original written memories and recognized speech, instead of only the shorter daily summaries. Source IDs therefore remain tied to originals through weekly generation. The weekly cache fingerprint version was advanced so summaries created by the old daily-summary pipeline are regenerated. `npm run package` passed and the updated signed desktop review copy reopened successfully against the empty synthetic vault. No live provider call or personal-vault review was performed; the blank review vault cannot demonstrate user-specific summary output.

Persistent Photos/Calendar context (2026-11-17): schema 8 stores each day's connected PhotoKit previews and EventKit results in native SQLite. Per-day reads use the local cache for up to 24 hours, then refresh it; Workshop adds “Sync this week now” for an immediate refresh, and an active desktop app refreshes the displayed week every 24 hours. The cache stores at most 12 resized Photos previews per day plus event details; it does not copy full Photos-library originals. User-uploaded media remains in the journal's existing managed storage. `npm run package` passed. Workshop's sync control was visually verified in the isolated review copy; it was correctly disabled while Photos and Calendar were disconnected. Manual sync execution, live Photos/Calendar permission behavior, and library change detection were not exercised; no tests or personal-library access were performed. The 24-hour timer is best-effort while the app is open; closed-app background execution and iPhone scheduling remain unimplemented/unverified.

Empty-context cache invalidation (2026-11-17): per-day cache snapshots now record whether Photos and Calendar were connected when queried. A previously cached empty day is invalidated as soon as a connection is enabled, so the app performs a fresh native fetch rather than preserving empty data for the full 24-hour TTL. Older cache records without source flags are invalidated on read. `npm run package` passed; no live personal-library query or test was run.

Recent Photos previews (2026-11-17): changed the 12-item PhotoKit day preview limit to fetch newest-first, so a manual sync prioritizes today's latest shots. `npm run package` passed. Full Photos-library import remains out of scope; cache/review behavior was not exercised against a personal library.

Photos empty-state diagnosis (2026-11-17): the day screen now distinguishes zero date-matched Photos items from a nonzero library count with no visible previews, where items may be hidden or thumbnail loading failed. Limited-library access continues to be called out. `npm run package` passed and rebuilt/signed the desktop app. No personal Photos library was inspected; live permission state and preview behavior remain unverified.

Native operation timeout during Photos sync (2026-11-17): the bridge gave `resources.sync` the generic 15-second deadline even though a week sync can fetch up to 12 previews per day, and Photos preview generation requested full-resolution image data before downscaling. Sync now has a five-minute deadline and single-day Photos reads have two minutes; timeout copy says the request may still be running and advises checking before retrying. PhotoKit now requests a 240 px rendition directly, and local Vision analysis runs off the main actor. `npm run package` passed and rebuilt/signed the desktop app. No tests or personal Photos access were used; real iCloud fetch latency and live sync completion remain unverified.

Speech no-speech segment handling (2026-11-17): Apple Speech error 1110 is now treated as an empty segment so silence inside a longer recording does not discard speech recognized in other 30-second segments. If all segments are silent, the job reports that no speech was detected and confirms the original recording remains saved. `npm run package` passed. No microphone, personal recording, or live speech recognition was used; automated tests were not run.

Photos timeout follow-up (2026-11-17): traced the remaining long workload to week-context loading, which requested full per-day Photos results for all seven days concurrently. The week view now requests one newest preview per day; manual/24-hour sync refreshes calendar details and photo counts without downloading previews; up to 12 previews load only for the selected day. Count-only cache snapshots are marked incomplete and cannot be reused as a full preview cache. Timeout messages now name the operation. npm run package passed and rebuilt/signed the desktop app. No tests or personal Photos access were used; live iCloud latency remains unverified.

# First slice status

## Inline context removal controls (2026-11-17)

Replaced the Photos, Calendar and Weather context-card removal labels with small inline “×” buttons beside each item. Accessible labels and hover titles retain the removal meaning; the hidden-weather “Restore weather” action remains a text button. No native storage or source-library behavior changed.

Evaluation: Vite production bundling passed. `npm run build` stopped at TypeScript checking with errors in `apps/web/src/App.tsx` (missing `photoLibraryCount`) and `apps/web/src/bridge.ts` (generic result cast); neither points to the edited JSX, and no baseline comparison was performed. No UI/device review was performed.


## TypeScript build follow-up (2026-11-17)

Made the summary context mapping explicitly use the shared `SummaryContext` type, including its required `photoLibraryCount` field. Clarified the browser-preview `resources.day` generic result cast through `unknown`, since runtime method narrowing cannot narrow the generic result type. `npm run build` passes, including TypeScript checking, Vite production bundling and web asset finishing. At that point, `npm run package` could not complete under the selected Command Line Tools. This was later resolved for desktop packaging using the installed macOS 26.5 SDK; see the OpenAI API key and summaries evaluation at the top of this report.

## Individually removing automatic context items (2026-11-17)

Photos, calendar events and daily weather can now be removed from an individual journal day. Dismissals are stored in the authoritative SQLite journal, keyed by day, source and item ID; Photos and Calendar remain untouched in their source libraries. Weather can be restored from its day card. Dismissed context is omitted from automatic summaries. Schema 6 adds the dismissal table.

Evaluation: `npm run build` passed; `npm run package` compiled and signed the Mac app; `npm run test` passed all 23 native tests, including dismissal persistence and source/day isolation. No personal journal or library access was used. `npm run test:web` had 11/12 passing; the remaining assertion still expects a calendar event title (“Planned: Dentist”) in a summary preview, while the existing privacy behavior intentionally reduces calendar evidence to a generic uncertain-plan signal. The first unrestricted `swift test` attempt could not load Swift Testing macros under the selected CommandLineTools; the configured project test script succeeded. No iPhone build or live UI/device check was performed.

## Persistent generated summaries (2026-11-17)

Native SQLite schema 7 now stores generated daily and weekly summaries with SHA-256 fingerprints of their exact eligible evidence and context. On revisit, unchanged summaries load from SQLite. When a day changes, only that day's summary is regenerated; the weekly summary is refreshed, while unaffected daily summaries are reused. Fingerprints include source IDs for Photos and Calendar plus the total date-matched Photos count, so new connected items invalidate the cache even when their private details are not passed to the model. Edited headings remain separate saved overrides.

Evaluation: `npm run build` passed; `npm run test` passed all 24 native tests, including reopen/reuse and changed-day regeneration using injected providers. Real model generation was not exercised. The subsequent desktop package and UI verification are recorded at the top of this report; iOS device behavior remains unverified.

## Summary source priority and context invitations (2026-11-17)

Daily summary prompts for Apple Intelligence and OpenAI now require the title and lead sentence to come from original writing or recognized speech, then use photo/video clues, calendar, and weather as lower-priority context. Generic headings such as “Unclear Activity” are corrected to a heading from the primary source. If there is no original writing or recognized speech, the app uses a deterministic “Add your perspective” summary that qualifies any visual clues, describes calendar/weather only as context, and invites a note, audio, or video. Empty days use the same invitation. Summary fingerprint version 3 invalidates older auto-generated headings.

Evaluation: `npm run build`, all 13 web tests, and all 26 native tests passed. Tests cover priority ordering, context-only invitations, and replacement of a vague generated title. No real Apple Intelligence or OpenAI inference was run. The referenced visual provider is now present, and the current desktop package and UI verification are recorded at the top of this report. iOS build/device behavior remains unverified.

## Context-only heading variations (2026-11-17)

Days without original writing or recognized speech now show one of eight invitation headings selected consistently by day. The summary subheading stays blank, even when photos, calendar events, weather, or unprocessed media are available. The SQLite summary fingerprint version advanced to 4 so earlier context-only text is not reused.

Evaluation: `npm run build` passed, all 13 web tests passed, and `npm run test` passed all 27 native tests, including stable per-day invitation headings and blank context-only subheadings. No live model or packaged UI review was performed in this slice.

## User-added media as original summary content (2026-11-17)

Explicitly uploaded or recorded media is now primary original content for summaries, including video files and other supported media uploads. Included transcripts remain original recognized speech; extracted descriptions from user-added media can inform the heading and summary while being labeled as potentially incomplete. Automatically connected Photos clues remain lower-priority uncertain context, followed by Calendar and weather. Unprocessed user-added files count as original content but are described only as added files until their contents are extracted. Summary cache fingerprint version 5 invalidates prior summaries under the updated source rules.

Evaluation: `npm run build`, all 14 web tests, and all 28 native tests passed. Tests cover user-added analyzed and unprocessed video, AI inclusion, and distinction from connected Photos clues. No live model or packaged UI review was performed; model-generated phrasing for media descriptions remains unverified.

## Scope

Permanent workspace: /Users/prestonhancock/GitHub/CS301R/Final-Project-3. Created from the staged source after the parent workspace became writable. Dependencies installed and the app rebuilt from this location; neither predecessor is a build dependency. No live predecessor journal was read or changed.

## Implemented

- Standalone pinned React/TypeScript build with local offline npm distributions and lockfile.
- Responsive week/day, inline composer, plain-text search and connection-status UI. Real data is never populated from samples.
- Packaged native WKWebView, message replies with version/request correlation and deadlines, main-frame/local-resource trust checks and navigation restrictions.
- SQLite entry CRUD, occurrence day/timezone, per-entry future AI preference, transactional writes, idempotent creation, revision conflicts and per-day persistent drafts.
- Separate native app identity/data location; arbitrary --vault only through native process launch, never the web bridge.

## Evaluation results

- Offline install of 23 vendored distributions succeeded; TypeScript and Vite production build passed. A separate clean directory with no node_modules and a fresh empty cache also installed and built offline, demonstrating relocation without sibling dependencies. npm ci currently rejects omitted optional-platform entries; use npm install --offline for this Darwin-arm64 bootstrap and resolve standard CI when registry access is available.
- Native service tests: 6 passed covering restarts/drafts, idempotency/revision conflicts, invalid dates/size limits, dispatcher validation, external/subframe/traversal/symlink policy rejection, embedded-null draft preservation, and rejection of newer database versions without downgrading them.
- Mac host compiled, packaged and strict signature verification passed.
- Native UI review in a separate review bundle and synthetic vault: real bridge save, multi-paragraph original display, week count, draft preservation during navigation, quit/reopen persistence all passed. SQLite independently verified afterward. See native-review.json.
- Permanent-location rebuild and fresh isolated native UI save passed. iPhone project scaffolding is included; real iPhone build and live adversarial-frame checks remain open. Phase 0/1 Mac foundation works; full phase 1 is not claimed complete.

## Open gates

- Native host now reports navigation/process failures with a retry screen. Local-document trust policy has unit coverage; adversarial live WebKit frame-injection and process-termination evaluation remain open.
- iOS project, shared scheme and local web-asset preparation script are included. Project/plist/XML and relative paths validated; actual iOS compilation, keyboard/safe-area and device checks require full Xcode.
- Backup/restore and recovery bin are not implemented. Delete has explicit confirmation and is permanent in this slice.
- Browser-only preview is intentionally read-only. Browser-native parity and service adapters remain future phases.
- Weather, model integration and direct Google Calendar OAuth remain open. Photos and system Calendar now have opt-in native connections; see the dedicated media feature record for recording and upload evaluation.
- Optional offline package archives contain the currently installed darwin-arm64 build-tool dependencies; another OS/CPU needs a matching dependency bootstrap.

## Environment

Node v24.20.0; Swift 6.4.2; selected CommandLineTools; macOS26.5 compatibility SDK. Standard registry downloads are restricted. The npm ownership warning when attempting to write ~/.npm was a sandbox write denial, not evidence that global cache ownership needs changing. The successful install uses a temporary writable npm cache. No chmod/chown, DNS or security changes made.

## Permanent workspace follow-up

See permanent-tests.log, permanent-package.log, prepare-ios.log and permanent-native-review.json. Embedded nulls are retained by byte-counted SQLite bind/read; future schema versions fail without mutation. Added native WebKit failure/retry handling and extracted the main-frame/local-document policy for testing. No new source permissions requested. The currently installed Xcode toolchain remains CommandLineTools; iPhone compile was not attempted without an SDK.

## Figma scrapbook UI update (2026-11-12)

- Restyled the React surfaces around the supplied Figma reference: cloth-like green book background, open-book week spread, offset paper scraps with tape and clips, warm paper tones, serif headings and local handwritten annotations. Day reader, search, review and Workshop use the same visual language; narrow screens use staggered cards and a bottom navigation bar.
- Preserved native-backed day loading, inline text save/edit/delete, plain-text search and draft behavior. Week excerpts show saved original text and honor each entry's AI inclusion preference. No sample scrapbook stories are bundled into normal app data.
- Added locally bundled Caveat and Courier Prime fonts with licenses and updated the production package to include font assets. The packaged app remains network-independent.
- Verification: four web tests and six native service tests passed; production Mac bundle built and strict codesign verification passed; iOS web assets prepared. A disposable synthetic Mac UI review verified save and search. The 390-point visual layout was inspected. A final accessibility-tree refresh was blocked when the computer-use host stopped starting, so the added header accessible names are source-verified but the refreshed phone accessibility tree could not be independently observed in this pass. Full iOS build/device behavior remains unverified.
- Logs: figma-web-tests.log, figma-native-tests.log, figma-package.log, figma-ios-assets.log.

## Photos and Calendar connections (2026-11-12)

- Workshop toggles call the native bridge; status checks at launch do not prompt. Turning a connection off prevents future reads by the app but does not revoke the OS permission. System Settings controls revocation.
- Photos uses PhotoKit date matching and returns locally resized thumbnails for the selected day. Limited library access is accepted and labeled. PhotoKit can retrieve iCloud Photos assets when available.
- Calendar uses EventKit full event access and shows title, time, all-day state and location for events on the selected date. It reads calendars configured in Apple Calendar, including Google calendars synchronized with the device. This is not direct Google OAuth/API sync.
- Automated checks: 6 native service tests and 4 web tests passed; TypeScript/Vite and macOS Swift package build passed; both plist/project files lint clean; the Mac app packages and passes strict code-signature verification. Actual permission prompts, iCloud download behavior and iPhone compilation are not verified here.
- Details: photos-calendar.md.
- Follow-up: PhotoKit date matches were present, but thumbnails were blocked by the bundled CSP because `data:` images were not allowed. The policy now allows `data:` only for `img-src`, with a regression test. The Mac bundle was rebuilt; an end-to-end image check still needs the app reopened because the computer-use host could not launch it here.

## Text, audio, video and media uploads

Implementation plan, code and evaluation: `docs/decisions/0004-media-memories.md`. The bridge stores supported attachments in a private vault directory with SQLite metadata, stages chunked uploads, and supports chunk reads for playback. The day UI supports text imports, photo/audio/video uploads, recording full audio, and recording video with sound. Capture permission is requested only from the corresponding Record action. Recording is not transcribed. Text-only, photo-only and recording-only days count in week/review summaries.

Evaluation passed: 8 native service tests (including v1-to-v2 migration, chunk ordering, incomplete/cancelled transfer, restart-stable asset metadata and readback) and 6 web tests. TypeScript/Vite and macOS host builds passed; plist/project lint and strict Mac code signature passed. iOS assets are prepared, but full Xcode compilation and real camera/microphone permission capture remain unverified in this environment.

## Automatic day summaries (2026-11-12)

- Week cards and the open day derive a concise heading/body from current AI-enabled original text; the summary is recomputed from refreshed entry state after create/edit/delete. Original entries remain unchanged.
- Media-only days show a neutral attachment summary. Connected Photos add a count, and Calendar adds up to two events explicitly labeled as plans. Audio/video transcription and visual understanding are not implemented in this workspace yet; no media content is claimed as analyzed.
- Evaluation: 8 web tests passed, including text prioritization, excluded-entry behavior, media-only fallback wording, and source-text preservation. TypeScript and production Vite build passed. See `docs/decisions/0005-automatic-day-summaries.md`.

## Weekly summary (2026-11-12)

- The Week screen evaluates all AI-enabled written entries in the displayed week, ranks them deterministically by detail and specificity, and presents a concise event heading, original explanation, and link to the selected day.
- Evaluation: 9 web tests passed, including strongest-entry selection across different days and exclusion behavior. TypeScript/Vite production build and signed Mac packaging passed. This is an extractive ranking, not a generated LLM synthesis; audio transcription and video understanding remain unavailable.

## Editable daily headings (2026-11-12)

- Every day continues to show an automatically derived heading and explanation by default. The day page now has an editor for custom heading/subheading and a Regenerate automatically action; saved edits persist in SQLite and also appear on the Week card.
- Added schema 3 migration and validated bridge methods for reading, saving and clearing per-day overrides. Existing entries and media are unchanged.
- Evaluation: 9 native service tests and 9 web tests passed; production build and signed Mac package passed. UI interaction was source-checked; no personal journal edits were made during evaluation. See `docs/decisions/0007-editable-day-summaries.md`.

## Persistent Photos and Calendar switches (2026-11-12)

- Connection choices now live in the journal's SQLite settings and survive app restarts. Existing UserDefaults choices are imported once on startup. Startup checks current OS authorization without requesting it; revoked access reports disabled until the user turns the switch on again.
- Schema 4 adds the settings table; native tests cover defaults, persistence, disable state, and invalid resource names. 10 native tests passed and the signed Mac package rebuilt. Physical iOS restart/permission behavior remains unverified.


## Prior-version feature backlog and On this day (2026-11-12)

Compared Final-Project and Final-Project-2 documentation/source against Final-Project-3. Added `docs/FUTURE-FEATURES.md` with missing prior capabilities, ranked so semantic photo/video search retains the user's previously stated top priority. Started the next contained reintroduction: a weekly On this day section built from matching earlier dates in the local day index. It shows at most four cards, summarizes only eligible text, uses neutral counts otherwise, and opens the original day. No new permissions or persistence were added.

Evaluation: TypeScript/Vite production build passed. The first packaging attempt encountered a transient SpeechJobs initializer mismatch while its bridge source was being updated; rerunning after the update passed the Swift host build, package and strict code signature. The UI was not evaluated against personal journal data. Hide/restore controls and synthetic anniversary-state UI review remain open.

## Local semantic memory indexing (2026-11-12)

- Added schema v5 source-revision keyed embedding storage and an Apple NaturalLanguage sentence-vector index. New text entries default to local semantic indexing; entries explicitly excluded from AI remain excluded. Find now ranks results by query-vector cosine similarity and discloses its literal-match fallback when the OS embedding model is unavailable.
- New included audio/video memories automatically enter the existing on-device transcription flow after save. Transcripts are embedded and feed the automatic day summary. Photos and video uploads are analyzed locally with Vision classification/OCR; at most three video frames are sampled. Extracted labels and visible text are embedded for Find and included as qualified summary context. Original media is preserved on analysis failures.
- AI exclusion and deletion clear vectors; text edits replace the prior revision. No remote model/service was added.
- Evaluation: TypeScript/Vite production build passed; JournalServices Swift package build passed; `bash scripts/package-mac.sh` rebuilt the production UI, compiled the Mac host, and signed the development bundle. A direct host build without the project flags hit the selected Command Line Tools SwiftUI macro limitation; the configured package script succeeded. Runtime inference on synthetic media and iPhone build/device behavior were not exercised here.
- Limits: These are text embeddings of writing, speech transcripts and Vision-derived clues. Raw acoustic/image vectors, a shared text-image embedding space, full-frame video analysis and automatic backfill of older media are not implemented. Speech/vision inference quality and runtime remain to be evaluated on devices. See `docs/decisions/0008-local-semantic-memory-index.md`.


## Unified memory composer and spoken summaries

The Add to this day card now contains default typing, Dictate text, Record audio, Record video and file upload. Dictation appends to a durable text draft; full audio/video originals remain playable. Inclusion-enabled recordings can be transcribed locally and contribute to daily/weekly summaries with recognized-text provenance. Saved recordings offer inclusion, retry and cancel. Exclusion clears derived speech text; stale/deleted-source results cannot publish. The current UI inclusion choice overrides the default media inclusion setting for newly saved recordings.

13 native and 12 web checks passed; Mac build/package/signature passed; iOS assets and project/plist lint passed. An isolated native fixture review verified the unified controls and day/week transcript summaries. Actual camera/microphone capture, real Speech inference and physical iPhone validation remain unverified. Details: docs/decisions/0009-unified-memory-composer.md; reports/unified-composer-results.json and unified-composer-*.log. Prior notes saying no transcription describe earlier slices.


## Semantic photo and video search first slice (2026-11-12)

Added explicit search scopes for all memories, photos/videos, and written/audio content. Existing on-device Vision extracts labels/visible text from opted-in day uploads (with sampled frames for video), and NaturalLanguage sentence embeddings rank matching clue text locally. Result cards include an available local preview and open the source day. Excluded assets are filtered by the native index. No media/query content is sent to an AI service.

Evaluation: TypeScript/Vite production build passed; Swift native host compiled, Mac package built and strict signature verification passed. A personal journal UI walkthrough was not performed. This slice searches uploaded day media only; connected PhotoKit library indexing, direct pixel CLIP embeddings, batch progress/cancel, and Google Photos Picker import remain open. See `docs/milestones/Semantic-Photo-Video-Search.md`.

## Compact source-grounded summaries (2026-11-13)

Replaced the day text concatenation / richest weekly excerpt with a native Apple Foundation Models synthesis path. Included text, recognized speech, uploaded-media Vision clues, loaded connected-photo Vision/OCR clues, calendar plans (including time/place) and available selected-city weather form typed evidence. Source text is treated as untrusted data. Every evidence segment is processed through bounded batches, then daily and weekly condensation; failures publish no generated result. Titles/details and source references are validated, long verbatim copies rejected, and jobs support polling/cancellation/deadlines. Source edits/exclusion/deletion invalidate publication and completed-job reads. Manual headings remain authoritative in the UI. A previously unchecked written memory leaking into day detail is fixed. The unavailable path shows a compact, deduplicated, explicitly labeled source preview.

Evaluation: 20 native and 12 web checks passed; production TypeScript/Vite build, signed Mac package and iOS web-asset preparation passed. Real-model synthetic inference was attempted separately: OS reports `.available`, but inference fails with FoundationModels error -1 / ModelManagerServices 1008. Generated prose quality is **not yet validated** on a functioning model, and native job failure falls back honestly. No personal-library permissions were granted. Connected Photos uses at most 12 loaded previews per day, Vision is uncertain, and unprocessed media supplies no event claims; these limits are disclosed. Physical iPhone/full Xcode validation remains open. See docs/decisions/0010-grounded-summaries.md and reports/summaries-results.json / summaries-*.log.

## Find, Review and Add tool drawers (2026-11-13)

Moved Find, Review and Add into sliding drawers while keeping the Week or Day page underneath. The desktop drawer opens beside the left tool rail; compact layouts use a bottom sheet above bottom navigation. Search and review selections open their day and dismiss the drawer. Escape, close button, backdrop, focus containment/restoration, draft persistence and reduced-motion handling are included. The Add drawer reuses the existing text/audio/video composer.

Evaluation: TypeScript/Vite production build passed. `bash scripts/package-mac.sh` rebuilt the UI, compiled the Swift host and signed the development bundle. An isolated visual review used an empty synthetic vault, but Launch Services returned `kLSNoExecutableErr`, and direct executable launch exited 134, so runtime visual behavior could not be inspected. No personal journal data was used. Responsive phone layout is build/source checked only. See `docs/decisions/0010-tool-drawers.md`.

## Apple model-service diagnosis and source-reference fix (2026-11-13)

Follow-up to the summary inference error: a minimal one-word request still fails with ModelManagerServices 1008 in the restricted Swift test harness, while minimal generation **passes in the normally launched native review app** on the same machine. Apple's exact internal reason remains unconfirmed; this experiment isolates the observed failure to the harness execution context rather than establishing a broken system model.

The native probe independently exposed rejected source citations. Added explicit zero-based evidenceIndex fields to model input and citation instructions while retaining grounding validation. Native structured generation then passed. A subsequent mixed-source test through SummaryPipeline passed using synthetic written/speech/visual/calendar/weather evidence. It preserved cancellation, did not follow the injected instruction or claim Denver attendance/location, and passed size/copy/reference checks. It still used a needless “morning report” phrase, so this is concrete successful inference evidence, not comprehensive quality certification.

Added safe domain/code-only diagnostics, more actionable model-service failure text and an isolated native diagnostic view. `bash scripts/prepare-model-diagnostics.sh` prepares a signed diagnostic app without opening a journal or connectors. 22 native + 12 web checks passed; normal production app build/package/signature passed. Restricted live inference remains a separately recorded failing integration gate. No license acceptance, security changes, source permissions or personal-vault access occurred. See docs/decisions/0011-apple-model-diagnostics.md and reports/apple-model-diagnostics-results.json.

## Future-day and calendar-summary grounding (2026-11-16)

Future weekly cards now show only their date, and the app skips loading media, Photos, Calendar, or weather context for those days. Summary requests already stop at today. Summary evidence now follows original writing and recognized speech first, then photo/video clues, with calendar and weather after; calendar input is reduced to a generic uncertain-plan signal, without event titles, times, or locations. Calendar events carry their EventKit timezone to the UI, and event times are formatted in that zone. Calendar day lookup now uses a local Gregorian day interval so daylight-saving days have the correct boundary.

Evaluation: `npm run build` passed. `npm run package` passed, compiling the native bridge and creating/verifying the signed Mac app. SwiftPM emitted warnings because its user-level cache is read-only; these did not prevent the build. No real journal or personal-library permission was used. A live UI/device check of cross-timezone and daylight-saving calendar examples remains open. Details: `docs/milestones/Calendar-Summary-Grounding.md`.

## Multimodal visual understanding (2026-11-17)

User-uploaded photos/videos now have an optional Apple on-device multimodal description path on macOS/iOS 27+ when available. Existing Vision labels/OCR remain the fallback. Video remains bounded to up to three sampled frames. Uploads save originals first, then run cancellable/retryable visual analysis; generated clues feed the existing revision-bound local text embedding index and remain labeled uncertain. Connected Photos previews still use the prior Vision-only path.

Evaluation: TypeScript/Vite production build and JournalServices build against macOS 27.2 SDK passed. Full Mac packaging is blocked because the machine has Command Line Tools but no full Xcode/SwiftUI macro plugin. No image-model inference, synthetic-vault UI review, personal journal, or Photos permission was used. Runtime caption quality, platform/device availability, iPhone build and model cancellation remain unverified. See docs/milestones/Multimodal-Visual-Understanding.md.

## CloudKit cross-device sync planning and setup state (2026-11-17)

Selected opt-in CloudKit private-database sync with per-device SQLite as the local authority. Added a milestone covering eligible and excluded data, conflict/deletion safety, transfer behavior, and acceptance gates. The capability contract and Settings now state that cross-device sync is not active and explain the required Apple Developer registration/container/signing setup. No CloudKit data-transfer engine or sync toggle has been enabled yet.

Evaluation: `npm run build` and `npm run package` passed, including TypeScript checking, Vite production build, Swift host compilation, and development app packaging. SwiftPM reported user-cache write restrictions, but completed. No tests were run. No synthetic vault was needed for this documentation/status-only slice; no personal vault or source permissions were accessed. CloudKit account/container behavior, iPhone build, and two-device sync remain unverified and blocked by the absence of registered bundle IDs, a CloudKit container, and team-signed entitlements. See `docs/milestones/CloudKit-cross-device-sync.md`.

Scope clarification: the first sync release excludes People and Events context records and their day links. AI summary guidance remains in scope to sync. Updated the milestone and Settings description accordingly; no People and Events data is read or changed by this work.

## Active-voice default for summaries (2026-11-17)

Updated the Apple on-device and OpenAI summary instructions to favor direct active verbs (for example, “I visited”) over passive or reporting frames when the evidence directly supports the action. The prompts preserve “I said” when the speaking itself matters, keep user-saved summary guidance, and prohibit converting plans, uncertain visual clues, or other people's actions into completed user actions. Bumped the generated-summary fingerprint version so prior cached summaries are regenerated under the new default.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host compile, Mac development bundle packaging). The first package attempt exposed a Swift compiler error in an existing throwing boolean expression in `ResourceConnections.swift`; split the expression and the subsequent package succeeded, with an existing EventKit deprecation warning and SwiftPM user-cache warnings. No tests or live model inference were run. No journal data or source permissions were accessed; actual prose quality still depends on available model inference. The implementation plan now records active voice as the default summary style.

## No-speech transcription recovery (2026-11-17)

When local Speech returns no words, the error now explains that the recognizer may not understand silent, unclear, or differently-languaged audio, and confirms the original remains saved. Included audio/video attachments with no transcript now have an “Add transcript manually” editor. Saving uses the existing revision-checked transcript update and semantic-index path, so it can contribute to summaries and Find without replacing the original media. Existing transcript edits and automatic retry remain available.

Evaluation: `npm run package` passed (TypeScript, Vite, Swift host compile, and Mac app packaging). No tests or real Speech recognition were run. The build confirms the manual transcript path compiles; it does not establish recognition quality for the affected recording or any language. No personal recording was accessed. See `docs/milestones/Recording-transcription-recovery.md`.

Follow-up UI correction: transcription errors no longer call the page-level failure handler. Both upload-triggered transcription failures and errors from the recording's “Transcribe for summaries and Find” action are shown in that recording's analysis area beside its transcript controls. Successful retry clears the inline error; deleting the attachment clears its error state. `npm run package` passed after this change. No UI automation or user recording was used.

## Weekly page hierarchy and weather strip (2026-11-19)

Reorganized the weekly page into a shared top toolbar, equally tall left/right day pages, a full-width weekly summary as the final section at the bottom, after the optional “On this day” cards, with the week sync/progress row between the spread and those lower sections. The toolbar reads date range, concise weekly weather with a condition icon, week navigation, and Edit from left to right. Day distribution now balances only the two day grids; summary length no longer changes the split. The weather strip summarizes available weather across the displayed dates and omits a temperature range when the week uses multiple locations. Weather is fetched for upcoming dates only for this requested header; future day cards and AI summary context remain unchanged.

Evaluation: `npm run build` and `npm run package` passed (TypeScript/Vite production build, Swift host build, and signed Mac app packaging). SwiftPM emitted read-only cache warnings but completed. No tests or browser UI review were run; the browser access host was unavailable. No personal journal data or source permissions were accessed. The Superdesign draft was inspected but its update could not complete because npm registry access failed with `ENOTFOUND`; the canvas draft therefore remains at its earlier layout.


## Top bar alignment adjustment (2026-11-19)

Removed the weekly weather summary and its icon from the toolbar. Kept the date at left and week navigation/Edit controls at right, centered vertically in the shared bar with balanced padding. Upcoming-day weather lookups used only for the removed toolbar summary have been removed; existing weather context for past days remains available to summaries.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host build, signed Mac app packaging). SwiftPM emitted read-only cache warnings but completed. No tests or browser UI review were run; the browser access host remained unavailable. No personal data or permissions were accessed.


## Remove the app top chrome (2026-11-19)

Removed the fixed brand/action header to give the weekly page more vertical room. The Week, Find, Add, and Review navigation stays on the left rail, and Workshop now opens Settings from that rail. Removed the duplicate top-bar Dates & Review action. Shifted the desktop content and rail upward; compact layouts retain the bottom navigation.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host build, signed Mac app packaging). SwiftPM emitted read-only cache warnings but completed. No tests or browser UI review were run; the browser host was unavailable. No personal data or permissions were accessed.


## Photo-led weekly headline (2026-11-20)

The large image-led day card now retains a visible headline. It uses the generated or saved day title when available, falling back to the local photo-aware day summary, which draws from available photo clues or uses a neutral “day in photos” heading. Increased the headline card’s minimum height and updated spread height estimates so text and extra thumbnails have room.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host build, signed Mac app packaging). No tests or browser UI review were run; the browser host is unavailable. No personal data or source permissions were accessed.
# Compact weekly day cards (2026-11-21)

Weekly day cards now size to their content instead of stretching to fill the page column. Empty days use a shorter date/weather treatment without the generic subheading; lightly populated cards have a lower minimum height, tighter padding and gaps, and generated subheadings are limited to two lines. Photo headlines retain their own large image size. Spread balance estimates for sparse and future days were reduced to match the compact layout. The earlier turn built only the web assets; this pass packages those assets into the desktop app.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host build, signed Mac app packaging). SwiftPM emitted read-only user-cache and deprecation warnings but completed. Browser UI review could not run because the browser access host was unavailable. No personal journal data or source permissions accessed.

## Full-frame larger weekly photos (2026-11-21)

Automatic weekly lead photos now render in normal card flow with `object-fit: contain`, so the complete source frame is visible and the day card grows with the image. Medium and large photo settings have wider limits, and large media has a higher height allowance. Extra-photo tiles also use contain so their thumbnails do not crop the source. Explicit photo placement controls remain in effect. Photo-height estimates used for weekly balancing were increased to match.

Evaluation: `npm run package` passed (TypeScript/Vite build, Swift host build, signed Mac app packaging). SwiftPM emitted read-only user-cache and deprecation warnings but completed. No live visual review; browser access host unavailable. No personal journal data or source permissions accessed.

## Photo-proportioned day cards

The image-led weekly card now spans the available page width and sizes its image to its natural proportions, with date, title, weather and extra images outside the photo. Automatic lead images and extra images use their natural proportions as well. Explicit placement choices remain available. The production web build and signed desktop package passed via `npm run package`; SwiftPM reported cache and deprecation warnings. No synthetic UI review was performed, and no personal data or permissions were accessed.

# Editorial book spread (2026-12-02)

Applied the approved Superdesign direction to the weekly view with a continuous warm paper spread, restrained binding, dated sections, clearer headings and body text, and quieter weather and photo treatments. Navigation, native bridge and storage behavior remain in place. The new presentation is isolated in `week-book.css`; the earlier card-style choices currently share the new editorial treatment on the weekly view.

Evaluation: `npm run build` and all 29 web tests passed. No synthetic-vault visual review, native package rebuild, or device review was performed; photo placement, page editing, long content and narrow-screen rendering need visual evaluation. No personal journal or library permission was used. No phase completion is claimed.

Native packaging follow-up: `npm run package` rebuilt and signed `.build/Storied.app`; its bundled CSS matches the production web build and signature verification passed. The first build encountered a Swift module cache from the former workspace path; packaging now uses a fresh workspace scratch directory. SwiftPM reported user-cache access, concurrency and deprecation warnings. No synthetic-vault UI review or feature interaction was performed, and no personal journal or library permissions were accessed.

# Mac app icon (2026-12-02)

Added the supplied journal artwork as the source for a multiresolution Mac icon and included the icon in the signed app bundle. `npm run package` succeeded; the bundled icon was recognized at 1024 pixels, the bundle points to it, and signature verification passed. SwiftPM reported existing cache and deprecation warnings. Finder and Dock rendering were not visually reviewed. No journal data or permissions were accessed.

# Icon-matched book palette (2026-12-02)

Adjusted the weekly cover to deep forest green, shifted journal pages toward warm ivory, and used muted gold for rules and control borders to echo the supplied app icon. Reader and settings paper share the warmer tone. Forced-colors support is retained.

Evaluation: `npm run package` passed, including the web and native builds and signed Mac bundle. SwiftPM emitted existing user-cache and deprecated build-system warnings. No synthetic-vault visual review or device review was performed; rendering and contrast in actual content remain to be reviewed. No personal journal or library permissions were accessed.

# Staggered days and compact weather (2026-12-02)

Staggered weekly entries within the book pages and moved the weather description and temperatures into the date heading. Full weather details remain in the accessible label. The layout retains level text and accommodates narrow screens and photo placement.

Evaluation: all 29 web tests and `npm run package` passed. The first package attempt found a stale pre-rename executable in the build bundle; it was moved to a temporary location and the rebuilt bundle passed signature verification. SwiftPM emitted existing cache and deprecation warnings. No synthetic-vault visual review, personal journal, or library permissions were used; photo placement, editing and narrow-screen rendering remain visually unverified.

# More pronounced day alignment (2026-12-02)

Weekly days now alternate against opposite page edges with a more visible offset and a minimum readable width. Narrow screens use a wider entry to preserve reading space.

Evaluation: `npm run package` passed, including the web build and signed Mac bundle. SwiftPM reported existing cache and build-system warnings. No synthetic-vault UI review was performed; photo placement and narrow-screen appearance remain visually unverified. No personal journal or library permissions were accessed.

# Colored scrapbook sheets (2026-12-02)

Restored distinct, muted paper colors for the weekly day-style choices, with individual borders, spacing and gentle shadows. The date heading and compact weather remain together; day order and existing saved style choices are unchanged.

Evaluation: `npm run package` passed, including the web and native builds and signed Mac bundle. SwiftPM reported existing cache and build-system warnings. No synthetic-vault visual review was performed; long text, photo placement, editing and narrow-screen appearance remain visually unverified. No personal journal or library permissions were accessed.

# Xcode build diagnostics (2026-12-02)

Fixed the iOS limited Photos picker build by importing PhotosUI and specifying the continuation type. Updated Calendar full-access checking, the Foundation Models options initializer for current compilers, and the audio export callback's sendability handling. Older compiler compatibility is retained for model options.

Evaluation: the arm64 iOS simulator Debug build succeeded with signing and indexing disabled; the final incremental build reported no warnings or errors. An earlier build emitted Xcode's App Intents metadata-skipped warning and failed when the disk filled; the diagnostic build directory created for that attempt was removed. The volume still reported about 496 MiB free. Physical-device signing, runtime Photos picker, recording transcription, model generation and UI review remain unverified. No personal journal or library permission was used.
# Simulator architecture build repair (2026-12-02)

Xcode's issue navigator showed an x86_64 simulator link using an arm64-only JournalServices object, followed by missing-symbol errors. An earlier arm64-only verification had reused Xcode's ordinary DerivedData directory. Cleaned the Storied scheme's generated build products and rebuilt the generic iOS simulator target without overriding architectures.

Evaluation: the clean Debug simulator build succeeded, and `lipo` confirmed that the resulting JournalServices object contains both x86_64 and arm64. Xcode emitted its App Intents metadata-skipped warning; no compilation or linker errors remained. The app was not launched, and physical-device signing and runtime behavior remain unverified. No personal journal or library permissions were used.

# Simulator architecture setting (2026-12-02)

The Xcode Debug configuration built the app for both simulator architectures while its local Swift package built only the active arm64 architecture. This reproduced the JournalServices linker failures after a clean build. Enabled `ONLY_ACTIVE_ARCH` for Debug so the app and package use the selected simulator architecture; Release remains unchanged.

Evaluation: a fresh Debug build for the selected iPhone 18 Pro simulator succeeded. `lipo` confirmed that both the app and JournalServices object were arm64. Xcode reported only its App Intents metadata-skipped warning. The simulator app was not launched; physical-device signing and runtime behavior remain unverified. No personal journal or library permissions were used.


# Mac Photos preview recovery (2026-12-02)

PhotoKit thumbnail requests used high-quality-only delivery and a six-second deadline, then discarded the asset on timeout. That could omit recent or iCloud-backed Photos assets even though the Mac library contained them. Thumbnail requests now use opportunistic delivery, retain an early degraded rendition as a fallback, allow up to 20 seconds for the final rendition, and cancel only after returning the fallback or no image. Workshop sync reports how many previews could not load and reminds users that Photos must be available in the current device library through iCloud Photos.

Evaluation: `npm run package` passed; the production web assets and signed `.build/Storied.app` were rebuilt with the Mac Swift host. SwiftPM emitted its existing read-only user-cache warnings. No personal Photos library, journal, or permission was accessed; no live sync was performed. Actual iCloud timing and whether the missing Tuesday image is present in the Mac Photos library remain unverified. If the image exists only on the iPhone, it must finish syncing to the Mac Photos library before Storied can read it.

# Week spread header alignment (2026-12-02)

Removed the divider lines beneath the week date and the Sync week/Edit spread controls. Matched the header regions to the same 63 px desktop height and 96 px compact-screen height so both day lists begin evenly across the spread.

Evaluation: `npm run package` passed and rebuilt the signed Mac app. `git diff --check` passed. No interactive visual review was performed.

# Compact week sync indicator (2026-12-02)

Removed progress and completion copy from beneath Sync week on the weekly spread. The button keeps its label and shows a small animated spinner beside it while a sync runs; the sync control exposes its busy state to assistive technology. Suppressed the paused-summary progress card during sync so the spinner is the only week-spread sync indicator.

Evaluation: `npm run package` passed and rebuilt the signed Mac app. `git diff --check` passed. No interactive UI walkthrough was performed.
# iPhone icon and current interface assets (2026-12-02)

Added an iOS app icon catalog based on the supplied Storied journal image. The Xcode target now prepares the production web assets before copying resources, preventing the iPhone build from using stale frontend files. The existing bundle identifier remains unchanged to preserve app identity and data.

Evaluation: a Debug build for the iPhone 18 Pro simulator succeeded; the bundle contains the compiled AppIcon and its CSS and JavaScript match the latest production build. Installed the updated bundle over the existing simulator app without deleting its data; it was not launched or visually reviewed. Xcode emitted its App Intents metadata-skipped warning. No journal contents or personal library permissions were accessed. Physical-device installation remains unverified.


# Add memory from days without a narrative summary (2026-12-02)

Week cards with no summary detail, generic photo-inventory copy, photo-clue-only copy, or media whose contents have not been extracted now include an Add memory action. The action opens the Add drawer for that card’s date while preserving the week page; the card itself still opens the day. Future dates, page editing, and browser preview saving remain unavailable as before.

Evaluation: `npm run package` passed, including TypeScript/Vite production build, Swift host build and signed Mac app packaging. `git diff --check` passed. No automated tests or interactive UI review were run.
# Storied iOS bundle identity (2026-12-02)

At the user's request, changed the iOS Debug and Release bundle identifier to `com.prestonhancock.storied`. This is a separate iOS app identity from `com.prestonhancock.memorycatcher3`: existing app-container data and permission grants are not automatically transferred. The old app must be retained if its data is needed; no migration or deletion was performed.

Evaluation: Xcode project plist lint, parsed Debug/Release identifier checks, and `git diff --check` passed. Simulator builds were attempted both in the sandbox and with escalation, but `xcodebuild` aborted before compilation with exit 134 after reporting an FSEvents/cache-directory failure. Simulator and signed-device builds, provisioning, installation and data migration remain unverified. No personal journal or library permission was accessed.

# Hide weekly spread editing (2026-12-02)

Removed the Edit spread button and weekly editor popover from the week view, along with their unused visibility state. Existing saved page fields remain readable, and the day page editor remains available.

Evaluation: `bash scripts/prepare-ios.sh` passed, including the TypeScript and production web build, and all 29 web tests passed. The updated iOS assets have been prepared; Xcode must rebuild and install the app for the change to appear on a phone. No synthetic-vault UI review or device install was performed, and no personal journal or library permissions were accessed.

# Book cover and page edges (2026-12-02)

Refined the weekly spread with a forest-green cover, layered paper edges, warm facing leaves and a shaded central fold. Colored day sheets and existing controls remain in the spread, including the two-page phone layout. The external Superdesign CLI preflight did not complete in the network-restricted session; the implementation was made in the existing stylesheet.

Evaluation: `npm run package` and `bash scripts/prepare-ios.sh` passed, rebuilding the signed Mac app and refreshing the iOS web assets. SwiftPM reported existing cache and build-system warnings. No synthetic-vault visual review, simulator launch or physical-device installation was performed; page edges, photographs, long text and narrow-screen fit remain visually unverified. No personal journal or library permission was accessed.

# Extra photo corner prints (2026-12-02)

Moved additional day photos visually after the day text and aligned them to the lower corner as small, slightly tilted prints. The extra-photo group remains in normal layout flow to reserve space for text and neighboring days, keeps source-date attribution, and adapts its size for phones.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, and all 29 web tests passed. SwiftPM emitted existing cache and build-system warnings. No synthetic-vault visual review or physical-device installation was performed, so actual fit with multiple photos, long text and narrow screens remains unverified. No personal journal or library permissions were accessed.

# Lead photos as corner prints (2026-12-02)

Changed weekly lead and highlight photos to modest, tilted prints aligned to the day card's lower corner after the text. Photo elements remain in normal flow and preserve the full image. Weekly display uses the corner treatment for existing placement and size overrides; saved settings themselves are retained.

Evaluation: `npm run package` and `bash scripts/prepare-ios.sh` passed, rebuilding the signed Mac app and refreshing iOS assets. SwiftPM emitted existing cache and build-system warnings. No synthetic-vault visual review or physical-device installation was performed; actual fit for multiple photos, video badges, long text and narrow pages remains unverified. No personal journal or library permissions were accessed.

# Hide generic title on single-photo headlines (2026-12-03)

Weekly headline days with exactly one visible photo no longer show the automatic “My day in photos” title. Explicitly saved titles and more specific generated titles remain visible.

Evaluation: `npm run package` passed and rebuilt the signed Mac app. The packaged JavaScript hash matches the production build, `codesign --verify --deep --strict .build/Storied.app` passed, and `git diff --check` passed. SwiftPM emitted existing read-only cache and deprecated build-system warnings. No tests or visual review were run.

# Current week future-day divider (2026-12-03)

Added a subtle accessible rule between today and the following future day when they are adjacent in the current week's displayed order, including when the boundary falls between the book pages. Other weeks and reordered nonadjacent days do not receive a misleading divider.

Evaluation: `npm run package` and `bash scripts/prepare-ios.sh` passed. SwiftPM emitted existing cache and deprecated build-system warnings. No synthetic-vault visual review, simulator launch, or device review was performed; the divider's rendered position remains visually unverified. No personal journal or library permissions were accessed.

# Journal themed navigation icons (2026-12-03)

Replaced the generic Find, Add, Review, and Workshop rail icons with custom forest-green, ivory, and gold illustrations that match the Week journal icon. Other uses of the existing search, plus, calendar, and settings icons are unchanged.

Evaluation: `npm run build` passed, including TypeScript checking and the Vite production build. `git diff --check` passed. No tests or visual review were run.

# Photo descriptions at the bottom of day cards (2026-12-03)

Moved day-card descriptions below the scrapbook photo prints. Photo-led cards now retain their descriptive blurb as a caption below the image, including when the generic single-photo title is hidden. Removed the completed-summary attribution/status line from the individual day header; weekly progress messaging remains available.

Evaluation: `npm run build` and `bash scripts/prepare-ios.sh` passed, including TypeScript checking, Vite production builds and refreshing the iOS bundled web assets. `git diff --check` passed. No synthetic-vault UI review, simulator launch or physical-device review was performed; actual caption fit remains visually unverified. No journal or personal library permission was accessed.


# Photo and summary side-by-side day cards (2026-12-03)

Changed photo-led weekly day cards to pair the lead photo with its summary in two columns, alternating the photo between the left and right edge. Additional photos remain in a strip below. The photo keeps a larger scrapbook-print treatment, and the layout narrows for phone widths while respecting forced-colors mode.

Evaluation: `npm run build`, `npm run package`, and `bash scripts/prepare-ios.sh` passed. The signed Mac app and bundled iOS web assets were refreshed. SwiftPM emitted existing read-only cache and deprecated build-system warnings. No synthetic-vault UI review, simulator launch, or physical-device review was performed; rendered fit remains visually unverified. No personal journal or library permission was accessed.

# Weekly journal timeline (2026-12-03)

Implemented the user-approved Superdesign direction: weekly summary above a chronological list of days, up to four date-associated photo or video previews with daily summaries, week navigation, search and Workshop, and a floating Add memory action. A day opens its original memories and media. Native storage remains authoritative. The current working source was archived in `.backups/storied-working-2026-12-03.tar.gz` before redesign.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, all 29 existing web tests, and `git diff --check` passed. SwiftPM emitted existing user-cache and deprecated build-system warnings. The synthetic browser review could not run because the browser access host was unavailable; visual layout, interactions, and physical-device behavior remain unverified. No personal journal or library permissions were accessed.

# Daylight-inspired weekly journal (2026-12-03)

Adapted the supplied Daylight reference to the existing weekly view with a soft ivory surface, forest green headings, a decorative landscape, rounded summary and timeline cards, and a connected line of daily entries. The weekly summary, date navigation, actual media previews, search, Workshop and Add memory remain connected to existing Storied actions and native data. The reference's location and health collection claims were not introduced.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, all 29 existing web tests and `git diff --check` passed. SwiftPM emitted its existing cache and deprecated build-system warnings. Interactive synthetic-vault visual review and physical-device review were not performed; the browser host was unavailable in the preceding preview attempt. No personal journal or library permissions were accessed.

# Consistent journal theme and home image (2026-12-03)

Extended the home page's ivory, forest and soft green styling to the journal reader, memory composer, Workshop, navigation, search and review drawers, controls, and cards. Replaced the simple sunset graphic with a locally bundled generated still-life image of a journal, pen and eucalyptus. The image and fonts require no external network at runtime.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, all 29 existing web tests, and `git diff --check` passed; the image is present in the production web assets. SwiftPM reported existing cache and deprecated build-system warnings. Synthetic-vault visual review and device review remain unperformed; the browser host was unavailable during the preceding review attempt. No personal journal or library permissions were accessed.

# iPhone calendar and glass navigation (2026-12-03)

Implemented the approved iPhone direction in the existing React/native architecture: a month calendar marks days containing saved journal entries and opens past or current dates; the day view returns to its originating journal or calendar and places originals and media before the composer. On iPhone, a SwiftUI navigation bar uses native Liquid Glass on iOS 26 or later and regular system material on older versions. Navigation commands reach the existing trusted bundled page, which reports the active page and editing/modal state. The existing search, settings, Add drawer, summary sources and authoritative native storage remain in use. Calendar photo thumbnails are not included in this slice.

Evaluation: `npm run test:web` passed all 29 existing tests, `git diff --check` passed, and an iOS 27.2 simulator Debug build succeeded with signing disabled. The final build installed and launched on a newly created empty iPhone 18 Pro simulator (Storied Synthetic Review); simulator UI access was unavailable through the computer-use host, so navigation, glass rendering, keyboard, VoiceOver, data editing, media playback and interaction have not been visually evaluated. No personal journal or library permissions were accessed; physical-device signing and installation remain unverified. No phase completion is claimed.

# Calendar-first opening page (2026-12-03)

Replaced the welcome quote panel with a seven-day journal calendar. It marks saved days, days with no memories, upcoming days, and the current day; selecting a date scrolls to its journal entry. While the week loads, dates show a checking state instead of an incorrect empty state. Reused the bundled forest-green journal still life in the calendar panel, removed the unused welcome-image styles, and refined the shared app background with quiet forest and paper tones.

Evaluation: `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. The signed Mac app and iOS web assets were refreshed; the built CSS matches across the web, Mac, and iOS bundles. SwiftPM emitted existing read-only cache and deprecated build-system warnings. No synthetic-vault visual review, simulator launch, or device review was performed. No personal journal or library permission was accessed.

# Settings and Search spacing with date filters (2026-12-03)

Reworked Settings spacing into consistently padded cards and simplified its page and navigation title. Cleaned the Search drawer into evenly spaced query, scope, range, and result groups. Added Any time, This week, This month, This year, and custom date ranges. Date bounds now travel through the typed bridge and are applied natively before ranking limits, for both semantic results and on-device text-match fallback. Invalid custom ranges are reported without running a query.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM emitted existing read-only cache and deprecated build-system warnings. The signed Mac app and iOS web assets were refreshed. No synthetic-vault visual review, simulator launch, or device review was performed. No personal journal or library permission was accessed.

## Individual-day summary and source layout (2026-12-03)

Individual-day pages now omit the generic headline when no day summary or saved title exists. When present, the summary remains at the top, followed by a tighter list of original memories and uploaded originals, then Photos, Calendar and Weather. Empty connected source sections use the compact text “Nothing recorded for this day.” Disconnected Photos and Calendar remain clearly labeled as unavailable. Weather location controls are tucked into a collapsed disclosure so an empty day stays compact, while weather lookup errors remain visible.

Evaluation: `git diff --check` and `npm run build` passed (TypeScript check, Vite production build and asset finalization). No tests were added or run. No synthetic-vault UI review or iPhone simulator review was performed. Full Xcode and the iPhone simulator remain unavailable in the current toolchain, as recorded above; native rendering and device behavior remain unverified. No personal journal, Photos/Calendar permission, or device data was used. No project phase completion is claimed.

# On-demand weather location search (2026-12-03)

Replaced always-visible weather city fields with a `Set new default` action in Settings and a `Change location` action on each day. Pressing either reveals a place search and selectable matches; days inherit the saved default until an explicit day override is chosen, and overrides can return to the default. The native app stores the default place in its SQLite-backed preferences; browser preview retains its separate local preference.

Evaluation: `git diff --check` passed and source references were reviewed. Automated build/tests and visual review were not run in this slice. No personal journal, Photos/Calendar permission, or device data was accessed. No project phase completion is claimed.

# Add and Search as full pages (2026-12-03)

Changed the Add and Search navigation destinations from sliding drawers to full journal pages. The native navigation bridge still selects the `add` and `find` destinations; the web tool rail uses the same pages. Moved the existing memory composer, media capture, consent control, search scope, date-range filters, and results into those page layouts. The separate Review drawer remains available from Calendar.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. The signed Mac app and iOS web assets were refreshed. SwiftPM emitted read-only cache and deprecated build-system warnings. No synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or library permission was accessed. No phase completion is claimed.

## User-selectable app color palettes (2026-12-03)

Settings now offers Quiet Grove, Morning Pages, Fireside, and Berry & Paper with named swatches, short descriptions, and an immediate selected state. The choice is stored as an app appearance preference in the bundled web view and applied at the app root so the week, calendar, day, settings, and shared controls use the same palette. High-contrast system colors remain available in forced-colors mode. The default is Quiet Grove; journal data and native storage are unchanged.

Evaluation: `git diff --check` and `npm run build` passed (TypeScript check, Vite production build, and asset finalization). No tests were added or run. No simulator visual review was performed; the full Xcode/device limitation remains as previously recorded. No personal journal or source permission was used. No project phase completion is claimed.

## Home week calendar opens individual days (2026-12-03)

The seven day tiles in the home page’s “Week at a glance” calendar now open the selected date’s individual day page through the existing navigation and draft-save flow. Their accessibility label now describes opening the day page; navigation controls are disabled while the app is busy or page editing is active.

Evaluation: `git diff --check` passed and the changed handler was inspected. `npm run build` was attempted but is currently blocked by TypeScript errors elsewhere in `apps/web/src/App.tsx`: unused page-edit symbols and stale `allowsAI` props/state on two `MediaComposer` instances. Those errors are outside the calendar-tile handler. No tests, personal data, or source permissions were used. No phase completion is claimed.


## Higher-contrast color palettes (2026-12-03)

Added Space, Jungle, and Beach palettes to Settings, each with a distinct, more colorful set of swatches and coordinated app-wide theme colors. Palette selection continues to use the existing appearance preference; journal content and native storage are unchanged.

Evaluation: `git diff --check` passed. `npm run build` was attempted but remains blocked by existing TypeScript errors in `App.tsx`: unused `cardStyles` and missing `setPageEditNotice` references. No tests or visual review were performed. No personal journal or source permissions were used. No project phase completion is claimed.


## Individual-day edit control and composer title (2026-12-03)

Removed the individual-day “Edit page” control and its editing popover from the day view, including the now-unused toolbar state and day-layout editing controls. The memory composer heading now displays the selected date. Previous and next day navigation remains at the top of the page.

Evaluation: `git diff --check` passed and the affected JSX/CSS was inspected. No build or tests were run; no synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or source permission was accessed. No phase completion is claimed.

## Symbol-only capture actions (2026-12-03)

Replaced the visible “Dictate text”, “Record audio”, “Record video”, and “Upload a file” labels in the Add to this day composer with microphone, waveform, video-camera, and paperclip symbols. The recording controls use stop and close symbols as well. Icon-only controls retain descriptive VoiceOver labels and tooltips, and use circular glass styling on the native iPhone interface. This follows Apple Journal's distinct audio and media actions and Day One's direct media-action pattern.

Evaluation: `git diff --check` and `npm run build` passed (TypeScript check, Vite production build, and asset finalization). No tests were added or run. No simulator visual review was performed; icon clarity at device scale remains unverified. No personal journal or capture permissions were accessed. No project phase completion is claimed.

## Semantic indexing for saved text and media (2026-12-03)

Expanded the local semantic index to cover saved text entries, uploaded-media filenames, transcripts and visual-analysis text, plus cached connected Photos clues and Calendar event text. Search rebuilds missing or stale local vectors, and Find checks older uploaded media and retries missing visual analysis or transcription. Connected Photos previews are analyzed on-device; revoked Photos or Calendar access disables those cached sources in search. On-device speech recognition remains first; when OpenAI summaries are enabled, audio-only recordings up to 25 MB can fall back to OpenAI transcription. Uploaded image/video descriptions continue to use OpenAI only when Image Understanding is enabled; video visual analysis samples up to three frames. Original files remain the authoritative media.

Evaluation: `swift build` passed in `packages/JournalServices` and `apps/apple`; `npm run build` and `git diff --check` passed. No tests or visual review were performed. No personal journal or source permissions were accessed. Remote OpenAI flows were not exercised with a key, and connected-library behavior was not validated against a synthetic vault or device. No project phase completion is claimed.

## AI memory interviewer: first implementation slice (2026-12-03)

Added “Help me remember” on uploaded photos, connected Photos, and connected Calendar events. Interviews use the on-device Foundation Models provider when available; otherwise the app explains that the feature is unavailable. The interviewer asks one question at a time, keeps answers temporary, supports skip/stop/discard and review editing, and only stores the answer-only recollection after explicit save. The native bridge revalidates source access and revision before save; SQLite stores the selected source reference and revision atomically with the new entry. Saved recollections are added to local semantic search. No new permission prompts or hosted AI calls are made in the interview flow.

Evaluation: `npm run build`, `swift build` in `packages/JournalServices`, and `swift build` in `apps/apple` passed; `git diff --check` passed. No automated tests or synthetic-vault acceptance scenarios were run. No personal journal, Photos/Calendar permission, or device data was accessed. The macOS build does not confirm runtime availability of Apple Foundation Models on supported hardware/OS versions; simulator and visual behavior remain unverified. This slice does not claim phase completion.

## Show summary sources only for a substantive day summary (2026-12-03)

The day page now shows “View summary sources” only when the completed summary has detail and the day contains a written memory, uploaded media, or analyzed photo clues. This hides the control for invitation placeholders and count-only photo inventory summaries created from context such as weather plus a photo count.

Evaluation: `npm run build` and `git diff --check` passed. No tests or visual review were run; no personal data or source permissions were accessed.

## Larger photo groups in Your Memories (2026-12-03)

Photo-only groups in the weekly Your Memories feed now use the full card width for one or two images, with Add Context alongside the group date and count. Groups of three or more use a collage with the lead image spanning the larger area. On narrow screens, single-photo groups keep their full-width layout. Add Context is offered only when the group contains an eligible photo.

Evaluation: `npm run build` and `git diff --check` passed. No synthetic-vault visual review was performed; no personal library or permissions were accessed.

## Light, Beige, and Dark app themes (2026-12-03)

Replaced the five colorful palettes with three consistent appearance choices: Light, Beige, and Dark. Updated the shared color tokens and dark-surface controls so the journal views, settings, interview dialog, and summary-source panel follow the selected theme. Theme selection still persists locally. Existing Midnight Library choices migrate to Dark; the previous Sunlit Studio default migrates to Beige, and the remaining legacy color themes migrate to Light.

Evaluation: `npm run build` and `git diff --check` passed. No visual review was run; no external design service or personal data was used.

# Reflection prompts and entry templates (2026-12-03)

Implemented distinct user-authored reflection prompts and entry starter templates. Settings supports create, edit, and delete for custom templates; the Add composer offers built-in examples and saved templates. Selecting a prompt displays it separately and does not change journal content. Applying an entry starter appends it to the unsaved draft; existing saved entries are not modified. Native SQLite owns the custom templates, the bridge validates typed operations, and optimistic revisions protect edits/deletes. SQLite snapshot backups include the new template table. AI summary/model prompts remain a separate code-owned concern.

Evaluation: `npm run build`, `swift build` in `packages/JournalServices`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM reported read-only cache and deprecated build-system warnings. No tests, synthetic-vault UI review, simulator launch, or physical-device review were performed; native interaction and backup round-trip remain unverified. No personal journal or library permission was accessed. No project phase completion is claimed.

# Fade future dates on the home calendar (2026-12-03)

Added an upcoming-date class independent of the calendar's loading state and reduced those day cards to 70% opacity. Today and past dates are unchanged, and forced-colors mode keeps full opacity for readability.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. The Mac app and iOS web assets were refreshed. SwiftPM emitted read-only cache and deprecated build-system warnings. No simulator or device visual review was performed. No personal journal or library permissions were accessed.

## Recently Deleted moved to its own Settings screen (2026-12-03)

Replaced the inline Recently Deleted item list with a compact Settings card and a “View Recently Deleted” action. Opening it shows a dedicated screen with a Settings back control; the deleted-memory list is fetched only when that screen opens. Restore controls, expiry dates, and the seven-day recovery window remain available there.

Evaluation: `git diff --check` and `npm run build` passed (TypeScript check, Vite production build, and asset finalization). No tests or simulator UI review were performed. No journal data or permissions were accessed. No project phase completion is claimed.


## Phone navigation pinned to the top (2026-12-03)

Moved the phone tab bar to a full-width fixed strip at the top edge, with a softly translucent paper background, blur, and iOS safe-area spacing. Removed the bottom-bar page reserve and repositioned mobile drawers below the new navigation. Desktop navigation is unchanged.

Evaluation: `git diff --check` passed and the mobile CSS cascade was inspected. No build or tests were run; no synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or source permission was accessed. No phase completion is claimed.

# Remove the individual-day reader banner (2026-12-03)

Removed the Calendar/Journal back link and “Read & write” label from the top of individual day pages, along with their unused styles. The day content remains unchanged; the existing app navigation continues to provide page switching.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM emitted warnings because its user cache directories are read-only and about the deprecated native build system. No simulator or physical-device visual review was performed. No journal data or permissions were accessed.


## Settings reorganized by purpose (2026-12-03)

Grouped the settings page into Features (Photos, Calendar, Weather), AI Features (OpenAI API key, summaries, summary style, image understanding), and System Settings (color palette, Recently Deleted). Kept writing templates, backups, and cross-device sync available in a separate Journal & device group. Existing controls and permission behavior are unchanged.

Evaluation: `git diff --check` passed and the component structure/accessibility labels were inspected. No build or tests were run; no synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or source permission was accessed. No phase completion is claimed.

# Refine upcoming-day fade and original-memory calendar status (2026-12-03)

Reduced upcoming day-card opacity from 70% to 58%, retaining full opacity in forced-colors mode. The week calendar now labels statuses as original memories saved, no original memories, and upcoming. Native `journal.listDays` explicitly counts saved journal entries and deliberately added media only; generated summaries and connected-library context are excluded.

Evaluation: `npm run package` (including TypeScript/Vite production build and Swift package build), `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM reported read-only cache and deprecated build-system warnings. No simulator or physical-device visual review was performed. No journal data or permissions were accessed.

## Weekly Your Memories feed (2026-12-03)

Replaced the week page's individual day cards under “Your days” with a unified “Your Memories” feed. The feed includes original text memories, uploaded photos/audio/video, and connected Photos previews for available photos and videos. Each item shows its day and capture time and opens its associated day page. Text memories receive a short derived headline and a concise source based summary. Items sort newest to oldest using their creation timestamps, with day as a fallback. The feed uses the app's selected palette and responsive phone layout; it does not change native storage or request permissions.

Evaluation: `npm run build` (TypeScript check, Vite production build, and web asset finalization) and `git diff --check` passed. No tests were run. No synthetic vault or simulator visual review was performed; video playback remains on the individual day page. No personal journal or library permission was accessed. No project phase completion is claimed.


## Settings control alignment (2026-12-03)

Aligned settings labels and actions into compact rows with a larger left inset. Photos, Calendar, Summaries, and Image Understanding place their toggle directly beside the label and let the info control sit at the far edge; controls wrap when a row runs short on space. Weather, Summary style, Color palette, OpenAI key, and Recently Deleted now place their primary action alongside the title when space permits. The OpenAI key actions move below the title when both replace and remove actions are present.

Evaluation: `git diff --check` passed and responsive selectors and component structure were inspected. No build or tests were run; no synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or source permission was accessed. No phase completion is claimed.

# Add high-contrast app themes (2026-12-03)

Added Sunlit Studio, a brighter blue, persimmon, and gold palette, and Midnight Library, a full dark evergreen treatment with light text and brass accents. The dark theme covers navigation, reading surfaces, memory cards, settings, search, forms, and the calendar. Renamed the Settings control to “App theme” and “Choose theme”; the existing local preference persists the selection.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM reported read-only cache and deprecated build-system warnings. No simulator or device visual review was performed. No journal data or permissions were accessed.


## Uniform settings button highlights (2026-12-03)

Applied a consistent fine white top highlight and soft shadow to settings buttons, including toggles, picker actions, theme choices, and recently deleted controls. Increased the inset for setting labels and moved the View Recently Deleted action below its heading. Forced-colors mode retains system outlines.

Evaluation: `git diff --check` passed and button selectors/component order were inspected. No build or tests were run; no synthetic-vault visual review, simulator launch, or physical-device review was performed. No personal journal or source permission was accessed. No phase completion is claimed.

## Group nearby weekly photos and add context (2026-12-03)

Grouped photo and video memories from the same day when their capture times are within three hours of the adjacent image. The group stays in the newest-first feed based on its latest capture time and opens that day. Each group offers “Add context,” which opens the existing selected-photo interviewer; its answers remain reviewable and are saved only after explicit confirmation. Removed generic connected-photo captions and repeated photo labels.

Evaluation: `npm run build` (TypeScript check, Vite production build, and web asset finalization) and `git diff --check` passed. No tests or simulator visual review were performed. No personal journal or library permission was accessed. No project phase completion is claimed.

# Curate the app theme collection (2026-12-03)

Removed the original seven palettes and kept Sunlit Studio and Midnight Library. Added Plum Velvet, Citrus Press, and Ocean Glass, leaving five distinct themes. New installs default to Sunlit Studio; saved keys for retired themes safely fall back there. The dark evergreen theme remains available.

Evaluation: `npm run build`, `npm run package`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. SwiftPM reported read-only cache and deprecated build-system warnings. No simulator or device visual review was performed. No journal data or permissions were accessed.

## Simplify At a Glance memory indicators (2026-12-03)

At a Glance now shows one filled dot only on dates with saved original memories; dates without saved originals have no dot. The legend contains only the saved-memory dot and label. Removed visible upcoming status/dashed styling while retaining the existing translucency on future dates. Screen-reader labels still distinguish days with saved originals from days without them.

Evaluation: `git diff --check` passed. `npm run build` is blocked by the missing `apps/web/src/palettes.ts`, which is still imported by `App.tsx` and `WorkshopSettings.tsx`; TypeScript reports this unrelated module resolution error and a dependent implicit-any error in `WorkshopSettings.tsx`. No tests were run. No simulator visual review, personal journal access, or source permission was used. No project phase completion is claimed.

# Keep the weekly date title on one line (2026-12-03)

Made the weekly date-range title non-wrapping and responsive. On narrow phones, the week controls move below the date title so the title can use the full row while staying on one line.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. `npm run package` reached Swift compilation but failed in `WritingPromptGenerator.swift` with a Swift compiler diagnostic-generation error at `GenerationOptions(samplingMode: .random, maximumResponseTokens: 500)`; this is outside the date-title change. No simulator or device visual review was performed. No journal data or permissions were accessed.

## Simplify app themes to light, beige, and dark (2026-12-03)

Replaced the five-theme collection with Light, Beige, and Dark options. The Settings theme picker continues to render from the palette definitions. New installs default to Light; existing selections migrate to a suitable surviving palette (Midnight Library to Dark, Sunlit Studio to Beige, and the remaining retired palettes to Light). Shared dialog and summary-source surfaces now use palette tokens so they follow the selected theme.

Evaluation: `npm run build` (TypeScript check and Vite production build) and `git diff --check` passed. No tests or visual review were performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Keep the iPhone add button above navigation (2026-12-03)

Moved the floating plus button above the native iPhone bottom navigation bar and retained bottom safe-area spacing. This corrects the native-specific offset that placed it underneath the overlaid bar.

Evaluation: `npm run build` and `git diff --check` passed. No simulator or device visual review was performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Align settings rows and refine switches (2026-12-03)

Changed settings feature rows to a balanced three-column layout: feature name/status on the left, an animated track-and-thumb switch at the right, and the info button at the far right. Removed extra left padding that pushed the settings content off-center. Switches preserve a 44-point minimum touch target and have explicit forced-colors styling.

Evaluation: `npm run build` (TypeScript check, Vite production build, and web asset finalization) and `git diff --check` passed. No tests or simulator visual review were performed. No journal data or permissions were accessed. No project phase completion is claimed.

# Simplify search defaults and add voice search (2026-12-03)

Search now starts with Everything and Any time; scope and date controls are behind “Expanded search,” with an active-filter summary when collapsed. Added an explicit microphone control that uses the existing native on-device dictation bridge, streams recognized text into the search query, and supports finish or discard. The browser preview explains that voice search requires the native app. Custom date controls remain inside expanded search.

Evaluation: `bash scripts/prepare-ios.sh` (including TypeScript check and Vite production build) and `git diff --check` passed. No tests or simulator/device review were performed. Voice permission and dictation behavior were not exercised; no journal data or source permissions were accessed. No project phase completion is claimed.


## More specific automatic image understanding (2026-12-03)

Expanded the on-device Apple model and optional OpenAI image prompts to capture specific objects, appliances, signs, architecture, recognizable public landmarks, and distinctive clothing/costumes. High-confidence names are stated plainly; uncertain identifications use a `Review suggested:` line that is surfaced in uploaded-media details, connected-photo details, and the weekly photo feed. Basic Vision/OCR-only fallback now explicitly asks users to review exact landmark/object names. Increased model input sizing to 1536 pixels and output room for fuller descriptions. Connected Photos stay on-device; their bounded PhotoKit rendition is now 768 pixels and the visual-analysis cache version forces refreshed analysis of previews when they are next loaded. No new permission is requested and no GPS is used.

Evaluation: `git diff --check` passed and prompt, cache-version, and UI review-marker paths were inspected. No build, tests, synthetic-vault visual review, device run, or live image-model inference was performed. Existing uploaded media with saved analysis still needs the existing Analyze again action to receive the expanded description. No personal journal or library access was used. No phase completion is claimed.

## Enlarge the home week date without wrapping (2026-12-03)

Scaled the weekly date range title from the available date-column width using container-relative sizing, with a larger 44px cap and tighter tracking. It stays on one line and grows as far as the header space allows; the week controls keep their existing placement behavior.

Evaluation: `npm run build` (TypeScript check, Vite production build, and web asset finalization) and `git diff --check` passed. No simulator visual review was performed. No journal data or permissions were accessed. No project phase completion is claimed.

# Add an original-memory streak beside Week at a Glance (2026-12-03)

Added a compact counter next to Week at a Glance. It counts consecutive calendar days with at least one saved original memory across the full journal, not just the visible week; if today is still empty, yesterday can anchor the current streak. The source day counts include saved journal entries and deliberately added media, excluding generated summaries and connected-library context.

Evaluation: `npm run build`, `bash scripts/prepare-ios.sh`, and `git diff --check` passed. No tests or simulator/device visual review were performed. No journal data or permissions were accessed. No project phase completion is claimed.

## Improve dictate recovery and prompt variety (2026-12-03)

Dictation now reports an empty recognition result as an error, finalizes partial recognized text when recognition fails, restores the original selection when no speech was recognized, and cancels the native listener if polling loses its bridge connection. Writing inspiration now draws from a shuffled deck of 36 distinct topic angles without immediate repeats during the app session, adds a fresh variation cue on each request, and asks the model for specific, less conventional prompts.

Evaluation: `npm run build`, `swift build --package-path apps/apple`, and `git diff --check` passed. No tests, microphone/Speech permission exercise, device dictation, or live model request were performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Make Add Context a small optional suggestion dialog (2026-12-03)

Replaced the automatic multi-question interview with a compact “Add context to this …” dialog. The user can enter context directly or explicitly request one AI suggestion before saving. Added a lightweight native source-validation call so manual context does not require an AI provider. Add Context now supports eligible uploaded photos, videos, and audio, plus connected photos and videos; the interviewer receives only approved textual clues or transcripts, never original media bytes.

Evaluation: `npm run build`, `swift build --package-path apps/apple`, and `git diff --check` passed. No tests or synthetic-vault visual review were performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Connected Photos visual-model opt-in and fallback repair (2026-12-03)

Added a separate off-by-default OpenAI setting for connected Photos, because the existing Image understanding switch only covered uploaded media. When explicitly enabled, a sync of the currently viewed week sends only the bounded PhotoKit preview images already loaded by Storied (up to 12 per day), never full-resolution originals; a separate analysis-cache version forces those previews to be described with the selected provider. OpenAI API failures on both uploaded media and connected previews now try Apple's on-device image model before falling back to basic Vision labels/OCR, and uploaded-media job status distinguishes Apple fallback from Vision-only output.

Evaluation: `npm run build`, `swift build --package-path packages/JournalServices`, `swift build --package-path apps/apple`, and `git diff --check` passed. No tests, live OpenAI request, Photos permission, personal-library access, device run, or image-quality review was performed. The new connected-Photos consent remains off until enabled in Settings. No phase completion is claimed.

## Compact the new memory composer and collapse AI inspiration (2026-12-03)

Changed AI writing help to a collapsed-by-default optional control. Expanding it offers separate inspiration and template generation actions; results are added to the unsaved memory only after an explicit action. Tightened the Add page header, date field, editor, media controls, and save row so text, dictation, audio/video recording, and attachments are visible together on typical phone screens without scrolling.

Evaluation: `npm run build` (TypeScript check and Vite production build) and `git diff --check` passed. No tests or synthetic-vault visual review were performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Front-camera video preview with explicit start (2026-12-03)

Video capture now requests the user-facing camera when the user taps Record video, then displays a live preview without recording. The user starts capture with a separate Start video action; microphone access is requested only at that point. Cancel, backgrounding, or leaving the composer stops preview tracks. Recorded media still goes through the existing native save pipeline. Updated iOS camera and microphone permission descriptions to match the new flow.

Evaluation: `npm run build`, `plutil -lint apps/apple/Info-iOS.plist`, and `git diff --check` passed. Xcode 27.2 is installed, but `xcrun simctl list devices booted` could not connect to CoreSimulatorService or discover a runtime. No iPhone camera, microphone prompt, recording, or playback was exercised on a simulator or physical device. No personal journal or library permission was accessed. No project phase completion is claimed.

## Summary retry and provider guidance (2026-12-03)

Summary retry now changes a dedicated retry token, causing the summary hook to start a fresh native job rather than only reloading source revisions. When Apple Intelligence is unavailable and OpenAI summaries are disabled, the failure panel now explains that Image understanding is a separate setting, describes the text-sharing/cost implication of the Summaries setting, and links directly to AI Settings. If no key is configured on this device, it says so.

Evaluation: `npm run build` (TypeScript check, Vite production build and web-asset finalization) and `git diff --check` passed. No tests, live model request, personal data, or device UI review was performed. No phase completion is claimed.

## Forest Field Notes theme direction (2026-12-03)

Reworked the existing default Light palette in place as Forest Field Notes, so users already on that palette get the update without changing their saved selection. The app now uses forest green, warm ivory, sage and brass across the main surfaces; the weekly spread has a coordinated green cover, warm page and gutter, and eight palette-aware paper-sheet treatments. Beige and Dark remain available and use matching book/sheet colors. Saved journal content, native storage, and permissions are unchanged. Archived the pre-change `palettes.ts` and `app-theme.css` in `.backups/theme-before-forest-field-notes-2026-12-03/` for direct restoration.

Evaluation: `npm run build` (TypeScript check, Vite production build, and web asset finalization) passed. A synthetic-vault UI review and device visual review were not performed; no journal data or permissions were accessed. No project phase completion is claimed.

## Broaden memory prompt perspectives (2026-12-03)

Expanded the rotating prompt topics and model guidance to span feelings, people involved, what happened before and after, highlights, favorite or difficult parts, best moments, and memorable quotes alongside sensory and overlooked details. The wording asks these questions without assuming a particular emotion, relationship, or positive experience. Restricted inline-video playback configuration to iOS after the Swift package build exposed that the WebKit property is unavailable on macOS.

Evaluation: `swift build --package-path apps/apple` and `git diff --check` passed. No tests or live model generation were performed. No personal journal or source permission was accessed. No project phase completion is claimed.

## Plain-language photo descriptions and swipeable galleries (2026-12-03)

Updated Apple and OpenAI image prompts to use direct, non-poetic language, identify visible content and likely setting, and allow a clearly labeled, evidence-based “Likely:” activity inference without asserting it as fact. Replaced the connected Photos day grid with a large, single-image gallery, added a swipeable gallery for uploaded photos on the individual day page, and grouped each day's weekly photos/videos into a large carousel. Added touch swipes, keyboard left/right navigation, previous/next controls, position counts, and preserved source-link targeting for connected and uploaded photos.

Evaluation: `npm run build`, `swift build --package-path packages/JournalServices`, `swift build --package-path apps/apple`, and `git diff --check` passed. No tests, live model request, synthetic-vault visual review, simulator/device visual review, or personal Photos access was performed. No phase completion is claimed.

## Shorter event-focused image descriptions (2026-12-03)

Updated Apple on-device and OpenAI image prompts to target one or two plain sentences about the visible event/activity, setting or location, and people present. Activity guesses must be labeled as likely; identities and relationships remain out of scope, and uncertain notable identifications can still receive a separate review note.

Evaluation: `swift build --package-path packages/JournalServices` and `git diff --check` passed. No tests or live image-model request were performed. No personal photos or permissions were accessed. No phase completion is claimed.

## Open newly captured memories and contain Add date control (2026-12-03)

After a recorded audio/video original is saved, Storied opens that day's memory and focuses the new media item while background transcription or visual analysis continues. Completed dictation is saved as a text memory and opened immediately; interrupted dictation remains in the draft. File attachments keep their existing behavior. Wrapped the Add page date input in a rounded, bounded control so the date stays visually within its container. Also fixed a stale weather location property name that blocked the web TypeScript build.

Evaluation: `npm run build` and `git diff --check` passed. No tests, capture-device review, or synthetic-vault visual review were performed. No personal journal or source permissions were accessed. No phase completion is claimed.

## Short media names and recording path repairs (2026-12-03)

Audio and video attachments now display concise per-day names such as “Audio 1” and “Video 1” in the day view, weekly memory feed, and generated source context; long recorder filenames are no longer shown or included in recording summary evidence. Recording MIME selection now falls back to MP4 when WebKit lacks `MediaRecorder.isTypeSupported`, and the native WKWebView explicitly allows inline playback for the camera preview and saved originals. Fixed native persistence so an excluded memory/recording stays excluded; turning off media inclusion clears derived transcripts/descriptions and their semantic index. Added targeted coverage for numbering, MIME fallback, the media capture-to-save path, and the native WebView configuration.

Evaluation: `npm run build`, `npm run test:web` (30 tests), `npm test` (44 native tests), and a generic iOS device-target `xcodebuild ... CODE_SIGNING_ALLOWED=NO build` passed. Xcode 27.2 is available. CoreSimulatorService could not initialize, and no physical iPhone was connected, so live camera/microphone permission prompts, capture, and playback were not exercised. No personal journal, camera, microphone, Photos, or Calendar data was accessed. No project phase completion is claimed.

## Add Previous day, Next day, and Today controls (2026-12-03)

The individual day header now has Previous day, Today, and Next day buttons. Today returns to the current date; Next day is disabled on today and future dates, and Today is disabled when already viewing today. All three controls use the existing navigation path, so draft persistence and day loading remain consistent.

Evaluation: `npm run build` and `git diff --check` passed. No synthetic-vault visual or device review was performed. No journal data or permissions were accessed. No project phase completion is claimed.

## Consolidate calendar Share more action (2026-12-03)

Moved the Calendar “Share more” action into the day’s Calendar heading and removed it from each event row. On days with one event, the action opens that event directly; on days with multiple events, it first presents a compact picker so the user can choose the event to discuss. The picker closes after selection or when navigating to another day.

Evaluation: `npm run build` was attempted but TypeScript checking is blocked by headline-photo wiring errors in `apps/web/src/App.tsx` and the `MediaAttachment` props (missing `headlinePhotoID`/setter state and unsupported `headlineSelected` prop). `git diff --check` passed. No tests or synthetic-vault, simulator, or device UI review were performed. No journal data or permissions were accessed. No project phase completion is claimed.

## Restore previous Settings row alignment (2026-12-03)

Reverted the compact Settings row alignment: setting labels and descriptions stay together while switches and info controls sit in the right-side columns. Settings groups and available controls remain intact.

Evaluation: `git diff --check` passed. `npm run build` remains blocked by unrelated headline-photo wiring type errors in `apps/web/src/App.tsx`. No visual review was performed. No personal journal or permissions were accessed. No project phase completion is claimed.
