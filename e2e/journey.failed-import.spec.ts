import { expect, test } from './fixtures'

/**
 * A corrupt file dropped on the import screen (IMP-029): the failure is
 * named (cause + next step) in a polite live region, the screen stays
 * usable, and re-selecting a good file right after works — the failure
 * never wedges the importer into a silent dead end.
 */

test.describe('a failed import', () => {
  test.beforeEach(async ({ goto, page }) => {
    await goto('/editor')
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
  })

  test('a corrupt file names the cause and the retry, then a sample loads', async ({
    page,
    readDoc,
    settle,
  }, testInfo) => {
    await page.getByRole('button', { name: /Drop an image here/ }).evaluate((zone) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File(['this is not an image'], 'broken.jpg', { type: 'image/jpeg' }))
      zone.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
      )
    })

    const status = page.getByRole('status').filter({ hasText: /corrupt or truncated/ })
    await expect(status).toBeVisible()
    await expect(status).toContainText('broken.jpg')
    await expect(status).toContainText('different copy')
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    const shot = await page.screenshot()
    await testInfo.attach('failed-import-corrupt', { body: shot, contentType: 'image/png' })

    // Retry is not wedged: a good selection right after loads normally.
    await page.getByRole('button', { name: /Sample 1/ }).click()
    await settle()
    expect((await readDoc()).source).not.toBeNull()
  })
})
