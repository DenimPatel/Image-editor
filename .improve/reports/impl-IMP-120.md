# IMP-120 — Give every colour panel a "revert this panel"

Outcome: DONE attempt 1.

- `src/lib/sectionRevert.ts`: pure `sectionChanged(before, after, section)`
  and `sectionRestore(doc, section, before)` (deep-cloned section, rest of
  the document untouched), generic over every top-level `Doc` section.
- `revertSection` action applies the restore as one ordinary edit (one
  undo step; Undo of the revert brings the moved values back).
- `PanelRevert` row in Adjust (sliders), Curves, HSL and Filters panels:
  captured opened snapshot in a `useState` initializer (immutable Doc
  reference — no clone, no ref-in-render), disabled until its section
  differs from the opened value, re-captured on every remount (tool
  open). No Doc field added (criterion 5 by construction).

Verification:
- `sectionRevert.test.ts`: every top-level section detected + restored
  exactly, other sections untouched; unchanged equal.
- `AdjustPanel.test.tsx`: disabled→enabled→restore→one past entry→Undo
  returns the moved value; reopen-after-revert recaptures (disabled).
  Mutation (`sectionRestore` no-op) fails 3 tests.
- E2e (`journey.adjust-legibility.spec.ts`): exposure + contrast moved,
  Revert restores both to panel-open values (readDoc), one Undo returns
  both. Note: contrast steps are 10-unit PageUps in this panel.
- Registry: PanelRevert registered (62 entries). Typecheck + lint clean.
