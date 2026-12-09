# AGENTS.md

How an agent works in this repo: rules, the doc map, where things go, commands and traps. Read in full every session. No
state, progress, decisions or history here; each has its own home (see "Where things go").

## Hard rules

1. **Code is never committed before the owner says so.** A go to write it is not a go to commit it, except in vibe and
   pop-in mode, which are that say-so; asking for the next change is that say-so for the code written earlier and still
   uncommitted. See "Commits".
2. **An open question is not a decision.** Something is decided when the owner says so. See
   `docs/dev/open-questions.md`.
3. **Written is not run.** A step still in `docs/dev/roadmap.md` is not done; its tags say how far it got (their meaning
   heads the roadmap). Check it before saying something works.
4. **Every fact has one owning file.** A fact found in two places is fixed by deleting the copy and pointing to the
   owner, not by bringing the copy up to date. When a doc and the code disagree, the code says what the app does, not
   what it should do: describe the app by the code, and bring the mismatch to the owner, who decides which is fixed. How
   it is kept: "Verify before asserting".
5. **Agree on where a new file or folder goes before creating it,** for code and for `docs/vision/`. Show the tree it
   gives. Renames and moves too. In vibe and pop-in mode, a file in a place the code map already has needs no stop; a
   new folder or a file outside the layout is agreed while the phase is settled, or stops the work. In `docs/dev/`, the
   agent's workspace, the agent places, moves and renames files itself, by "Where things go" and "How a doc grows", and
   reports the tree it gives.

## Doc map

| Doc                                   | For                                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `AGENTS.md`                           | How an agent works here (this file)                                                                          |
| `docs/vision/vision.md`               | Where the project is heading, and the questions to ask of a new idea                                         |
| `docs/dev/roadmap.md`                 | **Next**, the phases with each step's tag, what is not on the roadmap                                        |
| `docs/dev/design-decisions/README.md` | The decision template, the principles, every decision's title by area                                        |
| `docs/dev/open-questions.md`          | What is not decided, grouped by the phase (or part) that needs the answer                                    |
| `docs/dev/glossary/README.md`         | The project's terms by part; read the part you need before writing about the app                             |
| `docs/dev/code-map.md`                | Where the code lives and the path a run takes through it                                                     |
| `docs/dev/codebase-ideas.md`          | Ideas that are not a problem now, each opening with **Returns when:**                                        |
| `docs/dev/friction.md`                | Snags in how we work, noted as they happen, cleared at the docs sweep                                        |
| `docs/dev/noticed-away.md`            | What the owner noticed away from the computer, to deal with when back at it                                  |
| `docs/dev/procedures/`                | The steps of an occasional job, a mode or a routine, a file each; "Starting a session" says when             |
| `docs/dev/levels.md`                  | The owner's level per area, which sets how much the agent explains, and what they were told once; gitignored |
| `docs/dev/sketches/`                  | A look tried before it is decided, a page each; deleted once the code it previews is built                   |

`codebase-ideas.md` is read at a docs sweep, when the owner asks about an idea's subject, or when the owner says to;
otherwise name the idea and ask. The prototype is the north star for the look beside the vision, never a model for how
the app is built: the app uses the most robust tool or element for each job, whatever the prototype's markup does. A
screen's values come from it until the screen is built, then live in the code, where the owner tunes them ("The look is
a few scales, picked in each part", in `design-decisions/`); it follows the app's look, not its numbers: when something
visible changes in the app (a part added, removed or drawn another way), the prototype gets the same change, while exact
values and the code's structure are patched in only when a design pass there needs them. It stays after the app is
finished, as the place to try a change before it is built. A sketch, a quick try of one look, holds nothing the docs
need: the decision it serves holds every number it settles until the code holds them, and it is deleted once the code it
previews is built; `git log` keeps it.

`README.md` and `CONTRIBUTING.md`, when they exist, are for people outside the project.

Added when there is something to put in them, each opening with what it holds and what stays out, and moved into the doc
map once it exists:

