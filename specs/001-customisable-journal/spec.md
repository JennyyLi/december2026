# Feature Specification: Customisable Daily Journal

**Feature Branch**: `claude/project-thread-m43q93`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "I want to create a journalling app which is heavily customisable. eg. If my daily goals are complete 5000 steps, sleep 8 hours, read the bible, taken supplements then I can customise these in my journal. I also want customisable fields for free text, eg. One thing I am grateful for. The options for daily records should be: single select (radio buttons), multi select (checkboxes), free text, yes/no (toggle). What is important for app is for it to have easily and simple UI and its customisation abilities"

## Clarifications

### Session 2026-12-10

- Q: Where should journal entries be kept on the website? → A: Online account with sync: the user signs in, and entries are saved on a server and reachable from any computer.
- Q: How should people sign in to their journal account? → A: With a Google account, or with a sign-in link sent to their email for people without Google. No passwords.
- Q: What should happen if the internet drops while filling in the journal? → A: Hold answers and retry: the page shows they are not saved yet, keeps them while the tab is open, and saves them when the connection returns. Full offline use is out of scope.
- Q: Should people be able to download or delete their whole journal? → A: Both: download all entries as a file, and permanently delete the account and all its data.
- Q: Who should be able to create an account on the website? → A: Anyone on the internet (open public sign-up).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Fill in today's journal (Priority: P1)

The user opens the app and sees today's journal page, laid out as the list of fields they have
set up (for example "Walked 5,000 steps" as a yes/no toggle, "Read the Bible" as a yes/no toggle,
"Mood" as a single choice, "Supplements taken" as a multiple choice, "One thing I am grateful for"
as free text). They fill in whatever they want, in any order, and their answers are kept without
any separate save step. A starter set of example fields is provided on first use so the page is
never empty.

**Why this priority**: Recording the day is the core value of a journal. With only the starter
fields and this story, the app is already usable every day.

**Independent Test**: On a fresh install, open today's page, answer each starter field, close and
reopen the app, and confirm every answer is still there.

**Acceptance Scenarios**:

1. **Given** the user opens the app for the first time, **When** today's page loads, **Then** it shows a starter set of example fields covering all four field types.
2. **Given** a yes/no field, **When** the user clicks it, **Then** it switches between "yes" and "no" and the change is kept.
3. **Given** a single-choice field, **When** the user picks an option, **Then** only that option is selected and any previous choice is cleared.
4. **Given** a multiple-choice field, **When** the user ticks several options, **Then** all ticked options stay selected and can be unticked one by one.
5. **Given** a free-text field, **When** the user types an answer and leaves the page, **Then** the text is kept exactly as typed, including line breaks.
6. **Given** the user has answered some fields, **When** they close and reopen the app on the same day, **Then** today's page shows all previous answers.

---

### User Story 2 - Customise my journal fields (Priority: P1)

The user opens a "Customise" screen where they can add a new field, choose its type (yes/no,
single choice, multiple choice, free text), give it a label, set the options for choice fields,
rename a field, edit its options, reorder fields, and remove fields they no longer want. Changes
show up on today's page straight away.

**Why this priority**: Customisation is the defining feature the user asked for; without it the
app is a fixed form.

**Independent Test**: Add one field of each type, reorder them, rename one, remove one, then open
today's page and confirm it matches exactly.

**Acceptance Scenarios**:

1. **Given** the Customise screen, **When** the user adds a field with a label and type, **Then** it appears on today's page in the chosen position.
2. **Given** the user adds a single-choice or multiple-choice field, **When** they enter its options, **Then** they can add, rename, reorder and remove options, and must have at least 2 options before saving.
3. **Given** a list of fields, **When** the user moves a field up or down (or drags it), **Then** today's page shows the fields in the new order.
4. **Given** an existing field, **When** the user renames it, **Then** the new label shows on today's page and on past days that used it.
5. **Given** an existing field with past answers, **When** the user removes it, **Then** it no longer appears on today's or future pages, but past days still show the answers that were recorded.
6. **Given** the user tries to save a field with an empty label, **When** they save, **Then** they see a clear message and the field is not saved.
7. **Given** a field that already has answers, **When** the user changes its type, label or options, **Then** the change is saved (after a confirmation if the type changes) and past days still show what was recorded.

---

### User Story 3 - Look back at past days (Priority: P2)

The user can move to previous days (for example with previous/next arrows or by choosing a date)
to read what they recorded, and fill in or correct a day they missed.

