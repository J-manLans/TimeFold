import { describe, expect, it } from 'vitest'
import {
  FIRST_REASONS,
  freshRecord,
  newId,
  readRecord,
  RECORD_FORMAT,
  RECORD_VERSION,
  recoveryFor,
  toTimestamp,
} from '$lib/modules/shared/record'
import { UUID } from '$tests/helpers/records'
import { RECORD } from '$tests/helpers/records'

// === Helpers ===

/**
 * The record as JSON text, with `change` applied to a copy first. Used by every readRecord test:
 * text((r) => { r.version = 2 }) is the record one version on
 */
function text(change: (record: Record<string, unknown>) => void = () => {}): string {
  const copy = structuredClone(RECORD) as unknown as Record<string, unknown>
  change(copy)
  return JSON.stringify(copy)
}

// === Tests ===

describe('a record of this version is read as it was written', () => {
  it('gives back the same record', () => {
    expect(readRecord(text())).toEqual({ ok: true, record: RECORD })
  })
})

/** The record as an older version wrote it: no added breaks on its entries and no flex days. Used by the upgrades */
function beforeBreaks(r: Record<string, unknown>): void {
  for (const e of r.entries as Record<string, unknown>[]) delete e.breakMinutes
  for (const p of r.profiles as Record<string, unknown>[]) delete p.flexDays
}

/** The record as version 4 wrote it, before the reasons were the record's own. Used by every upgrade */
function beforeReasons(r: Record<string, unknown>): void {
  delete r.reasons
  delete r.tax
  beforeAutoPrune(r)
}

/** The record as version 5 wrote it, before pruning could be automatic. Used by every upgrade */
function beforeAutoPrune(r: Record<string, unknown>): void {
  delete r.autoPrune
}

/** The test record with its breaks gone, as an upgrade leaves a record that had none */
const UPGRADED = {
  ...RECORD,
  entries: RECORD.entries.map((e) => ({ ...e, breakMinutes: 0 })),
}

describe('a record of version 1 is upgraded to this version', () => {
  it('gains full time, 7 h 39 min from its first opening, no breaks and no flex days, and keeps the rest', () => {
    const result = readRecord(
      text((r) => {
        r.version = 1
        delete r.fullTime
        beforeBreaks(r)
        beforeReasons(r)
      }),
    )

    expect(result).toEqual({ ok: true, record: { ...UPGRADED, fullTime: [{ from: '2026-11-16', minutes: 459 }] } })
  })
})

describe('a record of version 2, as the owner keeps it, is upgraded to this version', () => {
  it('gains no breaks and no flex days, and keeps every entry, profile and setting as it was', () => {
    const result = readRecord(
      text((r) => {
        r.version = 2
        beforeBreaks(r)
        beforeReasons(r)
      }),
    )

    expect(result).toEqual({ ok: true, record: UPGRADED })
  })
})

describe('a record of version 3 is upgraded to this version', () => {
  /** The record as version 3 wrote it, its first entry with breaks of 20 min Monday and 15 min Tuesday */
  const versionThree = (minutes: number): string =>
    text((r) => {
      r.version = 3
      beforeReasons(r)
      const entries = r.entries as Record<string, unknown>[]
      for (const e of entries) {
        delete e.breakMinutes
        e.breaks = []
      }
      entries[0].breaks = [
        { day: '2026-11-16', minutes: 20 },
        { day: '2026-11-17', minutes },
      ]
    })

  it('sums each entry’s breaks into one, 20 and 15 into 35, and keeps the rest', () => {
    const upgraded = { ...RECORD, entries: RECORD.entries.map((e, i) => ({ ...e, breakMinutes: i === 0 ? 35 : 0 })) }

    expect(readRecord(versionThree(15))).toEqual({ ok: true, record: upgraded })
  })

  it('names an added break on no day', () => {
    const noDay = text((r: Fields) => {
      r.version = 3
      beforeReasons(r)
      for (const e of r.entries) {
        delete e.breakMinutes
        e.breaks = []
      }
      r.entries[0].breaks = [{ day: 'Monday', minutes: 20 }]
    })

    expect(readRecord(noDay)).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'entries[0].breaks[0].day' },
    })
  })

  it('names an added break of no length', () => {
    expect(readRecord(versionThree(0))).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'entries[0].breaks[1].minutes' },
    })
  })
})

