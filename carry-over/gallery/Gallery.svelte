<!--
  The gallery: each interface part in carry-over/ working, a section each, with sample values and controls that move
  them, so a copy is seen to work before a project relies on it. A new part adds its section here.
-->
<script lang="ts">
  import '../flex-bar/tokens.css'
  import FlexBar from '../flex-bar/FlexBar.svelte'

  // === State ===

  const HOUR = 3600

  /** TimeFold's first profile's colours on its dark dashboard */
  const COLOURS = { base: '#7ed6d5', neon: '#fc0055', dimmed: '#2c4346' }

  let seconds = $state(3 * HOUR + 20 * 60)
  let still = $state(false)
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
