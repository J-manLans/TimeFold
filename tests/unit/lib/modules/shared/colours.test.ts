import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  baseColour,
  colourRoles,
  dimmed,
  faded,
  FIRST_HUE,
  hueOfStrip,
  inkOn,
  neonColour,
  onPaper,
  paperRoles,
  stripOfHue,
} from '$lib/modules/shared/colours'

// === Constants ===

// The dashboard's panel in each theme (design-tokens.css, --dashboard-background)
const DARK_PANEL = '#0d1014'
const LIGHT_PANEL = '#2c3e5c'

// === Tests ===

describe('the balance profile starts on a cyan that nobody picked', () => {
  it('has hue 195°, base #7ed6d5 and neon #fc0055', () => {
    expect(FIRST_HUE).toBe(195)
    expect(baseColour(FIRST_HUE)).toBe('#7ed6d5')
    expect(neonColour(FIRST_HUE)).toBe('#fc0055')
  })

  it('gives a new profile at 105° or 285° its muted base and opposite neon', () => {
    expect([baseColour(105), neonColour(105)]).toEqual(['#d4ce78', '#6400fd'])
    expect([baseColour(285), neonColour(285)]).toEqual(['#7368d4', '#fdee00'])
  })
})

describe('the neon is the hue opposite the strip’s colour, at its most vivid', () => {
  it('gives the decision’s colours for the strip at red, yellow, green, cyan, blue and magenta', () => {
    const neons = [0, 60, 120, 180, 240, 300].map((strip) => neonColour(hueOfStrip(strip)))

    expect(neons).toEqual(['#00e4fd', '#740aff', '#e400fe', '#fc0056', '#ffbf00', '#00fe6c'])
  })
})

describe('the dimmed colour is the base mixed 70% toward the panel', () => {
  it('dims the cyan base on the dark and on the light panel, as the prototype does', () => {
    expect(dimmed('#7ed6d5', DARK_PANEL)).toBe('#2c4346')
    expect(dimmed('#7ed6d5', LIGHT_PANEL)).toBe('#43697f')
  })

  it('sits 0.15 past the panel instead when mixing would leave it too close to the base', () => {
    expect(dimmed('#1e2630', DARK_PANEL)).toBe('#12161c')
  })
})

describe('a faded colour keeps its hue, with 45% of its chroma gone and its lightness a fifth toward the panel', () => {
  it('fades the violet base on the dark and on the light panel, as the prototype does', () => {
    expect(faded('#7368d4', DARK_PANEL)).toBe('#5e5b93')
    expect(faded('#7368d4', LIGHT_PANEL)).toBe('#68669f')
  })
})

describe('a profile’s colours by role', () => {
  it('gives the base, the dimmed and the neon from the profile and the panel', () => {
    const profile = { id: 'p1', name: 'Vaktmästare', hue: 195, base: '#7ed6d5' }

    expect(colourRoles(profile, DARK_PANEL)).toEqual({ base: '#7ed6d5', dimmed: '#2c4346', neon: '#fc0055' })
  })
})

describe('the pill writes black on a neon where it reads, white otherwise', () => {
  it('writes white on #3d5afe, where black is 4.1:1, and black on #00e4fd', () => {
    expect([inkOn('#3d5afe'), inkOn('#00e4fd')]).toEqual(['#ffffff', '#000000'])
  })
})

describe("a new profile's thumb sits on the strip where its hue is most vivid", () => {
  it('places the cyan of 195 at 180 on the strip', () => {
    expect(stripOfHue(195)).toBeCloseTo(180, 0)
  })

  it('places any hue where the strip gives it back to within 2.5°', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 359 }), (hue) => {
        const off = Math.abs(hueOfStrip(stripOfHue(hue)) - hue)
        expect(Math.min(off, 360 - off)).toBeLessThanOrEqual(2.5)
      }),
    )
  })
})

describe('on paper a colour is darkened only until it stands out from white by 4.5:1', () => {
  /** A colour's contrast against white (WCAG) */
  function onWhite(colour: string): number {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(colour.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
    return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)
  }

  it('reaches it for the base and the neon of every hue', () => {
    const colours = Array.from({ length: 360 }, (_, hue) => [baseColour(hue), neonColour(hue)]).flat()

    expect(Math.min(...colours.map((colour) => onWhite(onPaper(colour))))).toBeGreaterThanOrEqual(4.5)
  })

  it('leaves alone one that already does', () => {
    expect(onPaper('#3d5afe')).toBe('#3d5afe')
  })

  it("gives a profile's base and neon that way, and its dimmed against white", () => {
    const roles = paperRoles({ base: baseColour(FIRST_HUE), hue: FIRST_HUE })

    expect([roles.base, roles.neon]).toEqual([onPaper('#7ed6d5'), onPaper('#fc0055')])
    expect(roles.dimmed).toBe(dimmed(roles.base, '#ffffff'))
  })
})
