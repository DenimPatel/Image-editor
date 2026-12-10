# IMP-048 — Tag the --ie-tap family in the DOM and migrate the class-regex selectors

Outcome: DONE attempt 1.

- DOM tags: `IconButton` emits `data-tap` (both variants, placed after
  the prop spread so callers cannot drop it); the done/primary buttons
  (`EditorTopBar` Done, `ResumeSessionCard` Resume/Discard) emit
  `data-tap="primary"`. These are the elements behind the four class
  names the gate measured (`iconButton`, `doneButton`, `primaryButton`
  — `boundaryActions` no longer exists as a class anywhere in src).
- All three e2e sites in `a11y-measure.spec.ts` now read the same
  attribute: `readsIeTap` = `hasAttribute('data-tap')` (both branches),
  existence test selects `[data-tap]` / `[data-tap="primary"]`. No
  `/_class_/` regex remains in e2e (other files' `[class*=…]` substring
  selectors for unrelated components are pre-existing debt outside this
  item's three sites).
- New `IconButton.test.tsx`: default and active variants carry the tag.

Verification:
- `a11y-measure.spec.ts` chromium: 20 passed (familySeen > 0, measured
  targets above the 140 floor) before and after.
- **Rename-proof (criterion 5), executed and recorded:** renaming
  `.iconButton` → `.iconBtnProbe` in `controls.module.css` *and* its
  TSX reference (a real rename commit), the full spec still passes
  20/20 on `data-tap`; a CSS-only rename fails on sizes, as it should.
  Both files restored byte-clean afterwards.
- Typecheck + lint clean.
