<!--
  A page of the report: the month, what it is when not the overview, and the owner's name, over two columns, janitor
  work on the left and the other work on the right ("The overview has a column for each account"). It holds the report's
  values and the looks both parts share, for what the columns are handed: `row` and its `value`, `date`, `tag`, `sum`
  and `total`, `h2` with its `kind`, and `h3`. The figures' own colours are set for paper here too:
  <ReportPage {report} {left} {right} />
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { dayOfMonth, monthInWords } from '$lib/modules/shared/dates'
  import type { Report } from '$lib/modules/report/report'

  // === Props ===

  let {
    report,
    title = '',
    left,
    right,
  }: {
    report: Report
    /** What the page is, after the month: "Detaljerad sammanställning"; nothing on the overview */
    title?: string
    left: Snippet
    right: Snippet
  } = $props()

  // === State ===

  let month = $derived(monthInWords(report.month))
</script>

<div class="page" data-page>
  <header>
    <h1>
      {month.charAt(0).toUpperCase() + month.slice(1)}
      {#if report.through}<span class="kind">till och med {dayOfMonth(report.through)}</span>{/if}
      {#if title}<span class="title">{title}</span>{/if}
    </h1>
    <span>{report.owner}</span>
  </header>
  <div class="columns">
    <section>{@render left()}</section>
    <section>{@render right()}</section>
  </div>
</div>

<style>
  /* === Layout === */

  .page {
    --ink: #1b222c;
    --muted: #414a56; /* the quiet text: at least 7:1 on white and on the full lists' grey */
    --line: #c5ccd5; /* the thin lines */
    --shade: #eff1f4; /* behind a day with a reason */
    --small: 8pt; /* the quiet text and the tag */
    --head: 11pt; /* the columns' headings */
    --row: 5.1mm; /* 31 of them, the most a month has, still fit on the overview */
    --space: 5mm; /* above and below each part */

    /* The figures' own colours, on paper */
    --bar-zero: var(--ink);
    --dashboard-ink: var(--muted);
    --wheel-tick: var(--line);

    width: 210mm;
    height: 297mm;
    padding: 16mm;
    background: #fff;
    color: var(--ink);
    font-size: 9pt;
    font-variant-numeric: tabular-nums;
    letter-spacing: normal;
  }

  header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12mm;
    margin-bottom: var(--space);
  }

  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 17pt;
    font-stretch: var(--font-display-stretch);
    font-weight: var(--font-display-weight);
    line-height: 1.1;
  }

  h1 .kind,
  .title {
    font-family: var(--font-text);
    font-stretch: normal;
  }

  .title {
    font-size: var(--head);
    font-weight: var(--font-weight-semibold);
  }

  .title::before {
    content: '·';
    margin-right: 1ch;
  }

  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 12mm;
  }

  /* === What the columns hold === */

  .page :global(h2) {
    margin: 0;
    padding-bottom: 1mm;
    border-bottom: 1px solid var(--ink);
    font-size: var(--head);
    font-weight: var(--font-weight-bold);
    line-height: 1.3;
  }

  .page :global(h3) {
    margin: var(--space) 0 1mm;
    color: var(--muted);
    font-size: var(--small);
    font-weight: var(--font-weight-semibold);
    line-height: 1.3;
  }

  .page :global(.kind) {
    margin-left: 1ch;
    color: var(--muted);
    font-size: var(--small);
    font-weight: var(--font-weight-medium);
  }

  .page :global(.row) {
    display: flex;
    align-items: center;
    gap: 1.5ch;
    height: var(--row);
    white-space: nowrap;
  }

  .page :global(.row > .value) {
    flex: none;
    margin-left: auto;
    text-align: right;
  }

  .page :global(.date) {
    flex: none;
    width: 6ch;
  }

  .page :global(.name) {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .page :global(.corrected) {
    padding: 0 1ch;
    border: 1px solid var(--muted);
    border-radius: var(--radius-sm);
    font-size: var(--small);
    line-height: 3.4mm;
  }

  .page :global(.sum),
  .page :global(.total) {
    box-sizing: content-box; /* its line and the room under it come on top of a row's height */
    margin-top: 1mm;
    padding-top: 1mm;
    border-top: 1px solid var(--line);
  }

  .page :global(.total) {
    font-weight: var(--font-weight-bold);
  }

  /* === States === */

  @media print {
    .page {
      width: auto;
      height: auto;
      padding: 2mm 2mm 0;
    }

    :global([data-page]) + .page {
      break-before: page;
    }
  }
</style>
