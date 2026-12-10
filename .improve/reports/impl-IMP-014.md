# IMP-014 — Put appearance and help on the import screen

Outcome: DONE attempt 1.

- Criterion 1: the import screen now carries the Hub nav's own
  `AppearanceMenu` (trigger name "Appearance", same six settings, same
  `localStorage` key) beside the orientation trigger, in a new
  `.importControls` row. Placing it surfaced a real anchoring bug:
  `AppearanceMenu`'s anchor span is deliberately static (the panel hangs
  off the nav/shell), so on this surface the panel anchored to the editor
  root's bottom and opened below the fold, unreachable. `.importControls`
  is `position: relative`, making the row the panel's positioned ancestor
  on this surface; the existing max-height cap + scrolling body then apply
  as designed.
- Criterion 2: `Onboarding` gained controlled props (`autoOpen`, `open`,
  `onOpenChange`; trigger hidden when controlled). The editor's More menu
  gained "How this editor works" (`BookGlyph`, a new unique-signature
  icon) — the same accessible name as the import screen's trigger — wired
  to Editor-owned state. (Latent bug fixed en route: `close`'s empty deps
  captured the first mount's `setOpen`; deps now include it.)
- Criterion 3: `ImportScreen.test.tsx` seeds a document, changes the theme
  from this screen, and asserts the document JSON and history are
  untouched (invariant 7); the e2e asserts the same via `storeSnapshot`.
- Criterion 4: same storage key by construction (same component);
  `appearance.test.ts` byte-identical guard green in the targeted run;
  `index.html` untouched by the sync check (vite-node invoked via npx —
  it is not a declared bin in this environment, pre-existing).

Verification:
- Unit: ImportScreen (trigger present; theme change leaves Doc/history
  untouched), EditorTopBar (tour row + callback; roving walk extended to
  the 11th item), Onboarding (controlled: no own trigger, no auto-open,
  Got it reports `false`), icons (new glyph signature unique) — 88 passed
  across the four files, plus `appearance.test.ts` in the earlier run.
- E2E (`journey.import-screen.spec.ts`, chromium): theme toggles via the
  radio with `data-theme` flipping and the document deep-equal; the tour
  opens from the import screen and again from the editor More menu.
- Mutation: `onShowTour` disconnected in `Editor.tsx` → e2e fails at the
  editor dialog assertion; restored green.
- `npm run lint`, `npm run typecheck` clean.
