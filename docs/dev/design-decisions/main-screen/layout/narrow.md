# Main screen: a narrow window

How the screen stacks in a narrow window, the window's minimum size, and how the whole app is made larger or smaller.
Each decision follows the template in `../../README.md`, and is cited by its title.

## A narrow window stacks the dashboard over the controls (2026-11-18)

**Decision:** the main screen is responsive to the window's size. Wide enough, the two sides sit side by side; below a
set width, they stack, the dashboard on top and the controls side under it, each the window's full width. The window has
a minimum size, small enough to stand as a strip beside another window. The sides stack once the controls side, beside
the dashboard, would be narrower than the button block with its room on both sides (`--controls-block-room`), so the
switch follows the block's own size; judged by the window, not by the layout it gives, it never flips back and forth.
The main screen measures the block and marks the page stacked, and each part's stacked look keys on that mark. Stacked,
each side takes its own height and the two scroll together as one page, only once they no longer fit the window; neither
scrolls inside itself. The dashboard fills the width and is never narrower than side by side. The window is at least the
dashboard's width and its height at launch, set in `tauri.conf.json`, so the window is made at that size before the page
loads; the token for the dashboard's width points to it. In a narrow window the menu button sits in the controls side's
lower left corner instead of the top left; the bottom row keeps its room, and the top row the same, so the button block,
the status line and the pause row sit evenly between. The panel grows from that corner, and its heading takes the top
row. What floats in the menu, the date button's calendar and the colour picker, keeps the full window's one rule, under
its button or over it, inside the menu: in a narrow window a panel too short for it on either side lets it cover its
button, which Esc gives back. A narrow window is a compromise, and a change made there a few times a year can be made in
a wider one.

**Why:** the owner keeps the app on a second screen, often squeezed beside another window: tall and thin, the screen's
full height but little of its width. There it is mostly looked at, and the figures are what is looked at, so they come
first; the app is also something the owner likes to see, as one would a diploma on the wall. The minimum size keeps the
dashboard as wide as side by side; stacked, a short window may scroll the start button out of view, which the owner
accepts. The menu button moves down in a narrow window because there is more room for it at the bottom, beside the prune
line, than at the top.

**Rejected:** a fixed width to stack at, 640 px: a number kept in step with the button block by hand, in every part that
stacks. The width worked out from the tokens in CSS: a media query cannot read a custom property, and `@custom-media` is
in no engine the app runs in. A window narrower than the dashboard, at 400 px: stacked, the dashboard was then thinner
than side by side and its rows re-flowed. The minimum set by the app from the tokens as it starts, so the dashboard's
width lived in one place: it came only after the page had loaded, and needed a permission of its own. The stacked screen
exactly the window's height, the dashboard scrolling inside itself: the page scrolling as one reads as one screen, and
the inner scroll drew a stray line. The menu covering the whole window in a narrow window: it would hide the dashboard
the colour picker, the onboarding and the recovery screen are judged against. The menu button centred on the prune line:
their heights differ, so it never sat true; side by side in the corner is an edge case the owner accepts. the controls
on top when stacked, as the prototype first had it; tried against the dashboard on top: it puts what is pressed over
what is read. A minimum width that never lets the sides stack: the strip beside another window is how the app is used.
Shrinking side by side instead of stacking: in a tall, thin window both sides would be cramped while the height went
unused. What floats lifted out of the menu (the `popover` attribute), on the side with more room, so it never covers its
button and may reach over the dashboard: one rule in `Floating.svelte`, but it touches five things that work now: the
menu's close on a click outside, which would count it as outside; Esc, the tab's scroll and the focus, caught there
today; its place, worked out against the window instead of the menu; the frost and the shadow once outside the menu; and
`popover` in both WebKitGTK and WebView2.

**Revisit if:** the strip is used wider than the stacking width; or the calendar covering its button bothers the owner
in daily use, when lifting it out, above, is the fix.

- A narrow window: the menu button in the lower left corner, a row above the button block as tall as its row below;
  opened, the panel grows from that corner and "Meny" sits at the top left.

## The app is zoomed as a whole (2026-11-28)

**Decision:** the whole app is made larger or smaller only by the webview's zoom (Tauri's `setZoom`), never by a root
font size. Zoom changes how many screen pixels a CSS pixel takes and lays the page out again, so text and shapes are
drawn sharp at the new size, px included, and the layout sees a wider or narrower window, which stacks the sides as a
resize would. The steps are 70, 80, 90, 100, 110, 120, 130 and 150%. Ctrl with plus (or the = it shares a key with)
steps up, Ctrl with minus steps down, and Ctrl with 0 goes back to 100%, from the main keys or the number pad; nothing
else zooms, the scroll wheel included. The zoom is kept in the machine's own settings file, beside the theme, since each
machine has its own screen; 100% the first time. It never goes past what the screen fits: as the app starts, the zoom
kept is stepped down only as far as the window needs to fit the screen, never up, and a key steps up only as far as it
fits; the window opens at its launch size times the zoom, centred. Tauri's own zoom keys (`zoomHotkeysEnabled`) stay
off, since they have no limits; the app catches the keys itself. The window's minimum size follows the zoom: the
dashboard's width and the launch height times the factor. A line on the onboarding's first screen, under "Starta nytt"
and "Importera", and in the Om tab names the keys, as a line that explains: "Ctrl + och Ctrl − ändrar storleken, Ctrl 0
återställer."

**Why:** someone on a small screen or with poor sight can make the app fit or grow, while the layout never meets
extremes. 100% is the look as tuned, so the start only ever steps down: a big screen opens the app as it was drawn, and
a small laptop (1366 × 768 at 125%, 614 px high) opens it whole, at 90%, with nothing for a first-time user to do. The
line on the first screen is the one place every user reads, those who import too; nothing else says the keys exist. Zoom
scales everything at once, so the look stays in px, as it is tuned by eye, and no value has to remember to follow a
root.

**Rejected:** the largest step that fits as the start: a big screen would open at 150%. Only a line telling the keys,
with no step down: on a screen too small the app, and the line, are cut off. The line on a screen of its own: a click
for one sentence. Ctrl with the scroll wheel: a scroll with Ctrl held by chance would resize the whole app. A root font
size with every value in rem: on the web rem follows the reader's browser text size, which a window app has none of, and
a value left in px would not follow. Free zoom with Tauri's own keys: the layout would have to hold at any size.

**Revisit if:** `setZoom` does not run on WebKitGTK, or 1 px lines look soft at the chosen steps.
