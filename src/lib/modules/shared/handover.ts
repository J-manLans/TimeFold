/**
 * The handover between the two machines ("Handover between machines"): the file the export writes, and the import's
 * comparison of the file with this machine. The two records are compared by content, not by id, and only from the later
 * of their two opening days, so months one side has pruned are not listed. What the file adds is listed ticked, what
 * only this machine has unticked, and two versions of one thing that cannot both stand are a clash, the file's picked.
 * Left at its defaults the import gives exactly the file; the record after it is the file, minus the file's rows
 * unticked, plus this machine's rows ticked and its versions picked. Pure: it returns new records.
 */

import { dayLabel, dayAndMonth } from '$lib/modules/shared/dates'
import { localDay, timeOfDay } from '$lib/modules/shared/counting'
import {
  newId,
  toTimestamp,
  type Day,
  type Entry,
  type FromDay,
  type Pay,
  type Profile,
  type TimeRecord,
} from '$lib/modules/shared/record'
import { durationText } from '$lib/modules/shared/timeInput'

// ======================================
//                 API
// ======================================

/** One thing only one side has, which the owner ticks to keep: an entry, a dated setting, a flex day, a profile or the
 *  owner's name */
export interface Row {
  id: string
  text: string
  /** The row of the profile it belongs to, when that profile is only on the same side: they come or go together */
  needs?: string
}

/** Two versions of one thing that cannot both stand: what it is, the file's version and this machine's */
export interface Clash {
  id: string
  text: string
  theirs: string
  mine: string
  /** The rows of profiles only this machine has that its version belongs to: picked here, they come along */
  needs: string[]
}

/** The import's three lists, each in the order of the days they touch */
export interface Comparison {
  /** What the file adds, ticked */
  adds: Row[]
  /** What only this machine has, unticked */
  only: Row[]
  clashes: Clash[]
}

/** The owner's picks: the file's rows unticked, this machine's rows ticked, and the clashes picked here */
export interface Picks {
  unticked: ReadonlySet<string>
  ticked: ReadonlySet<string>
  mine: ReadonlySet<string>
}

/** The picks as the popup opens: every row and clash at its default, which gives exactly the file */
export const NO_PICKS: Picks = { unticked: new Set(), ticked: new Set(), mine: new Set() }

/**
 * The import's lists for a handover file read on this machine. Used by the import's popup as it opens: a weekend worked
 * at home, imported at work, lists Saturday's and Sunday's entries as added, Friday at work as only here, and Thursday's
 * break deleted at work as a clash.
 */
export function compareRecords(here: TimeRecord, file: TimeRecord): Comparison {
  const { adds, only, clashes } = sides(here, file)
  return {
    adds: adds.map(toRow),
    only: only.map(toRow),
    clashes: clashes.map(({ id, text, theirs, mine, needs }) => ({ id, text, theirs, mine, needs })),
  }
}

/** Whether the question warns: this machine has something the file lacks, whole or as a version */
export function isWarning(comparison: Comparison): boolean {
  return comparison.only.length > 0 || comparison.clashes.length > 0
}

/**
 * The picks with one row ticked or unticked, and the rows tied to it with it: a profile coming in and its entries come
 * or go together, and a profile of this machine's unticked takes back the versions picked here that belong to it. Used by each row's checkbox: unticking Mjukvara unticks its Sunday, ticking Sunday ticks Mjukvara.
 */
export function tick(comparison: Comparison, picks: Picks, rowId: string, on: boolean): Picks {
  const inAdds = comparison.adds.some((r) => r.id === rowId)
  const rows = inAdds ? comparison.adds : comparison.only
  const row = rows.find((r) => r.id === rowId)
  if (row === undefined) return picks
  // Ticking a row ticks the profile it needs; unticking a profile unticks the rows that need it
  const tied = on ? (row.needs ? [row.needs] : []) : rows.filter((r) => r.needs === rowId).map((r) => r.id)
  const changed = [rowId, ...tied]
  if (inAdds) {
    const unticked = new Set(picks.unticked)
    for (const id of changed)
      if (on) unticked.delete(id)
      else unticked.add(id)
    return { ...picks, unticked }
  }
  const ticked = new Set(picks.ticked)
  for (const id of changed)
    if (on) ticked.add(id)
    else ticked.delete(id)
  // A profile unticked takes back the versions picked here that belong to it, so the picks never contradict each other
  const mine = on
    ? picks.mine
    : new Set([...picks.mine].filter((id) => !comparison.clashes.find((c) => c.id === id)?.needs.includes(rowId)))
  return { ...picks, ticked, mine }
}

