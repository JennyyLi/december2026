# Research: Customisable Daily Journal

## 1. Website framework

- **Decision**: React 19 + TypeScript, built with Vite 8, as a static single-page site with React Router.
- **Rationale**: The user switched the first version to a desktop website (2026-12-10). React + Vite is the most common, best-documented setup, needs no server, and React skills carry over to a later React Native / Expo mobile app ([Vite 8 announcement](https://vite.dev/blog/announcing-vite8)).
- **Alternatives considered**: Next.js (adds server features the app does not need); Expo for web (one codebase for web and phone, but desktop layouts and in-browser SQLite are less mature, so a worse desktop experience now); plain HTML/JS (harder to keep tidy as customisation grows).

## 2. Storage in the browser

- **Decision**: IndexedDB through Dexie 4, with a repository module in front of it; request persistent storage on first run.
- **Rationale**: IndexedDB has no practical size limit for this app and survives browser restarts; Dexie adds simple schema versioning, transactions and queries in a small, widely used library ([Dexie on npm](https://npmjs.com/package/dexie)). Persistent storage stops the browser from clearing the journal when disk space is low.
- **Alternatives considered**: localStorage (about 5 MB limit and synchronous, risky for years of free text); raw IndexedDB (verbose, error-prone upgrades); SQLite in WebAssembly (heavier, needs special server headers).
- **Known risk**: data lives in one browser on one computer. Clearing site data loses it. A "download backup / restore" feature is the natural next step; it is not in the spec for this version.

## 3. Keeping past answers when fields change (FR-008, FR-009)

- **Decision**: Fields and options are never hard-deleted: removal sets `archivedAt`. Each answer stores the field type it was recorded with (`valueType`). Choice answers store option ids, so renames flow to past days; archived options still resolve to their label and are shown as "no longer available".
- **Rationale**: One rule covers "rename shows new name" and "removal keeps past answers"; after a type change, new answers use the new type and old ones render as recorded.
- **Alternatives considered**: Snapshot the whole field into every day (duplicates data, renames would not flow back); versioned fields table (more complex than needed).

## 4. Autosave and multiple tabs

- **Decision**: Toggles and choices save on click; free text saves 500 ms after the last keystroke and on blur. Dexie's `liveQuery` refreshes a page when another tab changes the same day.
- **Rationale**: Meets FR-006 and the two-tabs edge case.

## 5. Theme and accessibility

- **Decision**: Palette roles: page background off-white #EBE7DF; text and headers deep forest #11260B; primary buttons and "on"/checked states terracotta #DA7F51 with #11260B text/icons; goal progress and secondary accents sage #849367; cards and selected rows blush #EBC8BC.
- **Rationale**: Measured contrast: #11260B on #EBE7DF 13.0:1, on #EBC8BC 10.4:1, on #DA7F51 5.5:1, on #849367 4.9:1, all AA. White on #DA7F51 (2.9:1) and #849367 (3.3:1) fails, so those carry dark text. Terracotta (2.4:1) and sage (2.7:1) on off-white are below the 3:1 for control outlines, so outlines and focus rings use #11260B. A unit test checks these ratios.
- **Layout**: centred column up to about 720 px wide for the day page; Customise uses a two-pane layout (field list left, editor right) on wide windows and stacks below 900 px. Everything reachable by keyboard; Space toggles, arrow keys move between radio options.

## 6. Testing

- **Decision**: Vitest + React Testing Library + `fake-indexeddb` for unit and component tests; Playwright (Chromium) for end-to-end quickstart scenarios.
- **Rationale**: Every acceptance scenario runs fast without a real browser, with a few end-to-end checks of the real thing (Principle III).

## 7. Reordering

- **Decision**: Up/down buttons (keyboard accessible) for v1; drag-and-drop later.

## 8. Hosting

- **Decision**: Run locally with `npm run dev` for now. Because it is a static site, it can later be put on any static host (for example GitHub Pages) with no code changes; that is a separate decision for the user.
