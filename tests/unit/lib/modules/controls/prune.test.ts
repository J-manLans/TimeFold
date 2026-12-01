import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { RUNS } from '$tests/helpers/properties'
import { at, entry } from '$tests/helpers/records'
import { autoPrune, prune, pruneOffer, pruneWords } from '$lib/modules/controls/prune'
import { balanceOnScreen, ceilingMonth, ceilingTrend, payShown, trendSince } from '$lib/modules/shared/counting'
import { importRecord, NO_PICKS } from '$lib/modules/shared/handover'
import { freshRecord, type Entry, type Profile, type TimeRecord } from '$lib/modules/shared/record'

// === Constants ===

const DEV: Profile = {
  id: 'p2',
  name: 'Utveckling',
  hue: 285,
  base: '#a99cf0',
  pay: [{ from: '2027-01-01', kind: 'rate', amount: 24 }],
}

// === Helpers ===

/** Installed on 1 January 2027, the janitor at 6 h of 7 h 39 min, with Utveckling, and any `entries` */
function installed(entries: Entry[] = [], change?: { from: string; minutes: number }): TimeRecord {
  const fresh = freshRecord('Vaktmästare', 0, '2027-01-01')
  const janitor = fresh.profiles[0]
  const expected = [...(janitor.expectedMinutes ?? []), ...(change ? [change] : [])]
  return { ...fresh, profiles: [{ ...janitor, expectedMinutes: expected }, DEV], entries }
}

/** `minutes` of a profile's work from 08:00 on a day */
function work(day: string, minutes: number, profile = DEV.id): Entry {
  const [y, m, d] = day.split('-').map(Number)
  const end = new Date(y, m - 1, d, 8, minutes)
  const two = (n: number): string => String(n).padStart(2, '0')
  const endDay = `${end.getFullYear()}-${two(end.getMonth() + 1)}-${two(end.getDate())}`
  return entry(at(day, '08:00'), at(endDay, `${end.getHours()}:${two(end.getMinutes())}`), { profile })
}

/** `record` with an hour of janitor work on `day`, its newest entry, as on a day the app is used */
function usedOn(record: TimeRecord, day: string): TimeRecord {
  return { ...record, entries: [...record.entries, work(day, 60, 'p1')] }
}

/** Every number the screen shows on a day */
function figures(record: TimeRecord, day: string): number[] {
  const month = ceilingMonth(record, day)
  return [
    balanceOnScreen(record, 'p1', day),
    ceilingTrend(record, day),
    month.used,
    month.ceiling,
    payShown(record, day),
  ]
}

// === Tests ===

describe('a quiet line offers to prune the whole months more than three years old', () => {
  it.each([
    ['2030-01-31', null],
    ['2030-02-01', { cut: '2027-02-01', months: 1 }],
    ['2030-03-03', { cut: '2027-03-01', months: 2 }],
  ])('on %s offers %j', (today, offer) => {
    expect(pruneOffer(usedOn(installed(), today), today)).toEqual(offer)
  })

  it('offers nothing more than three years before the newest entry, whatever the clock says', () => {
    // Used last on 15 March 2027, the clock jumped to 2033: nothing within three years of that entry may go
    expect(pruneOffer(usedOn(installed(), '2027-03-15'), '2033-06-01')).toBeNull()
    // Used last on 2 March 2030: only January and February 2027 ended more than three years before it
    expect(pruneOffer(usedOn(installed(), '2030-03-02'), '2033-06-01')).toEqual({ cut: '2027-03-01', months: 2 })
  })

  it('offers nothing on a record with no entries', () => {
    expect(pruneOffer(installed(), '2033-06-01')).toBeNull()
  })

  it.each([
    [1, 'Du har över tre års historik. Rensa den äldsta månaden?'],
    [3, 'Du har över tre års historik. Rensa de äldsta 3 månaderna?'],
  ])('names %i months: %s', (months, words) => {
    expect(pruneWords(months)).toBe(words)
  })
})

