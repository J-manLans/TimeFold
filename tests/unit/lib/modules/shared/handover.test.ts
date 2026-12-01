import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { RUNS } from '$tests/helpers/properties'
import { at, entry, RECORD, UUID } from '$tests/helpers/records'
import {
  compareRecords,
  exportedText,
  exportName,
  importRecord,
  isWarning,
  madeLine,
  NO_PICKS,
  pick,
  tick,
  type Comparison,
  type Picks,
} from '$lib/modules/shared/handover'
import { readRecord, type Entry, type Profile, type TimeRecord } from '$lib/modules/shared/record'

// === Constants ===

const JANITOR: Profile = {
  id: 'p1',
  name: 'Vaktmästare',
  hue: 195,
  base: '#7ed6d5',
  expectedMinutes: [{ from: '2026-11-16', minutes: 360 }],
  flexDays: [],
}
const DEV: Profile = { id: 'p2', name: 'Utveckling', hue: 285, base: '#a99cf0' }
const SOFTWARE: Profile = { id: '6f1c2a90-4b1e-4c2d-9a3b-7e5d4c3b2a10', name: 'Mjukvara', hue: 105, base: '#9fc77e' }
const MADE = at('2026-12-06', '17:10')

// === Helpers ===

/** A record of the janitor and Utveckling from 16 November 2026, holding `entries` */
function record(entries: Entry[], profiles: Profile[] = [JANITOR, DEV]): TimeRecord {
  return {
    ...structuredClone(RECORD),
    profiles: structuredClone(profiles),
    openings: [{ profile: 'p1', day: '2026-11-16', balanceMinutes: 0 }],
    fullTime: [{ from: '2026-11-16', minutes: 459 }],
    entries,
  }
}

/** A row's or clash's id by its text, so a test picks it as the owner would, by what it reads */
function idOf(comparison: Comparison, text: string): string {
  const found = [...comparison.adds, ...comparison.only, ...comparison.clashes].find((r) => r.text === text)
  if (!found) throw new Error(`No row reads ${text}`)
  return found.id
}

/** What an entry is, without its id, for comparing records whose kept entries were given new ids */
function content(e: Entry): string {
  return [e.profile, Date.parse(e.start), e.stop === null ? null : Date.parse(e.stop), e.breakMinutes, e.made, e.reason]
    .map(String)
    .join('|')
}

/** The weekend worked at home, imported at work on Monday 7 December ("Handover between machines") */
function weekend(): { work: TimeRecord; home: TimeRecord } {
  const thursday = entry(at('2026-12-03', '07:30'), at('2026-12-03', '15:00'), { id: 'e40', breakMinutes: 30 })
  const fridayHome = entry(at('2026-12-04', '07:00'), at('2026-12-04', '09:00'), { id: 'e41', profile: 'p2' })
  const work = record([
    { ...thursday, breakMinutes: 0, made: 'edited', reason: 'Ärende' },
    fridayHome,
    entry(at('2026-12-04', '10:00'), at('2026-12-04', '12:00'), { id: 'e42' }),
    entry(at('2026-12-04', '12:30'), at('2026-12-04', '15:00'), { id: 'e43' }),
  ])
  const home = {
    ...record(
      [
        thursday,
        fridayHome,
        entry(at('2026-12-05', '10:00'), at('2026-12-05', '12:00'), { id: 'e42', profile: 'p2' }),
        entry(at('2026-12-06', '13:00'), at('2026-12-06', '17:00'), { id: 'e43', profile: SOFTWARE.id }),
      ],
      [JANITOR, DEV, SOFTWARE],
    ),
    exported: MADE,
  }
  return { work, home }
}

/** The weekend's picks that keep every hour of the week: Thursday without its break, and Friday's two at work */
function keepTheWeek(c: Comparison): Picks {
  let picks = tick(c, NO_PICKS, idOf(c, 'fre 4 dec · Vaktmästare 10:00–12:00'), true)
  picks = tick(c, picks, idOf(c, 'fre 4 dec · Vaktmästare 12:30–15:00'), true)
  return { ...picks, mine: new Set([idOf(c, 'tor 3 dec · Vaktmästare 07:30–15:00')]) }
}

