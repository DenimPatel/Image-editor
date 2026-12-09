# Batch 3 independent verification — 2026-12-09

Verifier scope: commits since sweep 2 (base `a7701e2`): `a0d69bc` (IMP-105),
`c064b5c` (IMP-093), `8d9ec1b` (IMP-095), `57dbabe` (IMP-102), `127aea0`
(IMP-097), `085cd8d` (IMP-104), `bc94705` (IMP-089), `518dc31` (IMP-090),
`d59431c` (IMP-098), `792e245` (IMP-087), on `improve/auto-20261209`.
Specs read in `.improve/FEATURES.md`; each `.improve/reports/impl-IMP-*.md`
read; each diff inspected with `git show`. No source files edited and no
commit made; the two instructed probes (IMP-105, IMP-093/104) were run with
backup/restore and the tree was left clean (`git status --porcelain` shows
only the pre-existing untracked `improver.md`). Shell prefix used throughout:
`export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`.
Machine load was 11–15 during verification; suites were run sequentially.

Unit counts below are this verifier's own re-runs at HEAD (`792e245`).

## IMP-105 — PASS

- Completeness equations are real. `migrate.ts` exports
  `SCHEMA_ONE_FIELDS` (6 fields) and `CARRIED_BY_VERSION` (10 fields,
  `curves: 3` evidence-backed; the other nine recorded at the current
  schema with that stated in the map comment — the impl report discloses
  this honestly). `migrate.test.ts` asserts: `createDoc()` keys are exactly
  the disjoint union; every field materialises from both LEGACY_V1 and
  LEGACY_V2 fixtures; all carried versions lie in 2..`DOC_SCHEMA` with max
  exactly `DOC_SCHEMA`; every carried entry names a default-produced field.
- Probe A (stray `probeField: 3` added to `CARRIED_BY_VERSION`): 2 tests
  fail (coverage equation + "names a real field"). Restored.
- Probe B (`DOC_SCHEMA` 3→4 in `types.ts`, no map change): 2 tests fail,
  including the max-version equation (`expected 3 to be 4`) at
  `migrate.test.ts:963`. Restored via `git restore`; re-run green.
- Re-run: `src/model/migrate.test.ts` — 75 passed (also 75 after restore).

## IMP-093 — PASS

- `grep -c comlink` returns 0 in each of `package.json`, `package-lock.json`,
  `src/lib/licenses.ts`, `public/licenses.html` and `vite.config.ts`
  (the word is gone everywhere, including the lockfile and the worker
  comment in `vite.config.ts`).
- The importer gate exists at the table's actual sibling
  `src/components/ui/licenses.test.ts` (the spec's `src/lib/licenses.test.ts`
  path does not exist; deviation disclosed in the impl report): every
  runtime dependency must have an importer in `src/` (regex over the whole
  tree) or an entry in `NO_IMPORTER`; allowlist entries must be current,
  reasoned and still importer-free. The sole entry is `onnxruntime-web`
  ("Pins the wasm the CDN-loaded @imgly/background-removal chunks resolve…"),
  matching the `why` now in `licenses.ts:336-341`.
- Probe (optional, run): adding `probe-dead-dep: 1.0.0` to `package.json`
  fails 5 tests including "probe-dead-dep is imported nowhere in src/".
  Restored with `git restore package.json`.
- Re-run: `src/components/ui/licenses.test.ts` — 32 passed.

## IMP-095 — PASS

- Mount does not read the clipboard: `Editor.tsx:148` seeds
  `canPaste` from `useState(() => hasMirroredRecipe())`; the mount effect
  contains no clipboard call (`hasClipboardRecipe` no longer exists anywhere
  in `src/`). `hasMirroredRecipe` (`recipes.ts:139-142`) reads only the
  localStorage mirror, filtered by `looksLikeRecipe`.
- Paste click reads once: `handlePasteEdits` (`Editor.tsx:607-608`) is the
  only caller of `readClipboardRecipe`, which is the only `readText` site.
- Topbar descriptions: `EditorTopBar.tsx:127` emits
  "A recipe is available to paste" / "Nothing to paste" via `aria-describedby`;
  both states are asserted in `EditorTopBar.test.tsx:87-100`, and
  `Editor.test.tsx:183-226` (D2-F14) asserts zero `readText` through mount
  and photo load, exactly one after the Paste click, with the clipboard's
  recipe (exposure 2) landing rather than the mirror's (1).
- Re-run: `src/pages/Editor.test.tsx` + `EditorTopBar.test.tsx` — 40 passed.

## IMP-102 — PASS (with a reporting correction)

