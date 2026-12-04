/**
 * The app's state while it runs: the record in memory, the machine's theme and motion, and the actions that change them
 * and save them. Components read it and call its actions; nothing else changes the record. Svelte's $state makes every
 * component that reads a field follow it when it changes.
 */

import { setBreak, type BreakRefusal } from '$lib/modules/controls/breaks'
import {
  press,
  runningSinceEarlierDay,
  stopRunning,
  undo,
  type Click,
  type LateKept,
} from '$lib/modules/controls/clock'
import { localDay } from '$lib/modules/shared/counting'
import {
  freshRecord,
  recoveryFor,
  type Day,
  type Entry,
  type Problem,
  type Recovery,
  type TimeRecord,
} from '$lib/modules/shared/record'
import { deleteEntry, savedEntryId, saveLine } from '$lib/modules/edit/edit'
import { learnReason } from '$lib/modules/edit/reasons'
import { activeProfiles, openingProfile, removeProfile } from '$lib/modules/shared/profiles'
import { autoPrune, prune } from '$lib/modules/controls/prune'
import { firstOfNextMonth } from '$lib/modules/menu/workTime'
import { type LineState, type View } from '$lib/modules/edit/line'
import { toggleFlexDay } from '$lib/modules/menu/flexDays'
import {
  nextMotion,
  nextTheme,
  shownMotion,
  shownTheme,
  type Motion,
  type ShownMotion,
  type ShownTheme,
  type Theme,
} from '$lib/modules/menu/settings'
import { compareRecords, importRecord, NO_PICKS, type Comparison, type Picks } from '$lib/modules/shared/handover'
import {
  copyRecord,
  copyRecordNow,
  exportRecord,
  loadRecord,
  pickHandover,
  loadSettings,
  newestCopy,
  saveRecord,
  saveSettings,
  type Copy,
} from '$lib/modules/shared/storage'
import { findUpdate, installUpdate, restart, type Found, type UpdatePanel } from '$lib/modules/shared/updater'

import { monthReport, type Report } from '$lib/modules/report/report'
import {
  applyZoom,
  fittingZoom,
  roomOnScreen,
  zoomAfter,
  zoomKey,
  type Room,
  type ZoomKey,
} from '$lib/modules/shared/zoom'

// ======================================
//                 API
// ======================================

/** Where the app is: loading, waiting for a fresh start, stopped by a file it cannot read, or ready to clock */
export type Phase = 'loading' | 'welcome' | 'problem' | 'ready'

/** The key of "Ny profil"'s name field among the menu's values, so the menu can open it when "Skapa ny profil" asks */
export const NEW_PROFILE = 'new-profile'

/**
 * The menu's panel locked open over the controls side, for the first start's onboarding ("A first install starts
 * fresh or imports") or a record that cannot be read ("A record that cannot be read offers the newest copy"), and its
 * ending step by step: the answer given, the panel turned to frost, folded into its button, and at the first start
 * the light sweeping across the buttons and the letter arriving
 */
export interface LockedPanel {
  ending: boolean
  frosted: boolean
  folded: boolean
  sweeping: boolean
  letter: boolean
}

/**
 * The handover's popup while it is open ("Handover between machines"): a file to import and its lists with the owner's
 * picks, the reason a file is refused, one that is not a record or of a newer version, or an export that was not saved
 */
export type Importing =
  | { kind: 'asking'; file: TimeRecord; comparison: Comparison; picks: Picks }
  | { kind: 'refused'; why: 'not-a-record' | 'newer' }
  | { kind: 'not-saved' }

/**
 * What the edit popup has open: an entry chosen from a list, or the gap a forgotten entry is written in, and whether it
 * opened over "Visa alla" ("Editing an entry on its line")
 */
export interface Editing {
  entryId: string | null
  gap: View | null
  stacked: boolean
}

/**
 * The computer's reduced-motion setting, which the motion follows while it is "System". Above the class, since its
 * fields read it when `app` is made
 */
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

class AppState {
  // === State ===