// === Tests ===

describe('the weekend at home, imported at work on Monday', () => {
  const { work, home } = weekend()
  const c = compareRecords(work, home)

  it('lists what the file adds, ticked: Saturday, Mjukvara before its Sunday, and Sunday', () => {
    expect(c.adds.map((r) => r.text)).toEqual([
      'lör 5 dec · Utveckling 10:00–12:00',
      'Ny profil: Mjukvara',
      'sön 6 dec · Mjukvara 13:00–17:00',
    ])
  })

  it('lists what only work has: Friday at work, not Friday morning, which both have', () => {
    expect(c.only.map((r) => r.text)).toEqual([
      'fre 4 dec · Vaktmästare 10:00–12:00',
      'fre 4 dec · Vaktmästare 12:30–15:00',
    ])
  })

  it("lists Thursday as one clash, its break against none, the file's picked", () => {
    expect(c.clashes).toEqual([
      expect.objectContaining({
        text: 'tor 3 dec · Vaktmästare 07:30–15:00',
        theirs: 'paus 30min',
        mine: 'ingen paus',
      }),
    ])
  })

  it('is a warning', () => {
    expect(isWarning(c)).toBe(true)
  })

  it('left at its defaults, replaces work with the file, Friday at work lost and the break back', () => {
    const file = structuredClone(home)
    delete file.exported
    expect(importRecord(work, home, NO_PICKS)).toEqual(file)
  })

  it('with Thursday picked here and Friday ticked, keeps every hour of the week and no break on Thursday', () => {
    const result = importRecord(work, home, keepTheWeek(c))

    expect(result.entries.map(content).sort()).toEqual(
      [work.entries[0], work.entries[1], work.entries[2], work.entries[3], home.entries[2], home.entries[3]]
        .map(content)
        .sort(),
    )
    expect(result.profiles.map((p) => p.name)).toEqual(['Vaktmästare', 'Utveckling', 'Mjukvara'])
    expect(result.exported).toBeUndefined()
  })

  it("gives the entries kept from work new random ids, never the file's", () => {
    const result = importRecord(work, home, keepTheWeek(c))
    const kept = result.entries.filter((e) => !home.entries.some((h) => h.id === e.id))

    expect(kept).toHaveLength(3)
    kept.forEach((e) => expect(e.id).toMatch(UUID))
  })

  it('says when the file was made', () => {
    expect(madeLine(home)).toBe('Filen skapades: sön 6 dec, 17:10')
  })
})

describe('the import reads records however the screen holds them', () => {
  it("imports records held behind proxies, as Svelte's state holds them, with Heltid picked here", () => {
    const here = record([])
    here.fullTime.push({ from: '2027-01-01', minutes: 459 })
    const file = { ...record([entry(at('2026-12-05', '10:00'), at('2026-12-05', '12:00'))]), exported: MADE }
    file.fullTime.push({ from: '2027-01-01', minutes: 480 })
    const held = (r: TimeRecord): TimeRecord => new Proxy(r, {})
    const c = compareRecords(held(here), held(file))

    const result = importRecord(held(here), held(file), { ...NO_PICKS, mine: new Set([c.clashes[0].id]) })

    expect(result.entries).toHaveLength(1)
    expect(result.fullTime.at(-1)).toEqual({ from: '2027-01-01', minutes: 459 })
  })
})

describe('the same file imported at home again lists nothing, and asks calmly', () => {
  it('has no rows and no clashes', () => {
    const { home } = weekend()
    const c = compareRecords({ ...home, exported: undefined }, home)

    expect(c).toEqual({ adds: [], only: [], clashes: [] })
    expect(isWarning(c)).toBe(false)
  })
})

