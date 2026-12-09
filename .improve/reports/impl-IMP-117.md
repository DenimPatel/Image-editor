# IMP-117 — Make HEIC rejection actionable instead of terminal

Outcome: DONE attempt 1 (wording/next step only — HEIC is still refused).

- `describeUnsupported` HEIC branch now names the limitation in the
  user's terms ("Your browser can't decode HEIC/HEIF photos"), both
  remedies (iPhone Photos share/export as JPEG; macOS Preview save as
  JPEG), the drop-back-in step, and the accepted-formats list.
- Accepted formats have one source: `acceptedFormatsLabel()` derives the
  human list from `ACCEPTED_IMAGE_TYPES` (unknown mimes fall back to
  their upper-cased subtype). The generic refusal branch and the import
  drop zone both render from it — the hard-coded second list is gone.
- Tests: HEIC still refused (non-null) with browser-limitation +
  both remedies + derived list asserted; divergence guard derives the
  expected label from the set with its own table and throws on any
  unlabelled accepted type (mutation-verified); picker attribute set
  equals the accepted set.
- E2e (`journey.empty-state.spec.ts`): dropping a `.heic` File on the
  dropzone (by accessible name) shows the alert naming the limitation,
  both remedies and an accepted format, still on the import screen.

No decoder added, no dependency changed — README's HEIC non-goal stands.
