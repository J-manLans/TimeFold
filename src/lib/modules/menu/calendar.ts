/**
 * The days both calendars in the menu share, the flex days' and the date button's ("A value's date is picked in a
 * calendar"): the month they show, the record's first day, the one rule for what is locked, and where an arrow key
 * goes. What else a calendar locks, and what a click does, is its own.
 */

import { monthOf } from '$lib/modules/shared/counting'
import { type Day, type TimeRecord } from '$lib/modules/shared/record'

// ======================================
//                 API
// ======================================

/** A month as the calendar draws it: the empty days before its 1st in a week from Monday, and its days in order */
export interface CalendarMonth {
  lead: number
  days: Day[]
}

/**
 * Whether a day is a Saturday or Sunday, which the calendar greys out. Used by `toggleFlexDay` and by each day the
 * calendar draws: 2026-11-21 is
 */
export function isWeekend(day: Day): boolean {
  const weekday = noon(day).getUTCDay()
  return weekday === 0 || weekday === 6
}

/**
 * The record's first day: where the janitor's expected hours begin, the day it was started fresh or the day an imported
 * record starts. Nothing counts before it, since those days are inside the opening balance, so every calendar locks
 * them, padlock or not. Used by `toggleFlexDay` and both calendars: a record started on 19 November gives 2026-11-19
 * @returns undefined for a record with no janitor's expected hours
 */
export function firstDay(record: TimeRecord): Day | undefined {
  const janitor = record.profiles.find((p) => p.expectedMinutes !== undefined)
  return janitor?.expectedMinutes?.map((e) => e.from).sort()[0]
}

/**
 * Whether a day is locked in every calendar: a day before the record's first day always, and a day gone by until the
 * padlock is opened. Used by both calendars: on 1 December, 24 November is locked until then.
 */
export function dayLocked(day: Day, on: { first: Day | undefined; today: Day; unlocked: boolean }): boolean {
  return (on.first !== undefined && day < on.first) || (day < on.today && !on.unlocked)
}

/**
 * The day an arrow key moves the focus to: a day left or right, a week up or down, into the months either side too.
 * Used by the date button's calendar: ArrowDown on 30 November gives 7 December.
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

/**
 * The months a report can be made for, each named by its 1st: from the month of the record's first opening, which a
 * prune moves to its cut, as the counting starts there too (`firstDay` stays where the app was started), to this one,
 * opening on the last whole month, or on this one when the record began in it ("The report is made in the Rapport
 * tab"). Used by the Rapport tab: on 1 December, a record from January gives January, December and home November
 */
export function reportMonths(record: TimeRecord, today: Day): { first: Day; last: Day; home: Day } {
  const last = monthOf(today).first
  const opening = record.openings.map((o) => o.day).sort()[0] as Day | undefined
  const first = monthOf(opening ?? firstDay(record) ?? today).first
  const before = monthAfter(last, -1)
  return { first, last, home: before < first ? last : before }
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
