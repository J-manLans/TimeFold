# Reports

What leaves the app for the boss. Each decision follows the template in `README.md`, and is cited by its title.

## The report is a PDF (2026-11-28)

**Built by:** Reports.

**Decision:** the report the owner sends to the boss is a PDF file. It is a part of the interface, built in Svelte and
CSS and laid out for paper (`@page` for A4 and its margins, `@media print` for what shows), drawn with the same flex bar
and ceiling wheel as the screen. The app shows it to the webview and calls `window.print()`; the system's print dialog
opens, where the owner saves it as PDF and checks the dialog's boxes (paper, orientation, margins, headers, background
graphics) by eye in its preview. The CSS asks for A4 portrait and keeps colours (`print-color-adjust: exact`).

**Why:** it is sent as it is and looks the same wherever it is opened, and it can carry the flex bar and ceiling wheel
figures that make a month readable at a glance. Printing through the webview keeps the report's layout in CSS, where
every screen's is, drawn and tuned in the prototype first, and needs no Rust and no library. The dialog's boxes outrank
the CSS, but the owner makes the report and sees its preview, so a box left wrong is seen and put right.
`window.print()` was tried in the dev app on Linux: the dialog opened and saved a PDF. On Windows the webview is
Chromium, where printing is the common path.

**Rejected:** a spreadsheet (CSV or Excel): no figures, and easy to change by mistake. Text pasted into an email: no
figures, and its layout depends on the mail program. The PDF drawn in TypeScript with jsPDF and svg2pdf.js: the same on
both machines and testable, but the layout would live twice, in the prototype's CSS and as coordinates in code, page
breaks and wrapping placed by hand, and the figures redrawn with their colours filled in. Typst as a Rust library: a
large dependency, and the report written in its own language on the Rust side, where no layout lives. The page turned
into an image (html2canvas): blurred text that cannot be selected.

**Revisit if:** the boss or payroll needs the hours in a form they can calculate with; or the print dialog proves a
nuisance month after month: then the webview's own print-to-PDF from Rust (WebView2's `PrintToPdf` on Windows, a
WebKitGTK print operation on Linux, about a hundred lines) saves it with the dialog's settings fixed in code, through
the save dialog, and the report itself is untouched.

## A report covers one month (2026-11-14)

**Built by:** Reports.

**Decision:** a report covers one month ("The app's month is the calendar month"); any month can be exported, the
current one partway through included. It shows: the month, the year and the owner's name, left off while it is empty
("The report is made in the Rapport tab"); janitor work as the flex bar, with the balance brought in, the month's change
and the balance carried out; the other work as the ceiling wheel, with the ceiling and the hours used, and beside it the
ceiling's trend through that month with where it starts ("The ceiling's trend"); and each profile's hours for the month,
its pay kind after its name in grey ("Vaktmästare Månadslön", "Utveckling Timlön"). An option at export, off by default,
adds each day's hours per profile, without clock times. The pay estimate and the marks of how entries were made stay out
("A pay estimate per profile"; "Entries remember how they were made"), except an edit's reason on a day the report lists
("The report lists the days the balance moved").

**Why:** the boss needs to see that the janitor balance is not far over or under, and the exact hours of the other
profiles, whose pay may differ. The balance carried in and out makes each report start where the last ended; the
ceiling's trend shows how the months under the split in force add up, while the wheel shows only its month. Days are
there if the boss ever asks, without crowding the usual report.

**Rejected:** any date range: it would split the ceiling's month. Days always included: the boss has not asked for them.
Clock times per day: more than anyone needs.

**Revisit if:** the boss or payroll asks for clock times, or for a period other than the month.

**Cases:**

- Balance +4:00 at the month's start and +6:30 at its end: the report shows +4:00 brought in, +2:30 for the month, +6:30
  carried out.
- March 2 h over its ceiling, the trend +7:30 since 1 January: the wheel shows March alone, and beside it "+7:30 sedan 1
  jan".
- Exported with days ticked: a page lists each day with its hours per profile.

## The report is made in the Rapport tab (2026-12-01)

**Built by:** Reports.

**Decision:** the report is made in the menu's **Rapport** tab, between Tid and Om. From the top, the choices for one
report:

- **"Månad":** the calendar's month nav ("A value's date is picked in a calendar"), "‹ november 2026 ›", with no
  padlock. It runs from the month of the record's first day to the current one, the arrow past either end greyed, the
  focus then going to the other arrow. It opens on the last whole month, or on the current one when the record began in
  it, and a click on the month's name goes back there. The name's room fits the longest, "september 2026", so the arrows
  stay put.
