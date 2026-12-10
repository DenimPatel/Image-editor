# Batch 9 verification — IMP-034, IMP-052, IMP-017 (+ sweep fix)

Independent verifier (fresh subagent, read-only), 2026-12-10. All three
items PASS; the sweep fix PASSes. Evidence highlights:

- **IMP-034 PASS** (Chromium): `journey.offline.spec.ts` case loads online,
  goes offline, edits + exports, recovers without reload, zero page errors
  and zero non-favicon console errors. WebKit leg not runnable locally.
- **IMP-052 PASS** for its stated scope: `useScrollFade` is real shared
  production code driving BottomSheet and the Appearance body; e2e asserts
  fade opacity mid/bottom, Icon size in box, reopen scrollTop 0. Caveats:
  HelpOverlay deliberately keeps its own sticky fades (documented in the
  hook and the impl report), and one older appearance case fails locally —
  see discrepancy 2.
- **IMP-017 PASS**: toast path removed from Editor; panel is a real dialog
  with focus/Escape/outside/close; live-store facts asserted against
  `readDoc()` in e2e; colour-space chain `readJpegColorSpace` →
  `readTiffColorSpace` present; `aria-expanded` only on rows that define it;
  no-toast criterion asserted in `EditorTopBar.test.tsx`.
- **Sweep fix `3e4e1be` PASS**: `--ie-ink-soft` is declared in tokens.css;
  paste handler guards `data.types`.
- Cross-cutting: targeted unit 65 passed; `npm run lint` and
  `npm run typecheck` clean; fresh counts match the refreshed docs exactly
  (3473/188 unit, 849/60 e2e, registry 60, pages coverage
  71.1/55.7/64.1/70.0, overall 92.5/90.1/89.8/83.3).

Discrepancies recorded (none block batch 9):

1. Docs counts were uncommitted at verification time — committed with the
   sweep-9 record.
2. **Pre-existing local e2e failure** (not batch 9): `journey.appearance.spec.ts`
   "keeps Reset to defaults above the fold at 390px" measures bottom 863 >
   844 viewport. Reproduced identically at pre-IMP-052 commit `0266c57` in a
   temp worktree, so it predates this batch; needs its own look (real
   overflow vs local font metrics) before anyone trusts that case locally.
3. WebKit remains unverified on this machine (no executable in the local
   Playwright cache); all e2e evidence is Chromium.
4. Minor wording drifts: IMP-052's HelpOverlay exclusion vs its original
   title; IMP-017 verification-method locator says button, ships menuitem;
   IMP-034 console assertion excludes favicon errors.
