<!--
  The report, for paper ("The report is a PDF"): the overview, then the full lists. It is laid out off screen: all the
  days are first drawn on one page and measured, then shared out over the pages they need ("The full lists follow the
  overview's columns"), and the print dialog opens, once. On the screen it takes no room and no input; printed, it is
  all that shows, on white in both themes:
  <Report report={monthReport(record, month, today)} />
-->
<script lang="ts">
  import { onMount, tick, untrack } from 'svelte'
  import { fillPages, type Report } from '$lib/modules/report/report'
  import FullLists, { type Part } from './FullLists.svelte'
  import Overview from './Overview.svelte'

  // === Props ===

  let { report }: { report: Report } = $props()

  // === State ===

  /** Left free at a page's foot, in mm, so a print never spills onto another page */
  const SPARE = 2
  /** A4's width, in mm */
  const PAGE_WIDTH = 210

  let root: HTMLDivElement
  /** The full lists' pages; until they are measured, one page with every day */
  let pages = $state.raw<{ own: Part | null; work: Part | null }[]>(untrack(() => [everything()]))

  // === Logic ===

  onMount(() => void print())

  // === Helpers ===

  /** Both lists whole, as one page. Used to measure their days */
  function everything(): { own: Part; work: Part } {
    return {
      own: { days: [...report.own.days.keys()], ends: true },
      work: { days: [...report.work.days.keys()], ends: true },
    }
  }

  /** The days shared out and the print dialog opened, once the fonts and figures are in place. Used once, as drawn */
  async function print(): Promise<void> {
    await tick()
    await document.fonts.ready
    const own = share('own')
    const work = share('work')
    pages = Array.from({ length: Math.max(own.length, work.length) }, (_, i) => ({
      own: own.at(i) ?? null,
      work: work.at(i) ?? null,
    }))
    await tick()
    window.print()
  }

  /** A list's parts, one for each page it needs, by its days' measured heights. Used for both lists */
  function share(list: 'own' | 'work'): Part[] {
    const days = [...root.querySelectorAll<HTMLElement>(`[data-${list}]`)]
    const totals = root.querySelector<HTMLElement>(`[data-${list}-totals]`)
    const page = totals?.closest<HTMLElement>('[data-page]')
    if (!totals || !page) return []
    const box = page.getBoundingClientRect()
    const foot = box.bottom - parseFloat(getComputedStyle(page).paddingBottom) - (SPARE * box.width) / PAGE_WIDTH
    const room = foot - (days.at(0) ?? totals).getBoundingClientRect().top
    const parts = fillPages(days.map(height), height(totals), room)
    return parts.map((part, i) => ({ days: part, ends: i === parts.length - 1 }))
  }

  /** The room an element takes down the page, with the white under it. Used for each day and the totals */
  function height(element: HTMLElement): number {
    return element.getBoundingClientRect().height + parseFloat(getComputedStyle(element).marginBottom)
  }
</script>

<div class="report" inert bind:this={root}>
  <Overview {report} />
  {#each pages as page, i (i)}
    <FullLists {report} own={page.own} work={page.work} />
  {/each}
</div>

<style>
  /* === Layout === */

  .report {
    position: fixed;
    top: 0;
    left: 0;
    z-index: -1;
    visibility: hidden;
    color-scheme: light;
  }

  /* The page's 16mm margin in two parts, 14mm here and 2mm inside each page (ReportPage.svelte): what reaches a little
     outside a column is cut where the page's own margin starts */
  @page {
    size: A4 portrait;
    margin: 14mm;
  }

  @media print {
    .report {
      position: static;
      visibility: visible;
      print-color-adjust: exact;
    }

    :global(:root) {
      color-scheme: light !important; /* over the theme, which is set on the element */
    }

    :global(body) {
      background: #fff;
    }
  }
</style>
