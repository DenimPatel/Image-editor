# IMP-043 — Render the Hub tool cards at opacity 1 by default

Outcome: DONE attempt 1, with one recorded interpretation.

## Interpretation (criterion 1)

"With JavaScript disabled" cannot be measured on this client-rendered SPA
(no-JS renders an empty `#root` — verified in Chromium), and a hidden
pre-observer state would itself violate "before any observer callback …
opacity: 1". The measurable contract shipped instead: `.reveal` rests at
`opacity: 1; transform: none`, and the observer *adds* a one-shot
entrance animation (`.is-visible` → `hub-reveal` keyframes). A card the
observer has not reached — below the fold, print, full-page capture —
already measures 1 at rest.

An earlier armed-state design (layout effect adds `.reveal-armed`) was
built and discarded for exactly this reason before verification.

## Changes

- `src/styles/hub.css`: `.reveal` visible by default; `.is-visible` runs
  the keyframe entrance. The `data-motion='reduced'` rule in base.css is
  unchanged and still zeroes the (now keyframe) presentation.
- `src/pages/Hub.tsx`: observer unchanged except reduced-motion now
  skips creating it entirely (previously it added `.is-visible` to all).
- `src/pages/Hub.test.tsx`: starts-unrevealed and reduced-motion cases
  updated to the new contract; observer/unobserve/disconnect cases
  unchanged and passing.

## Verification

- Hub suite 26 passed.
- New shell e2e (chromium): at 1280×800, after entrances settle, the
  last (below-fold, unobserved) card measures opacity 1 / transform none
  and Crop measures 1; same at 390×844; full-page screenshots attached
  for both viewports. Reduced-motion case: opacity 1, no `.is-visible`
  ever added.
- Mutation: restoring `opacity: 0` default fails both new e2e cases.
- Full `journey.shell` chromium spec: 21/21 passed.
- Typecheck + lint clean.
