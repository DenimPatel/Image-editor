import { expect, test } from './fixtures'

/**
 * Copy edits / Paste edits, driven by keyboard (IMP-024).
 *
 * The drive is keyboard-only (Tab/Enter/arrows/shortcuts — no clicks);
 * seeding the source edits goes through the actions seam the way
 * `e2e/store.ts` helpers do. Assertions are on `readDoc()` and on the
 * paste being a single undoable step.
 */

async function tabUntilLabel(
  page: import('@playwright/test').Page,
  pattern: RegExp,
): Promise<void> {
  await page.evaluate(() => {
    ;(document.activeElement as HTMLElement | null)?.blur()
  })
  for (let i = 0; i < 200; i += 1) {
    await page.keyboard.press('Tab')
    const label = await page.evaluate(() =>
      (
        document.activeElement?.getAttribute('aria-label') ||
        document.activeElement?.textContent ||
        ''
      ).trim(),
    )
    if (pattern.test(label)) return
  }
  throw new Error(`Tab never reached ${pattern}`)
}

async function openMenuAt(page: import('@playwright/test').Page, label: RegExp): Promise<void> {
  await tabUntilLabel(page, /^More options/)
  await page.keyboard.press('Enter')
  for (let i = 0; i < 20; i += 1) {
    const focused = await page.evaluate(() =>
      (
        document.activeElement?.getAttribute('aria-label') ||
        document.activeElement?.textContent ||
        ''
      ).trim(),
    )
    if (label.test(focused)) return
    await page.keyboard.press('ArrowDown')
  }
  throw new Error(`menu never reached ${label}`)
}

async function seedEdits(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(async () => {
    const base = document.baseURI
    const actions = (await import(
      /* @vite-ignore */ new URL('src/store/actions.ts', base).href
    )) as {
      setAdjust: (key: string, value: number) => void
      setLook: (id: string | null, amount?: number) => void
      addTextLayer: (text?: string) => string
      addMask: (draft: { kind: 'linear' }) => string
      addLocalAdjust: (maskId: string, values: Record<string, number>) => string
      setCrop: (crop: { x: number; y: number; width: number; height: number }) => void
      resetDocument: () => void
    }
    actions.setAdjust('exposure', 0.4)
    actions.setLook('noir', 1)
    actions.addTextLayer('Hello')
    const maskId = actions.addMask({ kind: 'linear' })
    actions.addLocalAdjust(maskId, { exposure: 0.3 })
    actions.setCrop({ x: 0.1, y: 0.1, width: 0.5, height: 0.5 })
  })
}

async function clearEdits(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(async () => {
    const base = document.baseURI
    const actions = (await import(
      /* @vite-ignore */ new URL('src/store/actions.ts', base).href
    )) as {
      setAdjust: (key: string, value: number) => void
      setLook: (id: string | null, amount?: number) => void
      addTextLayer: (text?: string) => string
      addMask: (draft: { kind: 'linear' }) => string
      addLocalAdjust: (maskId: string, values: Record<string, number>) => string
      setCrop: (crop: { x: number; y: number; width: number; height: number }) => void
      resetDocument: () => void
    }
    actions.resetDocument()
  })
}

