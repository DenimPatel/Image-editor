# IMP-050 — Give ColorField an accessible value and a visible hex readout

Outcome: DONE attempt 1.

- The visible word is now a real `<label htmlFor>` bound by `useId`
  (was a wrapping label with a bare span).
- `input[type=color]` carries `aria-valuetext` with the normalized hex
  (`#3366FF` → `#3366ff`, `#f00` → `#ff0000`, `transparent` reads as
  "transparent" rather than masquerading as the white fallback swatch).
- A visible monospace hex readout sits beside the swatch and updates
  with the value; it is outside the `<label>`, so the name is announced
  once (criterion 4 by construction — there is no inner swatch element
  to mark presentation on a native color input).
- `appearance: none` on the input with the value painted as its inline
  background — no square native fill inside the rounded frame.

Verification:
- `ColorField.test.tsx` (4): label association by id, valuetext +
  readout after initial prop and after a change (React value-tracker
  native setter), transparent wording.
- Browser proof in `e2e/a11y.spec.ts` (chromium): at 1280×800 the Text
  sheet's Colour swatch computes `appearance: none` — the Draw sheet's
  own swatch needs a selected draw layer, so the proof uses the
  identical component via the Text layer (deviation noted in-test).
  Mutation (appearance declaration removed) fails it. The axe gate
  itself is untouched (`ALLOWED` still empty; this is a judgement-call
  value, not a rule the scan can see).
- Typecheck + lint clean.
