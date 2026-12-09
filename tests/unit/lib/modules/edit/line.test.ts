import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { applyMove, DAY_OF_SPANS, MOVE, RUNS } from '$tests/helpers/lines'
import { at } from '$tests/helpers/records'
import {
  atLimit,
  blockedProfile,
  breakShares,
  breakTotal,
  clickMiddle,
  dragTo,
  fittedView,
  grab,
  isChanged,
  keptMinutes as keptMinutesOf,
  leaving,
  letGo,
  meetingPoints,
  originalDocked,
  openGap,
  openLine,
  pickProfile,
  place,
  pulledGrip,
  resultParts,
  segments,
  setBreak,
  stepHandle,
  walls,
  type Grip,
  type LineState,
  type Span,
} from '$lib/modules/edit/line'

// === Constants ===

const THURSDAY = '2026-11-19'
const FRIDAY = '2026-11-20'
const HOUR = 3_600_000

// === Helpers ===

/** A moment on Thursday, or on a given day. Used by every test */
function t(time: string, day = THURSDAY): number {
  return Date.parse(at(day, time))
}

/** A stopped entry as the line sees it, of the janitor unless another profile is given. Used by every test */
function span(from: string, to: string, { profile = 'p1', breakMinutes = 0, id = `${from}-${to}` } = {}): Span {
  return { id, profile, start: t(from), stop: t(to), breakMinutes }
}

/** A running entry as the line sees it, stopping at now, of the janitor unless another profile is given */
function live(from: string, now: string, profile = 'p1'): Span {
  return { id: 'live', profile, start: t(from), stop: t(now), breakMinutes: 0, running: true }
}

/** One drag: grabbed on its handle, moved through each time, and let go. Used by the view's tests */
function turn(state: LineState, grip: Grip, ...to: number[]): LineState {
  const held = grab(state, grip)
  if (!held) return state
  let moved = state
  for (const time of to) moved = dragTo(moved, held, time)
  return letGo(moved)
}

/** A handle dragged to a time and let go. Used by most tests */
function drag(state: LineState, grip: 'start' | 'end', to: number): LineState {
  return turn(state, grip, to)
}

/** Stretches as clock times, for reading. Used by the result and colour tests */
function times(stretches: { from: number; to: number }[]): string[] {
  const clock = (time: number): string =>
    new Date(time).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
  return stretches.map((s) => `${clock(s.from)}–${clock(s.to)}`)
}

/** The line's colours as "kind 10:00–10:40", in order. Used by the colour tests */
function colours(state: LineState): string[] {
  return [...segments(state)].sort((a, b) => a.from - b.from).map((g) => `${g.kind} ${times([g])[0]}`)
}

// === Tests ===

describe('a handle moves its end, snapped to 5 minutes, and stops at walls', () => {
  it("lands on the marks only, not on the entry's own odd minute: 18:00–19:47, its end dragged from 19:45 on, lands on 19:45, 19:45, 19:50", () => {
    const line = drag(openLine(span('18:00', '19:47'), [], t('21:00')), 'end', t('19:45'))
    const held = grab(line, 'end')
    const at = (time: number): number => (held ? dragTo(line, held, time).end : 0)

    expect([at(t('19:45') + 20_000), at(t('19:46') + 40_000), at(t('19:49'))]).toEqual([
      t('19:45'),
      t('19:45'),
      t('19:50'),
    ])
  })

  it('08:00–12:00, its start dragged to 08:21, gives 08:20–12:00', () => {
    const line = drag(openLine(span('08:00', '12:00'), [], t('17:00')), 'start', t('08:21'))

    expect(times(resultParts(line))).toEqual(['08:20–12:00'])
  })

  it("follows the pointer past the view's edge: 08:00–12:00, its end dragged to 16:00 in one drag, gives 16:00", () => {
    const line = openLine(span('08:00', '12:00'), [], t('17:00'))
    const held = grab(line, 'end')
    const moved = held && dragTo(line, held, t('16:00'))

    expect(t('16:00')).toBeGreaterThan(line.view.to)
    expect(moved?.end).toBe(t('16:00'))
  })

  it('grows an entry of a few seconds in one drag: its end reaches 11:00', () => {
    const line = openLine({ ...span('10:02', '10:02'), stop: t('10:02') + 5000 }, [], t('17:00'))

    expect(turn(line, 'end', t('11:00')).end).toBe(t('11:00'))
  })

  it('grows a 10-minute entry from either handle in one drag: to 09:00 and to 11:00', () => {
    const line = openLine(span('10:02', '10:12'), [], t('17:00'))

    expect(turn(line, 'start', t('09:00')).start).toBe(t('09:00'))
    expect(turn(line, 'end', t('11:00')).end).toBe(t('11:00'))
  })

  it('grows a 5-minute entry far past its view in one drag: 10:00–10:05 to 08:00 and to 12:00', () => {
    const line = openLine(span('10:00', '10:05'), [], t('17:00'))

    expect(turn(line, 'start', t('08:00')).start).toBe(t('08:00'))
    expect(turn(line, 'end', t('12:00')).end).toBe(t('12:00'))
  })

  it('moves an entry clear by its handles in two drags: 08:00–09:00, its end to 15:00, its start to 14:00', () => {
    const moved = drag(drag(openLine(span('08:00', '09:00'), [], t('17:00')), 'end', t('15:00')), 'start', t('14:00'))

    expect(times(resultParts(moved))).toEqual(['14:00–15:00'])
  })

  it('stops at the next entry: 12:30 is reached, 14:00 stops at 13:00', () => {
    const line = openLine(span('08:00', '12:00'), [span('13:00', '14:00', { profile: 'p2' })], t('17:00'))

    expect(drag(line, 'end', t('12:30')).end).toBe(t('12:30'))
    expect(drag(line, 'end', t('14:00')).end).toBe(t('13:00'))
  })

  it('stops at the previous entry ending 07:30', () => {
    const line = openLine(span('08:00', '12:00'), [span('06:00', '07:30', { profile: 'p2' })], t('17:00'))

    expect(drag(line, 'start', t('06:30')).start).toBe(t('07:30'))
  })

  it('never passes now to keep 5 minutes: 06:00–06:05 ending now, its start stepped to 06:01, its end dragged in', () => {
    const stepped = stepHandle(openLine(span('06:00', '06:05'), [], t('06:05')), 'start', 1)
    const dragged = turn(stepped, 'end', stepped.view.from)

    expect(dragged.end).toBe(t('06:05'))
  })

  it('stops at now', () => {
    const line = openLine(span('08:00', '12:00'), [], t('12:10'))

    expect(drag(line, 'end', t('13:00')).end).toBe(t('12:10'))
  })

  it('crosses midnight freely: 22:00–23:30, its end dragged on to 00:30', () => {
    const line = openLine(span('22:00', '23:30'), [], t('09:00', FRIDAY))

    expect(drag(line, 'end', t('00:30', FRIDAY)).end).toBe(t('00:30', FRIDAY))
  })
})

