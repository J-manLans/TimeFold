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

Phase 8: Wrap-up: the README (step 3) is written, under the MIT licence, its two pictures still to take: the main screen
and perhaps a report page, from the dev app with a made-up record, into `docs/images/`. Then the starters' own
repository (step 5).

## The phases

Phase 8 is the last on the roadmap; work after `1.0.0` opens a phase of its own. The owner keeps the Excel file as a
backup until `1.0.0`. Every phase starts its code from the owner's cases ("Tests come first, from the owner's rules"),
and tests animation on Linux early ("Tauri, desktop on Windows and Linux").

### Phase 8: Wrap-up

**Produces:** a finished app's docs, lean enough to keep up for years; a README for people outside the project; and the
starters in a repository of their own, streamlined by what this project showed.

2. `[written]` The docs compacted: what served only the building goes (finished phases to their **Done** lines, **Built
   by**, **Cases** once tests hold them, sketches, procedures only the building used), and each decision keeps its
   **Why** and **Rejected**, the app's memory against undoing a choice whose reason the code does not show. Measured
   before the decisions themselves are trimmed.
3. `[written]` A `README.md` for people outside the project, a front page written for developers curious about the
   workflow, in the owner's voice, in English: a vibe-coding experiment with design discipline, then what the app is for
   and who it is for, links into the docs that held the work, how it is installed and that it updates itself; one or two
   pictures of the main screen from the dev app with a made-up record, perhaps a page of the report, and nothing step by
   step, since the app explains its own screens.
4. `[written]` `AGENTS.md` and the starters streamlined, by what the compaction showed was worth keeping.
5. The starters lifted out of `starters/` into a repository of their own, which the owner sets up; `starters/`, ignored
   by git, becomes a clone of it, where workflow changes are committed and pushed with `git -C starters`. `AGENTS.md`'s
   "Starting a session" then gains the starters' pull: `git -C starters pull --ff-only`, the new commits named to the
   owner, who decides what the project takes.
6. A coverage and mutation sweep before `1.0.0`, over the whole codebase: `@vitest/coverage-v8` for lines and branches
   reached, StrykerJS with its Vitest runner and `cargo-mutants` for whether breaking the code turns a test red. What
   survives becomes tests or fixes. Both stay afterwards as scripts outside `tidy` and `test`: `npm run coverage`, and
   `npm run mutants` limited to the core (the record and its save, the counting behind the balance, the edit line), run
   before a refactor; where that rule lives once the step is done is settled when it is built.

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
- **Phase 7: Carry-over.** `carry-over/`, a parts bin of TimeFold parts lifted out whole for the owner's next projects:
  the flex bar, the record's file work, the ceiling wheel, settings from a date, the fields, the calendar and the locked
  value, each with its tests, its `PLUG:` marks and a note, shown working in one gallery; and the budget's opening
  prompt. The owner's read of the notes and the prompt comes when the budget starts. No release: the app did not change.

## Not on this roadmap

- More than one user per machine, accounts, shared state, or sync between machines beyond the handover file. Setups for
  others at the school, each on their own machine, are "The app for the whole school", in `codebase-ideas.md`.
- Tracking tasks finer than profiles: no projects, task lists or clients.
- Calculating pay as payroll does, or invoicing: the app counts hours per profile and shows a rough pay estimate; real
  pay is worked out outside it. Overtime in the estimate comes in a later phase ("Overtime pay in the estimate", in
  `open-questions.md`).
