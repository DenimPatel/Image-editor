# IMP-029 — A failed import says what failed and offers a way forward

Outcome: DONE attempt 1.

Per-cause messages, each naming cause + one concrete next step:

- **Unsupported type** — existing `describeUnsupported` (HEIC branch from
  IMP-117 names the browser limitation and both remedies).
- **Too large** — existing `describeOversized` (size vs limit).
- **Corrupt/undecodable** — new `describeDecodeFailure(file, cause)`:
  names the file, the likely cause (corrupt or truncated) and the remedy
  (a different copy); the too-many-pixels refusal keeps its precise
  message via the `ImageTooLargeError` name check.
- **Sample download failure** — new `describeSampleFailure(label, cause)`:
  fetch-shaped failures (TypeError / HTTP) say check the connection and
  tap again; decode-shaped failures say try a different sample.

Channel (criterion 4): the import error is now a **polite** live region
(`role="status"`, `aria-live="polite"`) in the import screen itself —
not the expiring toast channel, and not an assertive alert. Retry is
unwedged by construction (`busy` clears in `finally`; the e2e proves a
good selection loads immediately after a corrupt drop).

Verification:
- Unit per cause (`accept.test.ts`): corrupt naming, too-large passthrough,
  sample download vs decode wording. `EditorImport.test.tsx` updated to
  the new messages (its `errorText()` helper now scopes by class, and
  `busy()` excludes the error element — both still polite statuses).
- E2e (`journey.failed-import.spec.ts`): corrupt drop → status names
  file + cause + remedy, still on import screen; Sample 1 then loads.
  Screenshot attached to the report. IMP-117's HEIC case locator updated
  to the polite status and still green.
- Mutation (generic decode message): the corrupt-cause unit test fails.
- Typecheck + lint clean.
