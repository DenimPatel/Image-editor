# IMP-047 — Make BottomSheet's focus trap honour tabIndex={-1}

Outcome: DONE attempt 1.

- New shared `src/lib/focusable.ts`: `FOCUSABLE_SELECTOR` +
  `focusableWithin(root)`, which filters on the element's own
  `tabIndex !== -1` (and disabled) regardless of tag — the
  `:not([tabindex="-1"])` selector guard only ever covered the
  `[tabindex]` arm, so a `<button tabIndex={-1}>` was pulled straight
  back in by the trap's first-focus call.
- `BottomSheet`'s trap now enumerates through the helper. `HelpOverlay`
  deliberately does not enumerate a list (its trap is the panel itself);
  both files now state why, cross-referencing the shared rule
  (criterion 4's documented-difference form).

Verification:
- Unit: sheet with a `tabIndex={-1}` button first + normal button →
  trap focuses the normal button (mutation: dropping the tabIndex
  filter fails exactly this case); `focusable.test.ts` pins the filter
  across tags and disabled state. Existing wrap/cycle tests green.
- E2e (`journey.a11y-keys.spec.ts`, chromium): at 390×844 the modal
  Crop sheet's first Tab lands on a participating control
  (`tabindex !== '-1'`). Dark on the WebKit leg by the standing
  `FULL_TAB_NAVIGATION` gate (annotated skip, criterion 4's note).
- Typecheck + lint clean.