/**
 * The picks with a clash picked here or left to the file; picked here, the profiles only this machine has that its
 * version belongs to are ticked with it. Used by each clash's two picks
 */
export function pick(comparison: Comparison, picks: Picks, clashId: string, mine: boolean): Picks {
  const clash = comparison.clashes.find((c) => c.id === clashId)
  if (clash === undefined) return picks
  const chosen = new Set(picks.mine)
  const ticked = new Set(picks.ticked)
  if (mine) {
    chosen.add(clashId)
    for (const id of clash.needs) ticked.add(id)
  } else chosen.delete(clashId)
  return { ...picks, mine: chosen, ticked }
}

/**
 * The record after "Ersätt": the file, minus the file's rows unticked, plus this machine's rows ticked, each with a new
 * id, and the versions picked here. Never holds the file's time of export. Used by the import, after the copy is saved.
 */
export function importRecord(here: TimeRecord, file: TimeRecord, picks: Picks): TimeRecord {
  const result = plainCopy(file)
  delete result.exported
  const { adds, only, clashes, hereToFile } = sides(here, file)
  const dropped = new Set<string>()

  for (const item of adds) if (picks.unticked.has(item.id)) item.drop(result, dropped)
  // A version picked here brings the profiles it belongs to, whatever their ticks say
  const mine = clashes.filter((clash) => picks.mine.has(clash.id))
  const keptIds = new Set([...picks.ticked, ...mine.flatMap((clash) => clash.needs)])
  // Profiles first, so the entries, settings and versions kept with them find them
  const kept = only.filter((item) => keptIds.has(item.id))
  for (const item of kept.filter((k) => k.kind === 'profile')) item.keep(result, hereToFile)
  for (const clash of mine) clash.pickMine(result, hereToFile)
  for (const item of kept.filter((k) => k.kind !== 'profile')) item.keep(result, hereToFile)

  result.entries = result.entries
    .filter((e) => !dropped.has(e.profile))
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
  return result
}

/**
 * The handover file's text: the record with the time it was made, indented to read well. Used by "Exportera"
 */
export function exportedText(record: TimeRecord, now: Date): string {
  return JSON.stringify({ ...record, exported: toTimestamp(now) }, null, 2)
}

/**
 * The name the save dialog suggests: the day and the time, a dot for the colon Windows refuses in a name. Used by
 * "Exportera": TimeFold 2026-12-07 16.42.json
 */
export function exportName(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `TimeFold ${localDay(now.getTime())} ${two(now.getHours())}.${two(now.getMinutes())}.json`
}

/** When the file was made, as the question shows it, or null for a file that does not say: "Filen skapades: sön 6 dec, 17:10" */
export function madeLine(file: TimeRecord): string | null {
  if (file.exported === undefined) return null
  return `Filen skapades: ${dayLabel(localDay(Date.parse(file.exported)))}, ${timeOfDay(file.exported)}`
}

// ======================================
//               Helpers
// ======================================

/** A row with what it does to the result when it is dropped from the file's side or kept from this machine's */
interface Item {
  id: string
  kind: 'entry' | 'profile' | 'setting' | 'flex' | 'owner'
  text: string
  needs?: string
  /** Where it falls among the rows: a moment, a day or a from-date, written so they sort as text */
  order: string
  /** Takes the file's item out of the result; a profile's id goes into `dropped`, whose entries go with it */
  drop: (result: TimeRecord, dropped: Set<string>) => void
  /** Puts this machine's item into the result */
  keep: (result: TimeRecord, hereToFile: Map<string, string>) => void
}

/** A clash with what picking this machine's version does to the result */
interface ClashItem extends Clash {
  order: string
  pickMine: (result: TimeRecord, hereToFile: Map<string, string>) => void
}

