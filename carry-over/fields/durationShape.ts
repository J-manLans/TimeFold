/**
 * Lifted from TimeFold (`src/lib/modules/shared/durationShape.ts`).
 * A length field that keeps its shape ("Entering a length of time"), as every field takes only what its value can hold.
 * A Svelte attachment, used by "Lägg till paus", the onboarding's balance and the break's tag in an edit.
 */

import { type Attachment } from 'svelte/attachments'
import { takes } from './takes'
import { fitsShape, type DurationField } from './timeInput'

/**
 * Keeps an input to a duration's shape, telling `onText` each text it accepts. Used as
 * `<input {@attach durationShape(BREAK, (text) => (typed = text))} />`: "12:7" typed into a break's field leaves "12:".
 * @param field - the shape: whether a sign may lead, and how many digits of hours and of minutes
 * @param onText - given the field's text after every keystroke it lets through
 */
export function durationShape(field: DurationField, onText: (text: string) => void): Attachment<HTMLInputElement> {
  return takes((text) => fitsShape(text, field), onText)
}