describe('a record of version 4 is upgraded to this version', () => {
  it('gains the reasons the list started with, nothing learned or forgotten, the estimate before tax with 25%, and keeps the rest', () => {
    expect(
      readRecord(
        text((r) => {
          r.version = 4
          beforeReasons(r)
        }),
      ),
    ).toEqual({ ok: true, record: RECORD })
  })
})

describe('a record of version 5 is upgraded to this version', () => {
  it('prunes automatically, as a fresh record does, and keeps the rest', () => {
    expect(
      readRecord(
        text((r) => {
          r.version = 5
          beforeAutoPrune(r)
        }),
      ),
    ).toEqual({ ok: true, record: RECORD })
  })
})

describe('a record of version 6 is upgraded to this version', () => {
  it("has no owner's name yet, and keeps the rest", () => {
    expect(readRecord(text((r) => (r.version = 6)))).toEqual({ ok: true, record: RECORD })
  })
})

describe("the record may hold the owner's name, and the month a frozen trend started in", () => {
  it('reads them as they were written', () => {
    const whole = {
      ...RECORD,
      owner: 'Anna Berg',
      openings: [{ ...RECORD.openings[0], trendSeconds: -4680, trendFrom: '2026-01-01' }],
    }

    expect(readRecord(JSON.stringify(whole))).toEqual({ ok: true, record: whole })
  })

  it('names an empty name and a start that is no day', () => {
    const results = [
      text((r) => (r.owner = '')),
      text((r) => ((r.openings as Record<string, unknown>[])[0].trendFrom = 'januari')),
    ].map(readRecord)

    expect(results.map((r) => !r.ok && r.problem)).toEqual([
      { kind: 'wrong-shape', where: 'owner' },
      { kind: 'wrong-shape', where: 'openings[0].trendFrom' },
    ])
  })
})

describe('a handover file says when it was made', () => {
  it('is read with its time', () => {
    const made = '2026-12-06T17:10:00+02:00'

    expect(readRecord(text((r) => (r.exported = made)))).toEqual({ ok: true, record: { ...RECORD, exported: made } })
  })

  it('names a time that is not one', () => {
    expect(readRecord(text((r) => (r.exported = 'sunday')))).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'exported' },
    })
  })
})

describe('text that is not JSON is named as such', () => {
  it('reports not-json', () => {
    // A record cut off midway, as a bad hand edit leaves it: no closing brace, so JSON.parse fails before any check
    const result = readRecord('{"format": "timefold-record", "version": 1,')
    expect(result.ok).toBe(false)
    expect(!result.ok && result.problem.kind).toBe('not-json')
  })
})

describe('JSON that is not a TimeFold record is named as such', () => {
  it('reports not-a-record for a file of something else', () => {
    expect(readRecord('{"burger-joint": "mcdonalds", "cows": 256}')).toEqual({
      ok: false,
      problem: { kind: 'not-a-record' },
    })
  })
})

describe('a record of a newer version is refused', () => {
  it('reports the version and reads nothing else', () => {
    const newer_version = RECORD_VERSION + 1
    const newer = text((r) => {
      r.version = newer_version
      r.entries = 'a shape this version does not know'
    })

    expect(readRecord(newer)).toEqual({ ok: false, problem: { kind: 'newer-version', version: newer_version } })
  })
})