/** The kinds of dated setting a profile or the record holds */
type SettingKind = 'expected' | 'pay' | 'full'

/** A dated setting, wherever it lives: its kind, its profile (none for full time), its day and value */
interface Setting {
  kind: SettingKind
  profile: string | null
  from: Day
  value: number | Pay
}

/**
 * A copy as plain data, however the record is held: the screen holds it behind Svelte's proxies, which structuredClone
 * cannot copy, and a record is JSON by definition ("The record is one JSON file"). Used for the result and the profiles
 * kept from this machine, so the result shares nothing with the records it was made from
 */
function plainCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

/** A row as the popup sees it, without what it does. Used by `compareRecords` */
function toRow({ id, text, needs }: Item): Row {
  return needs === undefined ? { id, text } : { id, text, needs }
}

/**
 * Everything the two records differ in, from the later opening day: the file's items, this machine's, and the
 * clashes, each in the order of the days they touch, and how this machine's profiles map onto the file's. Used by
 * `compareRecords` and `importRecord`, so both see the same rows by the same ids.
 */
function sides(
  here: TimeRecord,
  file: TimeRecord,
): { adds: Item[]; only: Item[]; clashes: ClashItem[]; hereToFile: Map<string, string> } {
  const hereToFile = matchProfiles(here.profiles, file.profiles)
  const fileIds = new Set(file.profiles.map((p) => p.id))
  const adds: Item[] = []
  const only: Item[] = []
  const clashes: ClashItem[] = []

  // === Profiles: one side only, or a name each ===
  const matchedFile = new Set(hereToFile.values())
  const fileOnlyProfiles = file.profiles.filter((p) => !matchedFile.has(p.id))
  const hereOnlyProfiles = here.profiles.filter((p) => !hereToFile.has(p.id))
  const profileRow = (side: 'f' | 'h', p: Profile): string => `${side}:profile:${p.id}`
  const fileProfileRows = new Map(fileOnlyProfiles.map((p) => [p.id, profileRow('f', p)]))
  const hereProfileRows = new Map(hereOnlyProfiles.map((p) => [p.id, profileRow('h', p)]))
  const fileName = (id: string): string => file.profiles.find((p) => p.id === id)?.name ?? ''
  const hereName = (id: string): string => here.profiles.find((p) => p.id === id)?.name ?? ''

  for (const p of here.profiles) {
    const match = hereToFile.get(p.id)
    if (match === undefined || fileName(match) === p.name) continue
    clashes.push({
      id: `clash:name:${match}`,
      text: 'Namn',
      theirs: fileName(match),
      mine: p.name,
      needs: [],
      order: '',
      pickMine: (result) => {
        const taken = result.profiles.some((q) => q.id !== match && sameName(q.name, p.name))
        if (!taken) result.profiles = result.profiles.map((q) => (q.id === match ? { ...q, name: p.name } : q))
      },
    })
  }

  // === The owner's name: "Ditt namn", since a profile's clash says "Namn" ===
  const [theirs, mine] = [file.owner, here.owner]
  const ownerItem = (side: 'f' | 'h', name: string): Item => ({
    id: `${side}:owner`,
    kind: 'owner',
    text: `Ditt namn: ${name}`,
    order: '',
    drop: (result) => {
      delete result.owner
    },
    keep: (result) => {
      result.owner = name
    },
  })
  if (theirs !== undefined && mine === undefined) adds.push(ownerItem('f', theirs))
  if (theirs === undefined && mine !== undefined) only.push(ownerItem('h', mine))
  if (theirs !== undefined && mine !== undefined && theirs !== mine)
    clashes.push({
      id: 'clash:owner',
      text: 'Ditt namn',
      theirs,
      mine,
      needs: [],
      order: '',
      pickMine: (result) => {
        result.owner = mine
      },
    })

  // === Entries, from the later opening day ===
  const cut = Math.max(startMoment(here), startMoment(file))
  const inWindow = (e: Entry): boolean => e.stop === null || Date.parse(e.stop) > cut
  const hereEntries = here.entries
    .filter(inWindow)
    .map((e) => ({ ...e, profile: hereToFile.get(e.profile) ?? e.profile }))
  const fileEntries = file.entries.filter(inWindow)
  const hereKeys = new Set(hereEntries.map(entryKey))
  const fileKeys = new Set(fileEntries.map(entryKey))
  const fileOnly = fileEntries.filter((e) => !hereKeys.has(entryKey(e)))
  const hereOnly = hereEntries.filter((e) => !fileKeys.has(entryKey(e)))
  // A here entry's own profile, before it was mapped, for its row's name and the profile it needs
  const ownProfile = new Map(here.entries.map((e) => [e.id, e.profile]))

  for (const group of overlapGroups(fileOnly, hereOnly)) {
    if (group.file.length > 0 && group.here.length > 0) {
      const needs = [...new Set(group.here.map((e) => hereProfileRows.get(ownProfile.get(e.id) ?? e.profile)))]
      clashes.push({ ...entryClash(group.file, group.here, fileName), needs: needs.filter((n) => n !== undefined) })
      continue
    }
    for (const e of group.file) {
      adds.push({
        id: `f:entry:${e.id}`,
        kind: 'entry',
        text: entryText(e, fileName(e.profile)),
        needs: fileProfileRows.get(e.profile),
        order: e.start,
        drop: (result) => (result.entries = result.entries.filter((x) => x.id !== e.id)),
        keep: () => {},
      })
    }
    for (const e of group.here) {
      const own = ownProfile.get(e.id) ?? e.profile
      only.push({
        id: `h:entry:${e.id}`,
        kind: 'entry',
        text: entryText(e, hereName(own)),
        needs: hereProfileRows.get(own),
        order: e.start,
        drop: () => {},
        keep: (result, map) => result.entries.push({ ...e, id: newId(), profile: map.get(own) ?? own }),
      })
    }
  }

  // === Profiles only one side has, each before its first row ===
  const firstOrder = (rows: Item[], profileRowId: string): string =>
    rows.filter((r) => r.needs === profileRowId).reduce((min, r) => (r.order < min ? r.order : min), '￿')
  for (const p of fileOnlyProfiles) {
    const id = profileRow('f', p)
    adds.push({
      id,
      kind: 'profile',
      text: `Ny profil: ${p.name}`,
      order: firstOrder(adds, id),
      drop: (result, dropped) => {
        result.profiles = result.profiles.filter((q) => q.id !== p.id)
        result.openings = result.openings.filter((o) => o.profile !== p.id)
        dropped.add(p.id)
      },
      keep: () => {},
    })
  }
  for (const p of hereOnlyProfiles) {
    const id = profileRow('h', p)
    only.push({
      id,
      kind: 'profile',
      text: `Ny profil: ${p.name}`,
      order: firstOrder(only, id),
      drop: () => {},
      keep: (result, map) => {
        // A profile of the same name already there is the same profile ("Profiles label the hours"): one name, one profile
        const same = result.profiles.find((q) => sameName(q.name, p.name))
        if (same) {
          map.set(p.id, same.id)
          return
        }
        const id = fileIds.has(p.id) ? newId() : p.id
        map.set(p.id, id)
        result.profiles.push({ ...plainCopy(p), id })
      },
    })
  }

  // === Dated settings and flex days of the profiles both have, and full time ===
  const settingsOf = (r: TimeRecord, map: (id: string) => string | undefined): Setting[] => [
    ...r.fullTime.map((f) => ({ kind: 'full' as const, profile: null, from: f.from, value: f.minutes })),
    ...r.profiles.flatMap((p) => {
      const id = map(p.id)
      if (id === undefined) return []
      return [
        ...(p.expectedMinutes ?? []).map((x) => ({
          kind: 'expected' as const,
          profile: id,
          from: x.from,
          value: x.minutes,
        })),
        ...(p.pay ?? []).map((x) => ({
          kind: 'pay' as const,
          profile: id,
          from: x.from,
          value: { kind: x.kind, amount: x.amount },
        })),
      ]
    }),
  ]
  const hereSettings = settingsOf(here, (id) => hereToFile.get(id))
  const fileSettings = settingsOf(file, (id) => (matchedFile.has(id) ? id : undefined))
  const settingKey = (s: Setting): string => `${s.kind}|${s.profile ?? ''}|${s.from}`
  const hereByKey = new Map(hereSettings.map((s) => [settingKey(s), s]))
  const fileByKey = new Map(fileSettings.map((s) => [settingKey(s), s]))
  // A row names its profile as its own side does: the file's rows by the file's names, this machine's by its own
  const fileToHere = new Map([...hereToFile].map(([h, f]) => [f, h]))
  const settingName = (s: Setting, side: 'file' | 'here' = 'file'): string =>
    s.profile === null ? 'Heltid' : side === 'file' ? fileName(s.profile) : hereName(fileToHere.get(s.profile) ?? '')

  for (const s of fileSettings) {
    const mine = hereByKey.get(settingKey(s))
    if (mine === undefined) {
      adds.push({
        id: `f:setting:${settingKey(s)}`,
        kind: 'setting',
        text: settingText(s, settingName(s)),
        order: s.from,
        drop: (result) => setSetting(result, s, null),
        keep: () => {},
      })
    } else if (JSON.stringify(mine.value) !== JSON.stringify(s.value)) {
      clashes.push({
        id: `clash:setting:${settingKey(s)}`,
        text: `${settingName(s) === 'Heltid' ? 'Heltid' : `${settingName(s)} · ${settingWord(s.kind)}`} från ${dayAndMonth(s.from)}`,
        theirs: valueText(s),
        mine: valueText(mine),
        needs: [],
        order: s.from,
        pickMine: (result) => setSetting(result, s, mine.value),
      })
    }
  }
  for (const s of hereSettings) {
    if (fileByKey.has(settingKey(s))) continue
    only.push({
      id: `h:setting:${settingKey(s)}`,
      kind: 'setting',
      text: settingText(s, settingName(s, 'here')),
      order: s.from,
      drop: () => {},
      keep: (result) => setSetting(result, s, s.value),
    })
  }

  const flexOf = (r: TimeRecord, map: (id: string) => string | undefined): { profile: string; day: Day }[] =>
    r.profiles.flatMap((p) => {
      const id = map(p.id)
      return id === undefined ? [] : (p.flexDays ?? []).map((day) => ({ profile: id, day }))
    })
  const cutDay = localDay(cut)
  const hereFlex = flexOf(here, (id) => hereToFile.get(id)).filter((f) => f.day >= cutDay)
  const fileFlex = flexOf(file, (id) => (matchedFile.has(id) ? id : undefined)).filter((f) => f.day >= cutDay)
  const flexKey = (f: { profile: string; day: Day }): string => `${f.profile}|${f.day}`
  const hereFlexKeys = new Set(hereFlex.map(flexKey))
  const fileFlexKeys = new Set(fileFlex.map(flexKey))
  for (const f of fileFlex) {
    if (hereFlexKeys.has(flexKey(f))) continue
    adds.push({
      id: `f:flex:${flexKey(f)}`,
      kind: 'flex',
      text: `${fileName(f.profile)} · flexdag ${dayLabel(f.day)}`,
      order: f.day,
      drop: (result) => setFlexDay(result, f.profile, f.day, false),
      keep: () => {},
    })
  }
  for (const f of hereFlex) {
    if (fileFlexKeys.has(flexKey(f))) continue
    only.push({
      id: `h:flex:${flexKey(f)}`,
      kind: 'flex',
      text: `${hereName(fileToHere.get(f.profile) ?? '')} · flexdag ${dayLabel(f.day)}`,
      order: f.day,
      drop: () => {},
      keep: (result) => setFlexDay(result, f.profile, f.day, true),
    })
  }

  return { adds: inOrder(adds), only: inOrder(only), clashes: inOrder(clashes), hereToFile }
}