describe('both handles inward shorten, and a click on the middle makes a gap', () => {
  const inward = drag(drag(openLine(span('08:00', '12:00'), [], t('17:00')), 'start', t('10:00')), 'end', t('10:40'))

  it('shortens 08:00–12:00 to 10:00–10:40, both ends red', () => {
    expect(times(resultParts(inward))).toEqual(['10:00–10:40'])
    expect(colours(inward)).toEqual(['cut 08:00–10:00', 'keep 10:00–10:40', 'cut 10:40–12:00'])
  })

  it('makes a gap when the middle is clicked, and shortens again on a second click', () => {
    const gap = clickMiddle(inward)

    expect(times(resultParts(gap))).toEqual(['08:00–10:00', '10:40–12:00'])
    expect(colours(gap)).toEqual(['keep 08:00–10:00', 'cut 10:00–10:40', 'keep 10:40–12:00'])
    expect(times(resultParts(clickMiddle(gap)))).toEqual(['10:00–10:40'])
  })

  it("shortens again once an edge is let go at the entry's end, so an old gap never comes back", () => {
    const gap = clickMiddle(inward)
    const out = drag(gap, 'end', t('12:00'))

    expect(out.mode).toBe('shorten')
    expect(times(resultParts(out))).toEqual(['08:00–10:00'])
    expect(drag(out, 'end', t('11:00')).mode).toBe('shorten')
  })
})

/**
 * 08:00–12:00 with a 1 h break, a gap made at 09:00–10:00 (the shortening before it must hold the break), its left
 * edge then dragged to 09:50: 10:00–12:00, the larger part at the click, carries the hour. Used by the gap's tests
 */
function made(): LineState {
  const line = openLine(span('08:00', '12:00', { breakMinutes: 60 }), [], t('17:00'))
  return drag(clickMiddle(drag(drag(line, 'start', t('09:00')), 'end', t('10:00'))), 'start', t('09:50'))
}

describe('a gap is left only on purpose', () => {
  /** A drag held, not let go. Used to see the outline */
  function held(state: LineState, grip: Grip, to: number): LineState {
    const grabbed = grab(state, grip)
    return grabbed ? dragTo(state, grabbed, to) : state
  }

  it("closes when its edges meet: 08:00–09:50 outlined, dragged back out the gap returns, let go it's whole", () => {
    const gap = made()
    const meeting = held(gap, 'end', t('09:50'))

    expect(times(resultParts(meeting))).toEqual(['08:00–12:00'])
    expect(times([leaving(meeting, 'end') ?? { from: 0, to: 0 }])).toEqual(['08:00–09:50'])
    expect(leaving(held(gap, 'end', t('09:55')), 'end')).toBeNull()
    const whole = letGo(meeting)
    expect([whole.start, whole.end, whole.mode]).toEqual([t('08:00'), t('12:00'), 'shorten'])
    expect(breakShares(whole)).toEqual([60])
  })

  it('snaps an edge onto the other off the 5-minute marks: 09:52–10:00, dragged left, meets 09:52', () => {
    const gap = stepHandle(stepHandle(made(), 'start', 1), 'start', 1)

    expect(gap.start).toBe(t('09:52'))
    expect(held(gap, 'end', t('09:56')).end).toBe(t('09:55'))
    expect(held(gap, 'end', t('09:53')).end).toBe(t('09:52'))
  })

  it("stops an edge at the entry's start, and let go there leaves 10:00–12:00 as a shortening", () => {
    const pulled = held(made(), 'start', t('07:00'))

    expect(pulled.start).toBe(t('08:00'))
    expect(pulled.mode).toBe('gap')
    expect(times([leaving(pulled, 'start') ?? { from: 0, to: 0 }])).toEqual(['10:00–12:00'])
    const left = letGo(pulled)
    expect([left.start, left.end, left.mode]).toEqual([t('10:00'), t('12:00'), 'shorten'])
    expect(breakTotal(left)).toBe(60)
  })

  it("holds when a set break stops the edge short of the entry's start: 10:50–11:00, the left part's tag kept", () => {
    const line = openLine(span('08:00', '12:00', { breakMinutes: 60 }), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('10:00')), 'end', t('11:00'))), 'start', t('10:50'))
    const set = setBreak(gap, 60, 0)
    const pulled = set && held(set, 'start', t('07:00'))

    expect(pulled?.start).toBe(t('09:00'))
    expect(pulled?.mode).toBe('gap')
    expect(pulled && atLimit(pulled, 0)).toBe(true)
  })

  it('closes when an edge is stepped onto the other by the minute', () => {
    let gap = made()
    for (let i = 0; i < 10; i++) gap = stepHandle(gap, 'end', -1)

    expect([gap.start, gap.end, gap.mode]).toEqual([t('08:00'), t('12:00'), 'shorten'])
  })

  it("lets a filled gap's edge go past the entry: no break, its start dragged to 07:45", () => {
    const line = openLine(span('08:00', '12:00'), [], t('17:00'))
    const filled = pickProfile(clickMiddle(drag(drag(line, 'start', t('09:50')), 'end', t('10:00'))), 'p2')
    const past = drag(filled, 'start', t('07:45'))

    expect([past.start, past.end]).toEqual([t('07:45'), t('10:00')])
    expect(times(resultParts(past))).toEqual(['10:00–12:00'])
  })
})

describe('another profile fills a gap', () => {
  const gap = clickMiddle(
    drag(
      drag(openLine(span('08:00', '12:00', { breakMinutes: 20 }), [], t('17:00')), 'start', t('10:00')),
      'end',
      t('10:40'),
    ),
  )
  const filled = pickProfile(gap, 'p2')

  it('makes 10:00–10:40 development work, the parts grey', () => {
    expect(filled.fill).toBe('p2')
    expect(colours(filled)).toEqual(['grey 08:00–10:00', 'fill 10:00–10:40', 'grey 10:40–12:00'])
  })

  it("does nothing when its middle is clicked, and empties when the entry's own profile is picked", () => {
    expect(clickMiddle(filled)).toBe(filled)
    const emptied = pickProfile(filled, 'p1')
    expect(emptied.fill).toBeNull()
    expect(emptied.mode).toBe('gap')
  })

  it('takes the end it is dragged to, and time past it is added', () => {
    const noBreak = pickProfile(
      clickMiddle(drag(drag(openLine(span('08:00', '12:00'), [], t('17:00')), 'start', t('10:00')), 'end', t('10:40'))),
      'p2',
    )
    const toEdge = drag(noBreak, 'end', t('12:00'))
    const past = drag(toEdge, 'end', t('12:30'))

    expect(times(resultParts(toEdge))).toEqual(['08:00–10:00'])
    expect(colours(past)).toContain('add 12:00–12:30')
  })

  it("stops with the break's 20 minutes left when dragged toward both edges, the tag red", () => {
    const wide = drag(drag(filled, 'start', t('08:00')), 'end', t('12:00'))

    expect(resultParts(wide).reduce((sum, p) => sum + (p.to - p.from), 0)).toBe(20 * 60_000)
    expect(atLimit(wide)).toBe(true)
  })

  it('is refused when the break would not fit: 06:00–06:05 touching 06:05–06:10, 6 min, moved to another profile', () => {
    const line = setBreak(openLine(span('06:00', '06:05'), [span('06:05', '06:10')], t('17:00')), 6)
    const moved = line && pickProfile(line, 'p3')

    expect(moved?.profile).toBe('p1')
    expect(moved && atLimit(moved)).toBe(true)
  })

  it('shortens, not gaps, once dragged out to both edges, emptied, and moved in again', () => {
    const noBreak = pickProfile(
      clickMiddle(drag(drag(openLine(span('08:00', '12:00'), [], t('17:00')), 'start', t('10:00')), 'end', t('10:40'))),
      'p2',
    )
    const out = pickProfile(drag(drag(noBreak, 'start', t('08:00')), 'end', t('12:00')), 'p1')
    const back = drag(drag(out, 'start', t('09:00')), 'end', t('11:00'))

    expect(back.mode).toBe('shorten')
  })
})

