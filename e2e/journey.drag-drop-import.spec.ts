import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, readImageHeader } from './fixtures'

/**
 * Dragging a real image file onto the import surface (IMP-026).
 *
 * The dropped bytes are the shipped Sample 1 JPEG read from disk, so the
 * assertions compare the document against the file's own header — the
 * same bytes in, the same dimensions out, never a fixture-invented size.
 */

const SAMPLE_1 = resolve(
  process.cwd(),
  'public/sample-images/pexels-cesar-o-neill-26650613-34630144.jpg',
)

async function dropFile(
  page: import('@playwright/test').Page,
  target: 'dropzone' | 'window',
  filename: string,
) {
  const bytes = readFileSync(SAMPLE_1)
  const file = {
    name: filename,
    type: 'image/jpeg',
    data: Array.from(bytes),
  }
  if (target === 'dropzone') {
    await page.getByRole('button', { name: /Drop an image here/ }).evaluate((zone, f) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File([new Uint8Array(f.data)], f.name, { type: f.type }))
      zone.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
      )
    }, file)
  } else {
    await page.evaluate((f) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File([new Uint8Array(f.data)], f.name, { type: f.type }))
      document.body.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
      )
    }, file)
  }
}

test.describe('drag and drop import', () => {
  test.beforeEach(async ({ goto, clearStorage }) => {
    await goto('/editor')
    await clearStorage()
  })

  test('dropping a real JPEG on the drop zone loads it as the document source', async ({
    page,
    readDoc,
    settle,
  }) => {
    const dropped = readImageHeader(readFileSync(SAMPLE_1))
    await dropFile(page, 'dropzone', 'dropped-photo.jpg')
    await expect
      .poll(async () => {
        try {
          return (await readDoc()).source?.name
        } catch {
          return null
        }
      })
      .toBe('dropped-photo')
    await settle()
    const doc = await readDoc()
    expect(doc.source?.width).toBe(dropped.width)
    expect(doc.source?.height).toBe(dropped.height)
  })

  test('dropping on the window outside the drop zone navigates nowhere and loads nothing', async ({
    page,
  }) => {
    await dropFile(page, 'window', 'dropped-photo.jpg')
    await page.waitForTimeout(800)
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await expect(page.locator('canvas.ie-canvas-el')).toHaveCount(0)
  })
})
