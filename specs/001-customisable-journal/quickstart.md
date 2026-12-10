# Quickstart: Customisable Daily Journal (desktop website + Supabase)

## Prerequisites
- Node.js LTS and npm; Docker (for the local Supabase stack).
- For a hosted deployment only: a Supabase project, a Google Cloud OAuth client, an email-service SMTP account, and a static host (see research §3). Not needed for local development.

## Preview mode (no accounts)
`npm install --prefix web && npm run dev --prefix web` with no `.env.local` runs the site without Supabase:
no sign-in, journal kept in that browser only. Useful for trying the design; not the product behaviour.

## Setup and run (local)
```bash
npm install --prefix web
npx supabase start                 # local Postgres, Auth, email inbox; prints URLs and keys
cp web/.env.example web/.env.local # paste the local API URL and anon key
npx supabase db reset              # apply migrations
npx supabase functions serve       # second terminal: delete-account function
npm run dev --prefix web           # open the printed localhost address
```
Sign in locally with the email-link option and open the link from the local email inbox URL printed by `supabase start`.

## Tests
```bash
npm test --prefix web              # unit + component
npx supabase test db               # row-level security / pgTAP
SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... npm run test:integration --prefix web
SUPABASE_ANON_KEY=... npm run test:e2e --prefix web   # Playwright: preview + local stack
npm run lint --prefix web
```

## Validation scenarios

1. **Sign up and fill in today (US1, FR-017)**: sign in with an email link as a new user; six starter fields appear; answer each; reload; answers remain.
2. **Same journal elsewhere (FR-018, SC-003)**: sign in as the same user in a second browser; the same fields and answers show.
3. **Privacy (FR-013)**: a second user sees only their own starter fields; RLS tests pass.
4. **Customise (US2)**: add one field of each type, move the free-text field to the top, rename "Mood", remove "Slept 8 hours"; the day page matches.
5. **Nothing is permanent (FR-009)**: change "Read the Bible" to single choice (confirm); yesterday still shows the yes/no answer as recorded; restore "Slept 8 hours".
6. **History and goals (US3, US4)**: fill yesterday; History marks it; tick 3 of 4 goals and see "3 of 4 goals complete"; tick the fourth; day marked complete; tomorrow cannot be opened.
7. **Offline (FR-006)**: switch the browser offline, answer a field; it shows "Not saved yet" and closing the tab warns; go back online; it saves.
8. **Rate limit (FR-021)**: request two sign-in links for the same email within a minute; the second is refused with a wait message.
9. **Download and delete (FR-019, FR-020)**: download the journal; the CSV opens in a spreadsheet with all days and fields; delete the account; signing in again with the same email gives a fresh starter journal.

Contracts: [repository](./contracts/repository.md), [database](./contracts/database.md), [screens](./contracts/ui-screens.md). Data rules: [data-model.md](./data-model.md).

## Validation results (2026-12-10, local stack)

| Scenario | How checked | Result |
|----------|-------------|--------|
| 1 Sign up and fill in today | e2e `supabase.spec.ts`, `preview.spec.ts`; component tests | Pass |
| 2 Same journal elsewhere | e2e second browser context; integration test | Pass |
| 3 Privacy | pgTAP `rls.test.sql` (14 checks); integration test | Pass |
| 4 Customise | e2e `preview.spec.ts`; component tests | Pass |
| 5 Nothing is permanent | e2e type change + restore; repository and integration tests | Pass |
| 6 History and goals | component and unit tests; e2e history | Pass |
| 7 Offline | e2e offline/online in `supabase.spec.ts`; save-queue unit tests | Pass |
| 8 Rate limit | e2e second link request refused with wait message | Pass |
| 9 Download and delete | component test (CSV/JSON); e2e and integration delete | Pass |
| Google sign-in | Not testable locally without a Google OAuth client; set up per `docs/deploy.md` | Not run |
