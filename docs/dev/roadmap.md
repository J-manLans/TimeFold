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

Phase 6: Reports: build it, from step 1, in the mode the owner names.

## The phases

In this order because each builds on the one before, and so the app can be tried on real days early: clocking first,
then what a real day needs (breaks, then putting mistakes right), then the other work, then the second machine, then the
report, and last what carries over to the owner's next project. The owner switches to the app with Phase 1's release and
keeps the Excel file as a backup until the app is finished ("A first install starts fresh or imports", in
`design-decisions/`). Every phase starts its code from the owner's cases ("Tests come first, from the owner's rules"),
and tests animation on Linux early ("Tauri, desktop on Windows and Linux").

### Phase 6: Reports

**Produces:** the monthly report to the boss, as a PDF.

**Settle first:** nothing is left but the updater's question (`open-questions.md`), before its step.

1. Clicks saved as the minute on the clock, first, so as few months as possible have seconds in them; the undo keeps the
   exact click, and the comment at the top of `counting.ts` follows. Both machines are updated, and the owner then sets
   to ":00" the seconds clicked before the update, in an exported file imported on both.
2. Short entries: their length red in both lists, and the edit line's view never less than a minute. Now an entry of 0
   minutes gives the line no width and its places as `NaN`, run in the app's code (`fittedView`) but not seen in the
   app.
3. The menu's tabs from one `TABS` list, as the dashboard's `PARTS`, Tid moved out of `Menu.svelte` into its own
   `TidTab.svelte`; the parts inside a tab stay placed by hand until a second setup needs them listed.
4. One calendar: `MonthNav` and `Calendar` lifted out of the flex calendar, and the date button that opens them, in
   place of the date field in `LockedValue.svelte` and `SplitSlider.svelte`. Enter presses the button it is on: in
   `SplitSlider.svelte`, read but not run, Enter on "Avbryt" saves.
5. Every field takes only what its value can hold ("Shared looks are written once"), in the app and the prototype. Now
   letters can be typed in Timpris, seen by the owner; read but not run, also in Månadslön and "Skatt och avgifter"
   (`LockedValue.svelte`, `TaxRow.svelte`), where only Enter checks them. Accents typed in two steps are tried in the
   app's window.
6. The record's next version, both its additions at once, so both machines are updated once: the owner's name, asked at
   the onboarding ("Ditt namn?") and a row or a clash at import; and the month the ceiling's trend started in, kept by a
   prune ("Old history is pruned past three years").
7. "Exportera" without "Exporterad", and a failed save said in the popup. Until then, read but not run, a failed save
   shows nothing (`ButtonBlock.svelte`).
8. The Rapport tab: the month, "Skapa rapport" and "Namn", the month nav's arrows greyed at its ends.
9. The report's overview, its two columns, words and colours as drawn in the prototype: name and month, the flex bar
   with its carried balance, the ceiling wheel and the ceiling's trend, hours per profile, with the pay kind in each
   account's heading; the days the balance moved, with flex days, the "rättad" tag and the "Små avvikelser" line.
10. The report's full lists, on pages of their own: janitor work and "Särskilda uppdrag", a row per profile and day,
    with "rättad", the reasons and the totals, laid out and paged as in the prototype.
11. The updater: the app notices a new release and offers to install it.
12. The zoom: the app zoomed as a whole, with Ctrl+/−, before the narrow window, since it moves when the sides stack and
    the window's least size.
13. The narrow window fine-tuned, every screen: until then it is only kept working. Seen so far, in the prototype: full
    time's calendar covers its date button.

**Done when:** the owner sends a real month's report and it reads without explanation. Then the Excel backup goes, and
the app is `1.0.0`. Once the app is validated in that use, the prototype goes.

### Phase 7: Carry-over

**Produces:** a folder of TimeFold's general shapes, made for no project yet, that the owner's next project starts from.
The first one in view is the owner's monthly budget, now an Excel sheet, but the folder is not shaped for it.

**Settle first:** which parts carry over; where the folder lives (in this repo or a repository of its own, agreed before
it is made); what the general names are once TimeFold's are gone. Candidates, not yet chosen: the flex bar as a plain
over-and-under bar, settings that change from a date, the record with its safe save and daily copies, the design tokens
and the look, the menu with its locked values, and the field for entering a length.

1. Each chosen part lifted into the folder with its tests, its TimeFold names and rules taken out.
2. A prompt in the same folder, written with the owner, describing the next project for the agent that starts it. It
   stays with the folder. For the budget, what the owner has said so far: income and expenses per month, with recurring
   items; the stock and fund portfolio, kept as holdings and their counts, valued by an "Uppdatera kurser" button that
   fetches prices with no login, saved as a dated snapshot per month, a failed price typed by hand; and a savings goal
   showing the monthly target and what was actually saved.

**Done when:** the folder's tests pass on their own, nothing in its code names TimeFold's work, profiles or hours, the
owner has read it through and knows what each part is for, and the prompt reads as the owner means it.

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

## Not on this roadmap

- More than one user per machine, accounts, shared state, or sync between machines beyond the handover file. Setups for
  others at the school, each on their own machine, are "The app for the whole school", in `codebase-ideas.md`.
- Tracking tasks finer than profiles: no projects, task lists or clients.
- Calculating pay as payroll does, or invoicing: the app counts hours per profile and shows a rough pay estimate; real
  pay is worked out outside it. Overtime in the estimate comes in a later phase ("Overtime pay in the estimate", in
  `open-questions.md`).