/** Rows in the order of the days they touch, a profile before its first entry, then by text. Used by `sides` */
function inOrder<T extends { order: string; text: string; id: string }>(rows: T[]): T[] {
  const rank = (r: T): number => (r.id.includes(':profile:') ? 0 : 1)
  return [...rows].sort((a, b) =>
    a.order !== b.order ? (a.order < b.order ? -1 : 1) : rank(a) - rank(b) || a.text.localeCompare(b.text, 'sv'),
  )
}

/**
 * This machine's profiles mapped onto the file's: the same id, or failing that the same name, since a name belongs to
 * one profile ("Profiles label the hours"). Used by `sides`: Kurs made on both machines is one profile
 */
function matchProfiles(here: Profile[], file: Profile[]): Map<string, string> {
  const map = new Map<string, string>()
  const fileIds = new Set(file.map((p) => p.id))
  for (const p of here) if (fileIds.has(p.id)) map.set(p.id, p.id)
  const taken = new Set(map.values())
  for (const p of here) {
    if (map.has(p.id)) continue
    const same = file.find((q) => !taken.has(q.id) && sameName(q.name, p.name))
    if (same) {
      map.set(p.id, same.id)
      taken.add(same.id)
    }
  }
  return map
}

/** Whether two names are the same name, as "Ny profil" judges a taken one: case and the spaces around it aside */
function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/** The first moment a record counts: its first opening's day, or with none its first entry's start. Used for the cut */
function startMoment(r: TimeRecord): number {
  const days = r.openings.map((o) => o.day).sort()
  if (days.length > 0) {
    const [y, m, d] = days[0].split('-').map(Number)
    return new Date(y, m - 1, d).getTime()
  }
  const starts = r.entries.map((e) => Date.parse(e.start))
  return starts.length > 0 ? Math.min(...starts) : 0
}

