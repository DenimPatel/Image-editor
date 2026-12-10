# Batch 10 verification — IMP-036, IMP-037, IMP-142, IMP-016, IMP-012, IMP-014 (+ registry)

Independent verifier (fresh subagent, read-only), 2026-12-10. All six
items PASS on substance. Evidence highlights:

- **IMP-036 PASS**: 18 cases, role/name addressing throughout,
  `INERT_OK` names only Remove background; Chromium 18 passed.
- **IMP-037 PASS**: D-row vocabulary recount (344 Working / 8 Partial /
  6 Missing / 2 Untested, nothing outside the six words); IMP-027 phantom
  spec corrected and its quoted title greps.
- **IMP-142 PASS**: 7 cases; the vacuous aspect assertion is gone, exact
  `600 − 2·FRAME_PADDING` pins in both orientations.
- **IMP-016 PASS** (one docs defect, fixed below): chip logic, sr-only
  sentence and README/FEATURES wording all match; e2e green.
- **IMP-012 PASS, deviation justified**: `?crash=1` throws outside
  `RouterProvider` into the root `ErrorBoundary` (main.tsx), so the
  RouteError surface genuinely has no browser trigger; unit pinning +
  reachable-surface e2e is the honest split.
- **IMP-014 PASS**: `.importControls { position: relative }` is the real
  panel anchor fix; controlled Onboarding + same-named menu row verified
  in code and e2e.
- **Registry PASS**: 59 entries; RouteError graduated.
- Fresh counts matched the working-tree docs exactly (3484/189,
  891/63, pages 71.0/55.7/63.3/69.9, overall 92.5/90.1/89.8/83.3);
  lint + typecheck clean.

Discrepancies found and fixed before this commit:
1. Counts refresh was uncommitted — committed with the sweep-10 record.
2. The IMP-016 sentence appended to the D8-F14 row landed *after* the
   row's terminator pipe (9-pipe row, phantom column). Stray pipe
   removed; row back to 8 pipes.
3. IMP-036's More-menu case predated IMP-014's tour row and did not press
   it. The case now presses "How this editor works" too (dialog +
   Got it), keeping the sweep exhaustive; re-run green.
4. WebKit/mobile legs remain CI-only on this machine.
