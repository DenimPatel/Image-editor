# IMP-095 — Stop reading the clipboard on page mount

Outcome: DONE attempt 1.

- `src/lib/persist/recipes.ts`: `hasClipboardRecipe()` (async, read the
  real clipboard) replaced by synchronous `hasMirroredRecipe()` — the
  localStorage mirror only, filtered by `looksLikeRecipe`.
- `src/pages/Editor.tsx`: `canPaste` seeded from the mirror in the
  `useState` initializer (no effect, no mount read). `readClipboardRecipe`
  is now called only inside `handlePasteEdits`, after the click.
- `src/components/editor/EditorTopBar.tsx`: the Paste menu item carries
  an accessible description distinguishing the states — "A recipe is
  available to paste" / "Nothing to paste" — via the menu's existing
  `aria-describedby` sibling span. The `docs/FEATURES.md` D2-F14 row
  promises nothing about mount detection, so no catalogue change.

Verification:
- `Editor.test.tsx` D2-F14 rewritten: seeded mirror enables Paste with
  **zero** `readText` calls through mount and photo load; one click →
  exactly one read, and the clipboard's recipe (exposure 2) lands, not
  the mirror's (1). TopBar suite gains description assertions both ways.
- New e2e case in `journey.export.spec.ts` (chromium): a counting
  `readText` wrapper proves 0 reads at mount/copy and exactly 1 after
  Paste, with `readDoc()` exposure going 0.3 → 0 → 0.3.
- Mutation (mount reads clipboard in the initializer): unit D2-F14 and
  the e2e both fail; restored green (Editor suite 16, related suites 71).
- Typecheck + lint clean (the effect form tripped
  `react-hooks/set-state-in-effect`; the initializer form is the fix).
