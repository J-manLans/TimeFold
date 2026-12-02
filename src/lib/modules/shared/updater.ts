/**
 * The updater ("The app reaches each machine as an installer from a GitHub release"): the newest published release
 * looked for, its installer fetched, checked against the signing key's public half and installed, and the app started
 * again; and the words the menu's locked panel shows at each step. The release found is held here between the look at
 * start and "Installera".
 */

import { relaunch } from '@tauri-apps/plugin-process'
import { check, type Update } from '@tauri-apps/plugin-updater'

// === Types ===

/** Where the update stands on the panel: offered, fetching and installing, starting again, or failed */
export type UpdateStep = 'offer' | 'fetching' | 'restarting' | 'failed'

/** The update's panel: its step, and whether a record from a newer version waits on it, so there is nothing to go back to */
export interface UpdatePanel {
  step: UpdateStep
  /** The version found, such as "0.6.0"; empty until one is found */
  version: string
  /** The version running, such as "0.5.1" */
  installed: string
  forNewer: boolean
}

/** A newer release, as the panel offers it */
export interface Found {
  version: string
  installed: string
}

/** What the panel shows at a step: its heading, its line, its main button, "Senare" or not, and its quiet note */
export interface UpdateWords {
  title: string
  line: string
  main: string
  later: boolean
  note: string
}

// === Constants ===

/**
 * How long the look waits for GitHub, in milliseconds: on a network that hangs, the look gives up, so the panel shows
 * just after start or not at all, never in the middle of the work
 */
export const LOOK_LIMIT = 10_000

// === State ===

/** The release found at the last look, installed by "Installera" without looking again */
let found: Update | null = null

// === API ===

/**
 * The newest published release, when it is newer than this one; null when it is not, or when the look fails, as with
 * no network, so nothing is offered. Used by the app once it has opened on its record
 */
export async function findUpdate(): Promise<Found | null> {
  try {
    found = await check({ timeout: LOOK_LIMIT })
  } catch (error) {
    console.error('Could not look for an update', error)
    found = null
  }
  return found === null ? null : { version: found.version, installed: found.currentVersion }
}

/**
 * The newer release fetched, its signature checked and installed, looking for it first when no look has found it, as
 * for a record from a newer version. On Windows the installer closes the app and starts the new one, so this never
 * returns there. Used by "Installera"
 * @returns whether it was installed; false when none was found, or the download, the signature or the install failed
 */
export async function installUpdate(): Promise<boolean> {
  try {
    const update = found ?? (await check({ timeout: LOOK_LIMIT }))
    if (update === null) return false
    await update.downloadAndInstall()
    return true
  } catch (error) {
    console.error('The update could not be installed', error)
    return false
  }
}

/** The app started again, as the new version, once it is installed. Used after `installUpdate` on Linux */
export async function restart(): Promise<void> {
  await relaunch()
}

/** The panel's words at its step. Used by the recovery screen, which the update shares */
export function updateWords(panel: UpdatePanel): UpdateWords {
  switch (panel.step) {
    case 'offer':
      return {
        title: 'Ny version',
        line: `TimeFold ${panel.version} finns.`,
        main: 'Installera',
        later: true,
        note: `Du har ${panel.installed}.`,
      }
    case 'fetching':
      return { title: 'Ny version', line: 'Hämtar…', main: '', later: false, note: '' }
    case 'restarting':
      return { title: 'Ny version', line: 'Startar om…', main: '', later: false, note: '' }
    case 'failed':
      return panel.forNewer
        ? {
            title: 'Uppdateringen kunde inte installeras.',
            line: 'Kontrollera att datorn är ansluten till internet.',
            main: 'Försök igen',
            later: false,
            note: '',
          }
        : {
            title: 'Uppdateringen kunde inte installeras.',
            line: 'Den här versionen fortsätter som förut.',
            main: 'Stäng',
            later: false,
            note: '',
          }
  }
}
