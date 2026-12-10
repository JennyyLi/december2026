# Data Model: Customisable Daily Journal

All data lives in one IndexedDB database in the user's browser (tables below are Dexie object stores; attribute names become camelCase in code). Dates are local calendar dates stored as `YYYY-MM-DD` text.

## Field

| Attribute | Type | Rules |
|-----------|------|-------|
| id | integer | primary key |
| label | text | required, trimmed, 1–200 chars (FR-004); duplicates allowed with a warning |
| type | enum | `yes_no`, `single_choice`, `multi_choice`, `free_text` (FR-001); editable (FR-009) |
| hint | text, nullable | up to 200 chars (FR-012) |
| position | integer | order on the day page; unique among active fields |
| created_at | timestamp | |
| archived_at | timestamp, nullable | set when removed; archived fields never appear on new days (FR-008) |

## Option

| Attribute | Type | Rules |
|-----------|------|-------|
| id | integer | primary key |
| field_id | integer | references Field |
| label | text | required, 1–100 chars |
| position | integer | order within the field |
| archived_at | timestamp, nullable | removal keeps past answers resolvable |

Rule: a choice field must have at least 2 active options to be saved (FR-003).

## Answer

| Attribute | Type | Rules |
|-----------|------|-------|
| date | text `YYYY-MM-DD` | not in the future (FR-007) |
| field_id | integer | references Field |
| value_type | enum | the field's type when this answer was recorded |
| value | text (JSON) | `yes_no`: `true`/`false`; `single_choice`: option id; `multi_choice`: array of option ids; `free_text`: string up to 10,000 chars |
| updated_at | timestamp | |

Primary key: (`date`, `field_id`). A "day entry" is the set of answers sharing a date; no separate table is needed.

## State transitions

- **Field**: active → archived (remove). Archived fields can be restored later from Customise ("Show removed fields"), since nothing is permanent.
- **Field type change**: allowed at any time after confirmation when answers exist. Existing answers keep their `value_type`; on a day where `value_type` ≠ current type, the answer is shown read-only as recorded, with the option to replace it with a new answer.
- **Option**: active → archived. Answers pointing to an archived option show its label with "(no longer available)".

## Which fields appear on a day

- Today and empty past days: all active fields in `position` order.
- Past day with answers: active fields, plus any archived field that has an answer on that day (shown after the active ones).

## Goal summary (FR-011)

For a day, `done = count(yes_no fields shown with answer true)`, `total = count(active yes_no fields shown, plus archived yes_no fields answered that day)`. Untouched counts as not done. A day is "complete" when `total > 0` and `done = total`. No summary when `total = 0`.

## Starter fields (FR-010), created once on first launch

1. Walked 5,000 steps (yes/no)
2. Slept 8 hours (yes/no)
3. Read the Bible (yes/no)
4. Supplements taken (multiple choice: Vitamin D, Omega-3, Magnesium)
5. Mood (single choice: Great, Good, Okay, Low)
6. One thing I am grateful for (free text)
