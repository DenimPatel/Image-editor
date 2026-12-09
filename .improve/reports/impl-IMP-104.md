# IMP-104 — Make invariant 6 mechanical

Outcome: DONE attempt 1. The recon found 2 violations; the tree had ~35
mutating call sites across 10 files. All now route through
`src/store/actions.ts`:

- New actions: `beginInteraction`/`endInteraction` (the drag brackets every
  surface used directly), `replaceDocument`, `loadUnknownDocument`,
  `applyComputedDocument` (paste/preset landing), `startDrawStroke` /
  `extendDrawStroke` (EditorCanvas's two inline updates, logic verbatim),
  `applyPassportSpec` / `applyPassportOrientation` (PassportPanel's three
  inline updates; the white-background button now uses the existing
  `setBackground`). Editor's local New Image callback was renamed
  `startBlankDocument` to free the `replaceDocument` name for the action.
- `RouteError`'s dynamic import now pulls `replaceDocument` from actions
  instead of the raw store (same crash-screen rationale).
- Reads are untouched: `useDocStore.getState().present` / `getDoc()` in
  components and pages remain legitimate and are not flagged.

Guard (`ToolSurface.test.tsx`, the existing tree-walking scan): comment-
stripped source under `src/components/` + `src/pages/` must contain no
`useDocStore.getState().(update|load|loadUnknown|beginInteraction|
endInteraction|undo|redo)`, no bare `useDocStore.setState(`, and no bare
`const store = useDocStore.getState()` alias declaration. Failures print
`path:line: text`. The allowlist is an empty typed array with the
extension rule stated; stale entries fail by construction.

Verification:
- Probe: injecting `useDocStore.getState().update(...)` into Slider.tsx
  fails the guard naming Slider.tsx:53; restored green.
- Affected suites (store, canvas, tools, Editor, EditorSession, router,
  ToolSurface): green after widening the lazy-thunk waits in
  `router.test.tsx` (Hub chunk flaked at the 1 s default under load —
  same accommodation as the Editor case in IMP-097).
- Typecheck + lint clean. History/coalescing suites (`src/store/`)
  pass unchanged — the drag brackets moved verbatim.

## Follow-up fix (batch-3 verification)

Independent verification found one missed mutator:
`Editor.tsx` still called `useDocStore.getState().reset()` directly, and
the guard regex omitted `reset`. Fixed by adding `resetDocument()` to
actions, rewiring `handleReset`, and adding `reset` to the guard's
`MUTATING` alternation. Post-fix scan for all mutating methods returns
nothing in components/pages; ToolSurface + Editor suites green.
