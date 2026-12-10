import type { Locator } from '@playwright/test'
import { expect, test, readImageHeader } from './fixtures'

/**
 * Compare shows the unedited photograph without touching the document.
 *
 * Holding Compare paints a neutral template document (the live source and
 * output over default everything-else) instead of the edited doc. That
 * template used to be allocated fresh on every frame; now it is built once
 * at module scope (IMP-081). This spec is the behavioural half of that
 * change: the pixels must still revert to the unedited frame on hold and
 * return to the edited frame on release, and the store must still hold the
 * edit throughout — Compare is a view, never a write.
 *
 * Assertions are on the painted bytes (a 24x24 luma grid read off the
 * presentation canvas backing store), the same way `journey.crop-preview`
 * measures its frames: a stale canvas and stale pixels travel together, so
 * element geometry alone cannot prove the repaint happened.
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
  const total = a.reduce((sum, value, index) => sum + Math.abs(value - (b[index] ?? 0)), 0)
  return total / a.length
}

test.describe('Compare against the unedited frame', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('holding Compare reverts the pixels and releasing restores them, without writing the doc', async ({
    page,
    openTool,
    readDoc,
    settle,
    canvas,
  }, testInfo) => {
    const unedited = await paintedGrid(canvas())

    // A strong, unambiguous edit: +0.8 EV of exposure (PageUp is 0.1 EV).
    const panel = await openTool('Adjust')
    const exposure = panel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 8; i += 1) await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.8, 5)

    const editedGrid = await paintedGrid(canvas())
    expect(gridDiff(editedGrid, unedited)).toBeGreaterThan(3)
    const editedShot = await canvas().screenshot()
    expect(readImageHeader(editedShot).format).toBe('png')
    await testInfo.attach('edited', { body: editedShot, contentType: 'image/png' })

    // Hold Compare: the same canvas must now carry the unedited frame.
    const toggle = page.getByRole('button', { name: 'Compare', exact: true })
    await expect(toggle).toBeVisible()
    await toggle.click()
    // Pressing renames the toggle to its action ("Editing"), so the pressed
    // state is asserted through the new name, not the locator that clicked.
    await expect(page.getByRole('button', { name: 'Editing', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await settle()
    await expect
      .poll(async () => gridDiff(await paintedGrid(canvas()), unedited), { timeout: 5000 })
      .toBeLessThan(3)
    expect(gridDiff(await paintedGrid(canvas()), editedGrid)).toBeGreaterThan(3)
    const compareShot = await canvas().screenshot()
    expect(readImageHeader(compareShot).format).toBe('png')
    await testInfo.attach('compare-held', { body: compareShot, contentType: 'image/png' })

    // The store still holds the edit: Compare painted a template, it did
    // not replace the document with one.
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.8, 5)

    // Release: the edited frame comes back.
    await page.getByRole('button', { name: 'Editing', exact: true }).click()
    await settle()
    await expect
      .poll(async () => gridDiff(await paintedGrid(canvas()), editedGrid), { timeout: 5000 })
      .toBeLessThan(3)
  })

  test('Split puts the unedited frame left of a keyboard-movable divider (IMP-025)', async ({
    page,
    openTool,
    canvas,
    settle,
  }) => {
    const unedited = await paintedGrid(canvas())
    const adjustPanel = await openTool('Adjust')
    const exposure = adjustPanel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 8; i += 1) await page.keyboard.press('PageUp')
    await settle()
    const edited = await paintedGrid(canvas())
    expect(gridDiff(edited, unedited)).toBeGreaterThan(3)

    await page.getByRole('button', { name: 'Split compare' }).click()
    await settle()
    const divider = page.getByRole('separator', { name: 'Compare divider' })
    await expect(divider).toBeVisible()
    await expect(divider).toHaveAttribute('aria-valuenow', '50')

    const halves = (grid: number[]) => ({
      left: grid.filter((_, i) => i % 24 < 12),
      right: grid.filter((_, i) => i % 24 >= 12),
    })
    const split = halves(await paintedGrid(canvas()))
    const base = halves(unedited)
    const edit = halves(edited)
    // Left is the unedited twin, right is the edited frame — at one scale.
    expect(gridDiff(split.left, base.left)).toBeLessThan(3)
    expect(gridDiff(split.right, edit.right)).toBeLessThan(3)
    expect(gridDiff(split.left, edit.left)).toBeGreaterThan(3)

    await divider.focus()
    await page.keyboard.press('ArrowRight')
    await expect.poll(async () => divider.getAttribute('aria-valuenow')).toBe('51')
    await page.keyboard.press('End')
    await expect.poll(async () => divider.getAttribute('aria-valuenow')).toBe('100')
    await page.keyboard.press('Home')
    await expect.poll(async () => divider.getAttribute('aria-valuenow')).toBe('0')

    // Closing split restores the full edited view across the whole frame.
    await page.getByRole('button', { name: 'Split compare' }).click()
    await settle()
    await expect(divider).toHaveCount(0)
    expect(gridDiff(await paintedGrid(canvas()), edited)).toBeLessThan(3)
  })
})
