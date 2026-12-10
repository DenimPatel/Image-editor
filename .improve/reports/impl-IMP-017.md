# IMP-017 — Replace the "Photo details" info toast with a persistent, reachable disclosure

Outcome: DONE attempt 1.

- The toast path is gone. `EditorTopBar`'s Photo details row now toggles
  `infoOpen` in the editor; `onInfo` no longer calls `pushToast`.
- New `PhotoDetailsPanel` (`src/components/editor/`): `role="dialog"`,
  `aria-label="Photo details"`, focus lands on the dialog on open (so the
  name is announced), Escape / outside press / close button dismiss —
  HistoryPanel's pattern. The controlling More menu and its trigger are
  exempt from the outside-press dismissal: they are part of the same
  disclosure, and treating them as outside closed the panel on the way to
  the toggle row (found by the e2e, fixed in the panel).
- Contents read live: Dimensions / Format / Layers from `useDocStore`
  selectors (the panel updates when the image changes), File size from the
  held source blob, Colour space parsed from those bytes.
- Colour space is new *reading*, not new stored metadata: `readTiffColorSpace`
  follows the ExifIFD pointer (0x8769) to tag 0xa001 in `tiff.ts`;
  `readJpegColorSpace` in `exif.ts` is its JPEG entry point and returns null
  for non-JPEGs. Labels (`src/lib/photoInfo.ts`): 1 → "sRGB", 65535 →
  "Uncalibrated (often wide-gamut)" (the tag does not name a space, so the
  label does not guess one), absent → "Not recorded".
- `aria-expanded` (criterion 4): `MenuItem.expanded` renders
  `aria-expanded` only when defined — rows that control nothing carry no
  attribute. The Photo details row reflects `infoOpen`.
- Drive-by: `e2e/journey.appearance.spec.ts` (IMP-052) spread a `NodeList`
  into an array inside `page.evaluate`, which fails `tsc` in the node
  program. `Array.from(...)` now; IMP-052 case re-run green.

Verification:
- `src/lib/photoInfo.test.ts` (formatting tables), `exif.test.ts`
  colour-space cases (little/big-endian, missing pointer, out-of-range
  pointer), `PhotoDetailsPanel.test.tsx` (live facts, updates on document
  change, focus, Escape/close, menu exemption, null source),
  `EditorTopBar.test.tsx` IMP-017 cases (expanded state both ways, no toast
  on activation — criterion 3).
- `e2e/journey.photo-details.spec.ts` (chromium): contents asserted against
  `readDoc()`, expanded state via the reopened menu, toggle-close, Escape
  close + reopen, screenshot attached as `photo-details-open`.
- Mutations: `readTiffColorSpace` forced to null → exif colour test fails;
  `aria-expanded={item.expanded}` forced undefined → both IMP-017 TopBar
  cases fail. Both restored green.
- `npm run lint`, `npm run typecheck` clean.
