# IMP-078 — Correct the four remaining stale counts in README.md and the prose around them

Outcome: DONE attempt 1.

1. **Asset size**: `README.md` now states the measured total —
   **851,630 bytes** (luts 311,270 + look-thumbs 218,005 + fonts 290,135
   via `du -sb`, icons 32,220 via `wc -c` on the three PNGs; measured
   2026-12-09), replacing the 5.79 MB claim. The number was produced by
   those commands, recorded here per criterion 1.
2. **`.prettierignore` list**: README now enumerates all ten entries
   matching the file line-for-line (`node_modules/`, `dist/`,
   `coverage/`, `test-results/`, `playwright-report/`, `blob-report/`,
   `.playwright-mcp/`, `public/models/`, `.kilo/`, `.improve/`).
3. **`migrate.ts` lines**: 877 (measured `wc -l`), updated in
   `.improve/REPO_PROFILE.md` §7.4 (both current-state mentions, plus
   the `migrateDoc` line ref 680 → 728 after IMP-105's map). The dated
   recon table row stays as history.
4. **`scripts/*.mjs` count**: already 20 in REPO_PROFILE §1 (verified by
   `ls scripts/*.mjs | wc -l` = 20); no current-state "18" remains.

Prose around the numbers, corrected in the same pass because it
contradicted the verified tree: the README blockquote now states the
assets **are tracked** (74 files, `git status --porcelain public/`
empty), release blockers 1–2 are rewritten (coverage green; tracked
tree with the untracked-file tripwire named), and the
`check-public-budget.mjs` inaccuracy bullet now describes the lock-pin
check that replaced the prefix exemption. Prettier clean.
