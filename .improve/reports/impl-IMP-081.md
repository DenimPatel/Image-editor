# IMP-081 — Stop the render loop's idle work

Outcome: DONE attempt 1.

## Producer enumeration (done before touching the re-arm)

Every `dirty = true` site and its frame request after the change:

| Site | Producer | Requests via |
|---|---|---|
| `schedule()` | doc-store + ui-store subscriptions | `requestFrame()` |
| `invalidate()` | LUT prepare resolution; `swapBackend` | `requestFrame()` |
| ResizeObserver callback | container resize | now `schedule()` (was a bare flag the spinning loop picked up) |
| context-loss timer | `swapBackend(...)` then bare `dirty = true` | swap's `invalidate()` already requested |
| frame-throw fallback | `swapBackend` + bare `dirty = true`; toast subscription | `invalidate()` and the post-frame `if (dirty) requestFrame()` |
| initial mount | `dirty = true` + direct request | unchanged (`+1` in the count test) |

`requestFrame()` is guarded (`!disposed && raf === 0`): bursts coalesce to
one pending frame, and a producer firing mid-frame (raf zeroed at loop
entry) queues exactly one more. The loop zeroes `raf` on entry, returns
without re-arming when clean or when `shouldRenderFrame` declines, and
re-requests after painting only if still dirty.

## Compare template

`createDoc()` now appears once in the file, at module scope
(`UNEDITED_TEMPLATE`). `compareDoc(doc)` spreads it shallowly per frame
with the live `source`/`output`; nested neutral graphs are shared.
`grep -c 'createDoc()' src/hooks/useRenderLoop.ts` → 1.

## Verification

- New `src/hooks/useRenderLoop.idle.test.tsx` (3 tests): counting rAF queue
  over a mounted loop (Canvas2D + fake 2D + stub observer): 1 request for
  first paint, 0 while idle across further flushes; 3 store updates
  coalesce to 1 request; `compareDoc` carries source/output identity,
  neutral defaults, and shared template graphs across calls.
- Mutations: unconditional re-arm fails both idle tests; per-frame
  `createDoc` in `compareDoc` fails the sharing pin. Restored green.
- New `e2e/journey.compare.spec.ts` (chromium): +0.8 EV edit, Compare
  hold/release judged on painted luma grids (edited↔unedited > 3 both
  ways, store still holds the edit while held), canvas screenshots
  attached for both halves. A template-spread mutation that drops
  source/output is invisible to the grid (behaviour preserved) — the
  sharing/identity pin above is what discriminates it.
- Loop-sensitive regression: `journey.compare` + `journey.crop-preview`
  chromium 5/5 passed. Typecheck + lint clean.
- Harness lesson: the Probe's source bitmap must be a stable module
  singleton — a fresh identity per render retriggers the loop effect and
  the worker died (SIGABRT) before this was fixed.
