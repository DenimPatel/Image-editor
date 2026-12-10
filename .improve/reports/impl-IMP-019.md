# IMP-019 — e2e: the changing-image journey, end to end

Outcome: DONE attempt 1, with two recorded deviations.

`e2e/journey.changing-image.spec.ts` (fixtures `test`, controls by
accessible name only — no class selectors):

1. Load Sample 1, edit exposure (+0.3, asserted on `readDoc()`).
2. **More-menu route**: New image asks (edits exist) → "Start new
   image" → import screen → Sample 2 loads: source is B, A's exposure
   edit is gone, and `persistedDoc()` holds B's row.
3. **Reload route**: edit B (+0.1), wait for the persisted row to carry
   it, reload the whole page — the resume offer is B's session, resumed
   — the stored row is B with its edit; A is not resurrected.

Deviations, recorded honestly:

- **Projects**: the case runs on chromium + webkit (verified chromium;
  webkit browser not installed locally). Criterion 4's premise is
  inverted for this repo's config: the `mobile` project `testMatch`es
  `/journey\.mobile/` only, so *not* matching that prefix excludes this
  file from the mobile project rather than including it. Renaming to
  force mobile inclusion would trip the chromium/webkit
  `testIgnore: /journey\.mobile/` — one of the two must give, and that
  is a config decision for the owner, not this item.
- **Post-reload assertions read `persistedDoc()`**, not `readDoc()`:
  after a full reload under a reused dev server, `readDoc()`'s
  performance-entry module resolution can land on a stale instance
  (the failure mode AGENTS.md warns about) and throw its no-source
  guard against a healthy editor. The stored row is the witness that
  survives reload by design — which is also the stronger claim (the
  journey is about persistence, not the live store).

Verification: chromium green (6.8s); typecheck + lint clean. The
singleton-continuity mutation evidence is IMP-020's reset-on-unmount
case (same store path); this spec's own sensitivity was demonstrated
by its initial failures (wrong-instance readDoc, settle-on-import).
