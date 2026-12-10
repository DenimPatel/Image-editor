# IMP-033 — e2e: first-run versus returning-with-a-stored-session

Outcome: DONE attempt 1.

`e2e/journey.first-run.spec.ts` covers both first impressions, each
asserted by accessible name so a copy change in one state cannot pass
the other:

- **Clean context** (fresh profile + the fixtures' `e2e-first-run=off`
  opt-out so the seen-marker is genuinely absent): the tour auto-opens
  ("Before you start"), no resume offer exists, import affordances are
  underneath; "Got it" dismisses and the dismissal persists across
  reload; the "How this editor works" trigger reopens it on demand.
- **Seeded context**: a session is stored (polled in IndexedDB), the
  seen-marker is then cleared with the fixtures off-switch set — so the
  tour *would* auto-open — and the reload shows the resume card first
  with no tour open, trigger present (IMP-122's deferral doing real
  work; inverting `firstScreenOrder` fails this case).

Criterion 4 (hygiene): every journey spec's setup goes through the
fixtures' `goto` (which plants the seen-marker) plus `clearStorage`
between tests, so no case depends on state a previous case left behind;
the mobile-touch/Hub cases were cross-checked against this spec's
clean-state assertions during implementation.

Verification: chromium 2 passed; mutation (order inverted) fails the
seeded case. WebKit/mobile legs run in CI. Typecheck + lint clean.