**Why this priority**: Reflection over time is a main reason to journal, but the app is useful
without it on day one.

**Independent Test**: Record answers on two different days, then navigate back and confirm each day
shows its own answers; edit a past day and confirm the change is kept.

**Acceptance Scenarios**:

1. **Given** entries on several days, **When** the user goes to an earlier date, **Then** that day's answers are shown.
2. **Given** a past day with no entry, **When** the user opens it, **Then** they see the current fields, empty, and can fill them in.
3. **Given** a past day's entry, **When** the user changes an answer, **Then** the change is kept for that day only.
4. **Given** a date in the future, **When** the user tries to open it, **Then** the app does not allow entries for future dates.

---

### User Story 4 - See how I'm doing on my daily goals (Priority: P3)

On each day's page, the user sees a simple summary of how many of their yes/no goals are done
(for example "3 of 4 goals complete"), and in the history they can see at a glance which days
had all goals done.

**Why this priority**: Motivating and matches the "daily goals" example, but it builds on the
first three stories.

**Independent Test**: Set up four yes/no fields, mark three as yes, and confirm the page shows
"3 of 4"; mark the fourth and confirm the day shows as complete in the history.

**Acceptance Scenarios**:

1. **Given** a day with 4 yes/no fields of which 3 are "yes", **When** the user views the day, **Then** it shows 3 of 4 goals complete.
2. **Given** all yes/no fields on a day are "yes", **When** the user views the history, **Then** that day is marked as fully complete.
3. **Given** no yes/no fields exist, **When** the user views a day, **Then** no goal summary is shown.

---

### Edge Cases