describe('a prune cuts at the start of a month, freezing the balance and the trend as openings', () => {
  it("freezes January 2027's balance and deletes its entries", () => {
    const record = usedOn(installed([work('2027-01-04', 7 * 60, 'p1'), work('2027-02-01', 6 * 60, 'p1')]), '2030-02-01')
    const pruned = prune(record, '2030-02-01')

    expect(pruned.entries).toHaveLength(2)
    expect(pruned.openings).toHaveLength(1)
    expect(pruned.openings[0]).toMatchObject({ profile: 'p1', day: '2027-02-01', balanceMinutes: 60, seconds: 0 })
  })

  it('keeps an entry across the cut whole, its January hour inside the opening', () => {
    const across = entry(at('2027-01-31', '23:00'), at('2027-02-01', '01:00'), { profile: DEV.id })

    const record = usedOn(installed([across]), '2030-02-01')

    expect(prune(record, '2030-02-01').entries).toEqual([across, record.entries[1]])
  })

  it('drops the flex days before the cut with the rest', () => {
    const record = usedOn(installed(), '2030-02-01')
    record.profiles[0].flexDays = ['2027-01-15', '2027-02-15']

    expect(prune(record, '2030-02-01').profiles[0].flexDays).toEqual(['2027-02-15'])
  })

  it.each([
    // January 2027 has 21 weekdays: its ceiling is 21 × 1 h 39 min, 34 h 39 min, so 36 h 39 min is +2:00
    ['the ceiling unchanged, January +2:00', [work('2027-01-04', 36 * 60 + 39)], undefined, '2030-02-01', 2 * 3600],
    [
      'the split changed from 1 September 2028',
      [work('2027-01-04', 36 * 60 + 39)],
      { from: '2028-09-01', minutes: 300 },
      '2030-02-01',
      undefined,
    ],
    [
      'the split changed from 1 February 2027, where the cut falls',
      [work('2027-01-04', 36 * 60 + 39)],
      { from: '2027-02-01', minutes: 300 },
      '2030-02-01',
      undefined,
    ],
  ])('stores the trend when %s: %s', (_case, entries, change, today, trend) => {
    expect(prune(usedOn(installed(entries, change), today), today).openings[0].trendSeconds).toBe(trend)
  })

  it('stops counting a stored trend once the split changes after the cut', () => {
    const pruned = prune(usedOn(installed([work('2027-01-04', 36 * 60 + 39)]), '2030-02-01'), '2030-02-01')
    const changed = {
      ...pruned,
      profiles: pruned.profiles.map((p) =>
        p.id === 'p1'
          ? { ...p, expectedMinutes: [...(p.expectedMinutes ?? []), { from: '2030-03-01', minutes: 300 }] }
          : p,
      ),
    }

    expect(ceilingTrend(changed, '2030-03-10')).toBe(0)
  })
})

describe('a prune keeps the month the trend started in, since it is needed and does not grow', () => {
  /** A prune's trend and start on the day it is made, before and after it, then what it leaves */
  function pruned(record: TimeRecord, day: string): { before: unknown[]; after: unknown[]; record: TimeRecord } {
    const used = usedOn(record, day)
    const left = prune(used, day)
    const read = (r: TimeRecord): unknown[] => [ceilingTrend(r, day), trendSince(r, day)]
    return { before: read(used), after: read(left), record: left }
  }

  const january = (): TimeRecord => installed([work('2027-01-04', 36 * 60 + 39), work('2027-02-01', 20 * 60)])

  it('keeps January 2027 through two prunes, the trend as it was before each', () => {
    const first = pruned(january(), '2030-02-01')
    const second = pruned(first.record, '2030-03-01')

    expect([first.after, second.after]).toEqual([first.before, second.before])
    expect([first.after[1], second.after[1]]).toEqual(['2027-01-01', '2027-01-01'])
    expect(second.record.openings[0].day).toBe('2027-03-01')
  })

  it('goes with the record through an import', () => {
    const { record } = pruned(january(), '2030-02-01')

    expect(trendSince(importRecord(installed(), record, NO_PICKS), '2030-02-01')).toBe('2027-01-01')
  })

  it('starts again from a change after the prune, and the next prune does not bring the old start back', () => {
    const { record } = pruned(january(), '2030-02-01')
    const [janitor, dev] = record.profiles
    const expectedMinutes = [...(janitor.expectedMinutes ?? []), { from: '2030-02-15', minutes: 330 }]
    const changed = { ...record, profiles: [{ ...janitor, expectedMinutes }, dev] }

    expect([trendSince(changed, '2030-02-20'), ceilingTrend(changed, '2030-02-20')]).toEqual(['2030-02-01', 0])
    expect(pruned(changed, '2030-03-01').after[1]).toBe('2030-02-01')
  })

  it("stays a change's month once that month has gone", () => {
    const changed = installed([work('2027-03-01', 60)], { from: '2027-02-15', minutes: 330 })

    expect(pruned(changed, '2030-04-01').after[1]).toBe('2027-02-01')
  })
})

