import { expect, test } from './fixtures'

/**
 * Presets: apply, compose, save, re-apply, delete (IMP-023).
 *
 * Both halves of the creative lever, judged on `readDoc()` and on the
 * persisted list surviving a reload — never on thumbnail pixels. Looks
 * are located by their accessible names from `LUT_PRESETS`, never by
 * thumbnail `src`.
 */

test.describe('preset apply, compose and delete', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, persistedDoc, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
    // The session must be IN IndexedDB before any reload in this file can
    // offer it back; settle() waits for paints, not for the autosave debounce.
    await expect.poll(async () => (await persistedDoc()).source?.assetId).toBeTruthy()
  })

  test('applying looks composes over adjustments, undoes one step at a time', async ({
    page,
    openTool,
    readDoc,
    settle,
  }) => {
    const adjust = await openTool('Adjust')
    const exposure = adjust.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    await page.keyboard.press('PageUp')
    await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.2, 5)

    const looks = await openTool('Looks')
    await looks.getByRole('button', { name: 'Portra' }).click()
    await settle()
    let doc = await readDoc()
    expect(doc.look.id).toBe('kodak-portra')
    // Composition: the adjustment made before the look survives it.
    expect(doc.adjust.exposure).toBeCloseTo(0.2, 5)

    await looks.getByRole('button', { name: 'Noir' }).click()
    await settle()
    doc = await readDoc()
    expect(doc.look.id).toBe('noir')
    expect(doc.adjust.exposure).toBeCloseTo(0.2, 5)

    // A bundled look says it cannot be deleted, in its description.
    const portra = looks.getByRole('button', { name: 'Portra' })
    const describedBy = await portra.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    await expect(page.locator(`[id="${describedBy}"]`)).toContainText('cannot be deleted')

    await page.getByRole('button', { name: 'Undo' }).click()
    await settle()
    expect((await readDoc()).look.id).toBe('kodak-portra')
    await page.getByRole('button', { name: 'Undo' }).click()
    await settle()
    doc = await readDoc()
    expect(doc.look.id).not.toBe('kodak-portra')
    expect(doc.adjust.exposure).toBeCloseTo(0.2, 5)
  })

  test('a user preset saves, applies, deletes after confirming, and stays deleted', async ({
    page,
    openTool,
    readDoc,
    settle,
  }) => {
    const adjust = await openTool('Adjust')
    const exposure = adjust.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('PageUp')
    await settle()

    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: /Save preset/ }).click()
    await page.getByLabel('Preset name').fill('Warm evening')
    await page.getByRole('button', { name: 'Save preset' }).click()
    await settle()
    await expect(page.getByText('Saved “Warm evening”')).toBeVisible()

    // Move away, then apply the preset back.
    await exposure.focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('PageDown')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0, 5)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: /Save preset/ }).click()
    await page.getByRole('button', { name: 'Warm evening', exact: true }).click()
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.3, 5)

    // Delete asks first, then removes the row for good.
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: /Save preset/ }).click()
    await page.getByRole('button', { name: 'Delete Warm evening' }).click()
    await expect(page.getByText('Delete “Warm evening”?')).toBeVisible()
    await page.getByRole('button', { name: 'Delete preset' }).click()
    await settle()
    await expect(page.getByText('Deleted “Warm evening”')).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await expect(page.getByText('Continue editing?')).toBeVisible()
    // Back into the editor (the preset popover lives in its top bar), then
    // confirm the deleted preset did not resurrect.
    await page.getByRole('button', { name: 'Resume' }).click()
    await settle()
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: /Save preset/ }).click()
    await expect(page.getByRole('button', { name: 'Warm evening' })).toHaveCount(0)
  })
})
