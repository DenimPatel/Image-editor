# Verify batch 5 — 2026-12-09 (improve/auto-20261209)

Scope: commits since sweep 4 (`3085da0`) for IMP-045, IMP-047, IMP-119, IMP-053,
IMP-030, IMP-061, IMP-054, IMP-065, IMP-021, plus uncommitted working-tree fixes.
Four intervening commits (IMP-048, IMP-046, IMP-003, IMP-035) are present on the
branch but outside this batch's list; not judged here. Source not edited, nothing
committed. E2e cases were read (existence + assertions), not re-run, per the
high-load instruction; unit suites were re-run (below).

Unit re-runs (all green):
- Batch A: `focusable.test.ts`, `BottomSheet.test.tsx`, `useRenderLoop.test.ts`,
  `useRenderLoop.idle.test.tsx`, `editorOpenExport.test.ts`, `testRegistry.test.ts`,
  `ToolSurface.test.tsx` — 7 files, 84 tests.
- Batch B: `responsiveLayout.test.ts`, `scales.test.ts`, `ExportSheet.test.tsx`,
  `Hub.test.tsx` — 4 files, 191 tests.
- Batch C: `Editor.test.tsx`, `panels.test.tsx`, `editorUnloadGuard.test.ts`
  (64 tests); `ToolTabBar.test.tsx` (13 tests).

## Per item

### IMP-045 — PASS
`resetScrollKey` effect (`BottomSheet.tsx:88`, deps `[resetScrollKey]`) sets
`bodyRef.scrollTop = 0`; `ToolSurface.tsx:141` passes `activeTool`. Unit test:
key change 300→0, same key leaves 120 untouched. E2e in
`journey.panel-coherence.spec.ts` loops both 1280×800 and 390×844, asserts
`scrollTop > 0` before, polls to 0 after switching Crop→Adjust, and chip box
below body box. (Effect also fires on mount — harmless, scrollTop already 0.)

### IMP-047 — PASS
`focusableWithin` (`src/lib/focusable.ts:18-21`) filters `node.tabIndex !== -1`
and disabled on the element itself, independent of the selector arm, so it
covers `button`/`a`/`input` alike; `focusable.test.ts` pins cross-tag exclusion
plus the empty case. `BottomSheet.tsx:181` enumerates through it; the trap test
asserts the `-1` button is never first-focused (now the IMP-054 separator is).
Difference documented in both places: `focusable.ts` header (BottomSheet
enumerates, HelpOverlay does not — panel is the one stop) and the matching
comment in `HelpOverlay.tsx`. E2e first-Tab-not-`-1` case exists in
`journey.a11y-keys.spec.ts`.

### IMP-119 — PASS
`blinkPhaseAt(now, blinkOn)` (`useRenderLoop.ts:103-106`) is a pure
`floor(now/500)%2` fold; the commit adds no `setInterval`/`setTimeout` anywhere
in the blink path (the one `setTimeout` in the file is the pre-existing
context-loss retry). Entry guard yields: `useRenderLoop.ts:424`
`(!dirty && !blinkOn)`, declined frames re-arm at :442, post-render re-arm at
:481. Chrome-only: `blinkOn` lives in `uiStore`, idle test asserts present
reference and past length unchanged; loop test asserts no interval created and
loop stays armed across a phase flip, stops when off. E2e in
`journey.crop-preview.spec.ts` polls edited→other→edited grid diffs and still
after off. Note: idle test spies `setInterval` only; "no timers" rests on the
code grep, which is clean for this path.

### IMP-053 — PASS
≤480px: `.tabBar` grid `repeat(7, 1fr)` (`editor.module.css:759-763`), `.tab span`
visually-hidden/clip-path (:770-777), `aria-label={label}` always
(`ToolTabBar.tsx:94`, same text as visible span on desktop). Desktop base
`.tabBar` stays flex (`editor.module.css:256-268`) and `journey.responsive`
asserts flex/one-row/no More at 1280. `--ie-tabbar-height` is defined exactly
once (`editor.module.css:71`, length pinned in `responsiveLayout.test.ts:345`),
derived from `--ie-tabbar-rows` (1 base :70, 2 at ≤480 :757). IMP-042 rewrite:
`journey.mobile.spec.ts:385-469` is the grid contract (display grid, tabs inside
box, mask `none`, roomy/xlarge case); no tabbar scroller assertions remain at
390 (remaining scroller helpers there target the sheet body). Minor: stale
phone-scroller comment at `ToolTabBar.tsx:70-75` now only describes >480px.

### IMP-030 — PASS
`describeDownloadFailure` (`ExportSheet.tsx:1161`) branches: RangeError /
allocation|OOM|too large → memory + smaller-size remedy; TypeError /
not-supported|encoder|encode → format-named + different-format remedy; else
engine words + fallback hint. Both carry "No file was written…". Unit tests
force RangeError and TypeError encodes: alert text, persisted `'error'` toast
(`reportFailure` → `pushToast(…,'error')`; uiStore only persists error tone),
zero downloads recorded, `present` JSON-identical. E2e
`journey.failed-export.spec.ts` asserts the same plus no download events,
`readDoc()` deep-equal, and the error still present after reload.

