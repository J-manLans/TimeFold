# Main screen: the menu's tabs

The menu's tabs, and its values locked behind "Ändra". How a value's date is picked has its own file beside this one.
Each decision follows the template in `../../../README.md`, and is cited by its title.

## The menu has tabs, with every value locked behind "Ändra" (2026-12-01)

**Built by:** Reports, for the Rapport tab, and for the date button with "Spara" and "Avbryt" after it.

**Decision:** the menu has four tabs across its top: **Profiler**, **Tid**, **Rapport** ("The report is made in the
Rapport tab") and **Om** ("The Om tab shows the version"). Profiler is selected when the menu opens, and one tab's
content shows at a time; switching fades from one to the next. The head ("Meny", the theme and motion buttons, and the ×
the menu button became) sits close on the tabs, and both stay put: only the tab's content scrolls, up to the tabs' line,
so nothing passes under the × and the tabs are always in reach. The menu draws its tabs, each with its content, from one
list in their order on screen, as the dashboard draws its parts ("The main screen has a controls side and a dashboard"),
so a tab is added or moved in that list; what is inside a tab is placed by hand until a second setup needs it listed.
Beside the "Meny" heading sits the theme button ("A light or dark theme, following the system").

- **Profiler:** first, one row of the settings for every profile, set apart from the profiles by a line: "Efter skatt",
  a checkbox drawn as the app's own, so every engine shows it alike (checked, the neon of the profile on screen with a
  white mark), and "Skatt och avgifter", its percentage as a tag ("A pay estimate per profile"); then each profile is a
  row (a small circle with its letter, its pair of colours swapping with where it stands ("Each profile carries its
  colours"), and its name). A row unfolds in place, its height growing and its content fading in, and folds back the
  same way; opening one folds any other. It shows its colour first, compact on one line, the pair with "Ändra" beside it
  ("Each profile carries its colours"), then its name, pay (a monthly salary for the profile with the balance, a rate
  per hour for the others), and "Arkivera" or "Ta bort" ("A profile with hours is archived, one without is deleted").
  "Ny profil" is under the rows, a button that turns into the name field in its own place, as "Ändra" does; Enter makes
  the profile and unfolds its row, its colours by the largest gap, and Esc or a click outside turns the field back into
  the button. Under it, "Arkiverade" folds the archived profiles away.
- **Tid:** first, set apart by a line as Profiler's settings for every profile are, "Historik" with "Rensa äldre än tre
  år automatiskt", a checkbox drawn as "Efter skatt" is, on by default and with no "Ändra" ("Old history is pruned past
  three years"); then "Heltid", full time, entered as a week and shown with the day it gives after it in the muted
  colour ("38h 15min / vecka", then "7h 39min / dag"), with no divider, so "|" in the menu only ever means a split;
  "Fördelning", the slider that splits the week between janitor's expected hours and the ceiling, in quarter hours, with
  the week's numbers as its value ("30h | 8h 15min"), following the slider as it moves, and no day, since Heltid shows
  it; and "Flexledig", labelled as they are, the calendar where flex days are marked ("A flex day can be marked ahead,
  and the screen counts it at once"). Nothing else: the tab says what each value means by its numbers. The reasons an
  edit can be given are kept in the edit's own list, not in the menu ("Every edit carries a reason").

Every value is locked: its label, then its text, with "Ändra" under the text. "Ändra" turns into the value's field in
its own place, and the text above stays as it was, so the old value reads while the new one is typed; the text changes
only when the value is saved. Enter confirms, and Esc or a click anywhere outside the open value aborts, an open
calendar closing first ("A value's date is picked in a calendar"); Enter on a value as it opened does what Esc does,
nothing saved and no date asked. Esc closes only the open value, wherever the focus is, and the next Esc closes the
menu. The flex-day calendar is not a value and has no "Ändra". Values that change the counting (full time, the split, a
salary or rate) then ask "Gäller från": on Enter the field turns, in the same place, into what waits, its date button,
"Spara" and "Avbryt" ("38h 30min från", then the first of next month, which the owner may move, "Settings change from a
date"); "Spara" has the focus, so a second Enter saves it. On a button, Enter presses that button. Where the row wraps,
"Spara" and "Avbryt" move together. A value shows what is in force today; one saved for a later day shows as a quiet
note in the note size under it ("2 100 € från 1 dec"), until its day, when it takes over by itself, the menu reading the
date each time it opens. A small "×" after the note takes it back: the first click turns it red, the second takes it
back, refused with its reason in the warning red when the janitor's hours would then pass full time, as a save would be.
Under each, "Tidigare värden" with a count opens its earlier values and the dates they held. The split's slider has no
"Ändra": it can always be moved, and its first move folds open "från", the date button and "Spara" and "Avbryt" under
it, as a profile row unfolds; moved back to the saved value, they fold shut again, as if nothing was moved; "Spara", or
Enter on the slider, saves, and "Avbryt", Esc or a click outside drops the move, the slider and its numbers going back,
and folds it shut. A value saved from a date that would not fit beside another setting on some day from that date is
refused, its date left open with the reason in the warning red ("The other profiles share a ceiling"); changing the date
clears it. A name is saved at once on Enter, with no date and no history, since no count depends on them. Closing the
menu drops anything left open in it. Only one value is open for editing at a time: "Ändra" on another aborts the open
one, and saving one value never resets another or moves the focus away from where the owner is. Colours and the theme
change at once, from their pickers and button. "Efter skatt" changes at once too. "Skatt och avgifter" is a tag drawn as
an edit's "paus" tag, in its size and border, lighting under the pointer, that opens a field in its own border, as the
"paus" tag does ("An edited entry's break"): Enter keeps it, and Esc or a click outside drops it; a value out of 0 to
under 100 is refused, its field red and open.

**Why:** tabs keep the names in a fixed place while the content swaps calmly below them. A value that changes past and
future counts should not move by a stray click, and Enter, Esc and a click outside work as they do everywhere else
("Entering a length of time"). The earlier values let the owner check what was in force when a month looks odd. "Ändra"
turning into its field in its place is what "Lägg till paus" does, and nothing in the row moves; the text staying says
what is being changed. A slider is grabbed on purpose and a move saves nothing, so the lock would only add a click; with
the mouse in hand after a drag, buttons are nearer than Enter, and the move is the first step, so the date comes with
them.

**Rejected:** "Efter skatt" and "Skatt och avgifter" as two locked values on lines of their own: two rows for one small
setting, read rarely; the tag keeps them on one line, and nothing is counted from the percentage but the estimate. The
whole menu scrolling, the × floating over the content as it passed under it; or scrolling with it, the tabs scrolled
away too, so another tab meant scrolling back first. An empty name field always waiting at the bottom of Profiler: the
one field in the menu not behind its button. The value's text swapped for its field: the old value was gone while
typing, which read as cryptic, and the row jumped at each step. "Gäller från" on a line of its own under the field: the
same place changing once more keeps the row still. A dot between Heltid's week and day: two marks for two meanings, and
the day reads as a quieter note without one. The split's slider behind "Ändra", and its "Spara" first and the date
after: a click and a step more for a move that saves nothing. A legend under the slider: the numbers as its value
already say it. "Profilfördelning": too long for the label's column. A tab for colours and the theme: the colours went
to the profiles and the theme to the heading. The flex-day calendar behind "Ändra": a day off is marked on purpose and
shows at once on the flex bar, so a lock would only add a click. A line under the split explaining the ceiling: the
slider's numbers already say it. The name edited directly: every field behaves the same. Headings that expand: opening
one pushes the others down, and one is always open anyway. One long menu to scroll. Counting values edited directly. A
"saldo" tag on the profile with the balance: it named a concept without showing it, and even the owner did not read it
right; the colour ring ties every profile to its figures instead.

**Revisit if:** the menu needs more than four sections.

**Cases:**

- The split moved and the focus on "Avbryt": Enter drops the move, and nothing is saved.

## The Om tab shows the version (2026-11-28)

**Decision:** the menu's last tab, **Om**, holds the app's version, "TimeFold 0.5.0", read from the app itself so it is
never typed by hand, and under it one line: "Klicka in, klicka ut. Resten räknar TimeFold." Nothing else: no about or
help pages. It is built as the other tabs are, with their fade and their sizes.

**Why:** the version is wanted now and then, as after an update or when a fault is reported; a tab is built from what
the menu already has, with no new button or popup, and is where the updater ("Reports") can say a new version is out.
The line says what the app is for in the owner's tone: friendly, neither stiff nor cheeky.

**Rejected:** an info button with a popup on the controls side: a new button and popup to build for something looked at
now and then, and a place for the updater to fit into. A circled "i" in the corner of "Starta jobb": a second target on
the button that must never be misclicked, and a button inside a button. "Om" and "Hjälp" pages: nothing to write in
them; how the app works would be long and soon out of date.

**Revisit if:** the app gets something to say beyond its version, such as a changelog with the updater.
