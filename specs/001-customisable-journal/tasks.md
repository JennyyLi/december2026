---
description: "Task list for the customisable daily journal website"
---

# Tasks: Customisable Daily Journal

**Input**: Design documents from `specs/001-customisable-journal/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (repository.md, database.md, ui-screens.md), quickstart.md

**Tests**: Included. The plan (Constitution Check, principle III) requires a test for every acceptance criterion, and row-level-security tests for privacy.

**Organization**: Tasks are grouped by user story so each story can be built and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story the task belongs to (US1–US4)
- Paths follow plan.md: website in `web/`, backend configuration in `supabase/`

---

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create the Vite + React 19 + TypeScript (strict) project in `web/` with `package.json` scripts `dev`, `build`, `preview`, `test`, `test:e2e`, `lint`, `format`, and dependencies react-router, @supabase/supabase-js
- [x] T002 [P] Configure ESLint and Prettier in `web/eslint.config.js` and `web/.prettierrc`
- [x] T003 [P] Configure Vitest with jsdom and React Testing Library in `web/vite.config.ts` and `web/tests/setup.ts`
- [x] T004 [P] Configure Playwright (Chromium) in `web/playwright.config.ts` with tests in `web/tests/e2e/`
- [x] T005 [P] Initialise the Supabase CLI project in `supabase/config.toml`: Google provider and email magic link enabled, passwords off, redirect URLs for localhost, magic-link interval 60 s, sign-in limit 30 per 5 min per IP, email cap 60/hour (research §2)
- [x] T006 [P] Add `web/.env.example` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` placeholders, and ignore `.env.local` in `.gitignore`
- [x] T007 [P] Write `README.md` setup and run steps matching quickstart.md

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ No user story work can begin until this phase is complete**

- [x] T008 Create migration `supabase/migrations/0001_schema.sql` with tables `field`, `field_option`, `answer` per data-model.md: `field.label`, `field.type`, `field.hint`, `field.position`, `field.archived_at`, `field_option.label`, `field_option.position`, `field_option.archived_at`, `answer.day`, `answer.value_type`, `answer.value`, `answer.updated_at`, each table's `user_id` cascading from `auth.users`, primary key on `answer` (user_id, day, field_id)
- [x] T009 Create migration `supabase/migrations/0002_policies.sql` enabling row-level security on all three tables with owner-only policies and same-owner checks for `field_option.field_id` and `answer.field_id` (contracts/database.md)
- [x] T010 Create migration `supabase/migrations/0003_triggers.sql`: `answer.updated_at` trigger, and new-user trigger inserting the six starter fields and options from data-model.md (FR-010)
- [x] T011 [P] Write pgTAP tests in `supabase/tests/rls.test.sql` proving user B cannot select, insert, update or delete user A's rows in any table, and that a new user gets six starter fields
- [x] T012 [P] Define domain types and constants (field types, Field, Option, Answer, DayField) in `web/src/domain/types.ts` per data-model.md
- [x] T013 [P] Implement validation in `web/src/domain/validation.ts` for `field.label`, `field.hint`, `field_option.label`, `answer.value` by `answer.value_type`, and the minimum of 2 active options (data-model.md), plus `answer.day` not after the user's local today
- [x] T014 [P] Implement local-date helpers (today, previous/next day, month days) in `web/src/domain/dates.ts`
- [x] T015 [P] Unit tests for validation and dates in `web/tests/unit/validation.test.ts` and `web/tests/unit/dates.test.ts`
- [x] T016 [P] Create theme tokens and global styles with the palette roles from research §8 in `web/src/theme/tokens.ts` and `web/src/theme/global.css`
- [x] T017 [P] Contrast unit test for the palette pairs used in `web/tests/unit/theme.test.ts` (FR-016)
- [x] T018 Create the Supabase client from env vars in `web/src/data/supabase.ts`
- [x] T019 Implement auth functions (`signInWithGoogle`, `sendSignInLink` with `INVALID_EMAIL`/`RATE_LIMITED`, `signOut`, `onAuthChange`) in `web/src/data/auth.ts` (contracts/repository.md)
- [x] T020 Build `AuthProvider` and a route guard that redirects to `/signin` and back in `web/src/data/AuthProvider.tsx`
- [x] T021 Build the sign-in page with Google button, email link form, "check your inbox" state, resend wait and Terms/Privacy notice in `web/src/pages/SignInPage.tsx` (FR-017, FR-021)
- [x] T022 [P] Add draft `web/public/privacy.html` and `web/public/terms.html` (plain-language, marked for owner review)
- [x] T023 Build the app shell (header navigation: Today, History, Customise, Account) and routes in `web/src/components/Layout.tsx` and `web/src/main.tsx`
- [x] T024 [P] Component test for the sign-in page (rate-limit and invalid-email messages, notice visible) in `web/tests/components/SignInPage.test.tsx`

