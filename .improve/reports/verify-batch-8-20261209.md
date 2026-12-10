# Verify batch 8 — 2026-12-09 (branch improve/auto-20261209)

Scope: commits after sweep 7 (`1aea6f9`/`d49203d`): `f0ff7d7` IMP-049, `378d085` IMP-050,
`6a995c0` IMP-055, `e572a14` IMP-058, `5dd24f0` IMP-059, `94150b8` IMP-141,
`6d3f71d` IMP-143, `50579fc` IMP-019, plus uncommitted sweep fixes (working tree at verification).
IMP-057 (`5313bee`) also sits in range but was out of scope for this batch.
Method: spec in `.improve/FEATURES.md` + impl reports, diff inspection, named unit suites re-run,
Playwright chromium spot-runs. Node `v24.22.3` via `export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`.
No source edits, no commits. Port 5317 free after every e2e run (Playwright-started server exited).

Unit re-runs: `Stepper+ColorField+AdjustPanel+responsiveLayout+scales+testRegistry` — 6 files, 118 passed.
`panels+layerVisuals+CropOverlay+IconButton` — 4 files, 82 passed.

## IMP-049 Stepper — PASS

- Group labelled by visible label: `src/components/controls/Stepper.tsx:22`
  `role="group" aria-labelledby={labelId}`, span carries that `id` (`useId`).
- Value announced: `Stepper.tsx:30` value span `role="status"`.
- Button names unchanged: `Decrease ${label}` / `Increase ${label}` (`Stepper.tsx:27,33`), diff leaves them untouched.
- `Stepper.test.tsx` asserts group name = "Width" and live-region text 800→801→800 on Increase/Decrease. Suite green.

## IMP-050 ColorField — PASS

- Real label: `src/components/controls/ColorField.tsx:25` `<label htmlFor={id}>`, input `id` from `useId`.
- Value: `ColorField.tsx:34` `aria-valuetext={hex ?? 'transparent'}`; `normalizeHex` lowercases/expands
  (`#3366FF`→`#3366ff`, `#f00`→`#ff0000`); transparent wording is the literal `transparent`, not the `#ffffff` fallback.
- Readout: `ColorField.tsx:37` sibling `<span className={styles.colorHex}>` beside swatch, outside the label.
- Native fill removed: `src/components/controls/controls.module.css:505` `.colorInput { appearance: none; }`,
  value painted via inline `backgroundColor`.
- `ColorField.test.tsx` (label association, valuetext+readout on prop and change, transparent) green.

## IMP-055 dead band — PASS (already-satisfied conclusion supported)

- Measurement case exists: `e2e/journey.responsive.spec.ts:984-1027`, both 390×844 and 1280×800,
  Sample 1 loaded, no panel. Asserts container gap two-sided `|gap| ≤ 16` (lines 1010–1011:
  `≤16` and `≥-16`), canvas aspect within 1% of source (1021), and at 390px stage−canvas width ≤64 (1023).
- Impl report numbers (gap 0px at both viewports, aspect-fit letterbox) are consistent with the
  passing two-sided assert; the test pins the ≤16 tolerance rather than printing exact 0.
- Spot-check re-run: `npx playwright test e2e/journey.responsive.spec.ts --project=chromium -g IMP-055` — **2 passed**.
  Conclusion "already satisfied, no reclaimable layout space without cropping/stretching" is supported.

## IMP-058 layer glyph names — PASS

- All layer-row controls built from `layerRowName(layer)` (`src/components/tools/LayerPanels.tsx:1208`):
  Hide/Show (`:1264`), Rename (`:1295`), Duplicate (`:1298`), Bring…to front (`:1302`),
  Send…to back (`:1308`), Delete (`:1330`), Move…up/down (`:1338,1344`); row name button shows same name.
- Downstream locators updated in `panels.test.tsx` (`:736-741` full `Text · Flood layer` strings),
  `layerVisuals.test.tsx`, and e2e `journey.layers/layer-verify/desktop-truthfulness`.
  Re-run: panels + layerVisuals (+CropOverlay, IconButton) — 82 passed.
- Crop glyphs already named, unchanged: `src/components/tools/CropPanel.tsx:378-388`
  Rotate left / Rotate right / Flip horizontally / Fill frame after straighten via IconButton `label`.
  Blend chips carry visible text `<span>{option.label}</span>` (`LayerPanels.tsx:223`).
- Note: `IconButton.test.tsx` predates this batch (IMP-048, `d56fdaf`), contrary to spec criterion 4's "new" wording; tasked criteria all met.

## IMP-059 Auto tone — PASS

