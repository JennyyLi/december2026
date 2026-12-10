# Contract: Screens and Navigation

All screens use the theme in `research.md` §8. Desktop browser layout: centred content column, click targets ≥32 px, visible focus rings, everything usable by keyboard.

## Sign in (`/signin`)
- Shown to anyone not signed in; any other URL redirects here and returns after sign-in.
- "Continue with Google" button; email box with "Email me a sign-in link"; after sending, "Check your inbox" with resend (disabled during the wait time).
- Text before the buttons: "By continuing you agree to the Terms and Privacy Policy" (both linked).
- Rate-limit and invalid-email errors shown inline.

## Day page (`/`, `/day/YYYY-MM-DD`)
- Opens on today after sign-in (FR-014).
- Header: date, previous/next day (next disabled on today), History, Customise, Account menu.
- Goal summary "3 of 4 goals complete" with a sage progress bar; hidden with no yes/no fields.
- One card per field: label, hint, input (toggle / radio list with "Clear" / checkbox list / growing text box).
- Each card shows save state only when not "saved": "Saving…" or "Not saved yet" (with a banner "You're offline. We'll save when you're back.").
- Closing the tab with unsaved answers triggers the browser's leave warning.
- Session expired: inline banner "Sign in again to save" opening sign-in, keeping typed answers.
- No fields: "Add your first field" linking to Customise.

## History (`/history`)
- Month calendar; days marked "has entry" and "all goals complete". Click to open. Future days disabled.

## Customise (`/customise`, editor at `/customise/:fieldId`)
- Left: active fields with type icon, label, up/down, remove (with undo). "Add field". "Removed fields" section with restore.
- Right panel editor: label (required), hint, type, options for choice types (add, rename, reorder, remove; min 2). Type change on a field with answers asks for confirmation explaining past answers stay as recorded. Inline errors.
- Stacks into one column below 900 px.

## Account (`/account`)
- Signed-in email; "Download my journal" (CSV + JSON); "Sign out".
- "Delete my account": confirmation dialog that requires typing DELETE and explains it is permanent; on success, signed out and shown "Your account has been deleted".
