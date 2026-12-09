# IMP-015 — Sample tiles respect describeOffline()

Outcome: DONE attempt 1. (Samples genuinely need the network — fetched by
URL, not service-worker-cached in dev — so the gating branch of the spec's
uncertainty note is the correct one.)

- `ImportScreen` now holds the single connectivity subscription
  (`observeNetwork`) and passes it to `OfflineBanner` as a controlled
  `online` prop; uncontrolled callers (Editor's banner) keep their own
  subscription. The banner gains a stable `id="offline-status"` and
  `aria-label="Connection status"` — a name that does not change with the
  message text.
- Offline, each sample tile carries `aria-disabled="true"` (still
  focusable and describable, unlike `disabled`) with
  `aria-describedby="offline-status"`, so its accessible description is
  the banner's own sentence; the click handler swallows activation
  entirely — no navigation, no load attempt, no rejection. A CSS rule
  dims and de-cursors the tiles. Back online, both attributes clear with
  no reload.

Verification:
- `ImportScreen.test.tsx`: offline mount (injected via the file's
  `setOnline` navigator stub) asserts all three tiles' aria state +
  describedby + zero `onSample` calls on click, then connectivity(true)
  re-enables and a click lands. Suites 33 passed incl. network.test.
- New `e2e/journey.offline.spec.ts` (chromium): `context.setOffline`
  shows the named banner, tiles carry the attributes, a dispatched click
  (Playwright's actionability refuses `aria-disabled` elements a pointer
  would happily click) changes neither URL nor screen, and
  `setOffline(false)` restores. Screenshot attached via testInfo.
- Mutation: removing the aria state + click guard fails both the unit
  case and the e2e.
- Typecheck + lint clean.
