/**
 * Flex days as the calendar in the menu's Tid tab marks them ("A flex day can be marked ahead, and the screen counts it
 * at once"): a weekday per click, today or ahead, or past once the padlock is opened; never a weekend, a day janitor
 * work started on, which is charged its hours already, nor a day before the record's first day, which owes nothing.
 * Also the list of marked days beside it. Pure: each function returns a new record.
 */

import { firstDay, isWeekend } from '$lib/modules/menu/calendar'
import { localDay } from '$lib/modules/shared/counting'
import { monthShort } from '$lib/modules/shared/dates'
import { type Day, type TimeRecord } from '$lib/modules/shared/record'

// ======================================
//                 API
// ======================================

/**
 * Why a click could not mark or unmark a day: a weekend owes no hours, a day janitor work started on is charged them
 * already, a day before the record's first day owes none, and a day gone by is locked
 */
export type FlexRefusal = 'weekend' | 'worked' | 'before' | 'past'

/** What a click on a day gives: the changed record, or why the day cannot be clicked */
export type FlexResult = { ok: true; record: TimeRecord } | { ok: false; why: FlexRefusal }

/** A line of the list beside the calendar: a month's marked days, or a year where the list crosses into it */
export type AheadLine =
  { kind: 'month'; key: string; name: string; days: Day[] } | { kind: 'year'; key: string; year: string }

/**
 * A click on `day` in the calendar: marks it as a flex day of the profile with the balance, or unmarks it if marked.
 * A weekend, a day janitor work started on, or a day before the record's first day, is refused always; a day before
 * `today` while the padlock is shut.
 * Used by every day in the calendar: Friday 11 December clicked on 19 November is marked; Saturday 21 November is
 * refused, and so is today once a job has started on it.
 * @param unlocked - whether the padlock is open, which lets days gone by be marked or unmarked
 */
export function toggleFlexDay(record: TimeRecord, day: Day, today: Day, unlocked: boolean): FlexResult {
  if (isWeekend(day)) return { ok: false, why: 'weekend' }
  if (workedDays(record).has(day)) return { ok: false, why: 'worked' }
  const first = firstDay(record)
  if (first !== undefined && day < first) return { ok: false, why: 'before' }
  if (day < today && !unlocked) return { ok: false, why: 'past' }

  const profiles = record.profiles.map((profile) => {
    if (profile.expectedMinutes === undefined) return profile
    const marked = profile.flexDays ?? []
    const flexDays = marked.includes(day) ? marked.filter((d) => d !== day) : [...marked, day].sort()
    return { ...profile, flexDays }
  })
  return { ok: true, record: { ...record, profiles } }
}

/**
 * The days an entry of the profile with the balance started on, a running one's too: each is charged its expected
 * hours already ("A day owes its expected hours only when work started on it"), so marking it would change nothing.
 * Used by `toggleFlexDay` and by the calendar, which greys them out: Tuesday 22:00 to Wednesday 01:00 gives Tuesday
 */
export function workedDays(record: TimeRecord): Set<Day> {
  const janitor = record.profiles.find((p) => p.expectedMinutes !== undefined)
  const started = record.entries.filter((e) => e.profile === janitor?.id).map((e) => localDay(Date.parse(e.start)))
  return new Set(started)
}

/**
 * The marked days from `today` on, a line per month, with a year's own line where the list crosses into a year after
 * today's. Used by the list beside the calendar: 7 and 8 December 2026 and 19 March 2027, seen in November 2026,
 * give "dec 7 8", "2027", "mar 19".
 */
export function daysAhead(record: TimeRecord, today: Day): AheadLine[] {
  const flexDays = record.profiles.find((p) => p.expectedMinutes !== undefined)?.flexDays ?? []
  const lines: AheadLine[] = []
  let year = today.slice(0, 4)
  for (const day of flexDays.filter((d) => d >= today).sort()) {
    const key = day.slice(0, 7)
    const last = lines[lines.length - 1]
    if (last?.kind === 'month' && last.key === key) {
      last.days.push(day)
      continue
    }
    if (day.slice(0, 4) !== year) {
      year = day.slice(0, 4)
      lines.push({ kind: 'year', key: year, year })
    }
    lines.push({ kind: 'month', key, name: monthShort(day), days: [day] })
  }
  return lines
}
