# IMP-090 — Stop deep-walking the whole Doc on every pointermove

Outcome: DONE attempt 1.

Mechanism (recorded at both sites): an explicit changed hint.
`EditOptions.assumesChanged` (history.ts) tells `docStore.update()` to skip
the `structurallyEqual` walk; the draw actions pass it only after
pre-checking the precondition their recipe relies on (the layer exists /
the stroke is non-empty — a cheap O(layers) read). Every other caller
keeps the walk and its no-op guard. `equalityWalkCount()` (monotonic,
delta-asserted) is the tripwire.

Verification:
- `docStore.test.ts` new cases: 500 `extendDrawStroke` appends inside one
  interaction → **zero** walks, 501 points present, exactly one history
  entry; a bundled exposure change alongside an append is observed
  (the anti-regression half); a plain update still walks exactly once;
  extending a missing stroke neither walks nor bumps revision.
- Mutation: removing the hint from `extendDrawStroke` fails the walk-count
  case. `structurallyEqual`'s own tests unchanged and green.
- Store + canvas suites 221 passed; typecheck + lint clean.
