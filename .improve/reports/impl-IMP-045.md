# IMP-045 — Reset the sheet body scroll position when the active tool changes

Outcome: DONE attempt 1.

- `BottomSheet` gains `resetScrollKey`: when it changes, the body
  scroller's `scrollTop` resets to 0 in an effect (the preferred shape —
  a `key` remount would destroy focus and transient panel state).
  `ToolSurface` passes the active tool, so every tool switch lands at
  the top of its panel; re-opening the same tool remounts the sheet
  (activeTool went through null) and is at the top by construction.

Verification:
- Unit (`BottomSheet.test.tsx`): scrollTop 300 → key change → 0; same
  key again → untouched (120 stays).
- E2e (`journey.panel-coherence.spec.ts`, chromium): scroll the Crop
  sheet to the bottom (`scrollTop > 0` asserted), switch to Adjust —
  `scrollTop` polls to 0 and the Contrast chip's box top is below the
  body box top (not sliced). Passes at 1280×800 and 390×844.
- Mutation: unwiring `resetScrollKey` fails both viewport cases.
- Typecheck + lint clean. Screenshots are attached to the test report
  (test-results), not committed binaries.
