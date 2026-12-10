# IMP-025 — e2e: the Compare journey

Outcome: DONE attempt 1.

`e2e/journey.compare.spec.ts` now carries the full Compare journey
(hold-to-compare was already proven there by IMP-081; this item adds
the split half and the mobile touch leg):

- **Hold**: exposure edit → Compare → painted grid returns to the
  unedited frame, releasing restores the edited frame, and `readDoc()`
  still holds the edit (compare writes nothing).
- **Split**: toggle located by accessible name ("Split compare") →
  left half matches the unedited grid (<3), right half matches the
  edited grid (<3), left ≠ edited (>3) — bytes, not classes. The
  divider is located by role+name (`Separator` "Compare divider"),
  `aria-valuenow` 50 → ArrowRight 51 → End 100 → Home 0, and toggling
  split off restores the full edited frame.
- **Mobile touch** (`journey.mobile-touch.spec.ts`, mobile project):
  the divider is dragged with real touch pointer events (tap to arm,
  pointerdown/move/up with `pointerType: 'touch'`) and `aria-valuenow`
  moves off 50.

The split case previously lived in `journey.crop-preview.spec.ts`
(IMP-134); it moved here so the Compare feature has one home. No
production change in this item beyond the test relocation.
