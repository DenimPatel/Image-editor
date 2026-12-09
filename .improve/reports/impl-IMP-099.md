# IMP-099 — Unit tests for src/gl/context.ts, program.ts and limits.ts

Outcome: DONE attempt 1.

- `src/gl/context.test.ts` (7 tests): fake-GL acquisition returns the same
  context; null return and throwing `getContext` both resolve `null`;
  the attribute set is asserted on the recorded call (straight-alpha,
  `preserveDrawingBuffer` default true / honoured false); context-loss
  handlers preventDefault on loss (restore requirement), forward both
  events, and detach cleanly.
- `src/gl/program.test.ts` (11 tests): compile success hands the shader
  its source; compile failure throws with the info log and deletes the
  shader; null info log falls back to "unknown"; uncreatable shader
  throws its own message; link success deletes both shaders; link
  failure throws (never returns an unusable program) and deletes the
  program; `ProgramCache` creates once per key, dispose deletes each
  once and empties, `forget()` drops without deleting (restore path).
- `src/gl/limits.test.ts` (18 tests): sanitize passthrough + per-field
  fallback (zero/negative/NaN/Infinity/missing); fit at/below/above the
  texture edge, renderbuffer-height clamp, area clamp, never-zero side;
  `exceedsRenderLimits` boundary; `renderTargetEdge` min-of-two ignoring
  canvas area; `planRender` single-tile and exact-coverage multi-tile.

Fake extension (minimal, defaults preserve every existing suite):
`FakeGl2` gained `shaderCompileOk`/`programLinkOk`/info-log fields and a
`deletedShaders` recording. All `src/gl` suites: 229 passed.

Registry: context/program/limits entries removed (69 → 66, docs count
updated); the registry test's named-GL list shrank to the remaining six.

Verification: mutation disabling the LINK_STATUS check fails the
link-failure test. Typecheck + lint clean. The real-driver gate remains
`e2e/shader-compile.spec.ts` (not replaced by these jsdom tests).
