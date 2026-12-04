# The prototype

How the prototype is laid out and changed. Read before tuning it or trying a change in it, in any design pass. The
values stay out (they live in the prototype), and so do the decisions behind them (`design-decisions/`). What the
prototype is for, and when it follows the app, is in `AGENTS.md`.

## The files

`docs/vision/prototype/` opens with a double-click on `index.html`: plain stylesheets and scripts, no modules, since a
browser refuses modules and fetched files from the disk.

```
prototype/
├── index.html      the page's markup, the sketch toolbar included; it loads the files below in order
├── knobs.css       every value worth tuning, grouped by screen
├── shared.css      the page, the app window and its theme colours, the narrow window
├── shared.js       the record, the counting, the colour rule, the state and formatting
├── screens/        a pair per screen, as controls.css and controls.js: controls, dashboard, menu, onboarding,
│                   popups, edit, report
├── states.css      focus, motion and Stilla, the pointer light: loaded last, over every screen
└── start.js        the theme, the narrow window and the first draw: loaded last
```

The order in `index.html` is the order the one file had, so the cascade and every script's top-level code run as they
did. The scripts share one global scope: a file may use what an earlier one declares, and its top-level code may call
only what is declared in it or before it. Prettier and ESLint leave the folder alone.

## Changing it

- **A change is tried here before it is built:** drawn and tuned in the prototype, its decision written, then built.
- **Every value worth tuning is a knob** in `knobs.css`, grouped by screen and by the part it touches, each with a short
  comment naming what it changes. A knob the owner has to ask the agent to find is a knob in the wrong place.
- A value that follows from others is worked out from them, not written twice.
- Controls that exist only for trying the prototype (the toolbar, the simulated states) sit apart and are labelled.
- No accessibility markup: the prototype is for the owner's eyes and hands; the app adds what it needs.

## The file is the reference

No screenshots or exported copies: a picture goes stale at the first tweak, and the files already hold every value. The
README's pictures of the app are for people outside the project, not a reference for design work.
