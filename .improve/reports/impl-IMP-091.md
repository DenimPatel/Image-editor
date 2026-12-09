# IMP-091 — Don't tell the user their photo was deleted when the delete failed

Outcome: DONE attempt 1, with two recorded drive-bys the change forced.

## Changes

- `src/lib/persist/session.ts`: `clearSession()` resolves `boolean` —
  `true` only when the session row and every asset row deleted; the catch
  records a `persist.session` warn diagnostic (new tag) with the error and
  resolves `false`. `forgetSession()` propagates the boolean.
- `src/lib/persist/forget.ts`: `forgetStoredDocument()` resolves the same
  boolean (mirror still cleared first, synchronously) and its doc comment
  no longer calls the boolean "a separate change".
- `src/pages/Editor.tsx`: Discard only clears the resume card on `true`;
  on `false` the card stays (pressable again) and an error toast says the
  photo could not be deleted. `replaceDocument` (New image) toasts the
  same honesty when its delete is refused.
- `src/components/ui/RouteError.tsx`: a refused start-over delete sets
  local state, stays on the crash screen (no editor navigation, no doc
  load), states that the photo and edits could not be deleted, and leaves
  Start over as the retry affordance.

## Drive-bys forced by the change (both verified, both minimal)

1. `src/lib/persist/fakeIndexedDb.ts`: `delete()`/`clear()` never called
   `failNextWrite`, so no suite could arm a refused delete (the spec's
   criterion 4 presupposes this branch). Both now fail like `put` does.
   All pre-existing arm-then-save suites still pass.
2. `src/lib/flags.ts`: the new persist→diagnostics→flags import edge pulls
   `flags.ts` into the *node* tsconfig program (via e2e's store imports),
   where `vite/client` types are absent and `import.meta.env` fails
   `tsc -b` (the app project alone passes). `warnUnknown` now reads DEV
   through the same optional cast `perf.ts:397` already uses for exactly
   this dual-project reach. Diagnosed by bisect (stash, per-file revert,
   clean-worktree builds at 66ed2f4 and at branch tip).

Also fixed in passing: `forget.test.ts` reinstalled the fake IDB factory
per case while `session.ts` caches its DB promise for the file's life, so
arming/key assertions silently read a factory nothing used. The file now
keeps one factory and resets rows via the real `clearSession`.

## Verification

- Suites: session + forget + dataLoss + router + EditorSession + flags —
  115 passed. New cases: refused delete resolves `false` with exactly one
  `persist.session` warn and the row surviving (session, forget);
  EditorSession discard keeps the card and toasts; RouteError stays on the
  crash screen with the failure stated and Start over still offered.
- Mutation: catch returning `true` fails all three new failure-branch
  tests (session, forget, EditorSession); restored green.
- `npm run typecheck` (both projects, fresh buildinfo) and `npm run lint`
  clean.
