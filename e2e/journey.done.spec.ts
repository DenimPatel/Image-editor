import { expect, test, readImageHeader } from './fixtures'

/**
 * "Done" always opens the export panel (IMP-004).
 *
 * Done used to be guarded on no tool being open, so pressing it with any
 * tool open was a silent no-op — indistinguishable from a dead control.
 * From every state it now lands on export, including from export itself
 * (idempotent). The store assertion is `readDoc()`-independent on
 * purpose: the active tool lives in the UI store, which the fixtures
 * expose through the pressed tab instead.
 */

test.describe('Done opens export from any tool', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('with a tool open, Done shows the export panel', async ({
    page,
    openTool,
    settle,
  }, testInfo) => {
    await openTool('Adjust')
    await expect(page.getByRole('button', { name: 'Adjust' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    await page.getByRole('button', { name: 'Done' }).click()
    await settle()

    // The export tab is current and its panel dialog is on screen.
    await expect(page.getByRole('button', { name: 'Export' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
    const shot = await page.screenshot()
    expect(readImageHeader(shot).format).toBe('png')
    await testInfo.attach('done-from-open-tool', { body: shot, contentType: 'image/png' })
  })

  test('with no tool open, Done still opens export', async ({ page, settle }) => {
    await page.getByRole('button', { name: 'Done' }).click()
    await settle()
    await expect(page.getByRole('button', { name: 'Export' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
  })
})

test.describe('Done from every tool state (IMP-021)', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  const TOOLS = [
    'Crop',
    'Adjust',
    'Looks',
    'Retouch',
    'Background',
    'Text',
    'Draw',
    'Stickers',
    'Redact',
    'Frame',
    'Layers',
    'Passport',
    'Export',
  ] as const

  test('Done opens export from every tool state, and twice is idempotent', async ({
    page,
    openTool,
    settle,
  }) => {
    for (const tool of TOOLS) {
      await openTool(tool)
      await page.getByRole('button', { name: 'Done' }).click()
      await settle()
      await expect(page.getByRole('dialog', { name: 'Export' }), `${tool} → Done`).toBeVisible()
      await expect(page.getByRole('button', { name: 'Export' })).toHaveAttribute(
        'aria-current',
        'true',
      )
      if (tool === 'Crop') {
        // Pressed again from Export itself: still Export, never toggled off.
        await page.getByRole('button', { name: 'Done' }).click()
        await settle()
        await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()
      }
      await page.keyboard.press('Escape')
      await settle()
      await expect(page.getByRole('dialog', { name: 'Export' })).toHaveCount(0)
    }
  })
})
