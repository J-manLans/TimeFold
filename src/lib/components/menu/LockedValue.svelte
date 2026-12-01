<!--
  A value in the menu, locked behind "Ändra" ("The menu has tabs, with every value locked behind "Ändra""): its label,
  then its text, with "Ändra" under the text. "Ändra" turns into the value's field in its own place, its text
  selected, while the text above stays as it was; Enter confirms. A value that changes the counting then asks from
  when: the field turns into what waits, its date button opening on `opensOn`, "Spara", which has the focus, and
  "Avbryt", and Enter presses the button it is on. A refused value keeps its field or its date open, the reason in the
  warning red, until it is fixed, Esc drops it, or a click outside does. Only one value is open at a time. "Tidigare
  värden" with a count opens the earlier values and the dates they held: <LockedValue label="Heltid" text="38h 15min /
  vecka" fieldText="38:15" read={readWeek} save={saveWeek} dated />
-->
<script lang="ts" generics="T">
  import { app } from '$lib/app.svelte'
  import { localDay } from '$lib/modules/shared/counting'
  import { dateInWords } from '$lib/modules/shared/dates'
  import { durationShape } from '$lib/modules/shared/durationShape'
  import type { Day } from '$lib/modules/shared/record'
  import type { DurationField } from '$lib/modules/shared/timeInput'
  import ComingNote from './ComingNote.svelte'
  import DateButton from './DateButton.svelte'

  // === Props ===

  let {
    label,
    text,
    note = '',
    coming = '',
    cancelComing = () => null,
    fieldText,
    field,
    read,
    waiting,
    save,
    dated = false,
    opensOn,
    capital = false,
    earlier = [],
  }: {
    /** The label in the left column: "Heltid", "Namn", "Timpris" */
    label: string
    /** The value as text: "38h 15min / vecka" */
    text: string
    /** A quieter note after it, such as Heltid's day: "7h 39min / dag" */
    note?: string
    /** A value saved for a later day, as a quiet note after the rest until its day: "2 100 € från 1 dec" */
    coming?: string
    /** Takes the coming value back; gives the reason it is refused, or null once taken back */
    cancelComing?: () => string | null
    /** What the field opens with: "38:15" */
    fieldText: string
    /** A length's shape, keeping the field to it as it is typed; none for plain text */
    field?: DurationField
    /** The typed text read as a value, or null while it is not one: Enter waits */
    read: (typed: string) => T | null
    /** What waits to be saved, before "från": "38h 30min" */
    waiting?: (value: T) => string
    /** Saves the value, from a day when it is dated; gives the reason it is refused, or null once saved */
    save: (value: T, from: Day) => string | null
    /** Whether it changes the counting, and so asks "Gäller från" */
    dated?: boolean
    /** The day the date opens on: today, or the first of next month */
    opensOn?: Day
    /** Whether the first letter turns a capital as it is typed: a name */
    capital?: boolean
    /** The earlier values, newest first, each with the days it held */
    earlier?: { text: string; from: Day; until: Day }[]
  } = $props()

  // === State ===

  const key = crypto.randomUUID()
  let stage = $state<'locked' | 'edit' | 'date'>('locked')
  let typed = $state('')
  let pending = $state<T | null>(null)
  let from = $state<Day>('')
  let refusal = $state('')
  let history = $state(false)
  let wrap: HTMLDivElement | undefined = $state()
  let change: HTMLButtonElement | undefined = $state()
  let saveButton: HTMLButtonElement | undefined = $state()

  // === Logic ===

  // Closed from elsewhere (another value opened, the menu closed): locked again, what was waiting dropped
  $effect(() => {
    if (app.openValue !== key && stage !== 'locked') {
      stage = 'locked'
      refusal = ''
      pending = null
    }
  })

  // === Helpers ===

  /** "Ändra": the field in its place, holding the value as it would be typed */
  function open(): void {
    typed = fieldText
    refusal = ''
    stage = 'edit'
    app.openValue = key
  }

  /** Drops what was typed or waiting and locks the value again, the focus back on "Ändra" */
  function abort(): void {
    if (app.openValue === key) app.openValue = null
    queueMicrotask(() => change?.focus())
  }

  /** Enter in the field: an unchanged value dropped, as Esc does; else saved, or asked its date */
  function confirm(): void {
    const value = read(typed)
    if (value === null) return
    if (value === read(fieldText)) return abort()
    if (!dated) return keep(value, '')
    pending = value
    from = opensOn ?? localDay(Date.now())
    stage = 'date'
    queueMicrotask(() => saveButton?.focus())
  }

  /** The value saved, or refused with its reason in the keys' place */
  function keep(value: T, day: Day): void {
    const no = save(value, day)
    if (no !== null) {
      refusal = no
      return
    }
    abort()
  }

  function onKey(event: KeyboardEvent): void {
    if (stage === 'locked') return
    if (event.key === 'Escape') {
      event.stopPropagation()
      event.preventDefault()
      abort()
    } else if (event.key === 'Enter' && stage === 'edit') {
      // At the date, Enter presses the button it is on
      event.preventDefault()
      confirm()
    }
  }

  /** A press anywhere outside the open value drops it, as Esc does */
  function onPress(event: PointerEvent): void {
    if (stage !== 'locked' && wrap && !wrap.contains(event.target as Node)) abort()
  }

  /** The first letter a capital as it is typed, the caret left where it was. Used by a name's field */
  function capitalise(input: HTMLInputElement): void {
    const at = input.value.search(/\S/)
    if (at < 0 || input.value.charAt(at) === input.value.charAt(at).toUpperCase()) return
    const [a, b] = [input.selectionStart, input.selectionEnd]
    input.value = input.value.slice(0, at) + input.value.charAt(at).toUpperCase() + input.value.slice(at + 1)
    input.setSelectionRange(a, b)
    typed = input.value
  }

  /** Focuses a field once it is drawn, its text selected, as every field opens */
  function focus(element: HTMLInputElement): void {
    queueMicrotask(() => {
      element.focus()
      element.select()
    })
  }
