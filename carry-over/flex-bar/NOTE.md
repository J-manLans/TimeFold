# Flex bar

A value drawn as a bar from a 0 line, over a number: minus to the left in a base colour, plus to the right in a neon,
exactly 0 a dimmed marker that slowly breathes. Ten marks a side run to the scale's end, labelled with its size. The
scale picks itself from four sizes, growing at once and shrinking only with room to spare, so it never flickers; the
number and the bar count to a new value, and the scale grows or shrinks with a short animation.

In TimeFold it is the flex balance at the top of the dashboard: hours worked over or under what was expected, a dark
panel behind it, the profile's colours on it, ±10, ±20, ±40 and ±80 h. The same drawing is in the PDF report, larger
labels and no motion (`paper`).

## Files

- `FlexBar.svelte`: the number over the bar, and the counting; takes `seconds`, `colours` and `still` (motion off).
- `BarDrawing.svelte`: the bar itself, an SVG; draws what it is handed and moves nothing. `paper` gives the report's
  look.
- `bar.ts`: the rules, with no screen: the scale, how far the bar reaches, which side, the number as text.
- `bar.test.ts`: their cases, from TimeFold's tests.
- `tokens.css`: the design tokens the two components read, and the two fonts.

## What it needs

- Svelte 5 (`Tween` from `svelte/motion`), and the two `@fontsource-variable` font packages `tokens.css` imports.
- A dark surface behind it: its marks and its number at 0 are light, as on TimeFold's dashboard (`--dashboard-*`).

## PLUG marks

- **The value's unit** (`bar.ts`): seconds, shown as hours and minutes ("+3:20"). Another unit, such as kronor, changes
  `BAR_SCALES`, what rounds to 0 (`shownMinutes`) and how the number reads (`balanceText`).
- **The scale's labels** (`BarDrawing.svelte`): "+20h", from seconds.
- **The colours** (`FlexBar.svelte`): any three, base, neon and dimmed. TimeFold works them out from a profile's hue
  against the panel behind; here they are handed in as they are.
- **The tokens** (`tokens.css`): merged into the project's own, or the names changed in the components.

The bar's label for screen readers is Swedish, "Saldostapel".
