# Batch 6 verification — 2026-12-09 (independent, no source edits)

Branch `improve/auto-20261209`. Working tree clean except untracked `improver.md`
(`git status --porcelain` → `?? improver.md` only).

**Base note:** `225dca2` (sweep 5) actually sits *above* eight of the ten items
(IMP-045 `2e67da1` … IMP-021 `e834311` are ancestors); only IMP-120 `36c745a` and
IMP-138 `c3bb27a` follow it. Verified per-commit diffs, not `225dca2..HEAD`.

**Method:** spec (`.improve/FEATURES.md`) + impl report + diff inspection per item;
named unit suites re-run alone with
`PATH=$HOME/.nvm/versions/node/v24.22.3/bin` (all green, no timeouts — suites run
sequentially, one invocation cluster at a time). E2e cases verified in code;
`playwright --list` re-run for IMP-138. No e2e suite re-executed (heavy under load);
no source modified, no commit, no board post.

Re-runs: `BottomSheet.test.tsx`+`focusable.test.ts` 18 ✓ ·
`useRenderLoop.test.ts`+`.idle.test.tsx` 22 ✓ ·
`responsiveLayout.test.ts`+`ExportSheet.test.tsx` 116 ✓ ·
`Editor.test.tsx` 17 ✓ · `ToolTabBar.test.tsx` 13 ✓. `--list`: **774/52**.

## IMP-045 — PASS

`BottomSheet.tsx:86-88` effect deps exactly `[resetScrollKey]` (sole dep),
`scrollTop = 0`; `ToolSurface.tsx:141` passes `activeTool`. Unit
(`BottomSheet.test.tsx:310`): 300→0 on change, same-key 120 untouched.
E2e (`journey.panel-coherence.spec.ts:305-361`): loop over 1280×800 **and**
390×844, scrolls Crop (`scrollTop>0` asserted), Adjust, polls to 0, Contrast
chip `y > body y` (not sliced). Criterion 2 (same-tool reopen) holds via
`tool→null→tool` key change + sheet remount, as impl states.

## IMP-047 — PASS

`src/lib/focusable.ts:20-24`: `focusableWithin` filters `node.tabIndex !== -1`
(+ disabled) on the element itself — any tag, not just the `[tabindex]` arm.
`BottomSheet.tsx:3,181` enumerates through it. Difference documented both
sides: `focusable.ts:11-14` header and `HelpOverlay.tsx:82-87` (panel-itself
trap, digit keys held at −1 by design, no list to share). Unit pins across
tags/disabled; trap focuses normal button first.

## IMP-119 — PASS

`blinkPhaseAt(now, blinkOn)` (`useRenderLoop.ts:103-106`) pure:
`floor(now/BLINK_MS)%2===1`, boundary tests 0/499/500/999/1000/1500.
No `setInterval` in blink path (`useRenderLoop.ts`, `EditorCanvas.tsx`,
`uiStore.ts` grepped — only hit is the unrelated context-loss `setTimeout`
at `useRenderLoop.ts:345`); idle test spies `setInterval` = 0 calls.
Entry guard yields: `(!dirty && !blinkOn)` early-return (`:424`), declined
frames re-arm while blink on (`:442`). Chrome-only: `blink` only in
`uiStore.ts:175,236` + canvas button; `grep -i blink src/model/types.ts
defaults.ts` empty → no Doc field/history. E2e (`journey.crop-preview:229`)
asserts edited→original→back alternation and still frame after switch-off.

## IMP-053 — PASS

≤480px (`editor.module.css:747ff`): `.tabBar{display:grid;repeat(7,1fr)}`,
`.tab span` visually-hidden (1px/clip), name on `aria-label={label}`
(`ToolTabBar.tsx:94`). Desktop `.tabBar{display:flex}` (`:257`).
`--ie-tabbar-height` defined **once** (`:71`) from `--ie-tabbar-rows`
(1 at `:70`, 2 in the 480 block) — pinned by `responsiveLayout.test.ts:441ff`
(7-col grid, height-count==1). `journey.mobile.spec.ts:388ff` rewritten to
grid contract: `scrollWidth ≤ clientWidth+1`, computed `display:grid`,
`mask-image:none`, Export box within 390 — no leftover IMP-042 scroller
overflow/mask-pixel assertions at 390 (remaining `scrollWidth` reads are
≤ fit assertions). Desktop flex preserved in `journey.responsive.spec.ts`.

## IMP-030 — PASS

