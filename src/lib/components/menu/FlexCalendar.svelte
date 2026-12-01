<!--
  The flex-day calendar in the menu's Tid tab ("A flex day can be marked ahead, and the screen counts it at once"): a
  month's days under its nav, the pieces it shares with the date button. A click on a weekday, today or ahead, marks
  it in the base colour of the profile with the balance, and a click on a marked one unmarks it; the flex bar follows
  at once. Beside what every calendar locks, weekends and days janitor work started on are locked; a past flex day
  keeps its fill. Today stays open until work starts on it. The padlock is shut each time the calendar is drawn.
  Beside it, every marked day from today on, a line per month, each line level with a week; a number shows its month.
  In a narrow menu the list sits under the calendar: <FlexCalendar />
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { app } from '$lib/app.svelte'
  import { dayLocked, firstDay, isWeekend } from '$lib/modules/menu/calendar'
  import { daysAhead, workedDays } from '$lib/modules/menu/flexDays'
  import { localDay } from '$lib/modules/shared/counting'
  import { type Day } from '$lib/modules/shared/record'
  import Calendar from './Calendar.svelte'
  import MonthNav from './MonthNav.svelte'

  // === State ===

  let today = $derived(localDay(Date.now()))
  let shown = $state(`${localDay(Date.now()).slice(0, 8)}01`)
  let unlocked = $state(false)
  let calendar: Calendar | undefined = $state()
  let janitor = $derived(app.record?.profiles.find((p) => p.expectedMinutes !== undefined))
  let marked = $derived(new Set(janitor?.flexDays ?? []))
  let ahead = $derived(app.record ? daysAhead(app.record, today) : [])
  let worked = $derived(app.record ? workedDays(app.record) : new Set<Day>())
  let first = $derived(app.record ? firstDay(app.record) : undefined)

  // === Helpers ===

  /** A day of the grid clicked: marked or unmarked, the focus kept on it. Used by every day that can be clicked */
  async function click(day: Day): Promise<void> {
    await app.toggleFlexDay(day, unlocked)
  }

  /** A day in the list clicked: the calendar shows its month, the focus on the day */
  async function showDay(day: Day): Promise<void> {
    shown = `${day.slice(0, 8)}01`
    await tick()
    calendar?.focusDay(day)
  }

  /**
   * Whether a day cannot be clicked: beside what every calendar locks, a weekend, which owes no hours, and a day worked,
   * which is charged them already
   */
  function locked(day: Day): boolean {
    return isWeekend(day) || worked.has(day) || dayLocked(day, { first, today, unlocked })
  }
</script>

<div class="calendar" style:--flex-base={janitor?.base}>
  <div class="month">
    <MonthNav
      month={shown}
      home={`${today.slice(0, 8)}01`}
      go={(month) => (shown = month)}
      lock={{ open: unlocked, toggle: () => (unlocked = !unlocked) }}
    />
    <Calendar month={shown} {locked} press={click} {marked} bind:this={calendar} />
  </div>

  <div class="ahead">
    {#each ahead as line (line.key)}
      {#if line.kind === 'year'}
        <span class="year">{line.year}</span>
      {:else}
        <span class="line">
          <span>{line.name}</span>
          <span class="days">
            {#each line.days as day (day)}
              <button class="link" type="button" onclick={() => showDay(day)}>{Number(day.slice(8))}</button>
            {/each}
          </span>
        </span>
      {/if}
    {/each}
  </div>
</div>

<style>
  /* === Layout === */

  .calendar {
    display: flex;
    flex-wrap: wrap;
    align-items: start;
    gap: var(--spacing-xl) var(--spacing-xxl);
  }

  /* As wide as its seven days */
  .month {
    display: grid;
    gap: var(--spacing-md);
    width: calc(7 * var(--calendar-cell) + 6 * var(--spacing-xs));
  }

  /* Each line of the list, a wrapped one too, is a day's height with the days' gap, so it sits level with a week */
  .ahead {
    flex: 1;
    min-width: 110px; /* the list of marked days, before it wraps under the month */
    display: grid;
    align-content: start;
    gap: var(--spacing-xs);
    padding-top: calc(var(--calendar-head) + var(--spacing-md) + var(--calendar-weekday) + var(--spacing-xs));
    color: var(--menu-text-muted);
    font-size: var(--text-size-body);
    font-variant-numeric: tabular-nums;
    line-height: var(--calendar-cell);
  }

  .line {
    display: grid;
    grid-template-columns: 3.5ch 1fr;
    gap: var(--spacing-md);
  }

  .days {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-xs) var(--spacing-md);
  }

  .year {
    font-size: var(--text-size-label);
    font-weight: var(--font-weight-bold);
  }

  .link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--menu-text);
    font: inherit;
    cursor: pointer;
  }

  /* === States === */

  /* Stacked (App.svelte): the list sits under the calendar, straight after its
     last week */
  :global(:where(:root[data-stacked])) .calendar {
    flex-direction: column;
    gap: var(--spacing-md);
  }

  :global(:where(:root[data-stacked])) .ahead {
    padding-top: 0;
  }
</style>
