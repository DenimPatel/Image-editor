# IMP-057 — Stop the Compare toggle from changing its own accessible name

Outcome: DONE attempt 1.

- The toggle's label is now always "Compare"; pressed state is conveyed
  only by `aria-pressed` (WCAG 2.2 SC 3.2.4 — a label that changes on
  activation reads as an unrequested context change, and broke any spec
  locating the control by name after pressing it).
- Unit (`EditorCanvas.test.tsx`): name identical before/after activation
  in both directions, `aria-pressed` flips false→true→false. Mutation
  (two-state label restored) fails it.
- E2e: `journey.a11y-keys.spec.ts` (chromium, 1280×800) clicks the toggle
  for real and asserts the same exact-name locator survives both
  presses; `journey.compare.spec.ts` updated from its old
  press→"Editing" re-query to the single stable locator (this also
  removes the latent strict-mode collisions with the Blink/Split labels
  found in IMP-134's regression run).
- Docs: no catalogue text quoted the two-state name (grepped).
- Typecheck + lint clean.
