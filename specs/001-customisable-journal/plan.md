# Implementation Plan: Customisable Daily Journal

**Branch**: `claude/project-thread-m43q93` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-customisable-journal/spec.md`

## Summary

A journal website, used in a desktop browser, where the user designs their own daily page out of
four field types (yes/no, single choice, multiple choice, free text), fills it in each day with
autosave, can change any field at any time without losing past answers, browses past days, and
sees a daily goal summary. Built as a single-page React + TypeScript app (Vite) that stores
everything in the browser's own database (IndexedDB), with no server or account, styled with the
user's five-colour palette. The journal rules live in a framework-free `domain/` layer so the
later iPhone/Android app can reuse them.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)

**Primary Dependencies**: React 19, Vite 8 (dev server and build), React Router (three routes), Dexie 4 (IndexedDB wrapper). No UI kit; a small set of in-house themed components with plain CSS modules.

**Storage**: IndexedDB in the user's browser via Dexie, with versioned schema upgrades. Browser asked for persistent storage (`navigator.storage.persist()`) so the journal is not evicted.

**Testing**: Vitest + React Testing Library (jsdom) with `fake-indexeddb` for repository and component tests; Playwright for a few end-to-end checks of the quickstart scenarios in Chromium.

**Target Platform**: Desktop web browsers, current versions of Chrome, Edge, Safari and Firefox; layout designed for 1024 px wide and up, still usable down to about 600 px. Mobile app is a later phase.

**Project Type**: web application, frontend only (static site, no backend)

**Performance Goals**: Today's page usable within 2 s of opening the site (SC-006); every click/keystroke reflected instantly with saves under 100 ms.

**Constraints**: Works offline once loaded; no network calls, accounts or analytics (FR-013); WCAG AA contrast and full keyboard use.

**Scale/Scope**: One user; tens of fields; a few thousand days over years. Four screens.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|-----------|-------|--------|
| I. Spec-Driven | Plan traces to spec 001; every module maps to FR-001..FR-016. | Pass |
| II. Small Increments | Stories P1 (fill today), P1 (customise), P2 (history), P3 (goal summary) each ship on their own. | Pass |
| III. Tests Prove Behaviour | Each acceptance scenario gets a Vitest/RTL test; repository tests cover "no past answers lost". | Pass |
| IV. Simplicity | Static site, no backend, no state library; React state + a thin repository over IndexedDB. Dexie justified in research §2. | Pass |
| V. Security & Secrets | No secrets; data stays in the browser; input validated in the repository layer. | Pass |
| Tech constraints | README gives one setup (`npm install`) and one run (`npm run dev`) command; ESLint + Prettier configured. | Pass |

Post-design re-check (after Phase 1): still passing. No complexity exceptions.

## Project Structure

### Documentation (this feature)

```text
specs/001-customisable-journal/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── repository.md    # storage interface the screens use
│   └── ui-screens.md    # screens, navigation and behaviour contract
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
web/                       # the desktop website (Vite + React)
├── index.html
├── src/
│   ├── main.tsx           # router, theme, database start-up
│   ├── pages/
│   │   ├── DayPage.tsx        # Today, or /day/:date for past days
│   │   ├── HistoryPage.tsx    # month calendar with goal completion
│   │   ├── CustomisePage.tsx  # list of fields: add, reorder, remove, restore
│   │   └── FieldEditor.tsx    # edit one field (side panel on Customise)
│   ├── domain/            # types, validation, goal summary, starter fields (no React, no browser APIs)
│   ├── db/                # Dexie database, schema versions, repository (contracts/repository.md)
│   ├── components/        # Toggle, RadioGroup, CheckboxGroup, TextArea, FieldCard, Layout
│   └── theme/             # palette tokens, typography, spacing (CSS variables)
└── tests/
    ├── unit/              # domain + repository
    ├── components/        # pages and field inputs (RTL)
    └── e2e/               # Playwright quickstart scenarios
```

**Structure Decision**: Single frontend project under `web/` so the repository root keeps the Spec
Kit files apart from app code and leaves room for a later `mobile/` app that imports `domain/`.

## Complexity Tracking

No constitution violations to justify.
