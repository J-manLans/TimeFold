# Releasing a version

How a version of TimeFold reaches the owner's machines: raising the version, the tag, the build, publishing and
installing. Read before a release. Why it works this way is in "The app reaches each machine as an installer from a
GitHub release", in `design-decisions/`; the build itself is `.github/workflows/release.yml`.

The owner makes each release by hand; how much the agent explains follows his level for releases (`levels.md`).

## Which version

major.minor.patch: one minor version per phase, a patch for a release within a phase or between two, and `1.0.0` the day
the app is finished and the Excel backup goes.

## Steps

1. **At a phase's end, the tests are checked** on what the phase's branch changed, by "At a phase's end" in
   `procedures/testing.md`; what it finds is written before the version is raised. A patch between phases skips it.
2. **Raise the version on the phase branch, in all three places,** to the same number:
   - `package.json`: `"version"`; then `npm install` copies it into `package-lock.json` and changes nothing else (not
     `npm update`, which would move packages to newer versions)
   - `src-tauri/tauri.conf.json`: `"version"`
   - `src-tauri/Cargo.toml`: `version` under `[package]`; `Cargo.lock` follows on the next build
3. **Check and commit:** `npm run tidy` and `npm test` pass, then a commit named after the version, such as "Version
   0.1.0", pushed with the branch.
4. **The branch is merged.** Its pull request is merged into `main` with rebase, and `main` is pulled:
   `git switch main && git pull --rebase`. The version goes in with the branch. The pull comes before the tag: without
   it the tag lands on the last release's code.
5. **Tag and push the tag:** `git tag v0.1.0`, then `git push origin v0.1.0`. This starts the build.
6. **Watch the build** on the repo's Actions page. It first checks that the tag and the three versions agree, then
   builds on Windows and on Linux, each in about ten to fifteen minutes.
7. **Read the draft:** on the releases page, the draft "TimeFold v0.1.0" holds the installers: for Windows a
   `-setup.exe` and an `.msi`, for Linux a `.deb`, an `.rpm` and an `.AppImage`; each with its signature, a `.sig`; and
   `latest.json`, the file the updater reads. Only the owner sees a draft.
8. **Try it on one machine** from the draft: on Windows the `-setup.exe` (the `.msi`, with admin rights, only if it
   fails, and never both on one machine), on Linux the `.deb`. A newer installer updates the program in place and leaves
   the record, its copies and the settings untouched.
9. **Publish:** "Publish release" on the draft. Every release is published: the updater sees only published ones. Then
   the other machine installs it through the app's offer.

## Within a phase

A patch can go out before its phase is done, to try what is built on both machines. The steps are the same, with this
around them:

- **Before:** everything on the branch goes out, so nothing on it is half-built: each thing begun is finished, with what
  depends on it, or taken out. A release with a new record version is not undone by installing the old one, which
  refuses the record.
- **After the merge,** and before any new commit, a phase branch that is kept moves onto `main`, as after every rebase
  merge, release or not ("Commits", in `AGENTS.md`); in a release it can wait until the tag is pushed. Merging with
  rebase gave `main` copies of its commits under new hashes, so without this the next pull request lists the old ones
  again and can conflict:
  1. `git switch` to the phase branch, then `git fetch` and `git status`: the working tree is clean, and the branch is
     level with its own copy on GitHub. If it is not, find out why first.
  2. `git rebase origin/main` skips each commit `main` has a copy of.
  3. `git push --force-with-lease`: a plain push is refused, since the rebase replaced the commits. No `git pull` in
     between, which could bring the old ones back.
  4. `git rev-list --left-right --count origin/main...HEAD` gives `0 0`.

  A branch deleted after the merge, with the next one made from the pulled `main`, needs none of this.

## When the build stops

- **"The tag is v0.1.0, but package.json says 0.0.0":** a version was missed. Delete the tag on both sides
  (`git push --delete origin v0.1.0`, then `git tag -d v0.1.0`), fix the version on `main`, commit, push, and tag again.

The tag is set by hand on `main`, never with `npm version`, which tags the commit it makes: on a phase branch that
commit changes identity when the branch is merged with rebase, so the tag would point at a commit `main` does not have.

- **A build fails on one machine:** its log is on the Actions page, under the failed job. The other still finishes; the
  draft is tried, or published, only once both installers are there.
