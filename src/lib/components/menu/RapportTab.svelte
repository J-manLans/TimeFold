<!--
  The menu's Rapport tab ("The report is made in the Rapport tab"): what makes one report, its month and "Skapa
  rapport", set apart by the dashed line from "Namn", the owner's name in the record. The month outlives a switch of
  tabs, so `app` holds it, and the menu puts it back on closing: <RapportTab />
-->
<script lang="ts">
  import { app } from '$lib/app.svelte'
  import { reportMonths } from '$lib/modules/menu/calendar'
  import { localDay } from '$lib/modules/shared/counting'
  import { fitsPersonName } from '$lib/modules/shared/takes'
  import LockedValue from './LockedValue.svelte'
  import MonthNav from './MonthNav.svelte'

  // === State ===

  const today = localDay(Date.now())
  let months = $derived(app.record ? reportMonths(app.record, today) : null)
  let month = $derived(app.reportMonth ?? months?.home)
  let owner = $derived(app.record?.owner ?? '')

  // === Helpers ===

  /** The owner's name saved in the record; nothing refuses it */
  function saveOwner(name: string): null {
    if (app.record) void app.saveSettings({ ...app.record, owner: name })
    return null
  }
</script>

{#if months && month}
  <div>
    <div class="make">
      <div class="row">
        <span class="label">Månad</span>
        <div class="month">
          <MonthNav
            {month}
            home={months.home}
            first={months.first}
            last={months.last}
            go={(next) => (app.reportMonth = next)}
          />
        </div>
      </div>
      <button class="button-small main" type="button" onclick={() => app.makeReport(month)}>Skapa rapport</button>
    </div>
    <LockedValue
      label="Namn"
      text={owner || 'Inget satt'}
      fieldText={owner}
      fits={fitsPersonName}
      read={(typed) => typed.trim() || null}
      save={saveOwner}
      capital
    />
  </div>
{/if}

<style>
  /* === Layout === */

  .make {
    display: grid;
    justify-items: start;
    gap: 10px; /* between the month and the button */
    padding: var(--spacing-md) 0;
    border-bottom: 1px dashed var(--menu-line);
  }

  .row {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
    min-height: var(--menu-value-row);
  }

  .label {
    width: var(--menu-label-width);
    color: var(--menu-text-muted);
  }

  /* The ‹ itself, not its button's box, lines up with what is under it */
  .month {
    --month-width: 16ch; /* as wide as "september 2026", so the arrows stay put */

    margin-left: calc((1ch - var(--calendar-head)) / 2);
  }

  button {
    margin-left: calc(var(--menu-label-width) + var(--spacing-md));
  }
</style>
