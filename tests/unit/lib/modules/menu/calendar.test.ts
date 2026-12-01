import { describe, expect, it } from 'vitest'
import { prune } from '$lib/modules/controls/prune'
import { arrowDay, calendarMonth, dayLocked, firstDay, monthAfter, reportMonths } from '$lib/modules/menu/calendar'
import { freshRecord } from '$lib/modules/shared/record'
import { at, entry, RECORD } from '$tests/helpers/records'

// === Tests ===

describe('the calendar shows a month, its weeks starting on Monday', () => {
  it('starts November 2026, whose 1st is a Sunday, after six empty days, and holds its 30 days', () => {
    const month = calendarMonth('2026-11-01')

    expect([month.lead, month.days.length, month.days[0], month.days[29]]).toEqual([6, 30, '2026-11-01', '2026-11-30'])
  })

  it('steps to the months either side, across a year', () => {
    expect([monthAfter('2026-12-01', 1), monthAfter('2026-01-01', -1)]).toEqual(['2027-01-01', '2025-12-01'])
  })
})

describe("the record's first day is where the janitor's expected hours begin", () => {
  it("takes the first day from the janitor's earliest expected hours", () => {
    expect(firstDay(RECORD)).toBe('2026-11-16')
  })
})

describe('in every calendar a day gone by is behind the padlock, and one before the first day is locked', () => {
  it.each([
    ['24 November, worked or not', '2026-11-24', false, true],
    ['24 November', '2026-11-24', true, false],
    ['today', '2026-12-01', false, false],
    ['the first day', '2026-01-01', true, false],
    ['the day before the first', '2025-12-31', true, true],
  ])('on 1 December, %s (%s) with the padlock open %s is locked: %s', (_name, day, unlocked, locked) => {
    expect(dayLocked(day, { first: '2026-01-01', today: '2026-12-01', unlocked })).toBe(locked)
  })
})

describe('a report can be made for the months the record still holds, up to this one', () => {
  it('opens on the last whole month: November on 1 December, from January', () => {
    expect(reportMonths(freshRecord('Vaktmästare', 0, '2026-01-01'), '2026-12-01')).toEqual({
      first: '2026-01-01',
      last: '2026-12-01',
      home: '2026-11-01',
    })
  })

  it('opens on this month when the record began in it', () => {
    const only = { first: '2026-12-01', last: '2026-12-01', home: '2026-12-01' }

    expect(reportMonths(freshRecord('Vaktmästare', 0, '2026-12-01'), '2026-12-15')).toEqual(only)
  })

  it('starts after the months a prune has taken', () => {
    const used = [
      entry(at('2026-01-05', '08:00'), at('2026-01-05', '14:00')),
      entry(at('2029-02-01', '08:00'), at('2029-02-01', '14:00')),
    ]
    const pruned = prune({ ...freshRecord('Vaktmästare', 0, '2026-01-01'), entries: used }, '2029-02-02')

    expect(reportMonths(pruned, '2029-02-02').first).toBe('2026-02-01')
  })
})

describe('the arrow keys move between days that can be clicked, into other months too', () => {
  const free = (): boolean => false

  it('moves a day left and right, and a week up and down, across months', () => {
    const moves = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map((key) => arrowDay('2026-11-30', key, free))

    expect(moves).toEqual(['2026-11-29', '2026-12-01', '2026-11-23', '2026-12-07'])
  })

  it('stays on the first day, the day before it being locked', () => {
    const locked = (day: string): boolean => day < '2026-01-01'

    expect(arrowDay('2026-01-01', 'ArrowLeft', locked)).toBeNull()
  })

  it('gives nothing for another key', () => {
    expect(arrowDay('2026-11-30', 'a', free)).toBeNull()
  })
})