  phase = $state<Phase>('loading')
  record = $state<TimeRecord | null>(null)
  /** Why the record could not be read, while `phase` is 'problem' */
  problem = $state<Problem | null>(null)
  /** What the screen for a record that cannot be read offers, while `phase` is 'problem' */
  recovery = $state<Recovery | null>(null)
  /** The day of the copy it offers, whose record the dashboard shows meanwhile */
  copyDay = $state<Day | null>(null)
  /** The step the onboarding opens on: its two buttons, or its balance after the recovery screen's "Starta nytt" */
  onboardingFrom = $state<'choice' | 'balance'>('choice')
  /** The profile on screen, whose button the start/stop is */
  onScreen = $state('p1')
  /** Whether the profile popup is open ("One start/stop button and a profile list") */
  profilesOpen = $state(false)
  /** Set when "Skapa ny profil" asks for the menu on Profiler with the name field ready; the menu clears it once there */
  newProfileAsked = $state(false)
  /** The menu's one value open for editing, by its own key, or null: "Ändra" on another drops the open one */
  openValue = $state<string | null>(null)
  /** The profile whose colour picker is open, whose colours the wheel wears meanwhile, or null */
  picking = $state<string | null>(null)
  /** "Inte nu" on the prune line: the day it comes back, kept with the machine's settings, or null */
  pruneLater = $state<Day | null>(null)
  /** The profile on screen when the app last closed, from the machine's settings */
  #kept: string | undefined = undefined
  /** The day the automatic prune last ran, from the machine's settings */
  #prunedOn: Day | undefined = undefined
  /** The entry "Fortfarande igång" was answered for and the day, from the machine's settings */
  #lateKept: LateKept | undefined = undefined
  /** The zoom last chosen with the keys, kept with the machine's settings; what shows may be less, to fit the screen */
  #zoomKept = 1
  /** The zoom on screen: the one kept, stepped down as far as the screen needs */
  #zoom = 1
  /** The last click, for the undo; kept only while the app runs, never in the record */
  lastClick = $state<Click | null>(null)
  /** This machine's theme, from its settings file */
  theme = $state<Theme>('system')
  /** Whether the computer asks for the dark theme, which "System" follows */
  systemDark = $state(matchMedia('(prefers-color-scheme: dark)').matches)
  /** This machine's motion, from its settings file */
  motion = $state<Motion>('system')
  /** Whether the computer asks for reduced motion, which "System" follows */
  systemStill = $state(matchMedia(REDUCED_MOTION).matches)
  /**
   * The entry found running from an earlier day when the app opened, for its popup; null once answered, or when none
   * was ("A running entry from an earlier day asks")
   */
  late = $state<Entry | null>(null)
  /** The menu's panel while it is locked open, at the first start, a record that cannot be read or an update */
  panel = $state<LockedPanel | null>(null)
  /** The update on the locked panel, from its offer to its end, or null when none shows */
  update = $state<UpdatePanel | null>(null)
  /** A newer release found at start, held until the popup for a running entry from an earlier day is answered */
  #offered: Found | null = null
  /** The edit popup's entry or gap, while it is open */
  editing = $state<Editing | null>(null)
  /** The entry a save from "Visa alla" left outlined there, until another row opens or the list closes */
  savedId = $state<string | null>(null)
  /** Whether the sides stack, the dashboard over the controls ("A narrow window stacks the dashboard over the controls") */
  stacked = $state(false)
  /** The handover's popup while it is open, or null */
  importing = $state<Importing | null>(null)
  /** The month chosen in the Rapport tab, by its 1st, or null for the one it opens on; the menu clears it on closing */
  reportMonth = $state<Day | null>(null)
  /** The report last asked for, laid out off screen for the print dialog, or null before any */
  report = $state.raw<Report | null>(null)

  /** The theme in force on screen */
  shownTheme: ShownTheme = $derived(shownTheme(this.theme, this.systemDark))
  /** The motion in force: Animerat ('on') or Stilla ('off') */
  shownMotion: ShownMotion = $derived(shownMotion(this.motion, this.systemStill))
  /** Whether the app is in Stilla, where nothing moves ("Motion can be switched off in the app") */
  still: boolean = $derived(this.shownMotion === 'off')
  /** The entry that runs, if any; at most one does */
  running: Entry | null = $derived(this.record?.entries.find((e) => e.stop === null) ?? null)

  // === Init ===

