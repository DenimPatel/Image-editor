# IMP-140 — Stop the fixed "Recent problems" panel from covering the crop handles on mobile

Outcome: DONE attempt 1.

Two occluders were measured at 390×844, and both are fixed:

1. **The error panel itself.** It is now collapsed by default at every
   width: the head row (caption + Delete these) always shows; the list
   opens only on hover or `:focus-within`, so reading and clearing stay
   keyboard-reachable. At ≤640px it is also narrower (300px cap) and
   click-through except for its own controls, and right-aligned at
   desktop widths instead of centred over the canvas's top handle.
2. **The Compare/Blink/Split toggle row** (probed during this item):
   three labelled pills span ~300px from the top-left and covered the
   `n` handle's centre outright. At ≤480px the toggles are icon-only
   (labels clipped, names preserved in the accessibility tree) —
   ~130px total, clear of the handle.

The `dismissErrorLog()` workaround in IMP-041's e2e case is removed
(helper and call); that case passes unmodified in intent on Chromium.

Verification:
- New e2e (chromium, 390×844): transactions broken after load so the
  panel is up; `elementFromPoint` at Crop n/e/w handle centres returns
  the handle with the panel present; Delete button visible collapsed;
  focusing it expands the list. Mutation (click-through removed) fails
  the case.
- Full `journey.crop.spec.ts` + compare + crop-preview chromium green
  (15 passed); typecheck + lint clean.
- WebKit leg unverifiable locally (browser not installed); the
  collapsed panel removes the geometry the workaround existed for at
  every width, and the IMP-041 case no longer depends on clearing it.
