# IMP-085 — Validate the SPA-redirect target read from sessionStorage

Outcome: DONE attempt 1.

## Findings

- Neither shim is generated: no `scripts/*.mjs` or appearance generator
  references `sessionStorage.redirect` (the appearance bootstrap guard in
  `appearance.test.ts` still passes untouched). Hand-editing both HTML
  files is the correct move; `npm run assets:check` exits 0 after the edit
  (404.html is not a catalogue asset; its budget cap is 1 MB).
- App base is `/Image-editor/` (`vite.config.ts`).

## Changes

- `public/404.html`: stores `l.pathname + l.search + l.hash` instead of
  `l.href`.
- `index.html` reader: named `acceptableRedirect(value)` predicate with a
  comment stating why (same-origin data, still a navigation target).
  Accepts in-base paths and legacy absolute same-origin URLs under the
  base (`/Image-editor` itself included); discards everything else,
  including cross-origin URLs whose path happens to match.
- New `src/lib/spaRedirect.test.ts` (6 tests): extracts the shipped reader
  script from `index.html` and executes it against fake
  sessionStorage/location/history (appearance-test precedent), asserting
  `replaceState` behaviour for in-base path, legacy absolute URL,
  out-of-base path, cross-origin URL, empty and missing values; plus a
  writer/reader key-and-format agreement check on `public/404.html`.

## Verification

- `spaRedirect.test.ts` + `appearance.test.ts`: 101 passed.
- Mutation: removing `acceptableRedirect(redirect) &&` from the reader
  fails the two discard tests; restored and re-verified.
- Typecheck, lint (clean, zero warnings after removing an unused
  directive), `prettier --check` on both HTML files, `assets:check` exit 0.