describe('the break is a wall, and divided it goes to the larger part first', () => {
  it('stops 10:00–11:00 with 30 min at 10:30, the tag red', () => {
    const line = drag(openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00')), 'start', t('10:45'))

    expect(line.start).toBe(t('10:30'))
    expect(atLimit(line)).toBe(true)
  })

  it('keeps a gap whose start, dragged out, is stopped by the break: 06:00–06:14, a gap 06:01–06:05, 1 and 9 min', () => {
    const line = openLine(span('06:00', '06:14'), [span('06:14', '06:19', { profile: 'p2' })], t('17:00'))
    const gap = clickMiddle(stepHandle(turn(line, 'end', line.view.from), 'start', 1))
    const both = setBreak(gap, 1, 0)
    const held = both && setBreak(both, 9, 1)
    const tried = held && turn(held, 'start', held.view.from)

    expect(tried?.mode).toBe('gap')
    expect(tried?.start).toBe(t('06:01'))
  })

  it('refuses 90 min on 10:00–11:00', () => {
    expect(setBreak(openLine(span('10:00', '11:00'), [], t('17:00')), 90)).toBeNull()
  })

  it('gives 08:00–12:00 with 30 min, a gap at 10:00–10:40, all 30 on 08:00–10:00', () => {
    const line = openLine(span('08:00', '12:00', { breakMinutes: 30 }), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('10:00')), 'end', t('10:40')))

    expect(breakShares(gap)).toEqual([30, 0])
  })

  it('gives the break to the earlier part when the two are as long: 08:00–12:00 with 30 min, a gap at 09:30–10:30', () => {
    const line = openLine(span('08:00', '12:00', { breakMinutes: 30 }), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('09:30')), 'end', t('10:30')))

    expect(breakShares(gap)).toEqual([30, 0])
  })

  it('shares 30 min over 10:00–10:20 and 10:40–11:00 as 20 and 10', () => {
    const line = openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('10:20')), 'end', t('10:50'))), 'end', t('10:40'))

    expect(times(resultParts(gap))).toEqual(['10:00–10:20', '10:40–11:00'])
    expect(breakShares(gap)).toEqual([20, 10])
  })

  it('keeps a gap that a shortening could not hold: 10:00–11:00 with 20 min, a 15 min middle', () => {
    const line = openLine(span('10:00', '11:00', { breakMinutes: 20 }), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('10:20')), 'end', t('10:40'))), 'end', t('10:35'))
    const tried = clickMiddle(gap)

    expect(tried.mode).toBe('gap')
    expect(atLimit(tried)).toBe(true)
  })
})

describe('each part of a divided entry owns its break, spilling only until a tag is set', () => {
  it('offers each part its own break: 08:00–12:00 divided into 08:00–10:00 and 10:30–12:00 has none on either', () => {
    const line = openLine(span('08:00', '12:00'), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('10:00')), 'end', t('10:30')))

    expect(breakShares(gap)).toEqual([0, 0])
    const added = setBreak(gap, 15, 1)
    expect(added && breakShares(added)).toEqual([0, 15])
  })

  it('sets a part alone, never the sum: 1 h and 15 min, the 15 made 20, the other still 1 h', () => {
    const line = openLine(span('08:00', '11:00'), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('10:00')), 'end', t('10:30')))
    const parts = setBreak(setBreak(gap, 60, 0) ?? gap, 15, 1) ?? gap

    expect(breakShares(parts)).toEqual([60, 15])
    expect(breakShares(setBreak(parts, 20, 1) ?? parts)).toEqual([60, 20])
    expect(setBreak(parts, 45, 1)).toBeNull()
  })

  it('spills only the overflow while no tag is set, and takes it back when dragged back', () => {
    const gap = made()

    expect(breakShares(gap)).toEqual([0, 60])
    const spilled = drag(gap, 'end', t('11:30'))
    expect(breakShares(spilled)).toEqual([30, 30])
    expect(breakShares(drag(spilled, 'end', t('10:00')))).toEqual([0, 60])
  })

  it('lets a part hold nothing but break, red only at the limit: 08:00–10:00 with 50 min, a gap made at 08:40–09:40', () => {
    const line = openLine(span('08:00', '10:00', { breakMinutes: 50 }), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('08:40')), 'end', t('09:40')))

    expect(breakShares(gap)).toEqual([40, 10])
    expect(atLimit(gap, 0)).toBe(false)
  })

  it("stops at a set part's own limit, nothing spilling: the right part kept at 1 h stops its edge at 11:00", () => {
    const set = setBreak(made(), 60, 1) ?? made()
    const pushed = drag(set, 'end', t('11:30'))

    expect(pushed.end).toBe(t('11:00'))
    expect(breakShares(pushed)).toEqual([0, 60])
    expect(atLimit(pushed, 1)).toBe(true)
  })

  it('still spills with the gap filled while no tag is set', () => {
    const filled = pickProfile(made(), 'p2')

    expect(breakShares(drag(filled, 'end', t('11:30')))).toEqual([30, 30])
  })

  it('splits afresh after the gap closes, the lock gone', () => {
    const gap = made()
    const set = setBreak(setBreak(gap, 30, 0) ?? gap, 30, 1) ?? gap
    const whole = drag(set, 'end', t('09:50'))
    const again = clickMiddle(drag(drag(whole, 'start', t('10:00')), 'end', t('11:00')))

    expect(breakShares(whole)).toEqual([60])
    expect(again.breakSplit).toEqual({ minutes: [60, 0], set: false })
  })
})

describe("a clicked handle's pill steps by the minute", () => {
  it('steps the start with − and the end with + on 20:00–20:00, whichever pill is open', () => {
    const line = openLine(span('20:00', '20:00'), [], t('21:00'))

    expect(times([stepHandle(line, 'end', -1)].map((l) => ({ from: l.start, to: l.end })))).toEqual(['19:59–20:00'])
    expect(times([stepHandle(line, 'start', 1)].map((l) => ({ from: l.start, to: l.end })))).toEqual(['20:00–20:01'])
  })

  it('never steps a handle against its sign: + on the start of an entry running since this minute stays', () => {
    const running = openLine(live('20:00', '20:00'), [], t('20:00'), true)

    expect(stepHandle(running, 'start', 1).start).toBe(t('20:00'))
  })

  it('steps 10:05 three times to 10:08', () => {
    let line = openLine(span('10:05', '11:00'), [], t('17:00'))
    for (let i = 0; i < 3; i++) line = stepHandle(line, 'start', 1)

    expect(line.start).toBe(t('10:08'))
  })

  it('sets the seconds to :00: 07:58:40 stepped back gives 07:57', () => {
    expect(stepHandle(openLine(span('07:58:40', '11:00'), [], t('17:00')), 'start', -1).start).toBe(t('07:57'))
  })

  it("does not move at the next entry's start", () => {
    const line = openLine(span('08:00', '13:00'), [span('13:00', '14:00', { profile: 'p2' })], t('17:00'))

    expect(stepHandle(line, 'end', 1).end).toBe(t('13:00'))
  })
})