- **"Inkludera dagar":** a checkbox drawn as "Efter skatt" is, off by default, which adds each day's hours ("A report
  covers one month").
- **"Skapa rapport":** a small button, filled as the edit's "Spara" is, which opens the print dialog ("The report is a
  PDF"). It shows nothing more, and works while a job runs, since it only reads the record.

Closing the menu puts the month and the checkbox back; switching tabs does not. Neither is saved. Under them, set apart
by the menu's dashed line, is **"Namn"**, the owner's name: the same locked value as a profile's name, its first letter
made a capital, saved on Enter with no date or history. It can be changed but not emptied, and may be the same as a
profile's. It is asked at the first start ("A first install starts fresh or imports") and kept in the record. A record
without one shows "Inget satt", as a profile with no pay does, and its report leaves the name off. "Månad" and "Namn"
stand in the menu's label column; the rest, the ‹ itself too, lines up past it, as "Ändra" does.

**Why:** the report has choices of its own, so it needs a place, and the menu already has tabs. It is usually made for
the month that has just ended. Its choices come first, in the order they are made, and the name, rarely changed, last.
The month and the days are choices for one report, so there is nothing to save. The print dialog opening shows that the
click worked. "Skapa rapport" is filled because it is what the tab is for. Kept in the record, the name goes with a
handover ("Handover between machines").

**Rejected:** "Namn" in Profiler, above the profiles: it would sit just over each profile's own "Namn", it belongs to no
kind of work, and a name missing from the report is looked for in Rapport. "Skapa rapport" in "Starta jobb"'s style: too
heavy for the menu. A taken name refused, as for profiles: that compares profiles with each other.

**Revisit if:** the report gets more choices than a tab holds calmly.

**Cases:**

- 1 December 2026, the first day 1 January 2026: the tab opens on "november 2026"; › goes to December and is then
  greyed; ‹ is greyed at January.
- The record's first day in the current month: the tab opens on the current month, both arrows greyed.
- The name's field emptied, then Enter: nothing is saved, the field stays open.

## The report lists the days the balance moved (2026-11-17)

**Built by:** Reports.

**Decision:** under the flex bar, the report lists the month's days that moved the janitor balance, one line each, in
date order: the date and the day's net change, in whole minutes ("Time is counted to the second and shown to the
minute"). A day whose net change, rounded to the minute, is under 5 minutes either way is left out, however its start
and end fell; its change still counts, and the left-out days' sum closes the list as one line, "Små avvikelser under
månaden: +0:23", shown unless it rounds to zero. A flex day is always listed, as "Flexledig", its date and its hours,
such as −6h. A listed day with an entry edited or written by hand carries each such entry's reason as a short tag
("Every edit carries a reason"). The lines and the closing line add up to the month's change. The list counts only the
days up to the report's end, so a flex day ahead is listed only in its own month's report ("A flex day can be marked
ahead, and the screen counts it at once"). The main screen shows none of this.

**Why:** the boss sees where the balance moved without reading every day; a start and end both late by the same amount
moved nothing, and the report shows no clock times anyway. A day's net change is one rule with no special cases. The
closing line keeps the list honest: the hidden minutes are counted where they belong and named once, so the lines always
add up to the month's figure.

**Rejected:** a tolerance on how the day was shaped, such as a late start with a late end: a second threshold, for
something the report does not show. Carrying small changes onto a later day, or onto the day their sum passes 15
minutes: the report would show minutes on a day they did not happen, against the honesty "Entries remember how they were
made" keeps. Hiding small days with no closing line: the list would not add up to the month. The tolerance as a setting:
nothing to tune yet. Every day listed: the days page does that, when asked for ("A report covers one month").

**Revisit if:** the boss asks about days the list leaves out, or 5 minutes proves too much or too little.

**Cases:**

- A day +0:47: listed, "+0:47".
- A day +0:04 and another −0:02, nothing else small: neither listed; the closing line reads "+0:02".
- A day started 1 h late and ended 1 h late: net 0, not listed.
- A day exactly +0:05: listed.
- Small days summing to +0:00 after rounding: no closing line.
- A flex day on 11 December: listed in December's report as "Flexledig", 11 December, −6h.
- A listed day with one entry edited, reason "Glömde stämpla ut": the line carries "Glömde stämpla ut".