  /**
   * Loads the machine's theme and the record, and decides where the app starts. Used once, when the app starts: no
   * record opens the onboarding, on a fresh record kept only in memory until it is finished; a broken one the problem
   * screen.
   */
  async load(): Promise<void> {
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => (this.systemDark = e.matches))
    matchMedia(REDUCED_MOTION).addEventListener('change', (e) => {
      this.systemStill = e.matches
      this.#applyMotion(this.motion)
    })
    this.#applyMotion(this.motion)
    addEventListener('keydown', (event) => {
      const key = zoomKey(event)
      if (key === null) return
      event.preventDefault()
      void this.zoomBy(key)
    })
    const settings = await loadSettings()
    this.#applyTheme(settings.theme)
    this.#applyMotion(settings.motion)
    this.#zoomKept = settings.zoom ?? 1
    await this.#showZoom(true)
    this.pruneLater = settings.pruneLater ?? null
    this.#kept = settings.onScreen
    this.#prunedOn = settings.prunedOn
    this.#lateKept = settings.lateKept
    const result = await loadRecord()
    if (result === null) {
      this.record = freshRecord('', 0, localDay(Date.now()))
      this.onScreen = this.record.profiles[0].id
      this.panel = { ...PANEL_OPEN }
      this.phase = 'welcome'
      return
    }
    if (!result.ok) {
      const copy = await readNewestCopy()
      this.problem = result.problem
      this.recovery = recoveryFor(result.problem, copy !== null)
      this.copyDay = this.recovery === 'copy' && copy !== null ? copy.day : null
      // The dashboard shows the copy it offers, or nothing
      this.record = this.recovery === 'copy' && copy !== null ? copy.record : freshRecord('', 0, localDay(Date.now()))
      // On the copy, the running profile or the one kept from the last close, as at any opening
      this.onScreen = openingProfile(this.record, this.#kept)
      this.panel = { ...PANEL_OPEN }
      this.phase = 'problem'
      return
    }
    this.#ready(result.record)
    void this.#lookForUpdate()
    // The day's copy, from the file that has just passed the check; a copy that fails does not stop the app, but then
    // nothing is pruned, since the copy is the prune's safety
    try {
      await copyRecord()
    } catch (error) {
      console.error('The daily copy could not be made', error)
      return
    }
    await this.#pruneOnFirstStart()
  }

  // === API ===

  /** The start/stop button pressed for the profile on screen. Used by the button: starts, stops or switches, then saves */
  async press(): Promise<void> {
    if (this.record === null) return
    const done = press(this.record, this.onScreen, new Date())
    this.record = done.record
    this.lastClick = done.click
    await saveRecord(done.record)
  }

  /**
   * The popup's "Stoppa": the running entry stops as the start/stop button stops it, whichever profile is on screen,
   * and can be undone; the popup closes. Used by the popup for a running entry from an earlier day
   */
  async stopLate(): Promise<void> {
    this.late = null
    this.#offerUpdate()
    if (this.record === null) return
    const done = stopRunning(this.record, new Date())
    if (done.click === null) return
    this.record = done.record
    this.lastClick = done.click
    await saveRecord(done.record)
  }

  /**
   * The popup's "Fortfarande igång": the entry runs on and the popup closes, the answer kept with the machine for that
   * entry until the date changes. Used by the popup
   */
  keepLate(): void {
    if (this.late) this.#lateKept = { entry: this.late.id, day: localDay(Date.now()) }
    this.late = null
    this.#offerUpdate()
    void this.#saveMachine()
  }

  /**
   * The running entry of the profile on screen given a whole break of `minutes`, which the undo can take back, then
   * saved. Used by "Lägg till paus" on Enter
   * @returns why it was refused, or null once set
   */
  async setBreak(minutes: number): Promise<BreakRefusal | null> {
    if (this.record === null) return 'nothing-runs'
    const done = setBreak(this.record, this.onScreen, minutes, new Date())
    if (!done.ok) return done.why
    this.record = done.record
    this.lastClick = done.click
    await saveRecord(done.record)
    return null
  }

  /**
   * A day clicked in the flex-day calendar: marked as a flex day, or unmarked, and saved; the balance on screen follows
   * at once. A weekend, or a day gone by while the padlock is shut, is left as it is. Used by each day in the calendar
   * @param unlocked - whether the calendar's padlock is open
   */
  async toggleFlexDay(day: Day, unlocked: boolean): Promise<void> {
    if (this.record === null) return
    const done = toggleFlexDay(this.record, day, localDay(Date.now()), unlocked)
    if (!done.ok) return
    this.record = done.record
    await saveRecord(done.record)
  }

