<!--
  Lifted from TimeFold (`src/lib/components/shared/WheelDrawing.svelte`). The ceiling wheel as drawn, on the screen and
  in the PDF report: a ring whose full lap is the
  ceiling, the used hours clockwise from 12 o'clock and the rest dimmed, hours over it on a second lap in the neon, and
  the used hours in the middle, "AV 42:00 H" under them. On paper the hours stand alone and a thin white line marks each
  end of the hours over. Drawn as the prototype draws it. It draws what it is handed and moves nothing itself:
  <WheelDrawing used={shown} ceiling={month.ceiling} {runs} {colours} {fadedColours} {past} />
-->
<script lang="ts" module>
  /**
   * The board the wheel is drawn on, in its own units, as the prototype has it: the ring's middle 75 from the centre,
   * the ticks inside it, the number and its label under the centre. On
   * paper the number is alone, centred, and the board is cut close to the ring
   */
  const BOARD = {
    size: 200,
    centre: 100,
    radius: 75,
    tickOuter: 52,
    tickInner: 49,
    tickInnerLong: 46,
    numberBaseline: 106,
    labelBaseline: 126,
    paper: { edge: 10, numberBaseline: 112 },
  }

  /** The wheel's 40 ticks, a long one every ten, as angles from 12 o'clock */
  const TICKS = Array.from({ length: 40 }, (_, i) => ({ angle: (i / 40) * 2 * Math.PI, long: i % 10 === 0 }))

  /** How far each piece of the ring starts early, tucked under the one before, so no gap shows where two meet */
  const TUCK = 3 * 60
</script>

<script lang="ts">
  import { onMount } from 'svelte'
  import { hoursText } from './wheel'

  // === Props ===

  let {
    used,
    ceiling,
    runs,
    colours,
    fadedColours,
    back = 0,
    past,
    onBand,
    paper = false,
  }: {
    /** The used hours drawn, and the ceiling, in seconds */
    used: number
    ceiling: number
    /** The used hours up to two laps, in the order worked, each stretch lit or faded */
    runs: { from: number; to: number; lit: boolean }[]
    /** The wheel's colours: base for the first lap, neon for the second, dimmed for what is unused */
    colours: { base: string; dimmed: string; neon: string }
    /** What the faded stretches wear on each lap */
    fadedColours: { base: string; neon: string }
    /** How far the over lap is wound back, 0 to 1 */
    back?: number
    /** Whether the number wears the neon */
    past: boolean
    /** Told whether the pointer is on the ring's band, as it moves */
    onBand?: (on: boolean) => void
    /** Whether it is drawn for the report */
    paper?: boolean
  } = $props()

  // === State ===

  let band = $state(0)
  let circumference = 2 * Math.PI * BOARD.radius
  let pieces = $derived(ring(colours))
  /** Where the hours over end on their lap, as a share of it; 0 with none */
  let over = $derived(ceiling > 0 ? Math.max(Math.min(used, 2 * ceiling) - ceiling, 0) / ceiling : 0)

  // === Logic ===

  onMount(() => {
    band = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--wheel-band'))
  })

  // === Helpers ===

  /**
   * What shows round the ring, as pieces that do not overlap, in the order drawn: the over lap, what is left of the
   * first lap, then the unused part. Used to draw the ring
   */
  function ring(c: { base: string; dimmed: string; neon: string }): { from: number; to: number; colour: string }[] {
    if (ceiling <= 0) return [{ from: 0, to: 1, colour: c.dimmed }]
    const top = Math.min(used, 2 * ceiling)
    const overEnd = Math.max(top - ceiling, 0) * (1 - back)
    const drawn: { from: number; to: number; colour: string }[] = []
    const add = (from: number, to: number, colour: string): void => {
      if (to <= from) return
      const last = drawn[drawn.length - 1]
      if (last?.colour === colour && last.to === from) last.to = to
      else drawn.push({ from, to, colour })
    }
    for (const run of runs)
      add(
        Math.max(run.from, ceiling) - ceiling,
        Math.min(run.to - ceiling, overEnd),
        run.lit ? c.neon : fadedColours.neon,
      )
    for (const run of runs)
      add(Math.max(run.from, overEnd), Math.min(run.to, ceiling), run.lit ? c.base : fadedColours.base)
    add(Math.min(top, ceiling), ceiling, c.dimmed)
    return drawn.map((piece) => ({ from: piece.from / ceiling, to: piece.to / ceiling, colour: piece.colour }))
  }

  /** The pointer on the ring's band, not its corners or its middle, winds the over lap back. Used on pointer moves */
  function follow(event: PointerEvent): void {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * BOARD.size - BOARD.centre
    const y = ((event.clientY - box.top) / box.height) * BOARD.size - BOARD.centre
    onBand?.(Math.abs(Math.hypot(x, y) - BOARD.radius) <= band / 2)
  }
