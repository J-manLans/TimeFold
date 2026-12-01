import { describe, expect, it } from 'vitest'
import { dateShort, dayInWords, dayLabel, dayShort, monthInWords, monthShort } from '$lib/modules/shared/dates'

// === Tests ===

describe('a day reads in Swedish words, long, short or as a label', () => {
  it('reads 2026-11-16 as måndag 16 november, mån 16 and MÅN 16 NOV', () => {
    expect([dayInWords('2026-11-16'), dayShort('2026-11-16'), dayLabel('2026-11-16')]).toEqual([
      'måndag 16 november',
      'mån 16',
      'mån 16 nov',
    ])
  })

  it('reads 2027-01-01 as 1 jan 2027', () => {
    expect(dateShort('2027-01-01')).toBe('1 jan 2027')
  })

  it('reads a Sunday at the turn of the year', () => {
    expect(dayInWords('2027-01-03')).toBe('söndag 3 januari')
  })
})

describe('a month reads in Swedish words, with its year or cut short', () => {
  it('reads 2026-11-16 as november 2026 and nov', () => {
    expect([monthInWords('2026-11-16'), monthShort('2026-11-16')]).toEqual(['november 2026', 'nov'])
  })
})
