# IMP-077 — Correct architecture invariants 10 and 11 to match the tree

Outcome: DONE attempt 1.

Verified against the tree in the same pass:
- `git status --porcelain public/` empty; 74 tracked files = 74 on disk.
- `public/models/` does not exist (gitignored, prettier-ignored).
- `models.lock.json` is at the **repo root** (the spec's
  `public/models.lock.json` path was wrong) and carries `"models": []`
  with its own note that the emptiness is on purpose.
- `check-public-budget.mjs` exempts only lock-pinned files (`lockPins`);
  no prefix exemption remains.

Rewrote AGENTS invariants 10/11: invariant 10 keeps the dirty-public
warning and now states the clean tracked state as a tripwire; invariant
11 states the absent directory, the empty-on-purpose lock, and the
lock-pin replacement, and keeps — next to the lock check — the
"do not trust a pinned line the lock does not back" advice. No sentence
describes the phantom 3 758 596 B `face_landmarker.task`;
`grep -rn '3758596|3 758 596|face_landmarker' AGENTS.md` returns nothing.

Residuals outside this item's area (recorded, not silently absorbed):
`README.md` (lines ~384, ~409) and `docs/FEATURES.md` rows D5-F13/D7-F06/
D9-F19 still describe the phantom file and the removed prefix exemption
as live. Those belong to the catalogue/docs-refresh items, not here.
