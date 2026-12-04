import { describe, expect, it } from 'vitest'
import { dayBefore, earlierValues, firstOfNextMonth, inForce, valuesOn, withEntry, withoutEntry } from './dated'

// === Constants ===

/** 38 h, 38 h 15 min and 40 h a week, kept as a fifth of it each weekday */
const VALUES = [
  { from: '2026-01-01', minutes: 456 },
  { from: '2026-06-01', minutes: 459 },
  { from: '2026-12-01', minutes: 480 },
]

// === Tests ===

describe('a day is counted with the value in force on it', () => {
  it('takes the latest from on or before the day, and none before the first', () => {
    expect([
      inForce(VALUES, '2026-05-31')?.minutes,
      inForce(VALUES, '2026-06-01')?.minutes,
      inForce(VALUES, '2027-03-01')?.minutes,
      inForce(VALUES, '2025-12-31'),
    ]).toEqual([456, 459, 480, undefined])
  })
})

describe('a save puts a value in from its day, replacing one from the same day', () => {
  it('keeps the values in order of their days', () => {
    expect(withEntry(VALUES.slice(0, 2), '2026-03-01', { minutes: 400 }).map((v) => v.from)).toEqual([
      '2026-01-01',
      '2026-03-01',
      '2026-06-01',
    ])
  })

  it('replaces the value from the same day', () => {
    expect(withEntry(VALUES, '2026-12-01', { minutes: 470 }).at(-1)).toEqual({ from: '2026-12-01', minutes: 470 })
  })

  it('takes a value back by its day', () => {
    expect(withoutEntry(VALUES, '2026-12-01')).toEqual(VALUES.slice(0, 2))
  })
})

describe('"Tidigare värden" lists every value but the latest saved, newest first, with the days each held', () => {
  it('gives 38 h from 1 January until 30 November, under 40 h from 1 December', () => {
    const values = [
      { from: '2026-12-01', minutes: 480 },
      { from: '2026-01-01', minutes: 456 },
    ]

    expect(earlierValues(values)).toEqual([
      { value: { from: '2026-01-01', minutes: 456 }, from: '2026-01-01', until: '2026-11-30' },
    ])
  })
})

describe('a setting shows what is in force today, a value saved for later as coming, the rest as earlier', () => {
  it('on 26 November: 459 in force, 480 coming from 1 December, 456 earlier until 31 May', () => {
    expect(valuesOn(VALUES, '2026-11-26')).toEqual({
      now: { from: '2026-06-01', minutes: 459 },
      coming: { from: '2026-12-01', minutes: 480 },
      earlier: [{ value: { from: '2026-01-01', minutes: 456 }, from: '2026-01-01', until: '2026-05-31' }],
    })
  })

  it('on 1 December: 480 in force by itself, nothing coming, both before it earlier', () => {
    const on = valuesOn(VALUES, '2026-12-01')

    expect(on.now).toEqual({ from: '2026-12-01', minutes: 480 })
    expect(on.coming).toBeUndefined()
    expect(on.earlier.map((e) => e.from)).toEqual(['2026-06-01', '2026-01-01'])
  })
})

describe('a new value opens on the first of next month', () => {
  it.each([
    ['2026-11-26', '2026-12-01'],
    ['2026-12-01', '2027-01-01'],
  ])('from %s gives %s', (today, first) => {
    expect(firstOfNextMonth(today)).toBe(first)
  })
})

describe('the day before crosses months and years', () => {
  it.each([
    ['2026-12-01', '2026-11-30'],
    ['2027-01-01', '2026-12-31'],
    ['2028-03-01', '2028-02-29'],
  ])('%s gives %s', (day, before) => {
    expect(dayBefore(day)).toBe(before)
  })
})
