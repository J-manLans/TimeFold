<!--
  A month between its arrows, "‹ november 2026 ›" ("A value's date is picked in a calendar"): over a calendar's days, or
  alone. Away from the month it calls home, its name wakes up, and a click on it goes back there. With days to unlock,
  the padlock stands beside the name. Where its months end, the arrow past the end is greyed, and the focus goes to the
  other: <MonthNav {month} home={thisMonth} go={(m) => (month = m)} lock={{ open, toggle }} />
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { monthAfter } from '$lib/modules/menu/calendar'
  import { monthInWords } from '$lib/modules/shared/dates'
  import type { Day } from '$lib/modules/shared/record'

  // === Props ===

  let {
    month,
    home,
    go,
    first,
    last,
    lock,
  }: {
    /** The 1st of the month shown, as every month here is named by its 1st */
    month: Day
    /** The month a click on the name goes back to */
    home: Day
    /** Asks for another month to be shown */
    go: (month: Day) => void
    /** The earliest month that can be shown; none, and the months never end */
    first?: Day
    /** The latest month that can be shown */
    last?: Day
    /** The padlock: whether it is open, and what a click on it does; none where there is nothing to unlock */
    lock?: { open: boolean; toggle: () => void }
  } = $props()

  // === State ===

  let back: HTMLButtonElement | undefined = $state()
  let on: HTMLButtonElement | undefined = $state()

  // === Helpers ===

  /** Another month shown, the focus on the arrow pressed, or on the other where that one is greyed */
  async function show(next: Day, arrow: 'back' | 'on'): Promise<void> {
    go(next)
    await tick()
    const [pressed, other] = arrow === 'back' ? [back, on] : [on, back]
    const to = pressed?.disabled ? other : pressed
    to?.focus()
  }
</script>

<div class="head">
  <button
    class="nav"
    type="button"
    aria-label="Förra månaden"
    disabled={first !== undefined && month <= first}
    bind:this={back}
    onclick={() => show(monthAfter(month, -1), 'back')}>‹</button
  >
  <span class="title">
    {#if month === home}
      {monthInWords(month)}
    {:else}
      <button class="home" type="button" onclick={() => show(home, 'back')}>{monthInWords(month)}</button>
    {/if}
    {#if lock}
      <button
        class="lock"
        class:open={lock.open}
        type="button"
        data-lock
        aria-pressed={lock.open}
        aria-label={lock.open ? 'Lås passerade dagar' : 'Lås upp passerade dagar'}
        onclick={lock.toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d={lock.open ? 'M8 11V7a4 4 0 0 1 7.75-1.4' : 'M8 11V7a4 4 0 0 1 8 0v4'} />
        </svg>
      </button>
    {/if}
  </span>
  <button
    class="nav"
    type="button"
    aria-label="Nästa månad"
    disabled={last !== undefined && month >= last}
    bind:this={on}
    onclick={() => show(monthAfter(month, 1), 'on')}>›</button
  >
</div>

<style>
  /* === Layout === */

  .head {
    --lock-size: 14px; /* the padlock beside the month name, which unlocks the days gone by */

    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    height: var(--calendar-head);
  }

  /* The month's name away from its home: plain until hovered, then underlined, as "Tidigare värden" is */
  .home {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-underline-offset: 3px; /* the month's name underlined under the pointer, away from its home */
    cursor: pointer;
  }

  .title {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--spacing-sm);
    width: var(--month-width, auto); /* a fixed room for the name, set where no calendar under it gives one */
    font-size: var(--text-size-body);
    white-space: nowrap;
  }

  .nav {
    flex: none;
    width: var(--calendar-head);
    height: var(--calendar-head);
    padding: 0;
    border: 0;
    border-radius: var(--radius-md);
    background: none;
    color: var(--menu-text-muted);
    font: inherit;
    font-size: var(--text-size-body);
    line-height: var(--leading-none);
    cursor: pointer;
  }

  .lock {
    display: grid;
    place-items: center;
    width: calc(var(--lock-size) + 2 * var(--spacing-xs));
    height: calc(var(--lock-size) + 2 * var(--spacing-xs));
    padding: 0;
    border: 0;
    border-radius: var(--radius-md);
    background: none;
    color: var(--menu-text-muted);
    cursor: pointer;
  }

  .lock svg {
    width: var(--lock-size);
    height: var(--lock-size);
    fill: none;
    stroke: currentColor;
    stroke-width: var(--calendar-lock-stroke);
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* === States === */

  .home:hover {
    text-decoration: underline;
  }

  .nav:hover:enabled,
  .lock:hover,
  .lock.open {
    color: var(--menu-text);
  }

  .nav:disabled {
    opacity: var(--opacity-disabled);
    cursor: default;
  }
</style>