/** What an entry is, without its id: two entries alike in all of it are the same work. Used to compare the sides */
function entryKey(e: Entry): string {
  const stop = e.stop === null ? '' : String(Date.parse(e.stop))
  return [e.profile, Date.parse(e.start), stop, e.breakMinutes, e.made, e.reason ?? ''].join('|')
}

/** An entry's start and stop as moments, a running one open to the end of time */
function span(e: Entry): [number, number] {
  return [Date.parse(e.start), e.stop === null ? Infinity : Date.parse(e.stop)]
}

/**
 * The entries only one side has, gathered into groups that overlap each other across the sides: a group with both
 * sides is a clash, one with one side is that side's rows, one each. Used by `sides`
 */
function overlapGroups(fileOnly: Entry[], hereOnly: Entry[]): { file: Entry[]; here: Entry[] }[] {
  const all = [
    ...fileOnly.map((e) => ({ e, side: 'file' as const })),
    ...hereOnly.map((e) => ({ e, side: 'here' as const })),
  ]
  const parent = all.map((_, i) => i)
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])))
  all.forEach((a, i) =>
    all.forEach((b, j) => {
      if (j <= i || a.side === b.side) return
      const [as, ae] = span(a.e)
      const [bs, be] = span(b.e)
      if (as < be && bs < ae) parent[root(i)] = root(j)
    }),
  )
  const groups = new Map<number, { file: Entry[]; here: Entry[] }>()
  all.forEach((a, i) => {
    const group = groups.get(root(i)) ?? { file: [], here: [] }
    group[a.side].push(a.e)
    groups.set(root(i), group)
  })
  return [...groups.values()]
}

