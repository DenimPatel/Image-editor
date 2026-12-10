# IMP-049 — Make Stepper announce its value and associate its label

Outcome: DONE attempt 1.

- The field wrapper is now `role="group"` named by the visible label
  (`aria-labelledby` → label span `id`, via `useId`).
- The value span carries `role="status"` (implicitly polite): pressing
  Increase/Decrease Width is now announced by name+value instead of
  moving a number silently. Button names and keyboard reachability
  unchanged.
- New `Stepper.test.tsx` (first test for this component): group name
  equals the visible label; Increase then Decrease updates the live
  region's text to the incremented/decremented value.

Verification: suite 2 passed; mutation (status role removed) fails the
live-region case. Typecheck + lint clean. jsdom asserts live-region
text directly, so no browser confirmation was needed for this fix.
