<!--
  Lifted from TimeFold (`src/lib/components/menu/Calendar.svelte`). A month's days, weeks from Monday, as every calendar
  draws them. PLUG: the weekday names, in Swedish; --flex-base, the marked days' fill, is TimeFold's flex-day colour.
  It only draws them and passes on their clicks: whose calendar it is decides what is marked, what is locked and what a
  click does. A marked day is filled in --flex-base, the picked one in the text colour, and today is bold:
  <Calendar {month} {locked} press={(day) => …} {marked} />
-->
<script lang="ts">
  import { calendarMonth, localDay, type Day } from './calendar'

  // === Props ===

  let {
    month,
    locked,
    press,
    marked,
    picked,
    sixWeeks = false,
  }: {
    /** The 1st of the month shown */
    month: Day
    /** Whether a day cannot be clicked, which greys it out */
    locked: (day: Day) => boolean
    /** What a click on a day does */
    press: (day: Day) => void
    /** The days marked, filled in --flex-base */
    marked?: Set<Day>
    /** The one day picked, filled in the text colour */
    picked?: Day
    /** Whether it keeps room for six weeks, so another month never changes its height */
    sixWeeks?: boolean
  } = $props()

  // === Constants ===

  const WEEKDAYS = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön']

  // === State ===

  let today = $derived(localDay(Date.now()))
  let shown = $derived(calendarMonth(month))
  let grid: HTMLDivElement | undefined = $state()

  // === API ===

  /**
   * Puts the focus on a day of the month shown
   * @returns whether it could take it: a locked day cannot
   */
  export function focusDay(day: Day): boolean {
    const button = grid?.querySelector<HTMLButtonElement>(`[data-day="${day}"]`)
    if (!button || button.disabled) return false
    button.focus()
    return true
  }
</script>

<div class="grid" class:six={sixWeeks} bind:this={grid}>
  {#each WEEKDAYS as weekday (weekday)}
    <span class="weekday">{weekday}</span>
  {/each}
  {#each { length: shown.lead }, i (i)}
    <span></span>
  {/each}
  {#each shown.days as day (day)}
    <button
      class="day"
      class:marked={marked?.has(day)}
      class:picked={day === picked}
      class:today={day === today}
      type="button"
      data-day={day}
      disabled={locked(day)}
      aria-pressed={marked ? marked.has(day) : day === picked}
      onclick={() => press(day)}>{Number(day.slice(8))}</button
    >
  {/each}
</div>

<style>
  /* === Layout === */

  .grid {
    display: grid;
    grid-template-columns: repeat(7, var(--calendar-cell));
    gap: var(--spacing-xs);
  }

  .weekday {
    height: var(--calendar-weekday);
    line-height: var(--calendar-weekday);
    color: var(--menu-text-muted);
    font-size: var(--text-size-label);
    text-align: center;
  }

  .day {
    width: var(--calendar-cell);
    height: var(--calendar-cell);
    padding: 0;
    border: 1px solid var(--menu-line);
    border-radius: var(--radius-md);
    background: none;
    color: var(--menu-text);
    font: inherit;
    font-size: var(--text-size-body);
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;
    cursor: pointer;
  }

  /* === States === */

  .six {
    grid-template-rows: var(--calendar-weekday) repeat(6, var(--calendar-cell));
  }

  .today {
    font-weight: var(--font-weight-bold);
  }

  .marked {
    border-color: var(--flex-base);
    background: var(--flex-base);
    color: var(--calendar-marked-text);
  }

  /* The text colour, since the base colour means a flex day */
  .picked {
    border-color: var(--menu-text);
    background: var(--menu-text);
    color: var(--picker-background);
  }

  .day:disabled {
    opacity: var(--opacity-disabled);
    cursor: default;
  }
</style>
