# IMP-020 — e2e: hub re-entry into an existing session, three hops

Outcome: DONE attempt 1.

`journey.hub-reentry.spec.ts` gains the three-hop case: load Sample 1,
make one crop edit, then Close editor → Hub → Start editing three
times, asserting after every hop that `readDoc()` still holds the
original source asset and the original edit (crop geometry + adjust
deep-equal). The first-visit half asserts no "Continue editing?"
resume offer exists before any session is stored, distinguishing
first-run from returning-with-a-session (the IMP-122 half of the same
screen).

Verification:
- Chromium: 1 passed (2.4s); full hub-reentry file green previously.
- Mutation (store reset on editor unmount): fails at hop 1; restored green.
- WebKit/mobile legs run the same case in CI (chromium-only locally);
  the case uses the file's existing fixtures and patterns throughout.
- Typecheck + lint clean.
