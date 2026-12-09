# Independent verification — improver batch 1 (2026-12-09)

- Branch: `improve/auto-20261209`; base `66ed2f4`.
- Commits verified: `92e5d77` (IMP-073), `11db5e9` (IMP-079), `36fc52a` (IMP-080),
  `499f453` (IMP-082), `63ec31a` (IMP-084), `9ac89b0` (IMP-085), `28009f3` (IMP-086),
  `4ebafa3` (IMP-081), `3240773` (IMP-083), `e2b9668` + `359f3fd` (IMP-091).
- Method: read each spec (`.improve/FEATURES.md`) and impl report
  (`.improve/reports/impl-IMP-0xx.md`), read every diff (`git show <sha>`), re-ran each
  named test command, re-ran both IMP-083 probes, spot-ran the IMP-081 and IMP-086 e2e
  cases in Chromium, ran `typecheck` + `lint` + `assets:check` at HEAD. No source files
  edited; probe files created and deleted, tree confirmed clean afterwards.
- Env: `export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"` on all commands.

## Summary

| Item | Commit | Verdict | Re-run result |
|---|---|---|---|
| IMP-073 | 92e5d77 | PASS | selectBackend+diagnostics: 55 passed |
| IMP-079 | 11db5e9 | PASS | abort: 6 passed |
| IMP-080 | 36fc52a | PASS | crc32+dpi: 13 passed |
| IMP-081 | 4ebafa3 | PASS | idle suites: 19 passed; e2e compare chromium: 1 passed |
| IMP-082 | 499f453 | PASS | licenses: 30 passed |
| IMP-083 | 3240773 | PASS | registry: 6 passed; both probes fail as claimed, then green |
| IMP-084 | 63ec31a | PASS (interpretation recorded) | PassportPanel+renderer.pipeline: 62 passed |
| IMP-085 | 9ac89b0 | PASS | spaRedirect+appearance: 101 passed; assets:check exit 0 |
| IMP-086 | 28009f3 | PASS | unit: 69 passed; e2e blend-fade chromium: 1 passed |
| IMP-091 | e2b9668+359f3fd | PASS | session/forget/dataLoss/router/EditorSession/flags: 115 passed |

No FAILs. Every unit count claimed in the impl reports reproduced exactly. Deviations
from spec text are recorded in the impl reports except three minor test-path renames
noted under IMP-084/IMP-091/IMP-081 below. Two e2e claims were spot-checked, not
re-run in full (see IMP-081/IMP-086 notes).

## IMP-073 — WebGL2 construction diagnostic — PASS

- Diff: bare `catch {}` in `createBackend` replaced by `catch (error)` recording
  `warn`/`render.backend` with error attached; comment states why Canvas2D fall-through
  remains correct (`src/render/selectBackend.ts`). New `createBackend` describe asserts
  fallback kind `canvas2d`, exactly one diagnostic, level `warn`, exact message, and
  `error.message === 'WebGL2 unavailable'`; canvas2d-forced path records nothing.
- Deviation honest: spec assumed tag `render.backend` existed; it did not (closed
  `DIAGNOSTIC_TAGS` union had only `render.fallback`). Tag added additively. Spec
  criterion 3's "e.g. a SecurityError" is unattainable because `getWebgl2`
  (`src/gl/context.ts:44`, swallows getContext throws) returns null and `GlRenderer`
  throws generic `Error('WebGL2 unavailable')`; verified in source. Test exercises the
  null path (fake 2D), which lands in the same catch — behaviourally equivalent.
- Adversarial: literal criterion 4 grep is weak (multiline base catch never matched
  `'catch { }'` either); the behavioural test is the load-bearing pin. Re-run:
  `npx vitest run src/render/selectBackend.test.ts src/lib/diagnostics.test.ts` →
  2 files, 55 passed. `grep -c 'catch { }' src/render/selectBackend.ts` → 0.

## IMP-079 — raceAbort unit test — PASS

- Diff adds only `src/lib/metadata/abort.test.ts` (6 tests). All six spec cases present:
  abort-before (isAbortError + DOMException AbortError), abort-during via deferred +
  `/Export cancelled/` + late resolution cannot resurrect, resolve-wins (42 survives
  post-settle abort), reject propagates by identity (`toBe` sentinel), no-signal both
  ways, listener removal. Zero `expect(true)`, zero snapshots (grep clean).
