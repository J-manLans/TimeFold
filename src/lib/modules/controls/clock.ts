/**
 * What a click on the start/stop button does to the record, and how the last click, an added break among them, is
 * undone ("One start/stop button and a profile list"; "The last click can be undone for a few seconds"), and the entry
 * left running from an earlier day ("A running entry from an earlier day asks"). Pure: each function returns a new
 * record.
 */

import { localDay, minuteOf, timeOfDay } from '$lib/modules/shared/counting'
import { dayInWords } from '$lib/modules/shared/dates'
import { durationText } from '$lib/modules/shared/timeInput'
import { newId, toTimestamp, type Entry, type Timestamp, type TimeRecord, type Day } from '$lib/modules/shared/record'

// ======================================
//                 API
// ======================================

/** The entry "Fortfarande igång" was answered for, and the day: it is not asked about again that day */
export interface LateKept {
  entry: string
  day: Day
}

/**
 * What a click did, kept by the app (never in the record) so it can be undone. `at` is the click itself, to the second,
 * which the undo's time counts from; the record has its minute
 */
export type Click =
  | { kind: 'start'; at: Timestamp; started: string }
  | { kind: 'stop'; at: Timestamp; stopped: string }
  | { kind: 'switch'; at: Timestamp; stopped: string; started: string }
  | { kind: 'continue'; at: Timestamp; continued: string; stoppedAt: Timestamp; stopped?: string }
  | { kind: 'break'; at: Timestamp; entry: string; from: number; to: number }

/**
 * The start/stop button pressed with `profileId` on screen, at `now`: stops that profile's running entry, or else
 * stops whatever runs and starts an entry for it, so at most one entry runs. The record gets the minute on the clock,
 * 15:40:50 as 15:40 ("A click is saved as the minute on the clock"). A start in the same minute the profile's own entry
 * stopped would touch it, and touching entries of one profile are one, so it runs that entry on instead
 * ("Two entries join by docking"). Used by the button on every click.
 * @returns the changed record, and the click for the undo
 */
export function press(record: TimeRecord, profileId: string, now: Date): { record: TimeRecord; click: Click } {
  const at = toTimestamp(now)
  const minute = toTimestamp(new Date(minuteOf(now.getTime())))
  const running = record.entries.find((e) => e.stop === null)

  if (running?.profile === profileId) {
    const entries = record.entries.map((e) => (e.id === running.id ? { ...e, stop: minute } : e))
    return { record: { ...record, entries }, click: { kind: 'stop', at, stopped: running.id } }
  }

  const stoppedFirst = record.entries.map((e) => (e === running ? { ...e, stop: minute } : e))
  const touched = stoppedFirst.find((e) => e.profile === profileId && e.stop === minute)
  if (touched) {
    const entries = stoppedFirst.map((e) => (e === touched ? { ...e, stop: null } : e))
    const click: Click = running
      ? { kind: 'continue', at, continued: touched.id, stoppedAt: minute, stopped: running.id }
      : { kind: 'continue', at, continued: touched.id, stoppedAt: minute }
    return { record: { ...record, entries }, click }
  }
  const started: Entry = {
    id: newId(),
    profile: profileId,
    start: minute,
    stop: null,
    made: 'clicked',
    breakMinutes: 0,
  }
  const entries = [...stoppedFirst, started]
  const click: Click = running
    ? { kind: 'switch', at, stopped: running.id, started: started.id }
    : { kind: 'start', at, started: started.id }
  return { record: { ...record, entries }, click }
}

/**
 * The running entry to ask about when the app opens: one started on an earlier day than `now`, on this machine's
 * calendar, unless "Fortfarande igång" was answered for it today ("A running entry from an earlier day asks"). Used when
 * the app opens, never while it runs: an entry started 2026-11-16 21:30 is asked about on 2026-11-17 at 07:00; kept that
 * day, not again until 2026-11-18.
 * @param kept - the entry "Fortfarande igång" was last answered for, and the day, from the machine's settings
 */
