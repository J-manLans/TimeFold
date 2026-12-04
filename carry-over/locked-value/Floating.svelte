<!--
  Lifted from TimeFold (`src/lib/components/menu/Floating.svelte`). PLUG: the box it stays inside, the nearest `.menu`
  around its button, which must be the box `position: fixed` is placed in (TimeFold's menu is, by its frost's
  backdrop-filter). What floats in the menu, the colour picker and the date button's calendar: a panel of one look, placed under the
  button that opened it, or over it without the room, always inside the menu. Esc closes only it, wherever the focus
  is, and leaves the focus on its button; the menu's tab scrolling closes it too. It shows as long as it is drawn, and
  what else closes it is its owner's:
  <Floating anchor={button} close={close} bind:element>…</Floating>
-->
<script lang="ts">
  import type { Snippet } from 'svelte'

  // === Props ===

  let {
    anchor,
    close,
    element = $bindable(),
    children,
  }: {
    /** The button it is placed by */
    anchor: HTMLElement | undefined
    /** Closes it. Used on Esc and when the tab scrolls */
    close: () => void
    /** The panel, for its owner to tell a press inside it from one outside */
    element?: HTMLDivElement
    children: Snippet
  } = $props()

  // === State ===

  let place = $state({ left: 0, top: 0 })

  // === Logic ===

  $effect(() => {
    const menu = anchor?.closest('.menu')?.getBoundingClientRect()
    const at = anchor?.getBoundingClientRect()
    if (!menu || !at || !element) return
    const edge = 8 // the least room to the menu's sides, and from the button
    const left = Math.min(Math.max(edge, at.left - menu.left), menu.width - element.offsetWidth - edge)
    let top = at.bottom - menu.top + edge
    if (top + element.offsetHeight > menu.height - edge)
      top = Math.max(edge, at.top - menu.top - element.offsetHeight - edge)
    place = { left, top }
  })

  // Both are caught on their way down: Esc before the menu or the value around it hears it, and a scroll since it does
  // not bubble
  $effect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
      anchor?.focus()
    }
    const onScroll = (event: Event): void => {
      if (!element?.contains(event.target as Node)) close()
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('scroll', onScroll, true)
    }
  })
</script>

<div class="floating" bind:this={element} style:left="{place.left}px" style:top="{place.top}px">
  {@render children()}
</div>

<style>
  /* === Layout === */

  /* Placed inside the menu by the script; the menu's frost makes it the box this is placed in */
  .floating {
    position: fixed;
    z-index: 20;
    display: grid;
    gap: var(--spacing-md);
    width: min-content;
    padding: var(--spacing-md);
    border: 1px solid var(--button-line);
    border-radius: var(--radius-md);
    background: var(--picker-background);
    color: var(--menu-text);
  }
</style>
