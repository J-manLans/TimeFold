# Dated settings

Settings that change from a date: each setting is a list of values, each in force from its day until a later one takes
over. Every day is counted with the value in force on it, so a change never rewrites the past. A value saved for a later
day shows as coming, takes over on its own day with nothing done, and can be taken back before then. Earlier values are
listed newest first, each with the days it held.

In TimeFold: full time, the janitor's expected hours (the split) and each profile's pay, changed in the menu. A new
value opens on the 1st of next month, since such changes are agreed from a month's start; its date is picked in the
calendar (see `locked-value/`), the days gone by behind a padlock.

## Files

- `dated.ts`: `FromDay<T>`, `inForce`, `withEntry`, `withoutEntry`, `earlierValues`, `valuesOn`, `firstOfNextMonth`,
  `dayBefore`. Pure, with nothing to import.
- `dated.test.ts`: TimeFold's cases, and a few for the helpers it tested only through the record.

## PLUG marks

- **Taking a value back** (`withoutEntry`): TimeFold refuses it when the hours would no longer fit full time. A project
  checks its own rules first.
- **The day a new value opens on** (`firstOfNextMonth`): the 1st of next month.

TimeFold's `inForce` was private in two modules, and `withEntry` in one; here they are exported. `withoutEntry` is the
filter inside TimeFold's `cancelComing`, without its check.
