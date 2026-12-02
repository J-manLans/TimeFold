# Glossary: F–O

Terms F–O, in alphabetical order. The index and the rules for terms are in `README.md`.

**Faded.** On the ceiling wheel, the tone of hours worked by another profile than the one on screen: the base or neon in
the same hue, weaker and a little toward the panel's background. Not the dimmed colour, which is the unused part ("The
ceiling wheel", in `design-decisions/`). See **Lit**.

**Field.** A box you type into, opened in the place of the button or tag it replaces, at its size: Enter keeps it, Esc
or leaving it drops it. A **refused** field stays open in the removal red.

**First day (the record's).** Its first opening's day, where the counting starts: the day the record was started, or
after a prune the day it cut at. Nothing counts before it, and every calendar locks those days, padlock or not.

**Flex bar.** The main screen's figure for the balance: a horizontal bar either side of a zero line, with the balance as
a number ("The flex bar", in `design-decisions/`).

**Flex day.** A whole day off paid for with the balance: it takes the expected hours off the balance. Marked in the
calendar in the menu's Tid tab, a weekday per click, ahead or, behind its padlock, past, and unmarked the same way;
"Flexledig" there and in the report. Not annual leave, which is left empty.

**Focus outline.** The ring around whatever has keyboard focus, in the colour of where the profile on screen stands (see
**Standing**). Not the running ring around "Stoppa jobb", which is always the neon.

**Full list.** In a report, one account's days, a row for each profile's day with its reasons: janitor work's, and
"Särskilda uppdrag" for every other profile. After the **Overview**.

**Full time.** The hours of a full working week (38 h 15 min, so 7 h 39 min a weekday), a setting, entered as a week in
quarter hours; janitor's expected hours and the ceiling divide it.

**Gap.** The time between a stop and the next start, or cut from an entry on the entry line. Not work; it counts on no
day.

**Handover.** Moving the record from one of the owner's machines to the other: export one file on the first, import it
on the second, which replaces the record there with the file and the rows and clashes the owner picks to keep ("Handover
between machines", in `design-decisions/`).

**Hue (a profile's).** Where the hue strip of the profile's colour picker sits; the base colour is it muted and the neon
its opposite ("Each profile carries its colours", in `design-decisions/`).

**Light sweep.** At the onboarding's end, the pointer light crossing the button block once by itself, in an arc, before
the letter arrives. In the code, the `--onboarding-sweep` tokens and `sweep()`. Not the **docs sweep** in `AGENTS.md`.

**Lit.** On the ceiling wheel, hours worked by the profile on screen, in its base or neon at full strength. See
**Faded**.

**Locked panel.** The menu's panel held open over the controls side, with no way out but its own buttons, for the
**Onboarding**, the **Recovery screen** or an update; solid while it asks, then frost, then folded into the menu button.

**Month.** The app's counting month: the calendar month, the 1st to the last day; the ceiling, reports, the pay estimate
and pruning count by it.

**Month line.** In the "Visa alla" popup, the quiet line where the list crosses into a month, naming it and its year
("november 2026"). The recent list has none.

**Month nav.** A month's name between its arrows, "‹ november 2026 ›": over a calendar's days, and alone in the Rapport
tab. Not a **Month line**.

**Motion.** The app's own setting for whether anything moves: **Animerat** or **Stilla** (nothing moves), set with the
motion switch beside the theme button and following the system's reduced-motion setting until it is first clicked; in
the settings file.

**Neon.** A profile's colour for "more than expected": hours over the ceiling, a plus balance, and the numbers that show
them; the opposite of the profile's hue at its most vivid, never picked. The one hot accent.

**Onboarding.** The first start on a machine with no record: "Starta nytt" or "Importera", then, on a fresh start, the
balance, the owner's name and the profile's name, in the **Locked panel**, ending with the **Light sweep** and the
letter arriving.

**Opening figures.** Figures brought over from before the app, kept in the record apart from the entries and dated the
day they start from: the janitor balance, typed in when the app starts fresh, and the ceiling hours already used, whose
asking is still open; the balance and the ceiling count from them.

**Overview.** A report's first part: its figures, the days the balance moved and each profile's hours, with no reasons.
The **Full lists** follow.
