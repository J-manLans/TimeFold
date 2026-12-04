/**
 * The data and the machine's settings on the disk, through the Rust half's commands (`rust/commands.rs`), lifted from
 * TimeFold (`src/lib/modules/shared/storage.ts`), where the data is the record. The only module that calls invoke. What
 * the data is, and its check on reading, is `data.ts`: the PLUG.
 */

import { invoke } from '@tauri-apps/api/core'
import {
  exportedText,
  exportName,
  localDay,
  readData as readRecord,
  readSettings,
  type Data as TimeRecord,
  type ReadResult,
  type Settings,
} from './data'

/** A day written YYYY-MM-DD */
type Day = string

// ======================================
//                 API
// ======================================

/**
 * Loads the record from the disk and checks it. Used once, when the app starts: null opens the welcome screen, a
 * problem opens the screen that names it, and a record opens the main screen.
 * @returns null when there is no record yet, otherwise the record or the problem with the file
 */
export async function loadRecord(): Promise<ReadResult | null> {
  const text = await invoke<string | null>('load_record')
  return text === null ? null : readRecord(text)
}

/**
 * Saves the record to the disk, safely, as readable JSON; it copies nothing. Used after every change: the first record
 * at onboarding, each start and stop, each correction, and a copy taken at recovery.
 */
export async function saveRecord(record: TimeRecord): Promise<void> {
  // Indented, so the file reads well if it is ever opened by hand
  await invoke('save_record', { json: JSON.stringify(record, null, 2) })
}

/**
 * Keeps the day's copy of the record as it stands on the disk, unless the day has one or it is the same as the newest
 * ("The record is one JSON file"). Used when the app starts, once the record has passed the check, so every copy is
 * readable.
 * @param now - the moment the app started, whose local date names the copy
 */
export async function copyRecord(now: Date = new Date()): Promise<void> {
  await invoke('copy_record', { today: localDay(now) })
}

/**
 * Copies the record into the copies folder now, whatever copies the day has, named by the local day and time. Used by
 * the import before it replaces the record ("Handover between machines"): 16:42 on 7 December is
 * record-2026-12-07_1642.
 */
export async function copyRecordNow(now: Date = new Date()): Promise<void> {
  const two = (n: number): string => String(n).padStart(2, '0')
  await invoke('copy_record_now', {
    stamp: `${localDay(now)}_${two(now.getHours())}${two(now.getMinutes())}`,
  })
}

/**
 * Exports the record as a handover file through the system's save dialog, opening in Downloads with the day and time as
 * its suggested name ("Handover between machines"). Used by "Exportera".
 * @returns whether it was saved; false when the dialog was cancelled
 */
export async function exportRecord(record: TimeRecord, now: Date = new Date()): Promise<boolean> {
  return invoke<boolean>('export_record', { json: exportedText(record, now), name: exportName(now) })
}

/**
 * A handover file picked in the system's open dialog, read and checked as a record. Used by "Importera", on the main
 * screen and at the first start.
 * @returns null when the dialog was cancelled, otherwise the record or the problem with the file
 */
export async function pickHandover(): Promise<ReadResult | null> {
  const text = await invoke<string | null>('pick_handover')
  return text === null ? null : readRecord(text)
}

/** The newest daily copy that can be read: its day and its record */
export interface Copy {
  day: Day
  record: TimeRecord
}

/**
 * Reads the newest daily copy and checks it. Used when the record cannot be read, to offer the copy ("A record that
 * cannot be read offers the newest copy").
 * @returns null when there is no copy, or the newest cannot be read as a record either
 */
export async function newestCopy(): Promise<Copy | null> {
  const found = await invoke<[Day, string] | null>('newest_copy')
  if (found === null) return null
  const [day, text] = found
  const result = readRecord(text)
  return result.ok ? { day, record: result.record } : null
}

/**
 * Loads this machine's settings. A file that is missing or cannot be read gives the defaults, with no error, since it
 * only holds such things as the theme. Used once, when the app starts.
 */
export async function loadSettings(): Promise<Settings> {
  try {
    return readSettings(await invoke<string | null>('load_settings'))
  } catch {
    return readSettings(null)
  }
}

/**
 * Saves this machine's settings, safely. Used after each change of them, such as a click on the theme button; the next
 * change after a broken file writes a sound one.
 */
export async function saveSettings(settings: Settings): Promise<void> {
  await invoke('save_settings', { json: JSON.stringify(settings, null, 2) })
}
