# Quickstart: Customisable Daily Journal (desktop website)

## Prerequisites
- Node.js LTS and npm.
- A current desktop browser (Chrome, Edge, Safari or Firefox).

## Setup and run
```bash
cd web
npm install
npm run dev          # open the printed http://localhost address
npm test             # unit and component tests
npm run test:e2e     # Playwright end-to-end checks
npm run lint
```

## Validation scenarios (map to spec stories)

1. **Fill in today (US1)**: first visit shows six starter fields; answer each; close the tab and reopen the site; all answers remain.
2. **Customise (US2)**: add one field of each type, move the new free-text field to the top, rename "Mood" to "How I feel", remove "Slept 8 hours"; the day page matches straight away.
3. **Nothing is permanent**: change "Read the Bible" from yes/no to single choice (confirm); yesterday still shows the yes/no answer as recorded; restore "Slept 8 hours" from removed fields.
4. **History (US3)**: go to yesterday, fill it in, return to today; History marks yesterday as having an entry; tomorrow cannot be opened.
5. **Goal summary (US4)**: with four yes/no fields, tick three; page shows "3 of 4 goals complete"; tick the fourth; History marks the day complete.
6. **Two tabs**: open the site in two tabs, answer a field in one, switch to the other; the answer is shown.
7. **Keyboard and theme**: complete today's page using only the keyboard; screens use only the palette colours; the contrast test passes.

Repository behaviour and errors: see [contracts/repository.md](./contracts/repository.md). Data rules: see [data-model.md](./data-model.md).
