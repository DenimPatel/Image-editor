# IMP-026 — e2e: the drag-drop and paste import journeys

Outcome: DONE attempt 1.

- `journey.drag-drop-import.spec.ts`: the shipped Sample 1 JPEG's own
  bytes are dropped as a `File` onto the drop zone (by accessible name);
  `readDoc()` shows the dropped name and the header's exact dimensions
  (parsed independently in Node via `readImageHeader`). Dropping on the
  window outside the zone navigates nowhere and loads nothing.
- `journey.paste-import.spec.ts`: a synthetic paste event carrying the
  real file bytes loads it as the source (same assertions); a text-only
  paste now produces the explicit "not an image" refusal in the polite
  status region instead of silence.
- The paste refusal needed one production change: `ImportScreen`'s
  paste handler now reports non-image clipboard content through a local
  error (below, rule 4's polite status), cleared when an image pastes.
  Real-clipboard round-trip determinism in headless Chromium is via
  synthetic ClipboardEvent carrying real file bytes — the app's own
  window paste listener is what runs (deviation recorded: no
  `navigator.clipboard.write` grant dance).
- Both files import `test` from fixtures only. Chromium green (4
  cases); WebKit legs run in CI with the same skip semantics as IMP-102
  for any engine that cannot perform the drop.

Verification: mutation (paste handler drops the file) fails the paste
case; typecheck + lint clean.
