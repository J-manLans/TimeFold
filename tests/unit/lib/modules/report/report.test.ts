import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { ceilingTrend } from '$lib/modules/shared/counting'
import { freshRecord, type Entry, type FromDay, type Profile, type TimeRecord } from '$lib/modules/shared/record'
import { ceilingRows, fillPages, monthReport, smallLine, wheelHours, type Report } from '$lib/modules/report/report'
import { RUNS } from '$tests/helpers/properties'
import { at, entry } from '$tests/helpers/records'

// === Constants ===

const NEW_YEAR = '2026-01-01'
const LATER = '2027-12-31'
const ORG: Profile = { id: 'org', name: 'Organisationsutveckling', hue: 100, base: '#c5bd6c' }
const DEV: Profile = { id: 'dev', name: 'Dev', hue: 285, base: '#a99cf0' }
const JANITOR = 'p1'

// === Helpers ===

/** Vaktmästare at 30:00 of 38:15 a week from New Year 2026, with +4:00, Organisationsutveckling and Dev. Used throughout */
function record(
  entries: Entry[],
  { split, full, flexDays = [] }: { split?: string; full?: string; flexDays?: string[] } = {},
): TimeRecord {
  const fresh = freshRecord('Vaktmästare', 240, NEW_YEAR)
  const expected: FromDay<{ minutes: number }>[] = [...(fresh.profiles[0].expectedMinutes ?? [])]
  if (split) expected.push({ from: split, minutes: 330 })
  return {
    ...fresh,
    profiles: [{ ...fresh.profiles[0], expectedMinutes: expected, flexDays }, ORG, DEV],
    fullTime: full ? [...fresh.fullTime, { from: full, minutes: 480 }] : fresh.fullTime,
    entries,
  }
}

/** `minutes` of work from 08:00, or another hour, on a day, the janitor's unless another profile is given */
function work(day: string, minutes: number, profile = JANITOR, extra: Partial<Entry> = {}, hour = 8): Entry {
  const end = hour * 60 + minutes
  const two = (n: number): string => String(n).padStart(2, '0')
  const stop = at(day, `${two(Math.floor(end / 60))}:${two(end % 60)}`)
  return entry(at(day, `${two(hour)}:00`), stop, { profile, ...extra })
}

/** 35:00 of Dev in every month from January 2026 to February 2027, 7 h on each of its first five days */
function steady(): Entry[] {
  const months = [...Array(14).keys()].map(
    (i) => `${2026 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`,
  )
  return months.flatMap((month) => [1, 2, 3, 4, 5].map((day) => work(`${month}-0${day}`, 7 * 60, DEV.id)))
}

/** Hours and minutes as minutes, signed, for reading the cases: '-1:54' is −114 */
function min(text: string): number {
  const [h, m] = text.replace('-', '').split(':').map(Number)
  return (text.startsWith('-') ? -1 : 1) * (h * 60 + m)
}

/** A report's month and total against the ceiling, in minutes, and since when. Used by the trend's cases */
function trend(r: TimeRecord, month: string, today = LATER): [number, number, string | null] {
  const { work: side } = monthReport(r, month, today)
  return [side.difference / 60, side.total / 60, side.since]
}

/** Hours and minutes as seconds: '34:39' is 124,740. Used by the ceiling's words */
function h(text: string): number {
  return min(text) * 60
}

/** A month's report with its ceiling's figures set, in seconds, the trend since New Year unless `since` says otherwise */
function withCeiling(
  month: string,
  used: number,
  ceiling: number,
  total: number,
  since: string | null = NEW_YEAR,
): Report {
  const report = monthReport(record([]), month, LATER)
  return { ...report, work: { ...report.work, used, ceiling, difference: used - ceiling, total, since } }
}

/** The lines of the days that moved the balance, as "3: 47 corrected". Used by that list's cases */
function moved(report: Report): string[] {
  return report.own.moved.map(
    (d) => `${Number(d.day.slice(8))}: ${d.flex ? 'flex ' : ''}${d.change / 60}${d.corrected ? ' corrected' : ''}`,
  )
}

// === Tests ===

