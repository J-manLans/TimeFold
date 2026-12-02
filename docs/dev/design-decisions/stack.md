# Stack

What the app is built with. Each decision follows the template in `README.md`, and is cited by its title.

## Tauri, desktop on Windows and Linux (2026-11-14)

**Decision:** the app is built with Tauri: a web-style interface on the system's webview, with a Rust backend, packaged
as one small program for Windows and Linux.

**Why:** the app runs on the owner's Windows work computer and Linux home computer, and its interface has animation and
custom controls (the flex bar, the ceiling wheel, the clock picker) that a web-style interface makes easy. Tauri gives a
small program that starts fast, and the owner wants to try it. On Linux the webview is WebKitGTK, which can lag on newer
CSS and animation, so animations are tested on Linux early.

**Rejected:** Electron: the same Chromium everywhere, but a program of about 100 MB for a small tool. Python with
Tkinter or Qt: custom animated controls are harder. A local web page in the browser: browser storage can be wiped, which
is risky for a record the boss relies on. A phone app: the owner clicks at a computer.

**Revisit if:** WebKitGTK cannot show the interface acceptably on Linux.

## Svelte with TypeScript for the interface (2026-11-14)

**Decision:** the interface inside Tauri is written in Svelte, with TypeScript for its logic and plain CSS in each
component's own style block. No CSS framework. It is plain Svelte built by Vite, one page mounted from `src/main.ts`,
not SvelteKit.

**Why:** the main screen is a few live figures that follow the data and animate as it changes; Svelte keeps the screen
in step with the data and has tweened values and transitions built in (a number counting up, an element animating in or
out), where plain TypeScript would need that wiring by hand. Its components are written in TypeScript, which the owner
knows, and their CSS is ordinary CSS, scoped to the component, which the owner enjoys writing. It is a modern tool the
owner wants to learn, and its idea, components that follow the data, carries over to other frameworks.

**Rejected:** plain TypeScript: every update and animation would be wired by hand. React: more machinery than an app
this size needs. A CSS framework such as Tailwind: the owner prefers writing the CSS. SvelteKit: its routing and server
rendering are for websites; one window uses neither, and Tauri's SvelteKit template spends its config turning them off
(`ssr = false`, a static adapter).

**Revisit if:** Svelte's animation does not run well on WebKitGTK, or the build step costs more than it gives.

## Rust touches the disk; TypeScript knows the record (2026-11-15)

**Decision:** the Rust half reads and writes files and knows nothing of what they hold: reading the record, the safe
save, and the daily copies, each a Tauri command. The TypeScript half knows what a record is (its shape, its version,
the check on opening, the counting) and reaches the disk only through those commands, with `invoke`.

**Why:** the owner wants to learn Rust, and this is a small, well-bounded first piece of it. Rust can also force a write
onto the disk before the swap, which Tauri's file plugin cannot (its file handles have no sync, checked on version
2.7.1). The meaning of the record stays in one language, tested with Vitest; the disk work is small and tested beside
its Rust code.

**Rejected:** the file plugin from TypeScript, with no Rust of the owner's own: the usual way for a small Tauri app, and
nearly as safe, but it cannot force the write, and it would leave Rust untried.

**Revisit if:** the Rust half grows meaning of its own, or the owner wants one language after all.

## The record is one JSON file (2026-11-28)