- `annotatedSkip` (defined `e2e/fixtures.ts:451`, pushes a `skip-reason`
  annotation naming capability + observed value) is used at **all 21**
  `test.skip` sites in the specs, across 14 files — verified by enumerating
  every `test.skip(` in `e2e/` and confirming an `annotatedSkip` in each
  site's arguments; no capability skip remains unannotated and no skip was
  removed. Correction to the impl report: it claims "35 call sites";
  the actual count is 21 spec call sites (14 files is correct). The
  mechanism is nevertheless complete at every capability site.
- Retry visibility: `playwright.config.ts:29` keeps `retries: CI ? 1 : 0`,
  `trace: 'on-first-retry'` at `:38`, and the auto fixture `retryNote`
  (`fixtures.ts:162-176`) pushes a `retry` annotation when
  `testInfo.retry > 0` — the disclosed approximation of the spec's
  "in the title" (titles are fixed at declaration time).
- FULL_TAB inventory: `journey.a11y-keys.spec.ts:49-66` names all five
  gated cases (shell skip-link tail; a11y-keys skip-link and inspector
  escape tails; appearance Tab test; phone-extremes skip-link fit) and
  states only the WebKit leg is dark. `grep FULL_TAB_NAVIGATION e2e/`
  returns exactly the five gated sites plus the four declarations.
- `npx playwright test --list`: 713 tests in 47 files — unchanged.

## IMP-097 — PASS