describe('a step meets the same walls as a drag, and does nothing where there is no handle', () => {
  it('does nothing before a forgotten entry is placed, nor on the end of a running one', () => {
    const unplaced = openGap({ from: t('11:40'), to: t('13:05') }, [], 'p1', t('17:00'))
    const running = openLine(live('20:00', '20:30'), [], t('20:30'), true)

    expect(stepHandle(unplaced, 'start', 1)).toBe(unplaced)
    expect(stepHandle(running, 'end', -1)).toBe(running)
  })

  it('stops each handle a minute short of the other: 10:00–10:02 steps to 10:01 and no further', () => {
    const line = openLine(span('10:00', '10:02'), [], t('17:00'))
    const start = stepHandle(stepHandle(line, 'start', 1), 'start', 1)
    const end = stepHandle(stepHandle(line, 'end', -1), 'end', -1)

    expect([start.start, end.end]).toEqual([t('10:01'), t('10:01')])
  })

  it('refuses a step into the break, the tag red, and the next step that fits clears it', () => {
    const line = drag(openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00')), 'start', t('10:30'))
    const refused = stepHandle(line, 'start', 1)
    const back = stepHandle(refused, 'start', -1)

    expect([refused.start, refused.refused]).toEqual([t('10:30'), true])
    expect([back.start, back.refused]).toEqual([t('10:29'), false])
  })

  it("keeps the first part a minute when the last is under one: 10:00–11:00:30, the gap's start stepped back stops at 10:01", () => {
    const line = openLine(span('10:00', '11:00:30'), [], t('17:00'))
    let gap = clickMiddle(drag(drag(line, 'start', t('10:05')), 'end', t('10:55')))
    for (let i = 0; i < 5; i++) gap = stepHandle(gap, 'end', 1)
    for (let i = 0; i < 6; i++) gap = stepHandle(gap, 'start', -1)

    expect([gap.mode, times([{ from: gap.start, to: gap.end }])]).toEqual(['gap', ['10:01–11:00']])
  })

  it("keeps the last part a minute when the first is under one: 09:59:30–11:00, the gap's end stepped on stops at 10:59", () => {
    const line = openLine(span('09:59:30', '11:00'), [], t('17:00'))
    let gap = clickMiddle(drag(drag(line, 'start', t('10:05')), 'end', t('10:55')))
    for (let i = 0; i < 5; i++) gap = stepHandle(gap, 'start', -1)
    for (let i = 0; i < 6; i++) gap = stepHandle(gap, 'end', 1)

    expect([gap.mode, times([{ from: gap.start, to: gap.end }])]).toEqual(['gap', ['10:00–10:59']])
  })
})

describe('a drag meets the walls the decisions name, the original and the entry’s own ends among them', () => {
  /** A drag held, not let go */
  function held(state: LineState, grip: Grip, to: number): LineState {
    const grabbed = grab(state, grip)
    return grabbed ? dragTo(state, grabbed, to) : state
  }

  it("stops an entry moved clear of 08:00–10:00 at the original's end, as at a neighbour: dragged to 09:00, its start holds at 10:00", () => {
    const moved = drag(drag(openLine(span('08:00', '10:00'), [], t('17:00')), 'end', t('13:00')), 'start', t('11:00'))

    expect(held(moved, 'start', t('09:00')).start).toBe(t('10:00'))
  })

  it("stops one moved clear the other way at the original's start: dragged to 09:00, its end holds at 08:00", () => {
    const moved = drag(drag(openLine(span('08:00', '10:00'), [], t('17:00')), 'start', t('05:00')), 'end', t('06:00'))

    expect(held(moved, 'end', t('09:00')).end).toBe(t('08:00'))
  })

  it("keeps the first part a mark long when the last is under a minute: 10:00–11:00:30, the gap's start dragged to 09:00 stops at 10:05", () => {
    const line = openLine(span('10:00', '11:00:30'), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('10:20')), 'end', t('10:55'))), 'end', t('11:00'))

    expect(held(gap, 'start', t('09:00')).start).toBe(t('10:05'))
  })

  it("keeps the last part a mark long when the first is under a minute: 09:59:30–11:00, the gap's end dragged to 12:00 stops at 10:55", () => {
    const line = openLine(span('09:59:30', '11:00'), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('10:05')), 'end', t('10:40'))), 'start', t('10:00'))

    expect(held(gap, 'end', t('12:00')).end).toBe(t('10:55'))
  })

  it("snaps a gap's edge onto the entry's own odd start: 10:02–11:00, dragged to 10:02:30, lands on 10:02", () => {
    const line = openLine(span('10:02', '11:00'), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('10:20')), 'end', t('10:40')))

    expect(held(gap, 'start', t('10:02:30')).start).toBe(t('10:02'))
  })

  it('clears the red tag on a drag that fits', () => {
    const line = drag(openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00')), 'start', t('10:30'))
    const refused = stepHandle(line, 'start', 1)

    expect([refused.refused, held(refused, 'start', t('10:20')).refused]).toEqual([true, false])
  })
})

describe('a forgotten entry opens on its gap and is placed only on free time up to now', () => {
  /** The free time 11:40–13:05 between two entries of another profile, now at `now` */
  const between = (now = '17:00', to = '13:05'): LineState =>
    openGap(
      { from: t('11:40'), to: t(to) },
      [span('08:00', '11:40', { profile: 'p2' }), span(to, '16:00', { profile: 'p2' })],
      'p1',
      t(now),
    )

  it('opens on the gap centred and filling 65% of the line, unplaced, nothing red', () => {
    const line = between()
    const width = (t('13:05') - t('11:40')) / 0.65
    const centre = (t('11:40') + t('13:05')) / 2

    expect(line).toMatchObject({ placing: true, isNew: true, mode: 'shorten', refused: false })
    expect(line.entry).toMatchObject({ id: '', start: t('11:40'), stop: t('11:40') })
    expect(line.view.from).toBeCloseTo(centre - width / 2)
    expect(line.view.to).toBeCloseTo(centre + width / 2)
  })

  it('places at now, not after it', () => {
    expect([place(between('12:30'), t('12:30')).placing, place(between('12:30'), t('12:31')).placing]).toEqual([
      false,
      true,
    ])
  })

  it("places on a neighbour's very end or start, which is free time", () => {
    expect([place(between(), t('11:40')).placing, place(between(), t('13:05')).end]).toEqual([false, t('13:05')])
  })

  it('places nothing in free time under 5 minutes, and something in 5', () => {
    expect([
      place(between('17:00', '11:44'), t('11:42')).placing,
      place(between('17:00', '11:45'), t('11:42')).placing,
    ]).toEqual([true, false])
  })
})

describe("the line's colours show what is kept, added and cut, a joined neighbour's own time included", () => {
  it("shows a forgotten entry docked onto the next of its profile as added, the neighbour's time kept", () => {
    const gap = openGap(
      { from: t('11:40'), to: t('13:05') },
      [span('08:00', '11:40'), span('13:05', '16:00')],
      'p1',
      t('17:00'),
    )

    expect(colours(place(gap, t('12:55')))).toEqual(['add 12:35–13:05', 'keep 13:05–16:00'])
  })

  it('shows a joined neighbour trimmed from its start in red: 08:00–09:00 taken in, the start dragged to 08:30', () => {
    const joined = drag(
      drag(openLine(span('10:00', '11:00'), [span('08:00', '09:00')], t('17:00')), 'start', t('09:00')),
      'start',
      t('08:30'),
    )

    expect(colours(joined)).toEqual(['cut 08:00–08:30', 'keep 08:30–09:00', 'add 09:00–10:00', 'keep 10:00–11:00'])
  })

  it("shows a filled gap's edge dragged past the entry as added, the gap filled and the rest grey", () => {
    const line = openLine(span('08:00', '12:00'), [], t('17:00'))
    const filled = pickProfile(clickMiddle(drag(drag(line, 'start', t('09:50')), 'end', t('10:00'))), 'p2')

    expect(colours(drag(filled, 'start', t('07:45')))).toEqual([
      'add 07:45–08:00',
      'fill 08:00–10:00',
      'grey 10:00–12:00',
    ])
  })
})

