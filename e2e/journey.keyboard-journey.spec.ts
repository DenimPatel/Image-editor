import { expect, test, readImageHeader } from './fixtures'
import { annotatedSkip } from './fixtures'
import { readFileSync } from 'node:fs'

/**
 * One keyboard-only pass from import to download (IMP-138).
 *
 * Every panel's controls are individually keyboard-reachable; this case
 * is the aggregate proof that the *sequence* completes without a pointer:
 * import a sample by Tab+Enter, open Adjust with its shortcut, move a
 * value, undo and redo it, close the tool, open Export with its shortcut,
 * and download — asserted on `readDoc()` and on the downloaded bytes,
 * never on a class or a screenshot. No mouse anywhere in this file.
 *
 * Dark on WebKit by the standing FULL_TAB_NAVIGATION gate (Safari does
 * not Tab to buttons/links by default): the skip is annotated with the
 * observed engine, never silent (IMP-102).
 */

const FULL_TAB_NAVIGATION = /^chromium$|Desktop Chrome/

/** Tab until the focused element matches; mirrors a11y-keys' helper. */
async function tabUntilLabel(
  page: import('@playwright/test').Page,
  reached: (active: { label: string; role: string | null }) => boolean,
  cap = 200,
): Promise<string> {
  const seen: string[] = []
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  for (let i = 0; i < cap; i++) {
    await page.keyboard.press('Tab')
    const active = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      return {
        label: (el.getAttribute('aria-label') || el.textContent || el.tagName || '').trim(),
        role: el.getAttribute('role'),
      }
    })
    seen.push(active.label.slice(0, 50))
    if (reached(active)) return active.label
  }
  throw new Error(
    `Tab never reached the target in ${cap} presses. Trail: ${seen.slice(-12).join(' | ')}`,
  )
}

test.describe('one keyboard-only pass from import to download', () => {
  test('the whole journey by keyboard alone: import, adjust, undo, redo, export, download', async ({
    browserName,
    goto,
    page,
    readDoc,
    canvas,
    settle,
  }) => {
    test.skip(
      annotatedSkip(
        !FULL_TAB_NAVIGATION.test(browserName),
        'full keyboard Tab navigation',
        browserName,
      ),
      "WebKit only Tabs to form controls unless Safari's full keyboard access is on",
    )

    await goto('/editor')
    await expect(page.getByRole('heading', { name: /edit an image/i })).toBeVisible()

    // Import: Tab to the first sample tile and press Enter on it.
    await tabUntilLabel(page, (active) => /^Sample 1/.test(active.label))
    await page.keyboard.press('Enter')
    await settle()
    await expect(canvas()).toBeVisible()
    expect((await readDoc()).source).not.toBeNull()

    // Open Adjust with its shortcut and move Exposure by keyboard.
    await page.keyboard.press('a')
    await settle()
    await expect(page.getByRole('dialog', { name: 'Adjust' })).toBeVisible()
    // The slider itself, not the Exposure chip that shares its name.
    await tabUntilLabel(
      page,
      (active) => active.role === 'slider' && /^Exposure/.test(active.label),
    )
    await page.keyboard.press('PageUp')
    await settle()
    await expect.poll(async () => (await readDoc()).adjust.exposure).toBeCloseTo(0.1, 5)

    // Undo and redo, both by shortcut.
    await page.keyboard.press('ControlOrMeta+Z')
    await settle()
    await expect.poll(async () => (await readDoc()).adjust.exposure).toBeCloseTo(0, 5)
    await page.keyboard.press('ControlOrMeta+Shift+Z')
    await settle()
    await expect.poll(async () => (await readDoc()).adjust.exposure).toBeCloseTo(0.1, 5)

    // Close the tool, open Export by shortcut, Tab to Download, press Enter.
    await page.keyboard.press('Escape')
    await settle()
    await expect(page.getByRole('dialog', { name: 'Adjust' })).toHaveCount(0)
    await page.keyboard.press('e')
    await settle()
    await expect(page.getByRole('dialog', { name: 'Export' })).toBeVisible()

    const downloadPromise = page.waitForEvent('download')
    await tabUntilLabel(page, (active) => /^Download/.test(active.label))
    await page.keyboard.press('Enter')
    const download = await downloadPromise
    const path = await download.path()
    expect(path).not.toBeNull()
    const bytes = readFileSync(path as string)
    const expected = (await readDoc()).output.format
    expect(readImageHeader(bytes).format).toBe(expected === 'jpeg' ? 'jpeg' : expected)
  })
})
