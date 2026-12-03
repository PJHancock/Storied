# Architecture review and modularization

Reviewed 2026-12-02.

## Current shape

- `apps/web` is the presentation layer. `packages/contracts/bridge.ts` is the shared request and response vocabulary. `apps/apple` owns the WKWebView host and platform adapters. `packages/JournalServices` owns native storage, processing and integration services.
- The native bridge is registered by the host for bundled content. React calls typed methods and receives journal records, never SQL or arbitrary vault paths. Native SQLite remains authoritative; browser preview has no production journal adapter.
- `JournalServices` already separates bridge dispatch, backup, media, processing and provider code into files. Keep this package boundary; it matches the product's trust boundary.

## Findings

1. The web source had feature leaf components and presentation rules in the root beside the application controller. The first extraction moves original-memory actions, search result media previews and week-card presentation rules into `src/features/{memories,search,week}`. `App.tsx` now imports these modules. The unused-local compiler check also exposed four unreachable summary-edit handlers, associated stale state, and obsolete React imports; these were removed and `noUnusedLocals` is now part of the standard TypeScript build.
2. `App.tsx` remains the main coupling point. It owns navigation, loading, source refresh, page editing, summaries, search and settings state. Extract complete page flows with their state and actions together; avoid making many small components that each receive a large slice of the entire application state.
3. `JournalStore.swift` combines schema setup, SQLite statement/transaction helpers, and persistence for entries, media, preferences, caches and summaries. This is the largest native storage module. A later refactor can split persistence responsibilities behind the existing store API, but should preserve transactions, revision checks, migration behavior and the current bridge contract.
4. The native host has separate platform/resource connection code. Do not move Photos, Calendar, permission prompts or filesystem access into React.

## Cleanup decisions

- No clearly disposable production source or build files were found. Package manifests and duplicate-looking Swift entry points are both used by Xcode or command-line packaging. Vendored npm archives support the documented offline install. Reports contain historical acceptance evidence.
- Keep `fixtures/figma-review-notes.json` as a synthetic-only review asset; it is not imported by the app. Do not add it to normal journal initialization.
- Do not add a second frontend journal store, generic repository framework, or broad folder reshuffle. Those would increase indirection without improving the current authority or trust boundaries.

## Evaluation

`npm run build` passed after the web extraction (TypeScript check, Vite production build and asset finalization). Native packaging and automated tests were not run for this frontend-only structural change. No synthetic vault, personal journal, source permission or live integration was used.

## Follow-up order

1. Extract the Week, Day and Settings flows from `App.tsx`, carrying cohesive feature state/actions with each flow and leaving a small navigation shell.
2. Split `JournalStore` by persistence concern behind its stable API after mapping transaction and migration dependencies; keep SQLite as the only production source of truth.
3. Add a fixture-loader only when an isolated UI review workflow needs to consume the existing synthetic asset.

These are follow-up opportunities, not acceptance of a completed implementation phase.
