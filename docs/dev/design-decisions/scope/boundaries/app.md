# Scope: the app

Who the app is for, where it runs and what it does. Each decision follows the template in `../../README.md`, and is
cited by its title.

## One user, offline, on the owner's machines (2026-11-14)

**Decision:** the app has one user, the owner. It needs no network connection, has no account or login, and keeps its
data only on the owner's own machines: a desktop app on the work computer (Windows; the owner may install programs) and
the owner's computer at home (Linux).

**Why:** it is a personal tool; the only things that leave a machine are the report the owner chooses to send and the
handover file the owner carries.

**Rejected:** a server or cloud sync: nothing needs it, and it adds a connection, an account and a place the data can
leak. A phone app: the owner clicks at a computer, as with the Excel file today.

**Revisit if:** the owner needs to record away from both computers.

## The app is in Swedish (2026-11-15)

**Built by:** each part, for its own words.

**Decision:** the app's interface and the report are in Swedish. The app is called TimeFold, in English, as its
repository is.

**Why:** the owner works at a Swedish-language school in Finland, and the boss reads the report. The name is the
owner's: the over lap folds over the start of the ceiling wheel, and the flex bar folds hours either side of zero.

**Rejected:** English: neither the owner nor the boss needs it. A language setting: one user, one language. A Swedish
name ("Varv", "Flexa", "Stämpla"): the owner likes TimeFold, and an English translation can follow if the app spreads.

**Revisit if:** the report goes to someone who does not read Swedish.

## A plain window app (2026-11-14)

**Decision:** the app is an ordinary window: the owner opens it, clicks, and minimises or closes it, and closing it
quits it. It has no tray icon, no always-on widget and no autostart. Timing does not depend on the app running: an entry
stores the moments of its start and stop, so a start clicked in the morning is counted correctly however long the app
stays closed ("A running entry from an earlier day asks").

**Why:** the owner clicks at a computer at the start and end of work, and opening the app for that is one click. Nothing
in the counting needs a process in the background.

**Rejected:** an always-on widget: nothing needs it on screen all day. Autostart with the window opening minimised: the
owner does not want a window at login. A tray icon now: it adds nothing the app needs; it waits as an idea, with
autostart ("A tray icon, with autostart", in `codebase-ideas.md`).

**Revisit if:** the owner opens the app many times a day just to see what runs.

## What the app does (2026-11-14)

**Built by:** Reports.

**Decision:** the app starts and stops an entry with one click; records errands, taken off the day's total; lets the
owner write entries by hand and edit clicked ones; keeps past entries, at least the last three years ("Old history is
pruned past three years"); and exports a report to send to the boss.

**Why:** this is what the owner asked for; everything else is outside the vision.

**Rejected:** none yet.

**Revisit if:** the owner's work changes what has to be reported.
