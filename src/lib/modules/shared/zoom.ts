/**
 * The app's zoom ("The app is zoomed as a whole"): the webview's own, in fixed steps from 70% to 150%, changed with
 * Ctrl and plus, minus or 0, and never more than the screen fits. The window's least size follows it, so the zoomed
 * layout always has the room it has at 100%. The steps and the rules here; the window and the webview are changed
 * through Tauri at the end.
 */

import { getCurrentWebview } from '@tauri-apps/api/webview'
import { currentMonitor, getCurrentWindow, LogicalSize } from '@tauri-apps/api/window'

// === Types ===

/** What a zoom key asks for: a step up, a step down, or back to 100% */
export type ZoomKey = 'in' | 'out' | 'reset'

/** A width and a height in the window's own pixels at 100%, such as the room the screen has for the window's inside */
export interface Room {
  width: number
  height: number
}

// ======================================
//                 API
// ======================================

/** The zoom's steps, whole tens where 1 px lines land cleanly, then 150% */
export const ZOOMS = [0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.5]

/**
 * What a key press asks of the zoom: Ctrl with plus (or the = it shares a key with), minus or 0, from the main keys or
 * the number pad; nothing with Alt or the system key held. Used by every key press: Ctrl and + is 'in'
 */
export function zoomKey(event: { key: string; ctrlKey: boolean; altKey: boolean; metaKey: boolean }): ZoomKey | null {
  if (!event.ctrlKey || event.altKey || event.metaKey) return null
  return KEYS[event.key] ?? null
}

/**
 * The largest step, no larger than `wanted`, whose least window fits the room; the smallest step when none does. Used
 * as the app starts, on the zoom kept: 100% on a 1366 × 768 laptop at 125% gives 90%
 */
export function fittingZoom(wanted: number, room: Room): number {
  const fits = ZOOMS.filter((zoom) => zoom <= wanted && fitsIn(leastWindow(zoom), room))
  return fits.length > 0 ? fits[fits.length - 1] : ZOOMS[0]
}

/**
 * The zoom after a zoom key: one step up or down, staying at the ends, or 100%; never past what the room fits. Used by
 * each zoom key: 100% and 'in' on a big screen gives 110%
 */
export function zoomAfter(zoom: number, key: ZoomKey, room: Room): number {
  const at = ZOOMS.indexOf(fittingZoom(zoom, room))
  const wanted = key === 'reset' ? 1 : ZOOMS[Math.min(Math.max(at + (key === 'in' ? 1 : -1), 0), ZOOMS.length - 1)]
  return fittingZoom(wanted, room)
}

/**
 * The window's least size at a zoom, in whole pixels: the dashboard's width and the launch height at 100%, times the
 * zoom, rounded up. Used whenever the zoom changes: 150% gives 660 × 990
 */
export function leastWindow(zoom: number): Room {
  return { width: Math.ceil(LEAST.width * zoom - 1e-9), height: Math.ceil(LEAST.height * zoom - 1e-9) }
}

/**
 * The room the screen the window is on has for the window's inside: the screen less the taskbar and the window's own
 * frame, in its pixels at 100%; null when the screen cannot be read. Used before each change of the zoom
 */
export async function roomOnScreen(): Promise<Room | null> {
  const window = getCurrentWindow()
  const [monitor, outer, inner] = await Promise.all([currentMonitor(), window.outerSize(), window.innerSize()])
  if (monitor === null) return null
  const area = monitor.workArea.size
  return {
    width: (area.width - (outer.width - inner.width)) / monitor.scaleFactor,
    height: (area.height - (outer.height - inner.height)) / monitor.scaleFactor,
  }
}

/**
 * Zooms the webview, and sets the window's least size to match, growing the window when it is smaller. As the app
 * starts (`opening`), the window takes its launch size times the zoom instead, inside the room, and is centred again,
 * so a zoomed app opens as the 100% one does, only larger or smaller. Used as the app starts and by each zoom key
 */
export async function applyZoom(zoom: number, room: Room | null, opening: boolean): Promise<void> {
  const window = getCurrentWindow()
  const least = leastWindow(zoom)
  await getCurrentWebview().setZoom(zoom)
  await window.setMinSize(new LogicalSize(least.width, least.height))
  const inner = (await window.innerSize()).toLogical(await window.scaleFactor())
  const wanted = opening
    ? {
        width: Math.min(LAUNCH.width * zoom, room?.width ?? Infinity),
        height: Math.min(LAUNCH.height * zoom, room?.height ?? Infinity),
      }
    : inner
  const size = { width: Math.max(wanted.width, least.width), height: Math.max(wanted.height, least.height) }
  if (size.width !== inner.width || size.height !== inner.height) {
    await window.setSize(new LogicalSize(size.width, size.height))
  }
  if (opening) await window.center()
}

// ======================================
//               Helpers
// ======================================

/** The window's least size at 100%, as `minWidth` and `minHeight` in `tauri.conf.json`: the dashboard's width */
const LEAST: Room = { width: 440, height: 660 }

/** The window's size as it opens at 100%, as `width` and `height` in `tauri.conf.json` */
const LAUNCH: Room = { width: 1100, height: 660 }

/** The keys that zoom, with Ctrl held */
const KEYS: Record<string, ZoomKey> = { '+': 'in', '=': 'in', '-': 'out', '0': 'reset' }

/** Whether a size fits in a room. Used by `fittingZoom` */
function fitsIn(size: Room, room: Room): boolean {
  return size.width <= room.width && size.height <= room.height
}
