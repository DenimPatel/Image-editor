import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, readImageHeader } from './fixtures'

/**
 * Pasting an image from the clipboard (IMP-026).
 *
 * A real file's bytes are placed into a synthetic paste event's
 * clipboardData — the deterministic route in headless Chromium (a real
 * `navigator.clipboard.write` needs focus/permission heuristics that
 * vary by engine). The handler under test is the app's own window paste
 * listener, and the assertions are on `readDoc()`/canvas, so the path
 * exercised is the production one.
 */

const SAMPLE_1 = resolve(
  process.cwd(),
  'public/sample-images/pexels-cesar-o-neill-26650613-34630144.jpg',
)

test.describe('paste import', () => {
  test.beforeEach(async ({ goto, clearStorage }) => {
    await goto('/editor')
    await clearStorage()
  })

  test('pasting an image loads it as the document source', async ({ page, readDoc, settle }) => {
    const bytes = readFileSync(SAMPLE_1)
    const header = readImageHeader(bytes)
    await page.evaluate((data) => {
      const transfer = new DataTransfer()
      transfer.items.add(
        new File([new Uint8Array(data)], 'pasted-photo.jpg', { type: 'image/jpeg' }),
      )
      document.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer }),
      )
    }, Array.from(bytes))

    await expect
      .poll(
        async () => {
          try {
            return (await readDoc()).source?.name
          } catch {
            return null
          }
        },
        { timeout: 30_000 },
      )
      .toBe('pasted-photo')
    await settle()
    const doc = await readDoc()
    expect(doc.source?.width).toBe(header.width)
    expect(doc.source?.height).toBe(header.height)
  })

  test('pasting text with no image says so instead of swallowing it', async ({ page }) => {
    await page.evaluate(() => {
      const transfer = new DataTransfer()
      transfer.setData('text/plain', 'just some text')
      document.dispatchEvent(
        new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: transfer }),
      )
    })
    const status = page.getByRole('status').filter({ hasText: /not an image/ })
    await expect(status).toBeVisible()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
  })
})
