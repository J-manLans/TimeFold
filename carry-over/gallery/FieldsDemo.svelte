<!--
  The fields at work, for the gallery: a value that opens into its field, Enter keeping it and Esc or a click elsewhere
  dropping it, a refused value red and still open; a person's name; and a break's length with its reading.
-->
<script lang="ts">
  import '../fields/tokens.css'
  import '../fields/fields.css'
  import { field, widthOf } from '../fields/field'
  import { fitsAmount, fitsPersonName, takes } from '../fields/takes'
  import { durationShape } from '../fields/durationShape'
  import { BREAK, durationText, readDuration } from '../fields/timeInput'

  // === State ===

  let percent = $state(25)
  let editing = $state(false)
  let typed = $state('')
  let refused = $state(false)
  let width = $state('')
  let tag: HTMLButtonElement | undefined = $state()

  let name = $state('')
  let pause = $state('')
  let reading = $derived(readDuration(pause, BREAK))

  // === Helpers ===

  /** The tag turned into its field, at the tag's width */
  function open(event: MouseEvent): void {
    width = widthOf(event.currentTarget)
    typed = String(percent).replace('.', ',')
    refused = false
    editing = true
  }

  /** Enter: kept when it is 0 to under 100, otherwise red and still open */
  function keep(): void {
    const value = Number(typed.replace(',', '.').replace(/\s/g, ''))
    if (typed.trim() === '' || !(value >= 0 && value < 100)) {
      refused = true
      return
    }
    percent = value
    editing = false
    queueMicrotask(() => tag?.focus())
  }

  /** Esc or leaving: back to the tag as it was */
  function drop(byEsc: boolean): void {
    editing = false
    if (byEsc) queueMicrotask(() => tag?.focus())
  }
</script>

<div class="rows">
  <div class="row">
    <span>Skatt och avgifter, 0 to 99</span>
    {#if editing}
      <input
        class="field"
        class:warn={refused}
        style:width
        value={typed}
        oninput={() => (refused = false)}
        {@attach takes(fitsAmount, (text) => (typed = text))}
        {@attach field({ keep, drop })}
      />
    {:else}
      <button bind:this={tag} type="button" class="field" onclick={open}>
        {String(percent).replace('.', ',')} %
      </button>
    {/if}
  </div>
  <label class="row">
    <span>A name: letters, hyphens, apostrophes</span>
    <input class="field" value={name} {@attach takes(fitsPersonName, (text) => (name = text))} />
  </label>
  <label class="row">
    <span>A break: 45 or 1:20</span>
    <input class="field" value={pause} {@attach durationShape(BREAK, (text) => (pause = text))} />
    <span class="reading">{reading === null ? '' : durationText(reading)}</span>
  </label>
</div>

<style>
  .rows {
    display: grid;
    gap: 12px;
  }

  .row {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .row > span:first-child {
    min-width: 16rem;
  }

  button.field {
    cursor: pointer;
  }

  .reading {
    opacity: 0.7;
  }
</style>