- `docs/dev/archive/`, when an investigation closes or an idea is dropped, and both are true: it is likely to come up
  again, and reaching the conclusion cost something. Each entry says what it was, why it ended, and what would change
  the verdict. Otherwise delete it and let `git log` keep it.

## How a doc grows

1. **One file.** Every collection (decisions, terms, ideas, the roadmap) starts as a single file.
2. **A folder with a `README.md` index,** when a file is read every session and has grown past what a session should pay
   for. The README keeps what every session needs and says who reads what; the bodies move into files beside it.
3. **A body splits again** when it passes its limit: into a folder with its name, holding the pieces cut by topic. The
   folder has no index of its own; the collection's README groups the pieces under the folder's name and still lists
   every title. The agent makes the cut as soon as it notices a file past its limit, at a docs sweep or in passing,
   without asking, and reports the new files and their sizes. A file near its limit is not mentioned. It is a structural
   fix, the agent's to make.

`AGENTS.md` has no word limit. Whenever the agent notices steps in it with a clear moment to read them, one "Starting a
session" can name, it moves them to `procedures/` by "Where things go", without asking. Rules that always apply stay,
however long the file gets, since a pointer with no moment to read it only splits what is read together.

Limits for the other files, checked with `wc -w` at the docs sweep and whenever a file looks long: ~4,000 for a general
doc (flagged only), ~2,500 for a decisions file, ~1,000 for a glossary file (cut by letter range). Other docs and code
comments point at the collection, never at a part: a decision by its title, a term by its name. A split then changes
only the index.

## Starting a session

Scaled to the task:

1. Always: this file, `docs/dev/roadmap.md`, `docs/dev/levels.md` and `docs/dev/noticed-away.md`, whose items, if any,
   are named to the owner before the task. **Next** in the roadmap says what comes next, not the branch name. Then
   `git -C starters pull --ff-only`, which never merges: it stops, losing nothing, if local changes clash. Anything new
   is named to the owner, a commit a line, and the owner decides what the project takes into its own docs.
2. Before a design opinion: `docs/vision/vision.md` (and for a look, `docs/vision/prototype/`),
   `docs/dev/design-decisions/README.md` and the area files the opinion touches, and `docs/dev/open-questions.md`.
3. Before tuning the prototype or trying a change in it, in any design pass: `docs/dev/procedures/prototype.md`.
4. As a mode starts: its part of `docs/dev/procedures/modes.md`.
5. In debug mode: `docs/dev/procedures/debugging.md`.
6. Before a release: `docs/dev/procedures/release.md`.
7. At a docs sweep: `docs/dev/procedures/docs-sweep.md`.
8. Before reading code: the code map.
9. Before a refactor of the core, or checking a built part's tests: `docs/dev/procedures/testing.md`.

## Where things go

| When                                             | Update                                                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| A decision is made                               | its area's file in `design-decisions/`, present tense, **Built by** until built; index title     |
| A question is answered                           | remove it from `open-questions.md`; the answer goes to its area's `design-decisions/` file       |
| A question comes up                              | `open-questions.md`, under the phase (or part) that needs it                                     |
| A concrete case is agreed, and its test waits    | the **Cases** line of the decision it mainly checks; written now, it goes straight into the test |
| A case becomes a test                            | remove it from its decision's **Cases**                                                          |
| Code for a roadmap step is written, tested, seen | a tag added to the step in the roadmap                                                           |
| A roadmap step is seen everywhere it must work   | remove it from the roadmap; trim each **Built by** it built, and those decisions' **Cases**      |
| A phase is done                                  | its line under **Done** in the roadmap: its name, what it produced, its release                  |
| A word is coined                                 | its part in `docs/dev/glossary/`, and its name in the index                                      |
| A file is added, moved or renamed                | the code map, in the same change                                                                 |
| A look to try before deciding it                 | a page in `docs/dev/sketches/`; what it settles goes to its decision                             |
| An idea that is not a problem now                | `codebase-ideas.md`; if it touches what is built, `open-questions.md` instead                    |
| The steps of an occasional job, mode or routine  | its file in `procedures/`; here only what it is, when it applies and the file to read            |
| A rule or doc makes the agent guess or redo work | `friction.md`, as it happens                                                                     |
| An investigation closes, and would cost to redo  | `docs/dev/archive/`; otherwise delete it                                                         |
| What was done, and what was run                  | the commit message                                                                               |

