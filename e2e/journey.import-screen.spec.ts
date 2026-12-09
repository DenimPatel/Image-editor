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
