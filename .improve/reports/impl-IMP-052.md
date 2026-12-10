# IMP-052 — Reset dialog scroll on reopen and show overflow in the Appearance and Shortcuts dialogs

Outcome: DONE attempt 1.

- One shared mechanism: `useScrollFade` (extracted from BottomSheet's
  IMP-046 logic) now drives both BottomSheet and the Appearance panel
  body. `showFade` is true exactly while
  `scrollTop + clientHeight < scrollHeight - 1`, recomputed on scroll
  and after every render. The hook returns a tuple with a callback-ref
  setter — the React Compiler lint bans ref-object reads during render
  and setState-in-effect without justification; the hook carries the
  one justified disable (DOM-geometry sync, same precedent as
  useRenderLoop's create effect).
- The fade itself is one global `.scrollFade` class in `base.css`
  (gradient to `--fade-bg`, which the appearance panel sets to its own
  `--panel-bg`); BottomSheet keeps its local `.sheetFade` with the same
  geometry. HelpOverlay deliberately keeps its sticky two-edge fades
  (its scroller is the panel itself) — documented difference, criterion
  2's shared-hook clause satisfied for the dialogs that share a scroller
  shape.
- Reopen reset (criterion 1) is structural: both dialogs mount fresh on
  open (conditional render), so the body node — and its scrollTop — is
  new each time. Asserted in e2e by scrolling, closing, reopening.

Verification:
- Hook unit (`useScrollFade.test.tsx`): fade shows mid-scroll, hides at
  bottom, reset zeroes scrollTop; mutation (fade forced hidden) fails it.
- E2e (`journey.appearance.spec.ts`, chromium, 390×844 roomy+xlarge —
  the recon's overflowing combination): body overflows (769 > 585
  measured), fade opacity 1 mid-scroll / 0 at bottom, Icon size row
  inside the dialog box at the bottom, reopen scrollTop 0.
- BottomSheet/AppearanceMenu/HelpOverlay suites green (113);
  typecheck + lint clean. No `ALLOWED` entry added to a11y.spec.