describe("the total and its start are as of the report's last day", () => {
  it.each([
    ['a split from 15 May, in May', { split: '2026-05-15' }, '2026-05-01', '-5:09', '-5:09', '2026-05-01'],
    ['and in June', { split: '2026-05-15' }, '2026-06-01', '-12:18', '-17:27', '2026-05-01'],
    ["April's made again after it", { split: '2026-05-15' }, '2026-04-01', '-1:18', '-1:54', NEW_YEAR],
    ['a split from 1 May leaves April', { split: '2026-05-01' }, '2026-04-01', '-1:18', '-1:54', NEW_YEAR],
    ['and starts in May', { split: '2026-05-01' }, '2026-05-01', '-10:09', '-10:09', '2026-05-01'],
    ['a split from 31 May starts on the 1st', { split: '2026-05-31' }, '2026-05-01', '0:21', '0:21', '2026-05-01'],
    ['full time of 40:00 from 15 May, in May', { full: '2026-05-15' }, '2026-05-01', '-3:30', '-3:30', '2026-05-01'],
    ['and in June', { full: '2026-05-15' }, '2026-06-01', '-9:00', '-12:30', '2026-05-01'],
    ['no change, in December', {}, '2026-12-01', '-2:57', '-10:39', NEW_YEAR],
    ['and on into the new year', {}, '2027-02-01', '2:00', '-8:18', NEW_YEAR],
  ])('%s', (_name, change, month, difference, total, since) => {
    expect(trend(record(steady(), change), month)).toEqual([min(difference), min(total), since])
  })

  it('takes no account of a split that comes after today, in a month under way', () => {
    const r = record(steady(), { split: '2026-05-25' })

    expect(trend(r, '2026-05-01', '2026-05-20')).toEqual([min('-2:09'), min('-4:03'), NEW_YEAR])
    expect(trend(r, '2026-05-01', '2026-05-26')).toEqual([min('-2:09'), min('-2:09'), '2026-05-01'])
  })

  it('does not start again when a rate changes', () => {
    const r = record(steady())
    const pay = [{ from: '2026-03-01', kind: 'rate' as const, amount: 24 }]

    expect(trend({ ...r, profiles: [r.profiles[0], ORG, { ...DEV, pay }] }, '2026-05-01')).toEqual([
      min('0:21'),
      min('-1:33'),
      NEW_YEAR,
    ])
  })

  it('never starts the flex balance again', () => {
    const closing = [record([]), record([], { split: '2026-05-15' })].map(
      (r) => monthReport(r, '2026-04-01', LATER).own.after,
    )

    expect(closing).toEqual([4 * 3600, 4 * 3600])
  })

  it('is the total the screen shows once the month has ended', () => {
    const r = record(steady())

    expect(monthReport(r, '2026-04-01', LATER).work.total).toBe(ceilingTrend(r, '2026-05-01'))
  })
})

describe('the balance is brought in, changed and carried out', () => {
  it('brings in +4:00, changes by +2:30 and carries out +6:30', () => {
    const { own } = monthReport(record([work('2026-11-03', 510)]), '2026-11-01', LATER)

    expect([own.before, own.change, own.after, own.worked].map((s) => s / 60)).toEqual([240, 150, 390, 510])
  })

  it('brings in the opening balance in the first month', () => {
    const { own } = monthReport(record([work('2026-01-05', 420)]), NEW_YEAR, LATER)

    expect([own.before, own.after].map((s) => s / 60)).toEqual([240, 300])
  })
})

describe('the overview lists the days that moved the balance, and sums the rest', () => {
  it('lists a change of 5 minutes or more, and closes with the sum of the smaller', () => {
    const entries = [
      work('2026-11-02', 364),
      work('2026-11-03', 407),
      work('2026-11-04', 358),
      work('2026-11-05', 365),
      work('2026-11-06', 360, JANITOR, {}, 9),
    ]
    const report = monthReport(record(entries), '2026-11-01', LATER)

    expect([moved(report), report.own.small / 60]).toEqual([['3: 47', '5: 5'], 2])
  })

  it('always lists a flex day, in its own month only', () => {
    const r = record([], { flexDays: ['2026-12-11'] })

    expect(moved(monthReport(r, '2026-12-01', LATER))).toEqual(['11: flex -360'])
    expect(moved(monthReport(r, '2026-12-01', '2026-12-10'))).toEqual([])
  })

  it("marks a day by the janitor's entries alone", () => {
    const edited = { made: 'edited', reason: 'Glömde stämpla ut' } as const
    const entries = [
      work('2026-11-03', 407, JANITOR, edited),
      work('2026-11-04', 450),
      work('2026-11-04', 60, DEV.id, edited, 17),
    ]

    expect(moved(monthReport(record(entries), '2026-11-01', LATER))).toEqual(['3: 47 corrected', '4: 90'])
  })
})

