# IMP-083 — Machine-checked untested-module registry

Outcome: DONE attempt 1.

## Registry

`src/testing/testRegistry.ts` — 70 `{module, reason}` entries (the recon's
47 is stale; the count was produced by walking `src/**` for `*.{ts,tsx}`
excluding `*.test.*`, `*.d.ts`, `main.tsx`, `vite-env.d.ts` and keeping
modules with no sibling test). The nine named `src/gl` modules are in it,
each with a specific reason (direct tests are IMP-099/IMP-100); test
doubles, type-only modules and the icon set carry their honest reasons.

`docs/FEATURES.md` §6 now states the registry length (70, dated
2026-12-09) and the command that reads it, replacing prose maintenance.

## Test (`src/testing/testRegistry.test.ts`, 6 cases)

Walks `src/` with `node:fs` and asserts both directions plus hygiene:
every entry's file exists and has no sibling test; every untested module
found is registered (failure message prints registry + actual lengths);
reasons non-empty, no duplicates, sorted; no excluded kinds; the nine GL
names present.

## Verification

- `npx vitest run src/testing/testRegistry.test.ts` → 6 passed.
- Probe 1 (spec's method): added `src/lib/__probe.ts` with no test →
  coverage case fails; deleted, green again.
- Probe 2 (reverse): added a sibling `src/gl/quad.test.ts` for a
  registered module → "genuinely has no sibling" fails; deleted.
- Typecheck + lint clean (two typing fixes: `Dirent.isFile` narrowing and
  ES2020 `replaceAll` avoided).
