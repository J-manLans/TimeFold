/**
 * An entry's tag and reason in words ("Entries remember how they were made"; "Every edit carries a reason"). "Visa alla"
 * and the report read the same ones.
 */

import { type Entry } from '$lib/modules/shared/record'

// ======================================
//                 API
// ======================================

/**
 * Whether an entry was edited or written by hand, not clicked. Used for the "e" tag in the lists and "rättad" in the
 * report; a clicked entry with only a reason is not
 */
export function isCorrected(entry: Entry): boolean {
  return entry.made !== 'clicked'
}

/**
 * An entry's reason as shown: "ändrad: …", "tillagd: …", or a clicked entry's alone. Used under its row in "Visa alla"
 * and the report's full lists
 * @returns empty with no reason
 */
export function reasonText(entry: Entry): string {
  return entry.reason ? `${REASON_PREFIX[entry.made]}${entry.reason}` : ''
}

// ======================================
//               Helpers
// ======================================

/** What a reason opens with, by how the entry was made */
const REASON_PREFIX: Record<Entry['made'], string> = { clicked: '', edited: 'ändrad: ', hand: 'tillagd: ' }
