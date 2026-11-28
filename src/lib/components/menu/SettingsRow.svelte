<!--
  A tab's row of plain settings that hold for the whole app, first in the tab and set apart from the rest by a dashed
  line: Profiler's "Efter skatt" and "Skatt och avgifter", Tid's "Historik" ("The menu has tabs, with every value
  locked behind "Ändra""). It lays out what it is handed: <SettingsRow>…</SettingsRow>
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  // === Props ===

  let { children }: { children: Snippet } = $props()
</script>

<div class="row">
  {@render children()}
</div>

<style>
  /* === Layout === */

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-md);
    min-height: var(--menu-value-row);
    padding: var(--spacing-md) 0;
    border-bottom: 1px dashed var(--menu-line);
  }
</style>