  /**
   * An entry chosen from a list opens in the edit popup; the last click can no longer be undone, whether the edit is
   * saved or not ("The last click can be undone for a few seconds"). Used by every row: from "Senaste" alone, from
   * "Visa alla" stacked on the list
   */
  openEdit(entryId: string, stacked: boolean): void {
    this.lastClick = null
    this.savedId = null
    this.editing = { entryId, gap: null, stacked }
  }

  /** A gap's "+" in "Visa alla" opens the edit popup on it, for a forgotten entry, the undo put out. Used by the gaps */
  openGap(gap: View): void {
    this.lastClick = null
    this.savedId = null
    this.editing = { entryId: null, gap, stacked: true }
  }

  /** The edit popup closes, nothing saved. Used by "Avbryt", Esc and a click outside */
  closeEdit(): void {
    this.editing = null
  }

  /**
   * The edit confirmed: what the line shows goes into the record with its reason, and is saved; the popup closes. From
   * "Visa alla", the saved entry's row stays outlined there. Used by "Spara"
   */
  async saveEdit(line: LineState, reason: string): Promise<void> {
    if (this.record === null) return
    const before = this.record
    // A typed reason is counted, and joins the list on its third writing ("Every edit carries a reason")
    this.record = learnReason(saveLine(before, line, reason), reason)
    this.savedId = this.editing?.stacked ? savedEntryId(before, this.record, line) : null
    this.editing = null
    await saveRecord(this.record)
  }

  /** The entry being edited deleted and saved; the popup closes. Used by "Ta bort" on its second click */
  async deleteEdited(): Promise<void> {
    const id = this.editing?.entryId
    if (this.record === null || !id) return
    this.record = deleteEntry(this.record, id)
    this.editing = null
    await saveRecord(this.record)
  }

  /**
   * A record changed in the menu put in place and saved: a setting from a date, a profile made, renamed, archived,
   * deleted or brought back, or a reason changed under its pen
   */
  async saveSettings(record: TimeRecord): Promise<void> {
    this.record = record
    await saveRecord(record)
  }

  /**
   * "Skapa rapport": the month's report worked out from the record as it is now, and handed to `Report`, which opens the
   * print dialog ("The report is a PDF"). It changes nothing, so it works while a job runs. It stays until the next one,
   * since the webview may still read the page after the dialog opens. Used by the Rapport tab
   */
  makeReport(month: Day): void {
    if (this.record === null) return
    this.report = monthReport(this.record, month, localDay(Date.now()))
  }

  /**
   * A profile archived, or deleted for good when it has no hours, and saved; the screen moves to the first profile in
   * use if it was on it ("A profile with hours is archived, one without is deleted"). Used on the second click of
   * "Arkivera" or "Ta bort"
   */
  async takeAwayProfile(id: string): Promise<void> {
    if (this.record === null) return
    const record = removeProfile(this.record, id)
    if (this.onScreen === id) {
      this.onScreen = activeProfiles(record)[0]?.id ?? this.onScreen
      void this.#saveMachine()
    }
    await this.saveSettings(record)
  }

  /**
   * The history older than three years pruned and saved, after the day's copy is made sure of ("Old history is pruned
   * past three years"). Used by "Rensa" on its second click, while the automatic prune is off
   */
  async pruneNow(): Promise<void> {
    if (this.record === null) return
    await copyRecord()
    this.record = prune(this.record, localDay(Date.now()))
    await saveRecord(this.record)
  }

  /** "Inte nu": the prune line hidden until the first of next month, kept with the machine's settings */
  async pruneLaterOn(): Promise<void> {
    this.pruneLater = firstOfNextMonth(localDay(Date.now()))
    await this.#saveMachine()
  }

  /**
   * A profile put on screen and the popup closed; a running entry goes on. It is kept with the machine, so the app
   * opens on it next time when nothing runs. Used by a row of the profile popup
   */
  pickProfile(id: string): void {
    this.onScreen = id
    this.profilesOpen = false
    void this.#saveMachine()
  }

  /** The popup closed and the menu asked to open on Profiler with "Ny profil" ready. Used by "Skapa ny profil" */
  askNewProfile(): void {
    this.profilesOpen = false
    this.newProfileAsked = true
  }

