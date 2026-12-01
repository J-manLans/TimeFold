<!--
  The report's first page, the overview ("The overview has a column for each account"): for each account its figure,
  four rows, and a list that ends with the figure its rows add up to. Janitor work has the flex bar under the closing
  balance and the days that moved it; the other work has the ceiling wheel and each profile's hours:
  <Overview {report} />
-->
<script lang="ts">
  import { onPaper, paperRoles, dimmed } from '$lib/modules/shared/colours'
  import { shownMinutes } from '$lib/modules/shared/counting'
  import { dateInWords, dayAndMonth, monthName } from '$lib/modules/shared/dates'
  import { balanceText, barScale, barSide, hoursText } from '$lib/modules/shared/figures'
  import type { Report } from '$lib/modules/report/report'
  import BarDrawing from '$lib/components/shared/BarDrawing.svelte'
  import WheelDrawing from '$lib/components/shared/WheelDrawing.svelte'
  import ReportPage from './ReportPage.svelte'

  // === Props ===

  let { report }: { report: Report } = $props()

  // === State ===

  /** The empty wheel's grey, with no other profile to take its colours from */
  const GREY = onPaper('#8b949f')

  let own = $derived(report.own)
  let work = $derived(report.work)
  let month = $derived(monthName(report.month))

  let barColours = $derived(paperRoles(own.profile))
  let side = $derived(barSide(own.after))
  let scale = $derived(barScale(own.after, null))
  let numberColour = $derived(side === 'plus' ? barColours.neon : side === 'minus' ? barColours.base : undefined)

  let wheelColours = $derived(
    work.lead ? paperRoles(work.lead) : { base: GREY, dimmed: dimmed(GREY, '#ffffff'), neon: GREY },
  )
  /** Every piece is lit: the wheel is for all the other profiles together */
  let runs = $derived([{ from: 0, to: Math.min(work.used, 2 * work.ceiling), lit: true }])

  // === Helpers ===

  /** "över" or "under", as the minutes shown have it; exactly on the line is under */
  function way(seconds: number): string {
    return shownMinutes(seconds) > 0 ? 'över' : 'under'
  }

  /** The size of a difference, with no sign, since a word says which way */
  function size(seconds: number): string {
    return hoursText(Math.abs(seconds))
  }
</script>

{#snippet row(name: string, value: string, look = '')}
  <div class={['row', look]}>
    <span class="name">{name}</span>
    <span class="value">{value}</span>
  </div>
{/snippet}

{#snippet left()}
  <h2>{own.profile.name}<span class="kind">Månadslön</span></h2>
  <div class="figure">
    <span class="balance" style:color={numberColour}>{balanceText(own.after)}</span>
    <div class="bar"><BarDrawing seconds={own.after} {scale} end={scale} colours={barColours} paper /></div>
  </div>
  {@render row('Arbetad tid', hoursText(own.worked))}
  {@render row('Ingående flexsaldo', balanceText(own.before))}
  {@render row(`Förändring i ${month}`, balanceText(own.change))}
  {@render row('Utgående flexsaldo', balanceText(own.after))}
  <h3>Dagar som ändrade flexsaldot</h3>
  {#each own.moved as day (day.day)}
    <div class="row">
      <span class="date">{dayAndMonth(day.day)}</span>
      {#if day.flex}<span>Flexledig</span>{/if}
      {#if day.corrected}<span class="corrected">rättad</span>{/if}
      <span class="value">{balanceText(day.change)}</span>
    </div>
  {/each}
  {#if shownMinutes(own.small) !== 0}
    {@render row('Små avvikelser under månaden', balanceText(own.small))}
  {/if}
  {@render row(`Förändring i ${month}`, balanceText(own.change), 'total')}
{/snippet}

{#snippet right()}
  <h2>Särskilda uppdrag<span class="kind">Timlön</span></h2>
  <div class="figure">
    <WheelDrawing
      used={work.used}
      ceiling={work.ceiling}
      {runs}
      colours={wheelColours}
      fadedColours={wheelColours}
      past={work.used > work.ceiling}
      paper
    />
  </div>
  {@render row('Arbetad tid', hoursText(work.used))}
  {@render row('Tidsram', hoursText(work.ceiling))}
  {@render row(`${way(work.difference) === 'över' ? 'Över' : 'Under'} tidsramen i ${month}`, size(work.difference))}
  {@render row(`Totalt ${way(work.total)}${work.since ? ` sedan ${dateInWords(work.since)}` : ''}`, size(work.total))}
  <h3>Arbetad tid per uppdrag</h3>
  {#each work.profiles as profile, i (i)}
    {@render row(profile.name, hoursText(profile.worked))}
  {/each}
  {@render row('Totalt', hoursText(work.used), 'total')}
{/snippet}

<ReportPage {report} {left} {right} />

<style>
  /* === Layout === */

  /* Both figures have the same room, so what is under them starts level */
  .figure {
    display: grid;
    align-content: center;
    justify-items: center;
    gap: 3mm;
    height: 46mm;
    margin-bottom: 2mm;
  }

  .balance {
    font-family: var(--font-display);
    font-size: 30pt;
    font-stretch: var(--font-display-stretch);
    font-weight: var(--font-display-weight);
    line-height: var(--leading-none);
  }

  .bar {
    width: 100%;
  }
</style>
