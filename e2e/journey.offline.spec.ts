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
