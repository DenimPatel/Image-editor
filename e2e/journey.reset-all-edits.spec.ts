import { expect, test } from './fixtures'
import { markBackgroundRemoved } from './store'

/**
 * Reset all edits after a background removal (IMP-003, clause 3).
 *
 * Removing a background replaces the working photo with the cut-out, so
 * the original pixels no longer exist for reset to restore. The honest
 * reset therefore clears every edit *except* the removal — and says so
 * on the menu row itself. This journey drives a synthetic cut-out (no
 * model download): Reset clears the exposure edit, keeps
 * `background.removed` and the same source asset, and one Undo brings
 * the exposure back.
 */

test.describe('reset after removing a background', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('Reset clears edits, keeps the cut-out, and says so on the row', async ({
    page,
    readDoc,
    settle,
  }) => {
    await markBackgroundRemoved(page)
    await settle()
    const removed = await readDoc()
    expect(removed.background.removed).toBe(true)
    expect(removed.adjust.exposure).toBeCloseTo(0.5, 5)
    const cutoutAssetId = removed.source?.assetId

    await page.getByRole('button', { name: 'More options' }).click()
    const resetRow = page.getByRole('menuitem', { name: /Reset all edits/ })
    await expect(resetRow).toBeVisible()
    const descriptionId = await resetRow.getAttribute('aria-describedby')
    expect(descriptionId).toBeTruthy()
    await expect(page.locator(`[id="${descriptionId}"]`)).toContainText(
      'removed background stays removed',
    )

    await resetRow.click()
    await settle()
    const reset = await readDoc()
    expect(reset.adjust.exposure).toBe(0)
    expect(reset.background.removed).toBe(true)
    expect(reset.source?.assetId).toBe(cutoutAssetId)

    await page.getByRole('button', { name: 'Undo' }).click()
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.5, 5)
  })
})
