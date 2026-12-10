import { expect, test, readImageHeader } from './fixtures'

/**
 * Offline, the sample tiles say so instead of failing (IMP-015).
 *
 * The samples are fetched by URL, so offline a tap used to start a load
 * that could only fail, surfacing later as an unexplained dead end. The
 * tiles now carry `aria-disabled` with the offline banner as their
 * description, activating one does nothing, and coming back online
 * re-enables them without a reload.
 */

test.describe('the import screen offline', () => {
  test.beforeEach(async ({ page, goto, clearStorage }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
  })

  test('tiles disable with the banner as their description, and recover online', async ({
    page,
    context,
  }, testInfo) => {
    const tile = page.getByRole('button', { name: /Sample 1/ })
    await expect(tile).toBeVisible()
    await expect(tile).not.toHaveAttribute('aria-disabled', 'true')
    const urlBefore = page.url()

    await context.setOffline(true)
    const banner = page.getByRole('status', { name: 'Connection status' })
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('The bundled sample photos will need a connection')
    await expect(tile).toHaveAttribute('aria-disabled', 'true')
    await expect(tile).toHaveAttribute('aria-describedby', 'offline-status')

    // Activating the tile changes nothing: same URL, same screen. A pointer
    // delivers the click to an `aria-disabled` button (only Playwright's
    // actionability refuses it), so dispatch the click the browser would
    // deliver and assert our handler swallows it.
    await tile.dispatchEvent('click')
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    expect(page.url()).toBe(urlBefore)
    const shot = await page.screenshot()
    expect(readImageHeader(shot).format).toBe('png')
    await testInfo.attach('offline-import', { body: shot, contentType: 'image/png' })

    await context.setOffline(false)
    await expect(banner).toHaveCount(0)
    await expect(tile).not.toHaveAttribute('aria-disabled', 'true')
  })
})

test.describe('a full session offline (IMP-034)', () => {
  test('mid-edit and export keep working, recovery needs no reload, nothing errors', async ({
    page,
    goto,
    clearStorage,
    context,
    loadSample,
    openTool,
    readDoc,
    settle,
  }, testInfo) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('favicon')) {
        consoleErrors.push(message.text())
      }
    })

    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()

    await context.setOffline(true)
    const banner = page.getByRole('status', { name: 'Connection status' })
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('Your photo and every edit will work offline')

    // Mid-edit still works: the editor is local end to end.
    const panel = await openTool('Adjust')
    const exposure = panel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeGreaterThan(0)

    // Export still works: encoding is local, the download lands.
    await page.keyboard.press('e')
    await settle()
    const downloadPromise = page.waitForEvent('download')
    await page
      .getByRole('dialog', { name: 'Export' })
      .getByRole('button', { name: /^Download/ })
      .click()
    await downloadPromise
    await settle()

    // Recovery without a reload: banner clears, editing continues.
    await context.setOffline(false)
    await expect(banner).toHaveCount(0)
    await page.keyboard.press('Escape')
    await settle()
    await page.keyboard.press('a')
    await settle()
    await exposure.focus()
    await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeGreaterThan(0.1)

    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
    const shot = await page.screenshot({ fullPage: true })
    await testInfo.attach('offline-session-recovered', { body: shot, contentType: 'image/png' })
  })
})
