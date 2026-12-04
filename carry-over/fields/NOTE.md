# Fields

The fields' shared behaviour, as two Svelte attachments on a plain `<input>`, and the rules for what each kind takes.

- **`field`**: a field opens with the focus in and its text selected; Enter keeps it (or the keep refuses, and it stays
  open), Esc drops it and asks for the focus back, and leaving it drops it: a press elsewhere, or the focus moving on
  inside the app. Switching to another window leaves it as it is. `widthOf` gives the width of the tag or button the
  field replaces, so it opens at that width.
- **`takes`**: a field takes only what its value can hold. A keystroke or paste that breaks it does not appear, the
  caret kept where it was; a letter made in two steps ("´" then "e") is checked once it is whole. The rules:
  `fitsAmount` (digits, spaces between them, one comma or point), `fitsPersonName` (letters of any language, spaces,
  hyphens, apostrophes, points).
- **A length of time** (`timeInput.ts`, `durationShape.ts`): minutes alone ("45") or hours and minutes ("1:20"), a sign
  where allowed, each shape's digits set by a `DurationField` (`BALANCE`, `BREAK`, `WEEK`). `readDuration` reads it,
  `durationText` writes it in words ("1h 20min"), `durationInField` writes it back as typed.

In TimeFold: every value in the menu, the edit popup's times and break, the onboarding's name and balance. Each opens
from a tag or button in its place; what surrounds it, a reading, a note or a refusal, stays in its component.

## Files

- `field.ts`, `takes.ts`, `timeInput.ts`, `durationShape.ts`: as in TimeFold, with local imports.
- `field.test.ts` (new: TimeFold tests it only by hand), `takes.test.ts`, `timeInput.test.ts`, `durationShape.test.ts`.
- `fields.css`: the `.field` look, with `.warn` for a refused value; `tokens.css`: the tokens it reads.
- The gallery's `FieldsDemo.svelte` shows a value opening into its field, as TimeFold's "Skatt och avgifter" does.

## What it needs

Svelte 5 (attachments, `{@attach}`, from 5.29). Nothing else.

## PLUG marks

None in the code. The texts each field fits are rules a project adds to (an account number, a date). The look's tokens
(`tokens.css`) merge into the project's own; TimeFold sets `--surface-*` per surface (`data-surface`).
