# IMP-075 — Correct the stale end-to-end counts

Outcome: DONE attempt 1, with the same dated-history deviation as IMP-074.

All current-state locations now read **713 cases in 47 spec files**,
from `npx playwright test --list | tail -1` → `Total: 713 tests in 47
files` (recorded verbatim per criterion 3): AGENTS gate table, both
README tables, FEATURES §5/§6/§7.4/distribution sites (695/43 → 713/47).
The dated recount chain at FEATURES:1062 was extended
(623 → 695 → 713) rather than rewritten; the 2026-10-03 entry's
historical numbers stay as dated history. `AGENTS.md`'s mobile-prose
(two specs by prefix) untouched, per criterion 4.
