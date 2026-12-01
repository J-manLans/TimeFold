import { describe, expect, it } from 'vitest'
import { clickLabel, lateWords, press, runningSinceEarlierDay, stopRunning, undo } from '$lib/modules/controls/clock'
import { setBreak } from '$lib/modules/controls/breaks'
import { type Entry, type TimeRecord } from '$lib/modules/shared/record'
import { at, entry, RECORD, UUID } from '$tests/helpers/records'

// === Constants ===

const JANITOR = 'p1'
const DEVELOPMENT = 'p2'
const UNDO_SECONDS = 15

// === Helpers ===

/** The shared record with a second profile and the given entries. Used by every test here */
function record(entries: Entry[]): TimeRecord {
  return {
    ...RECORD,
    profiles: [...RECORD.profiles, { id: DEVELOPMENT, name: 'Utvecklingsgruppen', hue: 200, base: '#4f8fd6' }],
    entries,
  }
}

/** A moment as a Date, for pressing. Used for every press and undo: moment('2026-11-16', '13:00') */
function moment(day: string, time: string): Date {
  return new Date(at(day, time))
}

// === Tests ===

describe('pressing start with nothing running starts an entry', () => {
  it('starts a clicked entry at the minute of the press, with a new random id', () => {
    const before = record([entry(at('2026-11-13', '08:00'), at('2026-11-13', '14:00'), { id: 'e1' })])

    const { record: after, click } = press(before, JANITOR, moment('2026-11-16', '08:02:15'))

    const id = after.entries[1].id
    expect(id).toMatch(UUID)
    expect(after.entries).toEqual([
      ...before.entries,
      { id, profile: JANITOR, start: at('2026-11-16', '08:02'), stop: null, made: 'clicked', breakMinutes: 0 },
    ])
    expect(click).toEqual({ kind: 'start', at: at('2026-11-16', '08:02:15'), started: id })
  })
})

describe('pressing stop ends the running entry', () => {
  it('ends it at the press, and nothing runs', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])

    const { record: after, click } = press(before, JANITOR, moment('2026-11-16', '15:40'))

    expect(after.entries).toEqual([{ ...before.entries[0], stop: at('2026-11-16', '15:40') }])
    expect(click).toEqual({ kind: 'stop', at: at('2026-11-16', '15:40'), stopped: 'e1' })
  })
})

describe('a click is saved as the minute on the clock, its seconds dropped', () => {
  it('saves a start at 07:58:24 and a stop at 12:10:50 as 07:58 and 12:10', () => {
    const started = press(record([]), JANITOR, moment('2026-11-16', '07:58:24')).record
    const { record: after } = press(started, JANITOR, moment('2026-11-16', '12:10:50'))

    expect(after.entries[0]).toMatchObject({ start: at('2026-11-16', '07:58'), stop: at('2026-11-16', '12:10') })
  })

  it('keeps a start at 23:59:40 on its day', () => {
    const { record: after } = press(record([]), JANITOR, moment('2026-11-16', '23:59:40'))

    expect(after.entries[0].start).toBe(at('2026-11-16', '23:59'))
  })

  it('saves 20 seconds across a change of minute as a minute', () => {
    const started = press(record([]), JANITOR, moment('2026-11-16', '10:00:50')).record
    const { record: after } = press(started, JANITOR, moment('2026-11-16', '10:01:10'))

    expect(after.entries[0]).toMatchObject({ start: at('2026-11-16', '10:00'), stop: at('2026-11-16', '10:01') })
  })

  it('stays in the second 03:30 on the night the clocks go back', () => {
    const { record: after } = press(record([]), JANITOR, new Date('2026-10-25T03:30:40+02:00'))

    expect(after.entries[0].start).toBe('2026-10-25T03:30:00+02:00')
  })
})