describe('a record of the wrong shape names where', () => {
  it('names an entry missing its start', () => {
    const broken = text((r) => {
      delete (r.entries as Record<string, unknown>[])[1].start
    })
    expect(readRecord(broken)).toEqual({ ok: false, problem: { kind: 'wrong-shape', where: 'entries[1].start' } })
  })

  it('names an automatic prune that is not on or off', () => {
    expect(readRecord(text((r) => (r.autoPrune = 'yes')))).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'autoPrune' },
    })
  })

  it('names a day not written YYYY-MM-DD', () => {
    const broken = text((r) => {
      ;(r.openings as Record<string, unknown>[])[0].day = '16.11.2026'
    })
    expect(readRecord(broken)).toEqual({ ok: false, problem: { kind: 'wrong-shape', where: 'openings[0].day' } })
  })

  it('names pay that is neither a salary nor a rate', () => {
    const result = readRecord(
      text((r) => {
        ;(r.profiles as { pay: { kind: string }[] }[])[0].pay[0].kind = 'bonus'
      }),
    )

    expect(result).toEqual({ ok: false, problem: { kind: 'wrong-shape', where: 'profiles[0].pay[0].kind' } })
  })

  it('names a break of minus minutes, and a reason with nothing in it', () => {
    const minus = text((r) => {
      ;(r.entries as { breakMinutes: number }[])[0].breakMinutes = -5
    })
    const empty = text((r) => {
      ;(r.entries as { reason: string }[])[0].reason = ''
    })

    expect([readRecord(minus), readRecord(empty)]).toEqual([
      { ok: false, problem: { kind: 'wrong-shape', where: 'entries[0].breakMinutes' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'entries[0].reason' } },
    ])
  })

  it('names a flex day not written YYYY-MM-DD', () => {
    const broken = text((r) => {
      ;(r.profiles as { flexDays: string[] }[])[0].flexDays = ['11.12.2026']
    })
    expect(readRecord(broken)).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'profiles[0].flexDays[0]' },
    })
  })

  it('names an archived mark that is not true, a trend opening of part seconds, and a reason with nothing in it', () => {
    const results = [
      text((r) => {
        ;(r.profiles as Record<string, unknown>[])[0].archived = false
      }),
      text((r) => {
        ;(r.openings as Record<string, unknown>[])[0].trendSeconds = 1.5
      }),
      text((r) => {
        ;(r.reasons as { list: string[] }).list[2] = ''
      }),
      text((r) => {
        ;(r.reasons as { written: unknown[] }).written = [{ text: 'möte', times: 0 }]
      }),
      text((r) => {
        ;(r.tax as { percent: number }).percent = 100
      }),
    ].map(readRecord)

    expect(results).toEqual([
      { ok: false, problem: { kind: 'wrong-shape', where: 'profiles[0].archived' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'openings[0].trendSeconds' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'reasons.list[2]' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'reasons.written[0].times' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'tax.percent' } },
    ])
  })

  it('names a way of making an entry the app does not know', () => {
    const broken = text((r) => {
      ;(r.entries as Record<string, unknown>[])[0].made = 'guessed'
    })
    expect(readRecord(broken)).toEqual({ ok: false, problem: { kind: 'wrong-shape', where: 'entries[0].made' } })
  })
})

/** A change to a copy of the test record, as `text` takes it, written against loose fields. Used by the tables below */
type Change = (r: Fields) => void
type Fields = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

describe('a record of the wrong shape names the first part that is wrong, by its place', () => {
  const cases: [string, Change][] = [
    ['version', (r) => (r.version = 'seven')],
    ['owner', (r) => (r.owner = '')],
    ['profiles', (r) => (r.profiles = {})],
    ['profiles[0]', (r) => (r.profiles = [null])],
    ['profiles[0]', (r) => (r.profiles = [[]])],
    ['profiles[0].id', (r) => (r.profiles[0].id = '')],
    ['profiles[0].name', (r) => (r.profiles[0].name = 3)],
    ['profiles[0].hue', (r) => (r.profiles[0].hue = 360)],
    ['profiles[0].hue', (r) => (r.profiles[0].hue = -1)],
    ['profiles[0].base', (r) => (r.profiles[0].base = '')],
    ['profiles[0].strip', (r) => (r.profiles[0].strip = 360)],
    ['profiles[0].expectedMinutes', (r) => (r.profiles[0].expectedMinutes = 360)],
    ['profiles[0].expectedMinutes[0].from', (r) => (r.profiles[0].expectedMinutes[0].from = '16.11.2026')],
    ['profiles[0].expectedMinutes[0].minutes', (r) => (r.profiles[0].expectedMinutes[0].minutes = -1)],
    ['profiles[0].pay[0].from', (r) => (r.profiles[0].pay[0].from = 'now')],
    ['profiles[0].pay[0].amount', (r) => (r.profiles[0].pay[0].amount = -1)],
    ['profiles[0].pay[0].amount', (r) => (r.profiles[0].pay[0].amount = '2000')],
    ['profiles[0].flexDays', (r) => (r.profiles[0].flexDays = '2026-12-11')],
    ['openings[0].profile', (r) => (r.openings[0].profile = '')],
    ['openings[0].balanceMinutes', (r) => (r.openings[0].balanceMinutes = 1.5)],
    ['openings[0].seconds', (r) => (r.openings[0].seconds = 60)],
    ['openings[0].trendFrom', (r) => (r.openings[0].trendFrom = 'May')],
    ['fullTime', (r) => (r.fullTime = 480)],
    ['fullTime[0].from', (r) => (r.fullTime[0].from = '2026-11-16x')],
    ['fullTime[0].minutes', (r) => (r.fullTime[0].minutes = 24 * 60 + 1)],
    ['entries[0].id', (r) => (r.entries[0].id = '')],
    ['entries[0].profile', (r) => (r.entries[0].profile = '')],
    ['entries[0].start', (r) => (r.entries[0].start = '2026-11-16T07:58:00')],
    ['entries[0].start', (r) => (r.entries[0].start = 'x2026-11-16T07:58:00+02:00')],
    ['entries[0].start', (r) => (r.entries[0].start = '2026-11-16T07:58:00+02:00x')],
    ['entries[0].start', (r) => (r.entries[0].start = '2026-13-45T07:58:00+02:00')],
    ['entries[0].start', (r) => (r.entries[0].start = '+002026-11-16T07:58:00+02:00')],
    ['entries[0].stop', (r) => (r.entries[0].stop = 'soon')],
    ['reasons', (r) => (r.reasons = null)],
    ['reasons.list', (r) => (r.reasons.list = 'Glömd paus')],
    ['reasons.forgotten', (r) => (r.reasons.forgotten = 'Glömd paus')],
    ['reasons.written[0].text', (r) => (r.reasons.written = [{ text: '', times: 1 }])],
    ['tax', (r) => (r.tax = 25)],
    ['tax.after', (r) => (r.tax.after = 'no')],
    ['tax.percent', (r) => (r.tax.percent = -1)],
    ['tax.percent', (r) => (r.tax.percent = '25')],
  ]

  it.each(cases)('names %s', (where, change) => {
    expect(readRecord(text(change))).toEqual({ ok: false, problem: { kind: 'wrong-shape', where } })
  })

  it('names pay too large to be a number, as JSON can write it', () => {
    const huge = text().replace('"amount":2000', '"amount":1e999')

    expect(readRecord(huge)).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'profiles[0].pay[0].amount' },
    })
  })

  it('names a day that is written YYYY-MM-DD but is no day', () => {
    expect(readRecord(text((r: Fields) => (r.openings[0].day = '2026-13-01')))).toEqual({
      ok: false,
      problem: { kind: 'wrong-shape', where: 'openings[0].day' },
    })
  })

  it('names a day with more around it, even one a date parser would take', () => {
    const days = ['x2026-11-16', '2026-11-16x', '+002026-11-16', '2026-11-16T08:00', '2026-11-16 ']

    expect(days.map((day) => readRecord(text((r: Fields) => (r.openings[0].day = day))))).toEqual(
      days.map(() => ({ ok: false, problem: { kind: 'wrong-shape', where: 'openings[0].day' } })),
    )
  })
})

