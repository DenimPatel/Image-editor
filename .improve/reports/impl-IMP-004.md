# IMP-004 — Make "Done" open the export panel when one is already open

Outcome: DONE attempt 1.

- `openExport` no longer guards on `!activeTool`: `openExportPanel()`
  (`src/pages/editorOpenExport.ts`, extracted so `Editor.tsx` keeps a
  single component export for react-refresh) always sets the active tool
  to `export`. From `export` itself it is idempotent, satisfying
  criterion 3's "never zero effect" reading: the panel Done asks for is
  the panel on screen.
- `src/pages/editorOpenExport.test.ts`: table over `null` + every
  `ToolId` asserting the export landing, plus idempotence. 15 tests.
- `e2e/journey.done.spec.ts` (chromium, 2 cases): Adjust open → Done →
  Export tab current + Export dialog visible; no tool → Done → Export.
  Screenshot attached via `testInfo.attach` into test-results (the
  spec's `.improve/screens/` path is not created: repo policy keeps
  screenshots out of the tree unless intentional artefacts, see
  `.gitignore` `shots/`).

Verification:
- Table test 15 passed; e2e 2/2 chromium.
- Mutation: restoring the `!activeTool` guard fails 12 table cases and
  the tool-open e2e case.
- Typecheck + lint clean (the first placement in Editor.tsx tripped
  react-refresh + useCallback rules; extraction fixed both).
