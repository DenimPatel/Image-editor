# Batch 2 independent verification — 2026-12-09

Verifier scope: commits `30e056f` (IMP-094), `1667dee` (IMP-096), `fbea66a`
(IMP-081 drive-by), `54b23d9` (IMP-107), `25fc7c3` (IMP-004), `8a2833f`
(IMP-013), `1e16d47` (IMP-015), `e41f331` (IMP-043), `a9f04dd` (IMP-099),
`8bf1486` (IMP-100), `fd69497` (IMP-077) on `improve/auto-20261209`
(base `359f3fd`). Specs read in `.improve/FEATURES.md`; each
`.improve/reports/impl-IMP-*.md` read; each diff inspected with `git show`.
No source files edited, no commit made. Shell prefix used:
`export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`.

Unit counts below are this verifier's own re-runs at HEAD. E2E spot-runs are
chromium only. `npm run typecheck` exits 0 at HEAD.

## IMP-094 — PASS

- Toast-once: `Editor.tsx` keeps `mirrorToastedRef = useRef<ReadonlySet<string>>(new Set())`,
  never cleared; only `'too-large'`/`'error'` toast, `'unavailable'`/`'ok'`
  return silently. `EditorSession.test.tsx` (80 000-char name, two `pagehide`
  flushes via the real path) asserts exactly one toast of tone `error`.
- Diagnostic latch: `mirror.ts` `mirrorErrorRecorded` boolean latched once
  per page load for the stringify-failure path, with `resetMirrorErrorDiagnostic`
  test seam; `autosave.ts` mirror-hook catch records `persist.mirror` warn
  with `error` attached.
- Criterion 4 refined honestly and disclosed in the impl report: the
  "unavailable produces none" case uses `storage: null` (no storage). A
  *refused* `setItem` also returns `'unavailable'` under the pre-existing
  contract and records a diagnostic under IMP-096 (report-only, never toasts).
  The two criteria compose; the UI silence is preserved.
- Re-run: `mirror.test.ts + autosave.test.ts + EditorSession.test.tsx` —
  69 passed (66 at the IMP-094 commit; +3 mirror cases landed with IMP-096).

## IMP-096 — PASS

- Which catches now record: mirror `defaultStorage` / `setItem` / `getItem` /
  `safeRemove` (`persist.mirror`), retention `defaultStore` plus `getItem` /
  `setItem` / `removeItem` (`persist.retention`), session retention-ack store
  access + acknowledgement write and the earlier delete site (`persist.session`
  at `session.ts:332`). All `warn`, error attached, fixed-string messages,
  original comments retained/moved to the recording catches.
- Remaining bare `catch {}` in the layer are JSON-parse control flow
  (`mirror.readMirror`, `retention.safeParse`) or typed-result returns
  (`session.ts` classify/null/estimate/thumbnail) — disclosed in the impl
  report; `recipes.ts` catches are outside the item's named scope.
- Sentinel claim: `mirror.test.ts` writes a doc named `SENTINEL-NAME-123`
  through a refusing `setItem` and asserts the sentinel is absent from both
  `message` and `JSON.stringify(entry)`. Verified in source and by the run.
- Re-run: `src/lib/persist/` — 145 passed (9 files).

## IMP-081 (drive-by `fbea66a`) — PASS

- Diff is only the two explicit 60 s timeouts on the mount-and-paint idle-loop
  tests, with the load rationale commented. This batch does not re-verify the
  full IMP-081 item (batch 1).
- Re-run: `src/hooks/useRenderLoop.idle.test.tsx` — 3 passed.

## IMP-107 — PASS

- `src/components/ui/Chip.tsx` is gone; `grep -rn "ui/Chip|from './Chip'" src e2e`
  returns nothing (remaining `Chip*` hits are `ChipRow`/`RatioChip`, distinct
  components). Its registry entry was removed in the same commit.
- Threshold arithmetic spot-checked against `coverage/coverage-summary.json`
  (present, timestamped 00:45 — the measurement run for this commit),
  aggregated covered/total over `src/components/**`: actual 87.9 / 80.2 /
  82.9 / 85.6 (lines/branches/functions/statements). Measured-minus-three,
  floored: 84 / 77 / 79 / 82 — exactly the thresholds now in `vite.config.ts`
  (`src/components/**`: 84/77/79/82). No threshold lowered; branches and
  statements raised.