**Decision:** each machine keeps the record in one JSON file, `record.json` in the app's data folder (named by the app's
identifier): profiles, settings, entries with their added break, and opening figures, with a version number for its
shape. A save writes a temporary file, forces it onto the disk, and then swaps it into place, so a crash leaves the old
file whole. On opening, the app checks the file and says plainly what is wrong rather than guessing: a file that is not
valid JSON, or not a record's shape, is named as such and the newest copy is offered ("A record that cannot be read
offers the newest copy"). No file at all means no record yet, and the welcome screen opens ("A first install starts
fresh or imports"). A file of an older version is upgraded to the current shape; a file of a newer version, at opening
or at import, is refused with a plain message to update the app on this machine first, and left untouched. The handover
file is the same JSON, with the time it was made. Every new entry and profile gets its id from `crypto.randomUUID()`,
with no check, so two machines never hand out the same one; ids made before keep their old form, and a fresh record's
first profile is `p1` on every machine, the same profile by design. The theme, and the profile last on screen ("The app
opens on the running profile, or the last one on screen"), are in a small settings file of the machine's own, which is
never exported; the profiles' colours are in the record. On each day the app starts, once the file has passed the check,
it is copied into `copies/`, a folder beside it, unless that day already has a copy or the file is the same as the
newest copy; saves copy nothing. The last 31 copies are kept, however many days they span.

**Why:** the record has shape (entries hold breaks; settings change from a date), which JSON holds in one readable file.
At about four entries a day, ten years is a megabyte or two: rewriting it on each save and counting in memory are
instant. The swap makes the one real risk, a half-written file, cheap to avoid; forcing the write first keeps a crash
just after the swap from leaving an empty file. The version number lets a newer app read an older file, and refusing a
newer one keeps an older app from saving it back without the fields it does not know, since the shape changes with most
phases. The handover being the same file makes export nearly free, and the machine's own settings file keeps the theme
out of it with no special rule. Random ids let an import keep this machine's rows beside the file's ("Handover between
machines"); at 122 random bits a clash is too unlikely to check for, and the old ids are text like the new. The copies
cover a broken file, a bad hand edit or a stale import; a copy made at start from a file that has just passed the check
is always readable, even when the file is broken later while the app runs, and dropping one the same as the newest keeps
31 different states. 31 copies reach at least a month back, so anything noticed while making a month's report can still
be recovered from before it went wrong; they cost a few kilobytes each.

**Rejected:** SQLite: sturdy and quick to query, but not readable, and its queries go unused at this size. CSV: one flat
table per file, so the shape would need several files tied by IDs. No backup: one bad import could lose the record. 14
copies: a fault noticed at the month's report could be older than the copies. Reading a newer version and ignoring what
it does not know: the next save would drop it. The copy made by the day's first save, from the file on disk: a file
broken while the app ran was copied as it was. The app's last saved text handed along with every save for the copy:
every save would carry it, for what one copy at start does. Checking the file before the day's first copy: an extra read
and check on the first click.

**Revisit if:** the file grows past what saves instantly, or the owner needs to query the history in ways memory cannot.

## The app reaches each machine as an installer from a GitHub release (2026-12-02)

**Built by:** Reports, for the updater.

**Decision:** the owner builds only on Linux. A release is made by pushing a version tag, such as `v0.2.0`; GitHub then
builds the installers with Tauri's action, for Windows and for Linux, and puts them on a draft release on the repo's
releases page. The owner reads the draft, tries its installer on one machine, then publishes it; every release is
published, since the updater sees only published ones. For Windows it builds two installers, both in Swedish: a
`-setup.exe`, which installs for the Windows user alone and needs no admin rights, and is the one the owner installs;
and an `.msi`, which installs for the whole machine and needs admin rights, a backup should the `.exe` fail, and the
form an IT department deploys. One machine gets one of them, never both, or it holds two copies of the program. Either
way the record is the Windows user's own, in their data folder. On Linux the owner installs the `.deb`. The action stops
if the tag and the app's version disagree. The owner's hours are in the installed app on both machines; the dev app at
home has a data folder of its own, with made-up hours for testing; a newer installer updates the program in place and
leaves the app's data folder (the record, its copies and the settings) untouched, and uninstalling keeps it unless the
owner ticks to delete it. The version is major.minor.patch, raised by hand in `tauri.conf.json`, `package.json` and
`Cargo.toml` alike, by the release procedure: one minor version per phase (Phase 1 ships as `0.1.0`), a patch for a
release within a phase or between two, and `1.0.0` the day the app is finished and the Excel backup goes.

The app has an updater. At each start it reads a small file on the newest published release, naming its version and its
installers; when that version is newer, the app opens on the menu's panel locked over the controls side, as for a record
that cannot be read ("A record that cannot be read offers the newest copy"), solid, its words centred, the dashboard
beside it showing today as usual: "Ny version", "TimeFold 0.6.0 finns.", **"Installera"** and **"Senare"** in "Starta
jobb"'s style, and the note "Du har 0.5.1." The panel is left only by its buttons, never by Esc or a click outside.
"Senare" closes it as the menu closes, the screen ready at once, and the next start offers it again. The screen is
static: each step's words take the place of the last, with no fades. "Installera" fetches the installer of the kind the
app came from, checks its signature and installs it: on Windows the `-setup.exe` with a small progress bar and no
clicks; on Linux the `.deb`, which asks for the owner's password, since a `.deb` installs for the whole system.
Meanwhile the panel says "Hämtar…", with no buttons, then "Startar om…" as the new version takes over. An install that
fails, the signature refused, the password box cancelled or the network gone, says "Uppdateringen kunde inte
installeras." and "Den här versionen fortsätter som förut.", with "Stäng", which closes the panel as "Senare" does.
Offline at start, nothing is offered. A record from a newer version, refused with the message to update ("The record is
one JSON file"), offers the same update. The first version with the updater is installed by hand, once per machine;
every later one through the app. Because of the updater, the Windows installer's page for an older version
("Avinstallera inte") keeps Tauri's words: a normal update never shows it.

Every release is signed with a key pair of the owner's own, made once on the dev machine. The public key is in
`tauri.conf.json` and so in every installed app; the private key and its password are two GitHub secrets, which the
build reads to sign, with no copy kept elsewhere once a build has signed; never in the repo, which is public. An update
whose signature does not match the app's public key is refused, and so is one whose signature names another version than
the one announced, so an older release cannot be passed off as newer.

**Why:** the dual-boot Windows has no dev setup and should never need one; it only receives a finished app, as the work
machine will every time the app changes. A tag builds only what the owner means to use. The update is about the app
itself, as the first start and a repair are, so it takes their panel, the newer record's offer shares it, and the panel
has room for every step in one place; locked panels are left by their buttons, and "Senare" is one. The installed
version beside the found one says how big the step is. A failure says the app still works, so it does not read as
damage. Releases for Linux too mean the home machine runs what the work machine runs, and real hours stay apart from
code still being changed. The data folder is separate from the program, so updating can never cost the record; the
refusal of a newer record keeps an old installer from harming it, and its offer is the update it needs. A minor version
per phase names each step on the way, a patch within one lets the owner try what is built on both machines while each
release is still small, and 1.0 marks the app standing alone, without the Excel backup. The `.exe` installs on a work
machine without admin rights; the `.msi` costs nothing to build and keeps a wider rollout open. The draft stays as a
check before both machines are offered a release. An updater fetches and runs a program with nobody looking, so a
swapped file on GitHub or on the way would run on both machines: the signature proves the owner built it, which HTTPS
alone cannot. A lost secret costs only a new key pair, a release with its public key and one install by hand on each
machine, so no backup is kept to guard against it.

**Rejected:** building on Windows: a second dev setup to keep up. A build on every push: slow, and installers nobody
meant to use. The `.exe` alone: no backup if it fails, and no form for an IT department. A per-user `.msi`: Tauri's
installs per machine. The AppImage on Linux, which updates without a password: a loose file with no menu entry. Drafts
until `1.0.0`: the updater cannot see them. A popup for the offer: popups are about the day's entries, and the newer
record's offer would wear another look. A line in the Om tab, or a dot on the menu button: seen only when the menu is
opened. Esc or a click outside closing the offer: no other locked panel has them. Fades between the steps: a static
screen is enough for something this rare. "0.5.1 → 0.6.0" in the line: a changelog's shorthand, not the app's Swedish. A
backup of the private key: one more copy to keep safe, against a loss that costs fifteen minutes.

**Revisit if:** the app is rolled out at the school, whose IT may rather push each installer itself ("The app for the
whole school", in `codebase-ideas.md`).

**Cases:**

- Version 0.2.0 installed over 0.1.0 on Windows: the app opens on the record as it was.
- Tag `v0.2.0` pushed while `tauri.conf.json` still says 0.1.0: the build stops and names the mismatch.
- The app uninstalled with the box left unticked, then installed again: the record is there.
- `0.6.0` published while `0.5.1` is installed: at the next start the panel offers it; "Senare" leaves it until the
  start after.
- `0.6.0` still a draft: no machine is offered it.
- "Installera" with the network gone halfway: "Uppdateringen kunde inte installeras.", and "Stäng" leaves `0.5.1`
  running on its record.
- Offline at start: no panel, and the app opens as usual.
- An installer whose signature does not match the app's public key: refused, and nothing is installed.
