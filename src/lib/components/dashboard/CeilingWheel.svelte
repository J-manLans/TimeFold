<!--
  The ceiling wheel ("The ceiling wheel"), with the ceiling's trend under it ("The ceiling's trend"), quiet, with no
  label. A ring whose
  full lap is the month's ceiling: used hours fill it clockwise from 12 o'clock in the order they were worked, the
  profile on screen's pieces lit and the others' faded, the rest dimmed; hours over the ceiling lie on a second lap in
  the neon. Grey, one piece, while the balance profile is on screen. The used hours sit in the middle, "AV 42:00
  H" under them. With the pointer on the band, the over lap winds back so the first lap shows whole. The figures count
  to a new value as the balance does; on opening they show at once. The wheel itself is WheelDrawing. It
  reads nothing of the app: it draws the month, trend and colours it is handed, so the dashboard places
  it: <CeilingWheel month={w.month} trend={w.trend} wearer={w.wearer} {panel} still={app.still} />
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { colourRoles, dimmed, faded } from '$lib/modules/shared/colours'
  import { balanceText } from '$lib/modules/shared/figures'
  import { shownSeconds, type CeilingMonth } from '$lib/modules/shared/counting'
  import WheelDrawing from '$lib/components/shared/WheelDrawing.svelte'
  import type { Profile } from '$lib/modules/shared/record'

  // === Props ===

  let {
    month,
    trend,
    wearer,
    panel,
    still,
  }: {
    /** The month's ceiling, its pieces in the order worked, and the hours used */
    month: CeilingMonth
    /** The ceiling's trend, in seconds */
    trend: number
    /** The profile whose colours it wears and whose pieces it lights; null greys it, one piece */
    wearer: Profile | null
    /** The dashboard's background as #rrggbb, which the dimmed and faded colours are worked out against */
    panel: string
    /** Whether motion is off, so new figures and the peek show at once */
    still: boolean
  } = $props()

  // === State ===

  let grey = $derived(wearer === null)
  let greys = $state<{ base: string; neon: string } | null>(null)
  let colours = $derived.by(() => {
    if (wearer === null) return greys ? { ...greys, dimmed: dimmed(greys.base, panel) } : null
    return colourRoles(wearer, panel)
  })

  // What is drawn: the used hours on their way to their new value, and the peek, 0 to 1
  const shownUsed = new Tween(0, { easing: cubicOut })
  const peek = new Tween(0, { easing: cubicOut })
  let peeking = $state(false)
  let motion = { count: 0, peek: 0 }

  let top = $derived(Math.min(shownUsed.current, 2 * month.ceiling))
  let runs = $derived(grey ? [{ from: 0, to: top, lit: true }] : litRuns(top))
  let past = $derived(month.ceiling > 0 && shownUsed.current > month.ceiling && !peeking)

  // === Logic ===

  onMount(() => {
    const tokens = getComputedStyle(document.documentElement)
    const time = (name: string): number => parseFloat(tokens.getPropertyValue(name)) * 1000 || 0
    motion = { count: time('--balance-count'), peek: time('--wheel-peek') }
    greys = {
      base: tokens.getPropertyValue('--wheel-balance').trim(),
      neon: tokens.getPropertyValue('--wheel-balance-over').trim(),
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

  /** The month's pieces up to `top`, lit where the profile on screen worked them. Used for what the drawing lights */
  function litRuns(top: number): { from: number; to: number; lit: boolean }[] {
    const runs: { from: number; to: number; lit: boolean }[] = []
    let at = 0
    for (const piece of month.pieces) {
      const from = at
      const to = Math.min(at + piece.seconds, top)
      const lit = piece.profile === wearer?.id
      at += piece.seconds
      if (to <= from) continue
      const last = runs[runs.length - 1]
      if (last?.lit === lit) last.to = to
      else runs.push({ from, to, lit })
    }
    return runs
  }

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
      fadedColours={{ base: faded(colours.base, panel), neon: faded(colours.neon, panel) }}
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
