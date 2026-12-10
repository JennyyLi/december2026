# Data Model: Customisable Daily Journal

Stored in Supabase Postgres. Every table has `user_id uuid not null references auth.users(id) on delete cascade`, and row-level security allows a signed-in user to select, insert, update and delete only rows where `user_id = auth.uid()` (details in [contracts/database.md](./contracts/database.md)). Dates are the user's local calendar date as `date`.

## Account (managed by Supabase Auth)

The signed-in person. Identified by verified email; Google and email-link sign-ins with the same email reach the same account (FR-017). Created on first sign-in; a database trigger then inserts the starter fields (FR-010). Deleting it removes every row below (FR-020).

## field

| Column | Type | Rules |
|--------|------|-------|
| id | uuid | primary key |
| user_id | uuid | owner |
| label | text | required, trimmed, 1–200 chars (FR-004); duplicates allowed with a warning |
| type | text | one of `yes_no`, `single_choice`, `multi_choice`, `free_text` (FR-001); editable (FR-009) |
| hint | text, null | up to 200 chars (FR-012) |
| position | integer | order on the day page |
| created_at | timestamptz | |
| archived_at | timestamptz, null | set when removed; archived fields never appear on new days (FR-008) |

## field_option

| Column | Type | Rules |
|--------|------|-------|
| id | uuid | primary key |
| user_id | uuid | owner (same as the field's) |
| field_id | uuid | references field, cascade |
| label | text | required, 1–100 chars |
| position | integer | order within the field |
| archived_at | timestamptz, null | removal keeps past answers resolvable |

Rule: a choice field needs at least 2 active options (FR-003), checked in the repository and before saving.

## answer

| Column | Type | Rules |
|--------|------|-------|
| user_id | uuid | owner |
| day | date | not later than the user's today (checked in the app; database rejects dates more than 1 day ahead of server UTC to allow for time zones) |
| field_id | uuid | references field, cascade |
| value_type | text | the field's type when recorded |
| value | jsonb | `yes_no`: boolean; `single_choice`: option id; `multi_choice`: array of option ids; `free_text`: string up to 10,000 chars |
| updated_at | timestamptz | set by trigger; last write wins |

Primary key: (`user_id`, `day`, `field_id`). A "day entry" is the set of answers sharing a day.

## State transitions

- **Field**: active ↔ archived (remove / restore). Type change allowed any time; if answers exist the app asks for confirmation first. Old answers keep their `value_type` and show read-only as recorded on days where it differs.
- **Option**: active → archived. Answers pointing to it show its label with "(no longer available)".
- **Account**: created on first sign-in → deleted permanently (cascade). Signing in again later with the same email creates a new, empty account with starter fields.

## Which fields appear on a day

- Today and empty past days: all active fields by `position`.
- Past day with answers: active fields, plus archived fields answered that day (after the active ones).

## Goal summary (FR-011)

`done` = yes/no fields shown on the day with answer `true`; `total` = yes/no fields shown on the day. Untouched counts as not done. Complete when `total > 0` and `done = total`; no summary when `total = 0`.

## Starter fields (created by trigger on new account)

1. Walked 5,000 steps (yes/no)
2. Slept 8 hours (yes/no)
3. Read the Bible (yes/no)
4. Supplements taken (multiple choice: Vitamin D, Omega-3, Magnesium)
5. Mood (single choice: Great, Good, Okay, Low)
6. One thing I am grateful for (free text)

## Export format (FR-019)

- **CSV**: header `date` then one column per field (active then archived, by position); one row per day with any answer; yes/no as `yes`/`no`, choices as option labels joined with `; `, text as is (properly quoted).
- **JSON**: `{ exportedAt, fields: [... with options ...], answers: [{ day, fieldId, valueType, value }] }`.