describe('a neighbour let go is a wall again, and a join moves the wall to the next entry out', () => {
  /** A drag held, not let go */
  function held(state: LineState, grip: Grip, to: number): LineState {
    const grabbed = grab(state, grip)
    return grabbed ? dragTo(state, grabbed, to) : state
  }

  it("stops at the next entry out once a neighbour is taken in: 08:00–09:00 joined, the start holds at 07:00's end", () => {
    const line = openLine(
      span('10:00', '11:00'),
      [span('06:00', '07:00', { profile: 'p2' }), span('08:00', '09:00')],
      t('17:00'),
    )
    const joined = drag(line, 'start', t('09:00'))

    expect(held(joined, 'start', t('06:30')).start).toBe(t('07:00'))
  })

  it('stops at the next entry out after, the same way', () => {
    const line = openLine(
      span('10:00', '11:00'),
      [span('12:00', '13:00'), span('14:00', '15:00', { profile: 'p2' })],
      t('17:00'),
    )
    const joined = drag(line, 'end', t('12:00'))

    expect(held(joined, 'end', t('15:30')).end).toBe(t('14:00'))
  })

  it('lets a neighbour after go when the handle is dragged back past it, and it is a wall again', () => {
    const joined = drag(openLine(span('10:00', '11:00'), [span('12:00', '13:00')], t('17:00')), 'end', t('12:00'))
    const released = drag(joined, 'end', t('11:30'))

    expect([joined.end, released.end, released.joinsAfter]).toEqual([t('13:00'), t('11:30'), []])
    expect(held(released, 'end', t('12:30')).end).toBe(t('12:00'))
  })

  it('lets a neighbour after go whole when the start walks past it, and it is a wall behind', () => {
    const docked = drag(openLine(span('10:00', '11:00'), [span('11:30', '12:00')], t('17:00')), 'end', t('11:30'))
    const walked = drag(drag(docked, 'end', t('13:00')), 'start', t('12:30'))

    expect([walked.start, walked.joinsAfter]).toEqual([t('12:30'), []])
    expect(held(walked, 'start', t('11:45')).start).toBe(t('12:00'))
  })

  it('lets a neighbour before go whole when the end walks past it, and it is a wall ahead', () => {
    const docked = drag(openLine(span('10:00', '11:00'), [span('09:00', '09:30')], t('17:00')), 'start', t('09:30'))
    const walked = drag(drag(docked, 'start', t('08:00')), 'end', t('08:30'))

    expect([walked.end, walked.joinsBefore]).toEqual([t('08:30'), []])
    expect(held(walked, 'end', t('09:15')).end).toBe(t('09:00'))
  })

  it('takes its original back when moved clear to the left and let go on its start: 05:00–06:00 back to 08:00 is 05:00–10:00', () => {
    const moved = drag(drag(openLine(span('08:00', '10:00'), [], t('17:00')), 'start', t('05:00')), 'end', t('06:00'))

    expect(times(resultParts(drag(moved, 'end', t('08:00'))))).toEqual(['05:00–10:00'])
  })
})

