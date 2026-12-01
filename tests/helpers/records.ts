/** Records several test files share */

import { prune } from '$lib/modules/controls/prune'
import {
  FIRST_REASONS,
  FIRST_TAX,
  freshRecord,
  RECORD_FORMAT,
  RECORD_VERSION,
  type Entry,
  type TimeRecord,
} from '$lib/modules/shared/record'

/**
 * A sound record of this version: full time, one profile with a balance and a salary, an opening, a stopped entry and
 * a running one
 */
export const RECORD: TimeRecord = {
  format: RECORD_FORMAT,
  version: RECORD_VERSION,
  profiles: [
    {
      id: 'p1',
      name: 'Vaktis',
      hue: 195,
      base: '#7ed6d5',
      expectedMinutes: [{ from: '2026-11-16', minutes: 360 }],
      pay: [{ from: '2026-11-16', kind: 'salary', amount: 2000 }],
      flexDays: [],
    },
  ],
  fullTime: [{ from: '2026-11-16', minutes: 480 }],
  openings: [{ profile: 'p1', day: '2026-11-16', balanceMinutes: 750 }],
  entries: [
    {
      id: 'e1',
      profile: 'p1',
      start: '2026-11-16T07:58:00+02:00',
      stop: '2026-11-16T11:30:00+02:00',
      made: 'clicked',
      breakMinutes: 20,
      reason: 'Glömd paus',
    },
    { id: 'e2', profile: 'p1', start: '2026-11-17T08:01:00+02:00', stop: null, made: 'clicked', breakMinutes: 0 },
  ],
  reasons: { list: [...FIRST_REASONS], forgotten: [], written: [] },
  tax: { ...FIRST_TAX },
  autoPrune: true,
}

/**
 * A moment on this machine's clock, written as the app writes it: to the second, with the local offset. Used for
 * every entry's start and stop in tests: at('2026-11-17', '22:00')
 */
export function at(day: string, time: string): string {
  const [y, mo, d] = day.split('-').map(Number)
  const [h, mi, s = 0] = time.split(':').map(Number)
  const local = new Date(y, mo - 1, d, h, mi, s)
  const offset = -local.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const two = (n: number): string => String(Math.floor(Math.abs(n))).padStart(2, '0')
  return `${day}T${two(h)}:${two(mi)}:${two(s)}${sign}${two(offset / 60)}:${two(offset % 60)}`
}

let ids = 0

/**
 * A clicked entry, of the janitor unless another profile is given, running when there is no stop, with any added
 * break, and how it was made and why when that is not a click alone. Used by every test that needs work: entry(at('2026-11-16', '08:00'), null) is still running
 */
export function entry(
  start: string,
  stop: string | null,
  { profile = 'p1', id, breakMinutes = 0, ...rest }: Partial<Entry> = {},
): Entry {
  ids += 1
  return { id: id ?? `t${ids}`, profile, start, stop, made: 'clicked', breakMinutes, ...rest }
}

/**
 * A record started on 1 January 2026, used until 1 February 2029 and pruned the day after, which cuts at 1 February
 * 2026. Used for what a prune's cut locks
 */
export function prunedRecord(): TimeRecord {
  const entries = ['2026-01-05', '2029-02-01'].map((day) => entry(at(day, '08:00'), at(day, '14:00')))
  return prune({ ...freshRecord('Vaktmästare', 0, '2026-01-01'), entries }, '2029-02-02')
}

/** A new random id's shape: a version 4 UUID, as `newId` makes them */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
