# IMP-100 — Unit tests for texture, framebuffer, luts, pass-colors, pixel-scale, quad

Outcome: DONE attempt 1.

- `texture.test.ts` (11): allocate path asserted on recorded calls —
  scratch unit, 6-arg source upload, pixel-store triple, filter/wrap
  parameters per options matrix (nearest/repeat/mipmaps/flipY), solid
  and LUT/field sized uploads with exact format/dims/alignment restore,
  uncreatable texture throws, dispose deletes and ignores null.
  (There is no resize API on texture.ts; the resize/no-op case is the
  pool reuse in framebuffer below.)
- `framebuffer.test.ts` (8): format resolution; RGBA8 and RGBA16F/
  HALF_FLOAT alloc pairing; scratch-unit fill + attachment recorded +
  unit restored; release→acquire same-size reuse (no new upload) vs
  new-size allocation; `clear()` deletes only pooled targets; allocation
  failure throws. `SingleChannelPool` R8/RED + reuse + clear.
- `luts.test.ts` (6): URL naming; fetch→decode with strip limits →
  cache (second load: no fetch); concurrent-load dedup; unknown look /
  HTTP 404 → typed `LutLoadError` with status + recorded failure, decode
  never called; decode failure wrapped with null status and retry
  succeeds; `clearLutCache` closes bitmaps and forgets failures.
  `decodeImageBlob` is module-mocked; fetch is stubbed — no network.
- `pass-colors.test.ts` (16): hex table (#rgb, #rrggbb, no-#, mixed
  case) and neutral fallback for named/transparent/invalid, custom
  fallback honoured.
- `pixel-scale.test.ts` (10): longEdge, scale 1 at/below cap, 1.5/2/3
  above, save-data edge.
- `quad.test.ts` (3): triangle upload bytes, attrib setup, VAO
  bind/unbind sequencing, uncreatable VAO throws, draw binds/draws/
  unbinds.

Fake extensions (additive recordings only; `reset()` clears them):
texImage2D arg lists, texParameteri (target dropped), pixelStorei,
activeTexture units, deleted texture/framebuffer lists, framebuffer
attachments, VAO binds, bufferData/attrib/enable calls. One signature
fix: the fake's `texParameteri` took (pname, value); real calls are
(target, pname, value) — recording now follows the real signature.

Registry: last six GL entries removed (66 → 60, docs updated); the
named-GL test now asserts none of the nine remain. Mutation: breaking
pool reuse fails its test. All `src/gl` suites + registry green;
typecheck + lint clean.
