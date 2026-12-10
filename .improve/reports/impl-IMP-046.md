# IMP-046 — Clear the tool tab bar from the sheet body's last row and fade the overflow

Outcome: DONE attempt 1.

- `.sheetBody` bottom padding is now `calc(var(--ie-tap) + 32px +
  var(--ie-safe-bottom))` — measured against the actual bar: the tab bar
  measures 65.2px at both 1280×800 and 390×844, so clearance is ≥ bar
  height + 8px at every density (bar height tracks `--ie-tap`).
- `BottomSheet` renders a bottom fade (`.sheetFade`, gradient to the
  sheet's chrome colour, `pointer-events: none`) whose opacity is 1
  whenever more content sits below the fold and 0 at the bottom;
  recomputed on scroll and after every render (tool switches change
  heights without scrolling).
- Declaration pinned in `responsiveLayout.test.ts` (padding token +
  fade shape); the geometry proof is e2e, per that file's own rule.

Verification:
- `journey.panel-seams.spec.ts` (chromium, 9 cases): Looks/Passport/
  Export/Draw at 1280×800 and 390×844 — scrolled to bottom, last row
  fully above the bar with 8px to spare, computed `padding-bottom` ≥
  measured bar height + 8, fade opacity 0 at the bottom; plus fade
  present mid-scroll and anchored at the sheet's bottom edge (never a
  top fade) at scrollTop 0.
- Mutation (padding back to 16px): 8 of 9 cases fail. Note the weaker
  last-row assertion passed under mutation (the body already ends above
  the bar), which is why the padding-vs-bar-height assertion is the
  load-bearing one.
- Typecheck + lint clean; BottomSheet/responsiveLayout suites green.
