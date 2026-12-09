# IMP-084 — Diagnostics at PassportPanel auto-frame and renderer LUT prepare

Outcome: DONE attempt 1, with recorded interpretations.

## Findings vs spec premises

- Spec criterion 2 says renderer should record "the same failure the
  useRenderLoop subscription records (same tag)". In the current tree the
  two `useRenderLoop` LUT consumers record nothing — they only toast. To
  meet the stated intent (one cause, visibly reported by every consumer),
  all three catches now record the new `render.lut` warn diagnostic with
  the error attached; toasts unchanged.
- `'passport.frame'` and `'render.lut'` did not exist in the closed
  `DIAGNOSTIC_TAGS` union; both added (same pattern as IMP-073's
  `render.backend`).
- Criterion 1's "terminal state that is not idle": the `finally` clearing
  busy is correct once the user is told; the defect was the silence. The
  no-source branch now records `passport.frame` warn and toasts
  "No photo is loaded, so the head cannot be auto-framed" (`error`), then
  returns. The test asserts the diagnostic and that the button is usable
  again (not stuck on "Framing…"); per criterion 4 it does not assert
  toast text.

## Files changed

- `src/lib/diagnostics.ts` — tags `render.lut`, `passport.frame` added.
- `src/components/tools/PassportPanel.tsx` — no-source auto-frame branch
  records + toasts instead of silent return.
- `src/gl/renderer.ts` — render-time `prepare` catch records `render.lut`
  (rethrown: nothing; `grep "catch(() => {})" src/gl/renderer.ts` empty).
- `src/hooks/useRenderLoop.ts` — both LUT consumers record `render.lut`
  alongside their existing toasts.
- Tests: `PassportPanel.test.tsx` (mount photo prop + empty doc store,
  click Auto-frame, exactly one `passport.frame` warn, button re-enabled);
  `renderer.pipeline.test.ts` (render with unprepared look, exactly one
  `render.lut` warn carrying an error).

## Verification

- Both suites: 62 passed. Typecheck + lint clean.
- Mutation (both fixes removed): both suites fail their new test
  (2 files failed); restored from backup and re-verified green.
