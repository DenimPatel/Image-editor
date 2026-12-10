# IMP-122 — A returning visitor meets their session before the orientation

Outcome: DONE attempt 1.

- Pure order decision in `resumeSummary.ts`:
  `firstScreenOrder(hasResumableSession)` → `'resume' | 'orientation'`,
  unit-tested both ways.
- `Onboarding` accepts `deferToResume`: with a resumable session present
  it does not auto-open (and stands down without marking seen if the
  async session load lands while it is open — a manual trigger click is
  tracked separately so the deferral never fights the visitor's own
  request to read it). The trigger stays rendered throughout, so the
  orientation remains one click away, unanswered.
- `ImportScreen` wires the decision from its existing `resume` prop
  presence; dismissal remains the existing per-visitor localStorage
  record (chrome only — no Doc field, no appearance setting).
- Copy unchanged in substance (criterion 5): the orientation still
  states edits are undoable and what Reset does, exception included
  (IMP-003).

Verification:
- Unit: order decision both branches; deferral keeps panel closed,
  trigger reachable, marker unmarked, manual open survives.
- E2e (`journey.onboarding.spec.ts`): session seeded + marker cleared +
  reload → resume card visible, orientation absent, trigger visible →
  trigger opens it. Mutation (deferral disabled): fails.
- D8-F21's test was checked before implementing: it asserts the card's
  contents, not its ordering against the orientation — the item was not
  already covered.
- Typecheck + lint clean.
