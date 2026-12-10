# Contract: Database and Server Function (supabase/)

## Tables

`field`, `field_option`, `answer` as in [data-model.md](../data-model.md), each with `user_id` referencing `auth.users` `on delete cascade`.

## Row-level security (all three tables)

- RLS enabled; no access for the `anon` role.
- `authenticated` may `select`, `insert`, `update`, `delete` only where `user_id = auth.uid()`; inserts and updates must also keep `user_id = auth.uid()`.
- `field_option.field_id` and `answer.field_id` must reference a field owned by the same user (checked by policy).
- Test: user B gets zero rows and failed writes for every table when targeting user A's data.

## Triggers

- On `auth.users` insert: create the six starter fields and their options for the new user.
- On `answer` insert/update: set `updated_at = now()`.

## Edge Function `delete-account`

- `POST /functions/v1/delete-account` with the user's bearer token; no body.
- Verifies the token, then deletes that user via the admin API (service-role key held only in function secrets). Cascades remove all rows.
- Responses: `204` deleted; `401` missing/invalid session; `500` failure (nothing partially deleted for the user's rows because deletion is a single cascade).

## Auth configuration (`config.toml` / dashboard)

- Providers: Google, Email (magic link only; passwords and sign-up confirmation emails off).
- Redirect URLs: local dev and production site URL.
- Rate limits: magic link per email every 60 s; sign-in 30 per 5 min per IP; emails sent capped (start at 60/hour).
- Custom SMTP: transactional email service credentials stored as Supabase secrets, never in the repo.
