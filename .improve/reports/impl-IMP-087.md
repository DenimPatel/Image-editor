# IMP-087 — Advisory CI leg for the real-matte journey

Outcome: DONE attempt 1.

- `ci.yml` gains a `matting` job: chromium only, `E2E_MATTING: '1'`,
  `continue-on-error: true`, job name stating it is advisory and never
  gates. It installs chromium (same cache key as the e2e legs), runs
  `e2e/journey.background.spec.ts` (mocked-panel cases plus the gated
  real-download case), and uploads Playwright report + traces with
  `if: always()`.
- No existing job changes: the `e2e` matrix legs still set
  `E2E_MATTING: '0'`; required checks are untouched in kind.

Verification (local, no model download — that is the leg's whole point):
- Workflow parses as YAML; job list is `[build, e2e, perf, matting]`;
  `continue-on-error: true`; the matting step's env is `E2E_MATTING: '1'`
  while the required e2e leg's remains `'0'`.
- `E2E_MATTING=1 playwright test --list` shows the real-matte case among
  the file's 6 tests; full-suite `--list` unchanged: 713 tests in 47 files.
- Prettier clean.
