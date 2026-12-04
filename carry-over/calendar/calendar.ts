/**
 * Lifted from TimeFold (`src/lib/modules/menu/calendar.ts`), less its record's first day, its report's months and its
 * flex days. The days every calendar shares: the month it shows, the one rule for what is locked, and where an arrow
 * key goes. What else a calendar locks, and what a click does, is its own.
 */

import { type Day } from './dates'

export type { Day }

// ======================================
//                 API
// ======================================

/** A month as the calendar draws it: the empty days before its 1st in a week from Monday, and its days in order */
export interface CalendarMonth {
  lead: number
  days: Day[]
}

/** Whether a day is a Saturday or Sunday. Used by TimeFold's flex days, which cannot fall on one: 2026-11-21 is */
export function isWeekend(day: Day): boolean {
  const weekday = noon(day).getUTCDay()
  return weekday === 0 || weekday === 6
}

/**
 * Whether a day is locked in every calendar: a day before the first day always, and a day gone by until the padlock is
 * opened. Used by every calendar: on 1 December, 24 November is locked until then. PLUG: `first`, the earliest day the
 * data holds; TimeFold's is the record's first opening, since nothing counts before it.
 */
export function dayLocked(day: Day, on: { first: Day | undefined; today: Day; unlocked: boolean }): boolean {
  return (on.first !== undefined && day < on.first) || (day < on.today && !on.unlocked)
}

/**
 * The day an arrow key moves the focus to: a day left or right, a week up or down, into the months either side too.
 * Used by a calendar that is moved through with the keys, as the date button's: ArrowDown on 30 November gives 7 December.
 * @param locked - whether a day cannot be clicked
 * @returns null when the key is no arrow, or the day it leads to is locked
 */
export function arrowDay(day: Day, key: string, locked: (day: Day) => boolean): Day | null {
  const step = ARROWS[key]
  if (step === undefined) return null
  const next = noon(day)
  next.setUTCDate(next.getUTCDate() + step)
  const to = next.toISOString().slice(0, 10)
  return locked(to) ? null : to
}

/**
 * The month starting on `first`, as the calendar draws it, weeks from Monday. Used by the calendar for the month it
 * shows: November 2026, whose 1st is a Sunday, has 6 empty days before it and 30 days.
 * @param first - the month's first day, YYYY-MM-01
 */
export function calendarMonth(first: Day): CalendarMonth {
  const [year, month] = first.split('-').map(Number)
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const days = Array.from({ length: count }, (_, i) => `${first.slice(0, 8)}${String(i + 1).padStart(2, '0')}`)
  return { lead: (noon(first).getUTCDay() + 6) % 7, days }
}

/**
 * The first day of the month `step` months after the one starting on `first`. Used by the calendar's arrows, ‹ and
 * ›, and to show the month of a day picked from the list: monthAfter('2026-12-01', 1) is 2027-01-01
 */
export function monthAfter(first: Day, step: number): Day {
  const [year, month] = first.split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1 + step, 1))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}-01`
}

// ======================================
//               Helpers
// ======================================

/** How many days each arrow key moves */
const ARROWS: Record<string, number | undefined> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

/** A day at noon UTC, so no clock or summer time can move its weekday. Used by every step and weekday here */
function noon(day: Day): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12))
}

/** The day a moment falls on, on this machine's calendar: today is localDay(Date.now()). Used for the day marked today */
export function localDay(time: number): Day {
  const date = new Date(time)
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}
