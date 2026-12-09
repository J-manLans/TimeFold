# TimeFold

![TimeFold's main screen: the start button on the left; the balance, the month's hours and the latest days on the right](docs/images/main-screen.png)

TimeFold is a vibe-coding experiment with design discipline. An AI agent wrote most of the code: I drove the design, we
worked out the architecture together, and along the way I picked up a few things that were new to me. Every behaviour
was decided and written down before it was built, and the docs that held it all are in this repo.

The app itself is a desktop time clock I made for my job as a school janitor and the other paid work I do for the school
on the side, such as organisational development and software development. It replaced the Excel file I used to keep my
hours in. Its screens are in Swedish.

## What it does

- **Clocks work with a click.** Start, stop, and breaks taken off the day; a forgotten click is written in afterwards,
  marked as set by hand.
- **Shows the flex balance at a glance:** how many hours ahead or behind, and how much of the month's room for other
  work is used.
- **Counts each kind of work apart,** each with its own colours and pay.
- **Makes the monthly report** for the boss, as a PDF.
- **Moves the record between machines** in one file, with any clashes shown and picked by hand.
- **Explains its own screens** from the first start.

It is not a team tool, a task tracker or a payroll system. It works offline and needs no account, and the hours stay on
your own machines; when it is online, it finds its own updates.

## How it was built

- [`AGENTS.md`](AGENTS.md): how the agent works in this repo, its rules and its modes.
- [`docs/vision/`](docs/vision/): where the project was heading, and the clickable prototype that set the look.
- [`docs/dev/design-decisions/`](docs/dev/design-decisions/): every decision, with why it was made and what was
  rejected.
- [`docs/dev/roadmap.md`](docs/dev/roadmap.md): the phases, from questioning to wrap-up.

## Installing

TimeFold runs on Windows and Linux. The installers are on the
[releases page](https://github.com/J-manLans/TimeFold/releases/latest): for Windows the `-setup.exe`, which needs no
admin rights, or the `.msi`; for Linux the `.deb`, the `.rpm` or the `.AppImage`.

Once installed, it keeps itself up to date: a newer version is offered as the app opens and installed on a click. Every
release is signed, an update without the signature is refused, and updating never touches your hours.

## Built with

[Tauri](https://tauri.app) and [Svelte](https://svelte.dev), with TypeScript and Rust. Released under the
[MIT licence](LICENSE).
