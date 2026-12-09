# IMP-096 — Record a diagnostic at the six swallowed catches in the persistence layer

Outcome: DONE attempt 1.

## Sites

The recon's six: session delete (done in IMP-091, `persist.session`),
mirror `defaultStorage` / `setItem` / `getItem` / `safeRemove`
(`persist.mirror`), retention `defaultStore` (`persist.retention`). All
record `warn` with the caught error attached; none uses a bare `catch {}`.
Beyond the recon's list, in the same spirit and the same files:

- retention `getItem` / `setItem` / `removeItem` catches also record
  `persist.retention` (the recon counted only `defaultStore` there).
- session retention-ack store access + acknowledgement write record
  `persist.session`.

Deliberately still bare, with reasons: JSON parse catches in
`mirror.readMirror` and `retention.safeParse` (parse failure is control
flow — the raw-value fallback *is* the handling), and `session.ts`'s
remaining catches, which all return typed results (`null` session,
`'unavailable'` saves via classify, null estimate/thumbnail) rather than
discarding a failure behind a success-shaped result. `recipes.ts`'s
catches are outside this item's named scope (its functions return
result codes its callers surface).

## Privacy (criterion 3)

Every message is a fixed string naming the operation; the error attached
is the storage exception (name/message/stack only, per diagnostics'
existing reduction). A mirror test writes a document whose source name
is a sentinel and asserts the sentinel appears nowhere in the recorded
entry.

## Verification

- mirror.test: refused setItem / getItem / removeItem and throwing
  `localStorage` access each record `persist.mirror` warns; sentinel
  absent from the entry.
- retention.test: refused read/write/remove record `persist.retention`
  warns while still returning the default/choice.
- session.test: refused acknowledgement write records `persist.session`
  (delete-refusal case landed with IMP-091).
- Mutation: removing the mirror setItem recording fails its new test.
- Full persist directory: 145 passed. Typecheck + lint clean.
  (`retention.ts` now imports diagnostics→flags, reaching the node
  tsconfig program the same way session.ts did in IMP-091; the flags.ts
  env cast covers it.)
