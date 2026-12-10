# IMP-138 — One keyboard-only pass from import to download

Outcome: DONE attempt 1.

`e2e/journey.keyboard-journey.spec.ts` drives the whole sequence with
`keyboard.press` and Tab only (no `page.mouse`, no locator `.click()` —
greppable in the file):

1. Tab to the Sample 1 tile on the import screen, Enter to load it.
2. `a` opens Adjust; Tab to the Exposure **slider** (role-targeted — the
   Exposure chip shares the name and stops an early Tab search);
   PageUp moves exposure to +0.1 (`readDoc()`).
3. Ctrl+Z → 0, Ctrl+Shift+Z → +0.1 (the app's actual redo chord; there
   is no Ctrl+Y binding — found by living the journey).
4. Escape closes Adjust; `e` opens Export; Tab to Download; Enter.
5. Download bytes decoded via `readImageHeader` and matched against the
   document's output format.

The case is gated by the standing `FULL_TAB_NAVIGATION` annotation for
WebKit (criterion 3's named-skip branch): locally the WebKit browser is
not installed, so the annotated-skip path is code-identical to the
IMP-102 sites whose annotations were verified in report JSON; CI
installs WebKit and will show the annotation there. Chromium passes
(and fails under the shortcuts-off mutation).

Counts refreshed in the same pass: e2e 770/51 → **774/52** (`--list`
tail recorded); unit unchanged 3421/182. Case title quoted in
`docs/FEATURES.md` D8-F05.
