import { expect, test } from './fixtures'

/**
 * Changing the image mid-session (IMP-019).
 *
 * The journey the owner actually takes: load image A, edit it, decide you
 * wanted image B instead, and get back to an import screen without the
 * old document leaking into the new one. Nothing else in the suite
 * exercised leaving a document for another — which is how the singleton
 * store behaviour went uncaught before IMP-001.
 *
 * Both routes to the change are driven: the More-menu "New image" action
 * (with its confirmation) and a full reload after editing B, which must
 * resume B — never resurrect A.
 */

test.describe('changing the image', () => {
  test.beforeEach(async ({ page, goto, clearStorage, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    // Poll the canvas element for the decode instead of the fixture's 10s
    // canvas wait: a 34MP decode under machine load can pass it while still
    // loading, and polling `readDoc()` itself throws until the source lands.
    await page.getByRole('button', { name: /^Sample 1\b/ }).click()
    await expect
      .poll(async () => page.locator('canvas.ie-canvas-el').count(), { timeout: 30_000 })
      .toBeGreaterThan(0)
    await settle()
  })

  test('load A, edit, start a new image, load B: B is the document, the A edit is gone', async ({
    page,
    openTool,
    readDoc,
    persistedDoc,
    settle,
  }) => {
    const adjust = await openTool('Adjust')
    const exposure = adjust.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('PageUp')
    await settle()
    const a = await readDoc()
    expect(a.adjust.exposure).toBeCloseTo(0.3, 5)
    const assetA = a.source?.assetId

    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'New image' }).click()
    await expect(page.getByText('Start a new image?')).toBeVisible()
    await page.getByRole('button', { name: 'Start new image' }).click()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()

    // The fixture's own canvas wait is 10s; a 39MP decode under machine load
    // can pass that while still loading, so poll the store for the swap.
    await page.getByRole('button', { name: /^Sample 2\b/ }).click()
    await expect
      .poll(
        async () => {
          try {
            const id = (await readDoc()).source?.assetId
            return id && id !== assetA ? id : null
          } catch {
            return null
          }
        },
        { timeout: 30_000 },
      )
      .toBeTruthy()
    await settle()
    const b = await readDoc()
    expect(b.source?.assetId).not.toBe(assetA)
    expect(b.adjust.exposure).toBeCloseTo(0, 5)
    expect((await persistedDoc()).source?.assetId).toBe(b.source?.assetId)

    // Edit B, reload the whole page: the resume offer is B's session.
    await page.keyboard.press('a')
    await settle()
    const exposureB = page.getByRole('slider', { name: 'Exposure' })
    await exposureB.focus()
    await page.keyboard.press('PageUp')
    await settle()
    await expect.poll(async () => (await readDoc()).adjust.exposure).toBeCloseTo(0.1, 5)
    // The session must be IN IndexedDB before the reload can offer it back:
    // settle() waits for paints, not for the autosave debounce.
    await expect.poll(async () => (await persistedDoc()).adjust.exposure).toBeCloseTo(0.1, 5)
    await page.reload()
    await expect(page.getByText('Continue editing?')).toBeVisible()
    await page.getByRole('button', { name: 'Resume' }).click()
    // Post-reload assertions read the persisted row, not the live store:
    // `readDoc()` resolves its module from performance entries, and after a
    // reload under a reused dev server that can land on a stale instance —
    // the stored row is the witness that survives the reload by design.
    await expect
      .poll(async () => (await persistedDoc()).source?.assetId, { timeout: 30_000 })
      .toBe(b.source?.assetId)
    const resumed = await persistedDoc()
    expect(resumed.source?.assetId).toBe(b.source?.assetId)
    expect(resumed.adjust.exposure).toBeCloseTo(0.1, 5)
  })
})
