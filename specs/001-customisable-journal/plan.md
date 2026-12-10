# Implementation Plan: Customisable Daily Journal

**Branch**: `claude/project-thread-m43q93` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-customisable-journal/spec.md`

## Summary

A phone journal where the user designs their own daily page out of four field types (yes/no,
single choice, multiple choice, free text), fills it in each day with autosave, can change any
field at any time without losing past answers, browses past days, and sees a daily goal summary.
Built as one cross-platform mobile app (iPhone and Android) with Expo / React Native and
TypeScript, storing everything on the device in SQLite, styled with the user's five-colour palette.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)

**Primary Dependencies**: Expo SDK 58 (React Native 0.88), Expo Router (file-based navigation), expo-sqlite (on-device storage). No UI kit; a small set of in-house themed components.

**Storage**: SQLite on the device via expo-sqlite, with numbered schema migrations run at start-up.

**Testing**: Jest with the `jest-expo` preset and React Native Testing Library for components; repository/domain logic unit-tested against an in-memory SQLite stand-in.

**Target Platform**: iOS and Android phones (portrait), using the platform minimums of Expo SDK 58. Pending the user's confirmation of "both"; the design does not change if they pick one.

**Project Type**: mobile-app (single project, no backend)

**Performance Goals**: Today's page interactive in under 2 s from cold start (SC-006); every tap/keystroke reflected instantly with saves under 100 ms.

**Constraints**: Fully offline; no network access, accounts or analytics (FR-013); text in the palette must meet WCAG AA contrast (4.5:1 for body text).

**Scale/Scope**: One user; tens of fields; a few thousand day entries over years. About 5 screens.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|-----------|-------|--------|
| I. Spec-Driven | Plan traces to spec 001; every module maps to FR-001..FR-016. | Pass |
| II. Small Increments | Stories P1 (fill today), P1 (customise), P2 (history), P3 (goal summary) each ship on their own. | Pass |
| III. Tests Prove Behaviour | Each acceptance scenario gets a Jest/RNTL test; repository tests cover "no past answers lost". | Pass |
| IV. Simplicity | One app, no backend, no ORM, no state library; React state + a thin repository over SQLite. | Pass |
| V. Security & Secrets | No secrets needed; data stays on device; user input validated in the repository layer. | Pass |
| Tech constraints | README gives one setup (`npm install`) and one run (`npx expo start`) command; ESLint + Prettier configured. | Pass |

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
app/                       # Expo app (Expo Router: one file per screen)
├── app/
│   ├── _layout.tsx        # theme + database provider, stack navigator
│   ├── index.tsx          # Today / day page (date param for past days)
│   ├── history.tsx        # month list of days with goal completion
│   ├── customise/
│   │   ├── index.tsx      # list of fields, reorder, add, remove
│   │   └── [fieldId].tsx  # edit one field (label, type, hint, options)
├── src/
│   ├── db/                # open database, migrations, repository (contracts/repository.md)
│   ├── domain/            # types, validation, goal summary, starter fields
│   ├── components/        # FieldInput per type, Toggle, RadioGroup, CheckboxGroup, TextArea
│   └── theme/             # palette tokens, typography, spacing
└── tests/
    ├── unit/              # domain + repository
    └── components/        # screens and field inputs (RNTL)
```

**Structure Decision**: Single mobile project under `app/` so the repository root keeps the Spec Kit
files separate from app code. No backend or shared packages are needed.

## Complexity Tracking

No constitution violations to justify.
