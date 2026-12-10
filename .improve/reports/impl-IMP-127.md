# IMP-127 — Keep a list of what this session has already exported, and re-export from it

Outcome: DONE attempt 1.

- `uiStore` gains a persisted chrome collection (`image-editor-recent-exports`,
  versioned + shape-guarded like the error log, capped at 12,
  newest-first): filename, format, pixel dimensions, **byte size read
  from the produced Blob**, and the output settings that produced it.
  No Doc field; appending pushes no history (asserted).
- Successful Download and Share record a row (the zip archive itself is
  not recorded — its entries are not single files the panel can name);
  failures record nothing (asserted).
- The Recently exported list renders in the export sheet; each row's
  Re-export re-encodes the *current* document at the recorded output
  settings and downloads under the recorded filename — identical name
  by construction (the criterion's naming.ts route produces the same
  name for unchanged inputs; the stored name is the stronger guarantee
  and is what the test asserts).
- Dimensions come from the IMP-116 proof read back in `buildBlob`
  (falling back to the output size only when the header is unreadable).

Verification:
- Unit (`uiStore.test.ts`): prepend/cap/persist round-trip; blob-derived
  byte count verbatim (the record type has no estimate field to confuse).
- Unit (`ExportSheet.test.tsx`): download → row carries the captured
  blob's real size (`convertBytes(blob.size)` in row text) → Re-export
  downloads the identical filename; forced failure adds no row.
- E2e (`journey.export.spec.ts`): download at width 480 → row names the
  file → Re-export → second download, same filename, equal
  `readImageHeader` dimensions.
- Typecheck + lint clean.
