# IMP-098 — Read layout once per gesture; re-render only on a real change

Outcome: DONE attempt 1.

- `SegmentedControl`: `rebalance` now compares by content
  (`sameRows(current, next) ? current : next`) before `setRows` — the
  ResizeObserver ticking with an unchanged layout commits nothing in
  steady state. The test proves it with `<Profiler>` commit counts
  (fires 2–3 after a settle fire that flushes mount leftovers; each
  fire in its own `act` so React's eager same-state bailout applies).
  Two measurement subtleties found en route: with jsdom's zero boxes
  `measure()` returns null and React bails on null→null regardless, so
  the test stubs real widths; and label-getter counting measures
  function-body executions (React still runs the body once for a
  same-state update), which is why commits are the counter.
  Mutation (bare `setRows(next)`): +2 commits, test fails.
- Drag boxes: new `src/lib/layoutRect.ts` — `cachedRect(el)` reads once
  per element/gesture and invalidates wholesale on window resize and
  captured scroll (the events that can move a box). Wired into all
  three per-pointermove readers: `EditorCanvas.pointFromEvent`,
  `transformHandles.pointerInCanvas` (its "never cache" comment updated
  to name the invalidation), `CurvesEditor.positionFromEvent`. Unit
  tests: 100 reads = 1 `getBoundingClientRect` call; resize and scroll
  each force a re-read with the new box.
- Criterion 4: `journey.layout-measure`, `journey.inspector-layout`,
  `journey.desktop-truthfulness` chromium — 29 passed, no measured
  layout changed. Typecheck + lint clean; canvas/tools/controls suites green.
