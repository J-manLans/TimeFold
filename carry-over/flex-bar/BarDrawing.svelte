<!--
  The flex bar as drawn, lifted from TimeFold (`src/lib/components/shared/BarDrawing.svelte`), where it is drawn on the
  screen and in the PDF report: a bar from the 0 line, minus to the left in the base colour and plus to the right in the
  neon, a dimmed marker at exactly 0, and ten marks a side to the scale's end, whose mark and label wear that side's
  colour. On paper its labels are larger and nothing moves. It draws what it is handed and moves nothing itself:
  <BarDrawing seconds={value} scale={shownScale.current} end={scale} colours={roles} />
-->
<script lang="ts" module>
  /**
   * The board the bar is drawn on, in its own units, as the prototype has it: the 0 line in the middle of a 400 wide
   * board, each side 180 long, the line from 2 to 36 and the marks hanging from it, the labels under them. On
   * paper the labels are larger, so they sit lower and the board is taller
   */
  const BOARD = {
    width: 400,
    height: 48,
    centre: 200,
    half: 180,
    middle: 19,
    lineTop: 2,
    lineBottom: 36,
    markTop: 32,
    endMarkTop: 30,
    labelBaseline: 47,
    paper: { height: 56, labelBaseline: 51 },
    zeroWidth: 16,
    corner: 9,
    least: 2,
  }

  /** The ten marks of a side, as shares of it from the 0 line out */
  const MARKS = Array.from({ length: 10 }, (_, i) => (i + 1) / 10)
</script>

<script lang="ts">
  import { onMount } from 'svelte'
  import { barReach, barSide } from './bar'

  // === Props ===

  let {
    seconds,
    scale,
    end,
    colours: roles,
    paper = false,
  }: {
    /** The balance drawn, in seconds */
    seconds: number
    /** What a side's full length is worth as drawn, in seconds; on its way to `end` while the scale changes */
    scale: number
    /** The scale its ends are labelled with, in seconds */
    end: number
    /** Base for minus, neon for plus, dimmed for the marker at 0 */
    colours: { base: string; neon: string; dimmed: string }
    /** Whether it is drawn for the report */
    paper?: boolean
  } = $props()

  // === State ===

  /** The bar's thickness on the board: the wheel's band times --bar-share, read from the tokens once mounted */
  let thickness = $state(0)
  let side = $derived(barSide(seconds))
  let reach = $derived(scale > 0 ? barReach(seconds, scale) * BOARD.half : 0)
  let top = $derived(BOARD.middle - thickness / 2)
  let baseline = $derived(paper ? BOARD.paper.labelBaseline : BOARD.labelBaseline)

  // === Logic ===

  onMount(() => {
    const tokens = getComputedStyle(document.documentElement)
    thickness = parseFloat(tokens.getPropertyValue('--wheel-band')) * parseFloat(tokens.getPropertyValue('--bar-share'))
  })

  // === Helpers ===

  /**
   * The bar from the 0 line to its reach, rounded only at its outer end, square against the line. Used to draw a
   * balance off 0
   */
  function barPath(length: number, toRight: boolean): string {
    const s = toRight ? 1 : -1
    const len = Math.max(length, BOARD.least)
    const r = Math.min(BOARD.corner, len, thickness / 2)
    const x0 = BOARD.centre
    const x1 = BOARD.centre + s * len
    const sweep = toRight ? 1 : 0
    const bottom = top + thickness
    return (
      `M${x0},${top} L${x1 - s * r},${top} A${r},${r} 0 0 ${sweep} ${x1},${top + r} ` +
      `L${x1},${bottom - r} A${r},${r} 0 0 ${sweep} ${x1 - s * r},${bottom} L${x0},${bottom} Z`
    )
  }
</script>

{#if thickness > 0}
  <svg
    class:paper
    viewBox="0 0 {BOARD.width} {paper ? BOARD.paper.height : BOARD.height}"
    role="img"
    aria-label="Saldostapel"
  >
    {#if side === 'zero'}
      <rect
        class="zero"
        x={BOARD.centre - BOARD.zeroWidth / 2}
        y={top}
        width={BOARD.zeroWidth}
        height={thickness}
        rx={Math.min(BOARD.zeroWidth / 2, thickness / 2)}
        fill={roles.dimmed}
      />
    {:else}
      <path d={barPath(reach, side === 'plus')} fill={side === 'plus' ? roles.neon : roles.base} />
    {/if}
    <line class="zero-line" x1={BOARD.centre} x2={BOARD.centre} y1={BOARD.lineTop} y2={BOARD.lineBottom} />
    {#each [-1, 1] as s (s)}
      {@const colour = s < 0 ? roles.base : roles.neon}
      {#each MARKS as share (share)}
        <line
          class="mark"
          x1={BOARD.centre + s * BOARD.half * share}
          x2={BOARD.centre + s * BOARD.half * share}
          y1={share === 1 ? BOARD.endMarkTop : BOARD.markTop}
          y2={BOARD.lineBottom}
          style:stroke={share === 1 ? colour : undefined}
        />
      {/each}
      <!-- PLUG: the scale's labels, in hours here -->
      <text class="label" x={BOARD.centre + s * BOARD.half} y={baseline} style:fill={colour}>
        {s < 0 ? '−' : '+'}{Math.round(end / 3600)}h
      </text>
    {/each}
  </svg>
{/if}

<style>
  /* === Layout === */

  svg {
    display: block;
    width: 100%;
    height: 48px; /* the bar with its scale */
    overflow: visible;
  }

  .zero-line {
    stroke: var(--bar-zero);
    stroke-width: 1.5px;
  }

  .mark {
    stroke: var(--dashboard-ink);
    stroke-width: 1;
  }

  .label {
    font-family: var(--font-text);
    font-size: var(--text-size-label);
    text-anchor: middle;
  }

  /* === States === */

  svg.paper {
    height: auto;
  }

  .paper .label {
    font-size: 13px; /* in the board's units, as the report's small text */
  }

  /* Exactly 0: the marker slowly widens and narrows, at rest; on paper it stays */
  svg:not(.paper) .zero {
    transform-box: fill-box;
    transform-origin: center;
    animation: breathe 3.2s ease-in-out infinite; /* the marker at exactly 0 widens and narrows over this */
  }

  @keyframes breathe {
    0%,
    100% {
      transform: scaleX(1);
    }

    50% {
      transform: scaleX(1.6); /* how wide it gets, against its rest */
    }
  }
</style>
