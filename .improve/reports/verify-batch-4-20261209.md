# Batch 4 verification — 2026-12-09 (independent, branch improve/auto-20261209)

Base 792e245; HEAD 7ef23fe. Working tree uncommitted: EditorImport.test.tsx
HEIC assertion + docs count refresh (3396/179, 727/49). No source edited by verifier.

Commands run (PATH node v24.22.3): `npm test` (full: 179 files / 3396 tests passed,
90.7s), `find src e2e scripts -name '*.test.ts*' -o -name '*.test.mjs'` = 179,
`npx playwright test --list` tail = "Total: 727 tests in 49 files",
targeted vitest (recipeFile/historyLabels/history/accept/proof/testRegistry/
EditorImport: 7 files, 90 passed; PassportPanel: 41 passed),
IMP-056 chromium spot-run: 1 passed (3.2s).

## IMP-074 — FAIL (minor, one missed cell)
Actual NOW: `npm test` 3396/179 and find=179, both confirmed by verifier run.
All refreshed locations read 3396/179 (AGENTS gate :38, counting :118; README
:196/:243; FEATURES :951; chain :1062 ends 3396 in 179, dated 2026-12-09).
Dated exemptions confirmed: FEATURES :1062 is a dated transition chain;
:1074 sits under the "2026-10-03" heading.
FAIL: AGENTS.md:52 (Testing table, a current-state location named in the spec)
still reads "jsdom, 176 files" — the uncommitted refresh missed it.

## IMP-075 — PASS
`playwright --list` = 727 tests in 49 files. Every current-state location
(AGENTS gate, README x2, FEATURES §5/§6/§7.4/distribution) reads 727/49.
2974/623-era numbers remain only in dated §8 chains (2026-12-09 chain at
FEATURES:1062; 2026-10-03 entry at :1074) — exempt.

## IMP-076 — PASS
coverage/coverage-summary.json aggregated over src/pages/** (Editor.tsx,
Hub.tsx, editorOpenExport.ts): lines 73.6, branches 62.4, functions 70.3,
statements 72.9 vs vite.config.ts thresholds 60/48/47/57 — green, and
matches AGENTS gate row verbatim (dated 2026-12-09). RED paragraph deleted
(commit 9683b3a; current AGENTS goes table -> Testing). Remaining "37.4"
refs are dated/October contexts (FEATURES D9-F02 parenthetical, FEATURES:1100
in 2026-10-03 entry, README:398 "in October"). Note: summary file mtime
2026-12-09 18:11 matches the IMP-076 measurement pass it is dated from.

## IMP-078 — PASS
du -sb: luts 311270 + look-thumbs 218005 + fonts 290135; icons wc -c
(5073+5491+21656) = 32220; total 851630 — README:111 states exactly this.
.prettierignore non-comment lines = 10 entries; README:219-220 lists the
same 10 in the same order. `wc -l src/model/migrate.ts` = 877;
REPO_PROFILE current mentions (332, 374) say 877 (line 410 "829" is the
drift register dated "measured 2026-10-04").

## IMP-114 — PASS
recipeFile.ts: serializeRecipeFile deletes `layers` after serializeRecipe
(source already excluded; test asserts layers/source/output/passport absent
and receiver keeps its source). Appearance absence asserted on bytes
(recipeFile.test.ts:40-43, all six keys). Drop wiring: ImportScreen.tsx:165
branches .json to onRecipeDrop before photo handling; Editor.tsx:299-313
loadBitmap consumes pendingRecipeRef via applyRecipe+applyComputedDocument.
e2e journey.recipe-file.spec.ts locates dropzone by role
(getByRole button /Drop an image here/) and asserts via readDoc().
recipeFile.test.ts passed in targeted run.

## IMP-113 — PASS
history.ts jumpTo: pushes pre-jump present through capped pushPast, target
becomes present, future cleared; no-op current/out-of-range. Tests
(history.test.ts:436+) assert jump-to-oldest then one undo() returns to
pre-jump present. describeEdit checks crop||orientation before perspective
(historyLabels.ts, comment explains quarter-turn remapping); the rotate
case is covered by journey.history-panel.spec.ts ("Crop" row) though no
unit test isolates orientation+perspective together. HistoryPanel rows are
labelled buttons, current marked via aria-current + "(current)" aria-label.
Registry has HistoryPanel.tsx entry; registry length 62 (counted
`module: '` occurrences) = docs/FEATURES.md §6 "62 entries" (:874).

## IMP-056 — PASS (conclusion b)
New case in journey.responsive.spec.ts (390x844): counts main a[href*=/editor]
(9 = 8 cards + hero link), asserts visibility + non-zero boxes at scrollY=0,
waits opacity>0.99 (IMP-043 contract), fullPage screenshot, re-measures after
scroll. Supports (b) capture artefact; no source change. Deviation noted:
screenshot via testInfo.attach, not .improve/artifacts/IMP-056/ path
(.improve/artifacts/ absent in tree, incl. named baselines). Verifier
spot-run: chromium -g IMP-056, 1 passed.

## IMP-117 — PASS
acceptedFormatsLabel() is the single source derived from ACCEPTED_IMAGE_TYPES
(accept.ts); ImportScreen hint and both refusal branches render from it —
no second hard-coded format list (only the HEIC-remedy sentence naming JPEG).
Divergence test exists (accept.test.ts:44+, own expectedByType table, throws
on unlabelled accepted type; ACCEPT_ATTR set equality). HEIC still refused:
describeUnsupported non-null for .heic, asserted in unit + EditorImport
drop-zone test. accept.test.ts passed.

## IMP-116 — PASS
proof.ts reads PNG IHDR/JPEG SOF/WebP canvas/AVIF ispe + readOutputDpi from
bytes; proof.test.ts hand-builds headers (PNG 800x600+300dpi pHYs, JPEG
4032x3024, WebP VP8X, AVIF 1920x1080 with "read-only" density note) —
disagreeing-header guard. Strip wired only in buildBlob (ExportSheet.tsx:311
setLastProof from encoded.blob bytes; estimate path never sets it — grep
confirmed single setter). AVIF note worded, never 0/blank. proof.test.ts passed.

## IMP-137 — PASS
PassportPanel.tsx applySpec diffs before/after document (crop/orientation,
output via effectiveOutputSize+gcd aspect, background) and toasts only
changed parts — not a fixed sentence. specBackgroundColor imported (:49)
and used (:603). One history entry: single applyPassportSpec update
(actions.ts:430); tests assert past+1 on change, none on re-choosing same
spec, and no toast (zero new toasts). PassportPanel.test.tsx: 41 passed.

## Registry / uncommitted changes — PASS with IMP-074 caveat
testRegistry.test.ts passed in targeted run (90 tests across 7 files).
Registry = 62 entries incl. HistoryPanel + ExportProof, matching FEATURES §6.
Uncommitted EditorImport.test.tsx fix ("HEIC/HEIF isn't supported" ->
"can't decode HEIC/HEIF") matches IMP-117 wording and passes in full suite.
Uncommitted docs refresh updates counts to 3396/179 + 727/49 everywhere
except AGENTS.md:52 (see IMP-074).
