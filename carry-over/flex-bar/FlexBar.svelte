<!--
  The flex bar, lifted from TimeFold (`src/lib/components/dashboard/FlexBar.svelte`): a value as a number, centred, over
  a bar from a 0 line, minus to the left in the base colour and plus to the right in the neon; exactly 0 is a dimmed
  marker that slowly breathes. Ten marks a side run to the scale's end, whose mark and label wear that side's colour.
  The number and the bar count to a new value together, and the scale grows or shrinks with a short animation; on
  opening, both show at once. The bar itself is BarDrawing. It reads nothing of the app: it draws the value and colours
  it is handed:
  <FlexBar seconds={value} colours={{ base, neon, dimmed }} still={motionOff} />
  PLUG: the colours. TimeFold hands it the balance profile's, worked out against the dashboard's background; here any
  three colours do.
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import { Tween } from 'svelte/motion'
  import { cubicOut } from 'svelte/easing'
  import { balanceText, barScale, barSide } from './bar'
  import BarDrawing from './BarDrawing.svelte'

  // === Props ===

  let {
    seconds,
    colours: roles,
    still,
  }: {
    /** The balance, in seconds */
    seconds: number
    /** Base for minus, neon for plus, dimmed for the marker at 0 */
    colours: { base: string; neon: string; dimmed: string }
    /** Whether motion is off, so a new balance shows at once */
    still: boolean
  } = $props()

  // === State ===

  let scale = $state<number | null>(null)

  // What is drawn: the balance and the scale on their way to their new values
  const shown = new Tween(0, { easing: cubicOut })
  const shownScale = new Tween(0, { easing: cubicOut })
  let motion = { count: 0, scale: 0 }

  let value = $derived(shown.current)
  let side = $derived(barSide(value))
  let numberColour = $derived(side === 'minus' ? roles.base : side === 'plus' ? roles.neon : 'var(--dashboard-text)')

  // === Logic ===

  onMount(() => {
    const tokens = getComputedStyle(document.documentElement)
    const time = (name: string): number => parseFloat(tokens.getPropertyValue(name)) * 1000 || 0
    motion = { count: time('--balance-count'), scale: time('--bar-scale-change') }
  })

  // A new balance: the scale follows it, and the number and the bar count to it; the first one shows at once
  let first = true
  $effect(() => {
    const next = barScale(
      seconds,
      untrack(() => scale),
    )
    const opening = first || untrack(() => still)
    first = false
    scale = next
    void shown.set(seconds, { duration: opening ? 0 : motion.count })
    void shownScale.set(next, { duration: opening ? 0 : motion.scale })
  })
</script>

<div class="balance">
  <div class="number" style:color={numberColour}>{balanceText(value)}</div>
  <BarDrawing seconds={value} scale={shownScale.current} end={scale ?? 0} colours={roles} />
</div>

<style>
  /* === Layout === */

  .balance {
    display: grid;
    gap: var(--spacing-sm);
  }

  .number {
    font-family: var(--font-display);
    font-size: var(--text-size-display-lg);
    font-stretch: var(--font-display-stretch);
    font-weight: var(--font-display-weight);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--tracking-wide);
    line-height: var(--leading-none);
    text-align: center;
  }
</style>