describe('a prune never changes a number on screen', () => {
  const DAYS = fc.integer({ min: 0, max: 1300 }).map((n) => {
    const d = new Date(2027, 0, 1 + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  })
  const WORK = fc.record({
    day: DAYS,
    minutes: fc.integer({ min: 30, max: 20 * 60 }),
    profile: fc.constantFrom('p1', 'p2'),
  })
  const CASE = fc.record({
    work: fc.array(WORK, { maxLength: 30 }),
    flex: fc.array(DAYS, { maxLength: 4 }),
    change: fc.option(fc.record({ from: DAYS, minutes: fc.integer({ min: 240, max: 420 }) })),
    today: fc.integer({ min: 1125, max: 1400 }).map((n) => {
      const d = new Date(2027, 0, 1 + n)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }),
  })

  it(
    'holds for any record and any day a prune is offered',
    () => {
      fc.assert(
        fc.property(CASE, ({ work: done, flex, change, today }) => {
          const entries = [...done]
            .sort((a, b) => (a.day < b.day ? -1 : 1))
            .reduce<Entry[]>((list, w) => {
              const last = list.at(-1)
              const made = work(w.day, w.minutes, w.profile)
              return last && last.stop && Date.parse(made.start) < Date.parse(last.stop) ? list : [...list, made]
            }, [])
          const record = usedOn(installed(entries, change ?? undefined), today)
          record.profiles[0].flexDays = [...new Set(flex)].sort()
          if (pruneOffer(record, today) === null) return
          expect(figures(prune(record, today), today)).toEqual(figures(record, today))
          expect(figures(autoPrune(record, today), today)).toEqual(figures(record, today))
        }),
        { numRuns: RUNS },
      )
    },
    Math.max(5000, RUNS * 5),
  )
})

describe('with "Rensa äldre än tre år automatiskt" on, the day\'s first start cuts one month at most', () => {
  it('cuts the oldest month once it is more than three years old', () => {
    const record = usedOn(installed([work('2027-01-04', 60, 'p1'), work('2027-02-01', 60, 'p1')]), '2030-02-01')
    const pruned = autoPrune(record, '2030-02-01')

    expect(pruned.openings[0].day).toBe('2027-02-01')
    expect(pruned.entries).toHaveLength(2)
  })

  it('cuts only the oldest month of several overdue, a month a start', () => {
    const record = usedOn(installed(), '2030-05-04')
    const once = autoPrune(record, '2030-05-04')
    const twice = autoPrune(once, '2030-05-05')

    expect(once.openings[0].day).toBe('2027-02-01')
    expect(twice.openings[0].day).toBe('2027-03-01')
  })

  it('cuts nothing with one month of data, the clock six years ahead', () => {
    const record = usedOn(installed(), '2027-01-20')

    expect(autoPrune(record, '2033-01-20')).toBe(record)
  })

  it('cuts nothing at the first start after six years away, then a month at each start once the day is worked', () => {
    const away = usedOn(installed(), '2027-06-10')
    expect(autoPrune(away, '2033-06-10')).toBe(away)

    const worked = usedOn(away, '2033-06-10')
    expect(autoPrune(worked, '2033-06-11').openings[0].day).toBe('2027-02-01')
  })

  it('cuts nothing when the setting is off', () => {
    const record = { ...usedOn(installed(), '2030-05-04'), autoPrune: false }

    expect(autoPrune(record, '2030-05-04')).toBe(record)
  })
})
