# Stack: releases and the updater

How the app reaches each machine: the build from a tag, the installers, the versions, publishing, and the updater with
its signing key and its panel. The steps of a release are in `procedures/release.md`.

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
installeras." and "Den här versionen fortsätter som förut.", with "Stäng", which closes the panel as "Senare" does. The
look runs as the app opens, never delaying it, and gives up after ten seconds, so the panel shows just after start or
not at all; offline, nothing is offered. When the popup for a running entry from an earlier day asks, the offer waits
until it is answered. A record from a newer version, refused with the message to update ("The record is one JSON file"),
offers the same update. The first version with the updater is installed by hand, once per machine; every later one
through the app. Because of the updater, the Windows installer's page for an older version ("Avinstallera inte") keeps
Tauri's words: a normal update never shows it.

Every release is signed with a key pair of the owner's own, made once on the dev machine. The public key is in
`tauri.conf.json` and so in every installed app; the private key and its password are two GitHub secrets, which the
build reads to sign, with no copy kept elsewhere once a build has signed; never in the repo, which is public. An update
whose signature does not match the app's public key is refused, and so is one whose signature names another version than
the one announced, so an older release cannot be passed off as newer.

**Why:** the dual-boot Windows has no dev setup and should never need one; it only receives a finished app, as the work
machine will every time the app changes. A tag builds only what the owner means to use. The update is about the app
itself, as the first start and a repair are, so it takes their panel, the newer record's offer shares it, and the panel
has room for every step in one place; locked panels are left by their buttons, and "Senare" is one. Waiting for the look
would slow every start, offline most, while a look that gives up keeps the panel from arriving in the middle of the
work. The installed version beside the found one says how big the step is. A failure says the app still works, so it
does not read as damage. Releases for Linux too mean the home machine runs what the work machine runs, and real hours
stay apart from code still being changed. The data folder is separate from the program, so updating can never cost the
record; the refusal of a newer record keeps an old installer from harming it, and its offer is the update it needs. A
minor version per phase names each step on the way, a patch within one lets the owner try what is built on both machines
while each release is still small, and 1.0 marks the app standing alone, without the Excel backup. The `.exe` installs
on a work machine without admin rights; the `.msi` costs nothing to build and keeps a wider rollout open. The draft
stays as a check before both machines are offered a release. An updater fetches and runs a program with nobody looking,
so a swapped file on GitHub or on the way would run on both machines: the signature proves the owner built it, which
HTTPS alone cannot. A lost secret costs only a new key pair, a release with its public key and one install by hand on
each machine, so no backup is kept to guard against it.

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
