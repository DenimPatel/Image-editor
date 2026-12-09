# IMP-073 — Record a diagnostic when the WebGL backend fails to construct

Outcome: DONE (attempt 1). Branch `improve/auto-20261209`.

## Deviation from spec (load-bearing)

The spec's criterion 1 names tag `render.backend`, but `DIAGNOSTIC_TAGS` in
`src/lib/diagnostics.ts` is a closed union that contained `render.fallback`
only — the spec assumed a tag that does not exist. Added `'render.backend'`
to the union (additive; counters/report derive from the union) so the
construction failure is distinguishable from a mid-session frame fallback
(`useRenderLoop.ts` records `render.fallback`).

Criterion 3's "e.g. a SecurityError": `getWebgl2` (`src/gl/context.ts:44`)
swallows any `getContext` throw and returns null, and `GlRenderer`'s
constructor then throws `Error('WebGL2 unavailable')`. The diagnostic's
`error` field therefore carries that Error (`name: 'Error'`, message
`WebGL2 unavailable`), not a raw SecurityError. The test asserts the error
field is present with that message — value assertion, not shape-of-throw
assertion.

## Files changed

- `src/lib/diagnostics.ts` — added `'render.backend'` to `DIAGNOSTIC_TAGS`.
- `src/render/selectBackend.ts` — bare `catch {}` replaced with
  `catch (error)` recording one `warn`/`render.backend` diagnostic; comment
  now states why the Canvas2D fall-through remains correct.
- `src/render/selectBackend.test.ts` — new `createBackend` describe:
  (a) with `installFake2d()` (webgl2 → null), `createBackend('auto', caps)`
  returns a `canvas2d` backend and exactly one diagnostic, `warn`,
  `render.backend`, error message `WebGL2 unavailable`;
  (b) `createBackend('canvas2d', caps)` records nothing.

`grep -c 'catch { }' src/render/selectBackend.ts` → 0 (bare catch gone; the
remaining catch binds `error`).

## Verification (executed)

- `npx vitest run src/render/selectBackend.test.ts src/lib/diagnostics.test.ts`
  → 2 files, 55 tests passed.
- Mutation: replacing the `recordDiagnostic` call with a `void` expression
  and retagging made the new test fail (1 failed, 14 passed), then the fix
  was reapplied and re-verified before commit.
- `npm run typecheck`, `npm run lint` — run on this commit (see PROGRESS).