describe('a record at the edges of its shape is read as written', () => {
  const cases: [string, Change][] = [
    ['a hue of 0 and of 359, and a strip of 0', (r) => Object.assign(r.profiles[0], { hue: 359, strip: 0 })],
    [
      'pay of nothing, and pay in cents',
      (r) =>
        r.profiles[0].pay.push(
          { from: '2026-12-01', kind: 'rate', amount: 0 },
          { from: '2026-12-02', kind: 'rate', amount: 12.5 },
        ),
    ],
    ['an archived profile', (r) => (r.profiles[0].archived = true)],
    ['an opening to the second, 59', (r) => (r.openings[0].seconds = 59)],
    ['full time of a whole day', (r) => (r.fullTime[0].minutes = 24 * 60)],
    [
      'a start without seconds, and one in UTC to the millisecond',
      (r) => {
        r.entries[0].start = '2026-11-16T07:58+02:00'
        r.entries[1].start = '2026-11-17T06:01:00.250Z'
      },
    ],
    [
      'entries written by hand and edited',
      (r) => {
        r.entries[0].made = 'hand'
        r.entries[1].made = 'edited'
      },
    ],
    ['no tax, and the estimate after it', (r) => (r.tax = { after: true, percent: 0 })],
  ]

  it.each(cases)('reads %s', (_, change) => {
    const written = text(change)

    expect(readRecord(written)).toEqual({ ok: true, record: JSON.parse(written) })
  })

  it('refuses a file that is a list or nothing, as not a record', () => {
    expect([readRecord('[]'), readRecord('null')]).toEqual([
      { ok: false, problem: { kind: 'not-a-record' } },
      { ok: false, problem: { kind: 'not-a-record' } },
    ])
  })

  it('knows a record by the name every version has written in it, timefold-record', () => {
    expect(RECORD_FORMAT).toBe('timefold-record')
  })
})