export function runningSinceEarlierDay(record: TimeRecord, now: Date, kept?: LateKept): Entry | null {
  const running = record.entries.find((e) => e.stop === null)
  if (running === undefined) return null
  const today = localDay(now.getTime())
  if (kept?.entry === running.id && kept.day === today) return null
  return localDay(Date.parse(running.start)) < today ? running : null
}

/**
 * The running entry stopped at `now`, as the start/stop button stops it, whichever profile is on screen. Used by
 * "Stoppa" in the popup for a running entry from an earlier day; the record is unchanged when nothing runs.
 * @returns the changed record, and the click for the undo
 */
export function stopRunning(record: TimeRecord, now: Date): { record: TimeRecord; click: Click | null } {
  const running = record.entries.find((e) => e.stop === null)
  if (running === undefined) return { record, click: null }
  return press(record, running.profile, now)
}

/**
 * What the popup for a running entry from an earlier day says: when it started, as a heading, and which profile runs
 * since when. Yesterday is "igår", an older day its words. Used by the popup: an entry of Vaktis started yesterday
 * 21:30 gives { heading: 'Startad igår', line: 'Vaktis pågår sedan igår 21:30.' }
 */
export function lateWords(record: TimeRecord, entry: Entry, now: Date): { heading: string; line: string } {
  const started = localDay(Date.parse(entry.start))
  const before = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const when = started === localDay(before.getTime()) ? 'igår' : dayInWords(started)
  const name = record.profiles.find((p) => p.id === entry.profile)?.name ?? ''
  return { heading: `Startad ${when}`, line: `${name} pågår sedan ${when} ${timeOfDay(entry.start)}.` }
}

/**
 * Reverses `click` exactly, if `now` is less than `windowSeconds` after it; otherwise the record is left as it is.
 * Compares with the clock, so a window hidden past the time cannot undo a late click. Used by the undo button:
 * a stop at 15:40 undone at 15:40:10 runs on; a break set undone leaves its entry's break as it was.
 */
export function undo(record: TimeRecord, click: Click, now: Date, windowSeconds: number): TimeRecord {
  if (now.getTime() - Date.parse(click.at) >= windowSeconds * 1000) return record

  if (click.kind === 'break') {
    const asBefore = (e: Entry): Entry => ({ ...e, breakMinutes: click.from })
    return { ...record, entries: record.entries.map((e) => (e.id === click.entry ? asBefore(e) : e)) }
  }

  const runsOn = (e: Entry): Entry => ({ ...e, stop: null })
  if (click.kind === 'continue') {
    const stopsAgain = (e: Entry): Entry => ({ ...e, stop: click.stoppedAt })
    const entries = record.entries.map((e) =>
      e.id === click.continued ? stopsAgain(e) : e.id === click.stopped ? runsOn(e) : e,
    )
    return { ...record, entries }
  }
  let entries = record.entries
  if (click.kind !== 'stop') entries = entries.filter((e) => e.id !== click.started)
  if (click.kind !== 'start') entries = entries.map((e) => (e.id === click.stopped ? runsOn(e) : e))
  return { ...record, entries }
}

/**
 * What the undo would undo, for its label after "Ångra: ": the click's kind and time, for a switch the profile
 * stopped and the one started, and for a break its total, what it was before when there was one. Used by the undo button's
 * tip: "stopp 15:40", "byte 13:00 (Vaktis → Utvecklingsgruppen)", "paus 20min", "paus 20min → 30min"
 */
export function clickLabel(record: TimeRecord, click: Click): string {
  if (click.kind === 'break') {
    const to = durationText(click.to)
    return click.from === 0 ? `paus ${to}` : `paus ${durationText(click.from)} → ${to}`
  }
  const time = timeOfDay(click.at)
  if (click.kind === 'start' || click.kind === 'continue') return `start ${time}`
  if (click.kind === 'stop') return `stopp ${time}`
  return `byte ${time} (${profileName(record, click.stopped)} → ${profileName(record, click.started)})`
}

// ======================================
//               Helpers
// ======================================

/** The name of the profile an entry belongs to. Used by `clickLabel` for a switch's two profiles */
function profileName(record: TimeRecord, entryId: string): string {
  const profileId = record.entries.find((e) => e.id === entryId)?.profile
  return record.profiles.find((p) => p.id === profileId)?.name ?? ''
}
