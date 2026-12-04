# Noticed away from the computer

What the owner notices while away from the computer, to be dealt with when back at it: bugs seen in the app and changes
to try in the prototype. Each item says what was seen, the rule it breaks or the change agreed, and what is to be done.
It never names the mode the work is done in: the owner names it when it starts, and debug mode is for a cause still to
find. An item leaves once it is done, its decisions in their area's file in `design-decisions/` and its steps in the
roadmap. Nothing decided lives only here.

## The import's lists fold at every pick

Seen in the app: picking a version in "krockar" folds the list, so a second pick means unfolding it again; maybe the
checkboxes in the other two lists too. The prototype keeps the list open. The rule: the lists start folded each time the
popup opens ("Handover between machines", in `design-decisions/`), and a choice inside one leaves it as it is. A guess
from reading `ImportPopup.svelte`, not run: the effect that folds the lists and moves the focus to "Ersätt" reads
`app.importing`, which each pick or tick replaces, so it runs again at every choice, which would also take the focus off
the row just clicked. To do: reproduce it, for picks and ticks, and fix it.
