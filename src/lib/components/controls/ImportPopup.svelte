<!--
  The handover's popup ("Handover between machines"), in the popups' frame over the controls side, its heading
  centred. It asks before anything is replaced: "Importen ersätter den här datorns data med filens, med de val du
  gör nedan.", when the file was made, then up to three folded lists, each shown only with rows in it: what the file
  adds, every row ticked; what only this machine has, every row unticked, in the warning colour; and the clashes,
  one row each with its two versions one under the other as a pick, the file's picked, in the warning colour too. A
  folded line says how many rows its list holds. "Ersätt" replaces after a copy; "Avbryt", Esc or a click outside
  changes nothing. A file that is not a record is refused in the same popup; one of a newer version gets the
  start-up's words and "Installera", which closes the popup and goes on into the update's steps on the menu's locked
  panel. An export that could not be saved is said here too, under "Exportera".
-->
<script lang="ts">
  import { app } from '$lib/app.svelte'
  import ChoiceButton from '$lib/components/shared/ChoiceButton.svelte'
  import Popup from '$lib/components/shared/Popup.svelte'
  import { NEWER } from '$lib/components/menu/Recovery.svelte'
  import { madeLine, pick, tick, type Row } from '$lib/modules/shared/handover'
  import type { Snippet } from 'svelte'

  // === State ===

  let main: ChoiceButton | undefined = $state()
  /** Whether the popup is open: a pick or a tick changes what it holds, never this */
  let open = $derived(app.importing !== null)
  let asking = $derived(app.importing?.kind === 'asking' ? app.importing : null)
  let refused = $derived(app.importing?.kind === 'refused' ? app.importing.why : null)
  /** An export that could not be saved, which the popup says in place of an import */
  let notSaved = $derived(app.importing?.kind === 'not-saved')
  /** Whether there is nothing to choose, only words to read */
  let closeOnly = $derived(notSaved || refused === 'not-a-record')
  let made = $derived(asking ? madeLine(asking.file) : null)
  /** Which lists are unfolded; every one starts folded */
  let unfolded = $state<Record<string, boolean>>({})

  // === Logic ===

  // The focus starts on the main choice, and every list starts folded, each time the popup opens, and only then
  $effect(() => {
    if (!open) return
    unfolded = {}
    queueMicrotask(() => main?.focus())
  })

  // === Helpers ===

  /** "N ändringar", or "1 ändring" */
  function changes(n: number): string {
    return n === 1 ? '1 ändring' : `${n} ändringar`
  }

  /** Whether a row is kept: the file's unless unticked, this machine's once ticked */
  function kept(row: Row, side: 'adds' | 'only'): boolean {
    if (!asking) return false
    return side === 'adds' ? !asking.picks.unticked.has(row.id) : asking.picks.ticked.has(row.id)
  }

  /** A row's checkbox clicked */
  function toggle(row: Row, on: boolean): void {
    if (asking) app.setPicks(tick(asking.comparison, asking.picks, row.id, on))
  }

  /** A clash's version picked: this machine's, or the file's */
  function choose(id: string, mine: boolean): void {
    if (asking) app.setPicks(pick(asking.comparison, asking.picks, id, mine))
  }

  /** The main choice: "Ersätt", or "Installera" for a file of a newer version, which hands over to the update's panel */
  async function confirm(): Promise<void> {
    if (refused !== 'newer') {
      await app.replaceWithImport()
      return
    }
    app.cancelImport()
    await app.installUpdate()
  }
</script>

