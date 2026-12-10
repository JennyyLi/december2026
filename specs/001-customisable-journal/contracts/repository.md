# Contract: Journal Repository (web/src/data)

The only module the pages use for data and auth. All functions are async, validate input with `domain/` rules, and throw typed errors. Writes from the day page go through the save queue.

## Auth

- `signInWithGoogle(returnTo)`: redirects to Google and back.
- `sendSignInLink(email, returnTo)`: errors `INVALID_EMAIL`, `RATE_LIMITED` (with seconds to wait).
- `signOut()`
- `onAuthChange(callback)`: signed in / signed out / session expired.

## Fields

- `listFields({ includeArchived?: boolean }): Field[]` (with options), by position.
- `createField({ label, type, hint?, options?: string[] }): Field`, appended at the end. Errors: `EMPTY_LABEL`, `TOO_FEW_OPTIONS`.
- `updateField(id, { label?, type?, hint? }, { confirmed?: boolean })`: returns `{ needsConfirmation: true }` without saving if the type changes and answers exist and `confirmed` is not set. Errors: `EMPTY_LABEL`, `TOO_FEW_OPTIONS`.
- `moveField(id, 'up' | 'down')`, `archiveField(id)`, `restoreField(id)`
- `addOption(fieldId, label)`, `renameOption(optionId, label)`, `moveOption(optionId, 'up' | 'down')`, `archiveOption(optionId)`: error `TOO_FEW_OPTIONS` if it would leave fewer than 2.

## Days

- `getDay(day): { day, fields: DayField[], summary: { done, total, complete } | null }`, where `DayField` = field + answer or null + `readOnly` when the recorded type differs. Error: `FUTURE_DATE`.
- `listDays(month: 'YYYY-MM'): { day, hasEntry, complete }[]`

## Save queue

- `queueAnswer(day, fieldId, value | null)`: validates (errors `FUTURE_DATE`, `INVALID_VALUE`, `FIELD_ARCHIVED`), shows it at once, saves in the background.
- `status(day, fieldId): 'saved' | 'saving' | 'not_saved_yet'` and `hasUnsaved(): boolean` (drives the tab-close warning).
- Retries with backoff while offline or on network errors; on `SESSION_EXPIRED` it pauses and keeps answers until sign-in, then flushes.

## Account

- `exportJournal(): { csv: Blob, json: Blob }`, built from all fields (including archived), options and answers.
- `deleteAccount()`: calls the `delete-account` Edge Function, then signs out. Errors: `NETWORK`, `SESSION_EXPIRED`.
