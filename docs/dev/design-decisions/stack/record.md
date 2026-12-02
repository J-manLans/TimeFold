# Stack: the record's file

How the record is kept on disk: one JSON file, its shape and version, and its check. What the record holds is in the
other areas; the code that reads and saves it is in the other files of `stack/`.

## The record is one JSON file (2026-11-28)

**Decision:** each machine keeps the record in one JSON file, `record.json` in the app's data folder (named by the app's
identifier): profiles, settings, entries with their added break, and opening figures, with a version number for its
shape. A save writes a temporary file, forces it onto the disk, and then swaps it into place, so a crash leaves the old
file whole. On opening, the app checks the file and says plainly what is wrong rather than guessing: a file that is not
valid JSON, or not a record's shape, is named as such and the newest copy is offered ("A record that cannot be read
offers the newest copy"). No file at all means no record yet, and the welcome screen opens ("A first install starts
fresh or imports"). A file of an older version is upgraded to the current shape; a file of a newer version, at opening
or at import, is refused with a plain message to update the app on this machine first, and left untouched. The handover
file is the same JSON, with the time it was made. Every new entry and profile gets its id from `crypto.randomUUID()`,
with no check, so two machines never hand out the same one; ids made before keep their old form, and a fresh record's
first profile is `p1` on every machine, the same profile by design. The theme, and the profile last on screen ("The app
opens on the running profile, or the last one on screen"), are in a small settings file of the machine's own, which is
never exported; the profiles' colours are in the record. On each day the app starts, once the file has passed the check,
it is copied into `copies/`, a folder beside it, unless that day already has a copy or the file is the same as the
newest copy; saves copy nothing. The last 31 copies are kept, however many days they span.

**Why:** the record has shape (entries hold breaks; settings change from a date), which JSON holds in one readable file.
At about four entries a day, ten years is a megabyte or two: rewriting it on each save and counting in memory are
instant. The swap makes the one real risk, a half-written file, cheap to avoid; forcing the write first keeps a crash
just after the swap from leaving an empty file. The version number lets a newer app read an older file, and refusing a
newer one keeps an older app from saving it back without the fields it does not know, since the shape changes with most
phases. The handover being the same file makes export nearly free, and the machine's own settings file keeps the theme
out of it with no special rule. Random ids let an import keep this machine's rows beside the file's ("Handover between
machines"); at 122 random bits a clash is too unlikely to check for, and the old ids are text like the new. The copies
cover a broken file, a bad hand edit or a stale import; a copy made at start from a file that has just passed the check
is always readable, even when the file is broken later while the app runs, and dropping one the same as the newest keeps
31 different states. 31 copies reach at least a month back, so anything noticed while making a month's report can still
be recovered from before it went wrong; they cost a few kilobytes each.

**Rejected:** SQLite: sturdy and quick to query, but not readable, and its queries go unused at this size. CSV: one flat
table per file, so the shape would need several files tied by IDs. No backup: one bad import could lose the record. 14
copies: a fault noticed at the month's report could be older than the copies. Reading a newer version and ignoring what
it does not know: the next save would drop it. The copy made by the day's first save, from the file on disk: a file
broken while the app ran was copied as it was. The app's last saved text handed along with every save for the copy:
every save would carry it, for what one copy at start does. Checking the file before the day's first copy: an extra read
and check on the first click.

**Revisit if:** the file grows past what saves instantly, or the owner needs to query the history in ways memory cannot.
