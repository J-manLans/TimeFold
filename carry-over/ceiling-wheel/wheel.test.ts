import { describe, expect, it } from 'vitest'
import { balanceText, hoursText, litRuns, shownSeconds } from './wheel'

// === Constants ===

const HOUR = 3600

// === Tests ===

describe('the ring lights the pieces of the one it lights, in the order worked', () => {
  it("lights Dev's 2 h and fades Org's 1 h after it", () => {
    const pieces = [
      { profile: 'dev', seconds: 2 * HOUR },
      { profile: 'org', seconds: HOUR },
    ]

    expect(litRuns(pieces, 3 * HOUR, 'dev')).toEqual([
      { from: 0, to: 2 * HOUR, lit: true },
      { from: 2 * HOUR, to: 3 * HOUR, lit: false },
    ])
  })

  it('joins neighbours of the same kind, and stops at the top drawn', () => {
    const pieces = [
      { profile: 'dev', seconds: HOUR },
      { profile: 'dev', seconds: HOUR },
      { profile: 'org', seconds: 5 * HOUR },
    ]

    expect(litRuns(pieces, 3 * HOUR, 'dev')).toEqual([
      { from: 0, to: 2 * HOUR, lit: true },
      { from: 2 * HOUR, to: 3 * HOUR, lit: false },
    ])
  })
})

describe('the figures read in hours and minutes, by the minutes shown', () => {
  it('reads the hours with no sign and never below 0', () => {
    expect([hoursText(42 * HOUR), hoursText(-HOUR)]).toEqual(['42:00', '0:00'])
  })

  it('reads the trend signed', () => {
    expect([balanceText(-3 * HOUR), balanceText(5 * HOUR), balanceText(20)]).toEqual(['−3:00', '+5:00', '0:00'])
  })

  it('draws 34:39:20 as 34:39, so the wheel passes its ceiling when its number does', () => {
    expect(shownSeconds(34 * HOUR + 39 * 60 + 20)).toBe(34 * HOUR + 39 * 60)
  })
})