- Caveat noted, not failed: the summary predates later batch commits that
  touched `src/components/**` (e.g. IMP-015 `ImportScreen.tsx`), and the whole
  coverage suite was not re-run per instructions. The raised thresholds were
  correct at measurement time.
- Re-run: `src/testing/testRegistry.test.ts` — 6 passed.

## IMP-004 — PASS

- Unconditional: `openExportPanel()` in `editorOpenExport.ts` is a single
  `setActiveTool('export')` with no `activeTool` guard; `Editor.tsx`
  `openExport` delegates to it.
- Test table really enumerates: `it.each([null, ...TOOL_IDS])` where
  `TOOL_IDS` in `uiStore.ts` has 13 entries (`crop` … `export`), so 14 table
  cases + 1 idempotence case = 15 tests, all asserting the `export` landing.
  Re-run: 15 passed.
- E2E spot-run (chromium): `journey.done.spec.ts` 2/2 within a 4-test run.
  Assertions use `aria-current` + visible Export dialog (active tool lives in
  the UI store, not the doc) rather than the spec's `readDoc()` wording, and
  the screenshot is attached via `testInfo` rather than written to
  `.improve/screens/` — both disclosed in the impl report and functionally
  equivalent proof.

## IMP-013 — PASS

- Disabled hook registers no listeners: the effect in
  `useKeyboardShortcuts.ts` begins `if (!enabled) return` before any
  `addEventListener`, with deps `[enabled]` (toggles attach/detach cleanly).
  `Editor.tsx` passes `entry.action === 'open' && source !== null`.
- Unit: 16-key table asserts zero doc/UI/handler change while disabled and
  the same keys acting while enabled (tool open, rotate, help, two-step undo).
  Re-run: `useKeyboardShortcuts.test.tsx` — 24 passed.
- E2E per-key assertions exist: `journey.import-screen.spec.ts` snapshots the
  live stores after *each* of 13 keys plus Ctrl-Z (the impl report records
  that a final-only snapshot was non-discriminating under mutation because
  Escape cancels an earlier `e`). Chromium spot-run: passed.

## IMP-015 — PASS

- Tiles carry `aria-disabled="true"` offline (not the `disabled` attribute;
  the pre-existing `disabled={pending}` is a separate concern), stay
  focusable, and `aria-describedby="offline-status"` points at the banner,
  which now has a stable `id="offline-status"` and a message-independent
  `aria-label="Connection status"`. The describedby target exists exactly
  when offline (banner renders only then).
- Click guard: `onClick` calls `onSample` only when `online`; a single
  `observeNetwork` subscription in `ImportScreen` drives banner and tiles.
  Re-enable path tested: connectivity(true) clears both attributes and a
  click lands.
- Minor observation, not a failure: when `OfflineBanner` is controlled it
  still subscribes internally (`subscribed` state unused) — harmless waste.
- Re-run: `network.test.ts + ImportScreen.test.tsx` — 33 passed. E2E
  `journey.offline.spec.ts` chromium: passed.

## IMP-043 — PASS (interpretation honest)

- Default-visible CSS: `.reveal { opacity: 1; transform: none; }` in
  `hub.css`; `.is-visible` runs the one-shot `hub-reveal` keyframe entrance.
  No armed-hidden state exists (`grep reveal-armed` empty; the impl report
  records an armed design was built and discarded).
- Reduced motion creates no observer: `Hub.tsx` returns before
  `new IntersectionObserver` when the OS setting matches; unit test asserts
  0 instances and 0 revealed. OS media query kills animations globally;
  the in-app setting zeroes `--motion-factor`, so the keyframe duration is 0.
- Interpretation note is honest: "with JavaScript disabled" is unmeasurable
  on this client-rendered SPA (empty `#root` without JS), and the shipped
  contract — opacity 1 before any observer callback — is the measurable form
  of criterion 1, mutation-verified per the impl report. Screenshots are
  attached via `testInfo` in the e2e rather than written to
  `.improve/artifacts/IMP-043/` (directory absent) — a path deviation, with
  computed-opacity assertions that are stronger than the picture.
