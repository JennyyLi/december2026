# Quickstart: Customisable Daily Journal

## Prerequisites
- Node.js LTS and npm.
- A phone with Expo Go for SDK 58, or a development build (`npx expo run:ios` / `npx expo run:android`, or an EAS cloud build) if Expo Go for SDK 58 is not available.

## Setup and run
```bash
cd app
npm install
npx expo start      # scan the QR code with your phone
npm test            # all unit and component tests
npm run lint
```

## Validation scenarios (map to spec stories)

1. **Fill in today (US1)**: fresh install shows six starter fields; answer each; force-close and reopen; all answers remain.
2. **Customise (US2)**: add one field of each type, move the new free-text field to the top, rename "Mood" to "How I feel", remove "Slept 8 hours"; the day page matches straight away.
3. **Nothing is permanent**: change "Read the Bible" from yes/no to single choice (confirm); yesterday still shows the yes/no answer as recorded; restore "Slept 8 hours" from removed fields.
4. **History (US3)**: go to yesterday, fill it in, return to today; History marks yesterday as having an entry; tomorrow cannot be opened.
5. **Goal summary (US4)**: with four yes/no fields, tick three; page shows "3 of 4 goals complete"; tick the fourth; History marks the day complete.
6. **Theme**: screens use only the palette colours; theme contrast test passes.

Repository behaviour and errors: see [contracts/repository.md](./contracts/repository.md). Data rules: see [data-model.md](./data-model.md).
