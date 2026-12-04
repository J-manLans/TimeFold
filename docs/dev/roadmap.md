# Roadmap

What comes next, the phases with how far each step has got, the phases done, and what is not on the roadmap. Read every
session. Nothing done stays here but a line per finished phase: a step is removed once it is seen working, and what was
done goes in the commit message. **Next** says what comes next, not the branch name; work outside a phase, such as a
patch, is a step under it.

A step's tags, at its start, say how far it has got; they stack, each added as it comes true, none taken away. Written
is not run.

- No tag: not written yet.
- `[written]`: the code exists.
- `[tests]`: run in tests.
- `[seen: <where>]`: seen working, and where: `[seen: linux]`, `[seen: windows]`, `[seen: release]`.

A step is removed once it is seen everywhere it has to work, which is the owner's Linux machine unless a short note
after the step names more. A phase whose steps are gone and whose **Done when** holds goes too, leaving one line under
**Done**: its name, what it produced, and its release, so what a past phase held is found in its release's commits.

## Next

Phase 7: Carry-over: the owner reads the parts' notes and `carry-over/budget-prompt.md`; once both read right, the phase
is done.

## The phases

In this order because each builds on the one before, and so the app can be tried on real days early: clocking first,
then what a real day needs (breaks, then putting mistakes right), then the other work, then the second machine, then the
report, then what carries over to the owner's next project, and last the wrap-up that leaves the docs lean and the
starters in a repository of their own. The owner switches to the app with Phase 1's release and keeps the Excel file as
a backup until the app is finished ("A first install starts fresh or imports", in `design-decisions/`). Every phase
starts its code from the owner's cases ("Tests come first, from the owner's rules"), and tests animation on Linux early
("Tauri, desktop on Windows and Linux").

### Phase 7: Carry-over

**Produces:** `carry-over/`, a parts bin of TimeFold parts lifted out whole, each with its tests, its ties to TimeFold
cut and marked, and a note, shown working in one gallery page; and the prompt for the owner's next project, the monthly
budget first ("Parts are carried over whole, as a parts bin").

**Settle first:** which parts, chosen by the owner: the flex bar, the record's file work, the ceiling wheel, settings
that change from a date, the fields, the calendar's general shape, and the locked value with its date button. Not
chosen: the design tokens as a part of their own (each part carries its own), the menu's frame, and a separate length
field.

1. `[written]` `[tests]` The folder's setup: its README, the gallery page and the test setup, with the flex bar as the
   first part.
2. `[written]` `[tests]` The chosen parts: `record/`, `ceiling-wheel/`, `dated-settings/`, `fields/`, `calendar/` and
   `locked-value/`, each with its note, the interface parts in the gallery.
3. `[written]` A prompt in the same folder, `budget-prompt.md`, written with the owner, describing the next project for
   the agent that starts it. It stays with the folder. For the budget, what the owner has said so far: income and
   expenses per month, with recurring items; the stock and fund portfolio, kept as holdings and their counts, valued by
   an "Uppdatera kurser" button that fetches prices with no login, saved as a dated snapshot per month, a failed price
   typed by hand; and a savings goal showing the monthly target and what was actually saved.

**Done when:** every part the owner chose is in the folder, its tests passing and shown in the gallery; the owner has
read each note and knows what the part is for; and the prompt reads as the owner means it.

### Phase 8: Wrap-up

**Produces:** a finished app's docs, lean enough to keep up for years; a README for people outside the project; and the
starters in a repository of their own, streamlined by what this project showed.

**Settle first:** where the starters' repository lives and what it is called, and whether it is a plain repository,
whose `starters/` a new project copies in, or a GitHub template holding what a set-up project begins with (a template's
files land in the new project's first commit, where the starters must never be, and later changes to it reach no project
already made); which procedures served only the building.

1. The prototype split, in `docs/vision/prototype/`: `index.html` keeps the page's structure, about 250 lines, while the
   CSS and the scripts go in a file per part (the onboarding, the controls, the menu, the dashboard, the popups, the
   report), with the knobs in a file of their own, grouped by screen as now. Plain `<script src>` files, not modules, so
   it still opens with a double-click: a browser refuses modules and fetched partials from the disk.
2. The docs compacted: what served only the building goes (finished phases to their **Done** lines, **Built by**,
   **Cases** once tests hold them, sketches, procedures only the building used), and each decision keeps its **Why** and
   **Rejected**, the app's memory against undoing a choice whose reason the code does not show. Measured before the
   decisions themselves are trimmed.
3. A `README.md` for people outside the project, kept general: what the app is for and who it is for, how it is
   installed and that it updates itself; one or two pictures of the main screen taken from the real app, perhaps a page
   of the report, and nothing step by step, since the app explains its own screens.
4. `AGENTS.md` and the starters streamlined, by what the compaction showed was worth keeping.
5. The starters lifted out of `starters/` into a repository of their own.

**Done when:** a fresh session reads less to start than before and loses nothing it needs; the README reads to a
stranger without explanation; and the starters' repository holds them, with nothing left in this one. Then the Excel
backup goes, and the app is `1.0.0`.

## Done

- **Phase 0: Questioning.** The vision, the decisions, the stack and the prototype; no code.
- **Phase 1: Clocking.** An app that starts, stops and keeps janitor work, with the balance in view; it laid the
  foundation: the Tauri project, the tools, the record and its save, and the first screen. Released as `v0.1.0`.
- **Phase 2: Breaks and flex days.** Time away taken off the day, and days off paid for with the balance. Released as
  `v0.2.0`.
- **Phase 3: Corrections.** A record that can be put right: entries edited on their line, deleted, or written by hand in
  their gap, each with its reason and its mark, and the balance following. Released as `v0.3.0`.
- **Phase 4: Profiles.** Every kind of work counted apart: profiles made, archived and deleted, each with its colours
  and pay; the menu with Profiler and Tid, every value behind "Ändra" changing from a date; each month of the ceiling on
  its own with its trend beside the estimate; the reason list that learns; pruning on request. Released as `v0.4.0`.
- **Phase 5: Handover.** The record carried between the two machines: export to a file, and an import that lists what
  the file adds, what only this machine has and the clashes, each picked to keep; random ids; old history pruned on its
  own; the Om tab; the looks the screens share, each written once, and the figures as parts. Closed before its week on
  both machines, which the owner runs after the release. Released as `v0.5.0`.
- **Phase 6: Reports.** The monthly report to the boss as a PDF, its overview and full lists; the updater that brings
  each version to both machines; clicks saved as the minute; the owner's name in the record; the app zoomed as a whole.
  Done when the owner read November's report through and it needed no explanation. Released as `v0.5.4`.

## Not on this roadmap

- More than one user per machine, accounts, shared state, or sync between machines beyond the handover file. Setups for
  others at the school, each on their own machine, are "The app for the whole school", in `codebase-ideas.md`.
- Tracking tasks finer than profiles: no projects, task lists or clients.
- Calculating pay as payroll does, or invoicing: the app counts hours per profile and shows a rough pay estimate; real
  pay is worked out outside it. Overtime in the estimate comes in a later phase ("Overtime pay in the estimate", in
  `open-questions.md`).
