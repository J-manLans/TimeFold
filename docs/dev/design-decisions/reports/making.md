# Reports: how it is made

How the report becomes a PDF, and where in the app it is made. Each decision follows the template in `../README.md`, and
is cited by its title.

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

## The report is made in the Rapport tab (2026-12-01)

**Built by:** Reports.

**Decision:** the report is made in the menu's **Rapport** tab, between Tid and Om. From the top, what makes one report:

- **"Månad":** the calendar's month nav ("A value's date is picked in a calendar"), "‹ november 2026 ›", with no
  padlock. It runs from the month of the record's first day to the current one, the arrow past either end greyed, the
  focus then going to the other arrow. It opens on the last whole month, or on the current one when the record began in
  it, and a click on the month's name goes back there. The name's room fits the longest, "september 2026", so the arrows
  stay put.
- **"Skapa rapport":** a small button, filled as the edit's "Spara" is, which opens the print dialog ("The report is a
  PDF"). It shows nothing more, and works while a job runs, since it only reads the record.

Closing the menu puts the month back; switching tabs does not. It is not saved. Under them, set apart by the menu's
dashed line, is **"Namn"**, the owner's name: the same locked value as a profile's name, its first letter made a
capital, saved on Enter with no date or history. It can be changed but not emptied, may be the same as a profile's, and
takes only what a person's name can hold ("Shared looks are written once"). It is asked at the first start ("A first
install starts fresh or imports") and kept in the record. A record without one shows "Inget satt", as a profile with no
pay does, and its report leaves the name off. "Månad" and "Namn" stand in the menu's label column; the rest, the ‹
itself too, lines up past it, as "Ändra" does.

**Why:** the report needs a place of its own, and the menu already has tabs. It is usually made for the month that has
just ended. What is used each month comes first, and the name, rarely changed, last. The month is a choice for one
report, so there is nothing to save. The print dialog opening shows that the click worked. "Skapa rapport" is filled
because it is what the tab is for. Kept in the record, the name goes with a handover ("Handover between machines").

**Rejected:** "Namn" in Profiler, above the profiles: it would sit just over each profile's own "Namn", it belongs to no
kind of work, and a name missing from the report is looked for in Rapport. "Skapa rapport" in "Starta jobb"'s style: too
heavy for the menu. A taken name refused, as for profiles: that compares profiles with each other.

**Revisit if:** the report gets more choices than a tab holds calmly.

**Cases:**

- 1 December 2026, the first day 1 January 2026: the tab opens on "november 2026"; › goes to December and is then
  greyed; ‹ is greyed at January.
- The record's first day in the current month: the tab opens on the current month, both arrows greyed.
- The name's field emptied, then Enter: nothing is saved, the field stays open.
