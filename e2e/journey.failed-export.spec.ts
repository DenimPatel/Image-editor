import { expect, test } from './fixtures'
import { setOutput } from './store'

/**
 * A failed export says what failed and keeps the document (IMP-030).
 *
 * The encode failure is forced at the last responsible moment —
 * `URL.createObjectURL` throws when armed — which is the same joint the
 * unit suite forces. Assertions: the persisted error channel names the
 * failure and the remedy, no download ever starts, and `readDoc()` is
 * byte-for-byte the pre-export document.
 */

test.describe('a failed export', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __failExport?: boolean }
      const original = URL.createObjectURL.bind(URL)
      URL.createObjectURL = (obj: Blob | MediaSource) => {
        if (w.__failExport) throw new Error('blocked by the failed-export journey')
        return original(obj)
      }
    })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
    await setOutput(page, { resize: { mode: 'width', width: 480 } })
    await settle()
  })

  test('persisted error names the remedy, no file is offered, the document is untouched', async ({
    page,
    openTool,
    readDoc,
    settle,
  }) => {
    const before = await readDoc()
    const downloads: string[] = []
    page.on('download', (download) => downloads.push(download.suggestedFilename()))

    await page.evaluate(() => {
      ;(window as unknown as { __failExport?: boolean }).__failExport = true
    })

    const panel = await openTool('Export')
    await panel.getByRole('button', { name: /^Download/ }).click()

    const alert = panel.getByRole('alert')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Export failed')
    await expect(alert).toContainText('No file was written')

    await settle()
    expect(downloads).toEqual([])
    expect(await readDoc()).toEqual(before)

    // The failure survives a reload: import screen again (no canvas to
    // settle on), and the persisted error entry is on screen.
    await page.reload()
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    await expect.poll(() => page.getByText('Export failed').count()).toBeGreaterThan(0)
    const persisted = await page.evaluate(() =>
      Object.values(localStorage).some((value) => value.includes('Export failed')),
    )
    expect(persisted).toBe(true)
  })
})
