# The budget: the opening prompt

The first thing the agent reads in the new budget project, as its owner's opening idea ("The owner opens with the
overarching idea", in the agent-docs starter). It goes with this folder. It says what the app is, what the owner has
already decided, what this parts bin is and how to use it, and what is still open. It designs nothing: the design is
Phase 0's work, in design mode, with the owner.

## The app

A monthly budget for the owner, on his own machines: a desktop app, used where he is, the data his alone.

- **Income and expenses per month,** with recurring items, such as a salary or the rent, that come back each month until
  they change or end. No spending categories such as food or rent: an item is income or an expense.
- **The stock and fund portfolio,** kept as holdings and their counts, not as values. An "Update prices" button fetches
  the prices with no login, and each month's values are saved as a dated snapshot, so a past month keeps the prices it
  had. A price that fails to fetch is typed by hand.
- **A savings goal:** the monthly target, and what was actually saved against it.

## What the owner has decided

Write each as a first decision; they are his, said before the questioning starts.

- **The stack:** Tauri 2, Svelte 5 and TypeScript, the Rust half only touching the disk, on Linux and Windows. The owner
  develops on Linux only. It is the stack of TimeFold, his time-tracking app, where every part in this folder comes
  from.
- **English,** with every word the app shows kept in one place from the start, so another language is a translation and
  not a hunt through the code. The parts in this folder are in Swedish: their words are translated as each is lifted.
- **The data is local,** in a file on the machine, typed in by hand: no bank import, and no sync between machines except
  an export and an import of the file, as TimeFold does.
- **Two currencies, SEK and EUR, with room for more.** Every amount, income, expense or holding, carries its own
  currency and shows in it. Totals and the savings goal are in one home currency, SEK. The exchange rate is fetched by
  "Update prices", with no login, saved in the month's snapshot so a past month keeps its rate, and typed by hand when
  it fails.
- **Room for a second person, not built for one.** One day another person's budget may be added beside his. From the
  start, the data says whose each item and holding is, though there is only the owner; a shared view, splitting costs
  and who sees what wait until it is real.

## The parts bin

`carry-over/`, the folder this prompt is in, holds parts of TimeFold lifted out whole: their components, the code they
count with, their CSS and tokens, any Rust, and their tests. Each has a `NOTE.md` saying what it is, what it needs, and
its `PLUG:` marks, where it was tied to TimeFold. Read `README.md` here first; `npm run gallery`, in TimeFold, shows
each working.

How to use it:

- **A part comes in when a talk shows it fits,** not before. Name it to the owner, with what it would do here, and let
  him decide.
- **Lifted whole, then connected:** copy its folder in, with any part its note says it needs; run its tests green as
  they are; only then connect each `PLUG` to this project. Reshape nothing before it is in use here.
- **A part that needs more than its `PLUG` marks say** is worth telling the owner: it is what decides whether a shared
  library ever pays.

Parts that may fit, as hints only:

- `flex-bar/`: a value from a 0 line, plus or minus; saved against the goal.
- `ceiling-wheel/`: a month against a limit, what goes over on a second lap; a month's expenses against its budget.
- `dated-settings/`: a value in force from a date until the next; a salary or a recurring item that changes.
- `record/`: the data's file saved safely, with daily copies, an export and an import, and the machine's own settings.
- `fields/`, `calendar/` and `locked-value/`: amounts typed in place, a date picked in a calendar, a value changed from
  a day on.

## What TimeFold taught

Beyond what the starter says:

- **WebKitGTK, the Linux window, has its own traps:** a fade can leave its last frame on screen until a resize, the
  window's least size can land smaller than the config sets, and a built app's theme can follow only the desktop's while
  dev works. TimeFold's `docs/dev/procedures/debugging.md`, "Known traps", has each with its cause and fix.
- **Money and time are counted in whole units:** TimeFold counts seconds, never fractions of hours; amounts are best
  kept in whole öre and cents, rounded only when shown.

## Open for the first sessions

Add these to `open-questions.md` with what the pitch raises; the owner has not answered them.

- Where the prices and the exchange rate come from, with no login, and what happens when the source changes.
- What a recurring item is: monthly only, or also yearly and quarterly; and how one that ends, or changes, is entered.
- How a month closes: whether a past month can be corrected, and what a correction leaves behind.
- What the savings goal counts as saved: what is left of the month, money moved into savings, or the portfolio's growth.
- What the main screen shows first.
