# Contract: Journal Repository

The only module that touches IndexedDB. Screens call these functions; all are async and validate input.

## Fields

- `listFields({ includeArchived?: boolean }): Field[]` (with options), sorted by position.
- `createField({ label, type, hint?, options?: string[] }): Field`. Appends at the end. Errors: `EMPTY_LABEL`, `TOO_FEW_OPTIONS` (choice types need ≥2).
- `updateField(id, { label?, type?, hint? }): Field`. Errors: `EMPTY_LABEL`, `TOO_FEW_OPTIONS` when switching to a choice type with <2 options. Returns `needsConfirmation: true` without saving if `type` changes and answers exist, unless `{ confirmed: true }` is passed.
- `moveField(id, direction: 'up' | 'down'): void`
- `archiveField(id): void` / `restoreField(id): void`
- `addOption(fieldId, label)`, `renameOption(optionId, label)`, `moveOption(optionId, direction)`, `archiveOption(optionId)`. `archiveOption` errors with `TOO_FEW_OPTIONS` if it would leave fewer than 2.

## Days

- `getDay(date): { date, fields: DayField[], summary: { done, total, complete } | null }` where `DayField` = field + its answer (or null) + `readOnly` when the recorded type differs. Error: `FUTURE_DATE`.
- `setAnswer(date, fieldId, value): void`. Validates value against the field's current type and active options. Errors: `FUTURE_DATE`, `INVALID_VALUE`, `FIELD_ARCHIVED`.
- `clearAnswer(date, fieldId): void`
- `listDays(month: 'YYYY-MM'): { date, hasEntry, complete }[]` for the history screen.

## Setup

- `initDatabase(): void`. Opens the database, applies schema upgrades and requests persistent storage; on a brand-new database inserts the starter fields.