- A choice option is renamed after it was picked on past days: past days show the new name.
- A choice option is removed after it was picked on past days: past days still show the old answer, marked as no longer available.
- A field's type is changed after it has answers (for example free text to yes/no): the change is allowed after a short confirmation; past days keep showing the answer as it was recorded, and today and future days use the new type.
- A choice field's options are edited after answers exist: past answers keep their recorded value; renamed options show their new name.
- All fields are removed: today's page shows a friendly prompt to add fields, linking to Customise.
- Very long free text (several thousand characters) and very long labels: kept in full and displayed without breaking the layout.
- The day rolls over at midnight while the app is open: new answers go to the new day once the user returns to "today".
- A yes/no field that was never touched counts as "not done" in the goal summary.
- Duplicate field labels: allowed but the user is warned.
- The website is open in two browser tabs or on two computers at once: answers entered in one place appear in the other after switching to it or reloading, with no data lost.
- The user's session expires or they are signed out while answering: they are asked to sign in again, and the answer they were entering is not lost.
- The user deletes their account and later signs in again with the same email: a new, empty account with the starter fields is created; nothing from the deleted account comes back.
- Someone requests sign-in links many times for the same email, or for many emails in a row: further requests are refused for a while with a clear message, and no extra emails are sent.
- The internet connection drops while the user is answering: answers stay on screen marked "not saved yet" and are saved automatically when the connection returns; the journal does not open without a connection, and full offline use is out of scope.
- A narrow browser window (for example squeezed to half the screen): the page still works in a single column without sideways scrolling.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST support four field types: yes/no (toggle), single choice (radio buttons), multiple choice (checkboxes) and free text.
- **FR-002**: Users MUST be able to add, rename, reorder and remove fields.
- **FR-003**: Users MUST be able to add, rename, reorder and remove options of single-choice and multiple-choice fields, with a minimum of 2 options each.
- **FR-004**: A field MUST have a non-empty label; the app MUST reject saving a field without one and explain why.
- **FR-005**: The app MUST show one journal page per calendar day, made up of the user's current fields in the user's chosen order.
- **FR-006**: The app MUST keep every answer automatically as soon as it is entered, with no separate save action. If an answer cannot be saved because the connection is lost, the page MUST keep the answer on screen, show clearly that it is not saved yet, keep retrying, and save it once the connection returns, while the page stays open. If the user tries to close the tab with unsaved answers, the browser MUST warn them first.
- **FR-007**: Users MUST be able to view and edit entries for today and any past date, and MUST NOT be able to create entries for future dates.
- **FR-008**: Removing a field or option MUST NOT delete answers already recorded on past days; those answers MUST stay visible on those days.
- **FR-009**: Every aspect of a field (label, type, hint, options, position, and whether it is shown) MUST stay editable at any time after it is created; nothing about a field is permanent. Changing a field's type when it already has answers MUST ask for confirmation, and past answers MUST remain visible as recorded.
- **FR-010**: On first use, the app MUST provide an editable starter set of example fields covering all four field types (based on the user's examples: steps, sleep, Bible reading, supplements, gratitude).
- **FR-011**: Each day's page MUST show how many yes/no fields are "yes" out of the total yes/no fields on that day, and the history MUST mark days where all of them are "yes".
- **FR-012**: Each field MAY have an optional short description or hint shown under its label (for example "Aim for 8 hours").
- **FR-013**: Journal data MUST be private to the account that owns it: only that signed-in user can read or change it, and it MUST NOT be shared with anyone else. Data MUST be encrypted in transit and at rest on the server.
- **FR-014**: The interface MUST be simple: today's page reachable in one step on opening the app, and any field answerable with a single click or by typing directly into it.
- **FR-015**: The first version MUST be a website used in a desktop web browser (current Chrome, Edge, Safari and Firefox), laid out for laptop and desktop screens. A mobile app is a later phase and out of scope for this version.
- **FR-016**: The app's look MUST use the user's chosen colour palette: terracotta orange #DA7F51, blush pink #EBC8BC, off-white #EBE7DF, sage green #849367 and deep forest green #11260B, with text that remains easy to read against its background.
- **FR-017**: Users MUST sign in to use the journal, either with their Google account or with a one-time sign-in link sent to their email address; the app MUST NOT use passwords. The first sign-in creates the account. Users MUST be able to sign out. Each account has its own fields and entries, and signing in with Google or by email link using the same email address MUST open the same account.
- **FR-018**: Fields and answers MUST be saved to the user's account, so that signing in on any computer or browser shows the same journal, and changes made on one computer appear on another after reloading or switching back to the page.
- **FR-019**: Users MUST be able to download their whole journal (all fields, options and every day's answers, including removed fields) as a file that opens in a spreadsheet (CSV), plus a complete JSON copy.
- **FR-020**: Users MUST be able to permanently delete their account and all its journal data, after a clear confirmation. Deleted data MUST be removed from the server and cannot be recovered.
- **FR-021**: Anyone on the internet MUST be able to create an account by signing in for the first time; there is no invite list. The website MUST show a privacy policy and terms before first sign-in, and MUST limit how often sign-in links can be requested for one email address or from one source, to prevent abuse.

### Key Entities

- **Field (journal question)**: Something the user records daily. Has a label, a type (yes/no, single choice, multiple choice, free text), an optional hint, a position in the order, and whether it is active or removed.
- **Option**: One choice within a single-choice or multiple-choice field. Has a label and a position; can be removed without losing past answers.
- **Day entry**: The record for one calendar date. Holds the answers given that day.
- **Answer**: The value given for one field on one day: yes/no, one option, a set of options, or text.
- **User account**: The person who owns a journal. Every field, option, day entry and answer belongs to exactly one account.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user can add a new field of any type and see it on today's page in under 1 minute without help.
- **SC-002**: A user can complete a typical day's journal of 6–8 fields in under 2 minutes.
- **SC-003**: 100% of answers are still present after closing and reopening the app, and after signing in on a different computer or browser.
- **SC-004**: Removing or renaming fields or options never causes loss of past answers (0 past answers lost across all customisation actions).
- **SC-005**: In a usability check, at least 9 out of 10 test users complete "add a multiple-choice field with three options and fill it in for today" on their first attempt.
- **SC-006**: Opening the app lands on today's page and is ready to use in under 2 seconds.

## Assumptions

- The website is open to the public: anyone can sign up, and each person has their own private account; sharing a journal with other people is out of scope for this version.
- Scale for the first version: up to a few thousand accounts, each with tens of fields and a few thousand day entries over the years.
- Data is stored on a server under the user's account, so it survives clearing browser data and is available from any computer where they sign in.
- One set of fields applies to all days; different templates for different days of the week are out of scope.
- Goals are recorded as yes/no ("Walked 5,000 steps?") rather than as numbers; numeric fields, reminders/notifications, charts and streaks beyond the daily goal summary are out of scope.
- Days follow the computer's local calendar date.
- Desktop website first; an iPhone and Android app is planned as a later phase and should be able to reuse the same journal rules.
- The five palette colours are used throughout; exact assignment of colours to elements is a design decision for the plan.
