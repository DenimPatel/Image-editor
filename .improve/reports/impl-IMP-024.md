# IMP-024 — e2e: the Copy/Paste edits journey

Outcome: DONE attempt 1.

`e2e/journey.copy-paste-edits.spec.ts` (chromium, 4 cases), copy and paste
driven entirely by keyboard (Tab to More options, arrows through the
menu, Enter):

- **Round-trip**: exposure + noir look + text layer + mask + local
  adjust seeded through the actions seam, copied, cleared via reset,
  pasted — `readDoc()` matches the seeded layer/mask/adjustments
  exactly, and one Undo returns to the cleared document (single entry).
- **Different size**: recipe copied from Sample 1 pasted into Sample 2 —
  normalized crop geometry applies unchanged while source/output stay
  the receiver's (the documented `applyRecipe` rule, asserted rather
  than assumed).
- **Missing asset**: a watermark layer referencing an absent asset now
  fails the whole paste loudly ("…not in this editor… nothing was
  pasted", doc unchanged) — new guard in `handlePasteEdits` (shared with
  the recipe-drop path). Previously this landed a blank layer silently.
- **Denied clipboard**: `readText` forced to throw (no permissions
  granted anywhere in the file); paste still succeeds through the
  localStorage mirror, with the denied read attempt counted.

Note: spec evaluate casts use minimal structural seams instead of
`typeof import(...)` — the full-type casts pulled `fonts.ts` into the
node tsconfig program and surfaced its `import.meta.env` there.

Verification: chromium 4 passed; mutation (guard removed) fails the
missing-asset case; typecheck + lint clean.
