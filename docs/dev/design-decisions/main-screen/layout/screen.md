# Main screen: the two sides

What sits where on the controls side and the dashboard. Each decision follows the template in `../../README.md`, and is
cited by its title.

## The main screen has a controls side and a dashboard (2026-12-01)

**Decision:** the main screen has two sides, the controls side on the left and the dashboard on the right, split by a
thin line. The left side holds the controls and stays still: the start/stop button ("One start/stop button and a profile
list"), "Exportera" and "Importera" side by side under it, greyed out while any profile runs; the profile button beside
both, a raised disc in a dent ("The look: a fresh display face, mono text and soft buttons") with the profile's first
letter, capitalised, in the colour of where the profile stands ("Each profile carries its colours"), which opens a popup
of the profiles, or, with only one profile not archived, a popup holding "Skapa ny profil" alone, which opens the menu
on Profiler ready for a new one; under the block, the status line naming what runs and since when, which keeps its room
even when empty; under that, "Lägg till paus" ("Time away is a gap or an added break"), a smaller, quieter button,
greyed out unless the profile on screen runs, with the round undo button beside it ("The last click can be undone for a
few seconds"); the menu button at the top left; and at the bottom the line that offers pruning ("Old history is pruned
past three years"), its room kept when there is nothing to offer. While the profile on screen runs, a ring in its neon
surrounds the start button. The menu grows out of its own button into a panel over the controls side, stopping at the
divider; the button's three lines turn into an × in the same spot, where the menu closes, shrinking back into the
button. Esc or a click anywhere outside the menu closes it too, except "Visa alla" and its popup, which keep it open.
The panel is frosted, with the controls side lightly blurred behind it, and the figures stay sharp and in view while
settings change. New profiles are made from the menu. The right side keeps one width, two fifths of the window at
launch, and the controls side takes the rest. It is the living one, changing at each stop, and looks like a modern
terminal dashboard, not a retro one: a near-black panel in the dark theme and a deep slate-blue one in the light theme,
numbers in a monospaced font with their digits lined up, thin lines, small uppercase labels, and small, precise motion.
The profile on screen colours the controls side and, when it is one of the others, the ceiling wheel; the flex bar
always wears the balance profile's colours. Every focus ring in the app takes the colour of where the profile on screen
stands, and shows only when the keyboard is in use. On the right side, from the top: the balance as a number, with no
label; the flex bar; the ceiling wheel, with nothing beside it, and the ceiling's trend under it as one quiet number
("The ceiling's trend"); the pay estimate, shown only when a profile has pay; then the five most recent entries and
"Visa alla", which opens a popup listing every entry, where entries are edited ("Editing an entry on its line"), a line
naming each month where the list crosses into it, and each edited or hand-written entry's reason ("Every edit carries a
reason"). Flex days are not in it: they are seen in the calendar ("A flex day can be marked ahead, and the screen counts
it at once"). The right side draws its parts from one list in their order on screen; each figure is handed what it draws
and reads nothing of the app, so a setup or the menu can one day choose and order them ("The app for the whole school",
in `codebase-ideas.md`). Both lists hold the entries newest first by start, a running one at the top, each row its day,
its times, its profile's letter in the profile's base colour, and its length; an entry that stops on a later day than it
started reads on its first day, with a small "+1" after its end time. A running entry shows its start alone and no
length, the whole row in its profile's neon; it opens as any row ("A running entry is edited at its start"). A stopped
entry whose length after its break is 5 minutes or less has that length in the removal red, in both lists and for every
profile: it is likely a slip, to check and keep, edit or delete. The report shows none of this red. The recent list
always keeps five rows' room, so "Visa alla" never moves. An entry's row, as it arrives at a stop, lights and fades.

**Why:** what the owner presses and what the owner reads each have their place. The menu growing out of its button makes
the icon part of the menu rather than a separate thing over it, and closing where it opened keeps the pointer still.
With the figures in view beside the menu, a colour changed in settings shows at once on the figures. The five most
recent entries show yesterday's work on a fresh morning, where today's alone would be an empty list. The profile button
always answers: with one profile it points to where the next one is made, while the everyday popup lists only the
profiles. The break control sits with what runs and never moves; the status line's kept room sets it a little apart,
marking it as secondary. The wheel tells its story alone, so nothing beside it is needed, and the side can be narrower.
A dashboard look suits figures that are read at a glance, and a soft base colour with a vivid accent is how such
dashboards use colour. In the light theme the slate blue has about half the contrast black had against the white
controls side (9.7:1 against 17:1), so it does not glare, while its light text stays sharp on it (9.6:1); blue is also
the complement of the default orange, so the figures stand out.

**Rejected:** a short entry's length in the neon: the neon means more than expected, or what is running, and changes
with the profile. Days grouped under headers with each day's net change: the flex bar carries the balance, the figure
served only checking against the Excel, and one row everywhere reads simpler. The month on every row of "Visa alla":
longer rows, and the two lists would no longer share one. Both days on a row across midnight ("tis–ons"): the end before
the start already says it, and a small "+1" fits the time's column. The rows' letters in the colour of where the profile
stands: up to five neon letters under the flex bar that already shows the standing; the base colour finds each profile's
rows without it. Today's entries only: empty every morning. A running entry kept out of both lists until it stops: a
forgotten start, the commonest fix, is noticed while working, and stopping, fixing and starting again would split the
entry. A small flex bar beside a large wheel: both are figures the owner reads every day. Figures beside the wheel
(ceiling, used, left): the wheel already shows them. A label on the balance: the number alone is clear. "Skapa ny
profil" always last in the profile popup: a line used a handful of times in a popup opened several times a day. A
profile button that opens nothing with one profile: the first press there, looking for where to add one, got no answer.
"Lägg till paus" at the bottom left: the prune line would push it up and down. A menu over the whole screen: it would
hide the figures it changes. A drawer with a tab holding the icon: a fine picture, but more parts than the growing
button. The icon riding to the panel's far corner as an ×: the close button would not be where the pointer is. A menu
sliding in under a separate button: the icon would stay apart from the menu. A see-through menu always present: nothing
needs it when closed. A fully light dashboard in the light theme: the dashboard look would be lost. A near-black panel
in the light theme: it glared against the white controls. A mid-grey panel: its light text had too little contrast
(2.6:1). A violet panel: also good, kept as the alternative. A gradient for the divider, fading from the controls side:
tried in the prototype, and the owner preferred the line. A retro terminal look (green on black, scan lines): the owner
wants the direction, not the costume.

**Revisit if:** the frosted blur is slow on WebKitGTK (then the panel is more opaque, without blur); or real jobs of 5
minutes or less are common, so the red stops meaning anything.
