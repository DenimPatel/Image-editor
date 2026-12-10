# IMP-012 — "Start over" states that it deletes the photo and the edits

Outcome: DONE attempt 1. Most of the behaviour was already shipped by
IMP-002; what was missing was the pinning tests this item exists for.

Criterion audit against the tree as found:
1. **Already satisfied.** `RouteError.tsx` passes
   `startOverLabel="Start over — deletes your photo and edits"` to
   `ErrorFallback`; the words match the resume card's for the same
   gesture. `router.test.tsx` already asserted the full label.
2. **Confirmation already wired** (`confirmThen(startOverRequest(0), …)`
   with `ConfirmDialog` mounted beside the fallback). Cancelling leaves
   the crash screen up with the destructive control still offered —
   now pinned (below), previously untested.
3. **Detail already present and copyable**: `<details><summary>Technical
   details</summary><pre …>` holds `Name: message`, and the root-boundary
   screen adds a Copy diagnostics report. Both pinned below.
4. **Was missing** — no test asserted both nouns on the control itself.
   `RouteError.test.tsx` now does, in its own file as filed.

What landed:
- `src/components/ui/RouteError.test.tsx` (3 cases): label contains both
  `photo` and `edits`; crash reason text on screen; Start over opens the
  `Start over?` confirmation and Cancel dismisses it leaving the crash
  screen and its control in place.
- `e2e/journey.crash-recovery.spec.ts`: edit → wait for the autosaved row
  (`persistedDoc()`) → `?crash=1` root-boundary crash → reason expanded
  and visible, Reload/Try again offered → reload `/editor` → resume card
  → Resume → `readDoc()` deep-equals the pre-crash document. Recorded
  deviation from the filed verification method: `?crash=1` lands on the
  root `ErrorBoundary`, not `RouteError` (unknown paths render the Hub,
  so the route surface has no browser trigger); the RouteError half is
  pinned at unit level instead, the reachable half end-to-end.

Verification:
- Unit: RouteError 3 passed; mutation (label reverted to bare
  "Start over") fails 2 of 3; restored green (13 with router.test).
- E2E chromium: 1 passed.
- `npm run lint`, `npm run typecheck` clean.
