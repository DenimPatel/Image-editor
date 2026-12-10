# IMP-034 — e2e: the offline banner across a full session

Outcome: DONE attempt 1.

Test-only item; the app code already behaves this way. New case in
`e2e/journey.offline.spec.ts` (`a full session offline (IMP-034)`):

1. Load Sample 1 online, then `context.setOffline(true)` — banner
   (`role="status"`, name "Connection status") appears with the
   "Your photo and every edit will work offline" copy.
2. Mid-edit offline: Adjust exposure via keyboard changes `readDoc()`.
3. Export offline: Download fires and the download event lands.
4. Recovery without reload: `setOffline(false)` clears the banner,
   Escape + `a` reopen Adjust, a second edit still mutates the document.
5. `pageErrors` and non-favicon `consoleErrors` are both `[]`; the
   recovered state is attached as `offline-session-recovered`.

Verification:
- `npx playwright test e2e/journey.offline.spec.ts --project=chromium`
  — 2 passed (includes IMP-015's import-screen case).
- Mutation: banner copy in `src/lib/assets/network.ts` changed
  ("work offline" → "work online") — IMP-034 case fails; restored,
  case green again.