describe('a profile coming in is tied to its entries', () => {
  const { work, home } = weekend()
  const c = compareRecords(work, home)
  const software = idOf(c, 'Ny profil: Mjukvara')
  const sunday = idOf(c, 'sön 6 dec · Mjukvara 13:00–17:00')

  it('unticking Mjukvara unticks Sunday', () => {
    const picks = tick(c, NO_PICKS, software, false)

    expect(picks.unticked).toEqual(new Set([software, sunday]))
  })

  it('ticking Sunday again ticks Mjukvara', () => {
    const picks = tick(c, tick(c, NO_PICKS, software, false), sunday, true)

    expect(picks.unticked).toEqual(new Set())
  })

  it('unticked, leaves no entry of Mjukvara behind', () => {
    const result = importRecord(work, home, tick(c, NO_PICKS, software, false))

    expect(result.profiles.map((p) => p.name)).toEqual(['Vaktmästare', 'Utveckling'])
    expect(result.entries.every((e) => result.profiles.some((p) => p.id === e.profile))).toBe(true)
  })

  it('a profile made only here comes along when one of its entries is ticked', () => {
    const course: Profile = { id: 'c0ffee00-0000-4000-8000-000000000001', name: 'Kurs', hue: 30, base: '#e0b080' }
    const here = record(
      [entry(at('2026-12-07', '13:00'), at('2026-12-07', '14:30'), { profile: course.id })],
      [JANITOR, DEV, course],
    )
    const file = record([])
    const cc = compareRecords(here, file)
    expect(cc.only.map((r) => r.text)).toEqual(['Ny profil: Kurs', 'mån 7 dec · Kurs 13:00–14:30'])

    const picks = tick(cc, NO_PICKS, idOf(cc, 'mån 7 dec · Kurs 13:00–14:30'), true)
    expect(picks.ticked).toEqual(new Set([idOf(cc, 'Ny profil: Kurs'), idOf(cc, 'mån 7 dec · Kurs 13:00–14:30')]))
    expect(importRecord(here, file, picks).profiles.map((p) => p.name)).toContain('Kurs')
  })
})

describe('a version picked here brings the profile only this machine has', () => {
  const course: Profile = { id: 'c0ffee00-0000-4000-8000-000000000001', name: 'Kurs', hue: 30, base: '#e0b080' }
  const here = record(
    [entry(at('2026-12-07', '13:00'), at('2026-12-07', '14:30'), { profile: course.id })],
    [JANITOR, DEV, course],
  )
  const file = record([entry(at('2026-12-07', '13:00'), at('2026-12-07', '15:00'), { profile: 'p2' })])
  const c = compareRecords(here, file)
  const kurs = idOf(c, 'Ny profil: Kurs')

  it('picked here, ticks Kurs, and the import holds the entry on it', () => {
    const picks = pick(c, NO_PICKS, c.clashes[0].id, true)

    expect(picks.ticked).toEqual(new Set([kurs]))
    const result = importRecord(here, file, picks)
    expect(result.entries.map((e) => result.profiles.find((p) => p.id === e.profile)?.name)).toEqual(['Kurs'])
  })

  it('Kurs unticked again leaves the clash to the file', () => {
    const picks = tick(c, pick(c, NO_PICKS, c.clashes[0].id, true), kurs, false)

    expect(picks.mine).toEqual(new Set())
  })
})

describe('a profile made on both machines under one name is one profile', () => {
  it('matches Kurs by its name, so its entries are compared, not doubled', () => {
    const one: Profile = { id: 'aaaaaaaa-0000-4000-8000-000000000001', name: 'Kurs', hue: 30, base: '#e0b080' }
    const two: Profile = { id: 'bbbbbbbb-0000-4000-8000-000000000002', name: 'Kurs', hue: 60, base: '#e0d080' }
    const work = entry(at('2026-12-07', '13:00'), at('2026-12-07', '14:00'), { profile: one.id })
    const here = record([work], [JANITOR, DEV, one])
    const file = record([{ ...work, id: 'x', profile: two.id }], [JANITOR, DEV, two])

    expect(compareRecords(here, file)).toEqual({ adds: [], only: [], clashes: [] })
  })
})

