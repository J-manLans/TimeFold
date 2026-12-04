/**
 * Lifted from TimeFold (`src/lib/modules/shared/takes.ts`).
 * What a field takes: only what its value can hold ("Shared looks are written once"). A keystroke or paste that breaks
 * it does not appear. A Svelte attachment on the plain input, and the texts each kind of field fits; a length's is
 * `fitsShape`, in timeInput.ts.
 */

import { type Attachment } from 'svelte/attachments'

// ======================================
//                 API
// ======================================

/**
 * Keeps an input to the texts that fit, telling `onText` each one it keeps: a change that does not fit is undone, the
 * caret kept where it was. A letter made in two steps, "´" then "e", is checked once it is whole. Used by every field
 * that cannot hold any text, as `<input value={typed} {@attach takes(fitsAmount, (text) => (typed = text))} />`:
 * "2a4" typed there leaves "24".
 * @param fits - whether a text, as it is being typed, can still become a value
 */
export function takes(fits: (text: string) => boolean, onText: (text: string) => void): Attachment<HTMLInputElement> {
  return (input) => {
    let kept = input.value
    let composing = false

    // Read before each change rather than kept from the last one, since a name's capital is made in between
    const remember = (): void => {
      if (!composing) kept = input.value
    }
    const check = (): void => {
      if (composing) return
      if (fits(input.value)) {
        kept = input.value
        onText(kept)
        return
      }
      const caret = Math.max(0, (input.selectionStart ?? 0) - (input.value.length - kept.length))
      input.value = kept
      input.setSelectionRange(caret, caret)
    }
    const compose = (): void => {
      remember()
      composing = true
    }
    const composed = (): void => {
      composing = false
      check()
    }

    const listeners: [string, () => void][] = [
      ['beforeinput', remember],
      ['input', check],
      ['compositionstart', compose],
      ['compositionend', composed],
    ]
    for (const [type, listener] of listeners) input.addEventListener(type, listener)
    return () => {
      for (const [type, listener] of listeners) input.removeEventListener(type, listener)
    }
  }
}

/**
 * Whether a text can become an amount: digits, spaces between them, and one comma or point. Used by a salary, a rate and
 * "Skatt och avgifter": "2 100" and "24,5" fit, "24,5,1" and "24 €" do not.
 */
export function fitsAmount(text: string): boolean {
  return /^(\d[\d\s]*)?([.,]\d*)?$/.test(text)
}

/**
 * Whether a text can become a person's name: letters of any language with their accents, spaces, hyphens, apostrophes
 * and points. Used by the owner's name: "Anna-Karin", "O'Brien" and "F. Berg" fit, "Anna2" does not.
 */
export function fitsPersonName(text: string): boolean {
  return /^[\p{L}\p{M} .'’-]*$/u.test(text)
}