`describeDownloadFailure` (`ExportSheet.tsx:1161ff`) three branches:
RangeError/memory→smaller-size remedy; TypeError/encoder→format remedy
(PNG named); fallback→engine words + standing hint. `reportFailure`
(`:289`) posts `'error'` toast + in-sheet alert.
Persistence: `uiStore.ts:287-289` error→`appendLoggedError`→
`persistErrorLog`→localStorage **before** set.
Unit (`ExportSheet.test.tsx:423ff`): both branches — `downloads` length 0,
`present` JSON-identical. E2e (`journey.failed-export.spec.ts`): zero
download events, `readDoc()` deep-equal, entry found in localStorage after
reload.

## IMP-061 — PASS

`Nav.tsx:41ff` order: brand → `nav-actions` (ThemeToggle, CTA) →
`nav-appearance` sibling; ≤640 wrap puts Appearance row-two right-aligned
(`base.css:221ff`). `scroll-padding-top: var(--ie-header-height)` single
(`base.css:49`); token single base 80px (`tokens.css:24`) + 119px override
≤640 (`base.css:249`). Shadow only scrolled: base `border-bottom:transparent`,
`.navScrolled` border+shadow (`base.css:212`), class from `scrollY>0` passive
listener (`Nav.tsx:35`). `--ie-panel-chrome:143px` ≤640 (`base.css:246`).
Desktop `.nav-inner` flex one row. E2e `journey.responsive.spec.ts:925ff`
(≤120px, padding±2px, shadow absent-at-top/present-after-scroll) present.

## IMP-054 — PASS

Grabber: `role=separator`, `aria-orientation=horizontal`, `tabIndex=0`,
`aria-label="Sheet size"`, `aria-valuemin/max/now` (detent index) +
`aria-valuetext` (`BottomSheet.tsx:222-234`). One path: `stepDetent`
(`:106`) called by drag `onEnd` (`:127-128`) **and** `onGrabberKeyDown`
ArrowUp/Down/Home/End (`:133-148`); unit spy + clamp-no-call.
Inspector: spread `{}` when `isInspector` — no role/tabIndex (`:222`).
Readings honest: crit-3 — third detent `large` pre-exists
(`sheetHeights.ts:29` peek/medium/large), none added, recorded;
crit-5 — spec texts conflict (Down vs Up); impl follows verification-method
ArrowUp-raises, e2e `journey.mobile-touch.spec.ts:593ff` presses ArrowUp/Home.
Unit re-run green incl. updated trap cycle.

## IMP-065 — PASS

Stage (`EditorCanvas.tsx:246-253`): `role="img"`, `aria-label="Photo canvas"`,
`aria-describedby="canvas-pointer-hint"`, hint
_"Placing a stroke requires a pointer or touch."_ (srOnly inside stage; label
off the backend-swapped `<canvas>`). Skip link (`Editor.tsx:745-746`)
`href="#editor-main"` text **"Skip to the editor"** → `<main id=editor-main
tabIndex={-1}>` (`:758`) — text and target agree. Draw empty state:
_"create one, then sketch on the canvas with a pointer or touch."_
(`LayerPanels.tsx:1126`). Limitation-stated branch recorded per criterion 2.
Unit `Editor.test.tsx` 17 ✓.

## IMP-021 — PASS (row-id note)

`journey.done.spec.ts:68-105`: `TOOLS` = 13 states (Crop…Passport, Export);
each: open → Done → Export dialog visible + Export tab `aria-current=true`;
Crop iteration presses Done **twice**, still Export (idempotent).
Title `'Done opens export from every tool state, and twice is idempotent'`
present verbatim in e2e (`:84`) **and** `docs/FEATURES.md` D8-F37 (`:560`).
Verifier brief said "D8-F05" — that row is IMP-138's (see below); the item's
own criterion 4 (greppable + quoted in docs) is satisfied in D8-F37.
E2e-only by spec; no unit suite named.

## IMP-138 — PASS

`grep page.mouse/.click` on `journey.keyboard-journey.spec.ts`: no calls
(only the word "mouse" in a header comment, `:13`); keyboard/Tab only,
role/slider targeting, no `styles.*`. WebKit gate:
`test.skip(annotatedSkip(!FULL_TAB_NAVIGATION.test(browserName),…))`
(`:59-65`) — named annotation, not silent skip. Assertions: `readDoc()`
source non-null, exposure 0.1→0→0.1 polls through undo/redo, download bytes
via `readImageHeader` matched to `output.format` (`:113-114`).
Title quoted verbatim in D8-F05 (`docs/FEATURES.md:528`).
Counts: `npx playwright test --list` → **Total: 774 tests in 52 files**;
README/AGENTS/docs all claim 774/52 — **no drift**.

## Outcome

10/10 PASS. No FAIL. Two documentation notes for the coordinator (not defects
in the items): (1) sweep-5 base `225dca2` post-dates eight batch-6 commits —
range descriptions should name per-commit ids; (2) brief's "IMP-021 in
D8-F05" mislabels — actual quote is D8-F37 (D8-F05 carries IMP-138).
