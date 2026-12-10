# IMP-059 — Make the "Auto tone" description reachable without hover

Outcome: DONE attempt 1.

- Auto tone's explanation moved from `title` (touch-unreachable, keyboard-
  unreliable) to a real accessible description: `aria-describedby`
  pointing at a visually-hidden sibling span
  (`.srOnly` added to the tools stylesheet — clipped, not `display:none`,
  so it stays in the accessibility tree). The text is unchanged in substance
  (what it sets, what it leaves alone, overwrite behaviour) and now reads
  identically for pointer, keyboard and screen-reader users. The `title`
  attribute is gone, so nothing announces twice.
- Existing title assertions in `AdjustPanel.test.tsx` now read the
  description target; a new case asserts the button has no `title`, the
  description resolves non-empty, and the span carries `srOnly`.

Verification:
- Unit: 18 passed in AdjustPanel.test (mutation: unwiring
  `aria-describedby` fails 3), typecheck + lint clean.
- E2e (`journey.adjust-legibility.spec.ts`): at 1280×800 and 390×844 the
  Auto tone button's description target exists, is non-empty, and names
  the whole-photo analysis; `title` is null.
