# Contract: Screens and Navigation

All screens use the theme in `research.md` §5. Desktop browser layout: centred content column, comfortable click targets (≥32 px), visible focus rings, everything usable by keyboard.

## Day page (`/`, `/day/YYYY-MM-DD`)
- Opens on today when the app starts (FR-014).
- Header: date, previous/next day arrows (next disabled on today), calendar button to History, gear button to Customise.
- Goal summary line "3 of 4 goals complete" with a sage progress bar, hidden when there are no yes/no fields.
- One card per field in order: label, optional hint, and the input for its type:
  - yes/no: a toggle switch.
  - single choice: radio list; clicking the selected option again clears it (or a "Clear" link).
  - multiple choice: checkbox list.
  - free text: multi-line box that grows with content.
- Answers save automatically; no save button.
- With no fields, it shows "Add your first field" linking to Customise.

## History (`/history`)
- Month view of days; each day marked "has entry" and "all goals complete". Click a day to open it. Future days are disabled.

## Customise (`/customise`)
- List of active fields with type icon, label, up/down buttons, and a remove button (with undo snackbar).
- "Add field" button: choose type, then go to the field editor.
- "Show removed fields" section with restore.

## Field editor (side panel on `/customise`, URL `/customise/:fieldId`)
- Label (required), hint (optional), type picker, options list for choice types (add, rename, reorder, remove; minimum 2).
- Changing type on a field with answers shows a confirmation explaining past answers stay as recorded.
- Save validates and shows inline errors (empty label, too few options).
