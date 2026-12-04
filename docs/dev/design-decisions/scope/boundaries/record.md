# Scope: the record

How the record moves between the machines, and what it keeps. Each decision follows the template in `../../README.md`,
and is cited by its title.

## Handover between machines (2026-12-01)

**Decision:** the record moves between the two machines by handover, a file the owner carries (for example by email to
themselves). "Exportera" saves it through the system's save dialog, named with the date and time; the file holds
everything in the record (profiles, settings, entries, flex days, opening figures and the owner's name) and the time it
was made, while the theme and the machine's own settings stay behind. A saved file and a cancelled dialog show nothing;
only a failed save is said, in the popup a refused import uses.

"Importera" reads a file through the system's open dialog. A file that is not a record is refused with a plain message,
and nothing changes; a file from a newer version is refused with the same words and way on as at start-up ("The record
is one JSON file"), the update's steps ("The app reaches each machine as an installer from a GitHub release"), with
"Avbryt" beside them since the record here still works. Otherwise a popup asks before anything is replaced, saying when
the file was made, with up to three folded lists, each shown only with rows in it:

- **What the file adds,** every row ticked.
- **What only this machine has,** in the warning colour, every row unticked.
- **The clashes:** two versions of one thing as a pick, the file's picked; in the warning colour, since a version left
  unpicked is lost.

When this machine has anything the file lacks, whole or as a version, the question is a warning; otherwise it is calm.

The two records are compared by content, not by id, and only from the later of their two opening days: a prune moves the
opening ("Old history is pruned past three years"), so months one side has pruned are not listed, and before that day
the record comes out as the file has it. A row is an entry, a dated setting (pay, full time, the split), a flex day, a
profile's name, the owner's name, or a profile only one side has. Two versions that cannot both stand in a record
(entries that overlap, two values of one setting from one day, two names of one profile, two names of the owner) are a
clash. A profile is the same on both machines by its id, or failing that by its name, since a name belongs to one
profile. Ticking an entry of a profile only one side has ticks that profile too, picking this machine's version of a
clash ticks its profile, and unticking the profile unticks its entries and gives its clashes back to the file. A name
picked here that another profile in the result already carries stays the file's. The profiles' colours, the reason list,
the archived mark and the tax follow the file, with no rows. The owner's name follows the same rules as a profile's, and
a name only this machine has goes unless it is ticked.

"Ersätt" saves the current record into `copies/` and then makes the record the file, minus the file's rows unticked,
plus this machine's rows ticked and its versions picked; the rows kept from this machine get new ids. An import has no
undo. Export and import are greyed out while any job runs, so a handover never carries or replaces a running entry.

**Why:** the owner works at school and sometimes at home, and uses one machine at a time. Left at its defaults, the
import is a full replace, simple and unable to double hours. The comparison shows the one thing that matters before
replacing, whether this machine holds something the file lacks, and names it; the ticks let the owner keep it, which
covers forgetting to export without an automatic merge. Comparing content knows what a date only hints at, and needs no
time of the last change kept in the record. The copy covers a bad pick, since the copies made at start would otherwise
lose the day. Choosing where to save already tells the owner the export was made; a failed one is what they can act on,
before they are at the other machine.

**Rejected:** "Exporterad" on the button for two seconds after a save: nothing to act on, and its absence was the only
sign of a failed save. Saving straight to Downloads with no dialog: one click, but an export with no step to see it
happen is easy to forget. Mailing the file from the app: no standard way attaches a file, and webmail cannot be reached.
Merging two copies automatically: the hardest part of the design, guessing what the ticks let the owner choose ("Merging
two machines' records at import", in `codebase-ideas.md`). A warning from dates, the file's time against this machine's
last change: it only hints, needs a time of the last change patched at every import, and cannot name what would be lost.
One tick for all of this machine's entries: a deleted entry coming back from the file could not be dropped. A clash as
two ticked rows, one in each list: its halves sat apart, joined only by a note. Keeping this machine's profile and
setting changes as a block, apart from rows: a partial import with a rule for every clash. Warning only when the file is
older than the local data: asking every time is simpler and always checked.

**Revisit if:** the owner often ends up picking rows on both sides for the same day.

## Old history is pruned past three years (2026-12-01)

**Decision:** the record keeps a rolling window of three years, pruned automatically by default. The setting, "Rensa
äldre än tre år automatiskt" in the menu's **Tid** tab, is on unless the owner turns it off; it is kept in the record,
so it travels with the handover and both machines prune alike. A prune cuts at the start of a month: the balance and the
ceiling's trend up to that month, where it reaches back past the cut ("The ceiling's trend"), are frozen as opening
figures dated the month's first day, the trend with the month it started in, as at a first install ("A first install
starts fresh or imports"), and every entry that ended before it is deleted, with the flex days before it. A prune takes
only what grows and is no longer needed; what later figures or reports need, and does not grow, is kept. The trend's
start month stays through every later prune and goes with the handover; when full time or the split changes, the trend
and its start both start again from the change's month. The balance is frozen to the second, so no figure moves by a
rounding; an entry across the cut is kept whole. A month may go when it ended more than three years before today and
more than three years before the newest entry's day.

With the setting on, the day's first start, after the day's copy ("The record is one JSON file"), cuts the oldest such
month, silently and at most one month per start, so a backlog leaves a month a day. With it off, a quiet line at the
bottom of the main screen offers to prune the months due, with "Rensa", which asks once more as "Ta bort" does, and
"Inte nu", which hides the line until the next month and is kept with the machine.

**Why:** the owner does not want the record to grow forever, and sees no reason to keep older days: the boss and payroll
work from the monthly reports already sent. Confirming each month is a chore for an answer that is always yes; the
setting is the owner's standing yes. The opening figures already carry a balance over a cut, so pruning reuses them. A
prune is for dead weight: a start month is one date, and without it the report would name the first month left, a month
later at each prune, over a total that counts from before it. Cutting at a month's start keeps every remaining month
whole, so its report can still be made, and leaves the trend as one figure where it began before the cut. The two guards
are for a wrong clock, which looks just like a long break: the newest entry keeps a clock jumped years ahead from
cutting anything at start, and the one month per start keeps a click made under it from cutting more than a month a day,
so the daily copies still hold the record when it is noticed.

**Rejected:** keeping every entry forever: the owner prefers a window. Asking every month as the only way: a chore. A
yearly offer cutting a whole year: still a click for an answer that is always yes. Cutting every overdue month at once:
one start under a wrong clock would wipe the record, and within 31 days every copy with it. Cutting mid-month: that
month's report and ceiling would be split. The trend frozen without its start month: see Why.

**Revisit if:** the boss or payroll asks for months older than the window.
