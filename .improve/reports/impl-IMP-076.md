# IMP-076 — Correct the claim that the coverage gate is red

Outcome: DONE attempt 1.

- `AGENTS.md` gate table: Coverage reads **green** with the measured
  `src/pages/**` figures (73.6 lines / 62.4 branches / 70.3 functions /
  72.9 statements vs thresholds 60/48/47/57, dated 2026-12-09), and the
  paragraph instructing the next implementer to fix the non-existent red
  gate is **deleted**, not softened.
- `docs/FEATURES.md` D9-F02 row rewritten to the green measured state;
  thresholds are pointed at `vite.config.ts` (the row's previous restated
  set 49/38/43/48 matched nothing). §7.4's Was/Now rows updated likewise.
  The dated §8 appendix entry recording the October red state stays as
  dated history.
- Verified by a fresh `npm run test:coverage` run (exit 0, 3362 tests,
  `--maxWorkers=3` under sustained machine load) and
  `coverage-summary.json` aggregated per `vite.config.ts`'s rule.
  Prettier clean.