describe("the full lists hold each account's days, a row for each profile's day", () => {
  it("puts 13 January's two profiles under it, the tag and reason with Dev's, and ends in their totals", () => {
    const entries = [
      work('2026-01-13', 90, ORG.id),
      work('2026-01-13', 120, DEV.id, { made: 'edited', reason: 'Glömde stämpla ut' }, 12),
      work('2026-01-14', 60, DEV.id),
    ]
    const { work: side } = monthReport(record(entries), NEW_YEAR, LATER)

    expect(side.days).toEqual([
      {
        day: '2026-01-13',
        rows: [
          { name: ORG.name, worked: 5400, corrected: false, reasons: [] },
          { name: DEV.name, worked: 7200, corrected: true, reasons: ['ändrad: Glömde stämpla ut'] },
        ],
      },
      { day: '2026-01-14', rows: [{ name: DEV.name, worked: 3600, corrected: false, reasons: [] }] },
    ])
    expect(side.profiles).toEqual([
      { name: ORG.name, worked: 5400 },
      { name: DEV.name, worked: 10800 },
    ])
    expect(side.used).toBe(16200)
  })

  it('holds a small change with its tag and reasons, and an explanation with no tag', () => {
    const entries = [
      work('2026-11-04', 304, JANITOR, { made: 'hand', reason: 'Glömd post' }),
      work('2026-11-04', 60, JANITOR, { reason: 'Väntade på hantverkaren' }, 14),
      work('2026-11-05', 450, JANITOR, { reason: 'Stannade kvar' }),
      work('2026-11-05', 30, DEV.id, { made: 'edited', reason: 'Fel profil' }, 17),
    ]
    const { own } = monthReport(record(entries), '2026-11-01', LATER)

    expect(own.days.map((d) => [d.day, d.change / 60, d.corrected, d.reasons])).toEqual([
      ['2026-11-04', 4, true, ['tillagd: Glömd post', 'Väntade på hantverkaren']],
      ['2026-11-05', 90, false, ['Stannade kvar']],
    ])
    expect(own.moved.map((d) => d.day)).toEqual(['2026-11-05'])
  })

  it('holds an entry across midnight on both its days, and one of 0 minutes on its own', () => {
    const night = entry(at('2026-11-03', '22:00'), at('2026-11-04', '01:00'), { made: 'edited', reason: 'Larm' })
    const { own } = monthReport(record([night, work('2026-11-05', 0)]), '2026-11-01', LATER)

    expect(own.days.map((d) => [d.day, d.worked / 60, d.change / 60, d.reasons])).toEqual([
      ['2026-11-03', 120, -240, ['ändrad: Larm']],
      ['2026-11-04', 60, 60, ['ändrad: Larm']],
      ['2026-11-05', 0, -360, []],
    ])
  })
})

describe('a running entry is not in the report', () => {
  const running = entry(at('2026-12-02', '13:00'), null)

  it('leaves out its day, and owes nothing for it, when nothing else started that day', () => {
    const { own } = monthReport(record([running]), '2026-12-01', '2026-12-02')

    expect([own.days, own.change, own.after]).toEqual([[], 0, 4 * 3600])
  })

  it('counts only an entry stopped earlier that day', () => {
    const { own } = monthReport(record([work('2026-12-02', 240), running]), '2026-12-01', '2026-12-02')

    expect(own.days.map((d) => [d.worked / 60, d.change / 60])).toEqual([[240, -120]])
  })
})

describe('the report says how far a month under way has come, and whose colours its wheel wears', () => {
  it('names today in the month under way, and nothing in one that has ended', () => {
    expect(
      [monthReport(record([]), '2026-12-01', '2026-12-02'), monthReport(record([]), '2026-11-01', '2026-12-02')].map(
        (r) => r.through,
      ),
    ).toEqual(['2026-12-02', null])
  })

  it('takes the first other profile, archived or not, and none without one', () => {
    const r = record([])
    const archived = { ...r, profiles: [r.profiles[0], { ...ORG, archived: true as const }, DEV] }
    const alone = { ...r, profiles: [r.profiles[0]] }

    expect(monthReport(archived, NEW_YEAR, LATER).work.lead?.id).toBe(ORG.id)
    expect(monthReport(alone, NEW_YEAR, LATER).work.lead).toBeNull()
  })
})

