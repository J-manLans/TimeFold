# Testing

When to measure the tests and how to read what the measuring finds. Read before a refactor of the core, and when a part
has been built and its tests are to be checked. How tests are written, from the owner's rules and first, is "Tests come
first, from the owner's rules", in `design-decisions/`.

## When to run what

- **`npm run coverage`** after a part is built: which lines and branches of `src/lib`'s TypeScript no test reaches.
  Components are not counted, since they are checked by hand, nor the carry-over, whose parts are copies. The summary
  prints in the terminal; the file-by-file report is `coverage/index.html`.
- **`npm run mutants`** before a refactor of the core and again after it, so a refactor never quietly loses what the
  tests held. The core is the record and its save, the counting behind the balance, and the edit line, named in
  `stryker.config.json`, then the Rust file work, `disk.rs`, named in the script. StrykerJS takes about 10 minutes and
  writes `reports/mutation/index.html`; `cargo-mutants` takes about 5 and writes `mutants.out/`. A refactor that turns a
  killed mutant into a survivor has lost a check; one that only moves code keeps the same survivors.

`cargo-mutants` is installed per machine, once: `cargo install cargo-mutants`. Neither tool is part of `tidy` or `test`.

## Reading a survivor

A survivor is a small change to the code that no test noticed. Each is one of three:

1. **A missing test.** A decision, or the docstring of the code it changed, states what the code should do, no test
   checks it, and the test earns its place ("Tests come first, from the owner's rules"): write it from that rule, named
   for it, as any test is. Sunday owing nothing, when only Saturday was tested, is one. A stated rule whose test would
   not earn its place is left, as an equivalent survivor is.
2. **Equivalent.** No test could tell the change apart, since the code behaves the same either way: a fallback for a
   list that is never missing, a guard a later step repeats, a sort of what is already in order, an error's message no
   one reads. It is left, and named in the commit message by kind.
3. **A behaviour no decision states.** The code does something visible that no rule asks for. It is not pinned as it
   stands, since a test written from the code checks what it does, not what the owner meant: it is collected, and the
   list goes to the owner, who rules on each. What he rules becomes a decision or a case, then a test.

A test written for a survivor is seen to fail with the mutant in place before it is trusted: running the tool again on
the file is the check.
