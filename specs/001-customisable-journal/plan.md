# Implementation Plan: Customisable Daily Journal

**Branch**: `claude/project-thread-m43q93` | **Date**: 2026-12-10 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-customisable-journal/spec.md` (including Clarifications, session 2026-12-10)

## Summary

A public journal website, used in a desktop browser, where anyone signs in with Google or an emailed
link, designs their own daily page out of four field types (yes/no, single choice, multiple choice,
free text), fills it in with autosave, can change any field at any time without losing past
answers, browses past days, sees a daily goal summary, and can download or delete their whole
journal. Data lives in their private online account and syncs across computers.

Approach: a static React + TypeScript site (Vite) talking directly to **Supabase**, a hosted
service that provides a Postgres database, Google and email-link sign-in, and row-level security,
so we write no server of our own. Only "delete my account" needs a small server-side function.
The journal rules live in a framework-free `domain/` layer so a later phone app can reuse them.

## Technical Context

**Language/Version**: TypeScript 5.x (strict) for the website; SQL for the database schema and security policies; TypeScript (Deno) for one Supabase Edge Function.

**Primary Dependencies**: React 19, Vite 8, React Router, `@supabase/supabase-js`. No UI kit or state library; in-house components with CSS modules.

**Storage**: Supabase Postgres (hosted). Every row carries `user_id`; row-level security limits each account to its own rows. Encrypted in transit (HTTPS) and at rest (Supabase disk encryption), meeting FR-013.

**Authentication**: Supabase Auth with Google sign-in and email magic links; no passwords (FR-017). Sign-in emails sent through a transactional email service over custom SMTP, because Supabase's built-in sender allows only 2 emails an hour.

**Testing**: Vitest + React Testing Library for domain and components; repository and security-policy tests against a local Supabase stack (Supabase CLI, Docker); Playwright end-to-end tests of the quickstart scenarios, signing in with the local stack's email inbox.

**Target Platform**: Desktop web browsers (current Chrome, Edge, Safari, Firefox); layout for 1024 px and up, usable down to about 600 px.

**Project Type**: web application: static frontend + hosted backend service (no custom server).

**Performance Goals**: Today's page usable within 2 s of opening when signed in (SC-006); each answer saved within about 1 s on a normal connection, shown instantly on screen.

**Constraints**: Public sign-up with abuse limits (FR-021); privacy policy and terms before first sign-in; works only online, with unsaved answers held and retried (FR-006); WCAG AA contrast and full keyboard use.

**Scale/Scope**: Up to a few thousand accounts, tens of fields each, a few thousand days each. About six screens.

**Hosting and cost**: Free tiers only (user decision, 2026-12-10): website on Cloudflare Pages (free), Supabase Free plan, email service free tier. Trade-offs accepted: the database pauses after 7 days with no activity, there are no automatic backups, and there are caps of 500 MB of data and about 3,000 sign-in emails a month. Mitigations are in research §3. Needs: a Google Cloud OAuth client, a Supabase project and an email-service account (all free). A custom domain is optional; the free `*.pages.dev` address works.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|-----------|-------|--------|
| I. Spec-Driven | Plan traces to spec 001 FR-001..FR-021 and its clarifications. | Pass |
| II. Small Increments | Sign-in + fill today (P1), customise (P1), history (P2), goal summary (P3), then download/delete; each ships on its own. | Pass |
| III. Tests Prove Behaviour | Each acceptance scenario has a test; security-policy tests prove one account cannot read another's rows. | Pass |
| IV. Simplicity | Hosted Supabase instead of writing our own server, auth and database layer; one Edge Function only. Justified in research §1–2. | Pass |
| V. Security & Secrets | Only the public "anon" key is in the website; the service-role key lives only in the Edge Function's secrets; `.env.example` holds placeholders; all writes validated by database constraints and policies. | Pass |
| Tech constraints | README: `npm install`, `npx supabase start`, `npm run dev`. ESLint + Prettier. | Pass |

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
│   ├── repository.md    # data functions the pages use, incl. auth and account
│   ├── database.md      # tables, security policies, Edge Function
│   └── ui-screens.md    # screens, navigation and behaviour
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
web/                         # the website (Vite + React)
├── index.html
├── .env.example             # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY placeholders
├── public/                  # privacy.html, terms.html
├── src/
│   ├── main.tsx             # router, theme, auth provider
│   ├── pages/
│   │   ├── SignInPage.tsx       # Google button, email link form, policy/terms notice
│   │   ├── DayPage.tsx          # Today, or /day/:date
│   │   ├── HistoryPage.tsx      # month calendar with goal completion
│   │   ├── CustomisePage.tsx    # fields list + side-panel editor
│   │   └── AccountPage.tsx      # download CSV/JSON, delete account, sign out
│   ├── domain/              # types, validation, goal summary, starter fields, CSV/JSON export (no React, no network)
│   ├── data/                # Supabase client, repository (contracts/repository.md), save queue with retry
│   ├── components/          # Toggle, RadioGroup, CheckboxGroup, TextArea, FieldCard, SaveStatus, Layout
│   └── theme/
└── tests/
    ├── unit/
    ├── components/
    └── e2e/
supabase/                    # Supabase CLI project
├── config.toml              # auth providers, rate limits, redirect URLs
├── migrations/              # schema, policies, triggers
├── functions/delete-account/  # Edge Function
└── tests/                   # SQL policy tests (pgTAP)
```

**Structure Decision**: `web/` for the site and `supabase/` for the backend configuration, both at
the repository root next to the Spec Kit files; a later `mobile/` app can reuse `web/src/domain`
and the same Supabase project.

## Complexity Tracking

No constitution violations to justify.