  /**
   * "Exportera": the record written as a handover file through the save dialog ("Handover between machines"). A file
   * saved and a cancelled dialog show nothing; a file that could not be saved opens the popup, which says so. Used by
   * the button, greyed out while any job runs
   */
  async exportNow(): Promise<void> {
    if (this.record === null || this.running !== null) return
    try {
      await exportRecord(this.record)
    } catch (error) {
      console.error('The export could not be saved', error)
      this.importing = { kind: 'not-saved' }
    }
  }

  /**
   * "Importera": a handover file picked and read. On the main screen the popup opens on its lists, or on why the file
   * is refused; at the first start or on the recovery screen, where there is nothing to keep, the file becomes the
   * record at once ("A first install starts fresh or imports"). Used by every "Importera"
   * @returns whether the file became the record at once, so the locked panel's ending may play
   */
  async startImport(): Promise<boolean> {
    if (this.running !== null) return false
    const read = await pickHandover()
    if (read === null) return false
    if (!read.ok) {
      this.importing = { kind: 'refused', why: read.problem.kind === 'newer-version' ? 'newer' : 'not-a-record' }
      return false
    }
    if (this.phase !== 'ready' || this.record === null) {
      await this.#takeWhole(read.record)
      return true
    }
    this.importing = {
      kind: 'asking',
      file: read.record,
      comparison: compareRecords(this.record, read.record),
      picks: NO_PICKS,
    }
    return false
  }

  /** The owner's picks in the import's popup changed. Used by its checkboxes and picks */
  setPicks(picks: Picks): void {
    if (this.importing?.kind === 'asking') this.importing = { ...this.importing, picks }
  }

  /**
   * "Ersätt": the record copied into copies/ first, then replaced by the file with the owner's picks, and saved; the
   * screen stays on its profile if the result still has it ("Handover between machines"). Used by the popup
   */
  async replaceWithImport(): Promise<void> {
    if (this.importing?.kind !== 'asking' || this.record === null) return
    const { file, picks } = this.importing
    await copyRecordNow()
    const result = importRecord(this.record, file, picks)
    this.importing = null
    this.lastClick = null
    this.editing = null
    this.record = result
    this.onScreen = openingProfile(result, this.onScreen)
    await saveRecord(result)
    await this.#saveMachine()
  }

  /** The handover's popup closed, nothing changed. Used by "Avbryt", "Stäng", Esc and a click outside */
  cancelImport(): void {
    this.importing = null
  }

  /** The undo pressed. Used by the undo button: reverses the last click if its time is not up, then saves */
  async undo(): Promise<void> {
    if (this.record === null || this.lastClick === null) return
    const before = this.record
    const after = undo(before, this.lastClick, new Date(), undoSeconds())
    this.lastClick = null
    if (after === before) return
    this.record = after
    await saveRecord(after)
  }

  /**
   * The onboarding's balance entered: the opening balance, in minutes, which the dashboard counts to. Used by the
   * onboarding on Enter, and with 0 when it goes back past the balance; nothing is saved yet
   */
  setOpening(minutes: number): void {
    if (this.record === null || this.phase !== 'welcome') return
    const [opening, ...rest] = this.record.openings
    this.record = { ...this.record, openings: [{ ...opening, balanceMinutes: minutes }, ...rest] }
  }

  /**
   * The onboarding's names entered: the owner's goes into the record, the first profile gets its own, and the record is
   * saved for the first time; the ending then plays. Used by the onboarding on its last Enter
   */
  async finishStart(owner: string, name: string): Promise<void> {
    if (this.record === null || this.panel === null) return
    const [first, ...rest] = this.record.profiles
    this.record = { ...this.record, owner, profiles: [{ ...first, name }, ...rest] }
    this.panel = { ...this.panel, ending: true }
    await saveRecord(this.record)
  }