- Listener case counts via public-API spies (0 → 1 → 0 on resolve and reject settles).
  Deviation honest and recorded: `node:events getEventListeners` typings do not resolve
  under `tsconfig.app.json`; spy counting measures the same quantity. Minor gap: the
  abort-settle path's listener removal rests on `{once:true}` internals, which spy
  counting cannot observe; resolve/reject explicit-removal is what is pinned. Code
  reading confirms exactly two `removeEventListener` lines exist (resolve + reject),
  consistent with the claimed mutation (delete both → exactly this test fails).
- Re-run: `npx vitest run src/lib/metadata/abort.test.ts` → 6 passed.

## IMP-080 — real crc32 test, duplicate deleted — PASS

- New `crc32.test.ts` (5 tests) imports production `crc32`; `dpi.test.ts` local table +
  local `crc32` deleted (19 lines), now `import { crc32 } from './crc32'`. dpi test
  count unchanged at 8 (`grep -c "  it("` = 8; suite total 13 = 5 + 8).
  `grep 0xedb88320 dpi.test.ts` → no match. `git diff 66ed2f4 HEAD -- crc32.ts` empty
  (mutation fully restored, polynomial intact).
- Vectors independently recomputed with Python `binascii.crc32` during verification:
  `"123456789"` → `0xcbf43926`, empty → 0, `[0]` → `0xd202ef8d`, `[0,0,0,0]` →
  `0x2144df1c`, UTF-8 `héllo` (bytes `[104,195,169,108,108,111]`) → `0x9e3b8236`,
  `日本語` → `0xa80b52e5`, pangram → `0x414fa339`. All match the shipped test.
- Re-run: `npx vitest run src/lib/metadata/crc32.test.ts src/lib/metadata/dpi.test.ts`
  → 13 passed.

## IMP-081 — render-loop idle work — PASS

- Code audit of `src/hooks/useRenderLoop.ts`: `createDoc()` appears once at module scope
  (`UNEDITED_TEMPLATE`, line 180); frame path uses `compareDoc(doc)` shallow spread with
  live `source`/`output`. Loop zeroes `raf` on entry and returns without re-arming when
  clean/disposed; re-requests after paint only `if (dirty)`. Producer enumeration in the
  impl report verified site-by-site: `schedule()` and `invalidate()` both dirty +
  `requestFrame()`; ResizeObserver now calls `schedule()`; context-loss timer and
  frame-throw fallback go through `swapBackend`→`invalidate()` (which requests) plus a
  redundant bare `dirty = true` covered by the post-frame check; initial mount
  `dirty=true` + one direct rAF. Decline path (`shouldRenderFrame` false) clears dirty
  without re-arming — safe, any future change arrives via a requesting producer.
- `useRenderLoop.idle.test.tsx` is behavioural (counting rAF queue: 1 request for first
  paint, 0 while idle, burst of 3 updates coalesces to 1) plus `compareDoc` identity /
  sharing pins. Criterion 3's "dirty frames + one" is exceeded (coalescing asserted).
- Re-runs: `npx vitest run src/hooks/useRenderLoop.idle.test.tsx
  src/hooks/useRenderLoop.test.ts` → 19 passed. `npx playwright test
  e2e/journey.compare.spec.ts --project=chromium` → 1 passed (4.8s). The e2e uses
  fixtures `test`/`readDoc`, painted-luma grids both directions, store still holds the
  edit while held. Minor note: screenshots are `testInfo.attach`ed to the report rather
  than written to `.improve/screens/` — both halves are captured. Impl's broader
  "compare+crop-preview 5/5" was not re-run in full; only compare (1/1) was.

## IMP-082 — exact-pin licence test — PASS

- Deviation honest and verified: spec path `src/lib/licenses.test.ts` does not exist
  (`ls` confirms); sibling is `src/components/ui/licenses.test.ts`. Spec criterion 2 as
  written ("every other entry caret") is false: `onnxruntime-web: 1.21.0` is also exact
  (`package.json:45`). Shipped test instead pins the exact-pin set to exactly
  `{@imgly/background-removal, onnxruntime-web}` (set equality on dependencies) and
  asserts every other dependency/devDependency matches `/^\^.+` — stricter than spec
  intent, fails on careting either pin or adding a third. First case title states the
  CDN-chunks-must-match-wasm reason verbatim. New block imports nothing from
  `AGPL_DECISION` (diff adds no import); `NOTICE`/`AGPL_DECISION`/panel untouched.
- Re-run: `npx vitest run src/components/ui/licenses.test.ts` → 30 passed.

## IMP-083 — untested-module registry — PASS

