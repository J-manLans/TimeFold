import { relaunch } from '@tauri-apps/plugin-process'
import { check, type Update } from '@tauri-apps/plugin-updater'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  findUpdate,
  installUpdate,
  LOOK_LIMIT,
  restart,
  updateWords,
  type UpdatePanel,
} from '$lib/modules/shared/updater'

// === Stand-ins ===

// The plugins only work inside the app window; here they play the updater and the restart
vi.mock('@tauri-apps/plugin-updater', () => ({ check: vi.fn() }))
vi.mock('@tauri-apps/plugin-process', () => ({ relaunch: vi.fn() }))
const look = vi.mocked(check)

/** A release the look finds, whose install succeeds unless told otherwise */
function release(version: string, install = vi.fn().mockResolvedValue(undefined)): Update {
  return { version, currentVersion: '0.5.1', downloadAndInstall: install } as unknown as Update
}

/** The panel at a step, for 0.6.0 found while 0.5.1 runs */
function panel(step: UpdatePanel['step'], forNewer = false): UpdatePanel {
  return { step, version: '0.6.0', installed: '0.5.1', forNewer }
}

beforeEach(async () => {
  look.mockReset()
  vi.mocked(relaunch).mockReset()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  // Each test starts with nothing found
  look.mockResolvedValue(null)
  await findUpdate()
  look.mockReset()
})

// === Tests ===

describe('a newer published release is offered', () => {
  it('gives the version found and the one running', async () => {
    look.mockResolvedValue(release('0.6.0'))

    expect(await findUpdate()).toEqual({ version: '0.6.0', installed: '0.5.1' })
  })

  it('gives nothing when the newest release is this one', async () => {
    look.mockResolvedValue(null)

    expect(await findUpdate()).toBeNull()
  })

  it('gives nothing when the look fails, as offline', async () => {
    look.mockRejectedValue(new Error('network'))

    expect(await findUpdate()).toBeNull()
  })

  it('gives up after ten seconds on a network that hangs', async () => {
    look.mockResolvedValue(null)

    await findUpdate()

    expect(LOOK_LIMIT).toBe(10_000)
    expect(look).toHaveBeenCalledWith({ timeout: LOOK_LIMIT })
  })
})

describe('"Installera" installs the release found', () => {
  it('installs the one found at start without looking again', async () => {
    const install = vi.fn().mockResolvedValue(undefined)
    look.mockResolvedValue(release('0.6.0', install))
    await findUpdate()
    look.mockClear()

    expect(await installUpdate()).toBe(true)
    expect(install).toHaveBeenCalledOnce()
    expect(look).not.toHaveBeenCalled()
  })

  it('looks first when nothing was found, as for a record from a newer version', async () => {
    const install = vi.fn().mockResolvedValue(undefined)
    look.mockResolvedValue(release('0.6.0', install))

    expect(await installUpdate()).toBe(true)
    expect(install).toHaveBeenCalledOnce()
  })

  it('fails when no newer release is found', async () => {
    look.mockResolvedValue(null)

    expect(await installUpdate()).toBe(false)
  })

  it('fails when the look fails, as offline', async () => {
    look.mockRejectedValue(new Error('network'))

    expect(await installUpdate()).toBe(false)
  })

  it('fails when the download, the signature or the install fails', async () => {
    look.mockResolvedValue(release('0.6.0', vi.fn().mockRejectedValue(new Error('signature'))))

    expect(await installUpdate()).toBe(false)
  })
})

describe('the app starts again once installed', () => {
  it('relaunches', async () => {
    await restart()

    expect(relaunch).toHaveBeenCalledOnce()
  })
})

describe('the panel says each step', () => {
  it('offers the version found, with "Senare", and names the one running in its note', () => {
    expect(updateWords(panel('offer'))).toEqual({
      title: 'Ny version',
      line: 'TimeFold 0.6.0 finns.',
      main: 'Installera',
      later: true,
      note: 'Du har 0.5.1.',
    })
  })

  it('has no buttons while it fetches and restarts', () => {
    expect(updateWords(panel('fetching'))).toMatchObject({ line: 'Hämtar…', main: '', later: false })
    expect(updateWords(panel('restarting'))).toMatchObject({ line: 'Startar om…', main: '', later: false })
  })

  it('says a failure leaves this version working, with "Stäng"', () => {
    expect(updateWords(panel('failed'))).toEqual({
      title: 'Uppdateringen kunde inte installeras.',
      line: 'Den här versionen fortsätter som förut.',
      main: 'Stäng',
      later: false,
      note: '',
    })
  })

  it('offers to try again when a newer record waits on it, since there is nothing to go back to', () => {
    expect(updateWords(panel('failed', true))).toMatchObject({
      line: 'Kontrollera att datorn är ansluten till internet.',
      main: 'Försök igen',
      later: false,
    })
  })
})