### IMP-061 — PASS
Impl-report probe: 119.2px at 390px (≤120); tokens carry 80px desktop /
119px ≤640 override (`tokens.css:24`, `base.css:249`), and
`html scroll-padding-top: var(--ie-header-height)` (`base.css:49`).
Shadow/hairline only via `.navScrolled` (`base.css:212`) driven by a passive
scroll listener (`Nav.tsx:37`, `scrollY > 0`); base border transparent.
Desktop one row asserted in `journey.responsive.spec.ts` (≤90px, CTA/Appearance
centres aligned). DOM order (brand, Theme, CTA, Appearance as trailing sibling)
matches visual row-major order on both layouts — Appearance is now last in tab
order instead of first-in-DOM/misplaced-visually. `--ie-panel-chrome` rebased
212→143px. (Divider: `responsiveLayout` tests pin tokens/declarations; the
119.2px figure is the impl probe, corroborated by the e2e's ≤120 + padding±2px
assertions, not independently re-measured here.)

### IMP-054 — PASS
Grabber exposes `role="separator"`, horizontal orientation, `tabIndex 0`,
name "Sheet size", `aria-valuemin/max/now`, human valuetext
(`BottomSheet.tsx:225-234`). Arrow/Home/End route through `stepDetent`
(:106), the same path the pointer drag's `onEnd` now calls (:127-128); unit
test spies `onDetent` incl. clamp-no-call at both ends. Inspector presentation
spreads `{}` (:~223) — no role/tabIndex/key handler, so unfocusable there (no
dedicated inspector-grabber unit assert; code path is unambiguous). E2e in
`journey.mobile-touch.spec.ts` focuses by role+name, ArrowUp→large, Home→peek.

### IMP-065 — PASS
Stage wrapper carries `role="img"`, `aria-label="Photo canvas"`,
`aria-describedby="canvas-pointer-hint"` (`EditorCanvas.tsx:247-253`) with
sr-only hint text containing "pointer"; label deliberately not on the swappable
`<canvas>`. Draw empty state: "sketch on the canvas with a pointer or touch"
(`LayerPanels.tsx`), pinned by the sweep-fixed `panels.test.tsx` substring.
Skip link targets `#editor-main` (the `<main tabIndex={-1}>`, `Editor.tsx:758`)
and now reads "Skip to the editor" (:746) — label matches target. `ALLOWED` in
`e2e/a11y.spec.ts` still empty (line 29). Limitation-stated branch recorded in
impl report, per criterion 2's either/or.

### IMP-021 — PASS
`journey.done.spec.ts` enumerates all 13 tool states (Crop…Export), presses
Done from each, asserts Export dialog visible + Export tab `aria-current`;
Crop iteration presses Done twice and stays on Export; Escape resets between
iterations. `editorOpenExport.ts` is unconditional `setActiveTool('export')` —
reading the test, restoring IMP-004's `!activeTool` guard fails the first
(Crop) iteration because the dialog never appears; impl report records that
mutation was run. Documented deviation: spec criterion 2's "`readDoc()`
reports export active" is asserted via `aria-current` + dialog, since active
tool is uiStore chrome and `Doc` carries no tool field.

## Sweep fixes (uncommitted)

### PASS — Hub.test scroll listener
Honest now: `Nav.tsx:37` really installs `window.addEventListener('scroll',
…, { passive: true })` (IMP-061). Test asserts no resize listener, ≥1 scroll
call, every scroll call passive. Green in batch B.

### PASS — Editor.tsx guard alias
Bare `const state = useDocStore.getState()` removed; guard callback inlines
`getState().present` / `.past.length` — semantics unchanged. This is exactly
what the invariant-6 ALIAS guard in `ToolSurface.test.tsx:416,436-450` forbids;
that suite passes on the current tree (batch A, run explicitly).

### PASS — scales.test nav contracts
Expectations match current CSS: `.nav-actions flex-wrap: nowrap`
(`base.css:227`), `--ie-panel-chrome: 143px` at ≤640px (`base.css:246`) > 108px
default, 119+24 rationale. Green in batch B. Minor: the case title/comment
above still say "both levels wrap" — stale prose, assertions correct.

### PASS — panels.test copy
Expectation updated to the shipped Draw copy ("sketch on the canvas with a
pointer or touch"), matching `LayerPanels.tsx`. Green in batch C.

### PASS — testRegistry IconButton removal + count 62→61
`IconButton.tsx` now has a sibling `IconButton.test.tsx`, so its registry entry
was correctly deleted. Count check: `grep -c "module:"` on `testRegistry.ts`
= 62, minus 1 type-definition line (`export type UntestedModule = { module:
string; …}`) = 61 entries = docs/FEATURES.md §6 "61 entries" (:874).
`testRegistry.test.ts` green (batch A), which also verifies no entry has gained
a sibling test.

## Verdict

All 9 batch items PASS their demonstrable criteria; all sweep fixes PASS.
No FAILs. Caveats are documented above (e2e read-not-run; 119.2px from impl
probe + e2e assertions; two stale comments).