**Checkpoint**: A user can sign in and sees an empty shell; privacy policies proven by tests.

---

## Phase 3: User Story 1 - Fill in today's journal (Priority: P1) 🎯 MVP

**Goal**: Today's page shows the user's fields and saves every answer automatically, holding answers when offline.

**Independent Test**: New account → six starter fields → answer each → reload → answers remain (quickstart 1, 2, 7).

### Tests for User Story 1

- [x] T025 [P] [US1] Component tests for Toggle, RadioGroup (with Clear), CheckboxGroup, TextArea in `web/tests/components/inputs.test.tsx` (US1 scenarios 2–5)
- [x] T026 [P] [US1] Unit tests for the save queue: immediate vs 500 ms debounced saves, retry while offline, `not_saved_yet` status, pause on `SESSION_EXPIRED`, `hasUnsaved` in `web/tests/unit/saveQueue.test.ts` (FR-006)
- [x] T027 [P] [US1] Component test for the day page rendering fields in order, starter fields, empty-state prompt and save status in `web/tests/components/DayPage.test.tsx` (US1 scenarios 1, 6)

### Implementation for User Story 1

- [x] T028 [P] [US1] Build input components in `web/src/components/Toggle.tsx`, `RadioGroup.tsx`, `CheckboxGroup.tsx`, `TextArea.tsx` (keyboard accessible)
- [x] T029 [P] [US1] Build `FieldCard` (label, `field.hint`, input by `field.type`, save status, read-only rendering when `answer.value_type` differs, per data-model.md) in `web/src/components/FieldCard.tsx`
- [x] T030 [US1] Implement `listFields` and `getDay` (which fields appear on a day, per data-model.md) in `web/src/data/repository.ts`
- [x] T031 [US1] Implement the save queue (`queueAnswer`, `status`, `hasUnsaved`, retry with backoff, online listener) upserting `answer.value` with `answer.value_type` in `web/src/data/saveQueue.ts`
- [x] T032 [US1] Build the day page for today with refetch on tab focus, offline banner, session-expired banner and `beforeunload` warning in `web/src/pages/DayPage.tsx` and `web/src/components/SaveStatus.tsx`
- [x] T033 [US1] Playwright test: email-link sign-in via the local inbox, answer starter fields, reload, second browser context sees the same answers in `web/tests/e2e/today.spec.ts`

**Checkpoint**: MVP usable: sign in, fill today, synced across browsers.

---

## Phase 4: User Story 2 - Customise my journal fields (Priority: P1)

**Goal**: Add, rename, retype, reorder, remove and restore fields and options without losing past answers.

**Independent Test**: Quickstart 4 and 5.

### Tests for User Story 2

- [x] T034 [P] [US2] Repository tests against the local Supabase stack for create/update/move/archive/restore fields and options, `TOO_FEW_OPTIONS`, `EMPTY_LABEL`, `needsConfirmation` on type change with answers, and past answers kept after archive/rename in `web/tests/integration/fields.test.ts`
- [x] T035 [P] [US2] Component tests for the Customise page and field editor (US2 scenarios 1–7) in `web/tests/components/CustomisePage.test.tsx`

### Implementation for User Story 2

- [x] T036 [US2] Implement `createField`, `updateField`, `moveField`, `archiveField`, `restoreField` maintaining `field.position` and `field.archived_at` (data-model.md) in `web/src/data/repository.ts`
- [x] T037 [US2] Implement `addOption`, `renameOption`, `moveOption`, `archiveOption` maintaining `field_option.position` and `field_option.archived_at` (data-model.md) in `web/src/data/repository.ts`
- [x] T038 [US2] Build the Customise page (list with up/down, remove with undo, add field, removed-fields section with restore, duplicate-label warning) in `web/src/pages/CustomisePage.tsx`
- [x] T039 [US2] Build the field editor side panel (label, hint, type, options, type-change confirmation, inline errors) at `/customise/:fieldId` in `web/src/pages/FieldEditor.tsx`
- [x] T040 [US2] Show archived options on past answers as "(no longer available)" in `web/src/components/FieldCard.tsx`

