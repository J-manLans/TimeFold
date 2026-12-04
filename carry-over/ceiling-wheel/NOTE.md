# Ceiling wheel

A month against a limit as a ring: a full lap is the limit, the month's amount fills it clockwise from 12 o'clock in the
order it came, in pieces, the pieces of the one it lights in their base colour and the others faded, the rest of the lap
dimmed. What goes past the limit lies on a second lap from 12 o'clock in the neon, and the number in the middle turns
neon with it. With the pointer on the ring's band, the second lap winds back so the first shows whole. The amount sits
in the middle, "AV 42:00 H" under it, and a quiet trend under the wheel. The figures count to a new value; with motion
off, or on opening, they show at once.

In TimeFold it is the ceiling of the other work on the dashboard: the hours a month may take, each profile's pieces in
the order worked, the profile on screen lit, the ceiling's trend under it. Grey, one piece, while the janitor's profile
is on screen. The same drawing is in the PDF report (`paper`), with thin white lines at each end of the over lap.

## Files

- `CeilingWheel.svelte`: the wheel with its trend, the counting and the winding back; takes `month`, `trend`, `lights`,
  `colours` (null greys it), `fadedColours` and `still`.
- `WheelDrawing.svelte`: the ring as an SVG, drawing what it is handed; `back` winds the over lap, `paper` gives the
  report's look.
- `wheel.ts`: the month's shape, which stretches are lit, the figures as text; `wheel.test.ts`, its cases.
- `tokens.css`: the tokens the two components read, and the two fonts.

## What it needs

- Svelte 5 (`Tween`), and the two `@fontsource-variable` font packages `tokens.css` imports.
- A dark surface behind it, as on TimeFold's dashboard (`--dashboard-*`).

## PLUG marks

- **The unit** (`wheel.ts`): seconds, shown as hours and minutes. Kronor against a budget changes the rounding, the two
  texts and "AV … H" (`WheelDrawing.svelte`).
- **The colours** (`CeilingWheel.svelte`): handed in, faded ones too. TimeFold works them out from a profile's colour
  against the panel, with colour maths that stayed behind (`colours.ts`: `dimmed`, `faded`).
- **Who is lit** (`wheel.ts`, `Piece.profile`): an id per piece, matched against `lights`.
- **The tokens** (`tokens.css`): merged into the project's own. `--wheel-balance-dimmed` is new here: TimeFold works it
  out against its panel.

`litRuns` was a helper inside TimeFold's component; it moved to `wheel.ts` so it is tested. Nothing else changed shape.