describe("a start that touches the end of the profile's own entry continues that entry", () => {
  // Stopped at 08:02:10, saved as 08:02: a start in the same minute touches it, and touching entries are one
  const stopped = (): TimeRecord => record([entry(at('2026-11-16', '07:58'), at('2026-11-16', '08:02'), { id: 'e1' })])

  it('runs the entry on rather than starting a new one', () => {
    const { record: after } = press(stopped(), JANITOR, moment('2026-11-16', '08:02:50'))

    expect(after.entries).toEqual([{ ...stopped().entries[0], stop: null }])
  })

  it('starts a new entry a minute later, when the two would not touch', () => {
    const { record: after } = press(stopped(), JANITOR, moment('2026-11-16', '08:03:00'))

    expect(after.entries).toHaveLength(2)
  })

  it('is undone by stopping it again at the minute it stopped, its label a start', () => {
    const { record: after, click } = press(stopped(), JANITOR, moment('2026-11-16', '08:02:50'))

    expect(undo(after, click, moment('2026-11-16', '08:02:55'), UNDO_SECONDS)).toEqual(stopped())
    expect(clickLabel(after, click)).toBe('start 08:02')
  })

  it('continues it in a switch away and back, leaving the other profile 0 minutes, and undoes both', () => {
    const running = record([entry(at('2026-11-16', '08:00'), null, { id: 'e1' })])
    const away = press(running, DEVELOPMENT, moment('2026-11-16', '10:00:10')).record
    const { record: after, click } = press(away, JANITOR, moment('2026-11-16', '10:00:40'))

    expect(after.entries[0]).toEqual(running.entries[0])
    expect(after.entries[1]).toMatchObject({ start: at('2026-11-16', '10:00'), stop: at('2026-11-16', '10:00') })
    expect(undo(after, click, moment('2026-11-16', '10:00:45'), UNDO_SECONDS)).toEqual(away)
  })
})

describe('starting one profile while another runs switches, so at most one runs', () => {
  it('ends A and starts B at the same moment', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])

    const { record: after, click } = press(before, DEVELOPMENT, moment('2026-11-16', '13:00'))

    const id = after.entries[1].id
    expect(after.entries).toEqual([
      { ...before.entries[0], stop: at('2026-11-16', '13:00') },
      {
        id,
        profile: DEVELOPMENT,
        start: at('2026-11-16', '13:00'),
        stop: null,
        made: 'clicked',
        breakMinutes: 0,
      },
    ])
    expect(click).toEqual({ kind: 'switch', at: at('2026-11-16', '13:00'), stopped: 'e1', started: id })
  })
})

describe('the undo reverses exactly the last click within its seconds', () => {
  it('lets a stop pressed by mistake run on, with no mark', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const { record: stopped, click } = press(before, JANITOR, moment('2026-11-16', '15:40'))

    expect(undo(stopped, click, moment('2026-11-16', '15:40:10'), UNDO_SECONDS)).toEqual(before)
  })

  it('removes the entry a start created, so nothing runs', () => {
    const before = record([])
    const { record: started, click } = press(before, JANITOR, moment('2026-11-16', '08:02'))

    expect(undo(started, click, moment('2026-11-16', '08:02:09'), UNDO_SECONDS)).toEqual(before)
  })

  it('reverses both halves of a switch: B is gone and A runs on', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const { record: switched, click } = press(before, DEVELOPMENT, moment('2026-11-16', '13:00'))

    expect(undo(switched, click, moment('2026-11-16', '13:00:14'), UNDO_SECONDS)).toEqual(before)
  })
})

describe("the undo's seconds count from the click itself, not from the minute it is saved as", () => {
  it('lets a stop at 10:05:50 run on when undone at 10:05:55', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const { record: stopped, click } = press(before, JANITOR, moment('2026-11-16', '10:05:50'))

    expect(undo(stopped, click, moment('2026-11-16', '10:05:55'), UNDO_SECONDS)).toEqual(before)
  })
})

describe('the undo takes back a break set within its seconds', () => {
  it('removes a 20 min break added by mistake, and the entry runs on as before', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const done = setBreak(before, JANITOR, 20, moment('2026-11-16', '10:30'))
    if (!done.ok) throw new Error('the break was refused')

    expect(undo(done.record, done.click, moment('2026-11-16', '10:30:12'), UNDO_SECONDS)).toEqual(before)
  })

  it('puts a break of 20 set to 10 back to 20', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1', breakMinutes: 20 })])
    const done = setBreak(before, JANITOR, 10, moment('2026-11-16', '10:30'))
    if (!done.ok) throw new Error('the break was refused')

    expect(undo(done.record, done.click, moment('2026-11-16', '10:30:12'), UNDO_SECONDS)).toEqual(before)
  })

  it('says "paus 20min" for a first break, and "paus 20min → 30min" for a change', () => {
    const none = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const twenty = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1', breakMinutes: 20 })])
    const first = setBreak(none, JANITOR, 20, moment('2026-11-16', '10:30'))
    const more = setBreak(twenty, JANITOR, 30, moment('2026-11-16', '10:30'))
    if (!first.ok || !more.ok) throw new Error('the break was refused')

    expect([clickLabel(first.record, first.click), clickLabel(more.record, more.click)]).toEqual([
      'paus 20min',
      'paus 20min → 30min',
    ])
  })
})

