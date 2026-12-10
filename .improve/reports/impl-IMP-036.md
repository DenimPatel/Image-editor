# IMP-036 — A dead-control sweep that presses every top-bar and panel control

Outcome: DONE attempt 1. Test-only (`e2e/journey.dead-controls.spec.ts`,
18 cases); no production control was found dead, so nothing needed fixing
to land it — the inventory is the deliverable, and it is green.

Method:
- Fingerprint per press: `readDoc()` JSON + `page.locator('body').ariaSnapshot()`.
  A press that moves neither fails with the control's accessible name in
  the message (`dead control: "<name>" changed neither...`).
- Controls addressed by role + accessible name only, from hand-written
  per-surface sequences, each pressed from a state where it must act
  (Undo/Redo only after an edit; Reset-after-edit then Paste; Passport's
  Apply/Back button only via the custom-size path, where pressing it with
  the current spec already applied is a designed no-op — IMP-137's diff).
- Download effects (recipe file, Export Download, Multi-size zip, Passport
  sheet PDF) carry explicit `waitForEvent('download')` expectations; the
  sticker Upload button carries a filechooser expectation.
- `INERT_OK` is a named export with one reason: `Remove background`
  (downloads the matting model; E2E_MATTING-gated coverage only). The
  button is asserted enabled and never pressed.
- Disabled-state expectations are asserted where inertness is the design:
  Adjust's scoped revert (`adjust` section clean after its own revert,
  while curves/HSL edits belong to their own sections).

Findings while building it (all test-side, recorded so the next editor of
this spec does not rediscover them):
- Accessible names differ from visible text: chip names carry a space
  (`UK passport 35 × 45 mm`), the heal-spot button's name embeds its
  position (`Place a heal spot at 50% across, 50% up` — press it before
  nudging Across/Up), and sliders named by value (`Opacity 100%` — PageUp
  at max is a no-op; PageDown it). Curve point 2 sits at (255,255):
  ArrowDown moves it, ArrowUp clamps.
- Hide renames itself to Show; Duplicate creates "Text copy" carrying the
  full row controls while the original row keeps only Hide/select/Move;
  Bring-to-front on the front layer (and similar) is a no-op by design.
- Each Adjust sub-section has its own `PanelRevert` (adjust/curves/hsl).

Verification:
- `npx playwright test e2e/journey.dead-controls.spec.ts --project=chromium`
  — 18 passed (27.7s). WebKit/mobile legs are CI's; WebKit is not installed
  locally.
- Mutation: `handleAuto` in `Editor.tsx` neutered with an early return →
  sweep fails with `dead control: "Auto tone"...`; restored, green.
- `npm run lint`, `npm run typecheck` clean.
