# Main screen: a value's date in the menu

The date button and the calendar it opens. The tabs and the locked values have their own file beside this one. Each
decision follows the template in `../../../README.md`, and is cited by its title.

## A value's date is picked in a calendar (2026-12-01)

**Built by:** Reports.

**Decision:** the date a value counts from is a small button, the date and a calendar icon, the same for a salary, a
rate, full time and the split. It opens a calendar floating under it, or over it without the room, inside the menu on
every side, placed and surfaced as the colour picker is, on the date's month and with room for six weeks, so paging
never changes its height.

It is the flex days' calendar ("A flex day can be marked ahead, and the screen counts it at once"), its two pieces
written once: the month nav (`MonthNav`), the month with its arrows, whose padlock is left out where there are no days
to unlock, and the days (`Calendar`). A click on the month's name goes back to the month the calendar opened on. The
days are only drawn, and their clicks passed on; whose calendar it is decides what is marked, what else is locked and
what a click does. One rule holds in both: a day gone by is behind the padlock, and a day before the record's first day
is locked, padlock or not. A weekend or a day worked can be picked as a date; only for flex days are they locked. The
date's padlock is shut each time its calendar opens. The chosen day is filled in the text colour.

A click on a day makes it the date, shown on the button, and the calendar stays open. The arrow keys move only the
focus, into other months too and never onto a locked day; Enter picks the day it is on, closes the calendar and goes on
to "Spara". Nothing is saved until "Spara". Another date clears a refusal's reason. Esc and a click outside close only
what is on top: an open calendar first, the date as it was last picked, and only the next one drops the value. Esc
leaves the focus on the date button. With the calendar open, a click on a button or the slider of its own value closes
it and does its work, so "Spara" saves and "Avbryt" drops in one click, while the date button only closes it. A click
anywhere else only closes it, whatever it lands on, and the focus goes to "Spara". Scrolling the menu closes it too.

**Why:** most changes count from the first of a month, where the date opens, so the calendar is out of the way until it
is wanted, and the row stays one row. The button shows the date that "Spara" saves from. Staying open after a click lets
the owner see the day picked and pick another; Enter says they are done. One rule for Esc and a click outside means a
click meant to close the calendar never loses what was typed. Esc keeps the date picked because it was already shown as
the date, and nothing is saved yet. The fill is the text colour since the base colour means a flex day. Full time or a
split from before the first day would be overtaken by the value already there on that day, having changed only the first
month's ceiling, and an earlier split would move the first day itself; a change from before it is saved on the first
day, where it replaces the value there.

**Rejected:** the browser engine's date field: its calendar cannot be drawn as the app's; with the app's calendar on its
icon, its own popup would have to be held back in each engine. The calendar opening by itself after the value: the
split's slider may still be moving, so the values would differ. A click on a day saving at once: a stray click would
change the counting, and a refused date needs the calendar open anyway. A "Välj datum" button: it hides the date that
would be saved. A click on a day closing the calendar: the day picked is never seen. A click outside closing the
calendar and dropping the value at once: closing the calendar lost what was typed. Esc going back to the date the
calendar opened on: it would undo a date already shown, and differ from a click outside. Days worked locked, as for flex
days: they are locked there because their hours are charged already, which says nothing about when a salary changes.

**Revisit if:** a date is often many months away, or a double click outside, whose second click drops the value, loses
changes.

**Cases:**

- The record's first day 1 January: with the padlock open, 1 January can be picked and 31 December cannot; an arrow key
  from 1 January stays there.
- 1 December, a salary from 24 November, a day worked: locked until the padlock is opened, then picked and saved.
