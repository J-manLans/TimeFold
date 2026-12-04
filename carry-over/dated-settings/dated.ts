/**
 * Settings that change from a date, lifted from TimeFold (`FromDay` from `record.ts`; `inForce` from `counting.ts`;
 * `withEntry`, `earlierValues`, `valuesOn`, `firstOfNextMonth` and `dayBefore` from `menu/workTime.ts`). A setting is a
 * list of values, each in force from its day until a later one takes over, so every day is counted with the values in
 * force on it and past days keep the ones they were under. A value saved for a later day shows as coming, takes over on
 * its own day by itself, and can be taken back before then. Pure: each change returns a new list.
 *
 * In TimeFold: full time, the janitor's expected hours and each profile's pay. Days are written YYYY-MM-DD, so they
 * compare as text.
 */

// === Types ===

/** A day written YYYY-MM-DD */
export type Day = string

/** A value that applies from a day on, until a later one replaces it: { from: '2026-12-01', minutes: 480 } */
export type FromDay<T> = T & { from: Day }

/** An earlier value of a setting, with the days it held */
export interface Earlier<T> {
  value: T
  from: Day
  until: Day
}

// ======================================
//                 API
// ======================================

/**
 * The value in force on a day: the one with the latest `from` on or before it; none before the first. Used by
 * everything counted from a setting: expected hours set to 5 from 1 September are 5 on 2 September.
 */
export function inForce<T extends { from: Day }>(values: T[], day: Day): T | undefined {
  let found: T | undefined
  for (const value of values) {
    if (value.from <= day && (found === undefined || value.from > found.from)) found = value
  }
  return found
}

/**
 * A setting with one value put in from a day, replacing any value from that same day, in order of their days. Used by
 * every save of a dated value.
 */
export function withEntry<T extends object>(values: FromDay<T>[], from: Day, value: T): FromDay<T>[] {
  return [...values.filter((v) => v.from !== from), { ...value, from }].sort((a, b) => (a.from < b.from ? -1 : 1))
}

/**
 * A setting with the value from a day taken back. Used by the "×" after a coming value. PLUG: TimeFold refuses taking
 * back full time or the split when the hours would no longer fit; a project checks its own rules before this.
 */
export function withoutEntry<T>(values: FromDay<T>[], from: Day): FromDay<T>[] {
  return values.filter((v) => v.from !== from)
}

/**
 * The earlier values of a setting, newest first, each with the last day it held: every value but the latest. Used for
 * "Tidigare värden": 38 h until 30 November, then 40 h, gives 38 h from its day until 30 November.
 */
export function earlierValues<T>(values: FromDay<T>[]): Earlier<T>[] {
  const sorted = [...values].sort((a, b) => (a.from < b.from ? -1 : 1))
  return sorted
    .slice(0, -1)
    .map((v, i) => ({ value: v as T, from: v.from, until: dayBefore(sorted[i + 1].from) }))
    .reverse()
}

/**
 * A setting as it shows on a day: the value in force, the next one saved for a later day, and the earlier ones, newest
 * first, with the days each held. Used by every dated value shown, so a value saved for later shows as coming and takes
 * over on its own day: 40 h saved from 1 December reads as coming on 26 November and in force on 1 December.
 */
export function valuesOn<T>(
  values: FromDay<T>[],
  day: Day,
): { now: FromDay<T> | undefined; coming: FromDay<T> | undefined; earlier: Earlier<T>[] } {
  const sorted = [...values].sort((a, b) => (a.from < b.from ? -1 : 1))
  const past = sorted.filter((v) => v.from <= day)
  return {
    now: past.at(-1),
    coming: sorted.find((v) => v.from > day),
    earlier: earlierValues(past),
  }
}

/**
 * The first day of the month after a day's. Used as the date a new value opens on, since such changes are usually
 * agreed from a month's start: 26 November gives 1 December. PLUG: a project whose settings start another day.
 */
export function firstOfNextMonth(day: Day): Day {
  const [y, m] = day.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

/** The day before a day: 1 December gives 30 November. Used for the last day an earlier value held */
export function dayBefore(day: Day): Day {
  const [y, m, d] = day.split('-').map(Number)
  // Noon in UTC, so no clock change moves it to another day
  const before = new Date(Date.UTC(y, m - 1, d - 1, 12))
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${before.getUTCFullYear()}-${two(before.getUTCMonth() + 1)}-${two(before.getUTCDate())}`
}
