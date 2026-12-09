# IMP-094 — Surface a failed autosave-mirror write instead of discarding the result

Outcome: DONE attempt 1.

## Changes

- `src/pages/Editor.tsx`: the autosave mirror callback consumes
  `writeMirror`'s result. `'too-large'` and `'error'` toast once per kind
  per session (the set is a `useRef`, never cleared); `'unavailable'` and
  `'ok'` stay silent. The toasts name the consequence (a reload right now
  could lose the latest edits), matching the mirror's purpose.
- `src/lib/persist/autosave.ts`: the mirror-hook catch records a
  `persist.mirror` warn with the error attached; the save still proceeds.
- `src/lib/persist/mirror.ts`: the stringify-failure (`'error'`) path
  records a `persist.mirror` warn behind a once-per-page-load latch
  (`resetMirrorErrorDiagnostic` test seam, following the
  `resetRenderFallbackNotice` precedent). Tags `persist.mirror` /
  `persist.retention` added to the closed union (retention used by
  IMP-096, committed next).

## Interpretation recorded

Criterion 4's "'unavailable' produces none" is tested with `storage: null`
(no storage at all). A *refused* `setItem` also returns `'unavailable'`
today (existing contract, asserted by mirror.test) — IMP-096 makes that
catch record a diagnostic, which is report-only and never toasts, so the
two criteria compose: silent in the UI, visible in the report.

## Verification

- mirror.test gained: three cyclic writes → three `'error'` results and
  exactly one diagnostic; three `storage: null` writes → `'unavailable'`
  and no diagnostic.
- autosave.test gained: throwing mirror hook records one warn carrying
  the sentinel error and the save still completes.
- EditorSession.test gained: an 80 KB-name document flushed twice via the
  real `pagehide` path produces exactly one mirror toast.
- Mutations: removing the latch fails the mirror case; removing the
  Editor ref guard fails the toast case. Restored green.
- Typecheck + lint clean; suites mirror+autosave+EditorSession 66 passed.
