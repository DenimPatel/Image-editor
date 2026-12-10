import { expect, test } from './fixtures'

/**
 * The live stores, read the way `readDoc()` reads them — module URL
 * resolved out of the resource entries so the import lands on the app's
 * own module instance — but without its loaded-source guard: on the
 * import screen there is no source by definition, and the stores are
 * exactly what this spec asserts about.
 */
async function storeSnapshot(
  page: import('@playwright/test').Page,
): Promise<{ present: unknown; activeTool: unknown; showHelp: unknown }> {
  return page.evaluate(async () => {
    const urlFor = (marker: string) => {
      const entry = performance
        .getEntriesByType('resource')
        .find((candidate) => candidate.name.includes(marker))
      if (!entry) throw new Error(`no loaded module URL matching ${marker}`)
      return entry.name
    }
    const docStore = (await import(urlFor('store/docStore.ts'))) as {
      useDocStore: { getState: () => { present: unknown } }
    }
    const uiStore = (await import(urlFor('store/uiStore.ts'))) as {
      useUiStore: { getState: () => { activeTool: unknown; showHelp: boolean } }
    }
    return {
      present: docStore.useDocStore.getState().present,
      activeTool: uiStore.useUiStore.getState().activeTool,
      showHelp: uiStore.useUiStore.getState().showHelp,
    }
  })
}

/**
 * The import screen has no photograph, so it has no tool shortcuts (IMP-013).
 *
 * The editor mounts its subtleties for the whole route; without the
 * loaded-photo gate, pressing `E` here used to change tool state nobody
 * could see. Every registered key is pressed against a fresh import
 * screen and the document, the tool state and the visible screen must
 * all be exactly as they were.
 */

test.describe('shortcuts on the import screen', () => {
  test.beforeEach(async ({ page, goto, clearStorage }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await page.reload()
  })

  test('no tool shortcut fires before a photo is loaded', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    const before = await storeSnapshot(page)
    expect(before.activeTool).toBeNull()

    // Assert after *each* key, not only at the end: Escape would undo an
    // `e` press, so a final-only snapshot cannot distinguish "nothing
    // fired" from "fired, then cancelled".
    for (const key of ['c', 'a', 't', 'b', 'e', '[', ']', 'f', '0', '1', '?', 'Escape', 'Enter']) {
      await page.keyboard.press(key)
      expect(await storeSnapshot(page), `after ${key}`).toEqual(before)
    }
    await page.keyboard.press('ControlOrMeta+Z')
    expect(await storeSnapshot(page)).toEqual(before)

    // The document and the UI state are exactly as they were, no tool
    // panel opened, and the import screen is still the screen on show.
    expect(await storeSnapshot(page)).toEqual(before)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('navigation', { name: 'Editor tools' })).toHaveCount(0)
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
  })
})

/**
 * Appearance and the orientation tour on the import screen (IMP-014).
 *
 * Both used to exist only behind a loaded photo: the import screen is
 * where a first-run user who wants dark mode actually is, and the tour
 * trigger there was the only place the orientation lived. The appearance
 * control is the Hub nav's own component (same name, same six settings,
 * same storage key); the tour keeps one accessible name on both surfaces.
 */
test.describe('appearance and the tour before a photo (IMP-014)', () => {
  test.beforeEach(async ({ page, goto, clearStorage }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await page.reload()
  })

  test('theme toggles here without touching the document, and the tour opens on both screens', async ({
    page,
    loadSample,
    settle,
  }) => {
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()
    const before = await storeSnapshot(page)

    await page.getByRole('button', { name: 'Appearance', exact: true }).click()
    const appearanceDialog = page.getByRole('dialog', { name: 'Appearance' })
    await expect(appearanceDialog).toBeVisible()
    await appearanceDialog.getByRole('radio', { name: 'Theme: Dark' }).check()
    await expect
      .poll(() => page.evaluate(() => document.documentElement.getAttribute('data-theme')))
      .toBe('dark')
    // Invariant 7: appearance is chrome, not content — the document and
    // its would-be history are exactly as they were.
    expect((await storeSnapshot(page)).present).toEqual(before.present)
    await page.keyboard.press('Escape')
    await expect(appearanceDialog).toHaveCount(0)

    // The tour, from its import-screen trigger.
    await page.getByRole('button', { name: 'How this editor works' }).click()
    await expect(page.getByRole('dialog', { name: 'Before you start' })).toBeVisible()
    await page.getByRole('button', { name: 'Got it' }).click()
    await expect(page.getByRole('dialog', { name: 'Before you start' })).toHaveCount(0)

    // And again from inside the editor, under the same name.
    await loadSample('Sample 1')
    await settle()
    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'How this editor works' }).click()
    await settle()
    await expect(page.getByRole('dialog', { name: 'Before you start' })).toBeVisible()
    await page.getByRole('button', { name: 'Got it' }).click()
    await settle()
    await expect(page.getByRole('dialog', { name: 'Before you start' })).toHaveCount(0)
  })
})
