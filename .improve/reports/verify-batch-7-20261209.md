# verify-batch-7 — independent review (2026-12-09 run)

Base `6e0d915` → HEAD `265affc` (13 commits incl. IMP-127, out of scope for this
batch) + uncommitted working-tree fixes in `src/lib/accept.ts`,
`src/pages/Editor.test.tsx`, `src/pages/EditorSession.test.tsx` (treated as in
batch). Untracked `improver.md` is not part of the batch.

Commands (PATH prefixed with node v24.22.3): named unit suites
(`useRenderLoop`, `uiStore`, `resumeSummary`, `Onboarding`, `ExportSheet`,
`accept`, `ImportScreen`, `EditorImport`, `Editor`, `EditorSession`,
`docStore`) — **279 passed**; `npm run typecheck` green; eslint + prettier on
the three working-tree files clean. E2e chromium: `journey.crop` +
`journey.compare` 11 passed; `journey.reset-all-edits` + `hub-reentry` +
`failed-import` + `preset-apply-delete` + `copy-paste-edits` + `onboarding`
34 passed; IMP-139 `-g` chromium 1 passed; IMP-025 mobile-touch `--project=mobile`
1 passed. WebKit not installed locally — chromium/mobile legs only.

## Per item

- **IMP-134 PASS.** Second backend via additive `createBackend(pref,caps,canvas)`
  param (`selectBackend.ts`); both renderer constructors already took an
  optional canvas. Left side clipped to `splitPct`, layer stack clipped to the
  right (`useRenderLoop.ts drawSplitLeft`); catch disposes the compare backend,
  records `render.backend`, `setSplitOn(false)`. Divider: `role="separator"`,
  focusable, `aria-valuenow/min/max`, ArrowLeft/Right ±1, Home/End, pointer drag
  on the same `setSplitPct` (clamped 0–100). No diff under `src/gl/` or
  `cpu-passes.ts` — no new pass. Split e2e green in `journey.compare`.
- **IMP-122 PASS.** `firstScreenOrder` pure in `resumeSummary.ts`, unit-tested
  both ways. `Onboarding deferToResume` stands down via effect without marking
  seen (test asserts marker null + trigger present); `openedManually` ref makes
  a manual trigger click survive a late async defer. E2e both-orders case green.
- **IMP-118 PASS (docs).** Commit touches only `.improve/FEATURES.md` +
  `PROGRESS.log`; IMP-118 and IMP-133 both `NEEDS-HUMAN` with the batch-shell
  boundary rationale. No code built, correctly.
- **IMP-108 PASS.** `scale = min(1, 256/max(w,h))`; proxy doc (width-mode,
  `targetBytes:null`) only when `scale<1`; bytes scaled by pixel-area ratio
  from the actual proxy canvas; `(approximate)` label only when scaled.
  `buildBlob`/`handleDownload` still render+encode the full `doc` — untouched.
  Unit asserts `{256,192}` for 4000×3000 + `(approximate)`; green.
- **IMP-139 PASS (with detent caveat).** Baseline consistent: verify-IMP-041
  records 107.30×162.09 = 17,393px² at peek; guard asserts ≥19,132px² and the
  chromium `-g IMP-139` case passes (impl measured 63,969px²). Caveat: spec
  says "default detent" (medium) but baseline and guard are both peek (Home);
  impl discloses medium ≈7,764px². Like-for-like peek is the honest reading;
  the literal default-detent wording is not met and should be corrected in spec.
- **IMP-140 PASS.** `.savedErrorList` collapsed (`display:none`), expands on
  `:hover`/`:focus-within`; ≤640px panel `pointer-events:none` except buttons,
  width capped 300px, right-aligned; ≤480px compare labels clipped to 1px
  (names stay in tree), padding kept. `grep dismissErrorLog e2e/ src/` absent.
  Crop e2e (panel up, n/e/w hit-testable) green on chromium. Nit: two
  `.savedErrorList` rules split across the media query — works by cascade.
- **IMP-022 PASS.** Four pre-states on painted 24×24 luma grids: edits-only
  (pixels return, one Undo restores), colour-only (doc + frame; opaque sample
  hides colour — disclosed in test), IMP-003 cut-out case kept, empty doc
  (no-op). `docStore.reset` now preserves only `background.removed`
  (colour/blur/gradient → defaults). No-confirmation asserted as absence
  (`dialog` count 0) with IMP-002 rationale — honest. No `E2E_MATTING`.
- **IMP-020 PASS.** Three-hop loop in `journey.hub-reentry.spec.ts` asserts
  `readDoc()` source assetId + crop + adjust deep-equal after every hop;
  first-visit asserts no "Continue editing?" offer. Green on chromium.
- **IMP-029 PASS.** `describeDecodeFailure` (corrupt/truncated + remedy,
  too-large passthrough by `ImageTooLargeError` name), `describeSampleFailure`
  (download vs decode wording), oversized/unsupported pre-existing per-cause.
  Error is `role="status" aria-live="polite"` in ImportScreen (not toast, not
  alert); `busy` clears in `finally` on both paths; failed-import e2e proves
  retry loads. Working-tree passthrough in `describeSampleFailure` mirrors the
  decode branch — correct and needed for the D7-F03 sample test.
- **IMP-023 PASS.** Compose (Portra→Noir over exposure, step-wise Undo),
  user-preset save/re-apply/confirm-delete/reload-absence on `readDoc()` +
  persisted list; bundled buttons carry `aria-describedby` to "Bundled look —
  cannot be deleted." Green on chromium. (Clone follow-up logged, not built.)
- **IMP-024 PASS.** Keyboard-only copy/paste (Tab/Enter/arrows), one-undo
  round-trip of layer/mask/local adjusts; different-size case asserts the
  `applyRecipe` rule (normalized crop travels, source/output stay);
  `missingAssetLayers` guard in `handlePasteEdits` refuses loudly with doc
  unchanged (also applied on the recipe-drop path); denied case forces
  `readText` to throw, counts ≥1 denied reads, paste succeeds via mirror.
  Green on chromium (4 cases).
- **IMP-025 PASS (touch caveat).** Split case now in `journey.compare`
  (bytes both halves, keyboard 50→51→100→0, close restores) and absent from
  `journey.crop-preview` (grep: only compare + mobile-touch match). Mobile
  case `.tap()`s Split then dispatches `PointerEvent`s with
  `pointerType:'touch'` — real events into the real handlers, but synthetic
  dispatch, not a CDP touchscreen drag. Passes on the mobile project.
- **Sweep fixes PASS.** `Editor.test busy()` now selects the status containing
  "Opening image…" — still means pending, no longer matches the IMP-029 error
  status. `EditorSession errorText()` selects `[class*="errorText"]`, which is
  the polite import-error element all `setError` paths render through.
  Sample expectation "Could not load Sample 1 as an image." is exactly the
  `describeSampleFailure` decode branch. Helpers narrowed, not weakened;
  all suites green.

## Verdict

Batch 7: **12/12 PASS** (IMP-139 and IMP-025 with the caveats above recorded,
neither hidden by the implementers). No source files edited by this verifier.
