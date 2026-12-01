import { describe, expect, it } from 'vitest'
import { fitsAmount, fitsPersonName, takes } from '$lib/modules/shared/takes'

// === Stand-ins ===

/** An input as the attachment uses it: its text, its caret, and the events a browser sends as it is typed in */
class StandInInput extends EventTarget {
  value = ''
  selectionStart = 0

  setSelectionRange(start: number): void {
    this.selectionStart = start
  }

  /** A change to the text: the event before it, the text as it would stand with the caret after it, and the input */
  change(text: string, isComposing = false): void {
    this.dispatchEvent(Object.assign(new Event('beforeinput'), { isComposing }))
    this.value = text
    this.selectionStart = text.length
    this.dispatchEvent(Object.assign(new Event('input'), { isComposing }))
  }

  /** Keys typed at the end, one at a time */
  type(keys: string): void {
    for (const key of keys) this.change(this.value + key)
  }
}

// === Helpers ===

/** A field that takes what `fits`, and every text it told of. Used by every test of the attachment */
function fieldFor(fits: (text: string) => boolean): { input: StandInInput; told: string[] } {
  const input = new StandInInput()
  const told: string[] = []
  takes(fits, (text) => told.push(text))(input as unknown as HTMLInputElement)
  return { input, told }
}

/** What is left in a field after these keys. Used to read each kind of field */
function typed(fits: (text: string) => boolean, keys: string): string {
  const { input } = fieldFor(fits)
  input.type(keys)
  return input.value
}

// === Tests ===

describe('a field takes only what its value can hold', () => {
  it('takes digits, spaces between them and one comma or point in an amount', () => {
    expect(
      ['2a4', '24,5', '24.5', '24,5,1', '24,5.1', '2 100', ' 24', '-5', '24 %'].map((k) => typed(fitsAmount, k)),
    ).toEqual(['24', '24,5', '24.5', '24,51', '24,51', '2 100', '24', '5', '24 '])
  })

  it("takes letters, accents, spaces, hyphens, apostrophes and points in a person's name", () => {
    const names = ['Anna-Karin', "O'Brien", 'O’Brien', 'F. Berg', 'Åsa Nyström', 'René', 'Łukasz', 'Ольга']

    expect(names.map((name) => typed(fitsPersonName, name))).toEqual(names)
    expect(['Anna2', 'An@na!'].map((keys) => typed(fitsPersonName, keys))).toEqual(['Anna', 'Anna'])
  })
})

describe('what a field does not take never appears', () => {
  it('leaves out the whole of a paste that breaks it, the caret where it was, and tells only what it keeps', () => {
    const { input, told } = fieldFor(fitsAmount)
    input.type('24')
    input.change('242 100 €')

    expect([input.value, input.selectionStart, told]).toEqual(['24', 2, ['2', '24']])
  })

  it('goes back to the text as it stood, a capital made since it was typed too', () => {
    const { input } = fieldFor(fitsPersonName)
    input.type('anna')
    input.value = 'Anna'
    input.type('2')

    expect(input.value).toBe('Anna')
  })
})

describe('a letter typed in two steps is checked once it is whole', () => {
  it('takes René, its é made from ´ and e', () => {
    const { input, told } = fieldFor(fitsPersonName)
    input.type('Ren')
    input.dispatchEvent(new Event('compositionstart'))
    input.change('Ren´', true)
    input.change('René', true)
    input.dispatchEvent(new Event('compositionend'))

    expect([input.value, told.at(-1)]).toEqual(['René', 'René'])
  })

  it('goes back to the text before it when what it made is not taken', () => {
    const { input } = fieldFor(fitsPersonName)
    input.type('Ren')
    input.dispatchEvent(new Event('compositionstart'))
    input.change('Ren´', true)
    input.dispatchEvent(new Event('compositionend'))

    expect(input.value).toBe('Ren')
  })
})