describe('the break tag is red only at its limit', () => {
  it('is not red with room to spare: 10:00–11:00 with 30 min', () => {
    expect(atLimit(openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00')))).toBe(false)
  })

  it('is not red on an entry of 0 minutes with no break', () => {
    expect(atLimit(openLine(span('10:00', '10:00'), [], t('17:00')))).toBe(false)
  })

  it('is red when both parts together hold nothing but break: 08:00–10:00 with 50 min, parts of 40 and 10', () => {
    const line = openLine(span('08:00', '10:00', { breakMinutes: 50 }), [], t('17:00'))
    const gap = drag(clickMiddle(drag(drag(line, 'start', t('08:40')), 'end', t('09:40'))), 'end', t('09:50'))

    expect([gap.mode, breakShares(gap), atLimit(gap, 0), atLimit(gap, 1)]).toEqual(['gap', [40, 10], true, true])
  })

  it('takes a length as long as the time kept, and refuses a minute more', () => {
    const line = openLine(span('10:00', '11:00'), [], t('17:00'))

    expect([setBreak(line, 60)?.breakSet, setBreak(line, 61)]).toEqual([60, null])
  })

  it('clears the red when a break that fits is set, or a profile picked', () => {
    const line = drag(openLine(span('10:00', '11:00', { breakMinutes: 30 }), [], t('17:00')), 'start', t('10:30'))
    const refused = stepHandle(line, 'start', 1)

    expect([refused.refused, setBreak(refused, 20)?.refused, pickProfile(refused, 'p2').refused]).toEqual([
      true,
      false,
      false,
    ])
  })

  it('clears the red when a set part takes a break that fits', () => {
    const gap = made()
    const refused = { ...gap, refused: true }

    expect(setBreak(refused, 10, 0)?.refused).toBe(false)
  })

  it('spills from the first part to the last when the first shrinks: 40 and 10, the first cut to 30 min, 30 and 20', () => {
    const line = openLine(span('08:00', '10:00', { breakMinutes: 50 }), [], t('17:00'))
    const gap = clickMiddle(drag(drag(line, 'start', t('08:40')), 'end', t('09:40')))

    expect(breakShares(drag(gap, 'start', t('08:30')))).toEqual([30, 20])
  })
})

describe('what the line shows while a move is under way, and what counts as a change', () => {
  /** A drag held, not let go */
  function held(state: LineState, grip: Grip, to: number): LineState {
    const grabbed = grab(state, grip)
    return grabbed ? dragTo(state, grabbed, to) : state
  }

  it('counts a break set to the length it had as no change, and another length as one', () => {
    const line = openLine(span('10:00', '11:00', { breakMinutes: 20 }), [], t('17:00'))

    expect([isChanged(setBreak(line, 20) ?? line), isChanged(setBreak(line, 25) ?? line)]).toEqual([false, true])
  })

  it('fits the original too while the entry overlaps it: 08:00–10:00 moved to 07:00–09:00 fits 07:00–10:00', () => {
    const moved = drag(drag(openLine(span('08:00', '10:00'), [], t('17:00')), 'start', t('07:00')), 'end', t('09:00'))
    const width = (t('10:00') - t('07:00')) / 0.65
    const centre = (t('07:00') + t('10:00')) / 2

    expect(moved.view.from).toBeCloseTo(centre - width / 2)
    expect(moved.view.to).toBeCloseTo(centre + width / 2)
  })

  it("keeps a filled gap's edges a mark apart, as any entry's, and empties it when the entry's own profile is picked", () => {
    const line = openLine(span('08:00', '12:00'), [], t('17:00'))
    const filled = pickProfile(clickMiddle(drag(drag(line, 'start', t('09:50')), 'end', t('10:00'))), 'p2')
    const pushed = drag(filled, 'end', t('09:50'))
    const emptied = pickProfile(filled, 'p1')

    expect([pushed.end, pushed.fill]).toEqual([t('09:55'), 'p2'])
    expect([emptied.fill, colours(emptied)]).toEqual([
      null,
      ['keep 08:00–09:50', 'cut 09:50–10:00', 'keep 10:00–12:00'],
    ])
  })

  it("outlines the part a let go would leave: the first, with the gap's end at the entry's end", () => {
    const pulled = held(made(), 'end', t('13:00'))

    expect(times([leaving(pulled, 'end') ?? { from: 0, to: 0 }])).toEqual(['08:00–09:50'])
  })

  it('outlines the part not dragged when the edges meet: the last, with the start dragged onto the end', () => {
    const meeting = held(made(), 'start', t('10:00'))

    expect(times([leaving(meeting, 'start') ?? { from: 0, to: 0 }])).toEqual(['10:00–12:00'])
  })
})

describe("the line's view fits what is being edited", () => {
  it('gives a 2 h entry a view of about 3 h', () => {
    const view = openLine(span('08:00', '10:00'), [], t('17:00')).view

    expect((view.to - view.from) / HOUR).toBeCloseTo(2 / 0.65)
  })

  it('opens an entry of 0 minutes as wide as one of a minute, centred on its time', () => {
    const none = openLine(span('10:00', '10:00'), [], t('17:00')).view
    const minute = openLine(span('10:00', '10:01'), [], t('17:00')).view

    expect(none.to - none.from).toBeCloseTo(minute.to - minute.from)
    expect((none.from + none.to) / 2).toBe(t('10:00'))
  })

  it('stays wide enough for an 8 h entry shortened to 1 h', () => {
    const short = turn(openLine(span('08:00', '16:00'), [], t('17:00')), 'end', t('09:00'))

    expect(short.view.to - short.view.from).toBeCloseTo((8 * HOUR) / 0.65)
  })

  it('fits an entry walked clear of where it started alone', () => {
    const line = openLine(span('08:00', '08:30'), [], t('17:00'))
    const walked = drag(drag(line, 'end', t('09:30')), 'start', t('09:05'))

    expect(walked.view).toEqual(fittedView({ ...walked, originalStart: walked.start, originalEnd: walked.end }))
  })
})

describe('entries of a profile that touch are one', () => {
  it('joins 08:00–10:00 docked on 10:25–12:00: the handle at 12:00, the gap green', () => {
    const line = openLine(span('08:00', '10:00'), [span('10:25', '12:00')], t('17:00'))
    const joined = drag(line, 'end', t('10:25'))

    expect(joined.end).toBe(t('12:00'))
    expect(times(resultParts(joined))).toEqual(['08:00–12:00'])
    expect(colours(joined)).toEqual(['keep 08:00–10:00', 'add 10:00–10:25', 'keep 10:25–12:00'])
  })

  it('trims the joined neighbour dragged back, and lets it go whole past its start', () => {
    const joined = drag(openLine(span('08:00', '10:00'), [span('10:25', '12:00')], t('17:00')), 'end', t('10:25'))
    const trimmed = drag(joined, 'end', t('11:00'))
    const released = drag(trimmed, 'end', t('10:20'))

    expect(colours(trimmed)).toContain('cut 11:00–12:00')
    expect(released.end).toBe(t('10:20'))
    expect(released.joinsAfter).toEqual([])
    expect(colours(released)).toContain('add 10:00–10:20')
  })

  it('takes a neighbour in again when let go on its far edge: 12:45–15:20 on 08:02–12:00, back to 12:00', () => {
    const line = openLine(span('12:45', '15:20'), [span('08:02', '12:00')], t('17:00'))
    const joined = drag(line, 'start', t('12:00'))
    const back = drag(joined, 'start', t('12:00'))

    expect(back.start).toBe(t('08:02'))
    expect(back.joinsBefore).toHaveLength(1)
  })

  it('leaves it whole and apart when let go a step past: at 12:05', () => {
    const joined = drag(openLine(span('12:45', '15:20'), [span('08:02', '12:00')], t('17:00')), 'start', t('12:00'))
    const apart = drag(joined, 'start', t('12:05'))

    expect(apart.start).toBe(t('12:05'))
    expect(apart.joinsBefore).toEqual([])
  })

  it('takes it in again when the pill steps onto its edge: from 11:55, + five times', () => {
    const joined = drag(openLine(span('12:45', '15:20'), [span('08:02', '12:00')], t('17:00')), 'start', t('12:00'))
    let line = drag(joined, 'start', t('11:55'))
    for (let i = 0; i < 5; i++) line = stepHandle(line, 'start', 1)

    expect(line.start).toBe(t('08:02'))
  })

  it('joins along a chain: 10:00–11:00 onto 11:00–12:00, then on onto 13:00–14:00', () => {
    const line = openLine(span('10:00', '11:00'), [span('11:00', '12:00'), span('13:00', '14:00')], t('17:00'))
    const chain = drag(drag(line, 'end', t('11:00')), 'end', t('13:00'))

    expect(chain.end).toBe(t('14:00'))
    expect(meetingPoints(chain)).toEqual([t('11:00')])
    expect(colours(chain)).toContain('add 12:00–13:00')
  })

  it('lets a chain go outermost first as the handle is dragged back: 13:30, 12:30, 11:30, 10:50', () => {
    const line = openLine(span('10:00', '11:00'), [span('11:00', '12:00'), span('13:00', '14:00')], t('17:00'))
    const chain = drag(drag(line, 'end', t('11:00')), 'end', t('13:00'))
    const steps = ['13:30', '12:30', '11:30', '10:50'].map((time) => t(time))
    const seen: string[][] = []
    let back = chain
    for (const time of steps) {
      back = drag(back, 'end', time)
      seen.push([...colours(back).filter((c) => c.startsWith('cut')), `joined ${back.joinsAfter.length}`])
    }

    expect(seen).toEqual([
      ['cut 13:30–14:00', 'joined 2'],
      ['joined 1'],
      ['cut 11:30–12:00', 'joined 1'],
      ['cut 10:50–11:00', 'joined 0'],
    ])
    expect(back.end).toBe(t('10:50'))
  })

  it('joins on both sides: 10:00–11:00 between 08:00–09:00 and 12:00–13:00 gives 08:00–13:00', () => {
    const line = openLine(span('10:00', '11:00'), [span('08:00', '09:00'), span('12:00', '13:00')], t('17:00'))
    const both = drag(drag(line, 'start', t('09:00')), 'end', t('12:00'))

    expect(times(resultParts(both))).toEqual(['08:00–13:00'])
  })

  it('lets a neighbour go whole as the other handle walks past it', () => {
    const line = openGap({ from: t('08:00'), to: t('09:30') }, [span('09:10', '10:00')], 'p1', t('17:00'))
    const placed = place(line, t('09:05'))
    const joined = drag(placed, 'end', t('09:10'))
    const stretched = drag(joined, 'end', t('10:30'))
    const walked = drag(stretched, 'start', t('10:05'))

    expect(times(resultParts(walked))).toEqual(['10:05–10:30'])
    expect(walls(walked).map((w) => w.id)).toEqual(['09:10-10:00'])
  })

  it('leaves a neighbour of another profile a wall', () => {
    const line = drag(
      openLine(span('08:00', '10:00'), [span('10:25', '12:00', { profile: 'p2' })], t('17:00')),
      'end',
      t('10:25'),
    )

    expect(line.end).toBe(t('10:25'))
    expect(line.joinsAfter).toEqual([])
  })

  it("sums the joined entries' breaks: 20 and 15 make 35", () => {
    const line = openLine(
      span('08:00', '10:00', { breakMinutes: 20 }),
      [span('10:25', '12:00', { breakMinutes: 15 })],
      t('17:00'),
    )

    expect(breakShares(drag(line, 'end', t('10:25')))).toEqual([35])
  })
})

describe('a running entry is edited at its start', () => {
  it('has no end handle, and its start docks onto an earlier entry', () => {
    const running = openLine(span('13:00', '13:00'), [span('11:00', '12:30')], t('15:00'), true)
    const docked = drag(running, 'start', t('12:30'))

    expect(grab(running, 'end')).toBeNull()
    expect(running.end).toBe(t('15:00'))
    expect(docked.start).toBe(t('11:00'))
  })

  it("stops another janitor entry's end at the last 5-minute mark before it: 06:55 before 07:00, 07:00 before 07:03", () => {
    const yesterday = { ...span('08:00', '16:00'), start: t('08:00', '2026-11-18'), stop: t('16:00', '2026-11-18') }
    const at7 = openLine(yesterday, [live('07:00', '09:00')], t('09:00'))
    const at703 = openLine(yesterday, [{ ...live('07:00', '09:00'), start: t('07:03') }], t('09:00'))

    expect(drag(at7, 'end', t('08:00')).end).toBe(t('06:55'))
    expect(drag(at703, 'end', t('08:00')).end).toBe(t('07:00'))
  })

  it('stops the pill there too, and lets an entry of another profile touch it', () => {
    const line = openLine(span('08:00', '12:50'), [live('13:00', '15:00')], t('15:00'))
    let stepped = line
    for (let i = 0; i < 20; i++) stepped = stepHandle(stepped, 'end', 1)
    const other = openLine(span('08:00', '12:50', { profile: 'p2' }), [live('13:00', '15:00')], t('15:00'))

    expect(stepped.end).toBe(t('12:55'))
    expect(drag(other, 'end', t('13:00')).end).toBe(t('13:00'))
  })

  it('keeps the end of an entry already ending closer: 12:58 stays when stepped on', () => {
    const line = openLine(span('08:00', '12:58'), [live('13:00', '15:00')], t('15:00'))

    expect(stepHandle(line, 'end', 1).end).toBe(t('12:58'))
  })

  it('lets an entry moved clear of its original dock back onto it with janitor work running after it', () => {
    const line = openLine(span('08:00', '10:00'), [live('13:00', '15:00')], t('15:00'))
    const moved = drag(drag(line, 'end', t('14:00')), 'start', t('11:00'))
    const back = drag(moved, 'start', t('10:00'))

    expect(moved.end).toBe(t('12:55'))
    expect(back.start).toBe(t('08:00'))
    expect(back.running).toBe(false)
  })

  it('blocks the running profile while the entry touches it: "Utveckling" until its end is dragged to 12:55', () => {
    const line = openLine(span('08:00', '13:00'), [live('13:00', '15:00', 'p2')], t('15:00'))
    const apart = drag(line, 'end', t('12:55'))

    expect(blockedProfile(line)).toBe('p2')
    expect(pickProfile(line, 'p2')).toBe(line)
    expect(blockedProfile(apart)).toBeNull()
    expect(pickProfile(apart, 'p2').profile).toBe('p2')
  })

  it('takes in the earlier entry its start touches when it is moved to that profile, and runs on', () => {
    const line = openLine(span('12:00', '12:00', { profile: 'p2' }), [span('08:00', '12:00')], t('15:00'), true)
    const picked = pickProfile(line, 'p1')

    expect(picked.start).toBe(t('08:00'))
    expect(picked.running).toBe(true)
    expect(picked.end).toBe(t('15:00'))
    expect(meetingPoints(picked)).toEqual([t('12:00')])
  })
})

describe('a profile picked takes in the neighbours of that profile it touches', () => {
  it('janitor 08:00–13:00 beside development 13:00–15:00, "Utveckling" then "Vaktmästare": 08:00–15:00 each time', () => {
    const line = openLine(span('08:00', '13:00'), [span('13:00', '15:00', { profile: 'p2' })], t('17:00'))
    const development = pickProfile(line, 'p2')
    const janitor = pickProfile(development, 'p1')

    expect(development.end).toBe(t('15:00'))
    expect(times(resultParts(development))).toEqual(['08:00–15:00'])
    expect(janitor.profile).toBe('p1')
    expect(times(resultParts(janitor))).toEqual(['08:00–15:00'])
  })
})

describe('the original is outlined while an entry moved clear of it docks onto it', () => {
  it('outlines 08:00–10:00 while 11:00–13:00 holds its start at 10:00, and takes it back on let go', () => {
    const moved = drag(drag(openLine(span('08:00', '10:00'), [], t('17:00')), 'end', t('13:00')), 'start', t('11:00'))
    const held = grab(moved, 'start')
    const holding = held ? dragTo(moved, held, t('10:00')) : moved

    expect(times([{ from: moved.start, to: moved.end }])).toEqual(['11:00–13:00'])
    expect(originalDocked(moved)).toBeNull()
    expect(originalDocked(holding)).toEqual({ from: t('08:00'), to: t('10:00') })
    expect(times(resultParts(letGo(holding)))).toEqual(['08:00–13:00'])
    expect(colours(letGo(holding))).toEqual(['keep 08:00–10:00', 'add 10:00–13:00'])
  })
})

describe('an entry of 0 minutes has not moved clear of its original', () => {
  it('takes in the neighbour its start docks onto: 21:27–21:27, its start dragged to 21:00–21:01, gives 21:00–21:27', () => {
    const line = openLine(span('21:27', '21:27'), [span('21:00', '21:01')], t('22:00'))
    const docked = drag(line, 'start', t('21:01'))

    expect(times([{ from: docked.start, to: docked.end }])).toEqual(['21:00–21:27'])
    expect(colours(docked)).toEqual(['keep 21:00–21:01', 'add 21:01–21:27'])
    expect(originalDocked(docked)).toBeNull()
  })

  it('drags the start of an entry running since this minute back: a nudge hops it to 10:05, further it snaps', () => {
    const running = openLine(live('10:07', '10:07'), [], t('10:07'), true)

    expect(drag(running, 'start', t('10:06')).start).toBe(t('10:05'))
    expect(drag(running, 'start', t('09:57')).start).toBe(t('09:55'))
  })

  it('drags both handles of an entry started and stopped in the same minute', () => {
    const line = openLine(span('10:07', '10:07'), [], t('17:00'))

    expect(drag(line, 'start', t('09:57')).start).toBe(t('09:55'))
    expect(drag(line, 'end', t('10:18')).end).toBe(t('10:20'))
  })

  it('picks the handle by the way it is pulled: 20:55–20:55 stopped now, pulled left moves its start to 20:50', () => {
    const line = openLine(span('20:55', '20:55'), [], t('20:55'))
    const left = pulledGrip(line, 'end', -1)

    expect(left).toBe('start')
    expect(pulledGrip(line, 'end', 1)).toBe('end')
    expect(drag(line, left, t('20:54')).start).toBe(t('20:50'))
  })

  it('keeps the handle pressed once the handles are apart, and on a running entry', () => {
    const apart = openLine(span('10:00', '10:30'), [], t('17:00'))
    const running = openLine(live('20:55', '20:55'), [], t('20:55'), true)

    expect(pulledGrip(apart, 'end', -1)).toBe('end')
    expect(pulledGrip(running, 'start', 1)).toBe('start')
  })
})

describe('a dragged handle gets no nearer the other than the last mark a minute short of it', () => {
  it('lands on 10:05 when the end of 10:02–10:04 is dragged in', () => {
    const line = openLine(span('10:02', '10:04'), [], t('17:00'))

    expect(drag(line, 'end', t('10:03')).end).toBe(t('10:05'))
  })

  it('lands on 20:40 when the start of an entry running since 20:43 is nudged, not on 20:35', () => {
    const running = openLine(live('20:43', '20:43'), [], t('20:43'), true)

    expect(drag(running, 'start', t('20:42')).start).toBe(t('20:40'))
  })

  it('stays on 20:50 through every move of one nudge on an entry running since 20:51', () => {
    const running = openLine(live('20:51', '20:51'), [], t('20:51'), true)
    const nudged = turn(running, 'start', t('20:51') - 5_000, t('20:51') - 10_000, t('20:51') - 15_000)

    expect(nudged.start).toBe(t('20:50'))
  })

  it("lands on 10:00, not on the entry's own 10:02: 10:02–10:07, its start dragged to 10:02", () => {
    const line = openLine(span('10:02', '10:07'), [], t('17:00'))

    expect(drag(line, 'start', t('10:02')).start).toBe(t('10:00'))
  })

  it('reaches 21:00 with the end at 21:01, and 20:55 with the end on 21:00', () => {
    const offMark = openLine(span('20:55', '21:01'), [], t('22:00'))
    const onMark = openLine(span('20:55', '21:00'), [], t('22:00'))

    expect(drag(offMark, 'start', t('21:01')).start).toBe(t('21:00'))
    expect(drag(onMark, 'start', t('21:00')).start).toBe(t('20:55'))
  })

  it('never docks back onto a 0-minute original: 21:27–21:27, start to 21:20, end in to 21:25, then out again', () => {
    const shrunk = drag(drag(openLine(span('21:27', '21:27'), [], t('22:00')), 'start', t('21:20')), 'end', t('21:25'))

    expect(drag(shrunk, 'end', t('21:28')).end).toBe(t('21:30'))
  })

  it('passes 21:01 on the way: 21:01–21:01, its end dragged to 21:10, then its start back from 21:05', () => {
    const grown = drag(openLine(span('21:01', '21:01'), [], t('22:00')), 'end', t('21:10'))
    const held = grab(grown, 'start')
    const at = (time: number): number => (held ? dragTo(grown, held, time).start : 0)

    expect(grown.end).toBe(t('21:10'))
    expect([at(t('21:01') + 20_000), at(t('21:00') + 40_000)]).toEqual([t('21:00'), t('21:00')])
  })
})

describe('a forgotten entry is placed by its first click', () => {
  const gap = openGap(
    { from: t('11:40'), to: t('13:05') },
    [span('08:00', '11:40'), span('13:05', '16:00')],
    'p1',
    t('17:00'),
  )

  it('drops 30 minutes centred on 12:30, in its own colour, the view fitted to it', () => {
    const placed = place(gap, t('12:30'))

    expect(times(resultParts(placed))).toEqual(['12:15–12:45'])
    expect(colours(placed)).toEqual(['keep 12:15–12:45'])
    expect(placed.view.to - placed.view.from).toBeCloseTo((30 * 60_000) / 0.65)
  })

  it('slides from the wall for a click at 11:42 and takes in the janitor entry it touches, its handle at 08:00', () => {
    const placed = place(gap, t('11:42'))

    expect(times([{ from: placed.start, to: placed.end }])).toEqual(['08:00–12:10'])
    expect(times(resultParts(placed))).toEqual(['08:00–12:10'])
    expect(colours(placed)).toEqual(['keep 08:00–11:40', 'add 11:40–12:10'])
    expect(meetingPoints(placed)).toEqual([t('11:40')])
    expect(placed.view).toEqual(fittedView(placed))
  })

  it('takes in janitor 08:00–12:00 when placed at 12:15 against it: 08:00–12:30, 12:00–12:30 green', () => {
    const against = openGap({ from: t('12:00'), to: t('16:00') }, [span('08:00', '12:00')], 'p1', t('17:00'))
    const placed = place(against, t('12:15'))

    expect(placed.start).toBe(t('08:00'))
    expect(colours(placed)).toEqual(['keep 08:00–12:00', 'add 12:00–12:30'])
    expect(meetingPoints(placed)).toEqual([t('12:00')])
  })

  it('stops short of janitor work running since 13:00: a click at 12:50 gives 12:25–12:55', () => {
    const before = openGap({ from: t('11:00'), to: t('13:00') }, [live('13:00', '15:00')], 'p1', t('15:00'))

    expect(times(resultParts(place(before, t('12:50'))))).toEqual(['12:25–12:55'])
  })

  it('slides from the later wall for a click at 13:00: 12:35–13:05', () => {
    expect(times(resultParts(place(gap, t('13:00'))))).toEqual(['12:35–16:00'])
  })

  it('fills free time shorter than 30 minutes, joining both janitor entries into one on the line', () => {
    const short = openGap(
      { from: t('11:40'), to: t('12:00') },
      [span('08:00', '11:40'), span('12:00', '16:00')],
      'p1',
      t('17:00'),
    )
    const placed = place(short, t('11:50'))

    expect(times([{ from: placed.start, to: placed.end }])).toEqual(['08:00–16:00'])
    expect(times(resultParts(placed))).toEqual(['08:00–16:00'])
    expect(meetingPoints(placed)).toEqual([t('11:40'), t('12:00')])
  })

  it('turns back to its own colour once moved off the neighbour', () => {
    const moved = drag(place(gap, t('11:42')), 'start', t('11:50'))

    expect(colours(moved)).toEqual(['keep 11:50–12:10'])
  })

  it('places nothing inside an entry, and a second click does nothing', () => {
    const placed = place(gap, t('12:30'))

    expect(place(gap, t('09:00'))).toBe(gap)
    expect(place(placed, t('12:50'))).toBe(placed)
  })
})

describe('whatever is dragged, stepped or picked, the line keeps its rules', () => {
  /** The rules every state of the line keeps. Used after every move */
  function keepsItsRules(line: LineState): void {
    expect(line.end - line.start).toBeGreaterThanOrEqual(60_000)
    expect(line.end).toBeLessThanOrEqual(line.now)
    for (const wall of walls(line)) expect(wall.stop <= line.start || wall.start >= line.end).toBe(true)
    expect(keptMinutesOf(line)).toBeGreaterThanOrEqual(breakTotal(line))
    const shares = breakShares(line)
    expect(shares.reduce((sum, m) => sum + m, 0)).toBe(breakTotal(line))
    resultParts(line).forEach((part, i) =>
      expect(shares[i]).toBeLessThanOrEqual(Math.round((part.to - part.from) / 60_000)),
    )
    for (const joined of line.joinsBefore) expect(joined.stop).toBeGreaterThan(line.start)
    for (const joined of line.joinsAfter) expect(joined.start).toBeLessThan(line.end)
    if (line.running) expect(line.end).toBe(line.now)
    expect(line.running).toBe(line.entry.running === true)
    for (const joined of [...line.joinsBefore, ...line.joinsAfter]) expect(joined.running).not.toBe(true)
  }

  it(
    'never overlaps another entry, passes now, outgrows its break, trims a joined neighbour away or takes in a running one',
    () => {
      fc.assert(
        fc.property(
          DAY_OF_SPANS,
          fc.nat(),
          fc.boolean(),
          fc.integer({ min: 0, max: 120 }),
          fc.array(MOVE, { maxLength: 25 }),
          (entries, pick, running, after, moves) => {
            const chosen = entries[pick % entries.length]
            const last = entries[entries.length - 1]
            const runs = running && chosen === last
            const now = last.stop + after * 60_000
            const others = entries
              .filter((e) => e !== chosen)
              .map((e) => (e === last && running ? { ...e, stop: now, running: true } : e))
            const before = structuredClone(others)
            let line = openLine(chosen, others, now, runs)
            keepsItsRules(line)
            for (const m of moves) {
              line = applyMove(line, m)
              keepsItsRules(line)
            }
            expect(others).toEqual(before)
          },
        ),
        { numRuns: RUNS },
      )
    },
    Math.max(5000, RUNS),
  )
})
