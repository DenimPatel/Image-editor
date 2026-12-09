# IMP-097 — Test doubles out of coverage denominators; router threshold measured

Outcome: DONE attempt 1.

- The six doubles (`fakegl`, `glsl-eval`, `gl-replay`, `fake2d`,
  `fakeCanvas`, `fakeIndexedDb`) are added to `coverage.exclude` with the
  reason recorded at the config site. `coverage-summary.json` no longer
  lists any of them (grep count 0 each).
- `src/router.tsx` now measures 100/100/100/100: `router.test.tsx` gained
  real navigations to `/`, `/editor` and an unknown path, exercising both
  lazy thunks and the catch-all. The functions threshold rises 33 → 100
  and the comment states the provenance — there are two lazy routes (the
  catch-all reuses the Hub thunk), so the old "four lazy routes"
  explanation was wrong. (Note: the file has 3 functions; the old 33% was
  1-of-3 counted before one thunk ran in any suite.)
- Thresholds raised (never lowered) to measured-minus-three for the areas
  the exclusion moved: `src/gl` 91/72/89/87 → 93/80/93/91, `src/render`
  branches 78→79 / functions 86→91, `src/lib` functions 93→95, router
  33→100. Comment table updated for those rows.

Verification:
- `npm run test:coverage` exits 0 at the raised thresholds (final proof
  run with `--maxWorkers=3`: under this machine's sustained load
  (12–22) full-parallel coverage runs rotate timeouts among the heavy
  suites — parity, thumbs, idle-loop — each passing alone; the
  reduced-parallel run is the same config and thresholds, all 3350 pass).
- Drive-bys in this commit: `Hub.test.tsx` package count 19→18 (stale
  since IMP-093, found by this coverage run); idle-loop timeouts
  60s→180s (mount+paint under load); shell-spec unused `crop` removed
  (from IMP-102's poll patch).
