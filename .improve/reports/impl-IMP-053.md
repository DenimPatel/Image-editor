# IMP-053 — Put the exit path within reach at 390 px instead of last in DOM order

Outcome: DONE attempt 1. Chosen shape (spec notes invite the pick): the
**two-row grid**, not a More-tools sheet.

- Below 480px `.tabBar` is `display: grid` with 7 columns: all thirteen
  tabs are visible with no scrolling and no extra tap, in DOM order
  (row-major grid order is DOM order, so Tab/screen-reader/eyes agree —
  criterion 4). Labels go visually-hidden; the full name lives on
  `aria-label`, so accessible names are unchanged. `--ie-tabbar-height`
  is derived from a `--ie-tabbar-rows` variable (still defined once),
  so the canvas margin follows the taller bar.
- Above 480px nothing changes: flex row, existing order, edge fades
  (IMP-042's machinery untouched).

Why grid over a More sheet: Export is fully visible with zero
interaction (criterion 1's stronger branch), no new sheet/focus-trap
surface is introduced, and no tool needs a second tap to reach.

Verification:
- Declaration pins in `responsiveLayout.test.ts` rewritten to the grid
  contract (the old scroller/snap pins deleted with the behaviour).
- E2e (`journey.mobile.spec.ts`, mobile project): at 390px every tab's
  box is inside the bar, Export's box is fully within the viewport,
  computed `display: grid`, no mask painted; roomy/xlarge still fits;
  every tool still opens its panel. The IMP-042 scroller describe was
  rewritten to this contract (its pixel-diff helper deleted as dead —
  it assumed a mask this width no longer has).
- Desktop (`journey.responsive.spec.ts`): 1280px still flex, one row,
  no overflow, no More affordance.
- Mutation: `display: grid` → `flex` fails the mobile case (icon-only
  flex would also fit geometrically today; the computed-display
  assertion pins the mechanism, honestly labelled as such in the test).
- Typecheck + lint clean; full mobile spec green.