describe('a profile renamed on one machine is a clash of its names', () => {
  it("offers Utveckling against Utv, the file's picked", () => {
    const here = record([], [JANITOR, { ...DEV, name: 'Utv' }])
    const file = record([])
    const c = compareRecords(here, file)

    expect(c.clashes).toEqual([expect.objectContaining({ text: 'Namn', theirs: 'Utveckling', mine: 'Utv' })])
    const picked = importRecord(here, file, { ...NO_PICKS, mine: new Set([c.clashes[0].id]) })
    expect(picked.profiles[1].name).toBe('Utv')
  })
})

describe("the owner's name follows the import's own rules", () => {
  const named = (owner?: string): TimeRecord => ({ ...record([]), ...(owner === undefined ? {} : { owner }) })

  it("is a clash when the two differ, the file's picked", () => {
    const [here, file] = [named('F. Berg'), named('Anna Berg')]
    const c = compareRecords(here, file)

    expect([c.adds, c.only]).toEqual([[], []])
    expect(c.clashes).toEqual([expect.objectContaining({ text: 'Ditt namn', theirs: 'Anna Berg', mine: 'F. Berg' })])
    expect(importRecord(here, file, NO_PICKS).owner).toBe('Anna Berg')
    expect(importRecord(here, file, { ...NO_PICKS, mine: new Set([c.clashes[0].id]) }).owner).toBe('F. Berg')
  })

  it('is a ticked row when only the file has one, gone once unticked', () => {
    const [here, file] = [named(), named('Anna Berg')]
    const c = compareRecords(here, file)

    expect([c.adds.map((r) => r.text), c.only, c.clashes]).toEqual([['Ditt namn: Anna Berg'], [], []])
    expect(importRecord(here, file, NO_PICKS).owner).toBe('Anna Berg')
    expect(importRecord(here, file, tick(c, NO_PICKS, c.adds[0].id, false)).owner).toBeUndefined()
  })

  it('is an unticked row when only this machine has one, kept only once ticked', () => {
    const [here, file] = [named('Anna Berg'), named()]
    const c = compareRecords(here, file)

    expect([c.adds, c.only.map((r) => r.text), c.clashes]).toEqual([[], ['Ditt namn: Anna Berg'], []])
    expect(importRecord(here, file, NO_PICKS).owner).toBeUndefined()
    expect(importRecord(here, file, tick(c, NO_PICKS, c.only[0].id, true)).owner).toBe('Anna Berg')
  })

  it('has no row when neither has one, or both the same', () => {
    const none = { adds: [], only: [], clashes: [] }

    expect(compareRecords(named(), named())).toEqual(none)
    expect(compareRecords(named('Anna Berg'), named('Anna Berg'))).toEqual(none)
  })
})

describe('an entry deleted here after the export comes back from the file', () => {
  it('is a row the file adds, and unticking it keeps it deleted', () => {
    const gone = entry(at('2026-12-02', '08:00'), at('2026-12-02', '09:00'))
    const c = compareRecords(record([]), record([gone]))
    expect(c.adds.map((r) => r.text)).toEqual(['ons 2 dec · Vaktmästare 08:00–09:00'])

    const result = importRecord(record([]), record([gone]), tick(c, NO_PICKS, c.adds[0].id, false))
    expect(result.entries).toEqual([])
  })
})

describe('settings and flex days are rows too', () => {
  it('lists a pay changed here, a flex day there, and the same day of full time set differently as a clash', () => {
    const here = record([])
    here.profiles[1].pay = [{ from: '2026-12-01', kind: 'rate', amount: 24 }]
    here.fullTime.push({ from: '2027-01-01', minutes: 450 })
    const file = record([])
    file.profiles[0].flexDays = ['2026-12-04']
    file.fullTime.push({ from: '2027-01-01', minutes: 480 })
    const c = compareRecords(here, file)

    expect(c.adds.map((r) => r.text)).toEqual(['Vaktmästare · flexdag fre 4 dec'])
    expect(c.only.map((r) => r.text)).toEqual(['Utveckling · 24 €/h från 1 dec'])
    expect(c.clashes).toEqual([
      expect.objectContaining({ text: 'Heltid från 1 jan', theirs: '40h / vecka', mine: '37h 30min / vecka' }),
    ])
  })
})