  /**
   * The recovery screen's "Använd kopian": the copy becomes the record and is saved over the broken file; the panel's
   * ending then plays. Used by the recovery screen
   */
  async useCopy(): Promise<void> {
    if (this.record === null || this.panel === null || this.recovery !== 'copy') return
    // The app opens on the copy, so a copy with an entry running from an earlier day asks, once the panel has folded
    this.late = runningSinceEarlierDay(this.record, new Date(), this.#lateKept)
    this.panel = { ...this.panel, ending: true }
    await saveRecord(this.record)
  }

  /**
   * The recovery screen's "Starta nytt", when there is no copy: the onboarding, from its balance, on a fresh record
   * that replaces the broken file once it is finished. Used by the recovery screen
   */
  startFresh(): void {
    this.record = freshRecord('', 0, localDay(Date.now()))
    this.onScreen = this.record.profiles[0].id
    this.recovery = null
    this.copyDay = null
    this.onboardingFrom = 'balance'
    this.panel = { ...PANEL_OPEN }
    this.phase = 'welcome'
  }

  /**
   * A handover file made the record at once, at the first start or over a record that cannot be read: there is nothing
   * of this machine's to keep, so nothing is asked, and the broken file, if any, is replaced. Used by `startImport`
   */
  async #takeWhole(file: TimeRecord): Promise<void> {
    const record = structuredClone(file)
    delete record.exported
    this.record = record
    this.onScreen = openingProfile(record, this.#kept)
    this.recovery = null
    this.copyDay = null
    if (this.panel !== null) this.panel = { ...this.panel, ending: true }
    await saveRecord(record)
  }

  /**
   * "Installera", on the update's offer, on a record from a newer version or in the import's popup for a file of one:
   * the panel, locked open if it is not, says "Hämtar…" while the release is fetched and installed, then "Startar om…"
   * as the new version starts; or the failure. On Windows the installer closes the app itself. Used by those buttons and
   * by "Försök igen"
   */
  async installUpdate(): Promise<void> {
    const forNewer = this.recovery === 'newer'
    this.update = {
      step: 'fetching',
      version: this.update?.version ?? '',
      installed: this.update?.installed ?? '',
      forNewer,
    }
    this.panel ??= { ...PANEL_OPEN }
    // The dev app is not installed from a release, so it has nothing to update
    const installed = !import.meta.env.DEV && (await installUpdate())
    if (!installed) {
      this.update = { ...this.update, step: 'failed' }
      return
    }
    this.update = { ...this.update, step: 'restarting' }
    await restart()
  }

  /** "Senare" on the offer, or "Stäng" after a failed install: the panel's ending begins. Used by those buttons */
  closeUpdate(): void {
    if (this.panel !== null) this.panel = { ...this.panel, ending: true }
  }

  /** The locked panel's ending moves on a step. Used by the onboarding's and recovery's timelines: { folded: true } */
  stepPanel(step: Partial<LockedPanel>): void {
    if (this.panel !== null) this.panel = { ...this.panel, ...step }
  }

  /** The locked panel's ending is over: the app is ready to clock. Used by the timelines, last */
  unlock(): void {
    this.panel = null
    this.update = null
    this.recovery = null
    this.copyDay = null
    this.problem = null
    this.phase = 'ready'
  }

  /**
   * The newest published release looked for once the app has opened on its record, and offered when it is newer; with
   * no network, nothing is offered. The dev app is not installed from a release, so it never looks. Used by `load`
   */
  async #lookForUpdate(): Promise<void> {
    if (import.meta.env.DEV) return
    this.#offered = await findUpdate()
    this.#offerUpdate()
  }

  /**
   * The release found offered on the locked panel, once the popup for a running entry from an earlier day is answered,
   * since that one must be answered first. Used by `#lookForUpdate` and by that popup's answers
   */
  #offerUpdate(): void {
    if (this.#offered === null || this.late !== null || this.panel !== null) return
    const { version, installed } = this.#offered
    this.#offered = null
    this.update = { step: 'offer', version, installed, forNewer: false }
    this.panel = { ...PANEL_OPEN }
  }

  /**
   * At the day's first start, after the day's copy, the oldest month past three years pruned and saved when
   * "Rensa äldre än tre år automatiskt" is on ("Old history is pruned past three years"); the day is kept with the
   * machine, so later starts that day prune nothing. Used by `load`
   */
  async #pruneOnFirstStart(): Promise<void> {
    const today = localDay(Date.now())
    if (this.record === null || this.#prunedOn === today) return
    this.#prunedOn = today
    const pruned = autoPrune(this.record, today)
    if (pruned !== this.record) {
      this.record = pruned
      await saveRecord(pruned)
    }
    await this.#saveMachine()
  }

