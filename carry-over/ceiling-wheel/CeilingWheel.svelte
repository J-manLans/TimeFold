<!--
  The ceiling wheel, lifted from TimeFold (`src/lib/components/dashboard/CeilingWheel.svelte`), with the trend under it,
  quiet, with no label. A ring whose full lap is the month's ceiling: used hours fill it clockwise from 12 o'clock in the
  order they were worked, the pieces of the one it lights lit and the others' faded, the rest dimmed; hours over the
  ceiling lie on a second lap in the neon. Grey, one piece, with no colours handed in. The used hours sit in the middle,
  "AV 42:00 H" under them. With the pointer on the band, the over lap winds back so the first lap shows whole. The
  figures count to a new value; on opening they show at once. The wheel itself is WheelDrawing. It reads nothing of the
  app: it draws the month, trend and colours it is handed:
  <CeilingWheel {month} {trend} lights="dev" {colours} {fadedColours} still={motionOff} />
  PLUG: the colours. TimeFold works them out from the profile on screen against the dashboard's background (OKLab
  colour maths, in its `colours.ts`); here they are handed in, the faded ones too.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { balanceText, litRuns, shownSeconds, type CeilingMonth } from './wheel'
  import WheelDrawing from './WheelDrawing.svelte'

  // === Props ===

  let {
    month,
    trend,
    lights,
    colours: handed,
    fadedColours,
    still,
  }: {
    /** The month's ceiling, its pieces in the order worked, and the hours used */
    month: CeilingMonth
    /** The ceiling's trend, in seconds */
    trend: number
    /** Whose pieces are lit, by the `profile` a piece names; TimeFold's profile on screen */
    lights: string
    /** Base for the first lap, neon for the second, dimmed for what is unused; null greys it, one piece */
    colours: { base: string; neon: string; dimmed: string } | null
    /** What the pieces not lit wear on each lap */
    fadedColours: { base: string; neon: string }
    /** Whether motion is off, so new figures and the peek show at once */
    still: boolean
  } = $props()

  // === State ===

  let grey = $derived(handed === null)
  let greys = $state<{ base: string; neon: string; dimmed: string } | null>(null)
  let colours = $derived(handed ?? greys)

  // What is drawn: the used hours on their way to their new value, and the peek, 0 to 1
  const shownUsed = new Tween(0, { easing: cubicOut })
  const peek = new Tween(0, { easing: cubicOut })
  let peeking = $state(false)
  let motion = { count: 0, peek: 0 }

  let top = $derived(Math.min(shownUsed.current, 2 * month.ceiling))
  let runs = $derived(grey ? [{ from: 0, to: top, lit: true }] : litRuns(month.pieces, top, lights))
  let past = $derived(month.ceiling > 0 && shownUsed.current > month.ceiling && !peeking)

  // === Logic ===

  onMount(() => {
    const tokens = getComputedStyle(document.documentElement)
    const time = (name: string): number => parseFloat(tokens.getPropertyValue(name)) * 1000 || 0
    motion = { count: time('--balance-count'), peek: time('--wheel-peek') }
    greys = {
      base: tokens.getPropertyValue('--wheel-balance').trim(),
      neon: tokens.getPropertyValue('--wheel-balance-over').trim(),
      dimmed: tokens.getPropertyValue('--wheel-balance-dimmed').trim(),
    }
  })

  // New used hours: they count to them, as the minutes shown, so the wheel passes its ceiling when its number does; the
  // first show at once
  let first = true
  $effect(() => {
    const used = shownSeconds(month.used)
    const duration = first ? 0 : untrack(() => moving(motion.count))
    first = false
    void shownUsed.set(used, { duration })
  })

  // === Helpers ===

  /** Winds the over lap back or forward over --wheel-peek. Used as the pointer comes onto the band and leaves it */
  function setPeek(on: boolean): void {
    if (on === peeking) return
    peeking = on
    void peek.set(on ? 1 : 0, { duration: moving(motion.peek) })
  }

  /**
   * A motion time in milliseconds, or 0 in Stilla, read at each use so a change made with the app open counts at once.
   * Used for every Tween here
   */
  function moving(ms: number): number {
    return still ? 0 : ms
  }
</script>

{#if colours}
  <div class="wheel">
    <WheelDrawing
      used={shownUsed.current}
      ceiling={month.ceiling}
      {runs}
      {colours}
      fadedColours={grey ? colours : fadedColours}
      back={peek.current}
      {past}
      onBand={setPeek}
    />
    <span class="trend">{balanceText(trend)}</span>
  </div>
{/if}

<style>
  /* === Layout === */

  .wheel {
    display: grid;
    justify-items: center;
    gap: var(--spacing-sm);
  }

  .trend {
    color: var(--dashboard-text-muted);
    font-size: var(--text-size-body);
    font-variant-numeric: tabular-nums;
  }
</style>
