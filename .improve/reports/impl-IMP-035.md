# IMP-035 — A "you are leaving a document with edits" guard on browser navigation

Outcome: DONE attempt 1.

- `src/pages/editorUnloadGuard.ts`: `shouldPromptOnUnload` decides from
  the mirror's own contents — the live document differs (deep JSON
  compare) from the mirrored one → prompt; equal (freshly saved) → stay
  silent. With no mirror, undo history is the signal. `installUnloadGuard`
  wires it to `beforeunload` in the Editor's autosave effect (same
  lifetime as the existing `pagehide` flush, uninstalled on teardown).
- The prompt is the browser's own (`preventDefault` + empty
  `returnValue`); no copy is claimed anywhere (criterion 4).
- In-app navigation never reaches `beforeunload` — the router owns it
  and the unmount flush covers the write, so Hub/deep-link trips are
  never interrupted by construction, and proven by the e2e below.

Verification:
- `editorUnloadGuard.test.ts` (5): the dirty/clean matrix against the
  mirror (freshly-mirrored silent, unmirrored edit prompts, no-mirror
  history signal both ways) plus handler preventDefault behaviour and
  uninstall. Mutation (always prompt): 3 tests fail.
- E2e (`journey.hub-reentry.spec.ts`): one crop edit → Close editor →
  Hub reached without hanging → Start editing → the crop edit is back
  in `readDoc()`.
- Typecheck + lint clean.
