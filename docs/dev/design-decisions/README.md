# Design decisions

The template, the principles most decisions follow, and every decision's title by area, each area linking the file that
holds its decisions. Read this index before a design opinion, and the area files the opinion touches. Present tense:
what is true now. Open questions stay out (`../open-questions.md`); so does state (`../roadmap.md`). Cite a decision by
its title, "in `design-decisions/`"; a split then changes only this index.

## Template

```
## Title (date last settled)

**Built by:** only while some of it is not built: the phase that builds it (before the roadmap is agreed, the part),
or "nothing on the roadmap yet" and what it waits on. The line goes when it is built. An entry without it is taken as
built.

**Decision:** what is true: the rule. A screen's words, sizes and times live in the prototype and then the code; a
number settled on a sketch waits here only until the code holds it.

**Why:** the reason.

**Rejected:** alternatives worth not suggesting again, each with its reason.

**Revisit if:** the condition that would reopen it.

**Cases:** only while some are not yet tests: concrete examples, given this, expect that. Each case leaves when its
test is written.
```

When a decision changes, rewrite the entry to say what is true now; a reversal that still matters becomes a rejected
alternative. **Rejected** pays off most: an agent will suggest the elegant alternative that was turned down for a reason
it cannot see, and one line there stops it. **Built by** exists because a present-tense decision written before its code
reads as a description of the code. **Cases** keeps what was agreed in talk until its part is built ("Tests come first,
from the owner's rules"); a case that checks two decisions goes under the one it mainly checks and names the other by
title.

## Principles

- **One click to start or stop.** Anything that slows the click down needs a strong reason.
- **The record is the owner's and stays on their own machines.**
- **Work time is time present minus errands.** Every total in the app and in reports is counted this way.
- **A signal tells the owner something they can act on.** An effect for its own sake is left out.
- **Figures that mean alike behave alike.** The flex bar's number and the ceiling wheel's turn to the neon by one rule:
  past their line.

## Decisions by area

### Scope (`scope/`)

**Boundaries (`scope/boundaries/`)**

- [One user, offline, on the owner's machines](scope/boundaries/app.md)
- [The app is in Swedish](scope/boundaries/app.md)
- [A plain window app](scope/boundaries/app.md)
- [What the app does](scope/boundaries/app.md)
- [Handover between machines](scope/boundaries/record.md)
- [Old history is pruned past three years](scope/boundaries/record.md)

**[First start](scope/first-start.md)**

- A first install starts fresh or imports
- A record that cannot be read offers the newest copy

### Stack (`stack/`)

**[The tools](stack/tools.md)**

- Tauri, desktop on Windows and Linux
- Svelte with TypeScript for the interface
- Rust touches the disk; TypeScript knows the record

**[The record's file](stack/record.md)**

- The record is one JSON file

**[Releases and the updater](stack/releases.md)**

- The app reaches each machine as an installer from a GitHub release

### Code (`code/`)

**[Writing and testing](code/writing.md)**

- Tests come first, from the owner's rules
- Code style

**[Carry-over](code/carry-over.md)**

- Parts are carried over whole, as a parts bin

**The look (`code/look/`)**

- [The scales](code/look/scales.md): The look is a few scales, picked in each part
- [Shared looks](code/look/shared.md): Shared looks are written once

### Recording (`recording/`)

**[Clicking](recording/clicking.md)**

- One start/stop button and a profile list
- The app opens on the running profile, or the last one on screen
- The last click can be undone for a few seconds
- A running entry from an earlier day asks

**[Time away](recording/time-away.md)**

- Time away is a gap or an added break
- Entering a length of time

### Profiles (`profiles/`)

**[What a profile is](profiles/profile.md)**

- Profiles label the hours
- A profile with hours is archived, one without is deleted

**[The ceiling](profiles/ceiling.md)**

- The other profiles share a ceiling
- The ceiling's trend

**[Pay and settings](profiles/pay-and-settings.md)**

- A pay estimate per profile
- Settings change from a date

### Time (`time/`)

**[Counting](time/counting.md)**

- Expected hours: 6 a day, Monday to Friday
- Time counts on the day it was worked
- A click is saved as the minute on the clock
- A day owes its expected hours only when work started on it
- The app's month is the calendar month

**[Flex days](time/flex-days.md)**

- A flex day can be marked ahead, and the screen counts it at once

### Corrections (`corrections/`)

**Editing (`corrections/editing/`)**

- [The popup](corrections/editing/popup.md): Editing an entry on its line
- [Gaps](corrections/editing/gaps.md): A gap divides an entry
- [The break](corrections/editing/breaks.md): An edited entry's break

**[The line](corrections/line.md)**

- The line's view holds still while a handle is dragged
- A clicked handle steps by the minute

**[Joining](corrections/joining.md)**

- Two entries join by docking

**[A running entry](corrections/running.md)**

- A running entry is edited at its start

**[Writing and deleting](corrections/writing.md)**

- A forgotten entry is written in the gap where it belongs
- An entry is deleted from its edit

**[Marks and reasons](corrections/marks.md)**

- Entries remember how they were made
- Every edit carries a reason

### Main screen (`main-screen/`)

**Layout (`main-screen/layout/`)**

- [The main screen has a controls side and a dashboard](main-screen/layout/screen.md)
- [A narrow window stacks the dashboard over the controls](main-screen/layout/narrow.md)
- [The app is zoomed as a whole](main-screen/layout/narrow.md)
- The menu (`main-screen/layout/menu/`):
  - [The menu has tabs, with every value locked behind "Ändra"](main-screen/layout/menu/tabs.md)
  - [The Om tab shows the version](main-screen/layout/menu/tabs.md)
  - [A value's date is picked in a calendar](main-screen/layout/menu/dates.md)

**Look (`main-screen/look/`)**

- [The look: a fresh display face, mono text and soft buttons](main-screen/look/face.md)
- [A light or dark theme, following the system](main-screen/look/theme.md)
- [Motion can be switched off in the app](main-screen/look/motion.md)

**Figures (`main-screen/figures/`)**

- [The flex bar](main-screen/figures/flex-bar.md)
- [The ceiling wheel](main-screen/figures/ceiling-wheel.md)
- [Today's pie](main-screen/figures/todays-pie.md)

**[Colours](main-screen/colours.md)**

- Each profile carries its colours

### Reports (`reports/`)

**[How it is made](reports/making.md)**

- The report is a PDF
- The report is made in the Rapport tab

**What it shows (`reports/contents/`)**

- [A report covers one month](reports/contents/overview.md)
- [The overview has a column for each account](reports/contents/overview.md)
- [The report lists the days the balance moved](reports/contents/overview.md)
- [The report's full lists keep each account apart](reports/contents/full-lists.md)
- [The full lists follow the overview's columns](reports/contents/full-lists.md)
