import { expect, test } from './fixtures'

// IMP-016: double-click-to-fit existed but nothing said so. After a
// deliberate zoom the canvas shows a chip naming the gesture; using it
// once suppresses the chip. Zoom is view chrome (uiStore), not document
// state — asserted on the canvas element's transform, with the document
// itself asserted unchanged.
test.describe('double-click to fit (IMP-016)', () => {
  test('zooming in shows the hint, double-clicking fits again, and the hint stays suppressed', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    settle,
    readDoc,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()

    const stage = page.getByRole('img', { name: 'Photo canvas' })
    await expect(stage).toBeVisible()
    const docBefore = await readDoc()

    const transform = () =>
      page.evaluate(
        () => document.querySelector<HTMLElement>('.ie-canvas-el')?.style.transform ?? '',
      )
    const scaleOf = async () => {
      const m = /scale\(([\d.]+)\)/.exec(await transform())
      return m ? Number(m[1]) : Number.NaN
    }
    await expect.poll(scaleOf).toBe(1)

    // Deliberate zoom: Ctrl+wheel over the canvas centre.
    const box = await stage.boundingBox()
    expect(box).not.toBeNull()
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -120)
    await page.keyboard.up('Control')
    await settle()
    await expect.poll(scaleOf).toBeGreaterThan(1)

    // exact: the sr-only description ends with the same sentence, and the
    // visible chip is the element whose whole text is the sentence.
    const chip = page.getByText('Double-click the canvas to fit the whole photo', { exact: true })
    await expect(chip).toBeVisible()
    const shot = await page.screenshot({ fullPage: true })
    await testInfo.attach('double-click-fit-hint', { body: shot, contentType: 'image/png' })

    // Double-click: back to fit, chip gone, document untouched.
    await stage.dblclick()
    await settle()
    await expect.poll(scaleOf).toBe(1)
    await expect(chip).toHaveCount(0)
    expect(await readDoc()).toEqual(docBefore)

    // Zooming again must not resurrect the hint: it is suppressed once used.
    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -120)
    await page.keyboard.up('Control')
    await settle()
    await expect.poll(scaleOf).toBeGreaterThan(1)
    await expect(chip).toHaveCount(0)
    expect(await readDoc()).toEqual(docBefore)
  })
})