- Minor residual: the comment at `base.css:478-486` still describes the old
  opacity-0-until-observer pattern; the rule itself is now harmless.
- Re-run: `Hub.test.tsx` — 26 passed. E2E `journey.shell.spec.ts` chromium:
  21/21, including the two new IMP-043 cases (pre-observer opacity 1 at
  desktop and mobile widths; reduced-motion shows cards, adds nothing).

## IMP-099 — PASS

- Named suites cover the spec: context acquisition/`null`/throwing
  `getContext` with attributes asserted on the recorded call and loss-event
  `preventDefault`; program compile success/failure with info log, link
  failure throws (never returns an unusable program), cache
  dispose-vs-`forget`; limits sanitize passthrough/fallback, fit at/below/
  above edges, area clamp, never-zero side, tiling plan.
- Fake changes are additive/back-compatible: `shaderCompileOk`/
  `programLinkOk` default `true`, info-log defaults `''`, `deletedShaders`
  recording only; `reset()` clears it.
- Registry: context/program/limits entries removed (69 → 66 at that commit).
- Re-run: named files 36 passed (7 + 11 + 18); full `src/gl/` 275 passed
  (18 files, after IMP-100 also landed).

## IMP-100 — PASS

- Named suites cover allocate/resize-reuse/dispose for texture and
  framebuffer (pool same-size reuse vs new-size allocation, delete calls
  asserted on the fake), LUT URL/fetch-decode-cache/dedup/unknown-look typed
  `LutLoadError`, and pass-colors/pixel-scale/quad tables and call sequencing.
  The spec's texture "resize/no-op" case is realised as framebuffer pool
  reuse (texture.ts has no resize API) — disclosed in the impl report.
- Fake changes are additive recordings (`texImageCalls`, `texParams`,
  `pixelStores`, `vaoBinds`/`bufferDataCalls`/`attribPointers`,
  `activeTextures`, deleted-texture/framebuffer lists, attachments), all
  cleared in `reset()`. One signature correction: fake `texParameteri` now
  takes the real 3-arg (target, pname, value) form (target dropped in the
  recording). Existing GL suites all pass (275), so this is back-compatible
  in practice.
- Registry entries actually removed: all six remaining GL entries deleted;
  `grep -c "module: '" src/testing/testRegistry.ts` = 60, and
  `docs/FEATURES.md` §6 (line 874) says **60 entries**. The named-GL test now
  asserts none of the nine remain registered. (`fakegl.ts`, `renderer.ts`,
  `shaders/index.ts` remain registered, correctly — they are not among the
  nine, and `renderer.ts` has no exact-name sibling.)
- Count discrepancy noted: the impl report says `pixel-scale.test.ts` has 10
  tests; the file actually contains 8. Named re-run: 52 passed
  (11 + 8 + 6 + 16 + 8 + 3), not 54. Report miscount only — the spec's
  coverage shapes are present.
- Re-run: named files 52 passed; full `src/gl/` 275 passed.

## IMP-077 — PASS

- `grep -n "3758596|3 758 596|face_landmarker" AGENTS.md` returns nothing.
- Invariants 10/11 text matches the tree: `git status --porcelain public/`
  is empty; 74 files on disk = 74 tracked under `public/`; `public/models/`
  does not exist; `models.lock.json` (repo root) carries `"models": []` on
  purpose; `check-public-budget.mjs` exempts only lock-pinned files
  (`lockPins`, lines 144/295) with no prefix exemption. The "do not trust a
  'pinned' line the lock does not back" advice is kept, next to the lock
  check. Residual phantom mentions in `README.md`/`docs/FEATURES.md` are
  recorded in the impl report as belonging to other items.

## Summary

11/11 PASS (including the IMP-081 timeout drive-by). Two minor report
inaccuracies that do not affect acceptance: IMP-100's pixel-scale test count
(10 claimed, 8 actual) and a stale comment in `base.css` describing the old
reveal pattern. One measurement caveat: IMP-107's coverage summary dates
from its own commit; the whole coverage suite was not re-run at HEAD per
instructions, and later commits touched `src/components/**`.