</script>

<svelte:window onpointerdown={onPress} />

<!-- Enter and Esc reach the field inside -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="value" bind:this={wrap} onkeydown={onKey}>
  <div class="row">
    <span class="label">{label}</span>
    <span class="values">
      <span class="text"
        >{text}{#if note}<span class="note">{note}</span>{/if}</span
      >
      {#if coming}<ComingNote text={coming} cancel={cancelComing} />{/if}
    </span>
  </div>
  <div class="act">
    {#if stage === 'locked'}
      <button class="button-small" type="button" bind:this={change} onclick={open}>Ändra</button>
    {:else if stage === 'edit'}
      {#if field}
        <input
          class="field"
          type="text"
          aria-label={label}
          value={typed}
          {@attach durationShape(field, (t) => (typed = t))}
          {@attach focus}
        />
      {:else}
        <input
          class="field"
          type="text"
          aria-label={label}
          bind:value={typed}
          oninput={(event) => {
            refusal = ''
            if (capital) capitalise(event.currentTarget)
          }}
          {@attach focus}
        />
      {/if}
      <span class="keys" class:warn={refusal !== ''}>
        {refusal || `${dated ? 'Enter fortsätter' : 'Enter sparar'} · Esc avbryter`}
      </span>
    {:else}
      <span class="pending">{pending !== null && waiting ? waiting(pending) : ''} från</span>
      <DateButton bind:value={from} within={wrap} onward={() => saveButton?.focus()} onpick={() => (refusal = '')} />
      <span class="pair">
        <button
          class="button-small"
          type="button"
          bind:this={saveButton}
          onclick={() => pending !== null && keep(pending, from)}>Spara</button
        >
        <button class="button-small" type="button" onclick={abort}>Avbryt</button>
      </span>
      {#if refusal}<span class="keys warn">{refusal}</span>{/if}
    {/if}
  </div>
  {#if earlier.length > 0}
    <button class="history" type="button" onclick={() => (history = !history)}
      >Tidigare värden ({earlier.length})</button
    >
    {#if history}
      <ul>
        {#each earlier as old (old.from)}
          <li>{old.text}, från {dateInWords(old.from)} till {dateInWords(old.until)}</li>
        {/each}
      </ul>
    {/if}
  {/if}
</div>

<style>
  /* === Layout === */

  .value {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--spacing-sm);
    padding: var(--spacing-md) 0;
    border-bottom: 1px dashed var(--menu-line);
  }

  .row,
  .act {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-md);
    min-height: var(--menu-value-row);
  }

  .label {
    flex: none;
    width: var(--menu-label-width);
    color: var(--menu-text-muted);
  }

  .text,
  .pending {
    font-variant-numeric: tabular-nums;
  }

  /* A value too long for its line, such as a long name, is cut with "…", as everywhere a name shows; "Ändra" opens it
     whole in its field */
  .row {
    flex-wrap: nowrap;
  }

  /* The value, and under it a value saved for a later day */
  .values {
    display: grid;
    flex: 1;
    justify-items: start;
    min-width: 0;
  }

  .text {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note {
    margin-left: var(--spacing-lg);
    color: var(--menu-text-muted);
  }

  /* Everything under the value lines up with it, past the label */
  .value > :not(.row) {
    margin-left: calc(var(--menu-label-width) + var(--spacing-md));
  }

  /* "Ändra" and its field are one size in every value, so the field takes the button's place exactly */
  .act > :is(button, input[type='text']) {
    box-sizing: content-box;
    width: var(--menu-field-width);
  }

  /* "Spara" and "Avbryt": where the row wraps, they move together */
  .pair {
    display: flex;
    gap: var(--spacing-md);
  }

  .keys {
    color: var(--menu-text-muted);
    font-size: var(--text-size-label);
  }

  .history {
    justify-self: start;
    padding: 0;
    border: 0;
    background: none;
    color: var(--menu-text-muted);
    font: inherit;
    font-size: var(--text-size-label);
    text-decoration: underline;
    text-underline-offset: 3px; /* as the calendar's month name */
    cursor: pointer;
  }

  ul {
    display: grid;
    gap: var(--spacing-xxs);
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--menu-text-muted);
    font-size: var(--text-size-body);
  }

  /* === States === */

  /* A refused value's reason, in the keys' place */
  .keys.warn {
    color: var(--edit-remove);
  }
</style>
