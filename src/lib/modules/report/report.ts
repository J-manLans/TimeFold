/**
 * The report's month as numbers: what its overview and full lists say, worked out from the record ("A report covers one
 * month"), and how a full list is shared out over pages. Each account keeps its own figures: janitor work counts toward
 * the balance, the other profiles' work toward the ceiling. Works in seconds, as the counting does. Running entries are
 * left out.
 */

import {
  balance,
  ceilingMonth,
  ceilingTrend,
  dayResult,
  localDay,
  monthOf,
  secondsByDay,
  shownMinutes,
  shownSeconds,
  trendSince,
  type Month,
} from '$lib/modules/shared/counting'
import { dateInWords, monthName } from '$lib/modules/shared/dates'
import { balanceText, hoursText } from '$lib/modules/shared/figures'
import { isCorrected, reasonText } from '$lib/modules/shared/made'
import { type Day, type Entry, type Profile, type TimeRecord } from '$lib/modules/shared/record'

// ======================================
//                 API
// ======================================

/** What was worked in one row of a full list, and what its entries say of themselves */
interface Work {
  worked: number
  /** Whether any of its entries was edited or written by hand, which tags it "rättad" */
  corrected: boolean
  /** Its entries' reasons as shown, in the order they started */
  reasons: string[]
}

/** A day of janitor work, or a flex day: what it added to the balance */
export interface OwnDay extends Work {
  day: Day
  change: number
  flex: boolean
}

/** A day of the other profiles' work, a row for each profile that worked it, in the record's order */
export interface WorkDay {
  day: Day
  rows: ({ name: string } & Work)[]
}

/** The janitor's side of the report */
export interface OwnSide {
  profile: Profile
  worked: number
  /** The balance brought in, the month's change, and the balance carried out */
  before: number
  change: number
  after: number
  days: OwnDay[]
  /** The days the overview lists, and the sum of the changes too small to be listed */
  moved: OwnDay[]
  small: number
}

/** The other profiles' side of the report */
export interface WorkSide {
  /** The profile whose colours the wheel wears, the first in the record, archived or not; null with no other profile */
  lead: Profile | null
  used: number
  ceiling: number
  /** The month's hours over the ceiling, and the trend with them, minus when under */
  difference: number
  total: number
  /** The 1st of the month the total counts from */
  since: Day | null
  days: WorkDay[]
  /** Each profile that worked in the month, in the record's order */
  profiles: { name: string; worked: number }[]
}

/** A month's report */
export interface Report {
  /** The month's 1st */
  month: Day
  /** The owner's name; empty leaves it off */
  owner: string
  /** Today, while the month is under way; null once it has ended */
  through: Day | null
  own: OwnSide
  work: WorkSide
}

/**
 * The report for the month a day falls in, up to its last day, or to today while it is under way. Used by "Skapa
 * rapport": +4:00 brought in and 8:30 worked on one Tuesday carries out +6:30.
 * @throws if the record has no balance profile
 */
export function monthReport(record: TimeRecord, day: Day, today: Day): Report {
  const month = monthOf(day)
  const end = today < month.last ? today : month.last
  return {
    month: month.first,
    owner: record.owner ?? '',
    through: today <= month.last ? today : null,
    own: ownSide(record, { first: month.first, last: end }),
    work: workSide(record, month, end),
  }
}

/**
 * The two rows under the ceiling wheel, each a name and a value: the month against its ceiling, then the trend's total
 * since it started, each "över" or "under" by the minutes shown, exactly on the line under, its size with no sign
 * ("The overview has a column for each account"). Used by the overview: 29:48 of 34:39, after 7:30 over, gives "Under
 * tidsramen i november", 4:51, and "Totalt över sedan 1 januari 2026", 2:39.
 */
export function ceilingRows({ month, work }: Report): [string, string][] {
  const since = work.since ? ` sedan ${dateInWords(work.since)}` : ''
  return [
    [
      `${over(work.difference) ? 'Över' : 'Under'} tidsramen i ${monthName(month)}`,
      hoursText(Math.abs(work.difference)),
    ],
    [`Totalt ${over(work.total) ? 'över' : 'under'}${since}`, hoursText(Math.abs(work.total))],
  ]
}

/**
 * The hours the ceiling wheel draws: the month's, as the minutes shown, so the wheel passes its ceiling, with the hours
 * over in the neon and their white lines, exactly when its words say "Över". Used by the overview: 34:39:20 of 34:39
 * draws 34:39, not past it.
 */
export function wheelHours({ work }: Report): number {
  return shownSeconds(work.used)
}

/**
 * The row that sums the small days, a name and a value, or null when they show as +0:00 ("The report lists the days
 * the balance moved"). Used by the overview: small days of 2 minutes give "Små avvikelser under månaden", +0:02.
 */
export function smallLine({ own }: Report): [string, string] | null {
  return shownMinutes(own.small) === 0 ? null : ['Små avvikelser under månaden', balanceText(own.small)]
}