- `src/testing/testRegistry.ts` holds exactly 70 entries (counted directly from file;
  the 71st `module:` match is the type declaration). Sorted, reasons non-empty, nine
  `src/gl` modules present — all asserted by the test and confirmed by direct count.
  `docs/FEATURES.md` §6 states "70 entries at 2026-12-09" + reading command
  (line 874). Spec's stale count of 47 is corrected honestly in the report.
- Test walks `src/` both directions with failure messages printing registry vs actual
  lengths; excludes `*.test.*`, `*.d.ts`, `main.tsx`, `vite-env.d.ts`.
- Probes re-run by verifier:
  - Probe 1: created `src/lib/__probe.ts` → registry test failed exactly the coverage
    case naming `src/lib/__probe.ts` (1 failed, 5 passed); file deleted.
  - Probe 2: created `src/gl/quad.test.ts` → accuracy case failed ("registry length:
    70; actual untested modules: 69") (1 failed, 5 passed); file deleted.
  - After cleanup: registry 6 passed; `git status --porcelain` shows only
    `?? improver.md`.
- Re-run: `npx vitest run src/testing/testRegistry.test.ts` → 6 passed.

## IMP-084 — passport + LUT diagnostics — PASS (interpretation recorded)

- Premise correction verified against base: at `66ed2f4` both `useRenderLoop` LUT
  catches only toasted (no `recordDiagnostic`), and `renderer.ts:281` was
  `.catch(() => {})`. Shipped fix records `render.lut` warn with error at all three
  catches (renderer + both loop consumers), toasts unchanged, nothing rethrown at the
  renderer site. Tags `render.lut` + `passport.frame` added to the closed union
  (deviation recorded, same pattern as IMP-073). `grep "catch(() => {})"
  src/gl/renderer.ts` → no match.
- Passport no-source branch records `passport.frame` warn and pushes an `error` toast
  ("No photo is loaded, so the head cannot be auto-framed") instead of silent return.
  Interpretation flag: spec criterion 1 says the button reaches "a terminal state that
  is not idle"; shipped busy still returns to `idle` via `finally` (test asserts the
  button is re-enabled, not stuck). This verifier accepts the recorded interpretation —
  the spec's either/or includes a visible message, an `error` toast is persisted to the
  error log (`uiStore.ts` appends + persists error tone), and stranding busy would be
  worse — but a strict reader should note the literal busy-state wording is not met.
  No test asserts toast text (criterion 4): passport test pins diagnostic + level +
  button usable; renderer test pins exactly one `render.lut` warn (waitFor length 1 —
  a double-record would time out) with error defined.
- Minor unrecorded deviations: spec named `src/components/editor/PassportPanel.test.tsx`
  (does not exist; actual `src/components/tools/`) and
  `src/gl/renderer.passes.test.ts` (exists, but the case was added to the existing
  D3-F05 LUT describe in `renderer.pipeline.test.ts`, arguably the better home — the
  impl report names the pipeline file without flagging the rename).
- Re-run: `npx vitest run src/components/tools/PassportPanel.test.tsx
  src/gl/renderer.pipeline.test.ts` → 62 passed.

## IMP-085 — SPA redirect validation — PASS

- `public/404.html` now stores `l.pathname + l.search + l.hash`; `index.html` reader
  has named `acceptableRedirect(value)` with why-comment, accepting in-base paths
  (including `/Image-editor` itself) and legacy absolute same-origin URLs under the
  base (`vite.config.ts:59` base `/Image-editor/` verified), discarding everything else.
  Predicate read adversarially: `/Image-editor-evil` rejected, protocol-relative
  `//evil/...` rejected, cross-origin URL with matching path rejected on origin check.
- Neither shim is generated (report claim consistent with appearance guard still
  passing). New `spaRedirect.test.ts` executes the shipped reader bytes against fake
  globals (behavioural) for in-base path, legacy absolute URL, out-of-base discard,
  cross-origin discard, empty + missing; writer check is a string-contains assertion
  (shape only, adequate for the one-assignment writer; key agreement asserted).
- Re-runs: `npx vitest run src/lib/spaRedirect.test.ts src/lib/appearance.test.ts` →
  101 passed; `npm run assets:check` → exit 0; `npx prettier --check index.html
  public/404.html` → clean.

## IMP-086 — ResizeObserver blend fade — PASS

- `GlyphRow` now uses shared `useScrollEdges` (observer primary; `window.resize` only
  when no observer exists; disconnect on unmount); `data-more` is
  `overflowing && !afterEnd`. jsdom-justifying comment deleted; replacement names
  detent/breakpoint/scrollbar. `grep jsdom` on `LayerPanels.tsx` + `ChipRow.tsx` → no
  matches (criterion 4 literal Pass). Note: the surviving "jsdom has no ResizeObserver"
  comment lives in `useScrollEdges.ts`, outside the spec's grep scope — the capability
  guard itself is the pattern the spec endorses staying.
