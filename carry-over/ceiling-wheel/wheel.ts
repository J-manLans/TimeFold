/**
 * The ceiling wheel's rules, lifted from TimeFold: the month it draws (`CeilingMonth`, from `counting.ts`), the
 * stretches it lights (`litRuns`, a helper inside TimeFold's `CeilingWheel.svelte`, moved here so it is tested), and its
 * figures as text (`hoursText` and `balanceText`, from `figures.ts`). In TimeFold a month's ceiling is the hours the
 * other work may take; the pieces are what each profile worked, in seconds, in the order worked.
 *
 * PLUG: the unit. Everything here takes seconds and shows hours and minutes ("42:00"). Another unit, such as kronor
 * against a monthly budget, changes `shownMinutes` (what rounds away), the two texts, and "AV … H" under the hours in
 * `WheelDrawing.svelte`.
 */

// === Types ===

/** A stretch of the month's work: whose it was and how long, in seconds. PLUG: TimeFold's `profile` is a profile's id */
export interface Piece {
  profile: string
  seconds: number
}

/** A month of the ceiling: its size, its own hours as pieces in the order worked, and their sum */
export interface CeilingMonth {
  ceiling: number
  pieces: Piece[]
  used: number
}

/** A stretch of the ring, from and to in seconds, lit or faded */
export interface Run {
  from: number
  to: number
  lit: boolean
}

// ======================================
//                 API
// ======================================

/**
 * The month's pieces up to `top`, lit where `lights` worked them, neighbours of the same kind joined. Used for what the
 * drawing lights: Dev's 2 h then Org's 1 h, lighting Dev, gives a lit 0–2 h and a faded 2–3 h.
 * @param top - how far the ring is drawn, in seconds: the hours shown, at most two laps
 */
export function litRuns(pieces: Piece[], top: number, lights: string): Run[] {
  const runs: Run[] = []
  let at = 0
  for (const piece of pieces) {
    const from = at
    const to = Math.min(at + piece.seconds, top)
    const lit = piece.profile === lights
    at += piece.seconds
    if (to <= from) continue
    const last = runs[runs.length - 1]
    if (last?.lit === lit) last.to = to
    else runs.push({ from, to, lit })
  }
  return runs
}

/** Hours and minutes with no sign, never below 0. Used for the hours in the wheel and the ceiling: 42:00 */
export function hoursText(seconds: number): string {
  const minutes = Math.max(0, shownMinutes(seconds))
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

/** Signed hours and minutes, as the trend under the wheel shows: −3:00, +5:00, 0:00 */
export function balanceText(seconds: number): string {
  const minutes = shownMinutes(seconds)
  const sign = minutes < 0 ? '−' : minutes > 0 ? '+' : ''
  const size = Math.abs(minutes)
  return `${sign}${Math.floor(size / 60)}:${String(size % 60).padStart(2, '0')}`
}

/**
 * Seconds as the whole minutes shown, still in seconds, so the wheel passes its ceiling exactly when its number does:
 * 34:39:20 is 34:39:00. Used for the hours the wheel counts to
 */
export function shownSeconds(seconds: number): number {
  return shownMinutes(seconds) * 60
}

// ======================================
//               Helpers
// ======================================

/** Seconds as the whole minutes shown, a half minute away from zero: 3:31:30 is 3:32 */
function shownMinutes(seconds: number): number {
  return Math.sign(seconds) * Math.round(Math.abs(seconds) / 60)
}
