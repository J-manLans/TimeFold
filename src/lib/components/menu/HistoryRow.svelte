<!--
  Tid's first row ("Old history is pruned past three years"): "Historik", then "Rensa äldre än tre år automatiskt", a
  checkbox, on unless turned off and saved at once in the record, so it travels with the handover. On, the day's first
  start prunes the oldest month past three years; off, the prune line offers it: <HistoryRow />
-->
<script lang="ts">
  import { app } from '$lib/app.svelte'
  import SettingsRow from './SettingsRow.svelte'

  // === Helpers ===

  /** The setting saved at once */
  function set(on: boolean): void {
    if (app.record) void app.saveSettings({ ...app.record, autoPrune: on })
  }
</script>

<SettingsRow>
  <span class="label">Historik</span>
  <label class="check">
    <input
      type="checkbox"
      checked={app.record?.autoPrune ?? true}
      onchange={(event) => set(event.currentTarget.checked)}
    />
    Rensa äldre än tre år automatiskt
  </label>
</SettingsRow>

<style>
  /* === Layout === */

  .label {
    min-width: var(--menu-label-width);
    color: var(--menu-text-muted);
  }
</style>
