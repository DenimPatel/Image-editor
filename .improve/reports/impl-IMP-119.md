# IMP-119 — Blink compare beside the hold-to-show toggle

Outcome: DONE attempt 1 (blink half only, per the spec's own split;
split view is IMP-134).

- `uiStore.blinkOn` (chrome only — no Doc field, no history) + a Blink
  button beside Compare announcing its interval in its accessible name
  ("Blink compare, alternating every 500 ms"). Unmount resets both
  compare flags.
- The loop derives the phase purely from elapsed time:
  `blinkPhaseAt(performance.now(), blinkOn)` folds into the existing
  `compareHeld` frame input, so no new render pass and no timer of any
  kind — while blink is on the loop re-arms itself (entry guard yields
  to blink; declined frames re-arm too).

Bug found by the e2e on first run: the re-armed frame died at the
`!dirty` entry guard after exactly one blink render (stuck on the
original phase). Fixed by exempting blink from that guard; the idle
loop test now asserts the loop is still armed after a phase flip.

Verification:
- `blinkPhaseAt` boundary tests; idle-loop blink test (frames keep
  requesting while on, zero `setInterval` calls, fully stopped when
  switched off, still armed across a phase flip); chrome-only test
  (toggle pushes no history, present reference unchanged).
- E2e (`journey.crop-preview.spec.ts`, chromium): exposure edit →
  Blink → painted grid leaves the edited frame within a period and
  returns within the next; switching off leaves it still. Screenshots
  attached for both phases.
- Typecheck + lint clean; parity suite untouched (no new pass).
