# Noticed away from the computer

What the owner notices while away from the computer, to be dealt with when back at it: bugs seen in the app and changes
to try in the prototype. Each item says what was seen, the rule it breaks or the change agreed, and what is to be done.
It never names the mode the work is done in: the owner names it when it starts, and debug mode is for a cause still to
find. An item leaves once it is done, its decisions in their area's file in `design-decisions/` and its steps in the
roadmap. Nothing decided lives only here.

- **Editing a just-started entry's start.** Seen: right after starting an entry, its start can't be moved, as when work
  began earlier than the button was pressed. After about a minute it works. Rule it breaks: a running entry's start can
  be edited from the moment it starts. Guess, not checked: the zoom. A just-started entry opens in a view of about 1.5
  minutes (it fills 65% of the line, with a 1-minute floor), so a drag reaches only tens of seconds back, and the handle
  snaps to the entry's own start as the nearer point; the view grows with the entry until a 5-minute mark is in reach.
  Against it: after a minute the view is still under 2 minutes. To do: first try stepping the start back with the pill's
  −, which does not snap; if that works on a fresh entry, the guess holds. Then find the cause and fix it.