- Tests behavioural: `panels.test.tsx` stub-observer wiring (geometry change + observer
  fire flips fade; bare window resize does NOT clear it; next observer fire does);
  `useScrollEdges.test.tsx` spy asserts `observe(row)` + exactly one `disconnect()` —
  disconnect is pinned on the shared hook, transitively covering `GlyphRow`.
  e2e (`journey.layer-panels.spec.ts`, fixtures import fixed as spec Notes required)
  changes only row geometry with viewport untouched and polls `data-more` against live
  `scrollWidth`/`clientWidth`. Eight-chips correction (spec said nine) is honest:
  `blendModes()` length 8, asserted pre-existing.
- Re-runs: unit (useScrollEdges + panels + LayerPanels) → 69 passed. `npx playwright
  test e2e/journey.layer-panels.spec.ts --project=chromium -g "blend row fade"` →
  1 passed. Impl's whole-spec 8/8 was not re-run in full; only the new case (1/1) was.

## IMP-091 — refused session delete — PASS

- `clearSession()` resolves boolean (true only if session + every asset row deleted);
  catch records `persist.session` warn with error and resolves false. `forget.ts`
  propagates; `Editor.tsx` Discard keeps the resume card + error toast on false (and the
  beyond-spec New-image path toasts on false but proceeds — reasonable, recorded in
  diff); `RouteError` stays on the crash screen stating the failure with Start over as
  retry, no navigation. Session/forget tests pin false + exactly one diagnostic + row
  survives; EditorSession pins card-stays + error toast; router test pins crash-screen
  retention (via absent-IDB refusal — passed, but explicit `failNextWrite` in the other
  suites is the stronger pin). Spec named `Editor.test.tsx`; shipped assertion lives in
  `EditorSession.test.tsx` (minor path rename, behaviour as specified).
- Drive-by 1 (fake IDB) necessary — verified at base: `git show
  66ed2f4:src/lib/persist/fakeIndexedDb.ts` shows `put` calls `failNextWrite` (line 69)
  but `delete` (94) / `clear` (103) did not, so criterion 4's branch was untestable
  before. Both now fail like `put`.
- Drive-by 2 (flags cast) necessary — import chain verified: `e2e/fixtures.ts` statically
  imports `persist/mirror` (value import), mirror value-imports `persist/session`,
  session now imports `persist/../diagnostics`, diagnostics imports `lib/flags`
  (`flagReport`). Node tsconfig (`types: ["node"]`, includes `e2e/**`) has no
  `vite/client`, so base `import.meta.env.DEV` could not typecheck once flags entered
  that program; cast matches the pre-existing `perf.ts:397` precedent at base verbatim.
  `forget.test.ts` harness fix also verified necessary: `session.ts:94` caches
  `dbPromise` for module life, so per-case factory reinstall silently tested an unused
  factory; fix keeps one factory + resets via real `clearSession`.
- `npm run typecheck` (`tsc -b`, both projects) → exit 0 at HEAD; `npm run lint` → exit 0.
- Re-run: session+forget+dataLoss+router+EditorSession+flags → 115 passed.
- `359f3fd` honestly records that the feature commit missed the DONE marking.

## Tree / backlog state

- `git status --porcelain` after all verification (probes deleted): only
  `?? improver.md`. No source modifications by this verifier.
- `.improve/FEATURES.md`: all ten headings read `- **Status:** DONE`
  (IMP-073, 079, 080, 081, 082, 083, 084, 085, 086, 091) — verified by direct grep.
- Gates at HEAD: `npm run typecheck` exit 0; `npm run lint` exit 0;
  `npm run assets:check` exit 0. Full `npm test` / coverage / full e2e matrix not
  re-run (out of scope for per-item verification; every named suite was re-run).

## Overall

10/10 PASS. No fabricated counts, no un-run e2e claims presented as run, no
shape-only tests where behaviour was required (two partial exceptions noted: IMP-085
writer string-check beside behavioural reader execution; IMP-079 abort-settle listener
removal resting on `once:true` internals). Spec premises found wrong (IMP-073 tag,
IMP-082 onnxruntime pin + path, IMP-083 count 47→70, IMP-084 loop-records-nothing,
IMP-086 eight chips) were all corrected honestly in the impl reports. The one semantic
stretch is IMP-084 criterion 1's "terminal state that is not idle", accepted here via
its visible-message branch and flagged above for the record.
