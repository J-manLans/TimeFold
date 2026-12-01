# Reports: the overview

What the report covers, and the overview it opens with. Each decision follows the template in `../../README.md`, and is
cited by its title.

## A report covers one month (2026-12-01)

**Built by:** Reports.

**Decision:** a report covers one month ("The app's month is the calendar month"); any month can be exported, the
current one partway through included. It opens with a clean overview, and the full lists follow, always, starting on a
page of their own ("The report's full lists keep each account apart"). The overview shows: the month, the year and the
owner's name, left off while it is empty ("The report is made in the Rapport tab"); janitor work as the flex bar, with
the balance brought in, the month's change and the balance carried out; the other work as the ceiling wheel, with the
ceiling and the hours used, how far over or under the month was, and the ceiling's trend through that month with where
it starts ("The ceiling's trend"); and each profile's hours for the month. The pay kind stands in grey after each
account's heading ("Vaktmästare Månadslön", "Särskilda uppdrag Timlön"). Under the flex bar are the days the balance
moved ("The report lists the days the balance moved"). How it is laid out, worded and coloured is "The overview has a
column for each account". It shows no reasons. Clock times, pay rates and the pay estimate ("A pay estimate per
profile") stay out of the whole report. A running entry is not in the report: nothing of it is shown or counted, in any
figure, list or total, and its start makes no day owe its expected hours, until it stops, as on the screen.

**Why:** the boss needs to see that the janitor balance is not far over or under, and the exact hours of the other
profiles, whose pay may differ. The balance carried in and out makes each report start where the last ended; the
ceiling's trend shows how the months under the split in force add up, while the wheel shows only its month. The overview
is read at a glance, and the full lists answer what it raises. On pages of their own they do not crowd it, and always
there, no correction goes unseen. The boss knows the pay rates, so each profile's name and hours are enough. A running
entry's hours are still changing, and left out, the balance and the wheel are counted as the screen's are.

**Rejected:** any date range: it would split the ceiling's month. The full lists only on request ("Inkludera dagar"):
the overview says a day was corrected, and only the lists say why. Clock times per day: more than anyone needs.

**Revisit if:** the boss or payroll asks for clock times, or for a period other than the month.

**Cases:**

- Balance +4:00 at the month's start and +6:30 at its end: the report shows +4:00 brought in, +2:30 for the month, +6:30
  carried out.
- March 2 h over its ceiling, the trend +7:30 since 1 January: the wheel shows March alone, and under it are "Över
  tidsramen i mars", 2:00, and "Totalt över sedan 1 januari 2026", 7:30.
- The current month, with a janitor entry running and no other that day: the day is in no list, and its 6 h are not
  taken off. With another janitor entry stopped earlier that day, the day shows that one's hours less its 6 h.
- Any month: the overview comes first, with no reasons, and the full lists start on a new page.

## The overview has a column for each account (2026-12-01)

**Built by:** Reports.

**Decision:** the overview is one white A4 page with dark text, in both themes, in the app's fonts. The month and the
year are its title, with "till och med 1 december" after them while the month is under way, and the owner's name is
across from them. Under them are two columns: janitor work on the left, headed with its profile's name, and "Särskilda
uppdrag" on the right, each heading with its pay kind. Each has its figure, four rows and its list, and both lists start
level. A list ends with the figure its rows add up to.

- **Left:** the flex bar with the closing balance over it; "Arbetad tid", "Ingående flexsaldo", "Förändring i november"
  and "Utgående flexsaldo"; then "Dagar som ändrade flexsaldot" ("The report lists the days the balance moved"), which
  ends with "Förändring i november".
- **Right:** the ceiling wheel with the month's hours in it; "Arbetad tid", "Tidsram" (the ceiling), "Under tidsramen i
  november" or "Över tidsramen i november", and "Totalt under sedan 1 januari 2026" or "Totalt över sedan …", the
  ceiling's trend; then "Arbetad tid per uppdrag", which ends with "Totalt". These rows have no signs: the word says
  which way, exactly on the line being "under" with 0:00. The start always has its year.

A day is one line, and the rows are sized so that 31 of them, the most a month has, fit on the page: the overview never
goes on to another.

The figures are the screen's own, drawn by the same code and given the report's colours. A colour keeps its hue and is
darkened only until it stands out from white by 4.5:1; one that already does is left alone. The empty parts and thin
lines may be paler. The flex bar and its number wear the balance profile's colours as on screen, its end marks and their
labels too. Quiet text, in both parts of the report, stands out by at least 7:1 from white and from the full lists'
grey, and is still lighter than the rows. The wheel and its number always wear the colours of the first of the other
profiles in the record, archived or not: the base, then the neon past the ceiling, with no profile's pieces faded; with
no other profile, the empty wheel is grey. A thin white line marks each end of the hours over. Nothing is told by colour
alone.