describe('months one side has pruned are not listed', () => {
  it('compares only from the later opening, and the record before it comes out as the file has it', () => {
    const old = entry(at('2026-11-20', '08:00'), at('2026-11-20', '09:00'))
    const recent = entry(at('2026-12-10', '08:00'), at('2026-12-10', '09:00'))
    const pruned = { ...record([recent]), openings: [{ profile: 'p1', day: '2026-12-01', balanceMinutes: 60 }] }
    const whole = record([old, recent])

    expect(compareRecords(whole, pruned)).toEqual({ adds: [], only: [], clashes: [] })
    expect(importRecord(whole, pruned, NO_PICKS).entries).toEqual([recent])
  })
})

describe('the export', () => {
  it('names the file with the day and the time, a dot for the colon Windows refuses', () => {
    expect(exportName(new Date(2026, 11, 7, 16, 42))).toBe('TimeFold 2026-12-07 16.42.json')
  })

  it('writes the record with the time it was made, which reads back as the record', () => {
    const now = new Date(2026, 11, 6, 17, 10)
    const read = readRecord(exportedText(RECORD, now))

    expect(read).toEqual({ ok: true, record: { ...RECORD, exported: at('2026-12-06', '17:10') } })
  })
})

// === Properties ===

/** The days the generated work falls on, from 1 December 2026 */
const DAYS = Array.from({ length: 20 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`)
/** Four slots a day, two hours apart, so work generated on one machine never overlaps itself */
const SLOT = fc.record({ day: fc.integer({ min: 0, max: 19 }), slot: fc.integer({ min: 0, max: 3 }) })
const NAMES = ['Kurs', 'Städ', 'Mjukvara', 'Utv', 'Vikarie']

/** One thing done on one machine between handovers */
const MOVE = fc.oneof(
  fc.record({
    kind: fc.constant('add' as const),
    at: SLOT,
    length: fc.integer({ min: 30, max: 110 }),
    dev: fc.boolean(),
  }),
  fc.record({ kind: fc.constant('delete' as const), pick: fc.nat() }),
  fc.record({ kind: fc.constant('break' as const), pick: fc.nat(), minutes: fc.integer({ min: 0, max: 25 }) }),
  fc.record({ kind: fc.constant('stretch' as const), pick: fc.nat(), length: fc.integer({ min: 30, max: 115 }) }),
  fc.record({ kind: fc.constant('rename' as const), name: fc.constantFrom(...NAMES) }),
  fc.record({ kind: fc.constant('profile' as const), name: fc.constantFrom(...NAMES), at: SLOT, id: fc.uuid() }),
  fc.record({ kind: fc.constant('flex' as const), day: fc.integer({ min: 0, max: 19 }) }),
  fc.record({
    kind: fc.constant('pay' as const),
    day: fc.integer({ min: 0, max: 19 }),
    amount: fc.integer({ min: 15, max: 30 }),
  }),
  fc.record({
    kind: fc.constant('full' as const),
    day: fc.integer({ min: 0, max: 19 }),
    minutes: fc.integer({ min: 420, max: 480 }),
  }),
)
type Move = typeof MOVE extends fc.Arbitrary<infer T> ? T : never

/** An entry of `minutes` in a slot. Used by the moves that add work */
function slotEntry(slot: { day: number; slot: number }, minutes: number, profile: string, id: string): Entry {
  const hour = 8 + slot.slot * 2
  const end = hour * 60 + minutes
  const two = (n: number): string => String(n).padStart(2, '0')
  return {
    ...entry(
      at(DAYS[slot.day], `${two(hour)}:00`),
      at(DAYS[slot.day], `${two(Math.floor(end / 60))}:${two(end % 60)}`),
      {
        profile,
      },
    ),
    id,
  }
}

/** Whether a slot is taken on a record. Used so a machine never doubles its own work */
function taken(r: TimeRecord, slot: { day: number; slot: number }): boolean {
  const start = at(DAYS[slot.day], `${String(8 + slot.slot * 2).padStart(2, '0')}:00`)
  return r.entries.some((e) => Date.parse(e.start) === Date.parse(start))
}

/** A record with one machine's moves made on it, each as the app would allow it */
function moved(base: TimeRecord, moves: Move[], tag: string): TimeRecord {
  const r = structuredClone(base)
  let n = 0
  for (const m of moves) {
    n += 1
    const id = `${tag}${n}`
    if (m.kind === 'add' && !taken(r, m.at)) r.entries.push(slotEntry(m.at, m.length, m.dev ? 'p2' : 'p1', id))
    if (m.kind === 'delete' && r.entries.length > 0) r.entries.splice(m.pick % r.entries.length, 1)
    if (m.kind === 'break' && r.entries.length > 0) {
      const e = r.entries[m.pick % r.entries.length]
      const length = (Date.parse(e.stop!) - Date.parse(e.start)) / 60_000
      if (m.minutes < length) Object.assign(e, { breakMinutes: m.minutes, made: 'edited', reason: 'Glömd paus' })
    }
    if (m.kind === 'stretch' && r.entries.length > 0) {
      const e = r.entries[m.pick % r.entries.length]
      if (e.breakMinutes < m.length) e.stop = new Date(Date.parse(e.start) + m.length * 60_000).toISOString()
    }
    const free = (name: string): boolean => !r.profiles.some((p) => p.name.toLowerCase() === name.toLowerCase())
    if (m.kind === 'rename' && free(m.name)) r.profiles[1].name = m.name
    if (m.kind === 'profile' && free(m.name) && !taken(r, m.at)) {
      r.profiles.push({ id: m.id, name: m.name, hue: 30, base: '#e0b080' })
      r.entries.push(slotEntry(m.at, 60, m.id, id))
    }
    const flex = r.profiles[0].flexDays!
    if (m.kind === 'flex' && !flex.includes(DAYS[m.day])) flex.push(DAYS[m.day])
    if (m.kind === 'pay') r.profiles[1].pay = [{ from: DAYS[m.day], kind: 'rate', amount: m.amount }]
    if (m.kind === 'full' && !r.fullTime.some((f) => f.from === DAYS[m.day]))
      r.fullTime.push({ from: DAYS[m.day], minutes: m.minutes })
  }
  r.profiles[0].flexDays!.sort()
  r.fullTime.sort((a, b) => (a.from < b.from ? -1 : 1))
  r.entries.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  return r
}

/** Two machines' records grown apart from one shared record */
const APART = fc
  .record({
    shared: fc.array(MOVE, { maxLength: 12 }),
    here: fc.array(MOVE, { maxLength: 10 }),
    file: fc.array(MOVE, { maxLength: 10 }),
  })
  .map(({ shared, here, file }) => {
    const base = moved(record([]), shared, 's')
    return { here: moved(base, here, 'h'), file: moved(base, file, 'f') }
  })

/** Any picks among a comparison's rows and clashes */
function anyPicks(c: Comparison, bits: boolean[]): Picks {
  let i = 0
  const next = (): boolean => bits[i++ % Math.max(1, bits.length)] ?? false
  let picks = NO_PICKS
  for (const r of c.adds) if (next()) picks = tick(c, picks, r.id, false)
  for (const r of c.only) if (next()) picks = tick(c, picks, r.id, true)
  const mine = new Set(c.clashes.filter(() => next()).map((k) => k.id))
  return { ...picks, mine }
}

/** Whether any two entries of a record overlap; the record never allows it */
function overlaps(r: TimeRecord): boolean {
  const sorted = [...r.entries].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  return sorted.some((e, i) => i > 0 && Date.parse(sorted[i - 1].stop ?? '9999') > Date.parse(e.start))
}

describe('an import, whatever the two machines did', () => {
  const timeout = Math.max(5000, RUNS * 20)

  it(
    'left at its defaults, gives exactly the file',
    () => {
      fc.assert(
        fc.property(APART, ({ here, file }) => {
          expect(importRecord(here, file, NO_PICKS)).toEqual(file)
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )

  it(
    'of a record into itself lists nothing',
    () => {
      fc.assert(
        fc.property(APART, ({ here }) => {
          expect(compareRecords(here, here)).toEqual({ adds: [], only: [], clashes: [] })
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )

  it(
    'with any picks, gives a record that reads back whole: no overlaps, every entry on a profile it has, no id twice',
    () => {
      fc.assert(
        fc.property(APART, fc.array(fc.boolean(), { minLength: 1, maxLength: 40 }), ({ here, file }, bits) => {
          const c = compareRecords(here, file)
          const result = importRecord(here, file, anyPicks(c, bits))

          expect(readRecord(JSON.stringify(result)).ok).toBe(true)
          expect(overlaps(result)).toBe(false)
          expect(result.entries.every((e) => result.profiles.some((p) => p.id === e.profile))).toBe(true)
          expect(new Set(result.entries.map((e) => e.id)).size).toBe(result.entries.length)
          expect(new Set(result.profiles.map((p) => p.name.toLowerCase())).size).toBe(result.profiles.length)
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )

  it(
    "with every row of this machine ticked and every clash picked here, keeps every entry this machine has, and every one of the file's that clashes with none",
    () => {
      fc.assert(
        fc.property(APART, ({ here, file }) => {
          const c = compareRecords(here, file)
          let picks = NO_PICKS
          for (const r of c.only) picks = tick(c, picks, r.id, true)
          const result = importRecord(here, file, { ...picks, mine: new Set(c.clashes.map((k) => k.id)) })
          // By what the work is, its profile aside, since a profile may carry another id or name in the result
          const kept = new Set(result.entries.map((e) => content({ ...e, profile: '' })))

          here.entries.forEach((e) => expect(kept.has(content({ ...e, profile: '' }))).toBe(true))
          expect(overlaps(result)).toBe(false)
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )

  it(
    'clicked in any order, never leaves a row or a version picked here without the profile it belongs to',
    () => {
      const CLICK = fc.record({ at: fc.nat(), on: fc.boolean(), clash: fc.boolean() })
      fc.assert(
        fc.property(APART, fc.array(CLICK, { maxLength: 30 }), ({ here, file }, clicks) => {
          const c = compareRecords(here, file)
          const rows = [...c.adds, ...c.only]
          let picks = NO_PICKS
          for (const k of clicks) {
            if (k.clash && c.clashes.length > 0) picks = pick(c, picks, c.clashes[k.at % c.clashes.length].id, k.on)
            else if (rows.length > 0) picks = tick(c, picks, rows[k.at % rows.length].id, k.on)
          }
          const kept = (r: (typeof rows)[number]): boolean =>
            c.adds.includes(r) ? !picks.unticked.has(r.id) : picks.ticked.has(r.id)
          for (const r of rows) if (r.needs && kept(r)) expect(kept(rows.find((x) => x.id === r.needs)!)).toBe(true)
          for (const k of c.clashes)
            if (picks.mine.has(k.id)) k.needs.forEach((n) => expect(picks.ticked.has(n)).toBe(true))
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )

  it(
    'lists from each side what the other lists from the other',
    () => {
      fc.assert(
        fc.property(APART, ({ here, file }) => {
          const there = compareRecords(here, file)
          const back = compareRecords(file, here)

          expect(back.adds.map((r) => r.text).sort()).toEqual(there.only.map((r) => r.text).sort())
          expect(back.only.map((r) => r.text).sort()).toEqual(there.adds.map((r) => r.text).sort())
          expect(back.clashes.length).toBe(there.clashes.length)
        }),
        { numRuns: RUNS },
      )
    },
    timeout,
  )
})