test.describe('copy and paste edits', () => {
  test.beforeEach(async ({ page, goto, clearStorage, loadSample, settle }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 1')
    await settle()
  })

  test('copy then paste restores layer, mask and adjustments as one undoable step', async ({
    page,
    readDoc,
    settle,
  }) => {
    await seedEdits(page)
    await settle()
    const seeded = await readDoc()
    expect(seeded.layers.some((l) => l.kind === 'text')).toBe(true)
    expect(seeded.masks).toHaveLength(1)

    await openMenuAt(page, /^Copy edits/)
    await page.keyboard.press('Enter')
    await settle()

    await clearEdits(page)
    await settle()
    expect((await readDoc()).layers).toHaveLength(0)

    await openMenuAt(page, /^Paste edits/)
    await page.keyboard.press('Enter')
    await settle()

    const pasted = await readDoc()
    expect(pasted.adjust.exposure).toBeCloseTo(0.4, 5)
    expect(pasted.look.id).toBe('noir')
    expect(pasted.geometry.crop).toEqual(seeded.geometry.crop)
    expect(pasted.masks).toEqual(seeded.masks)
    expect(pasted.localAdjusts).toEqual(seeded.localAdjusts)
    const textLayer = pasted.layers.find((l) => l.kind === 'text')
    expect(textLayer?.kind).toBe('text')
    if (textLayer?.kind === 'text') expect(textLayer.text).toBe('Hello')

    // The paste is one history entry: one Undo returns to the cleared doc.
    await page.keyboard.press('ControlOrMeta+Z')
    await settle()
    const undone = await readDoc()
    expect(undone.adjust.exposure).toBeCloseTo(0, 5)
    expect(undone.layers).toHaveLength(0)
  })

  test('pasting into a different-sized document applies normalized geometry and keeps its output', async ({
    page,
    goto,
    clearStorage,
    loadSample,
    readDoc,
    settle,
  }) => {
    await seedEdits(page)
    await settle()
    const seededCrop = (await readDoc()).geometry.crop
    await openMenuAt(page, /^Copy edits/)
    await page.keyboard.press('Enter')
    await settle()

    await goto('/editor')
    await clearStorage()
    await loadSample('Sample 2')
    await settle()
    const receiving = await readDoc()

    await openMenuAt(page, /^Paste edits/)
    await page.keyboard.press('Enter')
    await settle()

    const pasted = await readDoc()
    // The documented rule (applyRecipe): recipe geometry (normalized) and
    // colour sections travel; source, output and passport stay the receiver's.
    expect(pasted.geometry.crop).toEqual(seededCrop)
    expect(pasted.source?.assetId).toBe(receiving.source?.assetId)
    expect(pasted.output).toEqual(receiving.output)
    expect(pasted.adjust.exposure).toBeCloseTo(0.4, 5)
  })

  test('a recipe referencing a missing asset fails loudly and changes nothing', async ({
    page,
    readDoc,
    settle,
  }) => {
    await seedEdits(page)
    await settle()
    await openMenuAt(page, /^Copy edits/)
    await page.keyboard.press('Enter')
    await settle()
    const layersBefore = (await readDoc()).layers.length

    // Rewrite the mirrored recipe with a watermark layer whose image lives
    // nowhere in this editor, and make the real clipboard unreadable so the
    // mirror is the text that gets pasted.
    await page.evaluate(async () => {
      const base = document.baseURI
      const factory = (await import(
        /* @vite-ignore */ new URL('src/features/layers/factory.ts', base).href
      )) as { createWatermarkLayer: () => Record<string, unknown> }
      const mirror = JSON.parse(localStorage.getItem('ie-clipboard-recipe') ?? '{}') as Record<
        string,
        unknown
      >
      mirror.layers = [{ ...factory.createWatermarkLayer(), assetId: 'missing-asset' }]
      localStorage.setItem('ie-clipboard-recipe', JSON.stringify(mirror))
      Object.defineProperty(navigator.clipboard, 'readText', {
        value: async () => {
          throw new DOMException('denied', 'NotAllowedError')
        },
        configurable: true,
      })
    })

    await openMenuAt(page, /^Paste edits/)
    await page.keyboard.press('Enter')
    await settle()
    await expect(page.getByRole('status').filter({ hasText: /not in this editor/ })).toBeVisible()
    expect((await readDoc()).layers).toHaveLength(layersBefore)
  })

  test('with clipboard reads denied, paste still succeeds through the mirror', async ({
    page,
    readDoc,
    settle,
  }) => {
    await seedEdits(page)
    await settle()
    await openMenuAt(page, /^Copy edits/)
    await page.keyboard.press('Enter')
    await settle()

    await page.evaluate(() => {
      const w = window as unknown as { __clipReads: number }
      w.__clipReads = 0
      Object.defineProperty(navigator.clipboard, 'readText', {
        value: async () => {
          w.__clipReads += 1
          throw new DOMException('denied', 'NotAllowedError')
        },
        configurable: true,
      })
    })
    await clearEdits(page)
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0, 5)

    await openMenuAt(page, /^Paste edits/)
    await page.keyboard.press('Enter')
    await settle()
    expect((await readDoc()).adjust.exposure).toBeCloseTo(0.4, 5)
    expect(
      await page.evaluate(() => (window as unknown as { __clipReads: number }).__clipReads),
    ).toBeGreaterThanOrEqual(1)
  })
})
