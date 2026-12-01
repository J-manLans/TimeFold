<!--
  The date a value counts from ("A value's date is picked in a calendar"): a small button, the date and a calendar icon,
  which opens a calendar floating by it, on the date's month and with its padlock shut; a second press closes it. A click
  on a day makes it the date and the calendar stays open; the arrow keys move only the focus, and Enter picks the day it
  is on, closes the calendar and goes on to "Spara". Nothing is saved here. Esc closes only the calendar, wherever the
  focus is, and leaves it on the button. A press outside closes it too: on a button or the slider of its own value it
  also does its work, and anywhere else the whole click does nothing more, the focus going to "Spara":
  <DateButton bind:value={from} within={wrap} onward={() => save?.focus()} onpick={() => (refusal = '')} />
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { app } from '$lib/app.svelte'
  import { arrowDay, dayLocked, firstDay } from '$lib/modules/menu/calendar'
  import { localDay } from '$lib/modules/shared/counting'
  import { dateShort } from '$lib/modules/shared/dates'
  import type { Day } from '$lib/modules/shared/record'
  import Calendar from './Calendar.svelte'
  import Floating from './Floating.svelte'
  import MonthNav from './MonthNav.svelte'

  // === Props ===

  let {
    value = $bindable(),
    within,
    onward,
    onpick,
  }: {
    /** The date */
    value: Day
    /** The value the date belongs to, whose own buttons and slider work through an open calendar */
    within: HTMLElement | undefined
    /** Goes on to "Spara": puts the focus there */
    onward: () => void
    /** Another date was picked, which clears a refusal */
    onpick: () => void
  } = $props()

  // === State ===

  let open = $state(false)
  let home = $state<Day>('')
  let month = $state<Day>('')
  let unlocked = $state(false)
  let button: HTMLButtonElement | undefined = $state()
  let panel: HTMLDivElement | undefined = $state()
  let calendar: Calendar | undefined = $state()
  let first = $derived(app.record ? firstDay(app.record) : undefined)
  /** The press outside that closed it does nothing more, so the rest of its click is stopped too */
  let stopping = false

  // === Logic ===

  // Caught on their way down, before anything else hears them. The whole click is stopped, from its press to its end; a
  // click made by a key has no detail, and is never the end of a stopped one
  $effect(() => {
    const press = (event: PointerEvent): void => {
      stopping = false
      const target = event.target as Element
      if (!open || panel?.contains(target) || button?.contains(target)) return
      close()
      if (within?.contains(target) && target.closest('button, input')) return
      stopping = true
      stop(event)
      onward()
    }
    const rest = (event: MouseEvent): void => {
      if (stopping && event.detail > 0) stop(event)
    }
    const clicks = ['mousedown', 'mouseup', 'click'] as const
    window.addEventListener('pointerdown', press, true)
    for (const type of clicks) window.addEventListener(type, rest, true)
    return () => {
      window.removeEventListener('pointerdown', press, true)
      for (const type of clicks) window.removeEventListener(type, rest, true)
    }
  })

  // === API ===

  /** Closes the calendar, the date as it was last picked. Used as its value is dropped, saved or moved */
  export function close(): void {
    open = false
  }

  // === Helpers ===

  function stop(event: Event): void {
    event.preventDefault()
    event.stopPropagation()
  }

  /** The button: the calendar opened with the focus on the date, or on the padlock while the date is behind it */
  async function toggle(): Promise<void> {
    if (open) return close()
    home = month = `${value.slice(0, 8)}01`
    unlocked = false
    open = true
    await tick()
    if (!calendar?.focusDay(value)) panel?.querySelector<HTMLButtonElement>('[data-lock]')?.focus()
  }

  function locked(day: Day): boolean {
    return dayLocked(day, { first, today: localDay(Date.now()), unlocked })
  }

  function pick(day: Day): void {
    value = day
    onpick()
  }

  /** Enter picks the day it is on and goes on; an arrow moves the focus. No key in here reaches the value around it */
  async function onKey(event: KeyboardEvent): Promise<void> {
    event.stopPropagation()
    const day = (event.target as HTMLElement).dataset.day
    if (day === undefined) return
    if (event.key === 'Enter') {
      event.preventDefault()
      pick(day)
      close()
      onward()
      return
    }
    const to = arrowDay(day, event.key, locked)
    if (event.key.startsWith('Arrow')) event.preventDefault()
    if (to === null) return
    month = `${to.slice(0, 8)}01`
    await tick()
    calendar?.focusDay(to)
  }
</script>

<button class="button-small date" class:open type="button" aria-expanded={open} bind:this={button} onclick={toggle}>
  <span>{value ? dateShort(value) : ''}</span>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="5" width="16" height="16" rx="2" />
    <path d="M4 10h16M8 3v4M16 3v4" />
  </svg>
</button>

{#if open}
  <Floating anchor={button} {close} bind:element={panel}>
    <!-- The keys reach the days inside -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="calendar" onkeydown={onKey}>
      <MonthNav
        {month}
        {home}
        go={(next) => (month = next)}
        lock={{ open: unlocked, toggle: () => (unlocked = !unlocked) }}
      />
      <Calendar {month} {locked} press={pick} picked={value} sixWeeks bind:this={calendar} />
    </div>
  </Floating>
{/if}

<style>
  /* === Layout === */

  .date {
    display: inline-flex;
    align-items: center;
    gap: var(--spacing-md);
    font-variant-numeric: tabular-nums;
  }

  .date span {
    min-width: 11ch; /* the longest date, so another date moves nothing */
    text-align: left;
  }

  .date svg {
    --icon: 13px; /* the calendar icon after the date */

    flex: none;
    width: var(--icon);
    height: var(--icon);
    fill: none;
    stroke: currentColor;
    stroke-width: var(--calendar-lock-stroke);
    stroke-linecap: round;
    stroke-linejoin: round;
    color: var(--menu-text-muted);
  }

  .calendar {
    display: grid;
    gap: var(--spacing-md);
  }

  /* === States === */

  .date.open {
    border-color: var(--menu-text);
  }

  .date:hover svg,
  .date.open svg {
    color: var(--menu-text);
  }
</style>
