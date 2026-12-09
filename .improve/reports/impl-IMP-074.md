# IMP-074 — Correct the stale unit-test counts

Outcome: DONE attempt 1, with one recorded deviation.

All current-state locations now read **3362 tests in 176 files** (gate
table + date qualifier 2026-12-09, Testing table, Counting section in
`AGENTS.md`; both README tables; `docs/FEATURES.md` §7.4 commands).
Measured by `npm test` (`Test Files 176 passed`, `Tests 3362 passed`)
and `find src e2e scripts -name '*.test.ts*' -o -name '*.test.mjs' | wc -l`
= 176, recorded here per criterion 4.

Deviation: `grep 2974` still hits two **dated changelog entries** in
`docs/FEATURES.md` (§8 recount history: "2974 in 148 → 3185 in 160" and
the 2026-10-03 entry). Those are dated transition records, not current
claims; deleting them would falsify the history the counting rules exist
to keep honest. The transition chain was extended instead
(→ 3362 in 176, 2026-12-09) so the history itself ends at the current
number. Every undated/current-state location is corrected.