{#snippet fold(key: string, head: string, warn: boolean, body: Snippet)}
  <div class="list" class:open={unfolded[key]} class:warn>
    <button
      class="head"
      type="button"
      aria-expanded={unfolded[key] ?? false}
      onclick={() => (unfolded = { ...unfolded, [key]: !unfolded[key] })}
    >
      {head}<span class="chevron" aria-hidden="true">›</span>
    </button>
    <div class="wrap" inert={!unfolded[key]}>
      <div class="clip">{@render body()}</div>
    </div>
  </div>
{/snippet}

<Popup
  {open}
  heading={notSaved ? 'Exportera' : 'Importera'}
  surface="popup"
  over="side"
  centred
  onclose={() => app.cancelImport()}
>
  <div class="body">
    {#if notSaved}
      <p class="line warn">Filen kunde inte sparas.</p>
    {:else if refused === 'not-a-record'}
      <p class="line warn">Filen är ingen TimeFold-fil, så inget importerades.</p>
    {:else if refused === 'newer'}
      <p class="line">{NEWER.title}</p>
      <p class="note">{NEWER.line}</p>
    {:else if asking}
      <p class="line">Importen ersätter den här datorns data med filens, med de val du gör nedan.</p>
      {#if made}<p class="note">{made}</p>{/if}
      {@const c = asking.comparison}
      <div class="lists">
        {#if c.adds.length > 0}
          {#snippet adds()}
            <ul class="rows">
              {#each c.adds as row (row.id)}
                <li>
                  <label class="check">
                    <input
                      type="checkbox"
                      checked={kept(row, 'adds')}
                      onchange={(event) => toggle(row, event.currentTarget.checked)}
                    />
                    {row.text}
                  </label>
                </li>
              {/each}
            </ul>
          {/snippet}
          {@render fold('adds', `Filen har ${changes(c.adds.length)} som saknas här`, false, adds)}
        {/if}
        {#if c.only.length > 0}
          {#snippet only()}
            <ul class="rows">
              {#each c.only as row (row.id)}
                <li>
                  <label class="check">
                    <input
                      type="checkbox"
                      checked={kept(row, 'only')}
                      onchange={(event) => toggle(row, event.currentTarget.checked)}
                    />
                    {row.text}
                  </label>
                </li>
              {/each}
            </ul>
          {/snippet}
          {@render fold('only', `Den här datorn har ${changes(c.only.length)} som saknas i filen`, true, only)}
        {/if}
        {#if c.clashes.length > 0}
          {#snippet clashes()}
            <ul class="rows">
              {#each c.clashes as clash (clash.id)}
                <li class="clash">
                  <span>{clash.text}</span>
                  <span class="picks">
                    <label class="check">
                      <input
                        type="radio"
                        name={clash.id}
                        checked={!asking.picks.mine.has(clash.id)}
                        onchange={() => choose(clash.id, false)}
                      />
                      {clash.theirs} · filens
                    </label>
                    <label class="check">
                      <input
                        type="radio"
                        name={clash.id}
                        checked={asking.picks.mine.has(clash.id)}
                        onchange={() => choose(clash.id, true)}
                      />
                      {clash.mine} · här
                    </label>
                  </span>
                </li>
              {/each}
            </ul>
          {/snippet}
          {@render fold('clashes', c.clashes.length === 1 ? '1 krock' : `${c.clashes.length} krockar`, true, clashes)}
        {/if}
      </div>
    {/if}
    <div class="buttons">
      {#if !closeOnly}
        <ChoiceButton label={refused === 'newer' ? NEWER.main : 'Ersätt'} onclick={confirm} bind:this={main} />
      {/if}
      <ChoiceButton label={closeOnly ? 'Stäng' : 'Avbryt'} onclick={() => app.cancelImport()} />
    </div>
    {#if refused === 'newer'}
      <p class="note">{NEWER.note}</p>
    {/if}
  </div>
</Popup>

<style>
  /* === Layout === */

  .body {
    --choice-scale: 0.42; /* "Ersätt" and "Avbryt" against "Starta jobb", as the late popup's choices */
    display: grid;
    justify-items: center;
    gap: var(--spacing-lg);
    width: min(52ch, 80vw); /* room for a row's day, profile and times on one line */
    text-align: center;
  }

  p {
    margin: 0;
    text-wrap: balance;
  }

  .line {
    font-size: var(--text-size-body);
  }

  .note {
    font-size: var(--text-size-label);
    color: var(--surface-muted);
  }

  .lists {
    display: grid;
    gap: var(--spacing-sm);
    justify-self: stretch;
    text-align: left;
  }

  .head {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
    width: 100%;
    padding: var(--spacing-xs) 0;
    border: 0;
    background: none;
    color: var(--surface-text);
    font: inherit;
    font-size: var(--text-size-body);
    text-align: left;
    cursor: pointer;
  }

  .chevron {
    color: var(--surface-muted);
    transition: transform var(--speed-ui) ease;
  }

  /* Folded and unfolded as "Arkiverade" is: the height grows while the rows fade in */
  .wrap {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--speed-ui) var(--ease-grow);
  }

  .clip {
    min-height: 0;
    overflow: hidden;
    opacity: 0;
    transition: opacity var(--speed-ui) ease;
  }

  .rows {
    display: grid;
    gap: 2px; /* between the rows of a list */
    max-height: 200px; /* an unfolded list at its tallest; past it, it scrolls */
    margin: 0;
    padding: var(--spacing-xxs) 0 var(--spacing-xs) 22px;
    overflow-y: auto;
    font-size: var(--text-size-label);
    list-style: none;
  }

  /* A row's words wrap beside their box, its box on their first line, centred on it as on a row of one line */
  .rows .check {
    align-items: start;
  }

  .rows .check input {
    margin-top: calc((1lh - var(--box)) / 2);
  }

  /* A clash: what it is, then its two versions one under the other, one picked */
  .clash {
    display: grid;
    gap: 3px;
  }

  .picks {
    display: grid;
    justify-items: start;
    gap: 2px;
    padding-left: var(--spacing-md);
  }

  .buttons {
    display: flex;
    gap: var(--spacing-md);
  }

  /* === States === */

  .list.open .chevron {
    transform: rotate(90deg);
  }

  .list.open .wrap {
    grid-template-rows: 1fr;
  }

  .list.open .clip {
    opacity: 1;
  }

  /* What only this machine has, and the clashes: a loss left at the defaults */
  .list.warn .head,
  .line.warn {
    color: var(--popup-warn);
  }
</style>
