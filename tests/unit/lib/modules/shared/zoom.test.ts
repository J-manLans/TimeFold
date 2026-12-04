import { describe, expect, it } from 'vitest'
import { fittingZoom, leastWindow, ZOOMS, zoomAfter, zoomKey } from '$lib/modules/shared/zoom'

// === Constants ===

/** A big screen's room for the window's inside, as at home */
const BIG = { width: 2560, height: 1380 }
/** A 1366 × 768 laptop at 125%, less the taskbar and the title bar */
const SMALL = { width: 1093, height: 600 }
/** A 1920 × 1080 laptop at 150%, less the taskbar and the title bar */
const LAPTOP = { width: 1280, height: 680 }

// === Helpers ===

/** A key pressed with Ctrl unless told otherwise. Used by the keys' cases */
function press(key: string, held: { ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean } = {}) {
  return { key, ctrlKey: true, altKey: false, metaKey: false, ...held }
}

// === Tests ===

describe('only Ctrl with plus, minus or 0 zooms', () => {
  it('reads plus, the = it shares a key with, minus and 0', () => {
    expect(['+', '=', '-', '0'].map((key) => zoomKey(press(key)))).toEqual(['in', 'in', 'out', 'reset'])
  })

  it('takes nothing without Ctrl, with Alt or the system key, or any other key', () => {
    expect([
      zoomKey(press('+', { ctrlKey: false })),
      zoomKey(press('+', { altKey: true })),
      zoomKey(press('-', { metaKey: true })),
      zoomKey(press('9')),
    ]).toEqual([null, null, null, null])
  })
})

describe('the zoom steps from 70% to 150%, never past what the screen fits', () => {
  it('steps through 70, 80, 90, 100, 110, 120, 130 and 150%', () => {
    expect(ZOOMS).toEqual([0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5])
  })

  it('steps one up, one down, and back to 100%', () => {
    expect([
      zoomAfter(1, 'in', BIG),
      zoomAfter(1.3, 'in', BIG),
      zoomAfter(1, 'out', BIG),
      zoomAfter(1.5, 'reset', BIG),
    ]).toEqual([1.1, 1.5, 0.9, 1])
  })

  it('stays at its ends', () => {
    expect([zoomAfter(1.5, 'in', BIG), zoomAfter(0.7, 'out', BIG)]).toEqual([1.5, 0.7])
  })

  it('steps up only as far as the window still fits the screen', () => {
    expect([zoomAfter(1, 'in', LAPTOP), zoomAfter(0.9, 'in', SMALL)]).toEqual([1, 0.9])
  })

  it('goes back to the 90% a small screen fits, not 100%', () => {
    expect(zoomAfter(1.2, 'reset', SMALL)).toBe(0.9)
  })
})

describe('the app starts at the zoom kept, stepped down only as far as the screen needs', () => {
  it('keeps 100% on a big screen, and on a laptop that fits it', () => {
    expect([fittingZoom(1, BIG), fittingZoom(1, LAPTOP)]).toEqual([1, 1])
  })

  it('starts a small laptop at 90%', () => {
    expect(fittingZoom(1, SMALL)).toBe(0.9)
  })

  it('keeps 150% where it fits, and steps it down where it does not', () => {
    expect([fittingZoom(1.5, BIG), fittingZoom(1.5, LAPTOP)]).toEqual([1.5, 1])
  })

  it('never goes under 70%, even on a screen too small for it', () => {
    expect(fittingZoom(1, { width: 300, height: 300 })).toBe(0.7)
  })
})

describe("the window's least size follows the zoom", () => {
  it('is 440 × 660 at 100%, and 660 × 990 at 150%', () => {
    expect([leastWindow(1), leastWindow(1.5)]).toEqual([
      { width: 440, height: 660 },
      { width: 660, height: 990 },
    ])
  })

  it('rounds up to whole pixels, so the zoomed layout always has its room', () => {
    expect(leastWindow(1.1)).toEqual({ width: 484, height: 726 })
  })
})
