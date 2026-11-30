# Noticed away from the computer

What the owner notices while away from the computer, to be dealt with when back at it: bugs seen in the app and changes
to try in the prototype. Each item says what was seen, the rule it breaks or the change agreed, and what is to be done.
It never names the mode the work is done in: the owner names it when it starts, and debug mode is for a cause still to
find. An item leaves once it is done, its decisions in their area's file in `design-decisions/` and its steps in the
roadmap. Nothing decided lives only here.

## Today's pie misses an edit to the running entry

**Seen:** an entry is edited while it still runs, and today's pie stays as it was. Whether it catches up at its next
minute's count is not known.

**Rule:** today's pie shows how much of today the profile with the balance has worked, counted live ("Today's pie", in
`design-decisions/`), so an edit that changes the running entry's time changes the pie at once.

**To do:** find why the pie misses the edit, and make it follow.