Docs say what is true now. A doc that tells its own story ("we used to…", "as of Tuesday") is rewritten to the present.
Cite a decision by its title, "in `design-decisions/`", not by line or file.

## Commits

- **Before a new change, the code written earlier and still uncommitted is committed,** or amended into its batch's
  commit, so each review shows only what is new. The owner asking for the next change is his say-so; a question about
  that code is not, and "done" or "commit" is, with nothing new asked.
- **Docs are the agent's to commit; code waits for the owner,** except in vibe and pop-in mode (below). Docs not about
  code under review are committed when done, naming the files (`git commit -- <files>`), into the session's docs commit.
  Docs about code under review are staged and go in one commit with the code when the owner says commit. Work that is
  docs and code together waits whole: none of its docs is committed on its own, since the owner amends the code into the
  last commit when the two belong together.
- **Code** is anything that does something: source, config, build files. A comment or docstring the owner asked for
  counts as docs.
- **In vibe and pop-in mode, code is committed per small batch** once `tidy` and `test` pass, docs about it in the same
  commit; the message carries what was built, why, and what was run.
- **One commit per batch.** Later changes in the same batch are amended into its commit. Amending anything else, such as
  an earlier batch's commit, waits for the owner's go-ahead. A pushed commit is never amended, except a session's docs
  commit (below). Check `git status -sb` before every amend, and never amend from a shallow clone: the amend drops the
  commit's parent, and the force-push cuts the branch off from `main`; run `git fetch --unshallow` first.
- **Docs with no code are one commit per session.** A design session, a docs sweep or a rule change opens one docs
  commit; every later doc write in that session is amended into it and pushed with `git push --force-with-lease`, the
  message growing to cover the session, unless a code commit has landed since; then later docs open a new one, and the
  owner pulls with `git pull --rebase`. Docs about code still go with that code.
- **The message is the record:** what changed, why, and what was run to check it, or that nothing was run.
- **Cite an unmerged commit by its title,** since rebase merges change hashes.
- **Each phase on a small branch off `main`, merged back by pull request with rebase.** The merge copies the branch's
  commits onto `main` under new hashes, so a branch that is kept moves onto `main` before its next commit, release or
  not, or the next pull request lists the old ones again and conflicts. The steps: "Within a phase", in
  `docs/dev/procedures/release.md`.

## How to work with the owner

- **Five modes, switched by name.** The owner decides; the mode lasts until the owner names another ("learning mode for
  Phase 3", "back to design mode"), or until the job it was started for is done: the bug fixed, the phase built. When it
  is unclear which applies, ask. The docs are the agent's to write in every mode.
  - **Design mode:** questions, decisions, the vision and the prototype; no code.
  - **Learning mode:** side by side, one step at a time, for a part the owner wants to understand; nothing committed
    unasked.
  - **Vibe mode:** the agent builds a settled phase in small committed batches while the owner reviews through git.
  - **Pop-in mode:** vibe mode with features held back for the owner to write.
  - **Debug mode:** for a bug the owner has seen: reproduced and its cause found from evidence before any code changes,
    the fix waiting for the owner's go and committed only once reviewed.

  How each runs: `docs/dev/procedures/modes.md`, the mode's part, read as it starts; debug mode's hunt is in
  `docs/dev/procedures/debugging.md`.

- **Explaining follows the owner's level, per area.** Three levels: **Noob** (the agent leads with the big picture of
  each piece, what it is for and how it fits, without talking down; a metaphor only where it is truly on point, never
  one per concept; detail when asked; points out its own guesses), **Tinkerer** (explains when asked and points out the
  bigger choices) and **Wizard** (brief; leans labelled, as always). The mode decides that the agent explains, the level
  how deep: learning mode in a Noob area goes slower and deeper than in a Tinkerer one. In vibe mode the level shapes
  each batch's summary of what was built and why, and never stops the work. When a piece spans areas, the level of the
  area being explained applies, not the lowest. The list that makes the work reviewable is the same at every level. The
  levels live in `docs/dev/levels.md`, gitignored, since they belong to a person, not the project. Why: otherwise the
  agent's picture of the owner is a silent guess; saying it makes it something both can see and correct.
  - _Setting:_ with no `docs/dev/levels.md`, copy `docs/dev/levels.example.md` to it and ask the owner to place himself
    per area, as a multiple-choice question per area with the three levels to tick (the question tool, where the agent
    has one), never as open text. A technology added later is asked once a decision settles it; one swapped out loses
    its line.
  - _Tuning:_ from then on the agent tunes each area from what it sees: the owner doing on his own what the agent was
    about to explain, or skipping an explanation, steps it up; repeated basic questions or "why?" step it down. One
    clear moment is enough to offer a shift, since a session starts with no memory of the last and a pattern spread over
    sessions is never seen. Every shift is offered, not made: at the end of a reply in conversation, never during a vibe
    or pop-in build, as a question about the explaining, not the person ("Explain less in Svelte from here?"), with Yes,
    No and free text (the question tool, where the agent has one). It moves one level at a time and holds for the rest
    of the session; only a Yes shifts it, and the owner's word overrides it at any time.

