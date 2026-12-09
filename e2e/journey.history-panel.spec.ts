import { expect, test } from './fixtures'

/**
 * The edit-history timeline (IMP-113): labelled rows oldest-first, a jump
 * that lands on the chosen state, and one Undo returning to where the
 * user was before the jump.
 */

test.describe('edit history panel', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('three edits list as labelled rows; jumping and one Undo round-trip', async ({
    page,
    openTool,
    readDoc,
    settle,
  }) => {
    // Edit 1 — Adjustments (exposure +0.1).
    const adjustPanel = await openTool('Adjust')
    const exposure = adjustPanel.getByRole('slider', { name: 'Exposure' })
    await exposure.focus()
    await page.keyboard.press('PageUp')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.1, 5)

    // Edit 2 — Crop (rotate -90° by keyboard).
    await page.keyboard.press('[')
    await settle()
    expect((await readDoc()).geometry.orientation.quarterTurns).toBe(3)

    // Edit 3 — Look (first preset).
    const looksPanel = await openTool('Looks')
    await looksPanel.getByRole('button', { name: 'Portra' }).first().click()
    await settle()
    expect((await readDoc()).look.id).toBe('kodak-portra')

    // The timeline: Original plus one row per edit, current marked.
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: /Edit history/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Edit history' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Original' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Adjustments' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Crop' })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Look (current)' })).toBeVisible()

    // Jump to the first edit: exposure kept, rotation and look gone.
    await dialog.getByRole('button', { name: 'Adjustments' }).click()
    await settle()
    await expect(dialog).toHaveCount(0)
    const afterJump = await readDoc()
    expect(afterJump.adjust.exposure).toBeCloseTo(0.1, 5)
    expect(afterJump.geometry.orientation.quarterTurns).toBe(0)
    expect(afterJump.look.id).not.toBe('kodak-portra')

    // One Undo: back to the pre-jump state, all three edits present.
    await page.getByRole('button', { name: 'Undo' }).click()
    await settle()
    const afterUndo = await readDoc()
    expect(afterUndo.adjust.exposure).toBeCloseTo(0.1, 5)
    expect(afterUndo.geometry.orientation.quarterTurns).toBe(3)
    expect(afterUndo.look.id).toBe('kodak-portra')
  })
})
