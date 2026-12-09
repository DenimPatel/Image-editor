# IMP-079 — Unit test for src/lib/metadata/abort.ts

Outcome: DONE attempt 1.

New file `src/lib/metadata/abort.test.ts` (6 tests, all value assertions, no
snapshots, no `expect(true)`, no fake timers):

1. Abort before start: already-aborted signal rejects; error satisfies
   `isAbortError`, is a `DOMException` named `AbortError`.
2. Abort during: deferred promise + `controller.abort()` rejects with
   AbortError (`/Export cancelled/`); later underlying resolution cannot
   resurrect it.
3. Resolve wins: value 42 delivered; a post-settle abort changes nothing.
4. Reject propagates: the exact sentinel Error object (`toBe`).
5. No signal: resolve and reject both pass through (`undefined` signal).
6. Listener removal: net 'abort' listeners counted through the signal's
   public add/remove API (spies): 0 before, 1 while pending, back to 0 after
   both resolve and reject settle. (`node:events` `getEventListeners` was
   tried first; it passes at runtime but its `export =` typings do not
   resolve under `tsconfig.app.json`, so the count is measured via the
   public API instead — same quantity, type-clean.)

Verification:
- `npx vitest run src/lib/metadata/abort.test.ts` → 6 passed.
- Mutation: deleting both `signal.removeEventListener('abort', onAbort)`
  lines in `abort.ts` fails exactly the listener test (1 failed, 5 passed);
  file restored via `git checkout`.
- Typecheck + lint run on this commit.