/**
 * Shares a full list out over pages, in order, no day split: a day that does not fit opens the next page, and the last
 * day and the totals go together ("The full lists follow the overview's columns"). Used for each list once its days are
 * measured: days of 10, 10 and 10 with totals of 21, in 50, give [[0, 1], [2]].
 * @param days - each day's height
 * @param totals - the height of the totals
 * @param room - the height a page has for them, in the same unit
 * @returns the days on each page, by their place in the list; always one page or more, the totals on the last
 */
export function fillPages(days: number[], totals: number, room: number): number[][] {
  const pages: number[][] = [[]]
  let filled = 0
  days.forEach((height, i) => {
    const needed = i === days.length - 1 ? height + totals : height
    if (filled > 0 && filled + needed > room) {
      pages.push([])
      filled = 0
    }
    pages[pages.length - 1].push(i)
    filled += height
  })
  return pages
}

// ======================================
//               Helpers
// ======================================

/** Whether some seconds stand over the line, as the minutes shown; exactly on it is not. Used by the ceiling's words */
function over(seconds: number): boolean {
  return shownMinutes(seconds) > 0
}

/** A day whose change, as shown, is less than this many minutes either way is summed with the others like it */
const SMALL_MINUTES = 5

/** The janitor's side, over the days from the month's 1st to the report's end. Used by `monthReport` */
function ownSide(record: TimeRecord, span: Month): OwnSide {
  const profile = record.profiles.find((p) => p.expectedMinutes !== undefined)
  if (profile === undefined) throw new Error('No profile in the record keeps a balance')
  const flexDays = profile.flexDays ?? []
  const opening = record.openings
    .filter((o) => o.profile === profile.id)
    .map((o) => o.day)
    .sort()[0] as Day | undefined
  // As the balance counts: the hours of a day before the record's first day are inside the opening
  const counted: Month = {
    first: opening !== undefined && opening > span.first ? opening : span.first,
    last: span.last,
  }

  const worked = workByDay(
    record.entries.filter((e) => e.profile === profile.id),
    counted,
  )
  for (const day of flexDays) if (within(day, counted) && !worked.has(day)) worked.set(day, noWork())
  const days = [...worked]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, work]) => ({
      ...work,
      day,
      change: dayResult(day, profile, record.entries),
      flex: flexDays.includes(day),
    }))

  const listed = (d: OwnDay): boolean => d.flex || Math.abs(shownMinutes(d.change)) >= SMALL_MINUTES
  const change = sum(days.map((d) => d.change))
  const after = balance(record, profile.id, span.last)
  return {
    profile,
    worked: sum(days.map((d) => d.worked)),
    // Worked out from the end, so an opening inside the month is brought in, not part of its change
    before: after - change,
    change,
    after,
    days,
    moved: days.filter(listed),
    small: sum(days.filter((d) => !listed(d)).map((d) => d.change)),
  }
}

/**
 * The other profiles' side. The total and its start are as of `end`, the report's last day: the day after it could
 * already have a new split, which starts the trend again. Used by `monthReport`
 */
function workSide(record: TimeRecord, month: Month, end: Day): WorkSide {
  const { ceiling, used } = ceilingMonth(record, month.first)
  const others = record.profiles.filter((p) => p.expectedMinutes === undefined)
  const days = new Map<Day, WorkDay>()
  const profiles: WorkSide['profiles'] = []
  for (const { id, name } of others) {
    const worked = workByDay(
      record.entries.filter((e) => e.profile === id),
      month,
    )
    if (worked.size > 0) profiles.push({ name, worked: sum([...worked.values()].map((w) => w.worked)) })
    for (const [day, work] of worked) {
      const at = days.get(day) ?? { day, rows: [] }
      at.rows.push({ name, ...work })
      days.set(day, at)
    }
  }
  return {
    lead: others[0] ?? null,
    used,
    ceiling,
    difference: used - ceiling,
    total: ceilingTrend(record, end) + used - ceiling,
    since: trendSince(record, end),
    days: [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1)),
    profiles,
  }
}

/**
 * The work of one profile's stopped entries on each day they touch within a span; one of 0 minutes has the day it
 * started. Used for both sides
 */
function workByDay(entries: Entry[], span: Month): Map<Day, Work> {
  const days = new Map<Day, Work>()
  const stopped = entries.filter((e) => e.stop !== null).sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  for (const entry of stopped) {
    const split = secondsByDay(entry)
    if (split.size === 0) split.set(localDay(Date.parse(entry.start)), 0)
    for (const [day, seconds] of split) {
      if (!within(day, span)) continue
      const work = days.get(day) ?? noWork()
      work.worked += seconds
      work.corrected ||= isCorrected(entry)
      if (entry.reason) work.reasons.push(reasonText(entry))
      days.set(day, work)
    }
  }
  return days
}

/** A row with nothing worked yet. Used as a day is first met */
function noWork(): Work {
  return { worked: 0, corrected: false, reasons: [] }
}

/** Whether a day is in a span, its ends included. Used to keep each side to its days */
function within(day: Day, span: Month): boolean {
  return day >= span.first && day <= span.last
}

/** The sum of some seconds. Used for every total here */
function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