describe('the overview says over or under the ceiling by the minutes shown, and its wheel agrees', () => {
  it('words March 2 h over, the trend 7:30 over since New Year, and draws March alone', () => {
    const report = withCeiling('2026-03-01', h('36:39'), h('34:39'), h('7:30'))

    expect(ceilingRows(report)).toEqual([
      ['Över tidsramen i mars', '2:00'],
      ['Totalt över sedan 1 januari 2026', '7:30'],
    ])
    expect(wheelHours(report)).toBe(h('36:39'))
  })

  it('words a month under with the trend still over', () => {
    expect(ceilingRows(withCeiling('2026-11-01', h('29:48'), h('34:39'), h('2:39')))).toEqual([
      ['Under tidsramen i november', '4:51'],
      ['Totalt över sedan 1 januari 2026', '2:39'],
    ])
  })

  it('takes exactly the ceiling as under, its wheel not past it', () => {
    const report = withCeiling('2026-11-01', h('34:39'), h('34:39'), 0)

    expect(ceilingRows(report)[0]).toEqual(['Under tidsramen i november', '0:00'])
    expect(wheelHours(report)).toBe(h('34:39'))
  })

  it('words 3:30 over, its wheel past the ceiling', () => {
    const report = withCeiling('2026-11-01', h('38:09'), h('34:39'), h('3:30'))

    expect(ceilingRows(report)[0]).toEqual(['Över tidsramen i november', '3:30'])
    expect(wheelHours(report)).toBeGreaterThan(h('34:39'))
  })

  it('takes 20 seconds over, from before clicks dropped them, as under, its wheel not past it', () => {
    const report = withCeiling('2026-11-01', h('34:39') + 20, h('34:39'), 20)

    expect(ceilingRows(report)).toEqual([
      ['Under tidsramen i november', '0:00'],
      ['Totalt under sedan 1 januari 2026', '0:00'],
    ])
    expect(wheelHours(report)).toBe(h('34:39'))
  })

  it('names no start for a trend with none', () => {
    expect(ceilingRows(withCeiling('2026-11-01', h('36:00'), h('34:00'), h('2:00'), null))[1]).toEqual([
      'Totalt över',
      '2:00',
    ])
  })
})

describe('the overview sums the small days on a line of their own, unless they show as nothing', () => {
  it('shows +0:02 of small days, and no line for small days summing to +0:00 after rounding', () => {
    const report = monthReport(record([]), '2026-11-01', LATER)
    const small = (seconds: number): Report => ({ ...report, own: { ...report.own, small: seconds } })

    expect([smallLine(small(120)), smallLine(small(20)), smallLine(small(-20))]).toEqual([
      ['Små avvikelser under månaden', '+0:02'],
      null,
      null,
    ])
  })
})

describe('whatever was worked, every list adds up, and each report starts where the last one ended', () => {
  const ENTRY = fc.record({
    day: fc.integer({ min: 1, max: 28 }),
    month: fc.integer({ min: 1, max: 3 }),
    hour: fc.integer({ min: 0, max: 23 }),
    minutes: fc.integer({ min: 0, max: 600 }),
    profile: fc.constantFrom(JANITOR, ORG.id, DEV.id),
  })

  it(
    'holds for any entries and flex days',
    () => {
      fc.assert(
        fc.property(fc.array(ENTRY, { maxLength: 25 }), fc.boolean(), (drawn, flex) => {
          const entries = drawn.map(({ day, month, hour, minutes, profile }) => {
            const start = new Date(2026, month - 1, day, hour)
            const stop = new Date(start.getTime() + minutes * 60_000)
            return entry(start.toISOString(), stop.toISOString(), { profile })
          })
          const r = record(entries, { flexDays: flex ? ['2026-02-13'] : [] })
          const reports = ['2026-01-01', '2026-02-01', '2026-03-01'].map((m) => monthReport(r, m, LATER))
          const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0)

          for (const { own, work: side } of reports) {
            expect(sum(own.days.map((d) => d.change))).toBe(own.change)
            expect(sum(own.days.map((d) => d.worked))).toBe(own.worked)
            expect(sum(own.moved.map((d) => d.change)) + own.small).toBe(own.change)
            expect(own.before + own.change).toBe(own.after)
            expect(sum(side.profiles.map((p) => p.worked))).toBe(side.used)
            expect(sum(side.days.flatMap((d) => d.rows.map((row) => row.worked)))).toBe(side.used)
          }
          expect(reports[1].own.before).toBe(reports[0].own.after)
          expect(reports[2].own.before).toBe(reports[1].own.after)
        }),
        { numRuns: RUNS },
      )
    },
    Math.max(5000, RUNS),
  )
})

describe('a full list is filled a page at a time, no day split', () => {
  it('keeps a list that fits, with its totals, on one page', () => {
    expect(fillPages([10, 10, 10], 20, 50)).toEqual([[0, 1, 2]])
  })

  it('moves the last day with totals that do not fit under it', () => {
    expect(fillPages([10, 10, 10], 21, 50)).toEqual([[0, 1], [2]])
  })

  it('moves a whole day that does not fit', () => {
    expect(fillPages([30, 25, 10], 5, 50)).toEqual([[0], [1, 2]])
  })

  it('gives a day taller than a page one of its own, and a list with no days its totals', () => {
    expect([fillPages([10, 80, 10], 5, 50), fillPages([], 20, 50)]).toEqual([[[0], [1], [2]], [[]]])
  })
})
