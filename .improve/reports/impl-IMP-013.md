# IMP-013 — Unmount the global tool shortcuts when no image is loaded

Outcome: DONE attempt 1.

- `useKeyboardShortcuts(handlers, enabled)`: with `enabled: false` the
  effect registers no listeners at all (single-condition guard, named in
  the test). Editor passes `entry.action === 'open' && source !== null`,
  so the import screen — and the still-decoding moment after an open —
  has no live tool keys, undo, compare, help or export chords.
- Criterion 3: no shortcut hints are rendered on the import screen today
  (hints live in HelpOverlay, itself opened by the now-gated `?`); the
  import screen's own affordances are unchanged.
- Tests: `useKeyboardShortcuts.test.tsx` gains a 16-key table asserting
  zero document/UI/handler change while disabled, and the same keys
  acting while enabled (tool open, rotate, help, two-step undo).
- New `e2e/journey.import-screen.spec.ts`: presses every registered key
  on a fresh import screen, asserting the live stores after *each* key
  (a final-only snapshot cannot discriminate: Escape would cancel an
  earlier `e`). Store reads reuse `readDoc()`'s module-URL technique
  without its loaded-source guard, which by design refuses this screen.

Verification:
- Unit 24 passed; e2e chromium 1/1.
- Mutation: forcing `enabled` true in Editor fails the e2e (per-key
  assertion); the first final-only version passed under mutation, which
  is how the per-key form was arrived at.
- Typecheck + lint clean.
