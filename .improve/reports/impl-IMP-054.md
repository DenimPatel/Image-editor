# IMP-054 — Give the bottom-sheet detent a keyboard route

Outcome: DONE attempt 1, with two recorded readings of the spec.

- The grabber is now a window splitter: `role="separator"`,
  `aria-orientation="horizontal"`, `tabIndex 0`, accessible name
  "Sheet size", `aria-valuenow` = detent index, human `aria-valuetext`
  ("Half height" at medium). In the desktop inspector presentation it
  stays unfocusable (detent is meaningless full-height there).
- `ArrowUp`/`ArrowDown` step one detent; `Home`/`End` go to the
  extremes — all through the same `stepDetent` path the pointer drag's
  `onEnd` now also calls, so keyboard and touch cannot disagree about
  what a step is (unit-tested with an `onDetent` spy, including clamping
  at both ends making no call).
- Criterion 3 reading: the third, taller detent already exists —
  `large` is the third of peek/medium/large — so no new detent was
  added; the keyboard route reaches it via `End`/`ArrowUp`.
- Criterion 5 direction: the spec's two texts disagree (criterion body
  says ArrowDown decreases the sheet's y; its verification method says
  ArrowUp does). Followed the verification method: ArrowUp raises the
  sheet (y decreases), ArrowDown lowers it.

Verification:
- Unit (`BottomSheet.test.tsx`): separator semantics at medium; Arrow/
  Home/End sequences against the spy; existing trap tests updated for
  the grabber now legitimately participating first in the cycle.
- E2e (`journey.mobile-touch.spec.ts`, mobile project): focus the
  separator by role+name, `ArrowUp` moves the sheet's box up and the
  store detent to `large`; `Home` → `peek`; `ArrowUp` → `medium`.
- Mutation (unwiring `onKeyDown`): the spy test fails; restored green.
  Touch drag behaviour unchanged (existing mobile-touch drag case green
  in the same file run). Typecheck + lint clean.
