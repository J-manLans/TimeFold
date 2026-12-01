<!--
  A page of the report's full lists ("The report's full lists keep each account apart"): the part of each account's
  list that falls on it, under its headings. Janitor work has each day's hours and change; the other work has each date
  once, its profiles under it. A day's reasons stand under its rows, the day on light grey. A list that has ended leaves
  its column empty; its last page has its totals. Each day and the totals are marked for `Report` to measure:
  <FullLists {report} own={{ days: [0, 1], ends: false }} work={null} />
-->
<script lang="ts" module>
  /** The part of a list on a page: its days, by their place in the list, and whether it ends there with its totals */
  export interface Part {
    days: number[]
    ends: boolean
  }
</script>

<script lang="ts">
  import { dayAndMonth } from '$lib/modules/shared/dates'
  import { balanceText, hoursText } from '$lib/modules/shared/figures'
  import type { Report } from '$lib/modules/report/report'
  import ReportPage from './ReportPage.svelte'

  // === Props ===

  let {
    report,
    own,
    work,
  }: {
    report: Report
    /** Janitor work's part, or null once its list has ended */
    own: Part | null
    /** The other work's part, or null once its list has ended */
    work: Part | null
  } = $props()
</script>

{#snippet reasons(all: string[])}
  {#each all as reason, i (i)}
    <div class="reason">{reason}</div>
  {/each}
{/snippet}

{#snippet left()}
  {#if own}
    <h2>{report.own.profile.name}<span class="kind">Månadslön</span></h2>
    <div class="row heads">
      <span>Datum</span>
      <span class="value">Arbetad tid</span>
      <span class="change">Förändring</span>
    </div>
    {#each own.days.map((i) => report.own.days[i]) as day (day.day)}
      <div class="block" class:noted={day.reasons.length > 0} data-own>
        <div class="row">
          <span class="date">{dayAndMonth(day.day)}</span>
          {#if day.flex}<span>Flexledig</span>{/if}
          {#if day.corrected}<span class="corrected">rättad</span>{/if}
          <!-- A flex day that was worked too has its hours, so the column adds up -->
          <span class="value">{day.flex && day.worked === 0 ? '–' : hoursText(day.worked)}</span>
          <span class="change">{balanceText(day.change)}</span>
        </div>
        {@render reasons(day.reasons)}
      </div>
    {/each}
    {#if own.ends}
      <div class="block" data-own-totals>
        <div class="row total">
          <span>Totalt</span>
          <span class="value">{hoursText(report.own.worked)}</span>
          <span class="change">{balanceText(report.own.change)}</span>
        </div>
      </div>
    {/if}
  {/if}
{/snippet}

{#snippet right()}
  {#if work}
    <h2>Särskilda uppdrag<span class="kind">Timlön</span></h2>
    <div class="row heads">
      <span>Datum</span>
      <span class="value">Arbetad tid</span>
    </div>
    {#each work.days.map((i) => report.work.days[i]) as day (day.day)}
      <div class="block" class:noted={day.rows.some((row) => row.reasons.length > 0)} data-work>
        <div class="row"><span class="date">{dayAndMonth(day.day)}</span></div>
        {#each day.rows as row, i (i)}
          <div class="profile">
            <div class="row">
              <span class="name">{row.name}</span>
              {#if row.corrected}<span class="corrected">rättad</span>{/if}
              <span class="value">{hoursText(row.worked)}</span>
            </div>
            {@render reasons(row.reasons)}
          </div>
        {/each}
      </div>
    {/each}
    {#if work.ends}
      <div class="block" data-work-totals>
        {#each report.work.profiles as profile, i (i)}
          <div class="row" class:sum={i === 0}>
            <span class="name">{profile.name}</span>
            <span class="value">{hoursText(profile.worked)}</span>
          </div>
        {/each}
        <div class="row total">
          <span>Totalt</span>
          <span class="value">{hoursText(report.work.used)}</span>
        </div>
      </div>
    {/if}
  {/if}
{/snippet}

<ReportPage {report} title="Detaljerad sammanställning" {left} {right} />

<style>
  /* === Layout === */

  .heads {
    margin-top: 1mm;
    color: var(--muted);
    font-size: var(--small);
    font-weight: var(--font-weight-semibold);
  }

  /* A day, or the totals, whose margins stay inside it, so its measured height is all the room it takes */
  .block {
    --gap: 1mm; /* between two days */

    display: flow-root;
    padding-bottom: var(--gap);
  }

  .change {
    flex: none;
    width: 20mm;
    text-align: right;
  }

  .profile {
    margin-left: 2ch;
  }

  .reason {
    padding-bottom: 0.5mm;
    color: var(--muted);
    font-size: var(--small);
    line-height: 4mm;
    overflow-wrap: anywhere;
  }

  /* === States === */

  /* It reaches a little outside the column, so its text lines up with the other days'; two in a row have white between */
  .noted {
    margin: 0 -1.5mm var(--gap);
    padding: var(--gap) 1.5mm;
    border-radius: 1mm;
    background: var(--shade);
  }
</style>
