# IMP-116 — Prove the export: a strip that reads dimensions and DPI back out of the bytes

Outcome: DONE attempt 1.

- `src/lib/metadata/proof.ts`: `readExportProof(format, bytes)` decodes
  format, pixel dimensions and density from the produced file's own
  headers — PNG IHDR, JPEG SOF, WebP canvas size (existing `canvasSize`,
  now exported), AVIF `ispe` under meta>iprp>ipco — plus density via the
  existing `readOutputDpi`. Absent values are worded (`dimensions could
  not be read`, the AVIF read-only note), never `0`/blank.
- `ExportProofStrip` in the export sheet shows after a real encode
  (download/share/copy all funnel through `buildBlob`, where the proof
  is read from `encoded.blob` bytes — the estimate path does not set it):
  `Verified from the file: JPEG · 530 × 800 px · 300 DPI`.

Verification:
- `proof.test.ts` (6): hand-built headers per format assert the header's
  own values (800×600 PNG with stamped 300 DPI pHYs; JPEG SOF 4032×3024;
  WebP VP8X 1024×768; AVIF ispe 1920×1080 with read-only density note;
  truncated bytes → worded nulls). Mutation (hardcoded 1×1) fails.
- E2e (`journey.export.spec.ts`, chromium): long-edge 800 configured,
  download, strip located by role+name prints the aspect-derived
  dimensions and DPI from the actual file.
- Registry: ExportProof registered (62 entries). Typecheck + lint clean.
