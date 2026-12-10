# Research: Customisable Daily Journal

Context: the user chose a desktop website first, then (clarify session 2026-12-10) online accounts
with sync, sign-in with Google or an email link, held-and-retried answers when offline, full
download and account deletion, and open public sign-up. No hosting budget was given, so free or
cheap options are preferred; that preference is a guess.

## 1. Backend approach

- **Decision**: Supabase (hosted Postgres + Auth + row-level security + Edge Functions); the website talks to it directly with `supabase-js`.
- **Rationale**: Covers every new requirement without writing a server: Google and magic-link sign-in (FR-017), per-account data with row-level security (FR-013), encryption in transit and at rest, built-in per-email and per-IP limits on sign-in requests (FR-021), and a free plan large enough for the stated scale (500 MB database, 50,000 monthly active users). It is relational, which fits fields, options and answers. Same backend serves a later phone app.
- **Alternatives considered**: Firebase (also no server, but a document database makes "never lose past answers" rules and the CSV export harder); own Node API + Postgres + Auth.js (more code and hosting to run, against Simplicity First); browser-only storage (rejected by the user in clarify).

## 2. Sign-in and email

- **Decision**: Supabase Auth with the Google provider and email magic links; accounts are linked by verified email, so Google and email-link sign-ins for the same address reach one account. Send auth emails via custom SMTP from a transactional email service (for example Resend).
- **Rationale**: The built-in Supabase email sender is limited to 2 emails an hour on every plan, which would block public sign-up; custom SMTP lifts it ([Supabase auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)).
- **Abuse limits (FR-021)**: Supabase defaults: one magic link per email per 60 s; 30 sign-in requests per 5 minutes per IP; overall email cap set in `config.toml` (start at 60/hour). Add a CAPTCHA (Cloudflare Turnstile, supported by Supabase Auth) on the email form if abuse appears; not in v1.

## 3. Hosting and cost: free tiers only

- **Decision** (user chose "free option", 2026-12-10): Website on Cloudflare Pages free plan, at the free `*.pages.dev` address unless the user adds a domain. Supabase Free plan. Email through a transactional email service's free tier (for example Resend, about 3,000 emails/month, 100/day). Google sign-in is free.
- **What free gives up, and mitigations**:
  - **Pausing**: a Supabase Free project pauses after 7 days with no activity, and the site stops working until it is restored from the Supabase dashboard. Daily use keeps it awake. Mitigation: a free scheduled GitHub Actions job makes one light database request a day. It must use no secrets beyond the public anon key and read no user data.
  - **No backups**: Free has no automatic backups, so a Supabase incident or mistake could lose everyone's data. Mitigations: every user can download their whole journal (FR-019), and the site reminds them monthly on the Account page. The owner can also run `supabase db dump` by hand and keep the file privately.
  - **Limits**: 500 MB database, which is plenty for a few thousand accounts of text answers; 50,000 monthly active users; about 100 sign-in emails a day from the email free tier, after which email-link sign-in stops for the day (Google sign-in keeps working).
  - **Upgrade path**: moving to Supabase Pro (about $25/month) removes pausing and adds daily backups, with no code changes.
- **Alternatives considered**: Paid tiers (rejected by the user for now); self-hosting Supabase on a free VM (more to run and secure, against Simplicity First).

## 4. Keeping past answers when fields change (FR-008, FR-009)

- **Decision**: Fields and options are never hard-deleted (except on account deletion): removal sets `archived_at`. Each answer stores the type it was recorded with (`value_type`). Choice answers store option ids, so renames flow to past days; archived options still show their label, marked "no longer available".
- **Alternatives considered**: snapshot fields into each day (duplicates data, renames would not flow back).

## 5. Autosave, offline hold and sync (FR-006, FR-018)

- **Decision**: Each answer change goes into an in-memory save queue: toggles/choices immediately, free text 500 ms after the last keystroke. The queue upserts to the server, shows "Saving… / Saved / Not saved yet" per field, retries with backoff while offline (listening to the browser's online event), and a `beforeunload` warning fires while anything is unsaved. The page refetches the day when the tab regains focus, so other computers' changes appear after switching back or reloading. Last write wins per (day, field).
- **Session expiry**: if a save fails because the session expired, the queue keeps the answer, the page shows a sign-in prompt in place (popup or link flow returning to the same day), and the queue flushes after sign-in.
- **Alternatives considered**: Supabase Realtime live updates (not required by the spec; more moving parts); full offline mode with local database (out of scope per clarify).

## 6. Download and account deletion (FR-019, FR-020)

- **Decision**: Export is built in the browser from the user's own data: one CSV (one row per day, one column per field, removed fields included, choices as labels) and one JSON file with all fields, options and answers. Account deletion calls an Edge Function that verifies the caller's session and deletes the auth user with the service-role key; foreign keys with `on delete cascade` remove all their rows.
- **Rationale**: No server code for export; deletion needs admin rights that must never be in the browser.

## 7. Website framework

- **Decision**: React 19 + TypeScript, Vite 8, React Router ([Vite 8](https://vite.dev/blog/announcing-vite8)). Unchanged from the earlier plan.

## 8. Theme and accessibility

- **Decision**: Background off-white #EBE7DF; text and headers deep forest #11260B; primary buttons and "on"/checked states terracotta #DA7F51 with #11260B text/icons; goal progress sage #849367; cards and selected rows blush #EBC8BC. Outlines and focus rings in #11260B.
- **Rationale**: Measured contrast: #11260B on #EBE7DF 13.0:1, on #EBC8BC 10.4:1, on #DA7F51 5.5:1, on #849367 4.9:1 (all AA). White on #DA7F51 (2.9:1) or #849367 (3.3:1) fails. Terracotta (2.4:1) and sage (2.7:1) on off-white are below 3:1 for control outlines. A unit test checks these ratios.

## 9. Testing

- **Decision**: Vitest + RTL for domain and components (repository mocked); repository and row-level-security tests against the local Supabase stack (`supabase start`) including "user B cannot read or change user A's rows"; pgTAP for policies; Playwright end-to-end using the local stack's email inbox (Inbucket/Mailpit) to complete magic-link sign-in.

## 10. Privacy policy and terms

- **Decision**: Static pages `privacy.html` and `terms.html`, linked on the sign-in page with "By continuing you agree to…" shown before the first sign-in. Content is a plain-language draft the user must review; it is not legal advice.
