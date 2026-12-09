# IMP-102 — Make an e2e run unable to look greener than it is

Outcome: DONE attempt 1, with two recorded deviations.

## Changes

- `e2e/fixtures.ts`: `annotatedSkip(condition, capability, observed)` —
  records a `skip-reason` annotation naming the capability and observed
  value, returns the condition unchanged. Every capability-dependent skip
  now goes through it (21 sites across 14 files; corrected per batch-3 verification): full-Tab gates,
  WebGL2 absence, lost-context absence, shader-parity software renderer,
  WebKit blob-storage skips, the appearance-matrix engine gate (moved
  from describe-level `test.skip(callback)` into `beforeEach` so the
  annotation can attach), `E2E_MATTING` opt-in. No skip removed.
- Retry visibility: `trace: 'on-first-retry'` in `playwright.config.ts`
  (was `retain-on-failure`), plus an auto fixture `retryNote` that pushes
  a `retry` annotation (`passed on retry N`) — test titles are fixed at
  declaration time, so the annotation is the visible record Playwright
  offers; the spec's "in the title" is approximated this way (deviation).
- `journey.a11y-keys.spec.ts` now carries the single inventory of
  FULL_TAB_NAVIGATION-dark cases. The recon counted four sites; there
  are five (it missed `journey.phone-extremes.spec.ts`), and the
  inventory lists all five with the engine each is dark on (WebKit leg
  only; the mobile Chromium project is not dark).
- Drive-by in the same commit: the IMP-043 hub e2e slept a fixed 900 ms
  for entrance animations and flaked at opacity 0.996 under load; it now
  polls computed opacity like every other timing assertion in the suite.

## Verification

- `shader-parity` (SwiftShader here): JSON reporter shows the
  `skip-reason` annotation with capability + observed renderer string.
- `shader-compile` chromium: 2 passed. `journey.shell` + `a11y-keys`
  chromium: green (shell 21/21 after the poll fix).
- `playwright test --list`: 713 tests in 47 files — unchanged by this
  item (no test added or removed; verified against the diff).
- Typecheck + lint clean.