- `src/components/tools/AdjustPanel.tsx:127` button `aria-describedby={autoDescriptionId}`;
  target `:132-133` sibling `<span className={styles.srOnly}>` (clipped, not `display:none` — `tools.module.css:439`).
- No `title` remains on the Auto button: diff removes `title={AUTO_TITLE}`; `AdjustPanel.test.tsx:256` asserts `title` null,
  description non-empty and `srOnly` (`:252-261`). Unit suite green.
- Text unchanged in substance: `AUTO_DESCRIPTION` (`AdjustPanel.tsx:50`) is byte-identical to former `AUTO_TITLE` in the diff.

## IMP-141 readout xlarge — PASS

- Xlarge one-line: `src/components/canvas/canvas.module.css:490-491` `:root[data-text='xlarge'] .cropReadout { flex-wrap: nowrap }`;
  labels clipped sr-only (`:493` `.cropReadoutLabel`), names preserved via `aria-label="Reset crop"/"Perspective"`
  on glyph buttons in `CropOverlay.tsx` (UndoGlyph/PerspectiveGlyph).
- Dims font is token, not px (uncommitted sweep fix): `canvas.module.css:502` `font-size: var(--font-2xs)`
  (`--font-2xs: calc(0.75rem * var(--text-scale))`, `tokens.css:315`); committed 13px superseded. `scales.test` green.
- Stage floor: `canvas.module.css:36` `.canvasStage { min-height: var(--ie-canvas-floor, 148px) }`.
- Declaration pin updated in `responsiveLayout.test.ts:586-595`. E2e re-run:
  `npx playwright test e2e/journey.crop.spec.ts --project=chromium -g IMP-141` — **1 passed** (readout ≤56px, dims live, buttons operable, no handle overlap).

## IMP-143 scroll-padding — PASS

- Longhands on both scrollers: `.tabBar` `src/components/editor/editor.module.css:264-265`
  `calc(36px + var(--ie-safe-left/right))`; `.chipRow` `src/components/controls/controls.module.css:439-440` `36px` both sides.
- Focus nudge in shared hook: `src/hooks/useScrollEdges.ts:76` `focusin` → `scrollIntoView({block:'nearest',inline:'nearest'})`,
  removed on cleanup `:88` `row.removeEventListener('focusin', onFocusIn)`.
- Declaration pins: `responsiveLayout.test.ts:572-583` (both scrollers, both sides). Suite green.
- Extra e2e re-run: `-g IMP-143` chromium — **1 passed**. Note spec named `journey.mobile.spec.ts`; impl placed case in `journey.responsive.spec.ts` at 700px (tasked criteria met).

## IMP-019 changing-image — PASS* (recorded deviation on project clause)

- Journey exists `e2e/journey.changing-image.spec.ts`, uses fixtures `test`; grep `styles.` — **none**. Controls by role/name only.
- Both routes asserted: More-menu (New image → Start new image → Sample 2; `readDoc()` source≠A, exposure 0, `persistedDoc()` = B)
  and full reload (edit B +0.1 → `page.reload()` → Resume; `persistedDoc()` source B, exposure 0.1, A not resurrected).
  Post-reload assertions deliberately read `persistedDoc()` not `readDoc()` (disclosed stale-module-instance reason in report).
- Projects: `npx playwright test --list e2e/journey.changing-image.spec.ts` — exactly **[chromium] + [webkit]** (2 tests), mobile excluded.
  This contradicts FEATURES clause 4 (all three) but matches the tasked verification; impl report explains the `testMatch: /journey\.mobile/` inversion. Owner config decision remains open.
- E2e re-run chromium — **1 passed** (6.6s).

## Sweep fixes (uncommitted) — PASS

- `canvas.module.css` font token: `:502` `var(--font-2xs)` (see IMP-141). Raw grep `font-size:.*px` in `src/**/*.css`
  hits only a comment (`base.css:39`); comment-stripped scan finds **zero** px font-size declarations. `scales.test.ts` passes.
- `responsiveLayout.test.ts` pin updated to token (above) — passes.
- `testRegistry.ts`: ColorField + Stepper entries removed (both now have sibling tests); counted `module:` entries = **60**.
  `docs/FEATURES.md` §6 (`:874`) states **60 entries** — match. `testRegistry.test.ts` passes.
- `journey.responsive.spec.ts` unused `nav` removal (IMP-143 case) is inert; `docs/FEATURES.md` 62→60 done.

## Verdict

All eight items PASS against the tasked checklist; IMP-019 carries the recorded chromium+webkit-only deviation
vs literal FEATURES clause 4, and IMP-058's IconButton.test predates the batch. No FAILs.
