# Record

The data's file and its safety, with nothing of what the data is: a save that a crash at any moment leaves whole (a
temporary file beside it, forced onto the disk, then swapped in), a copy a day into a `copies/` folder, the 31 newest
kept, skipped when nothing changed; a copy now, whatever the day has, before something replaces the data; the newest
copy offered when the file cannot be read; an export through the save dialog and a file picked through the open dialog;
and the machine's own settings in a file beside it, never exported.

In TimeFold the data is the record of hours: `record.json` in the app's data folder, with `copies/` and `settings.json`
beside it. The Rust half only reads and writes text; the TypeScript half knows what the text is.

## Files

- `rust/src/lib.rs`: the file work (TimeFold's `src-tauri/src/disk.rs`), with no Tauri in it, and its tests.
- `rust/Cargo.toml`: a crate of its own, only so its tests run here (`cargo test`, and `npm test` in TimeFold).
- `rust/commands.rs`: the Tauri commands that call it, from TimeFold's `src-tauri/src/lib.rs`; not compiled here.
- `storage.ts`: the interface's half (TimeFold's `storage.ts`), the only module that calls `invoke`.
- `data.ts`: stand-ins for the data, its check, the export and the settings.
- `storage.test.ts`: TimeFold's cases, with the Rust half played by a stand-in.

## Into a Tauri project

1. `rust/src/lib.rs` becomes a module of the Rust half, such as `src-tauri/src/disk.rs`; `tempfile` goes in its
   `[dev-dependencies]` for the tests.
2. `rust/commands.rs` is pasted into the Rust half's `lib.rs`, with `mod disk;`, the `tauri-plugin-dialog` plugin added,
   and each command named in `invoke_handler`.
3. `storage.ts` and `data.ts` go with the interface's modules; `@tauri-apps/api` is the only package.

## PLUG marks

- **The data** (`data.ts`): its type, its check on reading (TimeFold's knows every field and the version), what an
  export carries and its suggested name, and the settings' shape and defaults. The stand-ins take any JSON object, so it
  works before they are written. `storage.ts` keeps TimeFold's names (`loadRecord`, `TimeRecord`), aliased to them.
- **The files** (`rust/commands.rs`): `record.json`, `copies/`, the 31 copies kept, `settings.json`, and the dialogs'
  filter name, "TimeFold".
