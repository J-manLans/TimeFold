# Time: counting

How hours count: on which day, against expected hours, which days owe them, and what a month is. Each decision follows
the template in `../README.md`, and is cited by its title.

## Expected hours: 6 a day, Monday to Friday (2026-11-14)

**Decision:** the owner's janitor work is expected to be 6 hours a day, Monday to Friday. The janitor balance is each
day's janitor hours minus 6, added up over time. The 6 is a setting, changed as in "Settings change from a date".

**Why:** it is the owner's working time as a janitor, and what the Excel file counts against today.

**Rejected:** none yet.

**Revisit if:** the owner's working time changes, or differs over the year.

## Time counts on the day it was worked (2026-11-14)

**Decision:** an entry is stored as one stretch, from its start to its stop, but its time is counted on the calendar day
it was worked: an entry across midnight is split there when counting. This holds for every profile. A profile without a
balance adds each day's hours to the shared ceiling over its period; a profile with a balance adds them as in "A day
owes its expected hours only when work started on it".

**Why:** the report and any working time limits go by calendar days, and an hour after midnight belongs to the next day,
and to the next month at a month's end. Storing one entry keeps corrections simple, and an added break still lands on
its day ("Time away is a gap or an added break").

**Rejected:** counting all of an entry's time on the day it started: simpler, but the record would not match the
calendar, and a period's edge would take hours from the wrong side.

**Revisit if:** the employer counts late work on the day it began.

## A click is saved as the minute on the clock (2026-12-01)

**Built by:** Reports.

**Decision:** a click saves the minute the clock shows, its seconds dropped: 15:40:50 is saved as 15:40:00. This holds
for a start, a stop and both halves of a switch, and it is how a time set by the minute is already saved ("A clicked
handle steps by the minute"). So the times on screen, an entry's length, the days, the balance and the ceiling are whole
minutes that add up, on the screen and in the report. The times keep their written form, the seconds as ":00". The exact
moment of the last click is kept only by the app, for the undo ("The last click can be undone for a few seconds").

A profile started again in the minute it stopped touches its own entry, so that entry runs on ("Two entries join by
docking"). Every click's entry is kept, however short, one of 0 minutes too, until the owner deletes it; its length is
red in the lists ("The main screen has a controls side and a dashboard"). One switched away from and back to in the same
minute runs on, and the other profile's entry of 0 minutes is left to delete.

Entries saved earlier keep the seconds they have: nothing converts them. The counting still takes seconds, and a figure
with some is rounded to the nearest minute when shown, so 3:31:30 shows as 3:32.

**Why:** the boss can add up the report's rows, so they must come to their total, and each report must start at the
balance the last one ended at. With whole minutes from the click on, that follows by itself, with no rounding rule in
any figure. Dropping the seconds saves what the clock showed, never a time still to come. It costs nothing on average:
an earlier start adds about what an earlier stop takes away, and an entry is off by less than a minute either way. A
very short entry is nearly always a slip, and deleting it by hand is one rule for every length. Seconds left by earlier
entries do not grow, since new ones add only whole minutes, so a conversion and a new version of the record would be
kept forever for a few days' entries.

**Rejected:** counting to the second and rounding only what is shown: rows of 1:30:24 and 1:30:24 read 1:30 and 1:30
over a total of 3:01. Rounding in the report alone: its balance and the screen's would differ. Each profile's day
rounded: the wheel's pieces and a prune's frozen balance would need rules of their own. Dropping the seconds of each
day's total: it always takes time away, about 10 minutes over 20 days. Rounding a click to the nearest minute: a start
at 15:40:40 would be saved as 15:41, still to come, and one at 23:59:40 on the next day. Rounding the stop alone: the
start's seconds stay in the length. Not saving an entry of 0 minutes: more code for stops, switches and the undo, and 20
seconds across a change of minute are still saved as a minute. Not saving one under a minute by its clicks: the app
would also have to keep the exact start while closed. ":00" cut from the saved times: the same moment written in two
ways, where a restart compares them as text.

**Revisit if:** very short entries have to be deleted often.

**Cases:**

- Started at 07:58:24 and stopped at 12:10:50, no break: saved 07:58:00–12:10:00, 4:12.
- A start at 23:59:40: saved as 23:59:00, on the same day.
- A stop at 10:05:50, undone at 10:05:55: the entry runs on.
- Stopped at 10:00:10 and started again on the same profile at 10:00:50: one entry, running on.
- Janitor work from 08:00, a switch to Utveckling at 10:00:10 and back at 10:00:40: the janitor entry runs on, and
  Utveckling has an entry 10:00–10:00.
- Started at 10:00:50 and stopped at 10:01:10: saved as 1 minute.

## A day owes its expected hours only when work started on it (2026-11-14)

**Decision:** for a profile with a balance, each day adds the hours worked on it. A day is also charged its expected
hours only if one of the profile's entries started on it, or it is a flex day. A flex day, a weekday marked in the
calendar ("A flex day can be marked ahead, and the screen counts it at once"), takes off the full expected hours. Any
other day owes nothing: weekends, public holidays, annual leave and sick days are simply left empty, and the app never
needs to know why. Hours that run past midnight into such a day are added to it, and charge nothing. Hours taken out
within a day need nothing special: a short day lowers the balance by itself.

**Why:** it is how the owner's Excel file works today, proven in daily use, and it needs no calendar of holidays to keep
up to date. The flex day replaces the one thing that is awkward in Excel: typing a zero day for each day off. Counting
only days work started on keeps a late night from charging a day of leave.

**Rejected:** a calendar of expected working days (holidays, leave) that charges the expected hours unless a day is
excused: more to maintain, and wrong whenever the calendar is. Charging any day with something recorded on it: an hour
after midnight would charge the next day's expected hours, even a day of leave.

**Revisit if:** the employer requires absences to be recorded by type.

## The app's month is the calendar month (2026-11-16)

**Decision:** the app counts by the calendar month, the 1st to the last day, as the school counts the owner's hours
(their payslip names the period 1st to last of the month, and a month's salary is paid on its 15th). The ceiling, the
report, the pay estimate and pruning all count this month. It is not a setting and is not asked for.

**Why:** the report and the ceiling have to count the same month, or a report's wheel would match neither of its
ceilings, and the school's month is the calendar one. A setting for a month start, changing from a date, cost a menu
control, a history and a short month at each change, for a value the owner would not change while at this school.

**Rejected:** a month start from 1 to 28, set in the menu and changing from a date: decided first, then dropped when the
school's month proved to be the calendar month. A month start asked once at onboarding: nothing to ask. A month start
for the report alone: its wheel would cover parts of two ceilings.

**Revisit if:** the owner works where hours are counted from another day, or in weeks or terms.
