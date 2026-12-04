import { describe, expect, it } from 'vitest'
import { arrowDay, calendarMonth, dayLocked, isWeekend, localDay, monthAfter } from './calendar'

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

describe('a Saturday and a Sunday are the weekend', () => {
  it('finds 21 and 22 November 2026, and not the Monday after', () => {
    expect(['2026-11-21', '2026-11-22', '2026-11-23'].map(isWeekend)).toEqual([true, true, false])
  })
})

describe("today is the machine's own date", () => {
  it('names the local day on both sides of midnight', () => {
    expect([
      localDay(new Date(2026, 10, 16, 23, 59).getTime()),
      localDay(new Date(2026, 10, 17, 0, 1).getTime()),
    ]).toEqual(['2026-11-16', '2026-11-17'])
  })
})
