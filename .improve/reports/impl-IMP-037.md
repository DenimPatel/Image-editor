# IMP-037 — Record the journey inventory in `docs/FEATURES.md` with greppable test names and refreshed counts

Outcome: DONE attempt 1 (docs + one tracker-row correction).

Audit performed (all by script/grep, not reading):
- **Status vocabulary:** every D-row in `docs/FEATURES.md` uses one of the
  six words (Working 344, Partial 8, Missing 6, Untested 2; no other value
  present). No `Partial` was promoted; no row's status changed.
- **Greppable titles:** 76 verbatim test titles quoted in the shipped
  catalogue grep in the spec files their rows name. A strict extraction
  (backtick-quoted, ≥5 words, title-shaped, in D-rows naming a spec/test
  file) found **0** quoted titles that do not grep in a named file. Rows
  naming a spec without quoting a title claim nothing ungreppable.
- **Journey-tier rows:** every DONE IMP-019…036 row names a journey spec
  that exists on disk, with one exception — IMP-027's verification method
  named `e2e/journey.autosave-flush.spec.ts`, a file that was never created
  (the reload journey landed in `journey.reload-loss.spec.ts`, shipped in
  the IMP-001 headline commit with `attachUnloadFlush`). The row now names
  the real spec and its greppable case title. IMP-024's second filename is
  historical prose about a merged item, accurate as written. IMP-032 was
  deleted in recon (documented in the tracker), not a missing row.
- **Counts refreshed in the same commit:** e2e **849/60 → 885/61**
  (`npx playwright test --list | tail -1`, +18 IMP-036 cases × 2 projects,
  +1 file) in README (×2), AGENTS and every `docs/FEATURES.md` spot
  (header, D9-F01, §5 index, §7.4, §8) plus the history chain. Unit counts
  (3473/188) and coverage figures were refreshed at sweep 9 this morning
  and re-verified unchanged (`npm test` tail; no unit files changed since).

Verification:
- `npx prettier --check .` — clean except the untracked `improver.md`
  backlog file (never committed; not part of the repo tree CI checks).
- `npx playwright test` on the affected specs (dead-controls, offline,
  photo-details, reload-loss), chromium: **24 passed**. WebKit/mobile legs
  remain CI-only on this machine (no WebKit executable locally).
- Mutation-equivalent: the IMP-027 correction was found by the audit
  script's existence check, which now reports no DONE journey row naming a
  missing spec.
