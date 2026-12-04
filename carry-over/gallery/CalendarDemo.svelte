<!--
  The calendar at work, for the gallery: a month between its arrows over its days, the padlock unlocking the days gone
  by, a click picking a day, or marking many when marking is on.
-->
<script lang="ts">
  import '../calendar/tokens.css'
  import Calendar from '../calendar/Calendar.svelte'
  import MonthNav from '../calendar/MonthNav.svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { dayLocked, localDay, monthAfter, type Day } from '../calendar/calendar'
  import { dateInWords } from '../calendar/dates'

  // === State ===

  const today = localDay(Date.now())
  const home = `${today.slice(0, 8)}01`
  /** The earliest day the data holds, here three months back */
  const first = monthAfter(home, -3)

  let month = $state(home)
  let open = $state(false)
  let marking = $state(false)
  let picked = $state<Day | undefined>(undefined)
  const marked = new SvelteSet<Day>()

  // === Helpers ===

  /** A click: picks the day, or marks and unmarks it while marking */
  function press(day: Day): void {
    if (!marking) {
      picked = day
      return
    }
    if (marked.has(day)) marked.delete(day)
    else marked.add(day)
  }
</script>

<div class="calendar">
  <MonthNav {month} {home} go={(m) => (month = m)} {first} lock={{ open, toggle: () => (open = !open) }} />
  <Calendar
    {month}
    locked={(day) => dayLocked(day, { first, today, unlocked: open })}
    {press}
    marked={marking ? marked : undefined}
    {picked}
    sixWeeks
  />
</div>
<div class="controls">
  <label><input type="checkbox" bind:checked={marking} /> Mark many (the flex days' way)</label>
  <span
    >{picked ? `Picked: ${dateInWords(picked)}` : 'Click a day to pick it.'} Locked before {dateInWords(first)}.</span
  >
</div>

<style>
  /* As wide as its days, not the section: the month over it is centred on them */
  .calendar {
    display: grid;
    justify-self: start;
    gap: var(--spacing-xs);
    padding: 12px;
    border-radius: var(--radius-md);
    background: var(--picker-background);
    color: var(--menu-text);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    margin-top: 12px;
  }
</style>