describe('after its seconds the undo changes nothing, by the clock', () => {
  it('leaves a stop at 15:40 as it is when undone at 15:40:30, as after a hidden window', () => {
    const before = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const { record: stopped, click } = press(before, JANITOR, moment('2026-11-16', '15:40'))

    expect(undo(stopped, click, moment('2026-11-16', '15:40:30'), UNDO_SECONDS)).toEqual(stopped)
  })
})

describe('the undo’s label says which click it would undo, and when', () => {
  it('names a start, a stop and a switch with their time, the switch with both profiles', () => {
    const idle = record([])
    const running = record([entry(at('2026-11-16', '07:58'), null, { id: 'e1' })])
    const started = press(idle, JANITOR, moment('2026-11-16', '08:02'))
    const stopped = press(running, JANITOR, moment('2026-11-16', '15:40'))
    const switched = press(running, DEVELOPMENT, moment('2026-11-16', '13:00'))

    expect(clickLabel(started.record, started.click)).toBe('start 08:02')
    expect(clickLabel(stopped.record, stopped.click)).toBe('stopp 15:40')
    expect(clickLabel(switched.record, switched.click)).toBe('byte 13:00 (Vaktis → Utvecklingsgruppen)')
  })
})

describe('a running entry from an earlier day is asked about when the app opens', () => {
  it('finds an entry started yesterday 21:30 and still running', () => {
    const late = entry(at('2026-11-16', '21:30'), null, { id: 'e1' })

    expect(runningSinceEarlierDay(record([late]), moment('2026-11-17', '07:00'))).toEqual(late)
  })

  it('finds nothing for an entry started today, or when nothing runs', () => {
    const today = entry(at('2026-11-17', '06:30'), null, { id: 'e1' })
    const stopped = entry(at('2026-11-16', '21:30'), at('2026-11-16', '23:10'), { id: 'e1' })

    expect(runningSinceEarlierDay(record([today]), moment('2026-11-17', '07:00'))).toBeNull()
    expect(runningSinceEarlierDay(record([stopped]), moment('2026-11-17', '07:00'))).toBeNull()
  })
})

describe('"Fortfarande igång" is remembered for that entry until the date changes', () => {
  const late = entry(at('2026-11-16', '21:30'), null, { id: 'e1' })

  it('asks nothing when the app opens again the same day', () => {
    const kept = { entry: 'e1', day: '2026-11-17' }

    expect(runningSinceEarlierDay(record([late]), moment('2026-11-17', '12:00'), kept)).toBeNull()
  })

  it('asks again the next day, and about another entry', () => {
    expect(
      runningSinceEarlierDay(record([late]), moment('2026-11-18', '07:00'), { entry: 'e1', day: '2026-11-17' }),
    ).toEqual(late)
    expect(
      runningSinceEarlierDay(record([late]), moment('2026-11-17', '12:00'), { entry: 'e9', day: '2026-11-17' }),
    ).toEqual(late)
  })
})

describe('Stoppa stops the running entry, whichever profile is on screen', () => {
  it('stops the janitor entry at the press, as the button does, with a stop to undo', () => {
    const before = record([entry(at('2026-11-16', '21:30'), null, { id: 'e1' })])

    const { record: after, click } = stopRunning(before, moment('2026-11-17', '07:00'))

    expect(after.entries).toEqual([{ ...before.entries[0], stop: at('2026-11-17', '07:00') }])
    expect(click).toEqual({ kind: 'stop', at: at('2026-11-17', '07:00'), stopped: 'e1' })
    if (click === null) throw new Error('nothing was stopped')
    expect(undo(after, click, moment('2026-11-17', '07:00:05'), UNDO_SECONDS)).toEqual(before)
  })
})

describe('the popup says which profile runs and since when', () => {
  it('says yesterday as "igår", and an older day in words', () => {
    const yesterday = entry(at('2026-11-16', '21:30'), null, { id: 'e1' })
    const older = entry(at('2026-11-14', '21:30'), null, { id: 'e1' })

    expect(lateWords(record([yesterday]), yesterday, moment('2026-11-17', '07:00'))).toEqual({
      heading: 'Startad igår',
      line: 'Vaktis pågår sedan igår 21:30.',
    })
    expect(lateWords(record([older]), older, moment('2026-11-17', '07:00'))).toEqual({
      heading: 'Startad lördag 14 november',
      line: 'Vaktis pågår sedan lördag 14 november 21:30.',
    })
  })
})
