import { expect, test } from './fixtures'

// IMP-012: the crash screen must say what its destructive way out costs,
// keep the crash reason somewhere copyable, and leave the document intact
// when the user does not take it. Two surfaces exist: the route-level
// RouteError (labelled Start over + IMP-002 confirmation — pinned by
// RouteError.test.tsx and router.test.tsx, unreachable from a browser
// without a route throw) and the root boundary, reached here through the
// dev-only `?crash=1` trigger (CrashOnPurpose). This case drives the
// reachable one end to end.
test.describe('crash recovery (IMP-012)', () => {
  test('a deliberate crash shows its reason, offers non-destructive ways out, and the work survives', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    settle,
    readDoc,
    persistedDoc,
    openTool,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()

    // An edit worth losing, so "unchanged" below means something.
    const panel = await openTool('Adjust')
    await panel.getByRole('slider', { name: 'Exposure' }).focus()
    await page.keyboard.press('PageUp')
    await settle()
    const before = await readDoc()
    // The autosave is debounced: wait until the edit is actually stored, or
    // the crash below races the flush and there is nothing to resume.
    await expect
      .poll(async () => JSON.stringify(await persistedDoc()) === JSON.stringify(before))
      .toBe(true)

    // The genuine crash surface: a render-time throw at the root boundary.
    await goto('/editor?crash=1')
    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()

    // Criterion 3: the reason is on screen, expandable and copyable —
    // Start over is not the only thing on offer (Reload / Try again are).
    await page.getByText('Technical details', { exact: true }).click()
    // Exact: the diagnostics report below quotes the same crash repeatedly.
    await expect(
      page.getByText('Error: Deliberate test crash (?crash=1)', { exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()

    // Recovery the honest way: load the editor again without the trigger.
    // The stored session is offered for resume; taking it brings back the
    // document that was behind the crash.
    await goto('/editor')
    await expect(page.getByText('Continue editing?')).toBeVisible()
    await page.getByRole('button', { name: 'Resume', exact: true }).click()
    await settle()
    await expect(page.getByRole('img', { name: 'Photo canvas' })).toBeVisible()
    await expect
      .poll(async () => JSON.stringify(await readDoc()) === JSON.stringify(before))
      .toBe(true)
  })
})
