import type { Locator } from '@playwright/test'
import { expect, test } from './fixtures'
import { markBackgroundRemoved, setBackgroundColor } from './store'

/**
 * Reset all edits from every pre-state it can meet (IMP-022, building on
 * IMP-003's clause 3).
 *
 * Reset is the one control meant to undo everything, and its behaviour
 * depends on what the Background panel did to `doc.source`. Each
 * pre-state is driven and then judged on the painted canvas bytes (a
 * 24×24 luma grid read off the presentation canvas), not on doc fields
 * alone: the pixels must come back, the cut-out must stay, and one Undo
 * must return to exactly the pre-reset frame.
 *
 * There is no confirmation to cancel: IMP-002 deliberately kept Reset
 * out of its confirmation set (it is its own undo step), so the
 * "cancelled confirmation" pre-state is asserted as its absence — the
 * reset lands immediately, with no dialog in between.
 *
 * No state here enables `E2E_MATTING`: the cut-out is synthetic.
 */

const GRID = 24

async function paintedGrid(canvas: Locator): Promise<number[]> {
  return (await canvas.evaluate((node, grid) => {
    const el = node as HTMLCanvasElement
    const scratch = document.createElement('canvas')
    scratch.width = grid
    scratch.height = grid
    const ctx = scratch.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('no 2d context for the readback')
    ctx.drawImage(el, 0, 0, grid, grid)
    const { data } = ctx.getImageData(0, 0, grid, grid)
    const out = new Array(grid * grid).fill(0)
    for (let y = 0; y < grid; y += 1) {
      for (let x = 0; x < grid; x += 1) {
        const i = (y * grid + x) * 4
        out[y * grid + x] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
      }
    }
    return out
  }, GRID)) as number[]
}

function gridDiff(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, value, index) => sum + Math.abs(value - (b[index] ?? 0)), 0) / a.length
}

async function resetViaMenu(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'More options' }).click()
  const row = page.getByRole('menuitem', { name: /Reset all edits/ })
  await expect(row).toBeVisible()
  await row.click()
}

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

test.describe('reset from every pre-state (IMP-022)', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('edits only: pixels return to the untouched frame, one Undo brings them back', async ({
    page,
    openTool,
    readDoc,
    canvas,
    settle,
  }) => {
    const baseline = await paintedGrid(canvas())
    const panel = await openTool('Adjust')
    const exposure = panel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 8; i += 1) await page.keyboard.press('PageUp')
    await settle()
    const edited = await paintedGrid(canvas())
    expect(gridDiff(edited, baseline)).toBeGreaterThan(3)

    await resetViaMenu(page)
    await settle()
    // No confirmation dialog exists to cancel (IMP-002): the reset has
    // already landed by the time the menu closes.
    await expect(page.getByRole('dialog', { name: /reset/i })).toHaveCount(0)
    expect(gridDiff(await paintedGrid(canvas()), baseline)).toBeLessThan(3)
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0, 5)

    await page.getByRole('button', { name: 'Undo' }).click()
    await settle()
    expect(gridDiff(await paintedGrid(canvas()), edited)).toBeLessThan(3)
  })

  test('background colour only: reset restores the default background and the frame', async ({
    page,
    readDoc,
    canvas,
    settle,
  }) => {
    const baseline = await paintedGrid(canvas())
    const fresh = await readDoc()
    await setBackgroundColor(page, '#ff0000')
    await settle()
    expect((await readDoc()).background).toMatchObject({ mode: 'color', color: '#ff0000' })
    // The sample is opaque, so the colour sits behind the photo and the
    // pixels do not move either way — this pre-state is judged on the
    // document, and on the frame staying put across the reset.
    expect(gridDiff(await paintedGrid(canvas()), baseline)).toBeLessThan(3)

    await resetViaMenu(page)
    await settle()
    expect((await readDoc()).background).toEqual(fresh.background)
    expect(gridDiff(await paintedGrid(canvas()), baseline)).toBeLessThan(3)
  })

  test('empty document: pressing Reset changes nothing (it is always enabled)', async ({
    page,
    readDoc,
    settle,
  }) => {
    const before = await readDoc()
    await resetViaMenu(page)
    await settle()
    expect(await readDoc()).toEqual(before)
  })
})
