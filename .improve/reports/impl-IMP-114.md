# IMP-114 — Save a recipe to a shareable file and import one from a dropped file

Outcome: DONE attempt 1.

- `src/lib/persist/recipeFile.ts`: `serializeRecipeFile(doc, name)` —
  the clipboard recipe JSON with `layers` additionally stripped (a file
  must never carry a layer stack referencing another document's assets),
  filename from a trimmed filesystem-safe slug + `.ie-recipe.json`;
  `parseRecipeFileText` validates with named failure reasons (not JSON /
  no recipe fields / too large) instead of a bare null.
- Editor: "Save recipe to file…" in the More menu writes via the existing
  `downloadBlob` path; a dropped recipe on the import screen is held as a
  pending recipe and applied (through `applyRecipe` +
  `applyComputedDocument`) to the next photo opened, with toasts for both
  outcomes. ImportScreen's drop handler branches `.json` files to the new
  `onRecipeDrop` prop before photo handling.
- The clipboard transport is untouched (`serializeRecipe` unchanged);
  appearance keys cannot appear because the recipe shape already excludes
  them — asserted by test on the serialised bytes.

Verification:
- `recipeFile.test.ts` (13): byte round-trip (colour sections equal,
  layers/source/output/passport absent, receiver keeps its source),
  appearance-key absence, filename slug table + length cap, named parse
  failures.
- `journey.recipe-file.spec.ts` (chromium, 2): download capture asserted
  on parsed bytes (no layers/source, exposure present) → drop on the
  import dropzone (located by accessible name) → `readDoc()` exposure
  applied after loading a photo; bad JSON-shaped file → named toast,
  nothing applied, still on import screen. (Toast located by `status`
  role + text filter: error toasts persist in Recent problems, so bare
  text matches twice.)
- Mutation: removing the pending-recipe application fails the round-trip
  e2e. Typecheck + lint clean; affected unit suites 77 passed.
