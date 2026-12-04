<!--
  The gallery: each interface part in carry-over/ working, a section each, with sample values and controls that move
  them, so a copy is seen to work before a project relies on it. A new part adds its section here.
-->
<script lang="ts">
  import '../flex-bar/tokens.css'
  import '../ceiling-wheel/tokens.css'
  import FlexBar from '../flex-bar/FlexBar.svelte'
  import CeilingWheel from '../ceiling-wheel/CeilingWheel.svelte'
  import FieldsDemo from './FieldsDemo.svelte'
  import CalendarDemo from './CalendarDemo.svelte'
  import LockedValueDemo from './LockedValueDemo.svelte'

  // === State ===

  const HOUR = 3600

  /** TimeFold's first profile's colours on its dark dashboard */
  const COLOURS = { base: '#7ed6d5', neon: '#fc0055', dimmed: '#2c4346' }

  let seconds = $state(3 * HOUR + 20 * 60)
  let still = $state(false)

  /** A second profile's colours on the dark dashboard, and both profiles' faded ones, as TimeFold works them out */
  const DEV = { base: '#a99cf0', neon: '#fdee00', dimmed: '#36354d' }
  const DEV_FADED = { base: '#8681ad', neon: '#c1bb65' }
  const CEILING = 34 * HOUR + 39 * 60

  /** The month's pieces, Dev's and Org's, in the order worked */
  let pieces = $state([
    { profile: 'dev', seconds: 6 * HOUR },
    { profile: 'org', seconds: 4 * HOUR },
    { profile: 'dev', seconds: 8 * HOUR },
  ])
  let used = $derived(pieces.reduce((sum, piece) => sum + piece.seconds, 0))
  let greyWheel = $state(false)
</script>

<main>
  <h1>Carry-over gallery</h1>

  <section>
    <h2>Flex bar <code>flex-bar/</code></h2>
    <div class="panel">
      <FlexBar {seconds} colours={COLOURS} {still} />
    </div>
    <div class="controls">
      {#each [-60, -5, -1, 1, 5, 60] as hours (hours)}
        <button type="button" onclick={() => (seconds += hours * HOUR)}
          >{hours > 0 ? '+' : '−'}{Math.abs(hours)} h</button
        >
      {/each}
      <button type="button" onclick={() => (seconds = 0)}>0</button>
      <button type="button" onclick={() => (seconds = 20)}>+20 s</button>
      <label><input type="checkbox" bind:checked={still} /> Still (no motion)</label>
    </div>
  </section>

  <section>
    <h2>Ceiling wheel <code>ceiling-wheel/</code></h2>
    <div class="panel">
      <CeilingWheel
        month={{ ceiling: CEILING, pieces, used }}
        trend={used - CEILING}
        lights="dev"
        colours={greyWheel ? null : DEV}
        fadedColours={DEV_FADED}
        {still}
      />
    </div>
    <div class="controls">
      <button type="button" onclick={() => (pieces = [...pieces, { profile: 'dev', seconds: 5 * HOUR }])}
        >+5 h Dev</button
      >
      <button type="button" onclick={() => (pieces = [...pieces, { profile: 'org', seconds: 5 * HOUR }])}
        >+5 h Org</button
      >
      <button type="button" onclick={() => (pieces = pieces.slice(0, -1))}>Undo a piece</button>
      <label><input type="checkbox" bind:checked={greyWheel} /> Grey (no colours)</label>
      <span>Rest the pointer on the ring to wind the over lap back.</span>
    </div>
  </section>

  <section>
    <h2>Fields <code>fields/</code></h2>
    <FieldsDemo />
  </section>

  <section>
    <h2>Calendar <code>calendar/</code></h2>
    <CalendarDemo />
  </section>

  <section>
    <h2>Locked value <code>locked-value/</code></h2>
    <LockedValueDemo />
  </section>
</main>

<style>
  /* === Layout === */

  main {
    display: grid;
    gap: 32px;
    max-width: 720px;
    margin: 0 auto;
    padding: 32px;
    font-family: system-ui, sans-serif;
  }

  h1,
  h2 {
    margin: 0;
  }

  section {
    display: grid;
    gap: 12px;
  }

  /* What the part sits on in TimeFold: the dashboard, as wide as there */
  .panel {
    width: 440px;
    padding: 24px;
    border-radius: 12px;
    background: var(--dashboard-background);
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
</style>