describe('an old record of the wrong shape is named, not crashed on, as it is upgraded', () => {
  it('names a version 1 record with no opening, since full time starts from the first', () => {
    const none = text((r: Fields) => {
      r.version = 1
      r.openings = []
      delete r.fullTime
      beforeBreaks(r)
      beforeReasons(r)
    })

    expect(readRecord(none)).toEqual({ ok: false, problem: { kind: 'wrong-shape', where: 'openings' } })
  })

  it('starts a version 1 record’s full time from its earliest opening, whatever their order', () => {
    const result = readRecord(
      text((r: Fields) => {
        r.version = 1
        r.openings.unshift({ profile: 'p1', day: '2026-11-20', balanceMinutes: 0 })
        delete r.fullTime
        beforeBreaks(r)
        beforeReasons(r)
      }),
    )

    expect(result.ok && result.record.fullTime).toEqual([{ from: '2026-11-16', minutes: 459 }])
  })

  it('names an entry that is not one in a version 2 and a version 3 record', () => {
    const two = text((r: Fields) => {
      r.version = 2
      beforeBreaks(r)
      beforeReasons(r)
      r.entries = [5]
    })
    const three = text((r: Fields) => {
      r.version = 3
      beforeReasons(r)
      r.entries = [5]
    })

    expect([readRecord(two), readRecord(three)]).toEqual([
      { ok: false, problem: { kind: 'wrong-shape', where: 'entries[0]' } },
      { ok: false, problem: { kind: 'wrong-shape', where: 'entries[0]' } },
    ])
  })

  it('gives flex days in a version 2 record only to the profile with a balance', () => {
    const result = readRecord(
      text((r: Fields) => {
        r.version = 2
        beforeBreaks(r)
        beforeReasons(r)
        r.profiles.push({ id: 'p2', name: 'Utveckling', hue: 30, base: '#e0a070' })
      }),
    )

    expect(result.ok && result.record.profiles.map((p) => p.flexDays)).toEqual([[], undefined])
  })
})

describe('a moment is written with this machine’s offset, its sign included', () => {
  /** 16 November 2026, 08:02:15 on a clock `minutesBehindUtc` behind UTC, as getTimezoneOffset gives it */
  const on = (minutesBehindUtc: number): Date =>
    Object.assign(new Date(2026, 10, 16, 8, 2, 15), { getTimezoneOffset: () => minutesBehindUtc })

  it('writes +02:00 east of UTC, -05:30 west of it, and +00:00 on it', () => {
    expect([toTimestamp(on(-120)), toTimestamp(on(330)), toTimestamp(on(0))]).toEqual([
      '2026-11-16T08:02:15+02:00',
      '2026-11-16T08:02:15-05:30',
      '2026-11-16T08:02:15+00:00',
    ])
  })
})

describe('a fresh start makes a record of one profile with its opening', () => {
  it('holds the profile with 6 h a day and no flex days, full time of 7 h 39 min from the first day, the opening that day, no entries', () => {
    expect(freshRecord('Vaktmästare', 12 * 60 + 30, '2026-11-16')).toMatchObject({
      format: RECORD_FORMAT,
      version: RECORD_VERSION,
      profiles: [
        { id: 'p1', name: 'Vaktmästare', expectedMinutes: [{ from: '2026-11-16', minutes: 360 }], flexDays: [] },
      ],
      openings: [{ profile: 'p1', day: '2026-11-16', balanceMinutes: 750 }],
      fullTime: [{ from: '2026-11-16', minutes: 459 }],
      entries: [],
      reasons: { list: FIRST_REASONS, forgotten: [], written: [] },
      tax: { after: false, percent: 25 },
      autoPrune: true,
    })
  })

  it('passes the check on opening', () => {
    expect(readRecord(JSON.stringify(freshRecord('Vaktmästare', -90, '2026-11-16'))).ok).toBe(true)
  })
})

describe('a record that cannot be read leads to the copy, a fresh start, or an update', () => {
  it('offers the copy for a broken file when there is one, and a fresh start when there is not', () => {
    const broken = { kind: 'not-json', detail: 'Unexpected end' } as const

    expect([recoveryFor(broken, true), recoveryFor({ kind: 'wrong-shape', where: 'entries[1].start' }, false)]).toEqual(
      ['copy', 'bare'],
    )
  })

  it('asks for an update for a newer record, copy or not', () => {
    expect(recoveryFor({ kind: 'newer-version', version: 3 }, true)).toBe('newer')
  })
})

describe('a new id is random, so two machines never hand out the same one', () => {
  it('is a version 4 UUID, and a thousand are all different', () => {
    const ids = Array.from({ length: 1000 }, newId)

    ids.forEach((id) => expect(id).toMatch(UUID))
    expect(new Set(ids).size).toBe(1000)
  })
})
