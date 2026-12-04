# Locked value

A value shown as text, locked behind "Ändra", so it is never changed by a stray click. "Ändra" turns into the value's
field in its own place, its text selected; Enter confirms, Esc or a click outside drops it, and only one value is open
at a time. A value that changes from a date then asks from when: what waits, "från", a date button opening on a set day,
"Spara" with the focus, and "Avbryt". A refused value keeps its field or date open, its reason in the warning red. A
value saved for a later day shows as a quiet note after the one in force, with a "×" that asks once and takes it back;
"Tidigare värden" opens the earlier values and the days each held.

The date button opens a calendar floating by it, on the date's month, its padlock shut: a click picks a day and the
calendar stays open; the arrow keys move the focus, into other months too; Enter picks and goes on to "Spara". Esc
closes only the calendar. A press outside closes it; on a button of its own value it also does its work, anywhere else
the click does nothing more.

In TimeFold every value in the menu is one: the name, full time, the split, each profile's pay and colour.

## Files

- `LockedValue.svelte`: the value; takes `label`, `text`, `note`, `coming`, `cancelComing`, `fieldText`, `fits`, `read`,
  `waiting`, `save`, `dated`, `opensOn`, `capital`, `earlier`, `first`.
- `DateButton.svelte`: the date and its floating calendar; `Floating.svelte`: the panel that floats, placed under its
  button or over it, inside the menu; `ComingNote.svelte`: the coming value and its "×".
- `openValue.svelte.ts`: which value is open.
- `buttons.css`: the small button's look; `tokens.css`: the tokens beyond the calendar's and the fields'.

## What it needs

- The parts `calendar/` and `fields/`, beside it: it imports `../calendar/` and `../fields/`, and their tokens and the
  field's look. `dated-settings/` holds the rules for a dated value's list (in force, coming, earlier), which the
  gallery's demo uses.
- Svelte 5 (attachments).

## PLUG marks

- **Which value is open** (`openValue.svelte.ts`): TimeFold's `app.openValue`, cleared also as the menu closes.
- **The first day** (`first`, on `LockedValue` and `DateButton`): the earliest day a date can be; TimeFold's record's
  first day.
- **The box it floats in** (`Floating.svelte`): the nearest `.menu`, which must be the box `position: fixed` is placed
  in, as a `backdrop-filter` or a `transform` makes it.
- **The words**, in Swedish, in every component.

No tests: TimeFold checks these by hand, and their rules are tested in the parts they use (`calendar/`, `fields/`,
`dated-settings/`).
