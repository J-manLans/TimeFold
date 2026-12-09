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

Nothing planned: the app is finished at `v1.0.0`, and the owner's Excel backup is gone, kept beside it until the two
agreed to the minute. New work opens a phase of its own, from `codebase-ideas.md` or `open-questions.md`.

## The phases

Every phase is done; work after `1.0.0` opens a phase of its own. Every phase starts its code from the owner's cases
("Tests come first, from the owner's rules"), and tests animation on Linux early ("Tauri, desktop on Windows and
Linux").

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
- **Phase 7: Carry-over.** A parts bin, now in the `modules` repository's `tauri-svelte/timefold-carry-over/`, of
  TimeFold parts lifted out whole for the owner's next projects: the flex bar, the record's file work, the ceiling
  wheel, settings from a date, the fields, the calendar and the locked value, each with its tests, its `PLUG:` marks and
  a note, shown working in one gallery; and the budget's opening prompt. The owner's read of the notes and the prompt
  comes when the budget starts. No release: the app did not change.
- **Phase 8: Wrap-up.** The docs compacted and `AGENTS.md` streamlined; a README and the MIT licence; the starters in
  their own repository, `agent-docs-starter`; the coverage and mutation tools, `npm run coverage` and `npm run mutants`,
  with the tests the sweep found missing and when a test earns its place. Released as `v1.0.0`.

## Not on this roadmap

- More than one user per machine, accounts, shared state, or sync between machines beyond the handover file. Setups for
  others at the school, each on their own machine, are "The app for the whole school", in `codebase-ideas.md`.
- Tracking tasks finer than profiles: no projects, task lists or clients.
- Calculating pay as payroll does, or invoicing: the app counts hours per profile and shows a rough pay estimate; real
  pay is worked out outside it. Overtime in the estimate comes in a later phase ("Overtime pay in the estimate", in
  `open-questions.md`).
