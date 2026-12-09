import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures'

/**
 * A recipe as a file: saved from the editor, dropped on the import screen,
 * applied to the next photo (IMP-114).
 *
 * The round-trip is asserted on the downloaded **bytes** (parsed JSON:
 * colour sections present, layers/source absent) and on `readDoc()` after
 * the drop-plus-load, never on "the file is not empty".
 */

test.describe('recipe files', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('save to file, drop on the import screen, and it applies to the next photo', async ({
    page,
    openTool,
    readDoc,
    settle,
  }) => {
    const panel = await openTool('Adjust')
    const exposure = panel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    for (let i = 0; i < 3; i += 1) await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.3, 5)

    await page.getByRole('button', { name: 'More options' }).click()
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: /Save recipe to file/ }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/\.ie-recipe\.json$/)
    const path = await download.path()
    expect(path).not.toBeNull()
    const bytes = readFileSync(path as string, 'utf8')
    const parsed = JSON.parse(bytes) as Record<string, unknown>
    expect(parsed.layers).toBeUndefined()
    expect(parsed.source).toBeUndefined()
    expect((parsed.adjust as { exposure: number }).exposure).toBeCloseTo(0.3, 5)

    // Fresh import screen, then drop the saved bytes onto it.
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await page.getByRole('button', { name: /Drop an image here/ }).evaluate((zone, text) => {
      const transfer = new DataTransfer()
      transfer.items.add(
        new File([text], 'warm-sunset.ie-recipe.json', { type: 'application/json' }),
      )
      zone.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
      )
    }, bytes)
    await expect(page.getByText('Recipe received')).toBeVisible()

    await page.getByRole('button', { name: /Sample 1/ }).click()
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.3, 5)
  })

  test('a dropped file that is not a recipe applies nothing and says why', async ({ page }) => {
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await page.getByRole('button', { name: /Drop an image here/ }).evaluate((zone) => {
      const transfer = new DataTransfer()
      transfer.items.add(
        new File(['{"hello":"world"}'], 'notes.json', { type: 'application/json' }),
      )
      zone.dispatchEvent(
        new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }),
      )
    })
    // By role, not bare text: the same sentence persists in the Recent
    // problems list below the toast, so bare text matches twice.
    await expect(page.getByRole('status').filter({ hasText: /no recipe fields/ })).toBeVisible()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
  })
})