**Why:** the boss reads down one account at a time, each figure over the rows that explain it. They have only the page,
so every number is named, and over and under are words. Every profile on the right is paid by the hour, so its heading
says so once. "Ingående" and "Utgående" hold for a month under way too. The month's own row keeps its hours and the
total apart: a month can be under while the total is over. The year says that the total runs on over the new year.
"Arbetad tid" stands over the list, where it cannot be taken for its sum. One rule for the colours fits every profile's;
4.5:1 is the usual least for small text, which the end marks' labels are; one limit keeps them, the bar and the wheel
alike. The report should read easily with weaker eyesight too, which the stricter 7:1 is made for; smaller text needs
more contrast than the rows, not less. A wheel with a colour of its own helps keep the accounts apart, and the first
profile's, archived or not, is the same from month to month and when a report is made again. In black and white two
colours can be equally dark, so the lines mark the hours over.

**Rejected:** colours at 3:1, enough for shapes and large numbers alone: the end marks' labels are small text. Quiet
text at 6:1: below the stricter level. Both figures over one shared list: which rows belong to which figure would have
to be worked out. The app's dark panel: heavy on ink. The wheel in grey: the owner did not like it. A profile's colour
picked at random: the boss would look for a meaning in the change. "Utrymme inom heltid": the owner found "heltid" wrong
for this work. "Avsatt tid": it sounds like hours formally agreed. "Skillnad i november" and "Skillnad sedan 1 januari",
with signs: even the owner read the second as an average. The start without its year: it reads as starting over every
year. "Från förra månaden" and "Till nästa månad": wrong for a month under way. "Arbetad tid" under the list of changes:
it read as their sum. A list that goes on to another page: 31 rows fit. "Timlön" after each profile: the same word on
every row.

**Revisit if:** the boss asks what a row means, or larger text is wanted, since 31 rows then no longer fit.

**Cases:**

- 29:48 worked of a ceiling of 34:39, and 7:30 over in the months before: "Under tidsramen i november", 4:51, and
  "Totalt över sedan 1 januari 2026", 2:39.
- Exactly the ceiling: "Under tidsramen i november", 0:00, and no white lines on the wheel.
- 38:09 worked of 34:39: "Över tidsramen i november", 3:30, with two white lines.
- The first of the other profiles archived after November: November's report made again has the same colours.
- A month of 31 days, each with a line: the overview is one page.

## The report lists the days the balance moved (2026-12-01)

**Built by:** Reports.

**Decision:** in the overview, under the flex bar, the report lists the month's days that moved the janitor balance, one
line each, in date order: the date and the day's net change, in whole minutes ("A click is saved as the minute on the
clock"). A day whose net change, rounded to the minute, is under 5 minutes either way is left out, however its start and
end fell; its change still counts, and the left-out days' sum closes the list as one line, "Små avvikelser under
månaden: +0:23", shown unless it rounds to zero. A flex day is always listed, as "Flexledig", its date and its hours,
such as −6h. A listed day carries the "rättad" tag by the full lists' rule, for janitor entries only, since only they
are counted in its line, and no reasons: the same date in janitor work's full list has them ("The report's full lists
keep each account apart"). The lines and the closing line add up to the month's change. The list counts only the days up
to the report's end, so a flex day ahead is listed only in its own month's report ("A flex day can be marked ahead, and
the screen counts it at once"). The main screen shows none of this.

**Why:** the boss sees where the balance moved without reading every day; a start and end both late by the same amount
moved nothing, and the report shows no clock times anyway. A day's net change is one rule with no special cases. The
closing line keeps the list honest: the hidden minutes are counted where they belong and named once, so the lines always
add up to the month's figure.

**Rejected:** a tolerance on how the day was shaped, such as a late start with a late end: a second threshold, for
something the report does not show. Carrying small changes onto a later day, or onto the day their sum passes 15
minutes: the report would show minutes on a day they did not happen, against the honesty "Entries remember how they were
made" keeps. Hiding small days with no closing line: the list would not add up to the month. The tolerance as a setting:
nothing to tune yet. Every day listed: the full lists do that. Reasons in this list: the overview is kept clean.

**Revisit if:** the boss asks about days the list leaves out, or 5 minutes proves too much or too little.

**Cases:**

- A day +0:47: listed, "+0:47".
- A day +0:04 and another −0:02, nothing else small: neither listed; the closing line reads "+0:02".
- A day started 1 h late and ended 1 h late: net 0, not listed.
- A day exactly +0:05: listed.
- Small days summing to +0:00 after rounding: no closing line.
- A flex day on 11 December: listed in December's report as "Flexledig", 11 December, −6h.
- A listed day with one janitor entry edited, reason "Glömde stämpla ut": the line carries "rättad" and no reason.
- A listed day whose only edited entry is Utveckling's: no tag.
