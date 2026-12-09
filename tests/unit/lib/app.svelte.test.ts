import { beforeEach, describe, expect, it, vi } from 'vitest'
import { localDay } from '$lib/modules/shared/counting'
import { openLine, stepHandle } from '$lib/modules/edit/line'
import { compareRecords, NO_PICKS } from '$lib/modules/shared/handover'
import { freshRecord, toTimestamp, type Entry, type TimeRecord } from '$lib/modules/shared/record'
import { saveRecord } from '$lib/modules/shared/storage'

// === Stand-ins ===

// The app's state reads the computer's theme and motion as it is made, and the undo its time from the page's styles;
// here there is no page
vi.hoisted(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {} }))
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
  vi.stubGlobal('document', { documentElement: {} })
})

// The disk, played here: every save resolves, and is seen
vi.mock('$lib/modules/shared/storage', () => ({
  copyRecord: vi.fn(async () => {}),
  copyRecordNow: vi.fn(async () => {}),
  exportRecord: vi.fn(async () => true),
  loadRecord: vi.fn(async () => null),
  loadSettings: vi.fn(async () => ({})),
  newestCopy: vi.fn(async () => null),
  pickHandover: vi.fn(async () => null),
  saveRecord: vi.fn(async () => {}),
  saveSettings: vi.fn(async () => {}),
}))
const saved = vi.mocked(saveRecord)

const { app } = await import('$lib/app.svelte')

// === Constants ===

const HOUR = 3_600_000

// === Helpers ===

/** An entry of the janitor from `from` to `to`, null while it runs */
function entry(id: string, from: number, to: number | null): Entry {
  const stop = to === null ? null : toTimestamp(new Date(to))
  return { id, profile: 'p1', start: toTimestamp(new Date(from)), stop, made: 'clicked', breakMinutes: 0 }
}

/**
 * A record of the janitor, started a month ago, with yesterday's two hours and a second profile with no hours; running
 * gives it an entry started two hours ago
 */
function record({ running = false } = {}): TimeRecord {
  const now = Date.now()
  const fresh = freshRecord('Vaktmästare', 0, localDay(now - 30 * 24 * HOUR))
  const yesterday = now - 24 * HOUR
  const entries = [entry('e1', yesterday - 2 * HOUR, yesterday)]
  if (running) entries.push(entry('e2', now - 2 * HOUR, null))
  const other = { id: 'p2', name: 'Utveckling', hue: 285, base: '#a99cf0' }
  return { ...fresh, profiles: [...fresh.profiles, other], entries }
}

/** The app ready on `start`, with the janitor on screen and nothing open */
function ready(start: TimeRecord): void {
  app.phase = 'ready'
  app.record = start
  app.onScreen = 'p1'
  app.editing = null
  app.importing = null
  app.lastClick = null
  app.panel = null
  app.recovery = null
}

beforeEach(() => {
  saved.mockClear()
})

// === Tests ===

describe('every action that changes the record saves it, as it now stands', () => {
  const actions: [string, () => Promise<void>][] = [
    ['the start/stop button', () => app.press()],
    ['"Stoppa" on a running entry from an earlier day', () => (ready(record({ running: true })), app.stopLate())],
    [
      'a break added to the running entry',
      async () => (ready(record({ running: true })), void (await app.setBreak(10))),
    ],
    ['a flex day marked', () => app.toggleFlexDay(localDay(Date.now() + 7 * 24 * HOUR), true)],
    [
      'an edit saved',
      () => {
        const [yesterday] = app.record?.entries ?? []
        const span = { ...yesterday, start: Date.parse(yesterday.start), stop: Date.parse(yesterday.stop ?? '') }
        return app.saveEdit(stepHandle(openLine(span, [], Date.now()), 'start', -1), 'Glömd start')
      },
    ],
    ['an entry deleted', () => ((app.editing = { entryId: 'e1', gap: null, stacked: false }), app.deleteEdited())],
    ['a setting changed', () => app.saveSettings({ ...(app.record as TimeRecord), autoPrune: false })],
    ['a profile taken away', () => app.takeAwayProfile('p2')],
    ['a prune asked for', () => app.pruneNow()],
    [
      'an import kept',
      () => {
        const file = { ...record(), entries: [] }
        app.importing = {
          kind: 'asking',
          file,
          comparison: compareRecords(app.record as TimeRecord, file),
          picks: NO_PICKS,
        }
        return app.replaceWithImport()
      },
    ],
    ['a click undone', async () => (await app.press(), saved.mockClear(), await app.undo())],
    [
      'the first start finished',
      () => (
        (app.panel = { ending: false, frosted: false, folded: false, sweeping: false, letter: false }),
        app.finishStart('Kim', 'Vaktmästare')
      ),
    ],
    [
      'the copy kept after a record that could not be read',
      () => {
        app.recovery = 'copy'
        app.panel = { ending: false, frosted: false, folded: false, sweeping: false, letter: false }
        return app.useCopy()
      },
    ],
  ]

  it.each(actions)('saves after %s', async (_, act) => {
    ready(record())
    await act()

    expect(saved).toHaveBeenCalledTimes(1)
    expect(saved).toHaveBeenLastCalledWith(app.record)
  })
})

describe('a save that fails is not swallowed', () => {
  it('fails the action that asked for it', async () => {
    ready(record())
    saved.mockRejectedValueOnce(new Error('disk full'))

    await expect(app.press()).rejects.toThrow('disk full')
  })
})
