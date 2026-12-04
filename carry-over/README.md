# Carry-over

TimeFold parts lifted out whole, for a next project to take when one fits ("Parts are carried over whole, as a parts
bin", in `docs/dev/design-decisions/`). Each folder is one part: everything it needs, its tests, and a `NOTE.md` that
says what it is and what its `PLUG:` marks want, the places where it was tied to TimeFold. TimeFold keeps its own files;
these are copies.

`budget-prompt.md` is the opening prompt for the owner's next project, a monthly budget: the first thing its agent
reads.

## Seeing and testing

- `npm run gallery` opens a page with every interface part working, with values to move (`gallery/`), to see a part
  before a project takes it.
- `npm test` in this repo runs every part's tests with TimeFold's.

## Taking a part into a project

1. Copy its folder in, with any part its note says it needs, beside it as here; nothing else: the other parts stay here,
   and the gallery is for choosing a part, not for using it.
2. Read its `NOTE.md`: what it needs, and each `PLUG` mark.
3. Run its tests in the project; they need nothing of TimeFold.
4. Connect each `PLUG` to the project, or keep what fits as it is.

## The parts

- `calendar/`: a month's days, weeks from Monday, under its month and arrows; what is locked and picked is its owner's.
- `dated-settings/`: settings that change from a date, each day counted with the value in force on it.
- `fields/`: a field that opens in place, keeps on Enter and drops on Esc, taking only what its value can hold.
- `flex-bar/`: a value as a bar from a 0 line, over its number, on a scale that picks itself.
- `ceiling-wheel/`: a month against a limit as a ring, in pieces, what goes over on a second lap.
- `locked-value/`: a value locked behind "Ändra", changed in place, dated from a day picked in a calendar; needs
  `calendar/` and `fields/`.
- `record/`: the data's file kept safe, with daily copies, an export and the machine's settings; Rust and TypeScript.