/** An entry as a row reads it: "lör 5 dec · Utveckling 10:00–12:00", its break after it when it has one */
function entryText(e: Entry, name: string): string {
  const brk = e.breakMinutes > 0 ? ` · paus ${durationText(e.breakMinutes)}` : ''
  return `${dayLabel(localDay(Date.parse(e.start)))} · ${name} ${times(e)}${brk}`
}

/** An entry's times: "07:30–15:00", a running one's with no end */
function times(e: Entry): string {
  return `${timeOfDay(e.start)}–${e.stop === null ? '' : timeOfDay(e.stop)}`
}

/**
 * The clash of a group of entries: what it is, and each side's version told by what differs. With the same times on
 * both sides the times go in what it is and the versions name the break, or the reason when the breaks agree too:
 * "tor 3 dec · Vaktmästare 07:30–15:00", "paus 30min" against "ingen paus". Used by `sides`
 */
function entryClash(theirs: Entry[], mine: Entry[], name: (id: string) => string): Omit<ClashItem, 'needs'> {
  const first = [...theirs, ...mine].reduce((a, b) => (Date.parse(a.start) <= Date.parse(b.start) ? a : b))
  const day = dayLabel(localDay(Date.parse(first.start)))
  const names = [...new Set([...theirs, ...mine].map((e) => name(e.profile)).filter(Boolean))].join(' / ')
  const sameTimes =
    theirs.length === 1 &&
    mine.length === 1 &&
    times(theirs[0]) === times(mine[0]) &&
    theirs[0].profile === mine[0].profile
  const brk = (e: Entry): string => (e.breakMinutes > 0 ? `paus ${durationText(e.breakMinutes)}` : 'ingen paus')
  const why = (e: Entry): string => (e.reason ? `orsak: ${e.reason}` : 'ingen orsak')
  const version = (side: Entry[]): string => {
    if (sameTimes) return brk(side[0]) !== brk(theirs[0]) || brk(side[0]) !== brk(mine[0]) ? brk(side[0]) : why(side[0])
    return side.map((e) => `${times(e)}${e.breakMinutes > 0 ? `, ${brk(e)}` : ''}`).join(' och ')
  }
  const fileIds = new Set(theirs.map((e) => e.id))
  return {
    id: `clash:entry:${theirs.map((e) => e.id).join(',')}`,
    text: sameTimes ? `${day} · ${names} ${times(first)}` : `${day} · ${names}`,
    theirs: version(theirs),
    mine: version(mine),
    order: first.start,
    pickMine: (result, map) => {
      result.entries = [
        ...result.entries.filter((e) => !fileIds.has(e.id)),
        ...mine.map((e) => ({ ...e, id: newId(), profile: map.get(e.profile) ?? e.profile })),
      ]
    },
  }
}