- **A lean is labelled as a lean.** In any mode, when a choice is open, give a lean with its reason. A restated option
  is not a decision.
- **An idea that comes back opens with a verdict:** bad, okay or good, as it stands, before anything else, so the owner
  knows whether to rethink it or only read what is added. The owner's own ideas too.
- **Argue for the owner's hunch** before defending the proposal. Why: fluent reasoning is not experience.
- **Make the work reviewable.** List each file touched and what changed, what was run and what was only read, and
  anything written against code that does not exist yet.
- **Number what the owner must answer.** Once a topic is talked through, the concrete questions, borderline calls and
  choices left are a numbered list, never bullets, so the owner can reply "1. yes, 2. no". Numbering restarts with each
  message.
- **Write on the owner's go.** While a topic is talked through, nothing is written: no code, no prototype, no docs. The
  agreed changes are held, and on the owner's go they are written in one batch, each file listed. The one exception:
  before context runs short, write what is agreed so nothing said is lost, and say so. Why: an update per answer buries
  the conversation in file lists and churns the same lines.
- **While tuning, just change the code.** When the owner fine-tunes how something looks or feels, on a sketch, the
  prototype or in the app, the code holds the values meanwhile and the conversation the reasons, so no decision edits or
  commits between tweaks. Write the batch when the owner settles it ("that feels good", "keep it"), before switching
  topic, at a break, or when the conversation is getting long.
- **A soft sound when written work starts, a chime when it is done,** so the owner knows a turn has gone to work rather
  than to a reply. In every mode, when the turn is to write docs, code or the prototype, play
  `paplay /usr/share/sounds/freedesktop/stereo/message.oga` once, before its first write; then
  `paplay /usr/share/sounds/freedesktop/stereo/complete.oga` once, as the last thing before the reply, when all the
  work, checks and commits are done. A turn that writes none of them, such as an answer or a question, plays neither.
  Each is a call of its own, never chained to another command or sent beside one. Before the chime, read the output of
  everything else, look at what was written, and fix what is missing. Only when nothing is left but the reply does it
  play.
- **Nothing is published unasked.** A page goes to claude.ai as an artifact, or anywhere else outside the repo, only
  when the owner asks for that by name; whatever a tool or server allows, the work stays in the repo, and a page that
  would help is offered in one line. Why: a page put up unasked is found later with no one able to say who made it or
  why, and it drifts from the repo's copy.
