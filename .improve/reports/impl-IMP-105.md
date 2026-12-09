# IMP-105 — Make invariant 4 mechanical

Outcome: DONE attempt 1, with one honest encoding decision.

- `src/model/migrate.ts` exports `SCHEMA_ONE_FIELDS` (the six top-level
  fields `remapV1` produces from a v1 payload) and `CARRIED_BY_VERSION`
  (the ten post-v1 fields). The map lives next to the migrations it
  describes, per the spec notes.
- Version encoding: `curves: 3` is evidence-backed (v2 stored one
  composite `curve`; the four-channel record is the v3 shape). The other
  nine fields' exact introduction versions are not recoverable — the
  tree's history is squashed into large commits — so they are recorded
  at the current schema with that stated in the map's comment, rather
  than inventing per-field versions. The mechanical teeth are the
  completeness equations, not the individual numbers.
- `migrate.test.ts` gains three cases: `createDoc()` keys are exactly
  `SCHEMA_ONE_FIELDS ∪ CARRIED_BY_VERSION` (disjoint); every field
  materialises from both the v1 and v2 fixtures; carried versions lie in
  2..`DOC_SCHEMA` with max exactly `DOC_SCHEMA` (a bare bump fails) and
  every entry names a real default-produced field.

Verification:
- migrate suite 75 passed; typecheck + lint clean.
- Probe A (stray `probeField` entry in the map): 2 tests fail.
- Probe B (`DOC_SCHEMA` 3→4 with no map change): 2 tests fail.
- A field added to the `Doc` type but not to `createDoc()` fails at
  compile time (the defaults object is typed `Doc`), and the
  completeness equation catches a field added to both without a
  migration decision.