  /**
   * The machine's own settings saved: the theme, the motion, the profile on screen, the prune line's "Inte nu" and the
   * day the automatic prune last ran
   */
  async #saveMachine(): Promise<void> {
    await saveSettings({
      theme: this.theme,
      motion: this.motion,
      onScreen: this.onScreen,
      ...(this.#lateKept ? { lateKept: this.#lateKept } : {}),
      ...(this.pruneLater ? { pruneLater: this.pruneLater } : {}),
      ...(this.#prunedOn ? { prunedOn: this.#prunedOn } : {}),
      zoom: this.#zoomKept,
    })
  }

  /**
   * A zoom key pressed. Used by Ctrl and plus, minus or 0, anywhere in the app: steps the zoom, as far as the screen
   * fits, shows it at once, then keeps it with the machine
   */
  async zoomBy(key: ZoomKey): Promise<void> {
    const room = await roomOnScreen().catch(() => null)
    this.#zoomKept = zoomAfter(this.#zoom, key, room ?? NO_LIMIT)
    await this.#showZoom(false)
    await this.#saveMachine()
  }

  /**
   * The theme button pressed. Used by the theme button: switches to the other of the theme in force, shows it at once,
   * then saves it, so the app stops following the computer
   */
  async switchTheme(): Promise<void> {
    this.#applyTheme(nextTheme(this.theme, this.systemDark))
    await this.#saveMachine()
  }

  /**
   * The motion switch pressed. Used by the switch, in the menu's heading and in the onboarding's note: switches to the
   * other of the motion in force, shows it at once, then saves it, so the app stops following the computer
   */
  async switchMotion(): Promise<void> {
    this.#applyMotion(nextMotion(this.motion, this.systemStill))
    await this.#saveMachine()
  }

  // === Helpers ===

  /**
   * Shows the zoom kept, stepped down as far as the screen needs, and fits the window to it. Used as the app starts
   * (`opening`, which also sizes and centres the window) and by each zoom key. A zoom that cannot be set leaves the app
   * at 100%, since nothing else depends on it
   */
  async #showZoom(opening: boolean): Promise<void> {
    try {
      const room = await roomOnScreen()
      this.#zoom = fittingZoom(this.#zoomKept, room ?? NO_LIMIT)
      await applyZoom(this.#zoom, room, opening)
    } catch (error) {
      console.error('The zoom could not be set', error)
    }
  }

  /**
   * Shows `theme`: color-scheme on the page picks each token's light or dark side, and "System" leaves the pick to
   * the computer. Used by `load` and `switchTheme`
   */
  #applyTheme(theme: Theme): void {
    this.theme = theme
    document.documentElement.style.colorScheme = theme === 'system' ? 'light dark' : theme
  }

  /**
   * Shows `motion`: data-still on the page while it is Stilla, which takes every transition, animation and delay away
   * (base.css), in the same moment the state changes. Used by `load`, its listener and `switchMotion`
   */
  #applyMotion(motion: Motion): void {
    this.motion = motion
    document.documentElement.toggleAttribute('data-still', shownMotion(motion, this.systemStill) === 'off')
  }

  /**
   * Shows the sides stacked or side by side: data-stacked on the page while they stack, which every part's stacked look
   * keys on, in the same moment the state changes. Used by the main screen as the window or the button block resizes
   */
  showStacked(stacked: boolean): void {
    this.stacked = stacked
    document.documentElement.toggleAttribute('data-stacked', stacked)
  }

  /** Shows the main screen on `record`, on the running profile or the one kept from the last close. Used by `load` */
  #ready(record: TimeRecord): void {
    this.record = record
    this.onScreen = openingProfile(record, this.#kept)
    this.late = runningSinceEarlierDay(record, new Date(), this.#lateKept)
    this.phase = 'ready'
  }
}

/** The one state of the running app. Used by every component that shows or changes the record */
export const app = new AppState()

// ======================================
//               Helpers
// ======================================

/**
 * The newest copy that can be read, or null; a failure to look counts as none, since the screen still works without
 * one. Used by `load` when the record cannot be read
 */
async function readNewestCopy(): Promise<Copy | null> {
  try {
    return await newestCopy()
  } catch (error) {
    console.error('The newest copy could not be read', error)
    return null
  }
}

/** The room when the screen cannot be read: any zoom fits */
const NO_LIMIT: Room = { width: Infinity, height: Infinity }

/** The locked panel as it opens, before any step of its ending */
const PANEL_OPEN: LockedPanel = { ending: false, frosted: false, folded: false, sweeping: false, letter: false }

/** How long a click can be undone, read from the design token --undo-time. Used by `undo`: 15s gives 15 */
function undoSeconds(): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue('--undo-time')
  return parseFloat(value) || 15
}