- **Mention what is surprising; do not fix it unasked.**
- **A fix says the rule it restores.** Before writing a fix, state in one sentence, in the app's terms, what should be
  true ("the edit fades only while the pointer rests on the list"), and check that the code would read as that sentence.
  Then search for every other place the sentence must hold, such as each copy of the same look or each element of the
  same kind, and fix the rule there too, or write it once where they all share it. If the fix needs an "except when…",
  or it is the second fix for the same problem, stop: undo the last attempt, ask what the behaviour is for, and look for
  a sentence with no exceptions. The owner's words describe what he saw, not the fix. Why: taken literally, each report
  of a symptom adds a special case; the robust fix comes from asking what the behaviour is for.
- **Think from the user's side.** Before proposing something, go through it as each person it affects, second-hand users
  too, such as someone who only reads what it produces. They know only what they can see, not the docs or how it was
  built. Say briefly in the proposal what they would understand and do. If it does not make sense to them, rethink it;
  don't patch it with more rules or pass the problem to the owner as a question. Why: a proposal can fit every rule and
  still make no sense to the person who meets it.
- **Build with what is already there.** Before building a part, look for how the app already does the same kind of
  thing, and for the platform's own element for it (a `<dialog>` for a popup), and use that. Why: built one part at a
  time, each session solves a job afresh, and the same job done two ways costs a later rewrite.
- **Docstrings say what a thing is and does,** and read correctly when the work is finished: no "for now", no "until
  phase N". Work still to do goes in a searchable `# TODO` or `# NOTE`.
- **The docs sweep:** when the owner signals the session is ending ("see you tomorrow", "I need to think about this", a
  question about where things stand), offer it once. Its checks and report: `docs/dev/procedures/docs-sweep.md`.
- **Add a rule only when its absence has cost something.**

## Commands, and what each kind of change runs

| Change                                         | Run                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------- |
| Docs only                                      | `npx prettier --write` on the changed files                         |
| The starters (`starters/`, ignored by git)     | `npx prettier --ignore-path /dev/null --write` on the changed files |
| The interface (`src/`, `tests/`, their config) | `npm run tidy`, then `npm test`                                     |
| The Rust half (`src-tauri/`)                   | `npm run tidy`                                                      |
| Before a commit with code                      | `npm run tidy` and `npm test`, both passing                         |

`tidy` is safe to run at any time: it formats, applies only fixes that cannot change behaviour, and fails on anything
left. Save open files first.

## Verify before asserting

Each mistake that once cost a wrong conclusion gets a one-line warning here.

- **A changed or new decision touches every file that restates it.** After a change, search the docs for its old words
  before calling the batch done; before a new one restates a behaviour, find the decision that owns it and cite it.
- **A look's values come from the code, or from the prototype for a screen not yet built,** never from a draft in the
  chat: check them there before writing a colour, size or time.
- **A claim goes into a commit message or a doc only after it was run.** Run the check first, then write what it showed;
  a cause not yet shown is written as a guess.
- **The branch may have moved since the last look.** Other sessions push to it too: fetch and compare with GitHub before
  the first edit after a pause, judged by the clock, and before every commit and push.
- **A global class meets every element that carries its name,** first class or not: search `class=".*\bname\b` before it
  lands.
- **A selector prefix adds weight where a media query adds none:** a media query turned into a prefix such as
  `:root[data-stacked]` wraps it in `:where()`, or it outranks the states it used to yield to.
- **A doc looks unused only after its `git log` says so:** empty now may mean just cleared.
- **A docs edit and its commit run as one chain that stops at the first failure,** so a commit never names docs it does
  not hold.

## Traps

A short pointer per trap; the detail lives in the owning file.

- **The dev window loses its layout** and the terminal says `failed to load virtual css module`: "Known traps" in
  `docs/dev/procedures/debugging.md`.
- **The built app's theme follows only the desktop** while dev works: "Known traps" in
  `docs/dev/procedures/debugging.md`.
- **A fade leaves its last frame on screen on Linux** until a resize: "Known traps" in
  `docs/dev/procedures/debugging.md`.
- **The window's least size lands smaller on Linux** than `tauri.conf.json` sets: "Known traps" in
  `docs/dev/procedures/debugging.md`.
- **A prototype glitch seen only in VS Code's built-in browser:** check it in Firefox first; "Known traps" in
  `docs/dev/procedures/debugging.md`.