**Checkpoint**: US1 + US2 together cover both P1 stories.

---

## Phase 5: User Story 3 - Look back at past days (Priority: P2)

**Goal**: Move between days and fill in or correct past days; no future days.

**Independent Test**: Quickstart 6 (first half).

- [x] T041 [P] [US3] Component tests for previous/next navigation, `/day/:date`, future date blocked, and history calendar in `web/tests/components/History.test.tsx` (US3 scenarios 1–4)
- [x] T042 [US3] Add `/day/:date` route, previous/next controls (next disabled on today) and `FUTURE_DATE` handling in `web/src/pages/DayPage.tsx`
- [x] T043 [US3] Implement `listDays(month)` in `web/src/data/repository.ts`
- [x] T044 [US3] Build the History month calendar with "has entry" marks and disabled future days in `web/src/pages/HistoryPage.tsx`

---

## Phase 6: User Story 4 - See how I'm doing on my daily goals (Priority: P3)

**Goal**: "3 of 4 goals complete" per day and complete days marked in history.

**Independent Test**: Quickstart 6 (second half).

- [x] T045 [P] [US4] Unit tests for the goal summary rules (untouched = not done, no summary with zero yes/no fields, archived answered fields counted) in `web/tests/unit/goals.test.ts`
- [x] T046 [US4] Implement `goalSummary` per data-model.md in `web/src/domain/goals.ts` and return it from `getDay` and `listDays`
- [x] T047 [US4] Show the summary line with a sage progress bar on the day page and "all goals complete" marks in History in `web/src/components/GoalSummary.tsx` and `web/src/pages/HistoryPage.tsx`

---

## Phase 7: Account: download and delete (FR-019, FR-020)

- [x] T048 [P] Unit tests for CSV and JSON export (column order, archived fields, choice labels joined with `; `, quoting) in `web/tests/unit/export.test.ts`
- [x] T049 [P] Implement export builders per data-model.md "Export format" in `web/src/domain/export.ts`
- [x] T050 Implement `exportJournal` and `deleteAccount` in `web/src/data/account.ts`
- [x] T051 Implement Edge Function `supabase/functions/delete-account/index.ts` (verify bearer token, admin delete, 204/401/500) per contracts/database.md
- [x] T052 Build the Account page (email, download, monthly backup reminder, sign out, delete with typed DELETE confirmation) in `web/src/pages/AccountPage.tsx`
- [x] T053 [P] Component test for the Account page in `web/tests/components/AccountPage.test.tsx`

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T054 [P] Daily keep-alive workflow using only the public anon key and reading no user data in `.github/workflows/keep-alive.yml` (research §3)
- [x] T055 [P] CI workflow running lint, unit/component tests and build in `.github/workflows/ci.yml`
- [x] T056 [P] Responsive check down to 600 px and keyboard-only pass across pages in `web/src/theme/global.css`
- [x] T057 Deployment notes for Cloudflare Pages, Supabase project, Google OAuth client and SMTP in `docs/deploy.md`
- [x] T058 Run all quickstart.md validation scenarios and record results in `specs/001-customisable-journal/quickstart.md`

---

## Dependencies & Execution Order

- Setup (Phase 1) → Foundational (Phase 2) → user stories.
- US1 (Phase 3) is the MVP. US2 depends on US1's repository and FieldCard. US3 depends on US1's day page. US4 depends on US1 (`getDay`) and US3 (`listDays`, History).
- Phase 7 depends on Foundational only; Phase 8 last.

## Parallel Opportunities

- Phase 1: T002–T007 together after T001.
- Phase 2: T011–T017 and T022 in parallel once T008–T010 exist.
- US1: T025, T026, T027, T028, T029 in parallel; then T030 → T031 → T032 → T033.
- US2: T034 and T035 in parallel; T036/T037 before T038/T039.
- Phase 7 can run alongside US3/US4.

## Implementation Strategy

1. MVP: Phases 1–3, then stop and validate quickstart 1, 2, 7.
2. Add US2 (customisation, the user's main ask), then US3, US4, account features.
3. Polish and deployment notes last; going live needs the owner's Supabase, Google and email accounts.
