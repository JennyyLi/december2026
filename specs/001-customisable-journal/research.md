# Research: Customisable Daily Journal

## 1. App framework

- **Decision**: Expo SDK 58 (React Native 0.88) with TypeScript and Expo Router.
- **Rationale**: One codebase for iPhone and Android; the user can try builds on their own phone without a Mac; Expo is the framework React Native recommends for new apps. SDK 58 was released 2026-10-15 ([changelog](https://expo.dev/changelog/sdk-58)). Note: Expo Go for SDK 58 was still rolling out to the stores at release, so if it is unavailable, use a development build (see quickstart).
- **Alternatives considered**: Flutter (equally capable, but Dart is a second language to learn and fewer AI-coding examples); native Swift + Kotlin (two codebases, against Simplicity First).

## 2. On-device storage

- **Decision**: expo-sqlite with hand-written SQL behind a small repository module, plus numbered migrations.
- **Rationale**: Relational data (fields, options, answers per day) with integrity rules ("never lose past answers") fits SQLite; it is offline and private. Hand-written SQL for ~4 tables keeps dependencies down ([expo-sqlite docs](https://docs.expo.dev/versions/latest/sdk/sqlite.md)).
- **Alternatives considered**: Drizzle ORM on expo-sqlite (nice typing, but an extra dependency and migration tool for a tiny schema); AsyncStorage JSON blob (no integrity, rewrites everything on each keystroke).

## 3. Keeping past answers when fields change (FR-008, FR-009)

- **Decision**: Fields and options are never hard-deleted: removal sets `archived_at`. Each answer stores the field type it was recorded with (`value_type`). Choice answers store option ids, so renames flow to past days; archived options still resolve to their label and are shown as "no longer available".
- **Rationale**: Meets "rename shows new name" and "removal keeps past answers" with one rule; type changes simply create answers with a new `value_type` from then on, and old answers render with their recorded type, read-only if the type no longer matches.
- **Alternatives considered**: Snapshot the whole field definition into every day entry (duplicates data, renames would not flow back); versioned field table (more complex than needed).

## 4. Autosave

- **Decision**: Toggles and choices save immediately on tap; free text saves 500 ms after the last keystroke and on blur/leaving the screen.
- **Rationale**: Meets FR-006 with no save button and no lost text on app close.

## 5. Theme and accessibility

- **Decision**: Palette roles: background off-white #EBE7DF; primary text and headers deep forest #11260B; primary actions and "yes"/checked states terracotta #DA7F51 (with #11260B text/icon on it); secondary accents and goal progress sage #849367; cards/selected highlights blush #EBC8BC.
- **Rationale**: Measured contrast ratios: #11260B on #EBE7DF 13.0:1, on #EBC8BC 10.4:1, on #DA7F51 5.5:1, on #849367 4.9:1, all passing AA. White on #DA7F51 (2.9:1) and on #849367 (3.3:1) fails, so those colours carry dark text. Terracotta (2.4:1) and sage (2.7:1) on off-white are below the 3:1 needed for control outlines, so toggle, radio and checkbox outlines use #11260B, with terracotta as the fill when on/checked. A unit test of the theme tokens checks these ratios.

## 6. Testing

- **Decision**: Jest with `jest-expo` and React Native Testing Library; repository tests run against SQLite in Node (better-sqlite3 adapter behind the same interface).
- **Rationale**: Each acceptance scenario becomes a test without an emulator, as Principle III requires.

## 7. Reordering

- **Decision**: Up/down buttons on each field in Customise for v1, with long-press drag as a later enhancement.
- **Rationale**: Buttons are simpler, accessible and testable; the spec allows either.
