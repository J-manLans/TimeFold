<!--
  The menu's Om tab ("The Om tab shows the version"): the app's version, read from the app itself so it is never typed
  by hand, under it the app's one line, then the zoom's keys ("The app is zoomed as a whole"): <OmTab />
-->
<script lang="ts">
  import { getVersion } from '@tauri-apps/api/app'
  import { onMount } from 'svelte'

  // === State ===

  let version = $state('')

  // === Logic ===

  onMount(() => {
    getVersion()
      .then((v) => (version = v))
      .catch((error: unknown) => console.error('The version could not be read', error))
  })
</script>

<div class="om">
  <p class="version">TimeFold {version}</p>
  <p class="line">Klicka in, klicka ut. Resten räknar TimeFold.</p>
  <p class="line">Ctrl + och Ctrl − ändrar storleken, Ctrl 0 återställer.</p>
</div>

<style>
  /* === Layout === */

  .om {
    display: grid;
    gap: 6px; /* between the version and the line */
  }

  p {
    margin: 0;
  }

  .version {
    color: var(--menu-text);
    font-size: var(--text-size-body);
  }

  .line {
    color: var(--menu-text-muted);
    font-size: var(--text-size-label);
  }
</style>
