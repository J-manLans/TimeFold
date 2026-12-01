<!--
  The report, for paper ("The report is a PDF"): laid out off screen, then the print dialog opens, once. On the
  screen it takes no room and no input; printed, it is all that shows, on white in both themes:
  <Report report={monthReport(record, month, today)} />
-->
<script lang="ts">
  import { onMount, tick } from 'svelte'
  import type { Report } from '$lib/modules/report/report'
  import Overview from './Overview.svelte'

  // === Props ===

  let { report }: { report: Report } = $props()

  // === Logic ===

  onMount(() => void print())

  // === Helpers ===

  /** The print dialog, once the fonts and the figures are in place. Used once, as the report is drawn */
  async function print(): Promise<void> {
    await tick()
    await document.fonts.ready
    window.print()
  }
</script>

<div class="report" inert>
  <Overview {report} />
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
