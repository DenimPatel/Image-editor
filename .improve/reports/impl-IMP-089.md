# IMP-089 — Make both workflows' gates match what they claim

Outcome: DONE attempt 1.

- `ci.yml` "The asset guard is real" now captures the build to a log and
  requires **both** a non-zero build exit **and** the guard's own
  `kodak-portra` message in that log (verified against the real
  `verify-assets.mjs` failure text). A build that fails for any other
  reason — the `fetch-models.mjs` CDN download in `prebuild`, a compile
  error — exits 1 naming that likely cause and printing the log tail.
  The only green outcome is the guard firing on the missing file.
- `deploy.yml`: the published artefact now gates on
  `npm run test:coverage` (per-area thresholds) instead of plain
  `npm test`; cross-workflow `needs:` is not available between separate
  workflow files, so the coverage gate is carried in the deploy job
  itself. The job is renamed to state its gate set and the workflow text
  says plainly that e2e journeys are **not** part of it (ci.yml's `e2e`
  job owns those), so the badge cannot be read as covering them.

Verification (all local):
- Dry-ran the step logic three ways: real missing-asset build → green
  ("guard fired"); ordinary failure without the sentinel → exit 1
  naming fetch-models; succeeding build despite the missing asset →
  exit 1. `public/luts/` restored clean after each.
- `npm run assets:check` exit 0; both workflows parse as YAML;
  `grep kodak-portra ci.yml` and `grep test:coverage deploy.yml` hit.
