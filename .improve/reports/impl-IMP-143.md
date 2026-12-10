# IMP-143 — Pin scroll-padding-inline so a keyboard-focused chip is not hidden under the fade

Outcome: DONE attempt 1.

- `.tabBar` pins per-side longhands (`36px + safe-area` each side: the
  28px fade ramp plus the bar's own 8px inset) and `.chipRow` pins 36px
  both sides. Longhands, not the shorthand IMP-042 flagged: the shorthand
  would snap one edge short by the other side's safe-area inset.
- **Browser reality found by probing**: Chromium's focus scrolling does
  not honour `scroll-padding` (a backwards Tab landed flush at x = bar
  edge − 1, under the fade), while `scrollIntoView` does. The shared
  `useScrollEdges` hook therefore nudges on `focusin`
  (`scrollIntoView({inline:'nearest'})`, removed on cleanup) — the
  pinned padding is what that nudge then honours. Both scrollers
  (tab bar, chip rows) get it through the one hook.

Verification:
- Declaration pins in `responsiveLayout.test.ts` (both scrollers, both
  sides) — mutation (declarations removed) fails them.
- E2e (`journey.responsive.spec.ts`, chromium, 700px): Tab through all
  13 tools, then Shift+Tab back; every focused tab that lands while
  scrolled sits ≥34px clear of the bar's left edge (polled past the
  smooth scroll). Passes with the full stack; fails with the padding
  removed (handler alone aligns to 8px inset, under the ramp) and
  failed before the focusin nudge existed. Screenshot attached.
- IMP-042's fade invariant unchanged (mask classes/logic untouched);
  typecheck + lint clean.
