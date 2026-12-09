# IMP-107 — Delete src/components/ui/Chip.tsx

Outcome: DONE attempt 1.

- `src/components/ui/Chip.tsx` (5 lines, zero importers verified by grep
  over src/e2e/scripts before deletion) deleted.
- Its IMP-083 registry entry removed in the same commit (that item landed
  first in this run, reversing the spec's assumed order; the registry test
  would otherwise — correctly — fail). Registry now 69 entries;
  `docs/FEATURES.md` §6 count corrected 70 → 69.
- Coverage re-measured (`npm run test:coverage` exit 0 before and after):
  `src/components/**` actual 87.9 / 80.2 / 82.9 / 85.6. Applying the
  config's own measured-minus-three rule: lines floor 84 (unchanged),
  branches 76 → **77**, functions 79 (unchanged), statements 81 → **82**.
  No threshold lowered; the stale comment row for components updated to
  the measured values.
- `grep -rn "ui/Chip|from './Chip'" src e2e` → nothing. Typecheck, lint,
  registry suite (6) green.

Drive-by in its own preceding commit (`fbea66a`, [IMP-081]): the idle-loop
tests timed out at 20 s under coverage load while passing alone; explicit
60 s timeouts. Discovered because the first coverage run for this item
failed on exactly that.
