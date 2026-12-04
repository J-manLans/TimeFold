/**
 * Which value is open, so only one is at a time: opening a value names it here, and every other value open closes
 * itself. PLUG: TimeFold keeps this on its app state as `app.openValue`, also cleared as the menu closes; a project with
 * a state of its own moves it there.
 */

/** The open value's key, or null with every value locked */
export const opened = $state<{ key: string | null }>({ key: null })
