# Calendar

A month's days in a grid, weeks from Monday, with its month between two arrows over it ("‹ november 2026 ›"). It only
draws and passes on clicks: the calendar's owner decides which days are marked, which one is picked, which are locked
and what a click does. Today is bold, a marked day filled in a colour, the picked one in the text colour, a locked one
greyed. Away from its home month the month's name can be clicked to go back; a padlock beside it can unlock the days
gone by; where the months end, the arrow past the end greys and the focus goes to the other.

In TimeFold it has two owners: the flex days' calendar (many days marked, in the profile's colour), and the date
button's (one day picked, moved through with the arrow keys; see `locked-value/`). Both lock the days before the
record's first day, and the days gone by until the padlock is opened.

## Files

- `Calendar.svelte`: the grid; takes `month`, `locked`, `press`, `marked`, `picked`, `sixWeeks`; `focusDay` puts the
  focus on a day.
- `MonthNav.svelte`: the month and its arrows; takes `month`, `home`, `go`, `first`, `last`, `lock`.
- `calendar.ts`: `calendarMonth`, `monthAfter`, `dayLocked`, `arrowDay`, `isWeekend`, `localDay`; `calendar.test.ts`.
- `dates.ts`: days and months in Swedish words; `dates.test.ts`.
- `tokens.css`: the tokens the two read.

## What it needs

Svelte 5. Nothing else.

## PLUG marks

- **The first day** (`dayLocked`'s `first`): the earliest day the data holds. TimeFold's is the record's first opening
  (`firstDay`, which stayed behind with the report's months).
- **The language** (`dates.ts`, the weekdays in `Calendar.svelte`, the labels in `MonthNav.svelte`): Swedish.
- **The marked colour** (`--flex-base`): TimeFold's flex-day colour, the profile's own.
