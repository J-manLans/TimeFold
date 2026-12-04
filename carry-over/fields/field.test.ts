import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { field } from './field'

// === Stand-ins ===

/** An input as the attachment uses it: focus, selection, whether it is on the page, and its events */
class StandInInput extends EventTarget {
  isConnected = true
  focused = false
  selected = false

  focus(): void {
    this.focused = true
  }

  select(): void {
    this.selected = true
  }

  /** A key pressed in it, and whether the press was kept from its default */
  press(key: string): boolean {
    const event = Object.assign(new Event('keydown', { cancelable: true }), { key })
    this.dispatchEvent(event)
    return event.defaultPrevented
  }

  /** The focus leaving it */
  leave(): void {
    this.dispatchEvent(new Event('focusout'))
  }
}

/** Whether the app's window has the focus, which `field` asks before a leave counts */
let windowFocused = true

beforeEach(() => {
  windowFocused = true
  vi.stubGlobal('document', { hasFocus: () => windowFocused })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// === Helpers ===

/** An input with the field's behaviour, and what it was told. Used by every test */
function opened(): { input: StandInInput; told: string[] } {
  const input = new StandInInput()
  const told: string[] = []
  field({ keep: () => told.push('keep'), drop: (byEsc) => told.push(byEsc ? 'drop by Esc' : 'drop') })(
    input as unknown as HTMLInputElement,
  )
  return { input, told }
}

// === Tests ===

describe('a field opens with the focus in and its text selected', () => {
  it('focuses and selects once the field is on the page', async () => {
    const { input } = opened()
    await Promise.resolve()

    expect([input.focused, input.selected]).toEqual([true, true])
  })
})

describe('Enter keeps, Esc drops, and leaving drops', () => {
  it('keeps on Enter, and the focus leaving with the field asks nothing more', () => {
    const { input, told } = opened()

    expect(input.press('Enter')).toBe(true)
    input.leave()

    expect(told).toEqual(['keep'])
  })

  it('answers again on a later leave, when a kept text was refused and the field stayed open', async () => {
    const { input, told } = opened()

    input.press('Enter')
    await Promise.resolve()
    input.leave()

    expect(told).toEqual(['keep', 'drop'])
  })

  it('drops on Esc, asking for the focus back', () => {
    const { input, told } = opened()

    input.press('Escape')
    input.leave()

    expect(told).toEqual(['drop by Esc'])
  })

  it('drops when the focus moves on inside the app', () => {
    const { input, told } = opened()

    input.leave()

    expect(told).toEqual(['drop'])
  })

  it('stays as it is when the whole window loses the focus', () => {
    const { input, told } = opened()
    windowFocused = false

    input.leave()

    expect(told).toEqual([])
  })

  it('lets other keys through', () => {
    const { input, told } = opened()

    expect(input.press('a')).toBe(false)
    expect(told).toEqual([])
  })
})
