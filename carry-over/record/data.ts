/**
 * PLUG: the project's data. Everything here stands in for what TimeFold's record is and how it is checked
 * (`src/lib/modules/shared/record.ts`, `handover.ts` and `menu/settings.ts`), so `storage.ts` works as it is: a JSON
 * object passes, anything else is named as a problem. A project replaces each with its own data's type, its check on
 * reading, the name and text of an export, and its settings.
 */

// === Types ===

/** The data kept in the file. PLUG: TimeFold's is `TimeRecord`, with its entries, profiles and opening figures */
export type Data = Record<string, unknown>

/**
 * What is wrong with a file that cannot be read as the data. PLUG: TimeFold also names a file from a newer version and
 * where a file's shape breaks
 */
export type Problem = { kind: 'not-json'; detail: string } | { kind: 'not-a-record' }

/** The data read from a file, or what is wrong with it */
export type ReadResult = { ok: true; record: Data } | { ok: false; problem: Problem }

/** This machine's own settings, never exported. PLUG: TimeFold's hold the theme, the motion and the zoom */
export type Settings = Record<string, unknown>

// ======================================
//                 API
// ======================================

/**
 * The data in a file's text, or the problem with it. PLUG: the check on reading; TimeFold's checks every field and its
 * version. Used by every read: '{"cows": 256}' is a record here, '{"broken' is not JSON
 */
export function readData(text: string): ReadResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch (error) {
    return { ok: false, problem: { kind: 'not-json', detail: error instanceof Error ? error.message : String(error) } }
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, problem: { kind: 'not-a-record' } }
  }
  return { ok: true, record: data as Data }
}

/**
 * The text of an export: the data with the moment it was made. Used by `exportData`. PLUG: what an export carries
 */
export function exportedText(data: Data, now: Date): string {
  return JSON.stringify({ ...data, exported: now.toISOString() }, null, 2)
}

/**
 * The name the save dialog suggests: the day and the time, a dot for the colon Windows refuses in a name. PLUG: the
 * project's name; TimeFold's is "TimeFold 2026-12-07 16.42.json"
 */
export function exportName(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `Export ${localDay(now)} ${two(now.getHours())}.${two(now.getMinutes())}.json`
}

/**
 * The settings in a settings file's text, or none when it is missing or cannot be read: a broken settings file only
 * costs the settings. PLUG: TimeFold reads each setting apart and gives its default
 */
export function readSettings(text: string | null): Settings {
  if (text === null) return {}
  try {
    const parsed: unknown = JSON.parse(text)
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? (parsed as Settings) : {}
  } catch {
    return {}
  }
}

/** The day a moment falls on, on this machine's calendar, YYYY-MM-DD. Used for the copies' and the export's names */
export function localDay(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}