</script>

{#if band > 0}
  <svg
    class:paper
    viewBox={paper
      ? `${BOARD.paper.edge} ${BOARD.paper.edge} ${BOARD.size - 2 * BOARD.paper.edge} ${BOARD.size - 2 * BOARD.paper.edge}`
      : `0 0 ${BOARD.size} ${BOARD.size}`}
    role="img"
    aria-label="Takhjul"
    onpointermove={follow}
    onpointerleave={() => onBand?.(false)}
  >
    <g transform="rotate(-90 {BOARD.centre} {BOARD.centre})">
      {#if pieces.length === 1}
        <circle cx={BOARD.centre} cy={BOARD.centre} r={BOARD.radius} stroke={pieces[0].colour} stroke-width={band} />
      {:else}
        {#each pieces as piece, i (i)}
          {@const from = piece.from - TUCK / Math.max(ceiling, 1)}
          <circle
            cx={BOARD.centre}
            cy={BOARD.centre}
            r={BOARD.radius}
            stroke={piece.colour}
            stroke-width={band}
            stroke-dasharray="{(piece.to - from) * circumference} {circumference}"
            stroke-dashoffset={-from * circumference}
          />
        {/each}
      {/if}
    </g>
    {#if paper && over > 0}
      {#each [0, over] as turn, i (i)}
        {@const x = Math.sin(turn * 2 * Math.PI)}
        {@const y = -Math.cos(turn * 2 * Math.PI)}
        <line
          class="edge"
          x1={BOARD.centre + (BOARD.radius - band / 2) * x}
          y1={BOARD.centre + (BOARD.radius - band / 2) * y}
          x2={BOARD.centre + (BOARD.radius + band / 2) * x}
          y2={BOARD.centre + (BOARD.radius + band / 2) * y}
        />
      {/each}
    {/if}
    {#each TICKS as tick (tick.angle)}
      <line
        class="tick"
        x1={BOARD.centre + BOARD.tickOuter * Math.sin(tick.angle)}
        y1={BOARD.centre - BOARD.tickOuter * Math.cos(tick.angle)}
        x2={BOARD.centre + (tick.long ? BOARD.tickInnerLong : BOARD.tickInner) * Math.sin(tick.angle)}
        y2={BOARD.centre - (tick.long ? BOARD.tickInnerLong : BOARD.tickInner) * Math.cos(tick.angle)}
      />
    {/each}
    <text
      class="number"
      x={BOARD.centre}
      y={paper ? BOARD.paper.numberBaseline : BOARD.numberBaseline}
      fill={past ? colours.neon : colours.base}
    >
      {hoursText(used)}
    </text>
    {#if !paper}
      <!-- PLUG: "AV 42:00 H", the ceiling in hours -->
      <text class="label" x={BOARD.centre} y={BOARD.labelBaseline}>AV {hoursText(ceiling)} H</text>
    {/if}
  </svg>
{/if}

<style>
  /* === Layout === */

  svg {
    --diameter: 200px;

    display: block;
    width: var(--diameter);
    height: var(--diameter);
  }

  circle {
    fill: none;
  }

  .tick {
    stroke: var(--wheel-tick);
    stroke-width: 1;
  }

  .number {
    font-family: var(--font-display);
    font-size: var(--text-size-display-md);
    font-stretch: var(--font-display-stretch);
    font-weight: var(--font-display-weight);
    text-anchor: middle;
  }

  .label {
    fill: var(--dashboard-ink);
    font-family: var(--font-text);
    font-size: var(--text-size-label);
    letter-spacing: var(--tracking-widest);
    text-anchor: middle;
  }

  .edge {
    stroke: #fff;
    stroke-width: 2.5; /* in the board's units, so it shows in print */
  }

  /* === States === */

  svg.paper {
    --diameter: 43mm;
  }
</style>
