# Code: carry-over

What of TimeFold's code is kept for the owner's next projects, and in what shape. Each decision follows the template in
`../README.md`, and is cited by its title.

## Parts are carried over whole, as a parts bin (2026-12-04)

**Decision:** `tauri-svelte/timefold-carry-over/`, in the owner's `modules` repository (`github.com/J-manLans/modules`),
holds TimeFold parts lifted out whole, for the owner's next project to take when a talk there shows one fits, the
monthly budget first. A part is copied, never moved: TimeFold keeps its own files. Each part is a folder of everything
it needs, or of all but another part it uses, which its note names and which goes beside it in the next project as it
sits here: its Svelte components, the TypeScript they count with, its CSS and the design tokens it reads, its Rust only
where it has some, and its tests, edited to the copy. Its code and names stay as they are; only its ties to TimeFold are
cut, each marked in the code with `PLUG:` and what it expects there, such as "three colours handed in" where it took a
profile's. A `NOTE.md` in each part says what it is, what each `PLUG` wants, what it depends on, and how it looks and
behaves in TimeFold. Parts are chosen one at a time, by the owner, as the next project comes into view. One gallery page
shows every interface part working, a section each, with sample values and controls to move them (`npm run gallery`),
and `npm test` runs every part's tests, so the folder stays green. Both run from `tauri-svelte/`, whose tooling,
TimeFold's at its versions, every module of that stack shares, so the folder has no `package.json` of its own and comes
into a new project as it is. The folder left TimeFold's repo with its history, and nothing of TimeFold reads it.

**Why:** an agent here knows TimeFold's code, its ties and its tests, so cutting a part loose costs little now; a fresh
agent in the next project would have to read its way into TimeFold to find the same seams, at a far higher price in
tokens, and could miss one. A part kept whole, with its tests, is lifted in and checked green before anything is
connected; the `PLUG` marks and the note answer at once whether it plugs in directly, and what to connect if not. The
next project proves which parts are shared, as a second user proves a shared piece; nothing is reshaped before it does.
The gallery shows a copy really works before a project relies on it, and moving values shows what tests cannot, such as
the bar counting. In `modules`, the parts sit beside the owner's other reusable pieces, of any stack, so a new project
looks in one place.

**Rejected:** a general library, made for no project, its parts renamed and their TimeFold rules taken out: its shapes
and seams would be guesses, kept and tested for users that may never come; a library is lifted out later, once two
projects share copied pieces. Only a list of the parts worth taking, nothing lifted: the untangling would wait for an
agent that knows TimeFold far less. Each part as a small Tauri app of its own: its config, Cargo project and build would
outweigh the part, age before use, and be read past by the next agent; the next project is a Tauri app already.
Screenshots of each part: they show no motion, and go stale. Keeping the folder in TimeFold's repo: it would wait in a
finished app, run by its tools, where a new project does not look. A repository for the carry-over alone: modules from
other projects and stacks belong beside it.

**Revisit if:** the next project needs a part reshaped before it fits, more than its `PLUG` marks say; or a second
project takes the same part, when a shared library may pay.
