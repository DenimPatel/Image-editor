# IMP-082 — Pin why @imgly/background-removal is exact-pinned

Outcome: DONE attempt 1, with two recorded deviations from the spec text.

## Deviations (both load-bearing, verified against the tree)

1. **Path**: the sibling test is `src/components/ui/licenses.test.ts`, not
   `src/lib/licenses.test.ts` (no such file). That file already parses
   `package.json` into `pkg`, so the new cases live there.
2. **Criterion 2 is false as written**: it asserts every other entry uses a
   caret range, but `onnxruntime-web` is also exact-pinned (`1.21.0`, no
   stated rationale in `licenses.ts`). Implemented the intent instead: the
   set of exact-pinned dependencies is pinned to exactly
   `{@imgly/background-removal, onnxruntime-web}`; every other dependency
   and devDependency must match a caret range. Caret-ing either pin, or
   adding a third exact pin, fails loudly and forces a conscious edit here.

Criterion 1 kept verbatim: `@imgly/background-removal` matches
`/^\d+\.\d+\.\d+$/`, and its `it` title states the reason (CDN chunks must
match the wasm). Criterion 4 kept: nothing imports or asserts about
`AGPL_DECISION`; `AGPL_DECISION`, `NOTICE` and the licences panel untouched.

## Verification

- `npx vitest run src/components/ui/licenses.test.ts` → 30 passed (28 + 2 new).
- Mutation: rewriting `package.json`'s imgly range to `^1.7.0` fails both
  new tests (2 failed, 28 passed); `package.json` restored via
  `git checkout` (byte-identical, verified by grep + green re-run).
- Typecheck + lint on this commit.
