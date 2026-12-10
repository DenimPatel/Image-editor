import { expect, test } from './fixtures'

// IMP-017: "Photo details" used to raise a toast ("4032×3024 source · 3
// layers") that vanished after 3.2 s — reference data in the one container
// designed to disappear. It is now a disclosure: the More-menu row toggles
// a persistent dialog whose contents are read from the live document.
test.describe('the Photo details disclosure (IMP-017)', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('opens from the More menu showing the document facts, and reports its state', async ({
    page,
    readDoc,
    settle,
  }, testInfo) => {
    const doc = await readDoc()
    const src = doc.source
    expect(src).not.toBeNull()

    await page.getByRole('button', { name: 'More options' }).click()
    const row = page.getByRole('menuitem', { name: 'Photo details' })
    await expect(row).toBeVisible()
    // Closed panel, collapsed row.
    await expect(row).toHaveAttribute('aria-expanded', 'false')
    await row.click()
    await settle()

    const panel = page.getByRole('dialog', { name: 'Photo details' })
    await expect(panel).toBeVisible()
    // Contents asserted against the live store document, not copied values.
    await expect(panel).toContainText(`${src?.width} × ${src?.height}`)
    await expect(panel).toContainText('JPEG')
    const layerWord = doc.layers.length === 1 ? 'layer' : 'layers'
    await expect(panel).toContainText(`${doc.layers.length} ${layerWord}`)
    // The held source bytes give a real file size, and the colour-space row
    // carries one of the honest labels (the sample's EXIF may or may not
    // record one).
    await expect(panel.getByText(/^\d+(\.\d+)? (B|KB|MB)$/)).toBeVisible()
    await expect(
      panel.getByText(/^(sRGB|Uncalibrated \(often wide-gamut\)|Not recorded|Code \d+)$/),
    ).toBeVisible()

    const shot = await page.screenshot({ fullPage: true })
    await testInfo.attach('photo-details-open', { body: shot, contentType: 'image/png' })

    // While the panel is open, its menu row reports expanded — reopening the
    // menu is how a keyboard user finds the toggle again.
    await page.getByRole('button', { name: 'More options' }).click()
    const openRow = page.getByRole('menuitem', { name: 'Photo details' })
    await expect(openRow).toHaveAttribute('aria-expanded', 'true')

    // Toggling the row again closes the panel.
    await openRow.click()
    await settle()
    await expect(panel).toHaveCount(0)
  })

  test('dismisses by keyboard and reopens with the same facts', async ({
    page,
    readDoc,
    settle,
  }) => {
    const doc = await readDoc()
    const src = doc.source
    expect(src).not.toBeNull()

    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'Photo details' }).click()
    await settle()
    const panel = page.getByRole('dialog', { name: 'Photo details' })
    await expect(panel).toBeVisible()

    // Focus lands in the dialog on open, and Escape dismisses it.
    await expect(panel).toBeFocused()
    await page.keyboard.press('Escape')
    await settle()
    await expect(panel).toHaveCount(0)

    // Opening again after closing shows the same live facts — the thing a
    // toast could never do a second time.
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'Photo details' }).click()
    await settle()
    await expect(panel).toBeVisible()
    await expect(panel).toContainText(`${src?.width} × ${src?.height}`)
    await expect(panel).toContainText('JPEG')
  })
})
