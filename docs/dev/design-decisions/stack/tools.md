# Stack: the tools

What the app is built with and which side does what: the framework, the interface's language and the split between Rust
and TypeScript. The record's file and the way the app reaches each machine are in the other files of `stack/`.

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