- All six doubles are in `coverage.exclude` (`vite.config.ts:147-152`)
  and absent from the fresh summary: `grep -c` for `fakegl`, `glsl-eval`,
  `gl-replay`, `fake2d`, `fakeCanvas`, `fakeIndexedDb` in
  `coverage/coverage-summary.json` is 0 each (summary regenerated by this
  verifier's run below, not the stale 03:01 one).
- Router: threshold is now
  `'src/router.tsx': { lines: 100, branches: 100, functions: 100, statements: 100 }`
  (`vite.config.ts:228`) with a corrected provenance comment (two lazy
  routes, catch-all reuses the Hub thunk); the fresh summary measures
  router 100/100/100/100 across all four metrics.
- Thresholds vs base `a7701e2` (parsed both `vite.config.ts` versions and
  compared metric-by-metric): **no threshold lowered**. Raised only:
  `src/gl/**` 91/72/89/87 → 93/80/93/91, `src/render/**` branches 78→79 /
  functions 86→91, `src/lib/**` functions 93→95, `src/router.tsx`
  functions 33→100 / statements 77→100. All other areas identical.
- Criterion 2 re-proven at HEAD: `npm run test:coverage -- --maxWorkers=3`
  run alone under load (the same reduced-parallel form the impl used for
  its final proof) exits 0 — 176 files, **3362 tests passed**, coverage
  summary generated. No timeouts were hit in this run, so no
  alone-re-run was needed.
- Re-run: `src/router.test.tsx` — 10 passed.

## IMP-104 — FAIL

- What works: the guard test exists (`ToolSurface.test.tsx`, comment-stripped
  source scan of `src/components/` + `src/pages/`, empty typed allowlist)
  and fires for the methods it lists — probe (injected
  `useDocStore.getState().update(...)` into `Slider.tsx`) fails the guard
  naming `src/components/controls/Slider.tsx:23`; restored to 23 passed.
  EditorCanvas's draw/move sites now route through `actions.ts`
  (`beginInteraction`/`startDrawStroke`/`extendDrawStroke`).
- Why it fails: the tree still contains a direct mutating store call
  outside `actions.ts` — `src/pages/Editor.tsx:551`,
  `useDocStore.getState().reset()` in `handleReset`. `reset` is a mutating
  `DocStore` method (`docStore.ts:36,166-190`: pushes an undo step, bumps
  revision) and there is no `reset` action in `actions.ts`. The guard's
  `MUTATING` regex (`ToolSurface.test.tsx:410-411`) enumerates
  `update|load|loadUnknown|beginInteraction|endInteraction|undo|redo` and
  omits `reset`, so the scan passes over a live violation. A grep for
  `useDocStore.getState()` in components/pages therefore returns reads,
  one comment (`RouteError.tsx:55`) — and this one mutating call.
  Spec AC2/AC3 require the invariant to be mechanical with an empty
  allowlist; one uncovered mutator defeats that claim as written
  (impl report's "all now route through actions.ts" is not accurate for
  `reset`).
- Re-run: `src/components/editor/ToolSurface.test.tsx` — 23 passed
  (green because the guard cannot see `reset`, not because the tree is clean).

## IMP-089 — PASS

- `ci.yml` "The asset guard is real": captures the build to
  `/tmp/asset-guard-build.log`, requires `build_status != 0` **and**
  `grep -q 'kodak-portra'` on the log; a build failing without the sentinel
  exits 1 with an `::error::` naming `scripts/fetch-models.mjs` as the
  likely cause plus the log tail; a succeeding build also exits 1.
  The only green outcome is the guard firing on the removed asset. Logic
  read directly from the YAML and credible (the sentinel is the guard's
  own `look "kodak-portra" … does not exist` message).
- `deploy.yml:50` runs `npm run test:coverage` (not plain `npm test`)
  before the upload; the job is renamed
  "build (published artefact — format, lint, typecheck, coverage, assets, build; no e2e)"
  and the workflow text states plainly that e2e journeys are not part of
  this job. Both workflows parse as YAML (jobs: ci `[build, e2e, perf,
  matting]`, deploy `[build, deploy]`).

## IMP-090 — PASS

- `assumesChanged` in production appears only at the two draw actions:
  `actions.ts:382` (`startDrawStroke`) and `actions.ts:415`
  (`extendDrawStroke`), each pre-checking existence (layer/stroke present)
  before passing the hint, with the mechanism recorded in comments at both
  sites and in `history.ts`/`docStore.ts`. The only other use is in
  `docStore.test.ts:441` (the anti-regression case itself).
- Walk-counter tests exist and pass: 500 `extendDrawStroke` appends inside
  one interaction → 0 equality walks, 501 points, one history entry;
  a bundled exposure change alongside an append is observed; a plain
  non-drag update walks exactly once; extending a missing stroke neither
  walks nor revises (`docStore.test.ts:398-469`).
- `structurallyEqual` tests unchanged: `git diff a7701e2 HEAD` on
  `docStore.test.ts` is additions-only (the new IMP-090 describe block);
  the `structurallyEqual` describe at `:14` is untouched, and the default
  walk remains for every non-draw caller.
- Re-run: `src/store/docStore.test.ts` — 34 passed.

## IMP-098 — PASS

- `sameRows` guard: `segmentRows.ts:118-122` compares row layouts by
  content; `SegmentedControl.tsx:111` uses
  `setRows((current) => sameRows(current, next) ? current : next)`.
  The test (`SegmentedControl.test.tsx:140`) drives ResizeObserver fires
  with an unchanged layout and asserts zero Profiler commits; a direct
  `sameRows` content test at `:222` covers equal/unequal/null cases.
- `cachedRect` invalidation: `src/lib/layoutRect.ts` caches per element
  and invalidates wholesale on window `resize` and captured `scroll`.
  `layoutRect.test.ts` asserts 100 reads = 1 `getBoundingClientRect`
  call, and that both a resize and a scroll force a re-read returning the
  new box. (The spec's component-level pointermove/resize tests are
  substituted by these `layoutRect` unit tests, as disclosed in the impl
  report.)
- No per-pointermove rect read remains at the three sites: `EditorCanvas`
  (`pointFromEvent` → `cachedRect(canvas)`), `transformHandles`
  (`pointerInCanvas` → `cachedRect(element)`, with the old "never cache"
  comment replaced by the invalidation rationale), and `CurvesEditor`
  (`positionFromEvent` → `cachedRect(svgRef.current)`). The only direct
  `getBoundingClientRect` left in this path is inside `cachedRect` itself.
- Re-run: `src/lib/layoutRect.test.ts` +
  `SegmentedControl.test.tsx` — 13 passed (2 files).

## IMP-087 — PASS

- `.github/workflows/ci.yml` `matting` job: chromium-only,
  `continue-on-error: true`, name "e2e matting (advisory — downloads the
  model, never gates)", step env `E2E_MATTING: '1'`, report/trace upload
  under `if: always()`. It is the **only** `'1'` in the workflow.
- The required `e2e` leg still sets `E2E_MATTING: '0'` (`ci.yml:214`);
  no existing job changed. Both workflows parse as YAML; ci jobs are
  `[build, e2e, perf, matting]`.
- `E2E_MATTING=1 npx playwright test e2e/journey.background.spec.ts
  --project=chromium --list` shows 6 tests including
  "downloads the model and produces a matte with alpha" as runnable.

## Summary

9 PASS, 1 FAIL. IMP-104 fails on a single surviving violation the guard
cannot see: `Editor.tsx:551` calls `useDocStore.getState().reset()`
directly and the guard's mutator regex omits `reset` — wrapping `reset`
in `actions.ts` and adding it to the regex closes it. IMP-102 passes with
one correction (21 annotated sites, not the reported 35; all capability
sites are covered). IMP-102 and IMP-098 both carry disclosed test-form
substitutions (annotation vs title; layoutRect unit tests vs component
pointermove tests) that satisfy their acceptance intent.