/** A dated setting's word: the split, pay, or full time */
function settingWord(kind: SettingKind): string {
  return kind === 'expected' ? 'fördelning' : kind === 'pay' ? 'lön' : 'heltid'
}

/** A dated setting's value in words: "24 €/h", "2 000 €/mån", "6h / dag", "38h 15min / vecka" */
function valueText(s: Setting): string {
  if (s.kind === 'full') return `${durationText((s.value as number) * 5)} / vecka`
  if (s.kind === 'expected') return `${durationText(s.value as number)} / dag`
  const pay = s.value as Pay
  return `${pay.amount.toLocaleString('sv-SE')} €/${pay.kind === 'rate' ? 'h' : 'mån'}`
}

/** A dated setting as a row reads it: "Utveckling · 24 €/h från 1 dec", "Heltid 40h / vecka från 1 jan" */
function settingText(s: Setting, name: string): string {
  const where = s.profile === null ? 'Heltid' : `${name} ·`
  return `${where} ${valueText(s)} från ${dayAndMonth(s.from)}`
}

/** The result with a dated setting set to `value`, or taken out with null, kept in order of its days */
function setSetting(result: TimeRecord, s: Setting, value: number | Pay | null): void {
  const put = <T extends object>(
    list: FromDay<T>[] | undefined,
    make: (v: number | Pay) => FromDay<T>,
  ): FromDay<T>[] => {
    const rest = (list ?? []).filter((x) => x.from !== s.from)
    return (value === null ? rest : [...rest, make(value)]).sort((a, b) => (a.from < b.from ? -1 : 1))
  }
  if (s.kind === 'full') {
    result.fullTime = put(result.fullTime, (v) => ({ from: s.from, minutes: v as number }))
    return
  }
  result.profiles = result.profiles.map((p) => {
    if (p.id !== s.profile) return p
    if (s.kind === 'expected')
      return { ...p, expectedMinutes: put(p.expectedMinutes, (v) => ({ from: s.from, minutes: v as number })) }
    return { ...p, pay: put(p.pay, (v) => ({ from: s.from, ...(v as Pay) })) }
  })
}

/** The result with a flex day marked or unmarked on a profile, its flex days kept in order */
function setFlexDay(result: TimeRecord, profile: string, day: Day, on: boolean): void {
  result.profiles = result.profiles.map((p) => {
    if (p.id !== profile) return p
    const rest = (p.flexDays ?? []).filter((d) => d !== day)
    return { ...p, flexDays: (on ? [...rest, day] : rest).sort() }
  })
}
