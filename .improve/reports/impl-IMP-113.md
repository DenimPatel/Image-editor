# IMP-113 — Labelled edit-history timeline from the pure history engine

Outcome: DONE attempt 1.

- `history.ts`: pure `jumpTo(history, index)` over
  `[...past, present, ...future]` — restores the target as one undoable
  step (pre-jump present pushed through the same capped `pushPast`), so a
  single Undo after a jump returns to where the user was. No-op at the
  current/out-of-range index; `docStore.jumpToHistory` + action wrapper
  carry it (invariant 6: the panel holds no mutating store reference).
- `src/lib/historyLabels.ts`: `describeEdit(before, after)` names the
  first changed section in priority order (source → layers ± → masks →
  crop/orientation → perspective → straighten → curves → hsl → look →
  adjust → …). Orientation is checked before perspective because a
  quarter-turn remaps perspective corners too — found via the e2e, which
  initially labelled the rotate step "Perspective".
- `HistoryPanel`: "Edit history" row in the More menu (new `HistoryGlyph`)
  opens a dialog listing `Original` + one row per step, oldest first,
  current marked (`aria-current` + label suffix), focus on the current
  row, Escape/outside-click dismissal like PresetPopover. Rows activate
  `jumpToHistory` and close. Registered in the untested-module registry
  (61 entries) — covered by e2e + engine tests, no unit sibling.

Verification:
- `historyLabels.test.ts` (6) + `history.test.ts` jumpTo cases (3):
  jump-to-oldest then one `undo()` returns to the pre-jump present;
  no-op indexes; cap preserved.
- `journey.history-panel.spec.ts` (chromium): exposure + rotate + Portra
  → rows Original/Adjustments/Crop/Look (current) → jump to Adjustments →
  `readDoc()` shows only exposure → one Undo restores all three.
- Mutation: jump without pushing the present fails the e2e round-trip.
- TopBar menu tests updated (row + roving indices); typecheck + lint clean.
