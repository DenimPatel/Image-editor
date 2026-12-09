# IMP-080 — Test crc32.ts, delete the duplicate in dpi.test.ts

Outcome: DONE attempt 1.

- New `src/lib/metadata/crc32.test.ts` (5 tests): standard check vector
  `"123456789" -> 0xCBF43926`; empty input -> 0; single zero byte ->
  0xD202EF8D and four zero bytes -> 0x2144DF1C; non-ASCII UTF-8
  (`héllo` -> 0x9E3B8236 with its exact 6-byte encoding asserted, `日本語`
  -> 0xA80B52E5); pangram -> 0x414FA339. All expected values computed
  independently with Python `binascii.crc32` before writing the test.
- `src/lib/metadata/dpi.test.ts`: 19-line local CRC table + local `crc32`
  deleted; now imports `crc32` from `./crc32` (the module `png.ts` uses).
  Existing dpi assertions and test count unchanged (8 tests).
  `grep 0xedb88320 src/lib/metadata/dpi.test.ts` returns nothing.

Verification:
- `npx vitest run src/lib/metadata/crc32.test.ts src/lib/metadata/dpi.test.ts`
  → 13 passed.
- Mutation (criterion 4): changing the polynomial in `crc32.ts` from
  `0xedb88320` to `0xedb88321` fails 4 of 5 crc32 tests (the empty-input
  case correctly still passes); file then restored.
- Typecheck + lint run on this commit.
